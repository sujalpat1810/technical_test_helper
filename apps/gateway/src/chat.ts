import { streamText } from 'ai';
import {
  buildSystemPrompt,
  buildUserPrompt,
  type ChatRequest,
} from '@tth/shared';
import { resolveModel } from './provider.js';

/**
 * Turn a validated ChatRequest into a stream of text deltas.
 *
 * We keep this provider-neutral: `resolveModel()` hands back an abstract model,
 * `streamText` is the AI SDK's uniform streaming call, and we yield plain text
 * chunks. index.ts is responsible for turning those chunks into SSE frames.
 */
export async function* streamChat(req: ChatRequest): AsyncGenerator<string> {
  const { model } = resolveModel();

  const result = streamText({
    model,
    system: buildSystemPrompt(req.mode),
    prompt: buildUserPrompt(req),
    temperature: 0.4,
    maxTokens: 1500,
  });

  for await (const delta of result.textStream) {
    yield delta;
  }
}
