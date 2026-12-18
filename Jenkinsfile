pipeline {
    agent any

    options {
        timestamps()
        disableConcurrentBuilds()
    }

    environment {
        PROD_ENV_FILE = '/opt/smarthome/.env'
        COMPOSE_PROJECT_NAME = 'smarthome-prod'
    }

    stages {
        stage('Validate Environment') {
            steps {
                sh '''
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

        stage('Build & Deploy') {
            steps {
                sh '''
                    set -euo pipefail
                    docker compose -f compose.prod.yaml --env-file "$PROD_ENV_FILE" up -d --build --remove-orphans
                '''
            }
        }

        stage('Verify Health') {
            steps {
                sh '''
                    set -euo pipefail
                    set -a
                    . "$PROD_ENV_FILE"
                    set +a

                    WEB_PORT="${PORT:-3000}"
                    curl -fsS --retry 20 --retry-all-errors --retry-delay 2 http://127.0.0.1:8000/openapi.json >/dev/null
                    curl -fsS --retry 20 --retry-all-errors --retry-delay 2 "http://127.0.0.1:${WEB_PORT}" >/dev/null
                    docker compose -f compose.prod.yaml ps
                    docker image prune -f >/dev/null || true
                '''
            }
        }
    }

    post {
        failure {
            sh 'docker compose -f compose.prod.yaml logs --tail=80 || true'
        }
    }
}
