FROM node:24-bookworm-slim AS base
RUN apt-get update && apt-get install -y --no-install-recommends openssl && rm -rf /var/lib/apt/lists/*
WORKDIR /app/apps/api

FROM base AS build
COPY apps/api/package*.json ./
RUN npm ci
COPY apps/api/tsconfig.json apps/api/prisma.config.ts ./
COPY apps/api/prisma ./prisma
COPY apps/api/src ./src
RUN npm run build && npm prune --omit=dev

FROM base AS runtime
ENV NODE_ENV=production
COPY --from=build --chown=node:node /app/apps/api/node_modules ./node_modules
COPY --from=build --chown=node:node /app/apps/api/dist ./dist
COPY --from=build --chown=node:node /app/apps/api/package*.json ./
COPY --from=build --chown=node:node /app/apps/api/prisma.config.ts ./
COPY --from=build --chown=node:node /app/apps/api/prisma ./prisma
COPY --chown=node:node docs/openapi.yaml /app/docs/openapi.yaml
USER node
EXPOSE 4000
CMD ["sh", "-c", "npm run migrate && exec node dist/server.js"]
