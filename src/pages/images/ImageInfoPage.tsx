import React, { useEffect, useState } from 'react';
import { Info } from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader';
import { FileDropzone } from '../../components/common/FileDropzone';
import { ImageDimensions, inspectImageFile } from '../../services/imageService';
import { formatBytes } from '../../utils/format';

export const ImageInfoPage: React.FC = () => {
  const [files, setFiles] = useState<File[]>([]);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [info, setInfo] = useState<ImageDimensions | null>(null);

  useEffect(() => {
    if (!files[0]) {
      setPreviewUrl(null);
      setInfo(null);
      return;
    }
    const url = URL.createObjectURL(files[0]);
    setPreviewUrl(url);
    inspectImageFile(files[0]).then(setInfo).catch(() => setInfo(null));
    return () => URL.revokeObjectURL(url);
  }, [files]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Image Information"
        subtitle="Inspect pixel dimensions, aspect ratio, megapixels, MIME type, and file size."
        backTo="/images"
        backLabel="All Image Tools"
        badge="Inspector"
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-navy-850 p-5 space-y-4">
          <FileDropzone
            accept="image/*"
            files={files}
            onFilesChange={setFiles}
            title="Drop any image to inspect"
          />
          {previewUrl && (
            <img
              src={previewUrl}
              alt="Image preview"
              className="w-full max-h-72 object-contain rounded-xl bg-slate-100 dark:bg-navy-900"
            />
          )}
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-navy-850 p-5 space-y-4">
          <h2 className="text-sm font-bold flex items-center gap-2">
            <Info className="h-4 w-4 text-brand-blue" /> File Telemetry
          </h2>
          {!info ? (
            <p className="text-xs text-slate-400 py-10 text-center">
              Upload an image to view detailed file properties.
            </p>
          ) : (
            <dl className="grid grid-cols-2 gap-3 text-xs">
              {[
                { label: 'File Name', val: info.fileName },
                { label: 'MIME Type', val: info.mimeType },
                { label: 'Dimensions', val: `${info.width} × ${info.height} px` },
                { label: 'Aspect Ratio', val: info.aspectRatio },
                { label: 'Megapixels', val: `${info.megapixels} MP` },
                { label: 'File Size', val: formatBytes(info.fileSizeBytes) },
              ].map((row) => (
                <div
                  key={row.label}
                  className="rounded-xl bg-slate-50 dark:bg-navy-900 p-3 border border-slate-100 dark:border-slate-800"
                >
                  <dt className="text-slate-400">{row.label}</dt>
                  <dd className="mt-1 font-bold text-slate-900 dark:text-white break-all">{row.val}</dd>
                </div>
              ))}
            </dl>
          )}
        </div>
      </div>
    </div>
  );
};
