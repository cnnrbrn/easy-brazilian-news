# Build from the repo root: docker build -f apps/api/Dockerfile .
# The API imports @ebn/contracts, so the whole workspace is the build context.

FROM node:22-slim AS build
# Corepack installs the pnpm version pinned in the root package.json.
RUN corepack enable
WORKDIR /repo

COPY . .
RUN --mount=type=cache,target=/root/.local/share/pnpm/store \
    pnpm install --frozen-lockfile --filter @ebn/api...
# The trailing ... builds @ebn/contracts first, then the API.
RUN pnpm --filter @ebn/api... run build
# A standalone copy of the API with its production packages, and contracts copied in.
RUN pnpm --filter @ebn/api deploy --legacy --prod /out


FROM node:22-slim
ENV NODE_ENV=production
WORKDIR /app

COPY --from=build /out/package.json ./
COPY --from=build /out/node_modules ./node_modules
COPY --from=build /out/dist ./dist
COPY --from=build /out/drizzle ./drizzle
# Example thumbnails, sent to OpenAI as style references.
COPY --from=build /out/assets ./assets
# Supabase signs its certificates with its own CA, which Node doesn't trust by default.
COPY --from=build /out/certs ./certs

# The files are owned by root, so the app can't change its own code.
USER node
EXPOSE 3000
CMD ["node", "dist/main.js"]
