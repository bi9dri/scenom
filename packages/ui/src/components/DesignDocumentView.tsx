import { useEffect, useRef, useState } from 'react';

export interface DesignDocumentViewProps {
  readonly title: string;
  readonly counts: {
    readonly error: number;
    readonly warning: number;
    readonly info: number;
  };
  readonly markdown: string;
}

export function DesignDocumentView({ title, counts, markdown }: DesignDocumentViewProps) {
  const [copied, setCopied] = useState(false);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(markdown);
      setCopied(true);
      if (copyTimerRef.current !== null) {
        clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <section
      aria-label="設計書・検証チェックシート"
      className="space-y-4 rounded-xl border border-stone-200 bg-white p-6 shadow-xs"
    >
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-200 pb-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-stone-500">
            Compiled Design Document
          </p>
          <h2 className="mt-1 text-lg font-bold text-stone-900">{title}</h2>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="rounded bg-rose-100 px-2 py-0.5 font-semibold text-rose-900">
            Error {counts.error}
          </span>
          <span className="rounded bg-amber-100 px-2 py-0.5 font-semibold text-amber-950">
            Warning {counts.warning}
          </span>
          <span className="rounded bg-sky-100 px-2 py-0.5 font-semibold text-sky-900">
            Info {counts.info}
          </span>
          <button
            type="button"
            onClick={handleCopy}
            className="no-print rounded-md border border-stone-300 bg-white px-3 py-1 font-semibold text-stone-800 hover:bg-stone-100"
          >
            {copied ? 'コピー済み' : 'Markdown をコピー'}
          </button>
        </div>
      </header>

      <pre className="overflow-x-auto whitespace-pre-wrap rounded-lg border border-stone-200 bg-stone-50 p-4 font-mono text-xs leading-relaxed text-stone-800">
        {markdown}
      </pre>
    </section>
  );
}
