# CLAUDE.md

Guidance for Claude Code (and any AI agent) working in this repository.

## What this project is

**Technical Test Helper** — an AI-powered coding & interview learning assistant.
A user opens a browser-extension side panel, pastes a coding problem, picks a
*mode* (hint / explain / debug / complexity / review), and the answer streams
back token-by-token. API keys never touch the browser; a small gateway server
holds them and talks to a provider-agnostic AI backend.

> Learning-only tool. It is **not** for use in real, proctored, or
> integrity-protected assessments. See `docs/INTEGRITY.md`.

## Layout

```
apps/
  extension/   MV3 browser extension (React + Vite + CRXJS, Chrome Side Panel)
  gateway/     Hono + TypeScript server; holds keys; streams answers over SSE
packages/
  shared/      Zod schemas, mode metadata, mentor-style prompt templates
docs/          PRD, architecture, roadmap, integrity policy
```

This is a **pnpm + turbo monorepo**. Package names are `@tth/*`.

## Commands

| Command | What it does |
| --- | --- |
| `pnpm install` | Install all workspace deps (Node ≥ 20, pnpm ≥ 9) |
| `pnpm dev:gateway` | Run the gateway with hot reload (→ `http://localhost:8787`) |
| `pnpm dev:extension` | Build/watch the extension into `apps/extension/dist` |
| `pnpm build` | Build all workspaces |
| `pnpm typecheck` | Type-check all workspaces |

## Conventions & key facts

- **Provider seam:** `apps/gateway/src/provider.ts` is the *only* file that
  knows which concrete AI provider is used. Switch providers via env vars
  (`AI_PROVIDER`, `AI_MODEL`, `*_API_KEY`) — no code changes. Supported:
  `groq` (default), `anthropic`, `openai`. Groq reuses the OpenAI-compatible
  adapter with Groq's `baseURL`.
- **One source of truth for modes:** `packages/shared/src/modes.ts`. The
  extension UI and gateway prompts both read from it — never hard-code a mode.
- **Prompts** live in `packages/shared/src/prompts.ts`; **wire schemas** (Zod)
  in `packages/shared/src/schema.ts`. Validate at the gateway boundary.
- **Streaming:** gateway uses the Vercel AI SDK `streamText`; `index.ts` frames
  deltas as SSE `data:` events. Keep `chat.ts` provider-neutral.
- **Secrets:** `.env` is git-ignored. Copy `.env.example` → `.env`. Never commit
  real keys.

## When making changes

1. Adding a mode → update `modes.ts` **and** `prompts.ts`; the UI follows.
2. Changing the request/response shape → update `schema.ts` (shared) first.
3. Adding a provider → extend the `switch` in `provider.ts` only.
4. Run `pnpm typecheck` before considering a change done.
