import { resolve } from 'node:path';
import { config as loadEnv } from 'dotenv';
// Load .env from the gateway dir first, then fall back to the monorepo root —
// so `pnpm dev:gateway` (cwd = apps/gateway) still finds the root .env.
loadEnv({ path: [resolve(process.cwd(), '.env'), resolve(process.cwd(), '../../.env')] });
import { serve } from '@hono/node-server';
import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { streamSSE } from 'hono/streaming';
import { ChatRequestSchema, type StreamEvent } from '@tth/shared';
import { streamChat } from './chat.js';
import { ProviderConfigError } from './provider.js';

const app = new Hono();

// CORS: the extension calls us from a chrome-extension:// origin. For local dev
// ALLOWED_ORIGINS defaults to "*"; lock this down before deploying.
const allowed = (process.env.ALLOWED_ORIGINS ?? '*')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);

app.use(
  '*',
  cors({
    origin: allowed.includes('*') ? '*' : allowed,
    allowMethods: ['POST', 'GET', 'OPTIONS'],
    allowHeaders: ['Content-Type'],
  }),
);

app.get('/health', (c) =>
  c.json({
    ok: true,
    provider: process.env.AI_PROVIDER ?? 'anthropic',
    model: process.env.AI_MODEL ?? '(provider default)',
  }),
);

/**
 * POST /v1/chat — validate the request, then stream the model's answer back as
 * Server-Sent Events. Each event's data is a JSON `StreamEvent` so the client
 * can distinguish token deltas, completion, and errors.
 */
app.post('/v1/chat', async (c) => {
  let body: unknown;
  try {
    body = await c.req.json();
  } catch {
    return c.json({ error: 'Request body must be valid JSON.' }, 400);
  }

  const parsed = ChatRequestSchema.safeParse(body);
  if (!parsed.success) {
    return c.json(
      { error: 'Invalid request.', issues: parsed.error.flatten() },
      400,
    );
  }

  return streamSSE(c, async (stream) => {
    const send = (event: StreamEvent) =>
      stream.writeSSE({ data: JSON.stringify(event) });

    try {
      for await (const delta of streamChat(parsed.data)) {
        await send({ type: 'delta', text: delta });
      }
      await send({ type: 'done' });
    } catch (err) {
      // Turn config/runtime errors into a clean SSE error frame rather than
      // crashing the stream. Missing API keys land here.
      const message =
        err instanceof ProviderConfigError
          ? err.message
          : err instanceof Error
            ? err.message
            : 'Unknown error while generating a response.';
      console.error('[gateway] /v1/chat error:', message);
      await send({ type: 'error', message });
    }
  });
});

const port = Number(process.env.PORT ?? 8787);
serve({ fetch: app.fetch, port }, (info) => {
  console.log(`[gateway] listening on http://localhost:${info.port}`);
  console.log(
    `[gateway] provider=${process.env.AI_PROVIDER ?? 'anthropic'} model=${
      process.env.AI_MODEL ?? '(default)'
    }`,
  );
});
