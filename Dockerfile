FROM node:24-bookworm-slim
RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY package*.json prisma.config.ts ./
COPY prisma ./prisma
RUN npm ci
COPY frontend/package*.json ./frontend/
RUN npm --prefix frontend ci
COPY . .
RUN npm --prefix frontend run build && npm run typecheck
ENV NODE_ENV=production
ENV DATABASE_URL=file:/data/dev.db
CMD ["sh", "-ec", "test -d /data && touch /data/dev.db && node scripts/migrate.cjs && exec ./node_modules/.bin/tsx src/server.ts"]
