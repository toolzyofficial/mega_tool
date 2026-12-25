import React, { useState } from 'react';
import { Stamp } from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader';
import { FileDropzone } from '../../components/common/FileDropzone';
import { FormField, inputClassName } from '../../components/common/FormField';
import { ToolResultCard } from '../../components/common/ToolResultCard';
import { addWatermarkToPdf } from '../../services/pdfService';
import { useAppData } from '../../contexts/AppDataContext';
import { useToast } from '../../contexts/ToastContext';

export const WatermarkPdfPage: React.FC = () => {
  const [files, setFiles] = useState<File[]>([]);
  const [text, setText] = useState('CONFIDENTIAL');
  const [opacity, setOpacity] = useState(0.25);
  const [fontSize, setFontSize] = useState(42);
  const [processing, setProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState('');
  const [resultBlob, setResultBlob] = useState<Blob | null>(null);
  const { recordDownload, recordToolVisit } = useAppData();
  const { showToast } = useToast();

  const handleApply = async () => {
    if (!files[0]) return;
    if (!text.trim()) {
      setError('Enter watermark text.');
      return;
    }
    setProcessing(true);
    setProgress(20);
    setError('');
    setResultBlob(null);
    try {
      const blob = await addWatermarkToPdf(files[0], text.trim(), opacity, fontSize, setProgress);
      setResultBlob(blob);
      recordToolVisit('pdf-watermark', `Stamped "${text.trim()}"`);
      showToast('Watermark applied', 'success');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to watermark PDF');
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <PageHeader
        title="Add Watermark"
        subtitle="Stamp a diagonal text watermark onto every page of your PDF."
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
          title="Drop a PDF file to watermark"
        />

        <FormField label="Watermark Text" required>
          <input
            type="text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="CONFIDENTIAL"
            className={inputClassName}
          />
        </FormField>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <FormField label={`Opacity: ${Math.round(opacity * 100)}%`}>
            <input
              type="range"
              min={0.08}
              max={0.8}
              step={0.02}
              value={opacity}
              onChange={(e) => setOpacity(Number(e.target.value))}
              className="w-full accent-brand-purple"
            />
          </FormField>
          <FormField label={`Font Size: ${fontSize} pt`}>
            <input
              type="range"
              min={18}
              max={72}
              step={2}
              value={fontSize}
              onChange={(e) => setFontSize(Number(e.target.value))}
              className="w-full accent-brand-purple"
            />
          </FormField>
        </div>

        <button
          type="button"
          onClick={handleApply}
          disabled={processing || files.length === 0}
          className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-brand-purple to-brand-blue px-4 py-3 text-sm font-semibold text-white hover:opacity-95 disabled:opacity-50"
        >
          <Stamp className="h-4 w-4" />
          Apply Watermark
        </button>
      </div>

      <ToolResultCard
        processing={processing}
        progress={progress}
        error={error}
        resultBlob={resultBlob}
        resultFileName={files[0] ? `watermarked-${files[0].name}` : 'watermarked.pdf'}
        onDownload={() =>
          resultBlob &&
          recordDownload('Add Watermark', `watermarked-${files[0]?.name ?? 'doc.pdf'}`, resultBlob.size, 'PDF')
        }
      />
    </div>
  );
};
