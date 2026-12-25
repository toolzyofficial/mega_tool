import React, { useState } from 'react';
import { FilePlus2 } from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader';
import { FileDropzone } from '../../components/common/FileDropzone';
import { ToolResultCard } from '../../components/common/ToolResultCard';
import { imagesToPdf } from '../../services/pdfService';
import { useAppData } from '../../contexts/AppDataContext';
import { useToast } from '../../contexts/ToastContext';

export const ImagesToPdfPage: React.FC = () => {
  const [files, setFiles] = useState<File[]>([]);
  const [pageSize, setPageSize] = useState<'a4' | 'letter' | 'fit'>('a4');
  const [processing, setProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState('');
  const [resultBlob, setResultBlob] = useState<Blob | null>(null);
  const { recordDownload, recordToolVisit } = useAppData();
  const { showToast } = useToast();

  const handleConvert = async () => {
    if (files.length === 0) return;
    setProcessing(true);
    setProgress(10);
    setError('');
    setResultBlob(null);
    try {
      const blob = await imagesToPdf(files, pageSize, setProgress);
      setResultBlob(blob);
      recordToolVisit('pdf-images-to-pdf', `Converted ${files.length} images`);
      showToast('PDF generated from images', 'success');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to convert images to PDF');
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <PageHeader
        title="Images to PDF"
        subtitle="Combine JPG, PNG, or WebP photos into a clean multi-page PDF document."
        backTo="/pdf"
        backLabel="All PDF Tools"
        badge="PDF"
      />

      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-navy-850 p-5 space-y-4">
        <FileDropzone
          accept="image/png,image/jpeg,image/webp"
          multiple
          files={files}
          onFilesChange={(next) => {
            setFiles(next);
            setResultBlob(null);
          }}
          title="Drop images here (PNG, JPG, WebP)"
        />

        <div className="grid grid-cols-3 gap-2.5">
          {[
            { id: 'a4', label: 'A4 Portrait' },
            { id: 'letter', label: 'US Letter' },
            { id: 'fit', label: 'Fit to Image' },
          ].map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setPageSize(opt.id as typeof pageSize)}
              className={`rounded-xl border py-2.5 text-xs font-bold transition-all ${
                pageSize === opt.id
                  ? 'border-brand-purple bg-brand-purple/10 text-brand-purple dark:text-violet-300'
                  : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={handleConvert}
          disabled={processing || files.length === 0}
          className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-brand-purple to-brand-blue px-4 py-3 text-sm font-semibold text-white hover:opacity-95 disabled:opacity-50"
        >
          <FilePlus2 className="h-4 w-4" />
          Convert {files.length} Image{files.length === 1 ? '' : 's'} to PDF
        </button>
      </div>

      <ToolResultCard
        processing={processing}
        progress={progress}
        error={error}
        resultBlob={resultBlob}
        resultFileName="images-bundle.pdf"
        onDownload={() =>
          resultBlob && recordDownload('Images to PDF', 'images-bundle.pdf', resultBlob.size, 'PDF')
        }
      />
    </div>
  );
};
