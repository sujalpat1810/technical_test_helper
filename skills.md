# Skills — Technical Test Helper

The "skills" of the assistant are its **modes**: distinct, purpose-built ways of
helping a learner. Each mode changes the system + user prompt the gateway sends
to the model. Modes are enumerated once in
[`packages/shared/src/modes.ts`](./packages/shared/src/modes.ts) and their prompt
behavior lives in [`packages/shared/src/prompts.ts`](./packages/shared/src/prompts.ts),
so the extension UI and the gateway always agree.

## Available skills (modes)

### 🧭 Hint (`hint`)
- **Input:** the problem (no code needed).
- **Gives:** a nudge toward the next idea — deliberately *not* the full solution.
- **Use when:** you're stuck but want to keep solving it yourself.

### 📖 Explain (`explain`)
- **Input:** the problem (no code needed).
- **Gives:** the intuition behind the problem and a viable approach.
- **Use when:** you want to understand *why* an approach works before coding.

### 🐛 Debug (`debug`)
- **Input:** the problem **and your code**.
- **Gives:** the likely cause of failure and how to fix it.
- **Use when:** your solution is wrong or throwing and you can't see why.

### ⏱️ Complexity (`complexity`)
- **Input:** the problem **and your code**.
- **Gives:** time & space complexity with the reasoning, not just Big-O labels.
- **Use when:** you need to reason about or justify performance.

### 🔍 Code review (`review`)
- **Input:** the problem **and your code**.
- **Gives:** feedback on correctness, style, edge cases, and readability.
- **Use when:** it works and you want it to be *good*.

## How a skill runs

1. The side panel sends `{ mode, problem, code?, language? }` to the gateway.
2. The gateway validates it (Zod) and builds the mode-specific system + user
   prompt from `prompts.ts`.
3. `streamText` (Vercel AI SDK) streams model output; the gateway frames it as
   SSE `data:` events back to the panel.

## Adding a new skill

1. Add the id to `MODES` and a `MODE_META` entry in `modes.ts`
   (label, description, and whether it `wantsCode`).
2. Add its prompt behavior in `prompts.ts`.
3. The extension UI picks it up automatically from the shared mode list.
4. Run `pnpm typecheck`.

## Boundaries

Skills are for **learning in authorized settings**. There is intentionally no
"solve my proctored exam" skill, no stealth mode, and no proctoring evasion.
See [`docs/INTEGRITY.md`](./docs/INTEGRITY.md).
