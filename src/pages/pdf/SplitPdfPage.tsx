import React, { useEffect, useState } from 'react';
import { Scissors } from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader';
import { FileDropzone } from '../../components/common/FileDropzone';
import { FormField, inputClassName } from '../../components/common/FormField';
import { ToolResultCard } from '../../components/common/ToolResultCard';
import { getPdfPageCount, splitPdfFile } from '../../services/pdfService';
import { useAppData } from '../../contexts/AppDataContext';
import { useToast } from '../../contexts/ToastContext';

export const SplitPdfPage: React.FC = () => {
  const [files, setFiles] = useState<File[]>([]);
  const [pageCount, setPageCount] = useState<number | null>(null);
  const [ranges, setRanges] = useState('1');
  const [processing, setProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState('');
  const [resultBlob, setResultBlob] = useState<Blob | null>(null);
  const { recordDownload, recordToolVisit } = useAppData();
  const { showToast } = useToast();

  useEffect(() => {
    if (files.length === 0) {
      setPageCount(null);
      return;
    }
    getPdfPageCount(files[0])
      .then((count) => {
        setPageCount(count);
        setRanges(count > 1 ? `1-${Math.min(2, count)}` : '1');
      })
      .catch(() => setPageCount(null));
  }, [files]);

  const handleSplit = async () => {
    if (!files[0]) return;
    setProcessing(true);
    setProgress(20);
    setError('');
    setResultBlob(null);
    try {
      const blob = await splitPdfFile(files[0], ranges, setProgress);
      setResultBlob(blob);
      recordToolVisit('pdf-split', `Extracted pages (${ranges})`);
      showToast('Pages extracted successfully', 'success');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to split PDF');
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <PageHeader
        title="Split PDF"
        subtitle="Extract specific pages or page ranges into a standalone PDF."
        backTo="/pdf"
        backLabel="All PDF Tools"
        badge="PDF"
      />

      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-navy-850 p-5 space-y-4">
        <FileDropzone
          accept="application/pdf,.pdf"
          files={files}
          onFilesChange={(next) => {
            setFiles(next);
            setResultBlob(null);
            setError('');
          }}
          title="Drop a PDF file to split"
        />

        {files[0] && (
          <FormField
            label={`Pages to Extract ${pageCount ? `(Total pages: ${pageCount})` : ''}`}
            hint="Use commas and hyphens, e.g. 1-3, 5"
          >
            <input
              type="text"
              value={ranges}
              onChange={(e) => setRanges(e.target.value)}
              placeholder="e.g. 1-3, 5"
              className={inputClassName}
            />
          </FormField>
        )}

        <button
          type="button"
          onClick={handleSplit}
          disabled={processing || files.length === 0}
          className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-brand-purple to-brand-blue px-4 py-3 text-sm font-semibold text-white hover:opacity-95 disabled:opacity-50"
        >
          <Scissors className="h-4 w-4" />
          Extract Pages
        </button>
      </div>

      <ToolResultCard
        processing={processing}
        progress={progress}
        error={error}
        resultBlob={resultBlob}
        resultFileName={files[0] ? `split-${files[0].name}` : 'split-document.pdf'}
        onDownload={() =>
          resultBlob &&
          recordDownload('Split PDF', `split-${files[0]?.name ?? 'doc.pdf'}`, resultBlob.size, 'PDF')
        }
      />
    </div>
  );
};
