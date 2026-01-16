# ============================================
# Stage 1: Base & Dependencies
# ============================================
FROM node:20-alpine AS base

# Install pnpm
ENV PNPM_HOME="/pnpm"
ENV PATH="$PNPM_HOME:$PATH"
RUN corepack enable

WORKDIR /app

COPY package.json pnpm-lock.yaml ./
COPY prisma ./prisma/

# Install dependencies (frozen lockfile for speed & consistency)
FROM base AS deps
RUN pnpm install --frozen-lockfile --prod

# ============================================
# Stage 2: Builder
# ============================================
FROM base AS builder

# Install all dependencies (including dev)
RUN pnpm install --frozen-lockfile

# Copy source code
COPY . .

# Generate Prisma client (Explicitly ensure we have the schema)
COPY prisma ./prisma/
RUN npx prisma generate

# Build the application
# Use nest build directly to avoid redundant prisma generate hook in package.json
RUN npx nest build

# Prune dev dependencies, keeping prod deps and generated artifacts
RUN pnpm prune --prod

# ============================================
# Stage 3: Production Runner
# ============================================
FROM node:20-alpine AS runner

WORKDIR /app

ENV NODE_ENV=production

# Create non-root user
RUN addgroup --system --gid 1001 nodejs && \
    adduser --system --uid 1001 nestjs

# Copy dependencies and build artifacts from builder (which has pruned deps)
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/prisma ./prisma
COPY --from=builder /app/package.json ./package.json

# Permissions
RUN chown -R nestjs:nodejs /app

USER nestjs

EXPOSE 3000

# Health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=5s --retries=3 \
    CMD wget --no-verbose --tries=1 --spider http://localhost:3000/ || exit 1

# Start
CMD ["sh", "-c", "./node_modules/.bin/prisma db push --accept-data-loss && node dist/main"]
