FROM node:22-bookworm-slim AS build
WORKDIR /srv
COPY package.json package-lock.json ./
COPY apps/web/package.json apps/web/package.json
COPY apps/mobile/package.json apps/mobile/package.json
COPY packages/shared-types/package.json packages/shared-types/package.json
RUN npm ci --workspace=@home/web --workspace=@home/shared --no-audit --no-fund
COPY packages/shared-types packages/shared-types
COPY apps/web apps/web
ENV DOCKER_STANDALONE=1 NEXT_TELEMETRY_DISABLED=1 API_INTERNAL_URL=http://127.0.0.1:8000
RUN npm run test:client && npm run build -w @home/web -- --webpack

FROM node:22-bookworm-slim AS runtime
WORKDIR /srv
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 HOSTNAME=127.0.0.1 PORT=3000
COPY --from=build --chown=node:node /srv/apps/web/.next/standalone/ ./
COPY --from=build --chown=node:node /srv/apps/web/.next/static/ ./apps/web/.next/static/
USER node
CMD ["node", "apps/web/server.js"]
