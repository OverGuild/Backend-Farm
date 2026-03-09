# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Workflow Rules

Before writing any code, **always read `.context/active_state.md`** to understand the current focus and active bugs. After completing a task or phase, update `.context/active_state.md` with what was achieved and the next immediate step.

Prioritize features that drive user acquisition, retention, or payment (revenue proximity).

## Commands

```bash
# Development
npm run start:dev          # Hot-reload dev server
npm run start:debug        # Dev server with debugger

# Build & Production
npm run build              # prisma generate + nest build
npm run start:prod         # Run compiled output

# Code quality
npm run lint               # ESLint with auto-fix
npm run format             # Prettier format

# Testing
npm run test               # Unit tests (*.spec.ts in src/)
npm run test:watch         # Watch mode
npm run test:cov           # Coverage report
npm run test:e2e           # E2E tests (test/jest-e2e.json)
npm run test:debug         # Debug tests

# Database
npm run prisma:generate         # Regenerate Prisma client
npm run prisma:migrate:dev      # Create & apply dev migrations
npm run prisma:migrate:deploy   # Deploy migrations to prod
npx prisma studio               # Visual DB browser
npx prisma db pull              # Introspect DB → update schema
```

```bash
# Docker - Development (API on 3001, separate worker & cron containers)
docker-compose -f docker-compose.dev.yml up -d

# Docker - Production (API on 3000)
docker-compose -f docker-compose.yml up -d

# Deployment scripts
./deploy.sh prod    # Deploy to production
./deploy.sh dev     # Deploy to development
```

## Architecture

This is a **NestJS REST API** for a Web3 GameFi social farming game. The app runs as **three separate service roles** controlled by env flags:

| Role | `ENABLE_API` | `ENABLE_CRON` | Description |
|------|-------------|---------------|-------------|
| API | `true` | `false` | HTTP server on port 3000, Swagger at `/api` |
| Worker | `false` | `false` | Bull queue processor only, no HTTP |
| Cron | `false` | `true` | Scheduled jobs (e.g., 72h plant wilt checks) |

In dev (`docker-compose.dev.yml`), all three run as separate containers. In prod, they can be scaled independently.

### Module Structure

Each feature is a standalone NestJS module under `src/`. The root `AppModule` imports all ~25 modules. Core infrastructure modules:

- `src/prisma/` — Prisma service (database access)
- `src/supabase/` — Supabase client wrapper
- `src/auth/` — Wallet-based JWT authentication
- `src/gateway/` — Socket.io WebSocket gateway
- `src/common/` — Shared utilities and constants

Feature modules follow the pattern `src/<feature>/{controller, service, dto/, queues/, schedulers/, events/}`.

### Key Infrastructure

- **Database:** Supabase (PostgreSQL) via Prisma ORM. Schema has 37 models in `prisma/schema.prisma`. Use `DATABASE_URL` (PgBouncer pooled) for the app and `DIRECT_URL` for migrations.
- **Queue:** Bull + Redis for async job processing (plant growth events, notifications).
- **Cache:** Redis via `cache-manager-redis-store`, default TTL 60s, global `CacheModule`.
- **Real-time:** Socket.io via `@nestjs/platform-socket.io`.
- **Auth:** JWT Bearer tokens. Wallets are the identity — multi-chain (Sui, Ethereum, Aptos, Cardano).

### Game Domain

Core economic model uses three in-game currencies stored on `User`: **Gold** (soft), **Gem** (premium), **Ruby** (event). The plant lifecycle is: `DIGGING` → `GROWING` → `HARVESTABLE` → harvested. Plants wilt if not interacted with for 72 hours (enforced by cron job + Bull queue). Daily streaks run on 7-day cycles with progressive rewards.

### Environment Variables

Required variables (validated by Joi in `app.module.ts`):

```
DATABASE_URL=          # Supabase PgBouncer pooled URL
DIRECT_URL=            # Supabase direct connection (migrations)
JWT_SECRET=
SUPABASE_URL=
SUPABASE_SERVICE_ROLE_KEY=
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=        # optional
PORT=3000
NODE_ENV=development|production|test|provision
```

Optional: `RESEND_API_KEY`, `RESEND_FROM_EMAIL`, `GEMINI_API_KEY`, `PERPLEXITY_API_KEY`, `FUNDX_API_URL`, `ENABLE_API`, `ENABLE_CRON`.

Copy `env.example` to `.env` to get started.

### Context Files

The `.context/` directory contains living documentation:
- `active_state.md` — Current focus and active bugs (**read before coding**)
- `product_knowledge.md` — Core product vision, features, and mechanics for the AI agent to learn from.
- `project_architecture.md` — Architecture decisions
- `business_logic.md` — Business rules
- `agent_skills.md` — Agent capabilities manifest
- `learnings.md` — Self-correction and improvement notes
