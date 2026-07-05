import { z } from 'zod';
import { MODES } from './modes.js';

/**
 * The contract between the extension and the gateway. Both sides import this,
 * so a change here is a change everywhere — no drift between client and server.
 */

export const ChatRequestSchema = z.object({
  /** Which kind of help the user asked for. */
  mode: z.enum(MODES),
  /** The coding problem statement (required). */
  problem: z.string().min(1, 'Problem statement is required.').max(20_000),
  /** The user's own code, if relevant to the mode (debug/complexity/review). */
  code: z.string().max(50_000).optional(),
  /** Programming language, used to tailor the answer. */
  language: z.string().max(40).optional(),
});

export type ChatRequest = z.infer<typeof ChatRequestSchema>;

/**
 * SSE event payloads streamed back from the gateway. We keep the wire format
 * explicit so the client can render tokens as they arrive and handle errors.
 */
export type StreamEvent =
  | { type: 'delta'; text: string }
  | { type: 'done' }
  | { type: 'error'; message: string };
