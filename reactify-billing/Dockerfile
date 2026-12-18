# Digital Billing System - self-host image
# Build context: reactify-billing/ (set Base Directory to /reactify-billing in Coolify).

FROM node:22-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

FROM node:22-alpine AS builder
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
# Public values are written into the browser bundle at build time.
ARG NEXT_PUBLIC_APP_URL=""
ARG NEXT_PUBLIC_ROOT_DOMAIN=""
ENV NEXT_PUBLIC_APP_URL=$NEXT_PUBLIC_APP_URL \
    NEXT_PUBLIC_ROOT_DOMAIN=$NEXT_PUBLIC_ROOT_DOMAIN
COPY --from=deps /app/node_modules ./node_modules
COPY . .
# `npm run build` runs `prisma generate && next build`.
# It does not need DATABASE_URL or a running database.
RUN npm run build

FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production \
    HOSTNAME=0.0.0.0 \
    PORT=3000 \
    NEXT_TELEMETRY_DISABLED=1
RUN apk add --no-cache curl && addgroup -S app && adduser -S app -G app
COPY --chown=app:app --from=builder /app/public ./public
COPY --chown=app:app --from=builder /app/.next ./.next
COPY --chown=app:app --from=builder /app/node_modules ./node_modules
COPY --chown=app:app --from=builder /app/package.json ./package.json
COPY --chown=app:app --from=builder /app/package-lock.json ./package-lock.json
COPY --chown=app:app --from=builder /app/prisma ./prisma
COPY --chown=app:app --from=builder /app/prisma.config.ts ./prisma.config.ts
COPY --chown=app:app --from=builder /app/next.config.ts ./next.config.ts
USER app
EXPOSE 3000
# Liveness only: the route does not touch the database. Use the runtime port.
HEALTHCHECK --interval=30s --timeout=5s --start-period=40s --retries=3 \
  CMD curl -fsS "http://127.0.0.1:${PORT:-3000}/api/health" || exit 1
# Apply migrations first. If a migration fails, stop and show the error so the
# host marks the deploy as failed instead of serving pages with a bad schema.
CMD ["sh", "-c", "npx prisma migrate deploy || { echo '[startup] Database migration failed. Check DATABASE_URL and migration logs.' >&2; exit 1; }; exec node_modules/.bin/next start -H 0.0.0.0 -p ${PORT:-3000}"]
