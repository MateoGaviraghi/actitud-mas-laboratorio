# syntax=docker/dockerfile:1.7

# -------- base --------
FROM node:22-alpine AS base
WORKDIR /app
RUN corepack enable && corepack prepare pnpm@9.15.4 --activate

# -------- deps --------
# `@lab/shared` is aliased in package.json to @mateogaviraghi/lab-shared on
# GitHub Packages. pnpm reads the registry URL from .npmrc and the auth token
# from the NPM_TOKEN build arg → env var. Railway must pass NPM_TOKEN as a
# build arg (Settings → Variables → Build args).
FROM base AS deps
ARG NPM_TOKEN
ENV NPM_TOKEN=${NPM_TOKEN}
COPY package.json pnpm-lock.yaml .npmrc ./
RUN pnpm install --frozen-lockfile

# -------- build --------
FROM base AS build
ARG NPM_TOKEN
ENV NPM_TOKEN=${NPM_TOKEN}
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN pnpm build

# -------- runtime --------
FROM node:22-alpine AS runtime
WORKDIR /app
ENV NODE_ENV=production
COPY --from=deps /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
COPY package.json ./
EXPOSE 4000
CMD ["node", "dist/main.js"]
