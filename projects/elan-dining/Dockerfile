FROM node:24-bookworm-slim AS build
WORKDIR /src
COPY package*.json ./
RUN npm ci --no-audit --no-fund
COPY . .
ENV NEXT_TELEMETRY_DISABLED=1
RUN npm run build && npm run verify

FROM node:24-bookworm-slim
WORKDIR /app
ENV PORT=3000 HOST_BIND=0.0.0.0 DATA_DIR=/app/data
COPY --from=build /src/dist/server ./dist/server
COPY server.mjs schedule.json ./
COPY drizzle ./drizzle
RUN mkdir data && chown node:node data
USER node
VOLUME ["/app/data"]
EXPOSE 3000
CMD ["node","server.mjs"]
