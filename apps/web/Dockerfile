FROM node:24-bookworm-slim@sha256:873f586f3794f52281bd039bf02c048a0be08fde619338f9941bad1eb6b34530 AS node

FROM node AS dependencies
WORKDIR /workspace/apps/web
COPY apps/web/package.json apps/web/package-lock.json ./
RUN --mount=type=cache,target=/root/.npm npm ci --no-audit --no-fund

FROM dependencies AS build
ENV NEXT_TELEMETRY_DISABLED=1 \
    RENEWAL_STANDALONE=1 \
    RENEWAL_API_ORIGIN=http://api:8000
COPY services/api/openapi.json /workspace/services/api/openapi.json
COPY apps/web/app/ app/
COPY apps/web/features/ features/
COPY apps/web/lib/ lib/
COPY apps/web/scripts/ scripts/
COPY apps/web/next.config.ts apps/web/tsconfig.json ./
RUN npm run lint && npm run build

FROM mcr.microsoft.com/playwright:v1.65.1-noble@sha256:1507cbfc550a63a6b7396791ca4f00df17beb56342d2447b3f106c306f525579 AS browser
WORKDIR /workspace
COPY --from=dependencies /workspace/apps/web/package.json ./apps/web/package.json
COPY --from=dependencies /workspace/apps/web/node_modules/@playwright/test/ ./apps/web/node_modules/@playwright/test/
COPY --from=dependencies /workspace/apps/web/node_modules/playwright/ ./apps/web/node_modules/playwright/
COPY --from=dependencies /workspace/apps/web/node_modules/playwright-core/ ./apps/web/node_modules/playwright-core/
ENTRYPOINT ["node", "apps/web/node_modules/@playwright/test/cli.js", "test", "-c", "tests/e2e/playwright.config.cjs", "--output", "/results"]

FROM node AS web
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    HOSTNAME=0.0.0.0 \
    PORT=3000
WORKDIR /app
COPY --from=build --chown=node:node /workspace/apps/web/.next/standalone/ ./
COPY --from=build --chown=node:node /workspace/apps/web/.next/static/ ./.next/static/
USER node
CMD ["node", "server.js"]
