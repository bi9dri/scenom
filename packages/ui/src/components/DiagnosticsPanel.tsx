import type { Diagnostic, DiagnosticSeverity, Viewer } from '@scenom/ir';
import { useState } from 'react';
import { formatDiagnosticCategory, formatDiagnosticSeverity } from '../model/labels.js';
import { filterDiagnosticsForViewer } from '../model/navigation.js';

export interface DiagnosticsPanelProps {
  readonly diagnostics: readonly Diagnostic[];
  readonly viewer?: Viewer;
  readonly onJumpToDiagnostic: (diagnostic: Diagnostic) => void;
}

function severityBadgeClass(severity: DiagnosticSeverity): string {
  switch (severity) {
    case 'error':
      return 'bg-rose-100 text-rose-900';
    case 'warning':
      return 'bg-amber-100 text-amber-950';
    case 'info':
      return 'bg-sky-100 text-sky-900';
  }
}

export function DiagnosticsPanel({
  diagnostics,
  viewer = { role: 'gm' },
  onJumpToDiagnostic,
}: DiagnosticsPanelProps) {
  const [severityFilter, setSeverityFilter] = useState<'all' | DiagnosticSeverity>('all');

  if (viewer.role !== 'gm') {
    return (
      <p className="rounded-lg border border-dashed border-stone-200 p-4 text-xs text-stone-500">
        検証レポートは GM 視点に切り替えると表示されます。
      </p>
    );
  }

  const visibleDiagnostics = filterDiagnosticsForViewer(diagnostics, viewer);
  const errorCount = visibleDiagnostics.filter((item) => item.severity === 'error').length;
  const warningCount = visibleDiagnostics.filter((item) => item.severity === 'warning').length;
  const infoCount = visibleDiagnostics.filter((item) => item.severity === 'info').length;
  const filtered =
    severityFilter === 'all'
      ? visibleDiagnostics
      : visibleDiagnostics.filter((item) => item.severity === severityFilter);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-1.5 text-xs">
        <button
          type="button"
          onClick={() => setSeverityFilter('all')}
          className={`rounded-md px-2.5 py-1 font-medium ${
            severityFilter === 'all' ? 'bg-stone-900 text-white' : 'bg-stone-100 text-stone-700'
          }`}
        >
          すべて ({visibleDiagnostics.length})
        </button>
        <button
          type="button"
          onClick={() => setSeverityFilter('error')}
          className={`rounded-md px-2.5 py-1 font-medium ${
            severityFilter === 'error' ? 'bg-rose-700 text-white' : 'bg-rose-50 text-rose-900'
          }`}
        >
          エラー ({errorCount})
        </button>
        <button
          type="button"
          onClick={() => setSeverityFilter('warning')}
          className={`rounded-md px-2.5 py-1 font-medium ${
            severityFilter === 'warning' ? 'bg-amber-700 text-white' : 'bg-amber-50 text-amber-950'
          }`}
        >
          警告 ({warningCount})
        </button>
        <button
          type="button"
          onClick={() => setSeverityFilter('info')}
          className={`rounded-md px-2.5 py-1 font-medium ${
            severityFilter === 'info' ? 'bg-sky-700 text-white' : 'bg-sky-50 text-sky-900'
          }`}
        >
          情報 ({infoCount})
        </button>
      </div>

      {filtered.length === 0 ? (
        <p className="rounded-lg border border-dashed border-stone-200 p-4 text-xs text-stone-500">
          該当する診断メッセージはありません。
        </p>
      ) : (
        <ul className="space-y-2.5">
          {filtered.map((item) => (
            <li key={item.id}>
              <button
                type="button"
                data-diagnostic-code={item.code}
                onClick={() => onJumpToDiagnostic(item)}
                className="w-full rounded-lg border border-stone-200 bg-white p-3 text-left transition-colors hover:border-stone-400 hover:bg-stone-50"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span
                    className={`rounded px-2 py-0.5 font-semibold ${severityBadgeClass(
                      item.severity,
                    )}`}
                  >
                    {formatDiagnosticSeverity(item.severity)}
                  </span>
                  <span className="text-[11px] font-medium text-stone-500">
                    {formatDiagnosticCategory(item.category)}
                  </span>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-stone-800">{item.message}</p>
                {item.fixHint ? (
                  <p className="mt-1 text-[11px] leading-relaxed text-stone-500">
                    修正ヒント：{item.fixHint}
                  </p>
                ) : null}
                {item.suppression ? (
                  <p className="mt-1 text-[11px] text-emerald-800">
                    承認済み理由：{item.suppression.reason}
                  </p>
                ) : null}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
