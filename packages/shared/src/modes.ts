/**
 * The assistant's "modes" — each is a distinct way of helping a learner.
 *
 * A mode is more than a label: it changes the prompt the gateway sends to the
 * model (see `prompts.ts`). Keeping them enumerated here means the extension UI
 * and the gateway agree on exactly one source of truth.
 */

export const MODES = [
  'hint',
  'explain',
  'debug',
  'complexity',
  'review',
  'aptitude',
] as const;

export type Mode = (typeof MODES)[number];

export interface ModeMeta {
  /** Stable id used on the wire. */
  id: Mode;
  /** Short label for the UI. */
  label: string;
  /** One-line description shown to the user. */
  description: string;
  /** Whether this mode expects the user's own code (vs just a problem). */
  wantsCode: boolean;
}

export const MODE_META: Record<Mode, ModeMeta> = {
  hint: {
    id: 'hint',
    label: 'Hint',
    description: 'A nudge in the right direction — not the full solution.',
    wantsCode: false,
  },
  explain: {
    id: 'explain',
    label: 'Explain',
    description: 'Understand the problem and the idea behind an approach.',
    wantsCode: false,
  },
  debug: {
    id: 'debug',
    label: 'Debug',
    description: 'Find out why your code is failing and how to fix it.',
    wantsCode: true,
  },
  complexity: {
    id: 'complexity',
    label: 'Complexity',
    description: 'Time & space complexity analysis, with the reasoning.',
    wantsCode: true,
  },
  review: {
    id: 'review',
    label: 'Code review',
    description: 'Feedback on correctness, style, edge cases, and readability.',
    wantsCode: true,
  },
  aptitude: {
    id: 'aptitude',
    label: 'Aptitude',
    description: 'Quantitative, logical reasoning & verbal aptitude — worked step by step.',
    wantsCode: false,
  },
};

export const MODE_LIST: ModeMeta[] = MODES.map((m) => MODE_META[m]);
