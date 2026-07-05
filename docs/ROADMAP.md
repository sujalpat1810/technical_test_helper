# Development Roadmap

From MVP to production. Each milestone is a shippable increment; earlier ones de-risk the later ones.

## M0 — MVP (done)

Browser extension side panel + provider-agnostic gateway + SSE streaming. Five modes. No accounts,
no persistence. Runs locally with one API key.

**Exit criteria:** paste a problem → streamed, mode-appropriate answer with rendered code.

## M1 — Auth & user profiles

- Add auth provider (Clerk or Auth.js); extension does OAuth, stores a short-lived token.
- Gateway validates JWT; per-user rate limiting via Redis.
- Minimal profile (name, target role, preferred language).

**Exit:** users sign in; requests are authenticated and rate-limited.

## M2 — Conversation history

- Postgres via a typed client (Drizzle/Prisma); `conversations` + `messages` tables.
- Persist each turn; list & resume past conversations in the panel.

**Exit:** a user's past sessions are retrievable across devices.

## M3 — RAG (problems, resumes, job descriptions)

- Document ingest endpoint; chunk + embed into `pgvector`.
- Orchestrator retrieves relevant context per query (e.g. tailor review to the target JD).
- Upload resume / paste JD in the UI.

**Exit:** answers are grounded in the user's own materials.

## M4 — Speech transcription for mock interviews

- Browser audio capture → WebSocket → streaming STT.
- Live transcript feeds the orchestrator; assistant follows a spoken mock interview.

**Exit:** run a spoken mock interview with live, context-aware help.

## M5 — Analytics & progress tracking + web app

- `progress_events`; dashboards for topics practiced, hint usage, strengths/gaps.
- Next.js web app: full-size chat, history, dashboard (shares the gateway/API).
- Answer feedback (thumbs) to measure quality.

**Exit:** users see measurable progress; web surface live.

## M6 — VS Code extension + production hardening

- VS Code extension: in-editor hints/complexity/review on the current selection/file.
- CI/CD (GitHub Actions), containerized deploy, autoscaling, monitoring/logging/alerting.
- Cost controls: model routing, prompt caching, response caching, per-user budgets.

**Exit:** three surfaces (extension, web, VS Code) on a monitored, autoscaling, cost-governed backend.

---

## Testing strategy (applies across milestones)

| Layer | What | Tooling |
| --- | --- | --- |
| Unit | Zod schemas, prompt builders, provider resolver, SSE parser | Vitest |
| Integration | `/v1/chat` with a mocked model (deterministic stream) | Vitest + mock provider |
| Component | Side panel rendering & streaming states | React Testing Library |
| E2E | Load extension, ask a question, see stream | Playwright (extension context) |
| Contract | Shared Zod types keep client/server in lock-step | typecheck in CI |
| Load/cost | Concurrency, latency, token spend under load | k6 + provider usage dashboards |

Guardrail: a mock provider (deterministic token stream) lets the whole pipeline be tested in CI with
**no API key and no spend**.

## Production deployment plan (summary)

1. Environments: local → staging → prod, each with its own secrets.
2. CI on PR: install, typecheck, lint, unit + integration tests, build.
3. CD on main: build container images, deploy to staging, smoke test, manual/auto promote to prod.
4. Migrations run as a gated CD step; backward-compatible first.
5. Observability: traces/logs/metrics with alerts on error rate, latency, and token cost.
6. Rollback: keep the previous image; one-command revert.
