import React, { useState } from 'react';
import { ArrowDown, ArrowUp, Files } from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader';
import { FileDropzone } from '../../components/common/FileDropzone';
import { ToolResultCard } from '../../components/common/ToolResultCard';
import { mergePdfFiles } from '../../services/pdfService';
import { useAppData } from '../../contexts/AppDataContext';
import { useToast } from '../../contexts/ToastContext';

export const MergePdfPage: React.FC = () => {
  const [files, setFiles] = useState<File[]>([]);
  const [processing, setProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState('');
  const [resultBlob, setResultBlob] = useState<Blob | null>(null);
  const { recordDownload, recordToolVisit } = useAppData();
  const { showToast } = useToast();

  const moveFile = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= files.length) return;
    const copy = [...files];
    [copy[index], copy[target]] = [copy[target], copy[index]];
    setFiles(copy);
  };

  const handleMerge = async () => {
    if (files.length < 2) {
      setError('Select at least 2 PDF files to merge.');
      return;
    }
    setProcessing(true);
    setProgress(10);
    setError('');
    setResultBlob(null);
    try {
      const blob = await mergePdfFiles(files, setProgress);
      setResultBlob(blob);
      recordToolVisit('pdf-merge', `Merged ${files.length} PDFs`);
      showToast('PDFs merged successfully', 'success');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to merge PDFs. Ensure none are password-locked.');
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <PageHeader
        title="Merge PDF"
        subtitle="Combine two or more PDF documents in your preferred order."
        backTo="/pdf"
        backLabel="All PDF Tools"
        badge="PDF"
      />

      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-navy-850 p-5 space-y-4">
        <FileDropzone
          accept="application/pdf,.pdf"
          multiple
          files={files}
          onFilesChange={(next) => {
            setFiles(next);
            setResultBlob(null);
          }}
          title="Drop PDF files here to merge"
        />

        {files.length > 1 && (
          <div className="space-y-2 pt-2">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Merge Order
            </p>
            <div className="space-y-1.5">
              {files.map((f, idx) => (
                <div
                  key={`${f.name}-${idx}`}
                  className="flex items-center justify-between rounded-xl bg-slate-50 dark:bg-navy-900 px-3 py-2 text-xs"
                >
                  <span className="font-medium truncate">
                    {idx + 1}. {f.name}
                  </span>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => moveFile(idx, -1)}
                      disabled={idx === 0}
                      aria-label="Move up"
                      className="rounded p-1 hover:bg-slate-200 dark:hover:bg-navy-800 disabled:opacity-30"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveFile(idx, 1)}
                      disabled={idx === files.length - 1}
                      aria-label="Move down"
                      className="rounded p-1 hover:bg-slate-200 dark:hover:bg-navy-800 disabled:opacity-30"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        <button
          type="button"
          onClick={handleMerge}
          disabled={processing || files.length < 2}
          className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-brand-purple to-brand-blue px-4 py-3 text-sm font-semibold text-white hover:opacity-95 disabled:opacity-50"
        >
          <Files className="h-4 w-4" />
          Merge {files.length} PDF{files.length === 1 ? '' : 's'}
        </button>
      </div>

      <ToolResultCard
        processing={processing}
        progress={progress}
        error={error}
        resultBlob={resultBlob}
        resultFileName="merged-document.pdf"
        onDownload={() =>
          resultBlob && recordDownload('Merge PDF', 'merged-document.pdf', resultBlob.size, 'PDF')
        }
      />
    </div>
  );
};
