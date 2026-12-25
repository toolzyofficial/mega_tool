import React, { useEffect, useState } from 'react';
import { Download, Sparkles } from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader';
import { FileDropzone } from '../../components/common/FileDropzone';
import { FormField } from '../../components/common/FormField';
import { ImageDimensions, inspectImageFile, processImageWithCanvas } from '../../services/imageService';
import { downloadBlob, formatBytes } from '../../utils/format';
import { useAppData } from '../../contexts/AppDataContext';
import { useToast } from '../../contexts/ToastContext';

interface ImageConverterPageProps {
  mode: 'jpg-to-png' | 'png-to-jpg' | 'webp';
}

export const ImageConverterPage: React.FC<ImageConverterPageProps> = ({ mode }) => {
  const defaultTarget =
    mode === 'jpg-to-png' ? 'image/png' : mode === 'png-to-jpg' ? 'image/jpeg' : 'image/webp';

  const [files, setFiles] = useState<File[]>([]);
  const [targetMime, setTargetMime] = useState<'image/png' | 'image/jpeg' | 'image/webp'>(defaultTarget);
  const [quality, setQuality] = useState(0.9);
  const [info, setInfo] = useState<ImageDimensions | null>(null);
  const [output, setOutput] = useState<{ blob: Blob; previewUrl: string } | null>(null);
  const { recordDownload, recordToolVisit } = useAppData();
  const { showToast } = useToast();

  useEffect(() => {
    setTargetMime(defaultTarget);
    setOutput(null);
  }, [defaultTarget]);

  useEffect(() => {
    if (!files[0]) {
      setInfo(null);
      setOutput(null);
      return;
    }
    inspectImageFile(files[0]).then(setInfo).catch(() => setInfo(null));
  }, [files]);

  const title =
    mode === 'jpg-to-png'
      ? 'JPG to PNG Converter'
      : mode === 'png-to-jpg'
      ? 'PNG to JPG Converter'
      : 'WebP Converter';

  const handleConvert = async () => {
    if (!files[0]) return;
    try {
      if (output?.previewUrl) URL.revokeObjectURL(output.previewUrl);
      const res = await processImageWithCanvas({
        file: files[0],
        targetMime,
        quality,
      });
      setOutput({ blob: res.blob, previewUrl: res.previewUrl });
      const toolId =
        mode === 'jpg-to-png' ? 'img-jpg-to-png' : mode === 'png-to-jpg' ? 'img-png-to-jpg' : 'img-webp';
      recordToolVisit(toolId, `Converted to ${targetMime.split('/')[1].toUpperCase()}`);
      showToast('Format conversion complete', 'success');
    } catch {
      showToast('Failed to convert image', 'error');
    }
  };

  const ext = targetMime === 'image/png' ? 'png' : targetMime === 'image/webp' ? 'webp' : 'jpg';

  return (
    <div className="space-y-6">
      <PageHeader
        title={title}
        subtitle="Fast lossless/lossy format conversion with instant preview and file size telemetry."
        backTo="/images"
        backLabel="All Image Tools"
        badge="Converter"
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
            title="Drop source image to convert"
          />

          {info && (
            <div className="rounded-xl bg-slate-50 dark:bg-navy-900 p-3 text-xs flex flex-wrap gap-3 border border-slate-100 dark:border-slate-800">
              <span>Source: <strong>{info.mimeType}</strong></span>
              <span>Dimensions: <strong>{info.width}×{info.height}</strong></span>
              <span>Size: <strong>{formatBytes(info.fileSizeBytes)}</strong></span>
            </div>
          )}

          <div className="grid grid-cols-3 gap-2">
            {[
              { mime: 'image/png', label: 'PNG' },
              { mime: 'image/jpeg', label: 'JPG' },
              { mime: 'image/webp', label: 'WebP' },
            ].map((opt) => (
              <button
                key={opt.mime}
                type="button"
                onClick={() => setTargetMime(opt.mime as typeof targetMime)}
                className={`rounded-xl border py-2 text-xs font-bold ${
                  targetMime === opt.mime
                    ? 'border-brand-purple bg-brand-purple/10 text-brand-purple dark:text-violet-300'
                    : 'border-slate-200 dark:border-slate-800'
                }`}
              >
                To {opt.label}
              </button>
            ))}
          </div>

          {targetMime !== 'image/png' && (
            <FormField label={`Output Quality: ${Math.round(quality * 100)}%`}>
              <input
                type="range"
                min={0.2}
                max={1}
                step={0.05}
                value={quality}
                onChange={(e) => setQuality(Number(e.target.value))}
                className="w-full accent-brand-purple"
              />
            </FormField>
          )}

          <button
            type="button"
            onClick={handleConvert}
            disabled={!files[0]}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-brand-purple to-brand-blue px-4 py-3 text-sm font-semibold text-white hover:opacity-95 disabled:opacity-50"
          >
            <Sparkles className="h-4 w-4" /> Convert to {ext.toUpperCase()}
          </button>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-navy-850 p-5 space-y-4">
          <h2 className="text-sm font-bold">Converted Output</h2>
          {!output ? (
            <div className="h-60 rounded-xl border border-dashed border-slate-200 dark:border-slate-800 flex items-center justify-center text-xs text-slate-400">
              Converted image preview will appear here
            </div>
          ) : (
            <div className="space-y-4">
              <img
                src={output.previewUrl}
                alt="Converted output"
                className="w-full max-h-64 object-contain rounded-xl bg-slate-100 dark:bg-navy-900"
              />
              <button
                type="button"
                onClick={() => {
                  const base = files[0]?.name.replace(/\.[^.]+$/, '') ?? 'converted';
                  const name = `${base}.${ext}`;
                  downloadBlob(output.blob, name);
                  recordDownload(title, name, output.blob.size, ext.toUpperCase());
                }}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-emerald-500"
              >
                <Download className="h-4 w-4" /> Download .{ext} ({formatBytes(output.blob.size)})
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
