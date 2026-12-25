import React, { useEffect, useRef, useState } from 'react';
import { Download, Music, Scissors } from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader';
import { FileDropzone } from '../../components/common/FileDropzone';
import { FormField, inputClassName } from '../../components/common/FormField';
import { downloadBlob, formatBytes } from '../../utils/format';
import { useAppData } from '../../contexts/AppDataContext';
import { useToast } from '../../contexts/ToastContext';

function encodeWavFromAudioBuffer(buffer: AudioBuffer, startSec: number, endSec: number): Blob {
  const sampleRate = buffer.sampleRate;
  const startSample = Math.max(0, Math.floor(startSec * sampleRate));
  const endSample = Math.min(buffer.length, Math.floor(endSec * sampleRate));
  const frameCount = Math.max(1, endSample - startSample);
  const numChannels = buffer.numberOfChannels;
  const dataLength = frameCount * numChannels * 2;
  const wavBuffer = new ArrayBuffer(44 + dataLength);
  const view = new DataView(wavBuffer);

  const writeStr = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i));
  };

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + dataLength, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * numChannels * 2, true);
  view.setUint16(32, numChannels * 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, dataLength, true);

  let offset = 44;
  for (let i = 0; i < frameCount; i++) {
    for (let ch = 0; ch < numChannels; ch++) {
      const sample = buffer.getChannelData(ch)[startSample + i] ?? 0;
      const clamped = Math.max(-1, Math.min(1, sample));
      view.setInt16(offset, clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff, true);
      offset += 2;
    }
  }

  return new Blob([wavBuffer], { type: 'audio/wav' });
}

