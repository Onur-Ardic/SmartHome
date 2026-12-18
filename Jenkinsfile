pipeline {
    agent any

    options {
        timestamps()
        disableConcurrentBuilds()
        skipDefaultCheckout()
        timeout(time: 40, unit: 'MINUTES')
    }

    environment {
        PROD_ENV_FILE = '/opt/smarthome/.env'
    }

    stages {
        stage('Kaynak kod') {
            steps {
                checkout scm
                script {
                    env.RELEASE = sh(script: 'git rev-parse --short HEAD', returnStdout: true).trim() + '-' + env.BUILD_NUMBER
                }
            }
        }

        stage('Ortam kontrolü') {
            steps {
                sh '''#!/usr/bin/env bash
                    set -euo pipefail
                    if [ ! -r "$PROD_ENV_FILE" ]; then
                        echo "ERROR: $PROD_ENV_FILE bulunamadi veya okunamiyor."
                        exit 1
                    fi

                    set -a
                    . "$PROD_ENV_FILE"
                    set +a

                    case "${DATABASE_URL:-}" in
                        postgresql+psycopg://*) ;;
                        *)
                            echo "ERROR: DATABASE_URL 'postgresql+psycopg://' ile baslamalidir."
                            exit 1
                            ;;
                    esac

                    if [ -z "${JWT_SECRET:-}" ] || [ "${#JWT_SECRET}" -lt 32 ]; then
                        echo "ERROR: JWT_SECRET en az 32 karakter olmalidir."
                        exit 1
                    fi

                    if [ -z "${WEB_ORIGIN:-}" ]; then
                        echo "ERROR: WEB_ORIGIN tanimli degil (ornek: https://alanadiniz.com veya http://SUNUCU_IP:3000)."
                        exit 1
                    fi
                '''
            }
        }

        stage('API testleri') {
            steps {
                sh '''#!/usr/bin/env bash
                    set -euo pipefail
                    docker build --target test -f apps/api/Dockerfile -t "smarthome-test:$RELEASE" .
                    docker run --rm --network none "smarthome-test:$RELEASE"
                '''
            }
        }

        stage('Canlı imajları derle') {
            steps {
                sh '''#!/usr/bin/env bash
                    set -euo pipefail
                    docker build -f apps/api/Dockerfile -t "smarthome-api:$RELEASE" .
                    docker build -f apps/web/Dockerfile -t "smarthome-web:$RELEASE" .
                '''
            }
        }

        stage('Yayınla ve doğrula') {
            steps {
                sh '''#!/usr/bin/env bash
                    set -euo pipefail
                    set -a
                    . "$PROD_ENV_FILE"
                    set +a

                    WEB_PORT="${PORT:-3000}"
                    docker compose -f compose.prod.yaml --env-file "$PROD_ENV_FILE" config --quiet
                    docker compose -f compose.prod.yaml --env-file "$PROD_ENV_FILE" up -d --no-build --wait --wait-timeout 120
                    curl -fsS --max-time 10 "http://127.0.0.1:${WEB_PORT}/" -o /dev/null
                    status=$(curl -sS --max-time 10 -o /dev/null -w '%{http_code}' "http://127.0.0.1:${WEB_PORT}/api/me")
                    test "$status" = 401
                    docker compose -f compose.prod.yaml ps
                    echo "Yayın doğrulandı: $RELEASE"
                '''
            }
        }
    }

    post {
        failure {
            sh 'docker compose -f compose.prod.yaml logs --tail=80 || true'
        }
        always {
            sh '''#!/usr/bin/env bash
                if [ -n "${RELEASE:-}" ]; then
                    docker rmi "smarthome-test:$RELEASE" >/dev/null 2>&1 || true
                fi
                docker image prune -f >/dev/null 2>&1 || true
            '''
        }
    }
}
