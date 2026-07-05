# Specification — Technical Test Helper

Product/technical spec for the MVP. For the longer-form product rationale see
[`docs/PRD.md`](./docs/PRD.md); for the target system design see
[`docs/ARCHITECTURE.md`](./docs/ARCHITECTURE.md).

## 1. Goal

Give a learner fast, mentor-style help on coding problems — hints, explanations,
debugging, complexity analysis, and code review — with streamed responses and a
provider that can be swapped without code changes. **Learning use only** (see
[`docs/INTEGRITY.md`](./docs/INTEGRITY.md)).

## 2. Components

| Component | Tech | Responsibility |
| --- | --- | --- |
| `apps/extension` | MV3, React, Vite, CRXJS, Chrome Side Panel API | Visible, user-initiated UI. Collect problem + mode + optional code; render streamed answer. |
| `apps/gateway` | Hono, TypeScript, Vercel AI SDK | Hold API keys server-side. Validate requests. Stream model output as SSE. |
| `packages/shared` | TypeScript, Zod | Single source of truth: request/response schemas, mode metadata, prompt templates. |

## 3. Modes

Defined in `packages/shared/src/modes.ts`.

| id | Label | Wants user code? | Purpose |
| --- | --- | --- | --- |
| `hint` | Hint | no | A nudge, not the full solution. |
| `explain` | Explain | no | Understand the problem and the idea behind an approach. |
| `debug` | Debug | yes | Why is this code failing, and how to fix it. |
| `complexity` | Complexity | yes | Time & space analysis with reasoning. |
| `review` | Code review | yes | Correctness, style, edge cases, readability. |

## 4. API

### `POST /v1/chat`

Request (JSON, validated with Zod at the gateway):

```jsonc
{
  "mode": "complexity",          // one of the mode ids above
  "problem": "…problem text…",   // required
  "code": "…user code…",         // required when the mode wants code
  "language": "python"           // optional hint for the model
}
```

Response: `text/event-stream`. Answer tokens arrive as SSE `data:` frames as the
model generates them; the stream ends when generation completes.

Smoke test:

```bash
curl -N -X POST http://localhost:8787/v1/chat \
  -H 'content-type: application/json' \
  -d '{"mode":"complexity","problem":"Two-sum: indices of two numbers adding to a target.","language":"python"}'
```

## 5. Configuration

All via env (`.env`, copied from `.env.example`):

| Var | Meaning | Default |
| --- | --- | --- |
| `AI_PROVIDER` | `groq` \| `anthropic` \| `openai` | `groq` |
| `AI_MODEL` | Model id for the chosen provider | `llama-3.3-70b-versatile` |
| `GROQ_API_KEY` / `ANTHROPIC_API_KEY` / `OPENAI_API_KEY` | Key for the active provider | — |
| `PORT` | Gateway port | `8787` |
| `ALLOWED_ORIGINS` | CORS allowlist (comma-separated) | `*` (dev only) |

The provider seam lives entirely in `apps/gateway/src/provider.ts`. Groq is
served through the OpenAI-compatible adapter pointed at
`https://api.groq.com/openai/v1`.

## 6. Non-goals (MVP)

Auth, persisted history, RAG over past problems, speech transcription,
analytics, standalone web app, VS Code extension, and any deployment automation
are documented in [`docs/ROADMAP.md`](./docs/ROADMAP.md) but out of scope here.
Stealth/overlay behavior and proctored-exam integration are **permanent
non-goals**.
