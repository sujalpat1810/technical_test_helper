import { useEffect, useRef, useState } from 'react';
import Markdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { oneDark } from 'react-syntax-highlighter/dist/esm/styles/prism';
import {
  MODE_LIST,
  MODE_META,
  type ChatRequest,
  type Mode,
} from '@tth/shared';
import { streamChat } from './lib/stream';

const LAST_MODE_KEY = 'tth:lastMode';
const LAST_LANG_KEY = 'tth:lastLanguage';

export function App() {
  const [mode, setMode] = useState<Mode>('hint');
  const [language, setLanguage] = useState('python');
  const [problem, setProblem] = useState('');
  const [code, setCode] = useState('');
  const [answer, setAnswer] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  // Restore last-used mode/language from local storage.
  useEffect(() => {
    chrome.storage?.local.get([LAST_MODE_KEY, LAST_LANG_KEY]).then((v) => {
      if (v[LAST_MODE_KEY]) setMode(v[LAST_MODE_KEY]);
      if (v[LAST_LANG_KEY]) setLanguage(v[LAST_LANG_KEY]);
    });
  }, []);

  const wantsCode = MODE_META[mode].wantsCode;

  const onSelectMode = (m: Mode) => {
    setMode(m);
    chrome.storage?.local.set({ [LAST_MODE_KEY]: m });
  };

  const ask = async () => {
    if (!problem.trim() || busy) return;
    setBusy(true);
    setError('');
    setAnswer('');
    chrome.storage?.local.set({ [LAST_LANG_KEY]: language });

    const controller = new AbortController();
    abortRef.current = controller;

    const req: ChatRequest = {
      mode,
      problem,
      language: language || undefined,
      code: wantsCode && code.trim() ? code : undefined,
    };

    await streamChat(
      req,
      {
        onDelta: (t) => setAnswer((prev) => prev + t),
        onDone: () => setBusy(false),
        onError: (m) => {
          setError(m);
          setBusy(false);
        },
      },
      controller.signal,
    );
  };

  const stop = () => {
    abortRef.current?.abort();
    setBusy(false);
  };

  return (
    <div className="app">
      <header className="header">
        <h1>Technical Test Helper</h1>
        <p className="subtitle">Learn faster — for authorized practice only.</p>
      </header>

      <div className="modes" role="tablist" aria-label="Assistance mode">
        {MODE_LIST.map((m) => (
          <button
            key={m.id}
            className={`mode ${mode === m.id ? 'active' : ''}`}
            onClick={() => onSelectMode(m.id)}
            title={m.description}
            role="tab"
            aria-selected={mode === m.id}
          >
            {m.label}
          </button>
        ))}
      </div>
      <p className="mode-desc">{MODE_META[mode].description}</p>

      <label className="field">
        <span>Language</span>
        <input
          value={language}
          onChange={(e) => setLanguage(e.target.value)}
          placeholder="e.g. python, javascript, java"
        />
      </label>

      <label className="field">
        <span>Problem</span>
        <textarea
          value={problem}
          onChange={(e) => setProblem(e.target.value)}
          placeholder="Paste your coding or aptitude problem here…"
          rows={5}
        />
      </label>

      {wantsCode && (
        <label className="field">
          <span>Your code</span>
          <textarea
            className="mono"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="Paste your current code…"
            rows={8}
          />
        </label>
      )}

      <div className="actions">
        {busy ? (
          <button className="btn stop" onClick={stop}>
            Stop
          </button>
        ) : (
          <button className="btn primary" onClick={ask} disabled={!problem.trim()}>
            Ask
          </button>
        )}
      </div>

      {error && <div className="error">{error}</div>}

      {answer && (
        <section className="answer" aria-live="polite">
          <Markdown
            remarkPlugins={[remarkGfm]}
            components={{
              code({ className, children, ...props }) {
                const match = /language-(\w+)/.exec(className || '');
                const isBlock = className?.includes('language-');
                return isBlock && match ? (
                  <SyntaxHighlighter
                    style={oneDark}
                    language={match[1]}
                    PreTag="div"
                  >
                    {String(children).replace(/\n$/, '')}
                  </SyntaxHighlighter>
                ) : (
                  <code className="inline-code" {...props}>
                    {children}
                  </code>
                );
              },
            }}
          >
            {answer}
          </Markdown>
        </section>
      )}
    </div>
  );
}
