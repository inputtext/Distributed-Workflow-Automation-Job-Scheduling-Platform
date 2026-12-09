# Distributed Workflow Automation & Job Scheduling Platform

A React + TypeScript landing-page-first implementation for a future distributed workflow orchestration platform.

## Stage 1 — Frontend UI

The `apps/frontend` folder contains a responsive Vite-based marketing site inspired by the supplied minimalist Dribbble reference. It features a right-to-left continuous company marquee, an animated workflow visualization, feature sections, FAQ, and responsive navigation.

### Run locally

```bash
npm install
npm run dev
```

Open the local URL printed by Vite.

### Checks

```bash
npm run typecheck
npm run build
```

The frontend is visual-only in this stage. Authentication, orchestration, Supabase PostgreSQL, Redis/BullMQ, Socket.IO and Render deployment are intentionally deferred.

## Planned monorepo

- `apps/frontend` — React + Vite + TypeScript
- `apps/backend` — Express API (future)
- `apps/worker` — BullMQ workers (future)
- `packages/database` — Prisma/Supabase integration (future)

Company names in the landing page marquee are illustrative technology ecosystem references, not endorsements or actual platform customers.
