# Project Memory: Backend-Farm

## Project Overview
- **Type:** NestJS REST API for a Web3 GameFi social farming game (OverGuild)
- **Stack:** NestJS v11, TypeScript, Prisma ORM, Supabase (PostgreSQL), Redis (Bull + Cache), Socket.io
- **Multi-chain Web3:** Sui, Ethereum (ethers v6), Aptos, Cardano

## Key Files & Paths
- `src/app.module.ts` — Root module, imports all 25+ feature modules, Joi env validation
- `prisma/schema.prisma` — 37 models, all DB schema changes here
- `.context/active_state.md` — MUST READ before coding (current focus & bugs)
- `env.example` — Template for `.env`

## Architecture: Three Service Roles
Controlled by env flags, deployable as separate Docker containers:
- API: `ENABLE_API=true` → HTTP server port 3000, Swagger at `/api`
- Worker: `ENABLE_API=false, ENABLE_CRON=false` → Bull queue processor only
- Cron: `ENABLE_API=false, ENABLE_CRON=true` → Scheduled jobs

## Workflow Rule
Before coding: read `.context/active_state.md`. After task: update it with what was done and next step.

## Common Commands
- `npm run start:dev` — hot-reload dev
- `npm run build` — prisma generate + nest build
- `npm run test` — unit tests (*.spec.ts)
- `npm run lint` — ESLint fix
- `npm run prisma:migrate:dev` — create & apply migrations
- `docker-compose -f docker-compose.dev.yml up -d` — dev Docker (API on 3001)

## Module Pattern
Each feature: `src/<feature>/{controller, service, dto/, queues/, schedulers/, events/}`
Infrastructure: `src/prisma/`, `src/supabase/`, `src/auth/`, `src/gateway/`, `src/common/`

## Database Notes
- `DATABASE_URL` = PgBouncer pooled (app usage)
- `DIRECT_URL` = direct connection (migrations only)
- All 37 models in `prisma/schema.prisma`
