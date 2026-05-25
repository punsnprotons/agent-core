# Agent Core

Agent Core is a private, single-user agentic life-coach orchestrator. It is built as a Next.js App Router app that can run locally or on Vercel, with LangGraph.js orchestration, OpenAI model calls, Supabase Postgres persistence, and Telegram as the first planned communication channel.

The current deployed app is here:

- Production alias: https://idris-ecru.vercel.app
- Deployment URL: https://idris-bn4sii8bt-team-dzh1-bc1oo-jf-r-smv-5-qvc4p3mr.vercel.app
- Vercel inspect URL: https://vercel.com/team-dzh1-bc1oo-jf-r-smv-5-qvc4p3mr/idris/Fr79VN71XK5uJy5z3m8yd1whHz9U

The Supabase project created for this app:

- Project name: `agent-core-life-coach`
- Project ref: `lvngfxfdezqbbtnjnztu`
- Project URL: `https://lvngfxfdezqbbtnjnztu.supabase.co`
- Region: `ap-southeast-1`

Telegram live testing is intentionally deferred for now.

## What It Does

Agent Core v1 is a daily execution coach. It helps turn goals, worries, and plans into a practical next action loop. It is not a medical, legal, financial, or therapy authority.

Core behaviors:

- Plans daily/weekly execution steps.
- Stores explicit memory when the user asks it to remember something.
- Creates approval-required proposals for inferred memory.
- Creates approval-required actions for external sends, publishing, deletes, and schedule changes.
- Routes crisis/self-harm language to emergency guidance instead of normal coaching.
- Keeps audit and trace metadata for review.

## Architecture

The project follows the architecture in [agent-core-architecture copy.md](agent-core-architecture%20copy.md), adapted into a Vercel/Supabase implementation.

Main runtime pieces:

- `src/server/graph/life-coach.ts`: LangGraph orchestrator.
- `src/server/agents/*`: planner, executor, quality, and safety behavior.
- `src/server/memory/policy.ts`: explicit vs inferred memory classification.
- `src/server/model/provider.ts`: OpenAI Responses API provider plus deterministic test fallback.
- `src/server/db/*`: Postgres pool and repository methods.
- `src/server/channels/*`: Telegram hardening and future channel connector interfaces.
- `src/app/api/*`: public, admin, queue, cron, and integration API routes.
- `supabase/migrations/0001_initial.sql`: app database schema.

LangGraph persistence is attached when `DATABASE_URL` is configured:

- `PostgresSaver` for thread checkpoints.
- `PostgresStore` for long-term LangGraph store support.

Without `DATABASE_URL`, the graph still runs in deterministic local/test mode.

## Public API Surface

- `GET /api/health`: safe dependency and missing-env status.
- `POST /api/chat`: authenticated web chat endpoint.
- `POST /api/v1/executions`: bearer-token integration endpoint with idempotency.
- `POST /api/telegram/webhook`: Telegram webhook intake; validates secret and allowlist, then queues work.
- `POST /api/queues/telegram`: Vercel Queue consumer for Telegram processing.
- `GET /api/cron/daily-checkin`: Vercel Cron endpoint protected by `CRON_SECRET`.
- `/api/admin/*`: approvals, memory, tasks, schedules, and audit endpoints.

## Admin UI

The web admin UI is at:

```text
/admin
```

It supports:

- Admin login.
- Web chat.
- Approval review.
- Memory inspection.

Additional admin API endpoints exist for memory export, tasks, schedules, and audit.

## Environment Variables

Copy `.env.example` to `.env.local` for local development.

Required for production:

```text
OPENAI_API_KEY=
OPENAI_MODEL=gpt-5.4-mini
OPENAI_EMBEDDING_MODEL=text-embedding-3-small
OPENAI_STORE_RESPONSES=false

SUPABASE_URL=
SUPABASE_SERVICE_ROLE_KEY=
DATABASE_URL=
DATABASE_MIGRATION_URL=

TELEGRAM_BOT_TOKEN=
TELEGRAM_WEBHOOK_SECRET=
TELEGRAM_ALLOWED_CHAT_IDS=

ADMIN_PASSWORD_HASH=
SESSION_SECRET=
CSRF_SECRET=
INTEGRATION_API_TOKEN=
CRON_SECRET=
DEFAULT_TIMEZONE=Asia/Singapore
```

Optional:

```text
TELEGRAM_WEBHOOK_PATH_SECRET=
MEMORY_RETENTION_DAYS=
VERCEL_QUEUE_API_TOKEN=
ADMIN_BYPASS_TOKEN=
```

Important: never commit `.env.local` or real secrets.

## Setup

Install dependencies:

```bash
npm install
```

Generate an admin password hash:

```bash
npm run auth:hash-password -- "your-long-admin-password"
```

Apply the app schema to Supabase:

```bash
npm run db:migrate
```

Set up LangGraph Postgres tables:

```bash
npm run db:setup-langgraph
```

Register Telegram webhook later, once Telegram testing resumes:

```bash
npm run telegram:set-webhook -- https://idris-ecru.vercel.app
```

## Development

Run the local app:

```bash
npm run dev
```

Build:

```bash
npm run build
```

Type-check:

```bash
npm run lint
```

Run tests:

```bash
npm test
```

## Testing Coverage

Current automated tests cover:

- Idempotency key handling.
- Telegram webhook secret, chat allowlist, and message splitting.
- Executor approval gates.
- Safety/crisis routing.
- Explicit vs inferred memory policy.
- End-to-end orchestrator user scenarios:
  - Broad goal to execution plan.
  - Explicit memory save.
  - Inferred memory proposal.
  - Send/schedule approval gates.
  - Crisis handling.
  - Bounded professional advice.

The real Supabase project has also been smoke-tested for:

- Expected table existence.
- Explicit memory insert.
- Inferred memory proposal insert.
- Cleanup by marking test memory deleted and test proposal rejected.

## Deployment

The app is deployed on Vercel as project `idris`.

Deploy manually:

```bash
npx vercel deploy --yes
```

Verify a deployment:

```bash
npm run verify:deployment -- https://idris-ecru.vercel.app
```

The deployment currently reports missing env vars until production secrets are fully configured. That is expected.

## Security Notes

- Admin auth uses a bcrypt password hash, signed HTTP-only session cookie, CSRF token, origin checks, and DB-backed rate limits.
- External integrations use `INTEGRATION_API_TOKEN`, separate from admin auth.
- Telegram webhook checks `X-Telegram-Bot-Api-Secret-Token`, optional path secret, chat allowlist, and update dedupe.
- The app redacts likely secret fields in audit metadata.
- External sends and schedule changes are approval-gated.
- Inferred memories require approval before becoming durable memory.
- OpenAI API keys and other secrets must be stored in Vercel/Supabase dashboards or `.env.local`, never in git.

## Current Limitations

- Telegram live testing is deferred.
- Supabase runtime secrets still need to be added to Vercel before deployed `/api/chat` can run with real persistent memory.
- OpenAI API usage is paid.
- Vercel Queues may incur usage-based cost.
- The app is designed for a private single-user v1, not multi-tenant use.
