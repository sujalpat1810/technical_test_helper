# Technical Test Helper

An AI-powered **coding & interview learning assistant** for practice, mock interviews, and personal
development. It gives hints, explanations, debugging help, algorithm guidance, complexity analysis,
and code reviews — with streamed responses and a provider-agnostic AI backend.

> **This is the MVP.** It is a runnable thin vertical slice: open the extension side panel → paste a
> coding problem → pick a mode → the answer streams back. The full production design (auth, history,
> RAG, speech transcription, analytics, web app, VS Code extension, deployment) is documented in
> [`docs/`](./docs) and tracked in [`docs/ROADMAP.md`](./docs/ROADMAP.md).

---

## ⚖️ Authorized use only — integrity statement

This tool is built **for learning in authorized environments**: your own practice, sandbox coding
sites you are permitted to use, and self-run mock interviews.

It is **NOT** designed to be used during real, proctored, or otherwise integrity-protected
assessments, and it does not try to hide itself, evade proctoring, or interfere with any platform's
assessment-security mechanisms. By design:

- The UI is a **visible, user-initiated side panel** — not a stealth overlay.
- Any page integration is gated by a **configurable allowlist of practice/learning domains**
  (see [`docs/INTEGRITY.md`](./docs/INTEGRITY.md)); proctored-exam injection is an explicit non-goal.
- Nothing runs automatically or covertly; you type a question and press a button.

Use it to *learn faster*, not to misrepresent your ability in a graded setting.

---

## Architecture at a glance

```
┌────────────────────┐    SSE (stream)    ┌────────────────────┐   AI SDK   ┌──────────────┐
│  Browser extension │ ─────────────────▶ │  Gateway (Hono)    │ ─────────▶ │  AI provider │
│  MV3 side panel    │ ◀───── tokens ──── │  provider-agnostic │            │  Claude/OpenAI│
│  React + Vite      │                    │  keys server-side  │            └──────────────┘
└────────────────────┘                    └────────────────────┘
```

- **`apps/extension`** — Manifest V3 browser extension, React + Vite (CRXJS), Chrome Side Panel API.
- **`apps/gateway`** — Hono + TypeScript server. Holds the API keys. Streams answers over SSE.
  Provider is chosen by env var via the Vercel AI SDK.
- **`packages/shared`** — shared TypeScript: request/response Zod schemas, mode definitions, and the
  mentor-style prompt templates used by the gateway.

See [`docs/ARCHITECTURE.md`](./docs/ARCHITECTURE.md) for the full target architecture and diagrams.

---

## Getting started

Prerequisites: **Node ≥ 20** and **pnpm ≥ 9** (`npm install -g pnpm`).

```bash
# 1. Install all workspace dependencies
pnpm install

# 2. Configure the gateway
cp .env.example .env
#   then edit .env and set GROQ_API_KEY (default provider).
#   Or switch: AI_PROVIDER=anthropic + ANTHROPIC_API_KEY, or AI_PROVIDER=openai + OPENAI_API_KEY.

# 3. Run the gateway (terminal 1)
pnpm dev:gateway
#   → listening on http://localhost:8787

# 4. Build/watch the extension (terminal 2)
pnpm dev:extension
#   → outputs apps/extension/dist
```

Then load the extension in Chrome:

1. Visit `chrome://extensions`, enable **Developer mode**.
2. **Load unpacked** → select `apps/extension/dist`.
3. Click the extension icon to open the **side panel**, paste a problem, pick a mode, press **Ask**.

### Quick gateway smoke test (no extension needed)

```bash
curl -N -X POST http://localhost:8787/v1/chat \
  -H 'content-type: application/json' \
  -d '{"mode":"complexity","problem":"Given an array, return indices of two numbers adding to a target.","language":"python"}'
```

You should see tokens stream back as `data:` SSE events.

---

## Repo layout

```
apps/
  extension/   MV3 browser extension (React + Vite + CRXJS, side panel)
  gateway/     Hono server, provider-agnostic AI, SSE streaming
packages/
  shared/      Zod schemas, mode metadata, prompt templates
docs/          PRD, architecture, roadmap, integrity policy
```

See also: [`CLAUDE.md`](./CLAUDE.md) (agent/dev guide), [`spec.md`](./spec.md),
[`plan.md`](./plan.md), and [`skills.md`](./skills.md) (the assistant's modes).

## Scripts

| Command | What it does |
| --- | --- |
| `pnpm dev:gateway` | Run the gateway with hot reload |
| `pnpm dev:extension` | Build/watch the extension into `dist/` |
| `pnpm build` | Build all workspaces |
| `pnpm typecheck` | Type-check all workspaces |

## License

For educational use. See the integrity statement above before using.
