import React, { useState } from 'react';
import { Download, Images, Loader2 } from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader';
import { FileDropzone } from '../../components/common/FileDropzone';
import { pdfToImages } from '../../services/pdfService';
import { downloadBlob, formatBytes } from '../../utils/format';
import { useAppData } from '../../contexts/AppDataContext';
import { useToast } from '../../contexts/ToastContext';

export const PdfToImagesPage: React.FC = () => {
  const [files, setFiles] = useState<File[]>([]);
  const [format, setFormat] = useState<'png' | 'jpeg'>('png');
  const [processing, setProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState('');
  const [pages, setPages] = useState<Array<{ pageNumber: number; blob: Blob; previewUrl: string }>>([]);
  const { recordDownload, recordToolVisit } = useAppData();
  const { showToast } = useToast();

  const handleRender = async () => {
    if (!files[0]) return;
    setProcessing(true);
    setProgress(10);
    setError('');
    pages.forEach((p) => URL.revokeObjectURL(p.previewUrl));
    setPages([]);

    try {
      const rendered = await pdfToImages(files[0], format, 1.75, setProgress);
      setPages(rendered);
      recordToolVisit('pdf-to-images', `Rendered ${rendered.length} pages`);
      showToast(`Rendered ${rendered.length} page image(s)`, 'success');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to render PDF pages');
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <PageHeader
        title="PDF to Images"
        subtitle="Render every page of your PDF into high-resolution PNG or JPEG images."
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
            setPages([]);
          }}
          title="Drop a PDF file to render as images"
        />

        <div className="grid grid-cols-2 gap-3">
          {(['png', 'jpeg'] as const).map((fmt) => (
            <button
              key={fmt}
              type="button"
              onClick={() => setFormat(fmt)}
              className={`rounded-xl border py-2.5 text-xs font-bold uppercase transition-all ${
                format === fmt
                  ? 'border-brand-purple bg-brand-purple/10 text-brand-purple dark:text-violet-300'
                  : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              Export as {fmt}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={handleRender}
          disabled={processing || files.length === 0}
          className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-brand-purple to-brand-blue px-4 py-3 text-sm font-semibold text-white hover:opacity-95 disabled:opacity-50"
        >
          <Images className="h-4 w-4" />
          Convert PDF Pages
        </button>

        {processing && (
          <div className="flex items-center gap-2 text-xs font-semibold text-brand-purple">
            <Loader2 className="h-4 w-4 animate-spin" /> Rendering pages ({progress}%)...
          </div>
        )}

        {error && (
          <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs font-medium text-rose-500">
            {error}
          </div>
        )}
      </div>

      {pages.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {pages.map((p) => {
            const outName = `page-${p.pageNumber}.${format === 'jpeg' ? 'jpg' : 'png'}`;
            return (
              <div
                key={p.pageNumber}
                className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-navy-850 p-3 space-y-3"
              >
                <img
                  src={p.previewUrl}
                  alt={`Page ${p.pageNumber}`}
                  className="w-full h-48 object-contain rounded-xl bg-slate-100 dark:bg-navy-900"
                />
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold">Page {p.pageNumber}</span>
                  <span className="text-slate-400">{formatBytes(p.blob.size)}</span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    downloadBlob(p.blob, outName);
                    recordDownload('PDF to Images', outName, p.blob.size, format.toUpperCase());
                  }}
                  className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-500"
                >
                  <Download className="h-3.5 w-3.5" /> Download {format.toUpperCase()}
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
