import React, { useEffect, useState } from 'react';
import { Download, Shrink } from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader';
import { FileDropzone } from '../../components/common/FileDropzone';
import { FormField } from '../../components/common/FormField';
import { ImageDimensions, inspectImageFile, processImageWithCanvas } from '../../services/imageService';
import { downloadBlob, formatBytes } from '../../utils/format';
import { useAppData } from '../../contexts/AppDataContext';
import { useToast } from '../../contexts/ToastContext';

export const ImageCompressorPage: React.FC = () => {
  const [files, setFiles] = useState<File[]>([]);
  const [quality, setQuality] = useState(0.72);
  const [format, setFormat] = useState<'image/jpeg' | 'image/webp'>('image/jpeg');
  const [info, setInfo] = useState<ImageDimensions | null>(null);
  const [output, setOutput] = useState<{ blob: Blob; previewUrl: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const { recordDownload, recordToolVisit } = useAppData();
  const { showToast } = useToast();

  useEffect(() => {
    if (!files[0]) {
      setInfo(null);
      setOutput(null);
      return;
    }
    inspectImageFile(files[0]).then(setInfo).catch(() => setInfo(null));
  }, [files]);

  const handleCompress = async () => {
    if (!files[0]) return;
    setBusy(true);
    try {
      if (output?.previewUrl) URL.revokeObjectURL(output.previewUrl);
      const res = await processImageWithCanvas({
        file: files[0],
        targetMime: format,
        quality,
      });
      setOutput({ blob: res.blob, previewUrl: res.previewUrl });
      recordToolVisit('img-compress', `Compressed (${Math.round(quality * 100)}%)`);
      showToast('Image compressed', 'success');
    } catch {
      showToast('Could not compress image', 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Image Compressor"
        subtitle="Shrink image file sizes with live preview and byte-savings comparison."
        backTo="/images"
        backLabel="All Image Tools"
        badge="Image"
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-navy-850 p-5 space-y-4">
          <FileDropzone
            accept="image/*"
            files={files}
            onFilesChange={(next) => {
              setFiles(next);
              setOutput(null);
            }}
            title="Drop an image to compress"
          />

          {info && (
            <div className="rounded-xl bg-slate-50 dark:bg-navy-900 p-3 text-xs flex flex-wrap gap-4 border border-slate-100 dark:border-slate-800">
              <span>Original: <strong>{formatBytes(info.fileSizeBytes)}</strong></span>
              <span>Dimensions: <strong>{info.width}×{info.height}</strong></span>
              <span>Type: <strong>{info.mimeType}</strong></span>
            </div>
          )}

          <FormField label={`Compression Quality: ${Math.round(quality * 100)}%`}>
            <input
              type="range"
              min={0.1}
              max={0.95}
              step={0.05}
              value={quality}
              onChange={(e) => setQuality(Number(e.target.value))}
              className="w-full accent-brand-purple"
            />
          </FormField>

          <div className="grid grid-cols-2 gap-2.5">
            {[
              { id: 'image/jpeg', label: 'Output JPEG' },
              { id: 'image/webp', label: 'Output WebP' },
            ].map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setFormat(opt.id as typeof format)}
                className={`rounded-xl border py-2 text-xs font-bold ${
                  format === opt.id
                    ? 'border-brand-purple bg-brand-purple/10 text-brand-purple dark:text-violet-300'
                    : 'border-slate-200 dark:border-slate-800'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleCompress}
            disabled={!files[0] || busy}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-brand-purple to-brand-blue px-4 py-3 text-sm font-semibold text-white hover:opacity-95 disabled:opacity-50"
          >
            <Shrink className="h-4 w-4" />
            {busy ? 'Compressing...' : 'Compress Image'}
          </button>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-navy-850 p-5 space-y-4">
          <h2 className="text-sm font-bold">Output Preview & Savings</h2>
          {!output ? (
            <div className="h-60 rounded-xl border border-dashed border-slate-200 dark:border-slate-800 flex items-center justify-center text-xs text-slate-400">
              Compressed preview will appear here
            </div>
          ) : (
            <div className="space-y-4">
              <img
                src={output.previewUrl}
                alt="Compressed preview"
                className="w-full max-h-64 object-contain rounded-xl bg-slate-100 dark:bg-navy-900"
              />
              {info && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-emerald-500/10 border border-emerald-500/25 px-4 py-3 text-xs">
                  <span>
                    New size: <strong>{formatBytes(output.blob.size)}</strong>
                  </span>
                  <span className="font-bold text-emerald-600 dark:text-emerald-300">
                    {Math.round(((info.fileSizeBytes - output.blob.size) / info.fileSizeBytes) * 100)}% reduction
                  </span>
                </div>
              )}
              <button
                type="button"
                onClick={() => {
                  const ext = format === 'image/webp' ? 'webp' : 'jpg';
                  const outName = `compressed-${Date.now()}.${ext}`;
                  downloadBlob(output.blob, outName);
                  recordDownload('Image Compressor', outName, output.blob.size, ext.toUpperCase());
                }}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-emerald-500"
              >
                <Download className="h-4 w-4" /> Download Compressed Image
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
