# One build, two images: `docker build --target api` or `--target web`.
FROM node:26-slim AS build
ENV NEXT_TELEMETRY_DISABLED=1
WORKDIR /src
COPY pnpm-lock.yaml pnpm-workspace.yaml package.json ./
# Node 25+ no longer ships corepack; install the pnpm that package.json pins.
RUN npm install -g "$(node -p 'require("./package.json").packageManager')"
COPY apps/api/package.json apps/api/
COPY apps/web/package.json apps/web/
COPY packages/db/package.json packages/db/
RUN pnpm install --frozen-lockfile
COPY . .
RUN pnpm -r build \
 && pnpm --filter @liveopenjournal/api deploy --prod --legacy /out/api

FROM node:26-slim AS api
ENV NODE_ENV=production PORT=3001
WORKDIR /app
COPY --from=build /out/api ./
USER node
EXPOSE 3001
HEALTHCHECK CMD node -e "fetch('http://127.0.0.1:'+process.env.PORT+'/health').then(r=>process.exit(r.ok?0:1),()=>process.exit(1))"
CMD ["node", "dist/server.js"]

FROM node:26-slim AS web
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 PORT=3000 HOSTNAME=0.0.0.0
WORKDIR /app
COPY --from=build /src/apps/web/.next/standalone ./
COPY --from=build /src/apps/web/.next/static ./apps/web/.next/static
USER node
EXPOSE 3000
HEALTHCHECK CMD node -e "fetch('http://127.0.0.1:'+process.env.PORT+'/health').then(r=>process.exit(r.ok?0:1),()=>process.exit(1))"
CMD ["node", "apps/web/server.js"]
