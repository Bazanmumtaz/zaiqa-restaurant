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
                sh '''
                    set -eu

                    DEPLOY_DIR=/home/ubuntu/zaiqa-restaurant

                    echo "Updating production source code..."
                    sudo -n /usr/local/sbin/zaiqa-update-source
                    cd "$DEPLOY_DIR"

                    echo "Validating Docker Compose..."
                    docker compose config -q

                    echo "Checking MySQL health..."
                    DB_STATUS=$(docker inspect --format '{{.State.Health.Status}}' zaiqa-db)

                    if [ "$DB_STATUS" != "healthy" ]; then
                        echo "MySQL is not healthy. Stopping deployment."
                        exit 1
                    fi

                    echo "Building backend..."
                    docker compose build backend

                    echo "Building frontend..."
                    docker compose build frontend

                    echo "Deploying backend..."
                    docker compose up -d --no-deps backend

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
                        echo "Backend health check timed out."
                        exit 1
                    fi

                    echo "Deploying frontend..."
                    docker compose up -d --no-deps frontend

                    echo "Checking application..."
                    curl -fsS http://localhost/api/health

                    echo ""
                    docker compose ps

                    echo "Zaiqa deployment completed successfully."
                '''
            }
        }
    }

    post {
        success {
            echo 'Zaiqa deployment successful!'
        }

        failure {
            echo 'Zaiqa pipeline failed. Check the Jenkins console output.'
        }
    }
}
