import { createAnthropic } from '@ai-sdk/anthropic';
import { createOpenAI } from '@ai-sdk/openai';
import type { LanguageModel } from 'ai';

/**
 * The provider-agnostic seam.
 *
 * Everything downstream (chat.ts) works with an abstract `LanguageModel` from
 * the Vercel AI SDK. This file is the ONLY place that knows which concrete
 * provider we're using. Swap providers by changing env vars — no code changes.
 */

export class ProviderConfigError extends Error {}

export interface ResolvedModel {
  model: LanguageModel;
  provider: string;
  modelId: string;
}

export function resolveModel(): ResolvedModel {
  const provider = (process.env.AI_PROVIDER ?? 'anthropic').toLowerCase();

  switch (provider) {
    case 'anthropic': {
      const apiKey = process.env.ANTHROPIC_API_KEY;
      if (!apiKey) {
        throw new ProviderConfigError(
          'ANTHROPIC_API_KEY is not set. Add it to your .env (see .env.example).',
        );
      }
      const modelId = process.env.AI_MODEL ?? 'claude-sonnet-4-6';
      const anthropic = createAnthropic({ apiKey });
      return { model: anthropic(modelId), provider, modelId };
    }

    case 'openai': {
      const apiKey = process.env.OPENAI_API_KEY;
      if (!apiKey) {
        throw new ProviderConfigError(
          'OPENAI_API_KEY is not set. Add it to your .env (see .env.example).',
        );
      }
      const modelId = process.env.AI_MODEL ?? 'gpt-4.1-mini';
      const openai = createOpenAI({ apiKey });
      return { model: openai(modelId), provider, modelId };
    }

    case 'groq': {
      // Groq exposes an OpenAI-compatible API, so we reuse the OpenAI SDK
      // adapter with Groq's baseURL — no extra dependency required.
      const apiKey = process.env.GROQ_API_KEY;
      if (!apiKey) {
        throw new ProviderConfigError(
          'GROQ_API_KEY is not set. Add it to your .env (see .env.example).',
        );
      }
      const modelId = process.env.AI_MODEL ?? 'llama-3.3-70b-versatile';
      const groq = createOpenAI({
        apiKey,
        baseURL: 'https://api.groq.com/openai/v1',
      });
      return { model: groq(modelId), provider, modelId };
    }

    default:
      throw new ProviderConfigError(
        `Unsupported AI_PROVIDER "${provider}". Use "anthropic", "openai", or "groq".`,
      );
  }
}
