FROM node:22-bookworm-slim AS base
RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates && rm -rf /var/lib/apt/lists/*
WORKDIR /srv

FROM base AS workspace
RUN npm install -g pnpm@9.15.0
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml tsconfig.base.json ./
COPY apps/api/package.json apps/api/
COPY packages/validation/package.json packages/validation/
COPY database/schema.prisma database/

FROM workspace AS build
RUN pnpm install --frozen-lockfile && pnpm db:generate
COPY packages/validation packages/validation
COPY apps/api apps/api
RUN pnpm --filter @icourses/validation build && pnpm --filter @icourses/api build

FROM workspace AS production
RUN pnpm install --prod --frozen-lockfile

FROM base AS runtime
ENV NODE_ENV=production
COPY --from=production /srv/ ./
COPY --from=build /srv/packages/validation/dist packages/validation/dist
COPY --from=build /srv/apps/api/dist apps/api/dist
COPY database/migrations database/migrations
COPY database/seed-demo.mjs database/
COPY infrastructure/docker/entrypoint.sh /usr/local/bin/api-entrypoint
RUN mkdir -p storage/documents && chown -R node:node storage && chmod 755 /usr/local/bin/api-entrypoint
WORKDIR /srv/apps/api
USER node
EXPOSE 3000
ENTRYPOINT ["api-entrypoint"]
CMD ["node", "dist/index.js"]
