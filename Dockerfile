# ============================================
# Stage 1: Base & Dependencies
# ============================================
FROM node:22.11.0 AS base

# Install pnpm
ENV PNPM_HOME="/pnpm"
ENV PATH="$PNPM_HOME:$PATH"
# Install pnpm independent of corepack to avoid signature issues
RUN npm install -g pnpm@latest

WORKDIR /app

COPY package.json pnpm-lock.yaml ./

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

# Remove any local build artifacts that might conflict
RUN rm -f tsconfig.tsbuildinfo

# Build the application
RUN npm run build

# Prune dev dependencies, keeping prod deps and generated artifacts
RUN pnpm prune --prod

# ============================================
# Stage 3: Production Runner
# ============================================
FROM node:22.11.0 AS runner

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
