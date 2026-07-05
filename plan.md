# Plan — Technical Test Helper

Working plan and status. The long-form, dated roadmap lives in
[`docs/ROADMAP.md`](./docs/ROADMAP.md); this file is the short "where we are /
what's next" view.

## Status: MVP (thin vertical slice)

A runnable end-to-end path exists: side panel → paste problem → pick mode →
answer streams back from a provider-agnostic gateway.

## Done

- [x] pnpm + turbo monorepo scaffold (`apps/*`, `packages/*`).
- [x] Shared package: mode metadata, Zod wire schemas, prompt templates.
- [x] Gateway: Hono server, request validation, SSE streaming via the AI SDK.
- [x] Provider seam with `anthropic`, `openai`, and **`groq`** (default).
- [x] MV3 browser extension: side panel UI (React + Vite + CRXJS).
- [x] Docs: PRD, architecture, roadmap, integrity policy.

## Next (near-term)

- [ ] Error surfaces in the UI (bad key, provider down, empty problem).
- [ ] Request cancellation (abort the SSE stream from the panel).
- [ ] Basic rate limiting / abuse guard on the gateway.
- [ ] Lightweight tests: schema validation + a gateway stream smoke test.
- [ ] Per-mode token/temperature tuning.

## Later (see ROADMAP)

- [ ] Auth + persisted problem/answer history.
- [ ] RAG over the learner's past problems.
- [ ] Speech transcription for spoken mock interviews.
- [ ] Standalone web app + VS Code extension.
- [ ] Deployment automation and analytics.

## Guardrails (do not regress)

- Keys stay server-side; the browser never sees a provider key.
- UI stays visible and user-initiated — no stealth/overlay, no proctored-exam
  integration (see [`docs/INTEGRITY.md`](./docs/INTEGRITY.md)).
- Modes have exactly one source of truth (`packages/shared/src/modes.ts`).
