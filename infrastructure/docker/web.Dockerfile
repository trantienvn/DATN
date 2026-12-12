FROM node:22-bookworm-slim AS build
WORKDIR /srv
RUN npm install -g pnpm@9.15.0
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml tsconfig.base.json ./
COPY apps/web/package.json apps/web/
RUN pnpm --filter @aoe/web install --ignore-scripts --frozen-lockfile
COPY apps/web apps/web
RUN pnpm --filter @aoe/web build

FROM nginx:1.30-alpine
COPY infrastructure/nginx/web.conf /etc/nginx/conf.d/default.conf
COPY --from=build /srv/apps/web/dist/aoe-web/browser/ /usr/share/nginx/html/
