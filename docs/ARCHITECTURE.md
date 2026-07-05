# Technical Design & Architecture

This document covers the **MVP as built** and the **target production architecture** it grows into.

---

## 1. MVP architecture (as built)

```mermaid
flowchart LR
    subgraph Browser
      UI["Side Panel (React)\nApp.tsx"]
      SW["Service Worker\nbackground.ts"]
    end
    subgraph Local
      GW["Gateway (Hono)\n/v1/chat SSE"]
      PR["provider.ts\n(model resolver)"]
    end
    AI["AI Provider\nClaude / OpenAI"]

    SW -->|opens| UI
    UI -->|POST problem+mode| GW
    GW -->|resolve by env| PR
    PR -->|LanguageModel| GW
    GW -->|streamText| AI
    AI -.->|token stream| GW
    GW -.->|SSE data: deltas| UI
```

### Why these choices

| Concern | Choice | Rationale |
| --- | --- | --- |
| Monorepo | pnpm workspaces + Turborepo | Share TS types & prompts across client/server with no drift; one install, cached builds. |
| Extension shell | MV3 + Side Panel + CRXJS + Vite + React | MV3 is required by Chrome; side panel is a visible, honest home for the assistant; CRXJS gives HMR. |
| Backend | Hono + `@hono/node-server` | Tiny, fast, standards-based (Web `Request`/`Response`), runs on Node now and edge/workers later. |
| Streaming | SSE (`hono/streaming`) | Simplest reliable one-way token stream; works through plain HTTP; easy to parse in the extension. |
| AI abstraction | Vercel AI SDK | One `streamText` API across providers; swap Claude↔OpenAI by env var. |
| Validation | Zod (shared) | Single source of truth for the request contract, reused on both sides. |
| Secrets | Keys only in gateway `.env` | The extension never holds an API key — the cardinal rule. |

### Request flow

```mermaid
sequenceDiagram
    participant U as User
    participant P as Side Panel
    participant G as Gateway
    participant M as Model
    U->>P: paste problem, pick mode, click Ask
    P->>G: POST /v1/chat {mode, problem, code?, language?}
    G->>G: Zod validate + build system/user prompt
    G->>M: streamText(model, prompts)
    loop tokens
      M-->>G: delta
      G-->>P: SSE data:{type:"delta",text}
      P-->>U: append to rendered Markdown
    end
    M-->>G: end
    G-->>P: SSE data:{type:"done"}
```

---

## 2. Target production architecture

```mermaid
flowchart TB
    subgraph Clients
      EXT["Browser Extension"]
      VS["VS Code Extension"]
      WEB["Web App (Next.js)"]
    end
    subgraph Edge
      CDN["CDN / Static hosting"]
      LB["API Gateway / Load Balancer"]
    end
    subgraph Services
      API["App API (Hono/Node)"]
      ORCH["AI Orchestrator\n(routing, RAG, streaming)"]
      STT["Speech service\n(WebSocket + streaming STT)"]
      RAGSVC["Retrieval service"]
    end
    subgraph Data
      PG[("Postgres + pgvector")]
      OBJ[("Object storage\nresumes / JDs")]
      REDIS[("Redis\nsessions / rate limit / cache")]
    end
    subgraph External
      LLM["LLM providers"]
      AUTH["Auth provider"]
    end
    OBS["Monitoring & Logging\n(OpenTelemetry, dashboards)"]

    EXT & VS & WEB --> LB
    WEB --> CDN
    LB --> API
    API --> ORCH
    API --> AUTH
    ORCH --> RAGSVC --> PG
    ORCH --> LLM
    API --> PG
    API --> OBJ
    API --> REDIS
    WEB -. speech .-> STT --> ORCH
    API --> OBS
    ORCH --> OBS
```

### Component notes

- **AI orchestrator** — the grown-up version of today's `chat.ts`: model routing (cheap model for
  hints, stronger for reviews), prompt assembly, RAG context injection, prompt caching, retries,
  and streaming. Keeps the provider-agnostic seam.
- **Retrieval (RAG)** — chunk + embed coding problems, the user's resume, and target job
  descriptions into `pgvector`; retrieve relevant context per query for grounded answers.
- **Speech** — browser captures audio; a WebSocket carries audio frames to a streaming
  speech-to-text service; transcripts feed the orchestrator for live mock-interview help.
- **Auth** — OIDC/JWT via a managed provider (Clerk/Auth.js); short-lived access tokens the clients
  send to the API.
- **Data** — Postgres for relational data + pgvector for embeddings (one datastore to start);
  object storage for uploaded files; Redis for sessions, rate limiting, and response caching.
- **Observability** — OpenTelemetry traces from client → API → model; structured logs; latency,
  token-cost, and error dashboards with alerting.

### Deployment (target)

```mermaid
flowchart LR
    DEV["Developer"] -->|push| GH["GitHub"]
    GH -->|Actions CI: lint/typecheck/test/build| REG["Container registry"]
    REG -->|deploy| RUN["Managed containers (autoscaling)"]
    RUN --> PGm[("Managed Postgres+pgvector")]
    RUN --> RDm[("Managed Redis")]
    WEBd["Web app"] --> CDNd["CDN"]
    EXTd["Extension"] --> STORE["Chrome Web Store"]
    VSd["VS Code ext"] --> MKT["VS Code Marketplace"]
```

- **CI/CD:** GitHub Actions — on PR: install, typecheck, lint, unit tests, build; on main: build
  images, deploy to staging, run smoke tests, promote to prod.
- **Scalability:** stateless API/orchestrator behind a load balancer, horizontal autoscaling;
  Redis for shared state; provider concurrency limits + queuing; DB read replicas as needed.
- **Cost optimization:** model routing by task, prompt caching, streaming to cut wasted tokens,
  caching common answers, and per-user rate limits/budgets.

---

## 3. Data model (target, first cut)

See `ROADMAP.md` M2/M3 for phasing. Sketch:

```mermaid
erDiagram
    USER ||--o{ CONVERSATION : has
    CONVERSATION ||--o{ MESSAGE : contains
    USER ||--o{ DOCUMENT : uploads
    DOCUMENT ||--o{ CHUNK : split_into
    USER ||--o{ PROGRESS_EVENT : logs

    USER { uuid id PK; text email; text name; timestamptz created_at }
    CONVERSATION { uuid id PK; uuid user_id FK; text mode; text title; timestamptz created_at }
    MESSAGE { uuid id PK; uuid conversation_id FK; text role; text content; jsonb meta; timestamptz created_at }
    DOCUMENT { uuid id PK; uuid user_id FK; text kind; text uri; timestamptz created_at }
    CHUNK { uuid id PK; uuid document_id FK; text content; vector embedding }
    PROGRESS_EVENT { uuid id PK; uuid user_id FK; text type; jsonb data; timestamptz created_at }
```

## 4. API surface

**MVP (implemented):**

- `GET /health` → `{ ok, provider, model }`
- `POST /v1/chat` → SSE stream of `StreamEvent` (`delta` | `done` | `error`).
  Body: `{ mode, problem, code?, language? }` (validated by `ChatRequestSchema`).

**Target additions:** `POST /v1/auth/*`, `GET/POST /v1/conversations`, `POST /v1/documents`
(RAG ingest), `WS /v1/speech`, `GET /v1/analytics`.
