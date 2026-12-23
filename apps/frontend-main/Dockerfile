FROM node:26.15.1-bookworm-slim@sha256:91800df00693b328158b9ed5ed77eb28d63afdba500fed37789eed57dc17e214 AS builder
WORKDIR /usr/src/app
# copy root workspace manifests to resolve workspace packages
COPY package.json package-lock.json ./
# copy workspace packages and app source
COPY packages ./packages
COPY apps/frontend-main ./apps/frontend-main

# install all workspace dependencies (no audit to speed up)
RUN npm ci --no-audit --no-fund

WORKDIR /usr/src/app/apps/frontend-main
RUN npm run build

FROM node:26.15.1-bookworm-slim@sha256:91800df00693b328158b9ed5ed77eb28d63afdba500fed37789eed57dc17e214 AS runner
WORKDIR /usr/src/app
ENV NODE_ENV=production
# copy built app and node_modules from builder
COPY --from=builder /usr/src/app/apps/frontend-main /usr/src/app
COPY --from=builder /usr/src/app/node_modules /usr/src/app/node_modules
EXPOSE 3000
CMD [ "npm", "run", "start" ]
