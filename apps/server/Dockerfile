FROM node:22-alpine AS base
ENV PNPM_HOME="/pnpm"
ENV PATH="$PNPM_HOME:$PATH"
RUN corepack enable && corepack prepare pnpm@11.25.0 --activate

FROM base AS pruner
WORKDIR /app
RUN npm install -g turbo@^2.11.17
COPY . .
RUN turbo prune server --docker

FROM base AS builder
RUN apk add --no-cache openssl python3 make g++
WORKDIR /app
ENV CI=true
ENV HUSKY=0

COPY --from=pruner /app/out/json/ .
RUN --mount=type=cache,id=pnpm,target=/pnpm/store pnpm install --frozen-lockfile

COPY --from=pruner /app/out/full/ .

ENV DATABASE_URL="postgresql://placeholder:placeholder@localhost:5432/placeholder"
RUN pnpm --filter server build \
  && find /app/apps/server/dist -type f \( -name "*.map" -o -name "*.d.ts" \) -delete

FROM base AS prod-deps
RUN apk add --no-cache openssl python3 make g++
WORKDIR /app
ENV CI=true
ENV HUSKY=0

COPY --from=pruner /app/out/json/ .
RUN --mount=type=cache,id=pnpm,target=/pnpm/store pnpm install --prod --frozen-lockfile

FROM node:22-alpine AS runner
WORKDIR /app/apps/server

RUN apk add --no-cache openssl curl \
  && mkdir -p /home/node/.pm2 \
  && chown -R node:node /home/node/.pm2

ENV NODE_ENV=production
ENV PORT=5000
ENV HOST=0.0.0.0
ENV PM2_HOME=/home/node/.pm2

COPY --chown=node:node --from=prod-deps /app/node_modules /app/node_modules
COPY --chown=node:node --from=prod-deps /app/apps/server/node_modules ./node_modules
COPY --chown=node:node --from=builder /app/apps/server/package.json ./package.json
COPY --chown=node:node --from=builder /app/apps/server/dist ./dist
COPY --chown=node:node --from=builder /app/apps/server/src/generated/prisma ./src/generated/prisma
COPY --chown=node:node --from=builder /app/apps/server/prisma ./prisma
COPY --chown=node:node --from=builder /app/apps/server/prisma7.config.ts ./prisma7.config.ts
COPY --chown=node:node --from=builder /app/apps/server/ecosystem.config.cjs ./ecosystem.config.cjs

USER node

EXPOSE 5000

HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
  CMD curl -f http://localhost:5000/ping || exit 1

CMD ["npm", "start"]
