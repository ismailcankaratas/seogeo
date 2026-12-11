# syntax=docker/dockerfile:1
# Playwright image version must match the playwright version in pnpm-lock.yaml (1.66.0).
FROM mcr.microsoft.com/playwright:v1.66.0-noble
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 PNPM_HOME=/pnpm CI=true
RUN npm i -g pnpm@9
WORKDIR /app

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml tsconfig.base.json ./
COPY packages/core/package.json packages/core/
COPY packages/web/package.json packages/web/
# cli/mcp are not needed for the web image; a filtered install keeps it small
RUN pnpm install --frozen-lockfile --filter @seogeo/web... --prod=false --ignore-scripts

COPY packages/core packages/core
COPY packages/web packages/web
RUN pnpm --filter @seogeo/core build && pnpm --filter @seogeo/web build

# Railway volumes are mounted root-owned, so the server runs as root (Chromium launches without its sandbox, Playwright default).
ENV DATA_DIR=/data SEOGEO_ENABLE_AUDITS=1 HOSTNAME=0.0.0.0 PORT=3000
EXPOSE 3000
WORKDIR /app/packages/web
CMD ["sh", "-c", "exec node_modules/.bin/next start -H 0.0.0.0 -p ${PORT:-3000}"]
