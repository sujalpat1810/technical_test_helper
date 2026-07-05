import { streamText, generateText } from 'ai';
import {
  buildSystemPrompt,
  buildUserPrompt,
  buildAptitudePresentPrompt,
  APTITUDE_SOLVE_SYSTEM,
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

  // Aptitude uses a two-pass flow: solve fully first (hidden), then stream an
  // answer-first presentation of that verified solution. This gives the
  // answer-first layout without the model committing to a guess before it has
  // reasoned — which is what produced wrong answers in a single pass.
  if (req.mode === 'aptitude') {
    const solved = await generateText({
      model,
      system: APTITUDE_SOLVE_SYSTEM,
      prompt: buildUserPrompt(req),
      temperature: 0.2, // low, but not 0 — avoids deterministic reasoning loops
      maxTokens: 1200,
    });

    const result = streamText({
      model,
      system: buildSystemPrompt('aptitude'),
      prompt: buildAptitudePresentPrompt(req, solved.text),
      temperature: 0, // pure reformatting of a verified answer
      maxTokens: 500,
      frequencyPenalty: 0.6,
      presencePenalty: 0.3,
    });

    for await (const delta of result.textStream) {
      yield delta;
    }
    return;
  }

  const result = streamText({
    model,
    system: buildSystemPrompt(req.mode),
    prompt: buildUserPrompt(req),
    temperature: temperatureFor(req.mode),
    maxTokens: 1500,
  });

  for await (const delta of result.textStream) {
    yield delta;
  }
}
