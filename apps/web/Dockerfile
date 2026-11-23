# Build from the repo root: docker build -f apps/web/Dockerfile .
# The web app imports @ebn/contracts, so the whole workspace is the build context.

FROM node:22-slim AS build
# Corepack installs the pnpm version pinned in the root package.json.
RUN corepack enable
WORKDIR /repo

COPY . .
RUN --mount=type=cache,target=/root/.local/share/pnpm/store \
    pnpm install --frozen-lockfile --filter @ebn/web...
# The trailing ... builds @ebn/contracts first, then the web app.
RUN pnpm --filter @ebn/web... run build


FROM node:22-slim
ENV NODE_ENV=production
WORKDIR /app

# Nitro bundles the server and copies in the packages it uses, so .output runs on its own.
COPY --from=build /repo/apps/web/.output ./.output

# The files are owned by root, so the app can't change its own code.
USER node
EXPOSE 3000
CMD ["node", ".output/server/index.mjs"]
