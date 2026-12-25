import React, { useEffect, useState } from 'react';
import { Crop, Download } from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader';
import { FileDropzone } from '../../components/common/FileDropzone';
import { FormField, inputClassName } from '../../components/common/FormField';
import { ImageDimensions, inspectImageFile, processImageWithCanvas } from '../../services/imageService';
import { downloadBlob, formatBytes } from '../../utils/format';
import { useAppData } from '../../contexts/AppDataContext';
import { useToast } from '../../contexts/ToastContext';

export const ImageCropperPage: React.FC = () => {
  const [files, setFiles] = useState<File[]>([]);
  const [sourceUrl, setSourceUrl] = useState<string | null>(null);
  const [info, setInfo] = useState<ImageDimensions | null>(null);
  const [cropX, setCropX] = useState(0);
  const [cropY, setCropY] = useState(0);
  const [cropW, setCropW] = useState(300);
  const [cropH, setCropH] = useState(300);
  const [output, setOutput] = useState<{ blob: Blob; previewUrl: string } | null>(null);
  const { recordDownload, recordToolVisit } = useAppData();
  const { showToast } = useToast();

  useEffect(() => {
    if (!files[0]) {
      setSourceUrl(null);
      setInfo(null);
      setOutput(null);
      return;
    }
    const url = URL.createObjectURL(files[0]);
    setSourceUrl(url);
    inspectImageFile(files[0]).then((dim) => {
      setInfo(dim);
      setCropX(Math.round(dim.width * 0.1));
      setCropY(Math.round(dim.height * 0.1));
      setCropW(Math.round(dim.width * 0.8));
      setCropH(Math.round(dim.height * 0.8));
    });
    return () => URL.revokeObjectURL(url);
  }, [files]);

  const applyAspectPreset = (ratioW: number, ratioH: number) => {
    if (!info) return;
    let w = info.width;
    let h = Math.round((w * ratioH) / ratioW);
    if (h > info.height) {
      h = info.height;
      w = Math.round((h * ratioW) / ratioH);
    }
    setCropX(Math.round((info.width - w) / 2));
    setCropY(Math.round((info.height - h) / 2));
    setCropW(w);
    setCropH(h);
  };

  const handleCrop = async () => {
    if (!files[0]) return;
    try {
      if (output?.previewUrl) URL.revokeObjectURL(output.previewUrl);
      const res = await processImageWithCanvas({
        file: files[0],
        crop: { x: cropX, y: cropY, width: cropW, height: cropH },
      });
      setOutput({ blob: res.blob, previewUrl: res.previewUrl });
      recordToolVisit('img-crop', `Cropped ${res.width}×${res.height}`);
      showToast('Image cropped', 'success');
    } catch {
      showToast('Failed to crop image', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Image Cropper"
        subtitle="Crop images with live region overlay, preset aspect ratios, and instant download."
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
            title="Drop an image to crop"
          />

          {info && (
            <>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => applyAspectPreset(1, 1)}
                  className="rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1 text-xs font-semibold hover:border-brand-purple"
                >
                  1:1 Square
                </button>
                <button
                  type="button"
                  onClick={() => applyAspectPreset(16, 9)}
                  className="rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1 text-xs font-semibold hover:border-brand-purple"
                >
                  16:9 Wide
                </button>
                <button
                  type="button"
                  onClick={() => applyAspectPreset(4, 3)}
                  className="rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1 text-xs font-semibold hover:border-brand-purple"
                >
                  4:3 Classic
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <FormField label="X (px)">
                  <input
                    type="number"
                    min={0}
                    max={Math.max(0, info.width - 1)}
                    value={cropX}
                    onChange={(e) => setCropX(Number(e.target.value))}
                    className={inputClassName}
                  />
                </FormField>
                <FormField label="Y (px)">
                  <input
                    type="number"
                    min={0}
                    max={Math.max(0, info.height - 1)}
                    value={cropY}
                    onChange={(e) => setCropY(Number(e.target.value))}
                    className={inputClassName}
                  />
                </FormField>
                <FormField label="Width">
                  <input
                    type="number"
                    min={1}
                    max={info.width}
                    value={cropW}
                    onChange={(e) => setCropW(Number(e.target.value))}
                    className={inputClassName}
                  />
                </FormField>
                <FormField label="Height">
                  <input
                    type="number"
                    min={1}
                    max={info.height}
                    value={cropH}
                    onChange={(e) => setCropH(Number(e.target.value))}
                    className={inputClassName}
                  />
                </FormField>
              </div>
            </>
          )}

          <button
            type="button"
            onClick={handleCrop}
            disabled={!files[0]}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-brand-purple to-brand-blue px-4 py-3 text-sm font-semibold text-white hover:opacity-95 disabled:opacity-50"
          >
            <Crop className="h-4 w-4" /> Crop Selection
          </button>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-navy-850 p-5 space-y-4">
          <h2 className="text-sm font-bold">Visual Crop Region & Result</h2>
          {sourceUrl && info && (
            <div className="relative mx-auto w-fit max-w-full overflow-hidden rounded-xl bg-slate-900">
              <img src={sourceUrl} alt="Source" className="max-h-56 w-auto opacity-60" />
              <div
                className="absolute border-2 border-brand-purple bg-white/10 pointer-events-none"
                style={{
                  left: `${(cropX / info.width) * 100}%`,
                  top: `${(cropY / info.height) * 100}%`,
                  width: `${Math.min(100, (cropW / info.width) * 100)}%`,
                  height: `${Math.min(100, (cropH / info.height) * 100)}%`,
                }}
              />
            </div>
          )}

          {output && (
            <div className="space-y-3 pt-2 border-t border-slate-100 dark:border-slate-800">
              <img
                src={output.previewUrl}
                alt="Cropped output"
                className="w-full max-h-52 object-contain rounded-xl bg-slate-100 dark:bg-navy-900"
              />
              <button
                type="button"
                onClick={() => {
                  const name = `cropped-${cropW}x${cropH}.png`;
                  downloadBlob(output.blob, name);
                  recordDownload('Image Cropper', name, output.blob.size, 'IMAGE');
                }}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-emerald-500"
              >
                <Download className="h-4 w-4" /> Download Cropped ({formatBytes(output.blob.size)})
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
