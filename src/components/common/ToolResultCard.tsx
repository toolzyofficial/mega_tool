import React from 'react';
import { CheckCircle2, Download, Loader2 } from 'lucide-react';
import { downloadBlob, formatBytes } from '../../utils/format';

interface ToolResultCardProps {
  processing: boolean;
  progress: number;
  error: string;
  resultBlob: Blob | null;
  resultFileName: string;
  originalSizeBytes?: number;
  onDownload?: () => void;
}

export const ToolResultCard: React.FC<ToolResultCardProps> = ({
  processing,
  progress,
  error,
  resultBlob,
  resultFileName,
  originalSizeBytes,
  onDownload,
}) => {
  if (!processing && !error && !resultBlob) return null;

  return (
    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-navy-850 p-5 space-y-4">
      {processing && (
        <div className="space-y-2.5">
          <div className="flex items-center justify-between text-xs font-semibold">
            <span className="flex items-center gap-2 text-brand-purple dark:text-violet-300">
              <Loader2 className="h-4 w-4 animate-spin" />
              Processing in browser...
            </span>
            <span>{progress}%</span>
          </div>
          <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-navy-900 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-brand-purple to-brand-blue transition-all duration-200"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3.5 text-xs font-medium text-rose-500">
          {error}
        </div>
      )}

      {resultBlob && !processing && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-xl bg-emerald-500/10 border border-emerald-500/25 p-4">
          <div className="flex items-start gap-3 min-w-0">
            <CheckCircle2 className="h-5 w-5 text-emerald-500 shrink-0 mt-0.5" />
            <div className="min-w-0">
              <p className="text-sm font-bold text-slate-900 dark:text-white truncate">
                {resultFileName}
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                Output size: <strong>{formatBytes(resultBlob.size)}</strong>
                {originalSizeBytes && originalSizeBytes > 0 && (
                  <span className="ml-2">
                    ({Math.round(((originalSizeBytes - resultBlob.size) / originalSizeBytes) * 100)}%{' '}
                    {resultBlob.size <= originalSizeBytes ? 'saved' : 'delta'})
                  </span>
                )}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              downloadBlob(resultBlob, resultFileName);
              onDownload?.();
            }}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-emerald-500 active:scale-95 transition-all shrink-0"
          >
            <Download className="h-4 w-4" />
            Download File
          </button>
        </div>
      )}
    </div>
  );
};
