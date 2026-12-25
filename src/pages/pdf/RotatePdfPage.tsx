import React, { useState } from 'react';
import { RotateCw } from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader';
import { FileDropzone } from '../../components/common/FileDropzone';
import { ToolResultCard } from '../../components/common/ToolResultCard';
import { rotatePdfFile } from '../../services/pdfService';
import { useAppData } from '../../contexts/AppDataContext';
import { useToast } from '../../contexts/ToastContext';

export const RotatePdfPage: React.FC = () => {
  const [files, setFiles] = useState<File[]>([]);
  const [angle, setAngle] = useState<90 | 180 | 270>(90);
  const [processing, setProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState('');
  const [resultBlob, setResultBlob] = useState<Blob | null>(null);
  const { recordDownload, recordToolVisit } = useAppData();
  const { showToast } = useToast();

  const handleRotate = async () => {
    if (!files[0]) return;
    setProcessing(true);
    setProgress(20);
    setError('');
    setResultBlob(null);
    try {
      const blob = await rotatePdfFile(files[0], angle, setProgress);
      setResultBlob(blob);
      recordToolVisit('pdf-rotate', `Rotated ${angle}°`);
      showToast(`Rotated all pages by ${angle}°`, 'success');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to rotate PDF');
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <PageHeader
        title="Rotate PDF"
        subtitle="Rotate every page in your PDF document by 90°, 180°, or 270° clockwise."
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
          title="Drop a PDF file to rotate"
        />

        <div className="grid grid-cols-3 gap-3">
          {([90, 180, 270] as const).map((deg) => (
            <button
              key={deg}
              type="button"
              onClick={() => setAngle(deg)}
              className={`rounded-xl border py-2.5 text-xs font-bold transition-all ${
                angle === deg
                  ? 'border-brand-purple bg-brand-purple/10 text-brand-purple dark:text-violet-300'
                  : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              {deg}° Clockwise
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={handleRotate}
          disabled={processing || files.length === 0}
          className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-brand-purple to-brand-blue px-4 py-3 text-sm font-semibold text-white hover:opacity-95 disabled:opacity-50"
        >
          <RotateCw className="h-4 w-4" />
          Rotate PDF
        </button>
      </div>

      <ToolResultCard
        processing={processing}
        progress={progress}
        error={error}
        resultBlob={resultBlob}
        resultFileName={files[0] ? `rotated-${files[0].name}` : 'rotated.pdf'}
        onDownload={() =>
          resultBlob &&
          recordDownload('Rotate PDF', `rotated-${files[0]?.name ?? 'doc.pdf'}`, resultBlob.size, 'PDF')
        }
      />
    </div>
  );
};
