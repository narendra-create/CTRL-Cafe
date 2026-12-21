# syntax=docker/dockerfile:1

# using node 24 because current 25 version is on end of life
ARG NODE_VERSION=24-slim

# Stage 1 - Installing full dependencies because dirzzle and next build requires them
FROM node:${NODE_VERSION} AS deps
WORKDIR /app

COPY package.json package-lock.json ./
RUN --mount=type=cache,target=/root/.npm \
 npm ci --no-audit --no-fund

# Stage 2 - Drizzle database migration runner target
# This stage has to be build and run separately when applying migrations
FROM deps AS migrator
WORKDIR /app

ENV NODE_ENV=production

COPY package.json tsconfig.json drizzle.config.ts ./
COPY drizzle ./drizzle
COPY src/db ./src/db

USER node
CMD [ "./node_modules/.bin/drizzle-kit", "migrate" ]

# Stage 3 - Building next js in this stage - next 16.3.8
FROM node:${NODE_VERSION} AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .

ENV NODE_ENV=production
# Some variables for env file
ARG NEXT_PUBLIC_SUPABASE_URL
ARG NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
ARG NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME
ARG NEXT_PUBLIC_CLOUDINARY_API_KEY
ARG NEXT_PUBLIC_RAZORPAY_KEY
ARG NEXT_PUBLIC_SUPPORT_EMAIL
ARG NEXT_PUBLIC_SITE_URL

ENV NEXT_PUBLIC_SUPABASE_URL=${NEXT_PUBLIC_SUPABASE_URL}
ENV NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=${NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY}
ENV NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME=${NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME}
ENV NEXT_PUBLIC_CLOUDINARY_API_KEY=${NEXT_PUBLIC_CLOUDINARY_API_KEY}
ENV NEXT_PUBLIC_RAZORPAY_KEY=${NEXT_PUBLIC_RAZORPAY_KEY}
ENV NEXT_PUBLIC_SITE_URL=${NEXT_PUBLIC_SITE_URL}
ENV NEXT_PUBLIC_SUPPORT_EMAIL=${NEXT_PUBLIC_SUPPORT_EMAIL}

RUN --mount=type=cache,target=/app/.next/cache \
DATABASE_URL="${DATABASE_URL:-postgresql://postgres:postgres@127.0.0.1:5432/postgres}" \
UPSTASH_REDIS_REST_URL="${UPSTASH_REDIS_REST_URL:-https://placeholder.upstash.io}" \
UPSTASH_REDIS_REST_TOKEN="${UPSTASH_REDIS_REST_TOKEN:-placeholderupstash}" \
RESEND_API_KEY="${RESEND_API_KEY:-placeholderresend}" \
RAZORPAY_SECRET="${RAZORPAY_SECRET:-placeholderrazorpays}" \
NEXT_PUBLIC_RAZORPAY_KEY="${NEXT_PUBLIC_RAZORPAY_KEY:-placeholderrazorpayk}" \
 npm run build

# Stage 4 - Runner stage
FROM node:${NODE_VERSION} AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=3000
ENV HOSTNAME="0.0.0.0"

COPY --from=builder --chown=node:node /app/.next/standalone ./
COPY --from=builder --chown=node:node /app/.next/static ./.next/static
COPY --from=builder --chown=node:node /app/public ./public

RUN mkdir -p /app/.next/cache && chown -R node:node /app/.next

USER node

EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
 CMD [ "node", "-e", "fetch('http://127.0.0.1:' + (process.env.PORT || 3000) + '/api/healthCheck').then((r) => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))" ]

CMD [ "node", "server.js"]