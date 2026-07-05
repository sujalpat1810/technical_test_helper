# Product Requirements Document — Technical Test Helper

_Status: MVP shipped (browser extension + gateway). Later phases in `ROADMAP.md`._

## 1. Problem

People preparing for technical interviews practice in isolation. When they get stuck they either
look up a full solution (learning nothing) or give up. They lack an on-demand mentor that nudges
rather than spoils, explains from first principles, and reviews their code — available right where
they practice.

## 2. Goal & non-goals

**Goal:** An AI mentor that accelerates *learning* during self-directed coding practice and mock
interviews, meeting the user in the browser.

**Non-goals (permanent):** Helping during real/proctored/graded assessments; evading or interfering
with proctoring or assessment integrity. See [`INTEGRITY.md`](./INTEGRITY.md).

## 3. Target users

- Students / job-seekers doing interview prep.
- Self-learners working through algorithm problems.
- Career-switchers building fundamentals.

## 4. User stories (MVP)

- *As a learner stuck on a problem, I want a small hint so I can make progress without seeing the
  whole answer.*
- *As a learner, I want the problem explained from first principles with an analogy.*
- *As a learner whose code fails, I want to know why and the minimal fix.*
- *As a learner, I want the time/space complexity of my solution with the reasoning.*
- *As a learner, I want a friendly code review pointing out edge cases and improvements.*
- *As a learner, I want answers to stream in so it feels fast.*

## 5. Functional requirements

| # | Requirement | MVP |
| --- | --- | --- |
| FR1 | Five modes: Hint, Explain, Debug, Complexity, Review | ✅ |
| FR2 | Accept problem text; optionally code + language | ✅ |
| FR3 | Stream responses token-by-token | ✅ |
| FR4 | Render Markdown + syntax-highlighted code | ✅ |
| FR5 | Provider-agnostic AI (Claude / OpenAI by config) | ✅ |
| FR6 | Remember last mode/language locally | ✅ |
| FR7 | Auth & user profiles | ⏳ M1 |
| FR8 | Conversation history | ⏳ M2 |
| FR9 | RAG over problems/resumes/job descriptions | ⏳ M3 |
| FR10 | Real-time speech transcription for mock interviews | ⏳ M4 |
| FR11 | Analytics & progress tracking | ⏳ M5 |
| FR12 | VS Code extension & web app | ⏳ M6 |

## 6. Non-functional requirements

- **Latency:** first token < ~1.5s on a typical model; streaming throughout.
- **Security:** API keys never leave the server; least-privilege extension permissions.
- **Privacy:** no user content persisted in MVP; persistence in later phases is opt-in and disclosed.
- **Portability:** provider-agnostic; runs locally with a single API key.
- **Integrity:** enforced per `INTEGRITY.md`.

## 7. Success metrics (post-MVP)

- Activation: % of installs that ask ≥1 question.
- Learning engagement: hints-per-problem before viewing a full explanation.
- Retention: weekly returning practicers.
- Quality: thumbs-up rate on answers (added with analytics in M5).

## 8. Release scope

**MVP (now):** everything marked ✅ above, browser extension + local gateway.
**Next:** M1–M6 in [`ROADMAP.md`](./ROADMAP.md).