export const AudioToolsPage: React.FC = () => {
  const [files, setFiles] = useState<File[]>([]);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [decoded, setDecoded] = useState<AudioBuffer | null>(null);
  const [startSec, setStartSec] = useState('0');
  const [endSec, setEndSec] = useState('10');
  const [error, setError] = useState('');
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const { recordDownload, recordToolVisit } = useAppData();
  const { showToast } = useToast();

  useEffect(() => {
    if (files.length === 0) {
      setAudioUrl(null);
      setDecoded(null);
      return;
    }
    const file = files[0];
    const url = URL.createObjectURL(file);
    setAudioUrl(url);
    setError('');

    const ctx = new AudioContext();
    file
      .arrayBuffer()
      .then((buf) => ctx.decodeAudioData(buf))
      .then((audioBuffer) => {
        setDecoded(audioBuffer);
        setStartSec('0');
        setEndSec(audioBuffer.duration.toFixed(2));
      })
      .catch(() => {
        setError('Could not decode audio waveform in this browser.');
      })
      .finally(() => {
        ctx.close().catch(() => undefined);
      });

    return () => URL.revokeObjectURL(url);
  }, [files]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !decoded) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = canvas.width;
    const height = canvas.height;
    ctx.clearRect(0, 0, width, height);

    const data = decoded.getChannelData(0);
    const step = Math.max(1, Math.floor(data.length / width));
    const mid = height / 2;

    const grad = ctx.createLinearGradient(0, 0, width, 0);
    grad.addColorStop(0, '#7C3AED');
    grad.addColorStop(1, '#3B82F6');
    ctx.fillStyle = grad;

    for (let x = 0; x < width; x++) {
      let min = 1;
      let max = -1;
      const base = x * step;
      for (let j = 0; j < step && base + j < data.length; j++) {
        const val = data[base + j];
        if (val < min) min = val;
        if (val > max) max = val;
      }
      const barH = Math.max(2, (max - min) * mid);
      ctx.fillRect(x, mid - barH / 2, 1, barH);
    }
  }, [decoded]);

  const handleTrimExport = () => {
    if (!decoded || !files[0]) return;
    const start = parseFloat(startSec);
    const end = parseFloat(endSec);
    if (!Number.isFinite(start) || !Number.isFinite(end) || start < 0 || end <= start || end > decoded.duration + 0.05) {
      setError(`Enter a valid clip range between 0 and ${decoded.duration.toFixed(2)} seconds.`);
      return;
    }
    setError('');
    const wavBlob = encodeWavFromAudioBuffer(decoded, start, Math.min(end, decoded.duration));
    const baseName = files[0].name.replace(/\.[^.]+$/, '');
    const outName = `${baseName}-clip.wav`;
    downloadBlob(wavBlob, outName);
    recordToolVisit('audio-studio', `Exported ${start}s–${end}s clip`);
    recordDownload('Audio Waveform & Clipper', outName, wavBlob.size, 'WAV');
    showToast('Trimmed WAV clip downloaded', 'success');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Audio Waveform & Clipper"
        subtitle="Visualize audio waveforms, inspect sample rate & channels, and export trimmed WAV clips."
        backTo="/"
        backLabel="Back to Dashboard"
        badge="Audio Tools"
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-navy-850 p-5 space-y-4">
          <FileDropzone
            accept="audio/*"
            files={files}
            onFilesChange={setFiles}
            title="Drop an audio track (MP3, WAV, OGG, M4A)"
          />

          {decoded && files[0] && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-2">
              <div className="rounded-xl bg-slate-50 dark:bg-navy-900 p-3 border border-slate-100 dark:border-slate-800">
                <span className="text-[11px] text-slate-400 block">Duration</span>
                <span className="text-sm font-bold text-slate-900 dark:text-white">
                  {decoded.duration.toFixed(2)}s
                </span>
              </div>
              <div className="rounded-xl bg-slate-50 dark:bg-navy-900 p-3 border border-slate-100 dark:border-slate-800">
                <span className="text-[11px] text-slate-400 block">Sample Rate</span>
                <span className="text-sm font-bold text-slate-900 dark:text-white">
                  {decoded.sampleRate} Hz
                </span>
              </div>
              <div className="rounded-xl bg-slate-50 dark:bg-navy-900 p-3 border border-slate-100 dark:border-slate-800">
                <span className="text-[11px] text-slate-400 block">Channels</span>
                <span className="text-sm font-bold text-slate-900 dark:text-white">
                  {decoded.numberOfChannels}
                </span>
              </div>
              <div className="rounded-xl bg-slate-50 dark:bg-navy-900 p-3 border border-slate-100 dark:border-slate-800">
                <span className="text-[11px] text-slate-400 block">Source Size</span>
                <span className="text-sm font-bold text-slate-900 dark:text-white">
                  {formatBytes(files[0].size)}
                </span>
              </div>
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-navy-850 p-5 space-y-4">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Music className="h-4 w-4 text-brand-purple" />
            Waveform & Clip Trimmer
          </h2>

          {error && (
            <div className="rounded-xl bg-rose-500/10 border border-rose-500/30 px-3.5 py-2.5 text-xs font-medium text-rose-500">
              {error}
            </div>
          )}

          {!audioUrl ? (
            <div className="h-52 rounded-xl border border-dashed border-slate-200 dark:border-slate-800 flex items-center justify-center text-xs text-slate-400">
              Upload an audio file to inspect waveform and trim clips
            </div>
          ) : (
            <div className="space-y-4">
              <canvas
                ref={canvasRef}
                width={600}
                height={120}
                className="w-full h-28 rounded-xl bg-slate-100 dark:bg-navy-900 border border-slate-200 dark:border-slate-800"
              />
              <audio src={audioUrl} controls className="w-full" />

              {decoded && (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    <FormField label="Start Time (sec)" htmlFor="audio-start">
                      <input
                        id="audio-start"
                        type="number"
                        step="0.1"
                        min="0"
                        max={decoded.duration}
                        value={startSec}
                        onChange={(e) => setStartSec(e.target.value)}
                        className={inputClassName}
                      />
                    </FormField>
                    <FormField label="End Time (sec)" htmlFor="audio-end">
                      <input
                        id="audio-end"
                        type="number"
                        step="0.1"
                        min="0.1"
                        max={decoded.duration}
                        value={endSec}
                        onChange={(e) => setEndSec(e.target.value)}
                        className={inputClassName}
                      />
                    </FormField>
                  </div>

                  <button
                    type="button"
                    onClick={handleTrimExport}
                    className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-brand-purple to-brand-blue px-4 py-2.5 text-sm font-semibold text-white hover:opacity-95"
                  >
                    <Scissors className="h-4 w-4" />
                    <Download className="h-4 w-4" />
                    Export Trimmed WAV Clip
                  </button>
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
