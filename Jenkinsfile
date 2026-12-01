pipeline {
    agent any

    environment {
        BACKEND_IMAGE  = 'cr-smi-backend'
        FRONTEND_IMAGE = 'cr-smi-frontend'
        IMAGE_TAG      = "${env.BUILD_NUMBER}"
	    DB_HOST        = 'cr-smi-postgres'
        // Safe: Only references the Credential IDs stored inside Jenkins
        POSTGRES_USER     = credentials('cr-smi-db-user')
        POSTGRES_PASSWORD = credentials('cr-smi-db-password')

    }

    stages {
        stage('1. Checkout Source') {
            steps {
                checkout scm
            }
        }

        stage('2. Backend ') {
            steps {
                dir('backend/cr-smi-backend') {
                    sh 'mvn clean test -B'
                }
            }
            post {
                always {
                    junit allowEmptyResults: true, testResults: 'backend/cr-smi-backend/target/surefire-reports/*.xml'
                }
            }
        }

        stage('3. Frontend') {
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
                    docker compose down --remove-orphans
                    docker compose -f docker-compose-prod.yml up -d
                '''
            }
        }

        stage('6. Health Check') {
            steps {
                sh '''
                    echo "Waiting for backend to start..."
                    for i in $(seq 1 15); do
                        if curl -sf http://localhost:${BACKEND_HOST_PORT}/actuator/health >/dev/null 2>&1 || curl -sf http://localhost:${BACKEND_HOST_PORT}/v3/api-docs >/dev/null 2>&1; then
                            echo "Backend is healthy!"
                            exit 0
                        fi
                        sleep 3
                    done
                    echo "Backend health check timed out."
                    docker compose logs backend
                    exit 1
                '''
            }
        }
    }

    post {
        success {
            echo "CI/CD Pipeline Passed! Images built: ${BACKEND_IMAGE}:${IMAGE_TAG} & ${FRONTEND_IMAGE}:${IMAGE_TAG}"
        }
        failure {
            echo "CI/CD Pipeline Failed — check stage logs above."
        }
    }
}