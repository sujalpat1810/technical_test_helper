import { streamText } from 'ai';
import {
  buildSystemPrompt,
  buildUserPrompt,
  type ChatRequest,
  type Mode,
} from '@tth/shared';
import { resolveModel } from './provider.js';

/**
 * Sampling temperature per mode. Exact-answer modes (aptitude/complexity/debug)
 * need deterministic, careful arithmetic and reasoning, so we keep them near 0.
 * Teaching/creative modes get a little warmth for more natural explanations.
 */
function temperatureFor(mode: Mode): number {
  switch (mode) {
    case 'aptitude':
      // A touch above 0: temperature 0 makes the model prone to deterministic
      // repetition loops on tricky puzzles. Low enough to stay accurate.
      return 0.2;
    case 'complexity':
    case 'debug':
    case 'review':
      return 0.2;
    default:
      return 0.4;
  }
}

/**
 * Turn a validated ChatRequest into a stream of text deltas.
 *
 * We keep this provider-neutral: `resolveModel()` hands back an abstract model,
 * `streamText` is the AI SDK's uniform streaming call, and we yield plain text
 * chunks. index.ts is responsible for turning those chunks into SSE frames.
 */
export async function* streamChat(req: ChatRequest): AsyncGenerator<string> {
  const { model } = resolveModel();

  const isAptitude = req.mode === 'aptitude';

  const result = streamText({
    model,
    system: buildSystemPrompt(req.mode),
    prompt: buildUserPrompt(req),
    temperature: temperatureFor(req.mode),
    // Aptitude answers are meant to be ~3 lines; a tight cap is a hard safety
    // net so a runaway response can never dump pages of scratch work.
    maxTokens: isAptitude ? 400 : 1500,
    // Penalise repetition so the model can't get stuck in "still not matching…"
    // style loops on tricky reasoning puzzles.
    frequencyPenalty: isAptitude ? 0.6 : 0,
    presencePenalty: isAptitude ? 0.3 : 0,
  });

  for await (const delta of result.textStream) {
    yield delta;
  }
}
