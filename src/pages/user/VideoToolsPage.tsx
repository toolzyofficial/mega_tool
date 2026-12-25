import React, { useEffect, useRef, useState } from 'react';
import { Camera, Download, Film } from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader';
import { FileDropzone } from '../../components/common/FileDropzone';
import { downloadBlob, formatBytes } from '../../utils/format';
import { useAppData } from '../../contexts/AppDataContext';
import { useToast } from '../../contexts/ToastContext';

export const VideoToolsPage: React.FC = () => {
  const [files, setFiles] = useState<File[]>([]);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [meta, setMeta] = useState<{
    width: number;
    height: number;
    duration: number;
  } | null>(null);
  const [capturedUrl, setCapturedUrl] = useState<string | null>(null);
  const [capturedBlob, setCapturedBlob] = useState<Blob | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const { recordDownload, recordToolVisit } = useAppData();
  const { showToast } = useToast();

  useEffect(() => {
    if (files.length === 0) {
      setVideoUrl(null);
      setMeta(null);
      return;
    }
    const url = URL.createObjectURL(files[0]);
    setVideoUrl(url);
    setCapturedUrl(null);
    setCapturedBlob(null);
    return () => URL.revokeObjectURL(url);
  }, [files]);

  const handleCaptureFrame = () => {
    const video = videoRef.current;
    if (!video || !meta) return;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    canvas.toBlob((blob) => {
      if (!blob) return;
      if (capturedUrl) URL.revokeObjectURL(capturedUrl);
      const url = URL.createObjectURL(blob);
      setCapturedUrl(url);
      setCapturedBlob(blob);
      recordToolVisit('video-inspector', 'Captured video frame');
      showToast('Frame captured successfully', 'success');
    }, 'image/png');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Video Frame & Info Studio"
        subtitle="Inspect video resolution, duration, and extract crisp PNG thumbnails directly in your browser."
        backTo="/"
        backLabel="Back to Dashboard"
        badge="Video Tools"
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-navy-850 p-5 space-y-4">
          <FileDropzone
            accept="video/*"
            files={files}
            onFilesChange={setFiles}
            title="Drop a video file (MP4, WebM, MOV)"
          />

          {files[0] && meta && (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-2">
              <div className="rounded-xl bg-slate-50 dark:bg-navy-900 p-3 border border-slate-100 dark:border-slate-800">
                <span className="text-[11px] text-slate-400 block">Resolution</span>
                <span className="text-sm font-bold text-slate-900 dark:text-white">
                  {meta.width} × {meta.height}
                </span>
              </div>
              <div className="rounded-xl bg-slate-50 dark:bg-navy-900 p-3 border border-slate-100 dark:border-slate-800">
                <span className="text-[11px] text-slate-400 block">Duration</span>
                <span className="text-sm font-bold text-slate-900 dark:text-white">
                  {meta.duration.toFixed(2)}s
                </span>
              </div>
              <div className="rounded-xl bg-slate-50 dark:bg-navy-900 p-3 border border-slate-100 dark:border-slate-800">
                <span className="text-[11px] text-slate-400 block">File Size</span>
                <span className="text-sm font-bold text-slate-900 dark:text-white">
                  {formatBytes(files[0].size)}
                </span>
              </div>
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-navy-850 p-5 space-y-4">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Film className="h-4 w-4 text-brand-blue" />
            Player & Frame Extractor
          </h2>

          {!videoUrl ? (
            <div className="h-56 rounded-xl border border-dashed border-slate-200 dark:border-slate-800 flex items-center justify-center text-xs text-slate-400">
              Select a video file to preview and extract frames
            </div>
          ) : (
            <div className="space-y-4">
              <video
                ref={videoRef}
                src={videoUrl}
                controls
                onLoadedMetadata={(e) => {
                  const v = e.currentTarget;
                  setMeta({
                    width: v.videoWidth,
                    height: v.videoHeight,
                    duration: v.duration,
                  });
                }}
                className="w-full max-h-72 rounded-xl bg-black"
              />

              <button
                type="button"
                onClick={handleCaptureFrame}
                disabled={!meta}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-brand-purple to-brand-blue px-4 py-2.5 text-sm font-semibold text-white hover:opacity-95 disabled:opacity-50"
              >
                <Camera className="h-4 w-4" />
                Capture Current Frame as PNG
              </button>

              {capturedUrl && capturedBlob && (
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-3 space-y-3">
                  <img
                    src={capturedUrl}
                    alt="Captured frame"
                    className="w-full max-h-48 object-contain rounded-lg bg-slate-100 dark:bg-navy-900"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const outName = `frame-${Date.now()}.png`;
                      downloadBlob(capturedBlob, outName);
                      recordDownload('Video Frame Studio', outName, capturedBlob.size, 'PNG');
                      showToast('Thumbnail downloaded', 'success');
                    }}
                    className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-500"
                  >
                    <Download className="h-4 w-4" />
                    Download Frame ({formatBytes(capturedBlob.size)})
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
