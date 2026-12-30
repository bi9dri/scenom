import type { Viewer } from '@scenom/ir';
import { useEffect, useRef, useState } from 'react';

export interface DesignDocumentViewProps {
  readonly title: string;
  readonly counts: {
    readonly error: number;
    readonly warning: number;
    readonly info: number;
  };
  readonly markdown: string;
  readonly viewer?: Viewer;
}

export function DesignDocumentView({
  title,
  counts,
  markdown,
  viewer = { role: 'gm' },
}: DesignDocumentViewProps) {
  const [copied, setCopied] = useState(false);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  if (viewer.role !== 'gm') {
    return (
      <section
        aria-label="設計書・検証チェックシート"
        className="space-y-4 rounded-xl border border-stone-200 bg-white p-6 shadow-xs"
      >
        <header className="border-b border-stone-200 pb-4">
          <p className="text-xs font-semibold text-stone-500">設計書・検証チェックシート</p>
          <h2 className="mt-1 text-lg font-bold text-stone-900">{title}</h2>
        </header>
        <p className="rounded-lg border border-dashed border-stone-200 p-4 text-xs text-stone-500">
          設計書・検証チェックシートは GM 視点に切り替えると表示されます。
        </p>
      </section>
    );
  }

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
          <p className="text-xs font-semibold text-stone-500">設計書・検証チェックシート</p>
          <h2 className="mt-1 text-lg font-bold text-stone-900">{title}</h2>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="rounded bg-rose-100 px-2 py-0.5 font-semibold text-rose-900">
            エラー {counts.error}
          </span>
          <span className="rounded bg-amber-100 px-2 py-0.5 font-semibold text-amber-950">
            警告 {counts.warning}
          </span>
          <span className="rounded bg-sky-100 px-2 py-0.5 font-semibold text-sky-900">
            情報 {counts.info}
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
