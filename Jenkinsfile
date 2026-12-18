pipeline {
    agent { label 'smarthome-prod' }
    options {
        disableConcurrentBuilds()
        skipDefaultCheckout()
        timeout(time: 40, unit: 'MINUTES')
    }
    stages {
        stage('Kaynak kod') {
            steps {
                checkout scm
                script {
                    env.RELEASE = sh(script: 'git rev-parse HEAD', returnStdout: true).trim() + '-' + env.BUILD_NUMBER
                }
            }
        }
        stage('API testleri') {
            steps {
                sh '''
                    docker build --target test -f apps/api/Dockerfile -t "smarthome-test:$RELEASE" .
                    docker run --rm --network none "smarthome-test:$RELEASE"
                '''
            }
        }
        stage('Canlı imajları derle') {
            steps {
                sh '''
                    docker build -f apps/api/Dockerfile -t "smarthome-api:$RELEASE" .
                    docker build -f apps/web/Dockerfile -t "smarthome-web:$RELEASE" .
                '''
            }
        }
        stage('Yayınla ve doğrula') {
            steps {
                sh '''
                    docker compose -f compose.prod.yaml config --quiet
                    docker compose -f compose.prod.yaml up -d --no-build --wait --wait-timeout 120
                    curl -fsS --max-time 10 http://127.0.0.1:3000/ -o /dev/null
                    status=$(curl -sS --max-time 10 -o /dev/null -w '%{http_code}' http://127.0.0.1:3000/api/me)
                    test "$status" = 401
                    echo "Yayın doğrulandı: $RELEASE"
                '''
            }
        }
    }
}
