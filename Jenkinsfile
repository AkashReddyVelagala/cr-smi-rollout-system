pipeline {
    agent any

    environment {
        BACKEND_IMAGE     = 'cr-smi-backend'
        FRONTEND_IMAGE    = 'cr-smi-frontend'
        IMAGE_TAG         = "${env.BUILD_NUMBER}"
        DB_HOST           = 'cr-smi-postgres'
        BACKEND_HOST_PORT = '8080'
        FRONTEND_HOST_PORT = '3000'
        // Safe: Only references the Credential IDs stored inside Jenkins
        POSTGRES_DB       = 'cr_smi_db'
        POSTGRES_USER     = credentials('cr-smi-db-user')
        POSTGRES_PASSWORD = credentials('cr-smi-db-password')
    }

    stages {
        stage('1. Checkout Source') {
            steps {
                checkout scm
            }
        }

        stage('2. Build Backend') {
            steps {
                dir('backend/cr-smi-backend') {
                    sh 'mvn clean package -DskipTests -B'
                }
            }
        }

        stage('3. Build Frontend') {
            steps {
                dir('frontend/cr-smi-frontend') {
                    sh 'npm ci'
                    sh 'npm run build'
                }
            }
        }

        stage('4. Build Docker Images') {
            steps {
                sh "docker build -t ${BACKEND_IMAGE}:${IMAGE_TAG} -t ${BACKEND_IMAGE}:latest ./backend/cr-smi-backend"
                sh "docker build -t ${FRONTEND_IMAGE}:${IMAGE_TAG} -t ${FRONTEND_IMAGE}:latest ./frontend/cr-smi-frontend"
            }
        }

        stage('5. Deploy to Local Host') {
            steps {
                sh '''
                    docker compose -f docker-compose-prod.yml down --remove-orphans
                    docker compose -f docker-compose-prod.yml up -d
                '''
            }
        }

        stage('6. Health Check') {
            steps {
                sh '''
                    echo "Waiting for backend to start..."
                    for i in $(seq 1 30); do
                        if curl -sf http://localhost:${BACKEND_HOST_PORT}/actuator/health >/dev/null 2>&1 || curl -sf http://localhost:${BACKEND_HOST_PORT}/v3/api-docs >/dev/null 2>&1; then
                            echo "Backend is healthy!"
                            exit 0
                        fi
                        sleep 3
                    done
                    echo "Backend health check timed out."
                    docker compose -f docker-compose-prod.yml logs backend
                    exit 1
                '''
            }
        }
    }

    post {
        always {
            sh 'docker image prune -f'
        }
        success {
            echo "CI/CD Pipeline Passed! Images built & deployed: ${BACKEND_IMAGE}:${IMAGE_TAG} & ${FRONTEND_IMAGE}:${IMAGE_TAG}"
        }
        failure {
            sh 'docker compose -f docker-compose-prod.yml logs --tail=50'
        }
    }
}