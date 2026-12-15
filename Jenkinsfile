pipeline {
    agent any

    options {
        timestamps()
        disableConcurrentBuilds()
        timeout(time: 30, unit: 'MINUTES')
    }

    stages {
        stage('Checkout') {
            steps {
                checkout scm
            }
        }

        stage('Backend Tests') {
            steps {
                sh '''
                    set -eu

                    docker run --rm \
                        -v "$WORKSPACE/backend:/app" \
                        -w /app \
                        node:20-alpine \
                        sh -c 'npm ci && npm test'
                '''
            }
        }

        stage('Frontend Tests') {
            steps {
                sh '''
                    set -eu

                    docker run --rm \
                        -v "$WORKSPACE/frontend:/app" \
                        -w /app \
                        node:20-alpine \
                        sh -c 'npm ci && npm test'
                '''
            }
        }

        stage('Deploy to EC2') {
            steps {
                script {
                    try {
                        sh '''
                            set -eu

                            DEPLOY_DIR=/home/ubuntu/zaiqa-restaurant

                            echo "Updating production source..."
                            sudo -n /usr/local/sbin/zaiqa-update-source

                            cd "$DEPLOY_DIR"

                            NEW_COMMIT=$(git rev-parse HEAD)
                            echo "Deployment commit: $NEW_COMMIT"

                            echo "Validating Docker Compose..."
                            docker compose config -q

                            echo "Checking MySQL health..."
                            DB_STATUS=$(docker inspect --format '{{.State.Health.Status}}' zaiqa-db)

                            if [ "$DB_STATUS" != "healthy" ]; then
                                echo "ERROR: MySQL is not healthy."
                                exit 1
                            fi

                            echo "Building backend..."
                            docker compose build backend

                            echo "Building frontend..."
                            docker compose build frontend

                            echo "Deploying backend..."
                            docker compose up -d --no-deps --force-recreate backend

                            echo "Waiting for backend health..."
                            BACKEND_HEALTHY=false

                            for attempt in $(seq 1 60); do
                                STATUS=$(docker inspect --format '{{.State.Health.Status}}' zaiqa-backend)

                                if [ "$STATUS" = "healthy" ]; then
                                    BACKEND_HEALTHY=true
                                    break
                                fi

                                if [ "$STATUS" = "unhealthy" ]; then
                                    docker logs --tail 50 zaiqa-backend
                                    exit 1
                                fi

                                sleep 5
                            done

                            if [ "$BACKEND_HEALTHY" != "true" ]; then
                                docker logs --tail 50 zaiqa-backend
                                echo "ERROR: Backend health check timed out."
                                exit 1
                            fi

                            echo "Deploying frontend..."
                            docker compose up -d --no-deps --force-recreate frontend

                            echo "Waiting for application readiness..."

                            APP_READY=false

                            for attempt in $(seq 1 30); do
                                if curl -fsS --max-time 5 http://localhost/api/health -o /dev/null; then
                                    APP_READY=true
                                    echo "Application is responding successfully."
                                    break
                                fi

                                echo "Application not ready yet. Attempt $attempt/30"
                                sleep 2
                            done

                            if [ "$APP_READY" != "true" ]; then
                                docker logs --tail 80 zaiqa-frontend
                                docker logs --tail 80 zaiqa-backend
                                echo "ERROR: Application readiness check failed."
                                exit 1
                            fi

                            echo "Checking frontend response..."
                            curl -fsS http://localhost/ -o /dev/null

                            echo "Checking API and database..."
                            API_RESPONSE=$(curl -fsS http://localhost/api/health)
                            echo "$API_RESPONSE"

                            echo "$API_RESPONSE" | grep -q '"success":true'
                            echo "$API_RESPONSE" | grep -q '"db":"connected"'

                            echo "Checking final container status..."
                            docker compose ps

                            echo "Recording successful deployment..."
                            sudo -n /usr/local/sbin/zaiqa-record-successful-commit "$NEW_COMMIT"

                            echo "Zaiqa deployment completed successfully."
                        '''
                    } catch (Exception deploymentError) {
                        echo 'DEPLOYMENT FAILED. Starting automatic rollback.'

                        try {
                            sh '''
                                set -eu
                                sudo -n /usr/local/sbin/zaiqa-rollback-last
                            '''

                            echo 'Automatic rollback completed successfully.'
                        } catch (Exception rollbackError) {
                            echo "CRITICAL: Automatic rollback also failed: ${rollbackError.getMessage()}"
                        }

                        throw deploymentError
                    }
                }
            }
        }
    }

    post {
        success {
            echo 'Zaiqa deployment successful!'
        }

        failure {
            echo 'Pipeline failed. Check the Jenkins console output and rollback result.'
        }
    }
}
