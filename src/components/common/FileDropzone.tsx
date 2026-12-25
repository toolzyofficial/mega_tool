import React, { useRef, useState } from 'react';
import { FileCheck2, Trash2, UploadCloud } from 'lucide-react';
import { formatBytes } from '../../utils/format';
import { useAppData } from '../../contexts/AppDataContext';
import { useToast } from '../../contexts/ToastContext';

interface FileDropzoneProps {
  accept: string;
  multiple?: boolean;
  files: File[];
  onFilesChange: (files: File[]) => void;
  title?: string;
  subtitle?: string;
}

export const FileDropzone: React.FC<FileDropzoneProps> = ({
  accept,
  multiple = false,
  files,
  onFilesChange,
  title = 'Drop files here or click to browse',
  subtitle,
}) => {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [dragging, setDragging] = useState(false);
  const { settings } = useAppData();
  const { showToast } = useToast();

  const verifyMagicBytes = async (file: File): Promise<boolean> => {
    const acceptLower = accept.toLowerCase();
    const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
    const blockedExts = ['exe', 'bat', 'cmd', 'sh', 'msi', 'dll', 'ps1', 'vbs', 'js', 'com'];
    if (blockedExts.includes(ext)) return false;

    const header = new Uint8Array(await file.slice(0, 16).arrayBuffer());
    // Reject PE/ELF executables regardless of filename
    if (header.length >= 2 && header[0] === 0x4d && header[1] === 0x5a) return false; // MZ
    if (header.length >= 4 && header[0] === 0x7f && header[1] === 0x45 && header[2] === 0x4c && header[3] === 0x46) return false; // ELF

    if (acceptLower.includes('pdf')) {
      const sig = String.fromCharCode(...header.slice(0, 5));
      return ext === 'pdf' && sig === '%PDF-';
    }

    if (acceptLower.includes('image/')) {
      const isPng = header[0] === 0x89 && header[1] === 0x50 && header[2] === 0x4e && header[3] === 0x47;
      const isJpg = header[0] === 0xff && header[1] === 0xd8 && header[2] === 0xff;
      const isGif = String.fromCharCode(...header.slice(0, 3)) === 'GIF';
      const isWebp =
        String.fromCharCode(...header.slice(0, 4)) === 'RIFF' &&
        String.fromCharCode(...header.slice(8, 12)) === 'WEBP';
      const isBmp = header[0] === 0x42 && header[1] === 0x4d;
      const isSvg = ext === 'svg' || file.type === 'image/svg+xml';
      return isPng || isJpg || isGif || isWebp || isBmp || isSvg;
    }

    return true;
  };

  const validateAndSet = async (incoming: FileList | null) => {
    if (!incoming || incoming.length === 0) return;
    const maxBytes = settings.maxUploadSizeMb * 1024 * 1024;
    const valid: File[] = [];

    for (const file of Array.from(incoming)) {
      if (file.size === 0) {
        showToast(`${file.name} is empty (0 bytes)`, 'error');
        continue;
      }
      if (file.size > maxBytes) {
        showToast(
          `${file.name} exceeds ${settings.maxUploadSizeMb} MB limit`,
          'error',
          'Adjust upload limit in Admin Settings if needed.'
        );
        continue;
      }
      const ok = await verifyMagicBytes(file);
      if (!ok) {
        showToast(`Unsupported or invalid file format: ${file.name}`, 'error');
        continue;
      }
      valid.push(file);
    }

    if (valid.length === 0) return;
    if (multiple) {
      onFilesChange([...files, ...valid]);
    } else {
      onFilesChange([valid[0]]);
    }
  };

  return (
    <div className="space-y-3">
      <div
        role="button"
        tabIndex={0}
        onClick={() => inputRef.current?.click()}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            inputRef.current?.click();
          }
        }}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          validateAndSet(e.dataTransfer.files);
        }}
        className={`flex flex-col items-center justify-center rounded-2xl border-2 border-dashed px-4 py-8 text-center cursor-pointer transition-all ${
          dragging
            ? 'border-brand-purple bg-brand-purple/5 dark:bg-brand-purple/15 scale-[0.995]'
            : 'border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-navy-900/50 hover:border-brand-purple/60 dark:hover:border-violet-500/60'
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          accept={accept}
          multiple={multiple}
          className="hidden"
          onChange={(e) => {
            validateAndSet(e.target.files);
            e.target.value = '';
          }}
        />
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-purple/15 to-brand-blue/15 text-brand-purple dark:text-violet-300 mb-3">
          <UploadCloud className="h-6 w-6" />
        </div>
        <p className="text-sm font-semibold text-slate-900 dark:text-white">{title}</p>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          {subtitle ?? `Max ${settings.maxUploadSizeMb} MB per file • Processed locally in your browser`}
        </p>
      </div>

      {files.length > 0 && (
        <ul className="space-y-2">
          {files.map((file, idx) => (
            <li
              key={`${file.name}-${idx}`}
              className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-navy-850 px-3.5 py-2.5"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <FileCheck2 className="h-4 w-4 text-emerald-500 shrink-0" />
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-slate-800 dark:text-slate-100 truncate">
                    {file.name}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    {formatBytes(file.size)}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onFilesChange(files.filter((_, i) => i !== idx))}
                aria-label={`Remove ${file.name}`}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-500/10 hover:text-rose-500 transition-colors"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};
