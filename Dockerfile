# syntax=docker/dockerfile:1.7

# -------- base --------
FROM node:22-alpine AS base
WORKDIR /workspace
RUN apk add --no-cache git && corepack enable && corepack prepare pnpm@9.15.4 --activate

# -------- lab-shared --------
# Cloned from the public GitHub repo at build time so lab-back can resolve
# its `file:../lab-shared` dependency without needing the host filesystem.
# The ADD line below pulls the latest commit metadata for the branch
# — Docker invalidates this layer (and everything below) whenever the
# branch's HEAD commit changes, so we always clone fresh.
FROM base AS shared
ARG LAB_SHARED_REF=main
ADD "https://api.github.com/repos/MateoGaviraghi/lab-shared/commits/${LAB_SHARED_REF}" /tmp/lab-shared-commit.json
RUN git clone --depth 1 --branch ${LAB_SHARED_REF} \
  https://github.com/MateoGaviraghi/lab-shared.git /workspace/lab-shared
WORKDIR /workspace/lab-shared
RUN pnpm install --frozen-lockfile && pnpm build

# -------- deps --------
FROM base AS deps
COPY --from=shared /workspace/lab-shared /workspace/lab-shared
WORKDIR /workspace/lab-back
COPY package.json pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile

# -------- build --------
FROM base AS build
COPY --from=shared /workspace/lab-shared /workspace/lab-shared
COPY --from=deps /workspace/lab-back/node_modules /workspace/lab-back/node_modules
WORKDIR /workspace/lab-back
COPY . .
RUN pnpm build

# -------- runtime --------
FROM node:22-alpine AS runtime
WORKDIR /app
ENV NODE_ENV=production
COPY --from=shared /workspace/lab-shared /workspace/lab-shared
COPY --from=deps /workspace/lab-back/node_modules ./node_modules
COPY --from=build /workspace/lab-back/dist ./dist
COPY package.json ./
EXPOSE 4000
CMD ["node", "dist/main.js"]
