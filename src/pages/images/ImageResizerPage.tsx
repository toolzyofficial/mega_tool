import React, { useEffect, useState } from 'react';
import { Download, Lock, Scaling, Unlock } from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader';
import { FileDropzone } from '../../components/common/FileDropzone';
import { FormField, inputClassName } from '../../components/common/FormField';
import { ImageDimensions, inspectImageFile, processImageWithCanvas } from '../../services/imageService';
import { downloadBlob, formatBytes } from '../../utils/format';
import { useAppData } from '../../contexts/AppDataContext';
import { useToast } from '../../contexts/ToastContext';

export const ImageResizerPage: React.FC = () => {
  const [files, setFiles] = useState<File[]>([]);
  const [info, setInfo] = useState<ImageDimensions | null>(null);
  const [width, setWidth] = useState(800);
  const [height, setHeight] = useState(600);
  const [lockRatio, setLockRatio] = useState(true);
  const [output, setOutput] = useState<{ blob: Blob; previewUrl: string; w: number; h: number } | null>(null);
  const { recordDownload, recordToolVisit } = useAppData();
  const { showToast } = useToast();

  useEffect(() => {
    if (!files[0]) {
      setInfo(null);
      setOutput(null);
      return;
    }
    inspectImageFile(files[0]).then((dim) => {
      setInfo(dim);
      setWidth(dim.width);
      setHeight(dim.height);
    });
  }, [files]);

  const handleWidthChange = (nextW: number) => {
    setWidth(nextW);
    if (lockRatio && info && info.width > 0) {
      setHeight(Math.max(1, Math.round((nextW / info.width) * info.height)));
    }
  };

  const handleHeightChange = (nextH: number) => {
    setHeight(nextH);
    if (lockRatio && info && info.height > 0) {
      setWidth(Math.max(1, Math.round((nextH / info.height) * info.width)));
    }
  };

  const handleResize = async () => {
    if (!files[0]) return;
    try {
      if (output?.previewUrl) URL.revokeObjectURL(output.previewUrl);
      const res = await processImageWithCanvas({
        file: files[0],
        width: Math.max(1, width),
        height: Math.max(1, height),
      });
      setOutput({ blob: res.blob, previewUrl: res.previewUrl, w: res.width, h: res.height });
      recordToolVisit('img-resize', `Resized to ${res.width}×${res.height}`);
      showToast('Image resized', 'success');
    } catch {
      showToast('Resize failed', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Image Resizer"
        subtitle="Resize images to exact pixel dimensions with optional aspect ratio lock."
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
            title="Drop an image to resize"
          />

          {info && (
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>Original: {info.width} × {info.height} px</span>
                <button
                  type="button"
                  onClick={() => setLockRatio((v) => !v)}
                  className="inline-flex items-center gap-1 font-semibold text-brand-purple dark:text-violet-300"
                >
                  {lockRatio ? <Lock className="h-3.5 w-3.5" /> : <Unlock className="h-3.5 w-3.5" />}
                  {lockRatio ? 'Aspect Locked' : 'Unlocked'}
                </button>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <FormField label="Width (px)">
                  <input
                    type="number"
                    min={1}
                    max={8000}
                    value={width}
                    onChange={(e) => handleWidthChange(Number(e.target.value))}
                    className={inputClassName}
                  />
                </FormField>
                <FormField label="Height (px)">
                  <input
                    type="number"
                    min={1}
                    max={8000}
                    value={height}
                    onChange={(e) => handleHeightChange(Number(e.target.value))}
                    className={inputClassName}
                  />
                </FormField>
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={handleResize}
            disabled={!files[0]}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-brand-purple to-brand-blue px-4 py-3 text-sm font-semibold text-white hover:opacity-95 disabled:opacity-50"
          >
            <Scaling className="h-4 w-4" /> Resize Image
          </button>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-navy-850 p-5 space-y-4">
          <h2 className="text-sm font-bold">Resized Preview</h2>
          {!output ? (
            <div className="h-60 rounded-xl border border-dashed border-slate-200 dark:border-slate-800 flex items-center justify-center text-xs text-slate-400">
              Resized output will appear here
            </div>
          ) : (
            <div className="space-y-4">
              <img
                src={output.previewUrl}
                alt="Resized preview"
                className="w-full max-h-64 object-contain rounded-xl bg-slate-100 dark:bg-navy-900"
              />
              <div className="flex justify-between text-xs text-slate-500">
                <span>Dimensions: <strong>{output.w} × {output.h} px</strong></span>
                <span>Size: <strong>{formatBytes(output.blob.size)}</strong></span>
              </div>
              <button
                type="button"
                onClick={() => {
                  const name = `resized-${output.w}x${output.h}-${files[0]?.name ?? 'image.png'}`;
                  downloadBlob(output.blob, name);
                  recordDownload('Image Resizer', name, output.blob.size, 'IMAGE');
                }}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-emerald-500"
              >
                <Download className="h-4 w-4" /> Download Resized Image
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
