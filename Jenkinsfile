pipeline {
    agent any

    options {
        timestamps()
        disableConcurrentBuilds()
        skipDefaultCheckout(true)
        timeout(time: 30, unit: 'MINUTES')
    }

    environment {
        IMAGE_REPO = 'bazanmumtaz/zaiqa-restaurant'
    }

    stages {
        stage('Checkout') {
            steps {
                checkout scm
                script {
                    env.IMAGE_TAG = sh(
                        script: 'git rev-parse --short=12 HEAD',
                        returnStdout: true
                    ).trim() + "-${env.BUILD_NUMBER}"
                }
            }
        }

        stage('Backend Tests') {
            steps {
                sh '''
                    set -eu
                    docker run --rm \
                      -v "$WORKSPACE/backend:/source:ro" \
                      node:24-alpine sh -c '
                        set -e
                        mkdir /test
                        cp -r /source/. /test/
                        cd /test
                        npm ci --no-audit --no-fund
                        npm test
                      '
                '''
            }
        }

        stage('Frontend Tests') {
            steps {
                sh '''
                    set -eu
                    docker run --rm \
                      -e CI=true \
                      -v "$WORKSPACE/frontend:/source:ro" \
                      node:24-alpine sh -c '
                        set -e
                        mkdir /test
                        cp -r /source/. /test/
                        cd /test
                        npm ci --no-audit --no-fund
                        npm test
                      '
                '''
            }
        }

        stage('SonarQube Analysis') {
            steps {
                withCredentials([
                    string(
                        credentialsId: 'sonarqube-token',
                        variable: 'SONAR_TOKEN'
                    )
                ]) {
                    sh '''
                        set +x
                        set -eu

                        RAM=$(awk '/^MemAvailable:/ {print int($2/1024)}' /proc/meminfo)
                        DISK=$(df -Pm / | awk 'NR==2 {print $4}')

                        echo "Available RAM: ${RAM} MiB"
                        echo "Available disk: ${DISK} MiB"

                        if [ "$RAM" -lt 2560 ] || [ "$DISK" -lt 4096 ]; then
                            echo "Insufficient resources for SonarQube analysis."
                            exit 1
                        fi

                        curl -fsS --max-time 10 \\
                          http://127.0.0.1:9000/api/system/status |
                          grep -Eq '"status"[[:space:]]*:[[:space:]]*"UP"'

                        docker run --rm \\
                          --network host \\
                          --memory=2g \\
                          --cpus=1 \\
                          --user "$(id -u):$(id -g)" \\
                          -e HOME=/tmp \\
                          -e SONAR_USER_HOME=/tmp/.sonar \\
                          -e SONAR_TOKEN \\
                          -e SONAR_HOST_URL=http://127.0.0.1:9000 \\
                          -e SONAR_SCANNER_JAVA_OPTS="-Xmx512m" \\
                          -v "$WORKSPACE:/usr/src" \\
                          -w /usr/src \\
                          sonarsource/sonar-scanner-cli@sha256:8bb84373f00346f9a579adb7ccb2999f8cd050ab7167fa9ae08a16069de03c84 \\
                          -Dsonar.working.directory=/tmp/zaiqa-scannerwork -Dsonar.qualitygate.wait=true \\
                          -Dsonar.qualitygate.timeout=300

                        echo "SonarQube analysis and Quality Gate passed."
                    '''
                }
            }
        }

        stage('Docker Build') {
            steps {
                sh '''
                    set -eu

                    docker build \
                      -t "$IMAGE_REPO:backend-$IMAGE_TAG" \
                      ./backend

                    docker build \
                      -t "$IMAGE_REPO:frontend-$IMAGE_TAG" \
                      ./frontend
                '''
            }
        }

        stage('Trivy Security Scan') {
            steps {
                sh '''
                    set -eu
                    mkdir -p reports

                    for COMPONENT in backend frontend; do
                        docker run --rm \
                          -v /var/run/docker.sock:/var/run/docker.sock \
                          -v zaiqa-trivy-cache:/root/.cache/trivy \
                          aquasec/trivy:latest image \
                          --scanners vuln,secret \
                          --severity HIGH,CRITICAL \
                          --exit-code 0 \
                          --format json \
                          "$IMAGE_REPO:$COMPONENT-$IMAGE_TAG" \
                          > "reports/trivy-$COMPONENT.json"

                        python3 -c '
import json,sys
d=json.load(open(sys.argv[1]))
v=[v for r in d.get("Results",[]) for v in r.get("Vulnerabilities",[])]
s=[s for r in d.get("Results",[]) for s in r.get("Secrets",[])]
print("HIGH:",sum(x.get("Severity")=="HIGH" for x in v))
print("CRITICAL:",sum(x.get("Severity")=="CRITICAL" for x in v))
print("Secrets:",len(s))
if s or any(x.get("Severity")=="CRITICAL" for x in v):
    sys.exit("Security gate failed")
' "reports/trivy-$COMPONENT.json"
                    done
                '''
            }
            post {
                always {
                    archiveArtifacts artifacts: 'reports/trivy-*.json',
                                     allowEmptyArchive: true
                }
            }
        }

        stage('Push to Docker Hub') {
            steps {
                withCredentials([
                    usernamePassword(
                        credentialsId: 'dockerhub-credentials',
                        usernameVariable: 'DOCKER_USER',
                        passwordVariable: 'DOCKER_TOKEN'
                    )
                ]) {
                    sh '''
                        set +x
                        set -eu
                        umask 077

                        export DOCKER_CONFIG=$(mktemp -d)
                        trap 'rm -rf "$DOCKER_CONFIG"' EXIT

                        printf '%s' "$DOCKER_TOKEN" | \
                          docker login \
                            -u "$DOCKER_USER" \
                            --password-stdin

                        docker push "$IMAGE_REPO:backend-$IMAGE_TAG"
                        docker push "$IMAGE_REPO:frontend-$IMAGE_TAG"

                        docker image inspect \
                          "$IMAGE_REPO:backend-$IMAGE_TAG" \
                          --format '{{index .RepoDigests 0}}' \
                          > backend-image.txt

                        docker image inspect \
                          "$IMAGE_REPO:frontend-$IMAGE_TAG" \
                          --format '{{index .RepoDigests 0}}' \
                          > frontend-image.txt
                    '''
                }
            }
        }

        stage('Deploy to Kubernetes') {
            steps {
                sh '''
                    set -eu
                    umask 077

                    export KUBECONFIG=$(mktemp)
                    trap 'rm -f "$KUBECONFIG"' EXIT

                    sudo -n /usr/local/sbin/zaiqa-jenkins-kubeconfig \
                      > "$KUBECONFIG"

                    OLD_BACKEND=$(kubectl -n zaiqa get deployment zaiqa-backend \
                      -o jsonpath='{.spec.template.spec.containers[0].image}')

                    OLD_FRONTEND=$(kubectl -n zaiqa get deployment zaiqa-frontend \
                      -o jsonpath='{.spec.template.spec.containers[0].image}')

                    NEW_BACKEND=$(cat backend-image.txt)
                    NEW_FRONTEND=$(cat frontend-image.txt)

                    test -n "$NEW_BACKEND"
                    test -n "$NEW_FRONTEND"

                    verify_health() {
                        kubectl -n zaiqa rollout status \
                          deployment/zaiqa-backend --timeout=180s &&
                        kubectl -n zaiqa rollout status \
                          deployment/zaiqa-frontend --timeout=180s &&
                        kubectl -n zaiqa get deployment \
                          zaiqa-backend zaiqa-frontend -o json |
                        python3 -c '
import json,sys
d=json.load(sys.stdin)
assert len(d["items"])==2
for item in d["items"]:
    assert item["status"].get("readyReplicas",0)==item["spec"]["replicas"]
    print(item["metadata"]["name"],"Ready")
'
                    }

                    deploy() {
                        kubectl -n zaiqa set image \
                          deployment/zaiqa-backend \
                          backend="$NEW_BACKEND" &&
                        kubectl -n zaiqa rollout status \
                          deployment/zaiqa-backend --timeout=180s &&
                        kubectl -n zaiqa set image \
                          deployment/zaiqa-frontend \
                          frontend="$NEW_FRONTEND" &&
                        verify_health
                    }

                    if deploy; then
                        echo "Kubernetes deployment successful."
                    else
                        echo "Deployment failed. Restoring previous images."

                        kubectl -n zaiqa set image \
                          deployment/zaiqa-backend \
                          backend="$OLD_BACKEND"

                        kubectl -n zaiqa set image \
                          deployment/zaiqa-frontend \
                          frontend="$OLD_FRONTEND"

                        verify_health

                        echo "Rollback completed."
                        exit 1
                    fi

                    kubectl -n zaiqa get pods
                '''
            }
        }

        stage('Selenium Automation') {
            steps {
                dir('selenium-tests') {
                    dir('reports') {
                        deleteDir()
                    }

                    dir('screenshots') {
                        deleteDir()
                    }

                    sh '''
                        set -eu
                        umask 077

                        export KUBECONFIG=$(mktemp)
                        trap 'rm -f "$KUBECONFIG"' EXIT

                        sudo -n /usr/local/sbin/zaiqa-jenkins-kubeconfig                           > "$KUBECONFIG"

                        FRONTEND_IP=$(kubectl -n zaiqa get svc frontend                           -o jsonpath='{.spec.clusterIP}')

                        test -n "$FRONTEND_IP"
                        test "$FRONTEND_IP" != "None"

                        export ZAIQA_BASE_URL="http://$FRONTEND_IP"

                        echo "Testing: $ZAIQA_BASE_URL"

                        PYTHON=/var/lib/jenkins/zaiqa-selenium/venv/bin/python

                        "$PYTHON" -m pip install -r requirements.txt
                        "$PYTHON" -m pip check

                        mkdir -p reports screenshots

                        curl -fsS --max-time 10                           "$ZAIQA_BASE_URL/api/health"                           > reports/application-health.json

                        "$PYTHON" -c '
import json
with open("reports/application-health.json") as f:
    data = json.load(f)
assert data.get("success") is True
assert data.get("db") == "connected"
print("Application and database are healthy.")
'

                        "$PYTHON" -m pytest -v -s                           test_browser.py test_zaiqa.py                           --html=reports/zaiqa-selenium-report.html                           --self-contained-html                           --junitxml=reports/zaiqa-junit.xml
                    '''
                }
            }

            post {
                always {
                    archiveArtifacts(
                        artifacts: 'selenium-tests/reports/*,selenium-tests/screenshots/*.png',
                        allowEmptyArchive: true
                    )

                    junit(
                        testResults: 'selenium-tests/reports/zaiqa-junit.xml',
                        allowEmptyResults: false
                    )
                }
            }
        }

    }

    post {
        success {
            echo 'Zaiqa Kubernetes CI/CD completed successfully!'
        }
        failure {
            echo 'Pipeline failed. Review the console output.'
        }
    }
}
