# syntax=docker/dockerfile:1.7
#
# Monorepo Dockerfile for @actitud/back.
#
# IMPORTANT: Build context MUST be the repo root (not apps/back/) so pnpm
# can see the workspace and resolve @lab/shared from packages/shared.
#
# Railway config:
#   Root Directory:   /          (leave empty or "/")
#   Dockerfile Path:  apps/back/Dockerfile
#   Healthcheck Path: /healthz

# -------- base --------
FROM node:22-alpine AS base
WORKDIR /workspace
RUN corepack enable && corepack prepare pnpm@9.15.4 --activate

# -------- deps --------
# Copy lockfile + workspace manifest + each package's package.json so pnpm
# can resolve the dependency graph without copying the whole source tree
# (better Docker layer cache: deps don't rebuild when only source changes).
FROM base AS deps
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/back/package.json apps/back/
COPY apps/front/package.json apps/front/
COPY packages/shared/package.json packages/shared/
RUN pnpm install --frozen-lockfile --filter @actitud/back... --filter @lab/shared

# -------- build --------
FROM base AS build
COPY --from=deps /workspace/node_modules ./node_modules
COPY --from=deps /workspace/apps/back/node_modules ./apps/back/node_modules
COPY --from=deps /workspace/packages/shared/node_modules ./packages/shared/node_modules
COPY . .
RUN pnpm --filter @lab/shared build
RUN pnpm --filter @actitud/back build

# -------- runtime --------
FROM node:22-alpine AS runtime
WORKDIR /app
ENV NODE_ENV=production
COPY --from=build /workspace/node_modules ./node_modules
COPY --from=build /workspace/apps/back/node_modules ./apps/back/node_modules
COPY --from=build /workspace/apps/back/dist ./apps/back/dist
COPY --from=build /workspace/apps/back/package.json ./apps/back/package.json
COPY --from=build /workspace/packages/shared/dist ./packages/shared/dist
COPY --from=build /workspace/packages/shared/package.json ./packages/shared/package.json
COPY --from=build /workspace/packages/shared/node_modules ./packages/shared/node_modules
COPY --from=build /workspace/package.json ./package.json
COPY --from=build /workspace/pnpm-workspace.yaml ./pnpm-workspace.yaml
EXPOSE 4000
CMD ["node", "apps/back/dist/main.js"]
