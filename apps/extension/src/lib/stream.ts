import type { ChatRequest, StreamEvent } from '@tth/shared';

/**
 * Client for the gateway's SSE endpoint.
 *
 * We can't use the browser's `EventSource` here because it only supports GET,
 * and we need to POST a JSON body. So we POST with fetch and parse the SSE
 * stream by hand: split on blank lines, read `data:` lines, JSON-parse each.
 */

const GATEWAY_URL = 'http://localhost:8787/v1/chat';

export interface StreamHandlers {
  onDelta: (text: string) => void;
  onDone: () => void;
  onError: (message: string) => void;
}

export async function streamChat(
  req: ChatRequest,
  handlers: StreamHandlers,
  signal?: AbortSignal,
): Promise<void> {
  let res: Response;
  try {
    res = await fetch(GATEWAY_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(req),
      signal,
    });
  } catch (err) {
    handlers.onError(
      `Could not reach the gateway at ${GATEWAY_URL}. Is it running (pnpm dev:gateway)?`,
    );
    return;
  }

  if (!res.ok || !res.body) {
    handlers.onError(`Gateway returned ${res.status} ${res.statusText}.`);
    return;
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';

  const handle = (event: StreamEvent) => {
    if (event.type === 'delta') handlers.onDelta(event.text);
    else if (event.type === 'done') handlers.onDone();
    else if (event.type === 'error') handlers.onError(event.message);
  };

  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });

    // SSE frames are separated by a blank line.
    const frames = buffer.split('\n\n');
    buffer = frames.pop() ?? '';

    for (const frame of frames) {
      for (const line of frame.split('\n')) {
        const trimmed = line.trimStart();
        if (!trimmed.startsWith('data:')) continue;
        const data = trimmed.slice('data:'.length).trim();
        if (!data) continue;
        try {
          handle(JSON.parse(data) as StreamEvent);
        } catch {
          // Ignore keep-alive/comment frames that aren't JSON.
        }
      }
    }
  }
}
