# syntax=docker/dockerfile:1.7
FROM node:22.23.4-alpine AS base
ENV PNPM_HOME="/pnpm"
ENV PATH="$PNPM_HOME:$PATH"
RUN corepack enable && corepack prepare pnpm@9.15.0 --activate
WORKDIR /app

FROM base AS deps
COPY pnpm-lock.yaml pnpm-workspace.yaml package.json .npmrc ./
COPY apps/storefront/package.json ./apps/storefront/package.json
COPY apps/backend/package.json ./apps/backend/package.json
RUN pnpm install --frozen-lockfile --filter @corewave/storefront...

FROM deps AS builder
ARG NEXT_PUBLIC_MEDUSA_BACKEND_URL=https://api.corewave.com.au
ARG NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY=pk_placeholder_build
ARG NEXT_PUBLIC_BASE_URL=https://corewave.com.au
ARG NEXT_PUBLIC_DEFAULT_REGION=au
ENV NEXT_PUBLIC_MEDUSA_BACKEND_URL=$NEXT_PUBLIC_MEDUSA_BACKEND_URL
ENV NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY=$NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY
ENV NEXT_PUBLIC_BASE_URL=$NEXT_PUBLIC_BASE_URL
ENV NEXT_PUBLIC_DEFAULT_REGION=$NEXT_PUBLIC_DEFAULT_REGION
ENV NEXT_TELEMETRY_DISABLED=1

COPY apps/storefront ./apps/storefront
RUN pnpm --filter @corewave/storefront build

FROM node:22.23.4-alpine AS runner
ENV PNPM_HOME="/pnpm"
ENV PATH="$PNPM_HOME:$PATH"
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=8000
WORKDIR /app/apps/storefront

COPY --from=deps /app/node_modules /app/node_modules
COPY --from=deps /app/apps/storefront/node_modules ./node_modules
COPY --from=builder /app/apps/storefront/package.json ./package.json
COPY --from=builder /app/apps/storefront/next.config.js ./next.config.js
COPY --from=builder /app/apps/storefront/check-env-variables.js ./check-env-variables.js
COPY --chown=node:node --from=builder /app/apps/storefront/public ./public
COPY --chown=node:node --from=builder /app/apps/storefront/.next ./.next

USER node
EXPOSE 8000

HEALTHCHECK --interval=30s --timeout=5s --start-period=45s --retries=3 \
  CMD wget -qO- http://localhost:8000/api/health >/dev/null 2>&1 || exit 1

CMD ["./node_modules/.bin/next", "start", "-p", "8000"]
