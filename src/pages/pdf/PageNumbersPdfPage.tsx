import React, { useState } from 'react';
import { Hash } from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader';
import { FileDropzone } from '../../components/common/FileDropzone';
import { FormField, inputClassName } from '../../components/common/FormField';
import { ToolResultCard } from '../../components/common/ToolResultCard';
import { addPageNumbersToPdf } from '../../services/pdfService';
import { useAppData } from '../../contexts/AppDataContext';
import { useToast } from '../../contexts/ToastContext';

export const PageNumbersPdfPage: React.FC = () => {
  const [files, setFiles] = useState<File[]>([]);
  const [position, setPosition] = useState<'bottom-center' | 'bottom-right' | 'top-right'>('bottom-center');
  const [prefix, setPrefix] = useState('Page ');
  const [processing, setProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState('');
  const [resultBlob, setResultBlob] = useState<Blob | null>(null);
  const { recordDownload, recordToolVisit } = useAppData();
  const { showToast } = useToast();

  const handleNumbering = async () => {
    if (!files[0]) return;
    setProcessing(true);
    setProgress(20);
    setError('');
    setResultBlob(null);
    try {
      const blob = await addPageNumbersToPdf(files[0], position, prefix, setProgress);
      setResultBlob(blob);
      recordToolVisit('pdf-page-numbers', 'Added page numbers');
      showToast('Page numbers added', 'success');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to add page numbers');
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <PageHeader
        title="Page Numbers"
        subtitle="Stamp clean page numbering across every page of your PDF."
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
          }}
          title="Drop a PDF file to add page numbers"
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <FormField label="Position">
            <select
              value={position}
              onChange={(e) => setPosition(e.target.value as typeof position)}
              className={inputClassName}
            >
              <option value="bottom-center">Bottom Center</option>
              <option value="bottom-right">Bottom Right</option>
              <option value="top-right">Top Right</option>
            </select>
          </FormField>
          <FormField label="Label Prefix" hint='Example output: "Page 1 / 5"'>
            <input
              type="text"
              value={prefix}
              onChange={(e) => setPrefix(e.target.value)}
              className={inputClassName}
            />
          </FormField>
        </div>

        <button
          type="button"
          onClick={handleNumbering}
          disabled={processing || files.length === 0}
          className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-brand-purple to-brand-blue px-4 py-3 text-sm font-semibold text-white hover:opacity-95 disabled:opacity-50"
        >
          <Hash className="h-4 w-4" />
          Add Page Numbers
        </button>
      </div>

      <ToolResultCard
        processing={processing}
        progress={progress}
        error={error}
        resultBlob={resultBlob}
        resultFileName={files[0] ? `numbered-${files[0].name}` : 'numbered.pdf'}
        onDownload={() =>
          resultBlob &&
          recordDownload('Page Numbers', `numbered-${files[0]?.name ?? 'doc.pdf'}`, resultBlob.size, 'PDF')
        }
      />
    </div>
  );
};
