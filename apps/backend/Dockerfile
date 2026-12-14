# syntax=docker/dockerfile:1.7
FROM node:22.23.4-alpine AS base
ENV PNPM_HOME="/pnpm"
ENV PATH="$PNPM_HOME:$PATH"
RUN corepack enable && corepack prepare pnpm@9.15.0 --activate
WORKDIR /app

FROM base AS deps
COPY pnpm-lock.yaml pnpm-workspace.yaml package.json .npmrc ./
COPY apps/backend/package.json ./apps/backend/package.json
COPY apps/storefront/package.json ./apps/storefront/package.json
RUN pnpm install --frozen-lockfile --filter @voltra/backend...

FROM deps AS builder
ARG MEDUSA_BACKEND_URL=http://localhost:9000
ARG MEDUSA_ADMIN_BACKEND_URL=
ENV MEDUSA_BACKEND_URL=${MEDUSA_BACKEND_URL}
ENV MEDUSA_ADMIN_BACKEND_URL=${MEDUSA_ADMIN_BACKEND_URL}
COPY apps/backend ./apps/backend
RUN pnpm --filter @voltra/backend build

FROM node:22.23.4-alpine AS runner
ENV PNPM_HOME="/pnpm"
ENV PATH="$PNPM_HOME:$PATH"
ENV NODE_ENV=production
RUN apk add --no-cache curl && corepack enable && corepack prepare pnpm@9.15.0 --activate
WORKDIR /app/apps/backend

COPY --from=deps /app/node_modules /app/node_modules
COPY --from=deps /app/apps/backend/node_modules ./node_modules
COPY --from=builder /app/apps/backend/package.json ./package.json
COPY --from=builder /app/apps/backend/medusa-config.ts ./medusa-config.ts
COPY --from=builder /app/apps/backend/tsconfig.json ./tsconfig.json
COPY --chown=node:node --from=builder /app/apps/backend/static ./static
COPY --chown=node:node --from=builder /app/apps/backend/src ./src
COPY --chown=node:node --from=builder /app/apps/backend/.medusa ./.medusa
COPY --chown=node:node --from=builder /app/apps/backend/static ./.medusa/server/static

USER node
EXPOSE 9000

HEALTHCHECK --interval=30s --timeout=5s --start-period=60s --retries=3 \
  CMD curl -f http://localhost:9000/health || exit 1

CMD ["sh", "-c", "cd /app/apps/backend/.medusa/server && /app/apps/backend/node_modules/.bin/medusa start"]
