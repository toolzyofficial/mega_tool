import React, { useState } from 'react';
import { Minimize2 } from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader';
import { FileDropzone } from '../../components/common/FileDropzone';
import { ToolResultCard } from '../../components/common/ToolResultCard';
import { compressPdfFile } from '../../services/pdfService';
import { useAppData } from '../../contexts/AppDataContext';
import { useToast } from '../../contexts/ToastContext';

export const CompressPdfPage: React.FC = () => {
  const [files, setFiles] = useState<File[]>([]);
  const [level, setLevel] = useState<'low' | 'medium' | 'high'>('medium');
  const [processing, setProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState('');
  const [resultBlob, setResultBlob] = useState<Blob | null>(null);
  const { recordDownload, recordToolVisit } = useAppData();
  const { showToast } = useToast();

  const handleCompress = async () => {
    if (!files[0]) return;
    setProcessing(true);
    setProgress(10);
    setError('');
    setResultBlob(null);
    try {
      const blob = await compressPdfFile(files[0], level, setProgress);
      setResultBlob(blob);
      recordToolVisit('pdf-compress', `Compressed (${level})`);
      showToast('PDF compressed', 'success');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Compression failed');
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <PageHeader
        title="Compress PDF"
        subtitle="Optimize PDF size directly in your browser using selectable compression levels."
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
          title="Drop a PDF file to compress"
        />

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          {[
            { id: 'low', title: 'Lossless Stream', desc: 'Keeps vector text sharp' },
            { id: 'medium', title: 'Balanced', desc: 'Good clarity & smaller size' },
            { id: 'high', title: 'Maximum Savings', desc: 'Smallest file size' },
          ].map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setLevel(opt.id as typeof level)}
              className={`rounded-xl border p-3 text-left transition-all ${
                level === opt.id
                  ? 'border-brand-purple bg-brand-purple/10 dark:bg-brand-purple/20'
                  : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-navy-900'
              }`}
            >
              <p className="text-xs font-bold text-slate-900 dark:text-white">{opt.title}</p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">{opt.desc}</p>
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={handleCompress}
          disabled={processing || files.length === 0}
          className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-brand-purple to-brand-blue px-4 py-3 text-sm font-semibold text-white hover:opacity-95 disabled:opacity-50"
        >
          <Minimize2 className="h-4 w-4" />
          Compress PDF
        </button>
      </div>

      <ToolResultCard
        processing={processing}
        progress={progress}
        error={error}
        resultBlob={resultBlob}
        originalSizeBytes={files[0]?.size}
        resultFileName={files[0] ? `compressed-${files[0].name}` : 'compressed.pdf'}
        onDownload={() =>
          resultBlob &&
          recordDownload('Compress PDF', `compressed-${files[0]?.name ?? 'doc.pdf'}`, resultBlob.size, 'PDF')
        }
      />
    </div>
  );
};
