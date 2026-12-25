import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  CheckSquare,
  ChevronDown,
  ClipboardPaste,
  Download,
  ExternalLink,
  Film,
  HardDriveDownload,
  HelpCircle,
  Image as ImageIcon,
  Info,
  Link2,
  Loader2,
  Music,
  ShieldAlert,
  Sparkles,
  Square,
  Video,
  Volume2,
  Wifi,
  X,
} from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader';
import { usePageSeo } from '../../hooks/usePageSeo';
import { useAppData } from '../../contexts/AppDataContext';
import { useToast } from '../../contexts/ToastContext';
import { downloadBlob, formatBytes } from '../../utils/format';

type PlatformId = 'all' | 'instagram' | 'youtube' | 'facebook' | 'tiktok' | 'pinterest' | 'soundcloud';

type DownloaderStatus =
  | 'enter_url'
  | 'validating_url'
  | 'fetching_info'
  | 'info_available'
  | 'formats_available'
  | 'downloading'
  | 'completed'
  | 'unavailable'
  | 'unsupported_platform'
  | 'restricted'
  | 'size_limit_exceeded'
  | 'network_error';

interface PlatformConfig {
  id: Exclude<PlatformId, 'all'>;
  label: string;
  placeholder: string;
  exampleLabel: string;
  accent: string;
  supportSummary: string;
  supportBadge: string;
}

interface DownloadOption {
  id: string;
  kind: 'video' | 'audio' | 'image';
  label: string;
  format: string;
  ext?: string;
  quality: string;
  resolution?: string;
  dimensions?: string;
  width?: number | null;
  height?: number | null;
  vcodec?: string | null;
  acodec?: string | null;
  hasAudio?: boolean;
  requiresMerge?: boolean;
  bitrateKbps?: number | null;
  durationSec?: number | null;
  sizeBytes: number | null;
  sizeAccuracy?: 'exact' | 'estimated' | 'unknown';
  downloadPath: string;
}

interface InspectResponse {
  ok: boolean;
  code?: string;
  statusCode?: string;
  downloadAvailable?: boolean;
  unavailableReason?: string | null;
  limitations?: string[];
  message?: string;
  platform?: string;
  officialUrl?: string;
  ytdlpAvailable?: boolean;
  ffmpegAvailable?: boolean;
  maxDownloadMb?: number;
  title?: string;
  thumbnail?: string | null;
  thumbnailProxy?: string | null;
  duration?: number | null;
  author?: string;
  options?: DownloadOption[];
}

const PLATFORMS: PlatformConfig[] = [
  {
    id: 'instagram',
    label: 'Instagram',
    placeholder: 'Paste public Instagram Reel or Post link...',
    exampleLabel: 'Instagram Reels',
    accent: 'from-pink-500 to-purple-600',
    supportBadge: 'Public Reels & Posts',
    supportSummary:
      'Works on public Reels/posts when Instagram allows unauthenticated server access; private or login-gated links are blocked.',
  },
  {
    id: 'youtube',
    label: 'YouTube',
    placeholder: 'Paste public YouTube Video or Shorts link...',
    exampleLabel: 'YouTube Videos',
    accent: 'from-rose-500 to-red-600',
    supportBadge: 'Video, Audio & Cover',
    supportSummary:
      'Supports public videos & Shorts. Muxed 360p MP4 and M4A/WebM audio stream directly; 480p/720p/1080p MP4 and MP3 conversion require FFmpeg on the backend.',
  },
  {
    id: 'facebook',
    label: 'Facebook',
    placeholder: 'Paste public Facebook Video or Reel link...',
    exampleLabel: 'Facebook Videos',
    accent: 'from-blue-600 to-indigo-600',
    supportBadge: 'Public Only (Strict)',
    supportSummary:
      'Only public, unauthenticated videos can be inspected. Private, group, or login-walled Facebook links report Restricted Content.',
  },
  {
    id: 'tiktok',
    label: 'TikTok',
    placeholder: 'Paste public TikTok Video link...',
    exampleLabel: 'TikTok Videos',
    accent: 'from-slate-800 to-cyan-600',
    supportBadge: 'Public Videos',
    supportSummary:
      'Supports public TikTok videos when not blocked by anti-bot verification or region restrictions.',
  },
  {
    id: 'pinterest',
    label: 'Pinterest',
    placeholder: 'Paste public Pinterest Image or Video Pin link...',
    exampleLabel: 'Pinterest Images',
    accent: 'from-red-500 to-rose-600',
    supportBadge: 'Images & Video Pins',
    supportSummary:
      'Supports public image pins (original OpenGraph image) and public video pins.',
  },
  {
    id: 'soundcloud',
    label: 'SoundCloud / Audio',
    placeholder: 'Paste public SoundCloud Track or direct audio link...',
    exampleLabel: 'SoundCloud Audio',
    accent: 'from-orange-500 to-amber-600',
    supportBadge: 'Public Audio Tracks',
    supportSummary:
      'Supports public SoundCloud tracks and direct MP3/M4A/WAV/OGG audio URLs within the server size cap.',
  },
];

const DEFAULT_PLACEHOLDER = 'Paste public Video, Image, or Audio URL (https://...)';

const STATUS_META: Record<
  DownloaderStatus,
  { label: string; tone: 'neutral' | 'info' | 'success' | 'warning' | 'error' }
> = {
  enter_url: { label: 'Enter URL', tone: 'neutral' },
  validating_url: { label: 'Validating URL', tone: 'info' },
  fetching_info: { label: 'Fetching media information', tone: 'info' },
  info_available: { label: 'Media information available', tone: 'info' },
  formats_available: { label: 'Download formats available', tone: 'success' },
  downloading: { label: 'Download in progress', tone: 'info' },
  completed: { label: 'Download completed', tone: 'success' },
  unavailable: { label: 'Download unavailable', tone: 'error' },
  unsupported_platform: { label: 'Unsupported platform', tone: 'error' },
  restricted: { label: 'Restricted or private content', tone: 'warning' },
  size_limit_exceeded: { label: 'File size limit exceeded', tone: 'warning' },
  network_error: { label: 'Network or server error', tone: 'error' },
};

const FAQ_ITEMS = [
  {
    q: 'Is it free?',
    a: 'Yes. The Toolzy Video, Image & Audio Downloader is free to use with no hidden subscriptions or registration barriers.',
  },
  {
    q: 'Why are some qualities like 480p or 720p unavailable on certain videos?',
    a: 'Many platforms serve 480p, 720p, and 1080p as separate video-only and audio-only streams. Merging them into a single MP4 with audio requires FFmpeg on the backend server. When FFmpeg is not installed, Toolzy only offers complete muxed streams (such as 360p MP4) so you never receive a silent video.',
  },
  {
    q: 'Why is there a file size limit (1000 MB)?',
    a: 'To protect server memory, bandwidth, and stability, the backend enforces a configurable maximum download cap (1000 MB by default). Streams known to exceed this limit are excluded before downloading starts.',
  },
  {
    q: 'How accurate is the data usage estimate?',
    a: 'When the media host reports an exact Content-Length or exact filesize, Toolzy shows the exact size. When only a bitrate estimate is exposed, it is labeled Estimated. Actual internet data used can be slightly higher due to HTTP/TLS headers and network retries.',
  },
  {
    q: 'Why do Facebook or Instagram links sometimes fail?',
    a: 'Platforms frequently require login cookies or block automated requests for private, group, or age-restricted posts. Toolzy never bypasses authentication, privacy controls, paywalls, or DRM, and provides the official viewing link instead.',
  },
];

const API_BASE = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/$/, '') || '';
const SESSION_KEY = 'toolzy_downloader_last_v3';

interface SavedDownloaderState {
  selectedPlatform: PlatformId;
  urlInput: string;
  result: InspectResponse | null;
}

function loadSavedDownloaderState(): SavedDownloaderState {
  try {
    const raw = window.sessionStorage.getItem(SESSION_KEY);
    if (!raw) return { selectedPlatform: 'all', urlInput: '', result: null };
    const parsed = JSON.parse(raw) as Partial<SavedDownloaderState>;
    return {
      selectedPlatform: parsed.selectedPlatform || 'all',
      urlInput: typeof parsed.urlInput === 'string' ? parsed.urlInput : '',
      result: parsed.result && typeof parsed.result === 'object' ? parsed.result : null,
    };
  } catch {
    return { selectedPlatform: 'all', urlInput: '', result: null };
  }
}

function formatDuration(sec: number | null | undefined): string {
  if (!sec || !Number.isFinite(sec) || sec <= 0) return '';
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = Math.floor(sec % 60);
  if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  return `${m}:${String(s).padStart(2, '0')}`;
}

function isValidHttpUrl(value: string): boolean {
  try {
    const parsed = new URL(value.trim());
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function mapCodeToStatus(code?: string): DownloaderStatus {
  switch (code) {
    case 'UNSUPPORTED_PLATFORM':
      return 'unsupported_platform';
    case 'RESTRICTED_OR_PRIVATE':
    case 'AUTH_OR_DRM':
      return 'restricted';
    case 'SIZE_LIMIT_EXCEEDED':
      return 'size_limit_exceeded';
    case 'NETWORK_ERROR':
    case 'TIMEOUT':
    case 'RATE_LIMITED':
    case 'SERVER_BUSY':
    case 'SERVER_ERROR':
    case 'YTDLP_MISSING':
      return 'network_error';
    default:
      return 'unavailable';
  }
}

function formatSizeLabel(opt: DownloadOption): { text: string; badge: string } {
  if (!opt.sizeBytes || opt.sizeBytes <= 0) {
    return { text: 'Size unknown', badge: 'Unknown' };
  }
  const formatted = formatBytes(opt.sizeBytes);
  if (opt.sizeAccuracy === 'exact') {
    return { text: formatted, badge: 'Exact' };
  }
  return { text: `~${formatted}`, badge: 'Estimated' };
}

export const DownloaderPage: React.FC = () => {
  usePageSeo(
    'Video, Image & Audio Downloader - Toolzy | Free Video Downloader',
    'Download public Video (360p, 480p, 720p), Image and Audio with Toolzy. Inspect file sizes, data usage, and supported platforms safely.'
  );

  const { recordToolVisit, recordDownload } = useAppData();
  const { showToast } = useToast();

  const [initialSaved] = useState(loadSavedDownloaderState);
  const [selectedPlatform, setSelectedPlatform] = useState<PlatformId>(initialSaved.selectedPlatform);
  const [urlInput, setUrlInput] = useState(initialSaved.urlInput);
  const [result, setResult] = useState<InspectResponse | null>(initialSaved.result);
  const [status, setStatus] = useState<DownloaderStatus>(() => {
    if (!initialSaved.result) return 'enter_url';
    if (initialSaved.result.downloadAvailable && (initialSaved.result.options?.length ?? 0) > 0) {
      return 'formats_available';
    }
    if (initialSaved.result.statusCode === 'SIZE_LIMIT_EXCEEDED') return 'size_limit_exceeded';
    return 'unavailable';
  });
  const [errorState, setErrorState] = useState<{
    title: string;
    message: string;
    officialUrl?: string;
  } | null>(null);
  const [selectedOptionIds, setSelectedOptionIds] = useState<string[]>(() =>
    initialSaved.result?.options?.[0] ? [initialSaved.result.options[0].id] : []
  );
  const [completedInfo, setCompletedInfo] = useState<{
    fileName: string;
    bytes: number;
    format: string;
  } | null>(null);

  const [thumbStage, setThumbStage] = useState<'proxy' | 'direct' | 'none'>('proxy');
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [downloadProgress, setDownloadProgress] = useState<{
    active: boolean;
    optionId: string;
    label: string;
    loadedBytes: number;
    totalBytes: number;
    batchIndex?: number;
    batchTotal?: number;
  } | null>(null);

  const [backendStatus, setBackendStatus] = useState<{
    checked: boolean;
    online: boolean;
    ytdlpAvailable: boolean;
    ytdlpVersion?: string | null;
    ffmpegAvailable: boolean;
    maxDownloadMb: number;
  }>({
    checked: false,
    online: false,
    ytdlpAvailable: false,
    ytdlpVersion: null,
    ffmpegAvailable: false,
    maxDownloadMb: 1000,
  });

  useEffect(() => {
    try {
      const payload: SavedDownloaderState = { selectedPlatform, urlInput, result };
      window.sessionStorage.setItem(SESSION_KEY, JSON.stringify(payload));
    } catch {
      // Ignore sessionStorage errors
    }
  }, [selectedPlatform, urlInput, result]);

  useEffect(() => {
    recordToolVisit('media-downloader', 'Opened Media Downloader');
    fetch(`${API_BASE}/api/media/health`)
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error('offline'))))
      .then((data) => {
        setBackendStatus({
          checked: true,
          online: Boolean(data.ok),
          ytdlpAvailable: Boolean(data.ytdlpAvailable),
          ytdlpVersion: data.ytdlpVersion || null,
          ffmpegAvailable: Boolean(data.ffmpegAvailable),
          maxDownloadMb: Number(data.maxDownloadMb) || 1000,
        });
      })
      .catch(() => {
        setBackendStatus({
          checked: true,
          online: false,
          ytdlpAvailable: false,
          ytdlpVersion: null,
          ffmpegAvailable: false,
          maxDownloadMb: 1000,
        });
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const activeMaxMb = result?.maxDownloadMb || backendStatus.maxDownloadMb || 1000;
  const activeMaxBytes = activeMaxMb * 1024 * 1024;
  const isBusy = status === 'validating_url' || status === 'fetching_info' || Boolean(downloadProgress?.active);

  const activePlaceholder = useMemo(() => {
    if (selectedPlatform === 'all') return DEFAULT_PLACEHOLDER;
    return PLATFORMS.find((p) => p.id === selectedPlatform)?.placeholder ?? DEFAULT_PLACEHOLDER;
  }, [selectedPlatform]);

  const activePlatformInfo = useMemo(() => {
    if (selectedPlatform === 'all') return null;
    return PLATFORMS.find((p) => p.id === selectedPlatform) ?? null;
  }, [selectedPlatform]);

  const availableOptions = useMemo(() => result?.options ?? [], [result]);

  const selectedOptions = useMemo(() => {
    const idSet = new Set(selectedOptionIds);
    return availableOptions.filter((o) => idSet.has(o.id));
  }, [availableOptions, selectedOptionIds]);

  const dataUsageSummary = useMemo(() => {
    let knownBytes = 0;
    let exactCount = 0;
    let estimatedCount = 0;
    let unknownCount = 0;

    for (const opt of selectedOptions) {
      if (opt.sizeBytes && opt.sizeBytes > 0) {
        knownBytes += opt.sizeBytes;
        if (opt.sizeAccuracy === 'exact') exactCount += 1;
        else estimatedCount += 1;
      } else {
        unknownCount += 1;
      }
    }

    return {
      count: selectedOptions.length,
      knownBytes,
      exactCount,
      estimatedCount,
      unknownCount,
      allExact: selectedOptions.length > 0 && exactCount === selectedOptions.length,
    };
  }, [selectedOptions]);

  const toggleSelectOption = (optionId: string) => {
    setSelectedOptionIds((prev) =>
      prev.includes(optionId) ? prev.filter((id) => id !== optionId) : [...prev, optionId]
    );
  };

  const handlePasteClipboard = async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (text) {
        setUrlInput(text.trim());
        setCompletedInfo(null);
        showToast('Link pasted from clipboard', 'info');
      }
    } catch {
      showToast('Clipboard access unavailable — please paste manually', 'error');
    }
  };

  const handleInspect = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (isBusy) return;

    const trimmed = urlInput.trim();
    setErrorState(null);
    setResult(null);
    setCompletedInfo(null);
    setSelectedOptionIds([]);
    setThumbStage('proxy');
    setStatus('validating_url');

    if (!trimmed) {
      setStatus('enter_url');
      setErrorState({
        title: 'URL Required',
        message: 'Please paste a public video, image, or audio URL first.',
      });
      return;
    }

    if (!isValidHttpUrl(trimmed)) {
      setStatus('unsupported_platform');
      setErrorState({
        title: 'Invalid URL',
        message: 'Please enter a valid public URL starting with https:// or http://.',
      });
      return;
    }

    setStatus('fetching_info');
    try {
      const res = await fetch(`${API_BASE}/api/media/inspect`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: trimmed, platform: selectedPlatform }),
      });

      const contentType = res.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) {
        throw new Error('BACKEND_UNAVAILABLE');
      }

      const data: InspectResponse = await res.json();
      if (!res.ok || !data.ok) {
        const mappedStatus = mapCodeToStatus(data.code);
        setStatus(mappedStatus);
        setErrorState({
          title: STATUS_META[mappedStatus].label,
          message:
            data.message ||
            'Download options are unavailable for this URL. Try opening the official page directly.',
          officialUrl: data.officialUrl || trimmed,
        });
        return;
      }

      setStatus('info_available');
      setResult(data);

      const opts = data.options ?? [];
      if (data.downloadAvailable && opts.length > 0) {
        setStatus('formats_available');
        setSelectedOptionIds([opts[0].id]);
        recordToolVisit('media-downloader', `Inspected ${data.platform || 'media'} link`);
        showToast('Download formats available', 'success');
      } else {
        const mappedStatus =
          data.statusCode === 'SIZE_LIMIT_EXCEEDED' ? 'size_limit_exceeded' : 'unavailable';
        setStatus(mappedStatus);
        setErrorState({
          title: STATUS_META[mappedStatus].label,
          message:
            data.unavailableReason ||
            'Media information was retrieved, but no downloadable formats are available within server rules.',
          officialUrl: data.officialUrl || trimmed,
        });
      }
    } catch (err) {
      const isOffline =
        err instanceof Error &&
        (err.message === 'BACKEND_UNAVAILABLE' || err.name === 'TypeError');
      setStatus('network_error');
      setErrorState({
        title: 'Network or Server Error',
        message: isOffline
          ? 'The Toolzy Media Backend is offline. Start it with "npm run server" alongside "npm run dev" to inspect and stream permitted public media links.'
          : 'Could not reach the server to inspect this URL. Please try again or open the official viewing link below.',
        officialUrl: trimmed,
      });
    }
  };

  const downloadSingleOption = async (
    opt: DownloadOption,
    batchMeta?: { index: number; total: number }
  ): Promise<boolean> => {
    if (opt.sizeBytes && opt.sizeBytes > activeMaxBytes) {
      setStatus('size_limit_exceeded');
      setErrorState({
        title: 'File Size Limit Exceeded',
        message: `${opt.label} (${formatBytes(opt.sizeBytes)}) exceeds the ${activeMaxMb} MB maximum file size limit.`,
        officialUrl: result?.officialUrl,
      });
      return false;
    }

    const fullUrl = `${API_BASE}${opt.downloadPath}`;
    const safeTitle =
      (result?.title || 'toolzy-media')
        .replace(/[<>:"/\\|?*\x00-\x1F]/g, '')
        .trim()
        .slice(0, 48) || 'toolzy-media';
    const ext = (opt.ext || opt.format || 'bin').toLowerCase();
    const outFileName = `${safeTitle}${opt.resolution ? `-${opt.resolution}` : ''}.${ext}`;

    setErrorState(null);
    setCompletedInfo(null);
    setStatus('downloading');
    setDownloadProgress({
      active: true,
      optionId: opt.id,
      label: opt.label,
      loadedBytes: 0,
      totalBytes: opt.sizeBytes || 0,
      batchIndex: batchMeta?.index,
      batchTotal: batchMeta?.total,
    });

    try {
      const response = await fetch(fullUrl);
      const ct = (response.headers.get('content-type') || '').toLowerCase();
      if (!response.ok || ct.includes('application/json')) {
        const rawErr = await response.text().catch(() => '');
        let errPayload: { code?: string; message?: string } = {};
        try {
          errPayload = rawErr ? JSON.parse(rawErr) : {};
        } catch {
          errPayload = {};
        }
        const mappedStatus = mapCodeToStatus(errPayload.code);
        setStatus(mappedStatus);
        setErrorState({
          title: STATUS_META[mappedStatus].label,
          message:
            errPayload.message ||
            (response.status >= 500
              ? `Server or proxy returned HTTP ${response.status}. Verify the backend server is running and retry.`
              : 'Download stream is unavailable for this format right now.'),
          officialUrl: result?.officialUrl,
        });
        return false;
      }

      const headerLen = Number(response.headers.get('content-length') || 0) || opt.sizeBytes || 0;
      const reader = response.body?.getReader();
      let blob: Blob;

      if (!reader) {
        blob = await response.blob();
      } else {
        const chunks: Uint8Array<ArrayBuffer>[] = [];
        let loaded = 0;
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          chunks.push(new Uint8Array(value));
          loaded += value.byteLength;
          setDownloadProgress({
            active: true,
            optionId: opt.id,
            label: opt.label,
            loadedBytes: loaded,
            totalBytes: headerLen,
            batchIndex: batchMeta?.index,
            batchTotal: batchMeta?.total,
          });
        }
        blob = new Blob(chunks, { type: ct || 'application/octet-stream' });
      }

      if (!blob || blob.size === 0) {
        setStatus('unavailable');
        setErrorState({
          title: 'Download Failed',
          message: 'Received an empty media stream from the server. Please try another format or open the official link.',
          officialUrl: result?.officialUrl,
        });
        return false;
      }

      if (blob.size > activeMaxBytes) {
        setStatus('size_limit_exceeded');
        setErrorState({
          title: 'File Size Limit Exceeded',
          message: `Downloaded stream (${formatBytes(blob.size)}) exceeded the ${activeMaxMb} MB safety limit.`,
          officialUrl: result?.officialUrl,
        });
        return false;
      }

      downloadBlob(blob, outFileName);
      recordDownload('Video, Image & Audio Downloader', outFileName, blob.size, opt.format);
      setCompletedInfo({ fileName: outFileName, bytes: blob.size, format: opt.format });
      setStatus('completed');
      showToast(`${opt.format} download completed (${formatBytes(blob.size)})`, 'success');
      return true;
    } catch (err) {
      setStatus('network_error');
      setErrorState({
        title: 'Network or Server Error',
        message:
          err instanceof Error
            ? err.message
            : 'Could not download this media stream. Try opening the official link.',
        officialUrl: result?.officialUrl,
      });
      return false;
    } finally {
      setDownloadProgress(null);
    }
  };

  const handleDownloadOption = async (opt: DownloadOption) => {
    if (downloadProgress?.active) return;
    setSelectedOptionIds((prev) => (prev.includes(opt.id) ? prev : [opt.id]));
    await downloadSingleOption(opt);
  };

  const handleDownloadSelectedBatch = async () => {
    if (downloadProgress?.active || selectedOptions.length === 0) return;
    for (let i = 0; i < selectedOptions.length; i += 1) {
      const ok = await downloadSingleOption(selectedOptions[i], {
        index: i + 1,
        total: selectedOptions.length,
      });
      if (!ok) break;
    }
  };

  const statusMeta = STATUS_META[status];
  const hasDownloadableFormats = Boolean(
    result && result.downloadAvailable && (result.options?.length ?? 0) > 0
  );
  const showResultPanel = Boolean(result);

  return (
    <div className="space-y-8 max-w-5xl mx-auto">
      <PageHeader
        title="Video, Image & Audio Downloader"
        subtitle="Free Video Downloader — inspect public Instagram Reels, YouTube, Facebook, TikTok, Pinterest & SoundCloud links safely."
        backTo="/"
        backLabel="Back to Dashboard"
        badge="Media Downloader"
        rightSlot={
          <div className="flex flex-wrap items-center gap-2">
            <Link
              to="/video"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-navy-850 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-brand-purple/40 transition-colors"
            >
              <Film className="h-3.5 w-3.5 text-brand-blue" />
              Local Video Studio
            </Link>
            <Link
              to="/audio"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-navy-850 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-brand-purple/40 transition-colors"
            >
              <Music className="h-3.5 w-3.5 text-brand-purple" />
              Local Audio Clipper
            </Link>
          </div>
        }
      />

      {/* Main Downloader Card */}
      <section className="relative overflow-hidden rounded-3xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-navy-850 p-5 sm:p-8 shadow-sm">
        <div className="absolute -top-24 -right-24 h-64 w-64 rounded-full bg-gradient-to-br from-brand-purple/15 to-brand-blue/15 blur-3xl pointer-events-none" />

        <div className="relative z-10 space-y-6">
          {/* Status & Capabilities Header */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-brand-purple/10 dark:bg-brand-purple/25 px-3 py-1 text-xs font-semibold text-brand-purple dark:text-violet-300 w-fit">
                <Sparkles className="h-3.5 w-3.5" />
                Free Video, Image & Audio Utility
              </div>

              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-bold ${
                  statusMeta.tone === 'success'
                    ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                    : statusMeta.tone === 'warning'
                    ? 'bg-amber-500/10 text-amber-700 dark:text-amber-300'
                    : statusMeta.tone === 'error'
                    ? 'bg-rose-500/10 text-rose-700 dark:text-rose-300'
                    : statusMeta.tone === 'info'
                    ? 'bg-brand-blue/10 text-brand-blue dark:text-sky-300'
                    : 'bg-slate-100 dark:bg-navy-900 text-slate-600 dark:text-slate-300'
                }`}
              >
                {status === 'fetching_info' || status === 'validating_url' || status === 'downloading' ? (
                  <Loader2 className="h-3 w-3 animate-spin" />
                ) : null}
                Status: {statusMeta.label}
              </span>
            </div>

            {backendStatus.checked && (
              <div
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-semibold w-fit ${
                  backendStatus.online
                    ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                    : 'bg-amber-500/10 text-amber-700 dark:text-amber-300'
                }`}
              >
                <span
                  className={`h-2 w-2 rounded-full ${
                    backendStatus.online ? 'bg-emerald-500' : 'bg-amber-500'
                  }`}
                />
                {backendStatus.online
                  ? backendStatus.ytdlpAvailable
                    ? `API Ready · yt-dlp${backendStatus.ytdlpVersion ? ` ${backendStatus.ytdlpVersion}` : ''} · ${
                        backendStatus.ffmpegAvailable ? 'FFmpeg Active' : 'No FFmpeg (Muxed/Native)'
                      } · ${activeMaxMb} MB max`
                    : `API Ready · Direct & Public Image Mode · ${activeMaxMb} MB max`
                  : 'Backend Offline (Start with npm run server)'}
              </div>
            )}
          </div>

          {/* 6 Platform Buttons */}
          <div>
            <div className="flex items-center justify-between mb-2.5">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Select Platform
              </span>
              {selectedPlatform !== 'all' && (
                <button
                  type="button"
                  onClick={() => setSelectedPlatform('all')}
                  className="text-xs font-semibold text-brand-purple dark:text-violet-300 hover:underline"
                >
                  Reset to All Platforms
                </button>
              )}
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
              {PLATFORMS.map((platform) => {
                const active = selectedPlatform === platform.id;
                return (
                  <button
                    key={platform.id}
                    type="button"
                    onClick={() =>
                      setSelectedPlatform((prev) => (prev === platform.id ? 'all' : platform.id))
                    }
                    className={`group flex items-center justify-center gap-1.5 rounded-2xl px-2 py-3 text-xs font-bold transition-all active:scale-95 ${
                      active
                        ? `bg-gradient-to-r ${platform.accent} text-white shadow-md`
                        : 'border border-slate-200 dark:border-slate-700/80 bg-slate-50/80 dark:bg-navy-900/70 text-slate-700 dark:text-slate-200 hover:border-brand-purple/50'
                    }`}
                  >
                    {platform.id === 'pinterest' ? (
                      <ImageIcon className="h-4 w-4 shrink-0" />
                    ) : platform.id === 'soundcloud' ? (
                      <Music className="h-4 w-4 shrink-0" />
                    ) : (
                      <Video className="h-4 w-4 shrink-0" />
                    )}
                    <span className="whitespace-nowrap">{platform.label}</span>
                  </button>
                );
              })}
            </div>

            {activePlatformInfo && (
              <div className="mt-2.5 flex items-start gap-2 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-navy-900/60 px-3.5 py-2.5 text-xs text-slate-600 dark:text-slate-300">
                <Info className="h-4 w-4 text-brand-purple shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold text-slate-800 dark:text-white">
                    {activePlatformInfo.label} ({activePlatformInfo.supportBadge}):{' '}
                  </span>
                  {activePlatformInfo.supportSummary}
                </div>
              </div>
            )}
          </div>

          {/* Large URL Input Form */}
          <form onSubmit={handleInspect} className="space-y-3">
            <label htmlFor="media-url-input" className="sr-only">
              Media link input
            </label>
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Link2 className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400" />
                <input
                  id="media-url-input"
                  type="url"
                  value={urlInput}
                  onChange={(e) => {
                    setUrlInput(e.target.value);
                    if (!e.target.value.trim()) {
                      setStatus('enter_url');
                    }
                  }}
                  placeholder={activePlaceholder}
                  className="w-full rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50/60 dark:bg-navy-900 pl-12 pr-20 py-4 text-sm sm:text-base text-slate-900 dark:text-white placeholder:text-slate-400 focus:border-brand-purple focus:outline-none focus:ring-2 focus:ring-brand-purple/25 transition-all"
                />
                <div className="absolute right-2.5 top-1/2 -translate-y-1/2 flex items-center gap-1">
                  {urlInput && (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => {
                        setUrlInput('');
                        setErrorState(null);
                        setResult(null);
                        setCompletedInfo(null);
                        setSelectedOptionIds([]);
                        setStatus('enter_url');
                      }}
                      aria-label="Clear link"
                      className="rounded-xl p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-200/70 dark:hover:bg-navy-800 disabled:opacity-40"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={handlePasteClipboard}
                    title="Paste from clipboard"
                    className="inline-flex items-center gap-1 rounded-xl bg-white dark:bg-navy-800 border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 text-xs font-semibold text-slate-600 dark:text-slate-200 hover:border-brand-purple/50 disabled:opacity-40"
                  >
                    <ClipboardPaste className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">Paste</span>
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={isBusy}
                className="inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-brand-purple to-brand-blue px-6 py-4 text-sm sm:text-base font-bold text-white shadow-lg shadow-brand-purple/25 hover:opacity-95 active:scale-95 disabled:opacity-60 transition-all shrink-0"
              >
                {status === 'validating_url' || status === 'fetching_info' ? (
                  <>
                    <Loader2 className="h-5 w-5 animate-spin" />
                    {status === 'validating_url' ? 'Validating URL...' : 'Fetching Info...'}
                  </>
                ) : (
                  <>
                    <Download className="h-5 w-5" />
                    Get Download Link
                  </>
                )}
              </button>
            </div>

            {/* Platform hints & size limit */}
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-semibold">Supported platforms:</span>
                {PLATFORMS.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setSelectedPlatform(p.id)}
                    className="rounded-lg bg-slate-100 dark:bg-navy-900 px-2.5 py-1 hover:text-brand-purple dark:hover:text-violet-300 transition-colors"
                  >
                    {p.exampleLabel}
                  </button>
                ))}
              </div>
              <span className="font-semibold text-slate-600 dark:text-slate-300">
                Max limit: {activeMaxMb} MB / file
              </span>
            </div>
          </form>

          {/* Unified Error / Unavailable Feedback (never contradicts a green verified banner) */}
          {errorState && (
            <div
              role="alert"
              className={`rounded-2xl border p-4 sm:p-5 space-y-3 animate-fade-in ${
                status === 'restricted' || status === 'size_limit_exceeded'
                  ? 'border-amber-500/35 bg-amber-500/10'
                  : 'border-rose-500/30 bg-rose-500/10'
              }`}
            >
              <div className="flex items-start gap-3">
                <AlertCircle
                  className={`h-5 w-5 shrink-0 mt-0.5 ${
                    status === 'restricted' || status === 'size_limit_exceeded'
                      ? 'text-amber-500'
                      : 'text-rose-500'
                  }`}
                />
                <div className="space-y-1">
                  <h3
                    className={`text-sm font-bold ${
                      status === 'restricted' || status === 'size_limit_exceeded'
                        ? 'text-amber-800 dark:text-amber-200'
                        : 'text-rose-700 dark:text-rose-300'
                    }`}
                  >
                    {errorState.title}
                  </h3>
                  <p
                    className={`text-xs sm:text-sm leading-relaxed ${
                      status === 'restricted' || status === 'size_limit_exceeded'
                        ? 'text-amber-800/90 dark:text-amber-100/90'
                        : 'text-rose-700/90 dark:text-rose-200/90'
                    }`}
                  >
                    {errorState.message}
                  </p>
                </div>
              </div>
              {errorState.officialUrl && isValidHttpUrl(errorState.officialUrl) && (
                <div className="flex flex-wrap items-center gap-2 pl-8">
                  <a
                    href={errorState.officialUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-xl bg-white dark:bg-navy-900 border border-slate-300/70 dark:border-slate-700 px-3.5 py-2 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:border-brand-purple transition-colors"
                  >
                    <ExternalLink className="h-3.5 w-3.5 text-brand-purple" />
                    Open Official Viewing / Sharing Link
                  </a>
                </div>
              )}
            </div>
          )}

          {/* Download Completion Banner */}
          {completedInfo && status === 'completed' && !errorState && (
            <div className="rounded-2xl border border-emerald-500/35 bg-emerald-500/10 p-4 flex flex-wrap items-center justify-between gap-3 animate-fade-in">
              <div className="flex items-center gap-3">
                <CheckCircle2 className="h-5 w-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <div className="text-xs sm:text-sm">
                  <p className="font-bold text-emerald-800 dark:text-emerald-200">
                    Download completed — {completedInfo.fileName}
                  </p>
                  <p className="text-emerald-700/90 dark:text-emerald-300/90">
                    Saved {formatBytes(completedInfo.bytes)} ({completedInfo.format}) to your browser downloads.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Media Metadata + Downloadable Formats Panel */}
          {showResultPanel && result && (
            <div
              className={`rounded-2xl border p-4 sm:p-6 space-y-5 animate-slide-up ${
                hasDownloadableFormats && !errorState
                  ? 'border-emerald-500/30 bg-emerald-500/5 dark:bg-navy-900/80'
                  : 'border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-navy-900/70'
              }`}
            >
              {/* Single Non-Contradictory Status Heading */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                {hasDownloadableFormats && !errorState ? (
                  <div className="flex items-center gap-2 text-xs font-bold text-emerald-600 dark:text-emerald-400">
                    <CheckCircle2 className="h-4 w-4" />
                    Media information & downloadable formats verified — select a format below
                  </div>
                ) : (
                  <div className="flex items-center gap-2 text-xs font-bold text-amber-700 dark:text-amber-300">
                    <Info className="h-4 w-4" />
                    Media information retrieved —{' '}
                    {hasDownloadableFormats
                      ? 'see download error above'
                      : 'no downloadable formats available'}
                  </div>
                )}

                {result.platform && (
                  <span className="rounded-lg bg-white dark:bg-navy-850 border border-slate-200 dark:border-slate-700 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                    {result.platform}
                  </span>
                )}
              </div>

              <div className="flex flex-col md:flex-row gap-5">
                {/* Thumbnail / Image Preview */}
                <div className="w-full md:w-64 shrink-0 space-y-2">
                  {(() => {
                    const thumbSrc =
                      thumbStage === 'proxy' && result.thumbnailProxy
                        ? `${API_BASE}${result.thumbnailProxy}`
                        : thumbStage !== 'none' && result.thumbnail
                        ? result.thumbnail
                        : null;

                    if (!thumbSrc) {
                      return (
                        <div className="flex aspect-video items-center justify-center rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-navy-950 text-slate-400">
                          <Film className="h-8 w-8" />
                        </div>
                      );
                    }

                    return (
                      <div className="relative overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-navy-950 aspect-video">
                        <img
                          src={thumbSrc}
                          alt={result.title || 'Media preview'}
                          onError={() => {
                            if (thumbStage === 'proxy' && result.thumbnail) {
                              setThumbStage('direct');
                            } else {
                              setThumbStage('none');
                            }
                          }}
                          className="h-full w-full object-cover"
                        />
                        {result.duration ? (
                          <span className="absolute bottom-2 right-2 rounded-lg bg-black/75 px-2 py-0.5 text-[11px] font-bold text-white">
                            {formatDuration(result.duration)}
                          </span>
                        ) : null}
                      </div>
                    );
                  })()}
                </div>

                {/* Metadata & Format Cards */}
                <div className="flex-1 min-w-0 space-y-4">
                  <div>
                    <h2 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white line-clamp-2">
                      {result.title}
                    </h2>
                    <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
                      {result.author && <span>Source: {result.author}</span>}
                      {result.duration ? <span>Duration: {formatDuration(result.duration)}</span> : null}
                      {result.officialUrl && (
                        <a
                          href={result.officialUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-brand-purple dark:text-violet-300 hover:underline font-semibold"
                        >
                          Official Link <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                    </div>
                  </div>

                  {/* Format Cards */}
                  {hasDownloadableFormats && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {availableOptions.map((opt) => {
                        const isThisDownloading =
                          downloadProgress?.active && downloadProgress.optionId === opt.id;
                        const isSelected = selectedOptionIds.includes(opt.id);
                        const sizeInfo = formatSizeLabel(opt);

                        return (
                          <div
                            key={opt.id}
                            className={`rounded-2xl border bg-white dark:bg-navy-850 p-3.5 transition-all ${
                              isSelected
                                ? 'border-brand-purple ring-2 ring-brand-purple/15 shadow-sm'
                                : 'border-slate-200 dark:border-slate-700 hover:border-brand-purple/60'
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2.5">
                              <div className="flex items-start gap-2.5 min-w-0">
                                <button
                                  type="button"
                                  onClick={() => toggleSelectOption(opt.id)}
                                  aria-label={`Select ${opt.label} for data usage estimate`}
                                  className="mt-1 text-brand-purple dark:text-violet-300 shrink-0"
                                >
                                  {isSelected ? (
                                    <CheckSquare className="h-4 w-4" />
                                  ) : (
                                    <Square className="h-4 w-4 text-slate-400" />
                                  )}
                                </button>

                                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-brand-purple to-brand-blue text-white">
                                  {isThisDownloading ? (
                                    <Loader2 className="h-4 w-4 animate-spin" />
                                  ) : opt.kind === 'audio' ? (
                                    <Music className="h-4 w-4" />
                                  ) : opt.kind === 'image' ? (
                                    <ImageIcon className="h-4 w-4" />
                                  ) : (
                                    <Video className="h-4 w-4" />
                                  )}
                                </div>

                                <div className="min-w-0">
                                  <p className="text-sm font-bold text-slate-900 dark:text-white truncate">
                                    {opt.label}
                                  </p>
                                  <p className="text-xs font-semibold text-slate-600 dark:text-slate-300 mt-0.5">
                                    {sizeInfo.badge === 'Unknown'
                                      ? 'Size unknown'
                                      : `${sizeInfo.badge} size: ${sizeInfo.text}`}
                                  </p>
                                </div>
                              </div>

                              <button
                                type="button"
                                disabled={Boolean(downloadProgress?.active)}
                                onClick={() => handleDownloadOption(opt)}
                                className="inline-flex items-center gap-1 rounded-xl bg-brand-purple px-3 py-1.5 text-xs font-bold text-white hover:opacity-95 active:scale-95 disabled:opacity-50 shrink-0 transition-all"
                              >
                                <Download className="h-3.5 w-3.5" />
                                {isThisDownloading
                                  ? 'Saving...'
                                  : opt.kind === 'image'
                                  ? 'Download Image'
                                  : 'Download'}
                              </button>
                            </div>

                            {/* Technical Metadata Badges */}
                            <div className="mt-2.5 pl-6 flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                              <span className="rounded-md bg-slate-100 dark:bg-navy-900 px-2 py-0.5 font-semibold text-slate-700 dark:text-slate-200">
                                {opt.format}
                              </span>
                              {opt.resolution && (
                                <span className="rounded-md bg-slate-100 dark:bg-navy-900 px-2 py-0.5 font-semibold">
                                  {opt.resolution}
                                </span>
                              )}
                              {opt.dimensions && opt.kind === 'image' && (
                                <span className="rounded-md bg-slate-100 dark:bg-navy-900 px-2 py-0.5 font-semibold">
                                  {opt.dimensions}
                                </span>
                              )}
                              {opt.vcodec && (
                                <span className="rounded-md bg-slate-100 dark:bg-navy-900 px-2 py-0.5">
                                  {opt.vcodec}
                                </span>
                              )}
                              {opt.kind === 'video' && (
                                <span className="inline-flex items-center gap-1 rounded-md bg-emerald-500/10 px-2 py-0.5 font-semibold text-emerald-700 dark:text-emerald-300">
                                  <Volume2 className="h-3 w-3" />
                                  {opt.requiresMerge ? 'Merged Audio' : 'Includes Audio'}
                                </span>
                              )}
                              {opt.kind === 'audio' && opt.bitrateKbps ? (
                                <span className="rounded-md bg-slate-100 dark:bg-navy-900 px-2 py-0.5">
                                  {opt.bitrateKbps} kbps
                                </span>
                              ) : null}
                              {opt.kind === 'audio' && opt.durationSec ? (
                                <span className="rounded-md bg-slate-100 dark:bg-navy-900 px-2 py-0.5">
                                  {formatDuration(opt.durationSec)}
                                </span>
                              ) : null}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Data Usage Estimator Before Download */}
                  {hasDownloadableFormats && (
                    <div className="rounded-2xl border border-brand-blue/25 bg-white dark:bg-navy-850 p-4 space-y-3">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-slate-700 dark:text-slate-200">
                          <Wifi className="h-4 w-4 text-brand-blue" />
                          Data Usage Before Download
                        </div>
                        {selectedOptions.length > 1 && (
                          <button
                            type="button"
                            disabled={Boolean(downloadProgress?.active)}
                            onClick={handleDownloadSelectedBatch}
                            className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-brand-purple to-brand-blue px-3.5 py-1.5 text-xs font-bold text-white hover:opacity-95 disabled:opacity-50 transition-all w-fit"
                          >
                            <HardDriveDownload className="h-3.5 w-3.5" />
                            Download Selected ({selectedOptions.length})
                          </button>
                        )}
                      </div>

                      {selectedOptions.length === 0 ? (
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          Check one or more formats above to preview file size and estimated internet data usage before downloading.
                        </p>
                      ) : selectedOptions.length === 1 ? (
                        (() => {
                          const s = selectedOptions[0];
                          const sizeInfo = formatSizeLabel(s);
                          return (
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                              <div className="rounded-xl bg-slate-50 dark:bg-navy-900 p-2.5">
                                <span className="text-slate-500 dark:text-slate-400 block">
                                  Selected quality / format
                                </span>
                                <span className="font-bold text-slate-900 dark:text-white">
                                  {s.label}
                                </span>
                              </div>
                              <div className="rounded-xl bg-slate-50 dark:bg-navy-900 p-2.5">
                                <span className="text-slate-500 dark:text-slate-400 block">
                                  File size ({sizeInfo.badge})
                                </span>
                                <span className="font-bold text-slate-900 dark:text-white">
                                  {sizeInfo.text}
                                </span>
                              </div>
                              <div className="rounded-xl bg-slate-50 dark:bg-navy-900 p-2.5">
                                <span className="text-slate-500 dark:text-slate-400 block">
                                  Estimated data required
                                </span>
                                <span className="font-bold text-brand-purple dark:text-violet-300">
                                  {s.sizeBytes
                                    ? `Approximately ${formatBytes(s.sizeBytes)}`
                                    : `Unknown (up to ${activeMaxMb} MB max)`}
                                </span>
                              </div>
                            </div>
                          );
                        })()
                      ) : (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                          <div className="rounded-xl bg-slate-50 dark:bg-navy-900 p-2.5">
                            <span className="text-slate-500 dark:text-slate-400 block">
                              Total selected downloads
                            </span>
                            <span className="font-bold text-slate-900 dark:text-white">
                              {dataUsageSummary.count} files
                            </span>
                          </div>
                          <div className="rounded-xl bg-slate-50 dark:bg-navy-900 p-2.5">
                            <span className="text-slate-500 dark:text-slate-400 block">
                              Estimated total data ({dataUsageSummary.allExact ? 'Exact sum' : 'Approximate'})
                            </span>
                            <span className="font-bold text-brand-purple dark:text-violet-300">
                              {dataUsageSummary.knownBytes > 0
                                ? `~${formatBytes(dataUsageSummary.knownBytes)}`
                                : 'Size unknown'}
                              {dataUsageSummary.unknownCount > 0
                                ? ` (+ ${dataUsageSummary.unknownCount} unknown size)`
                                : ''}
                            </span>
                          </div>
                        </div>
                      )}

                      <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                        Actual network usage may be slightly higher than the file size due to HTTP/TLS headers, TCP overhead, and any retries. Server cap: {activeMaxMb} MB per file.
                      </p>
                    </div>
                  )}

                  {/* Active Download Progress Bar */}
                  {downloadProgress?.active && (
                    <div className="rounded-xl border border-brand-purple/30 bg-brand-purple/5 dark:bg-brand-purple/15 p-3 space-y-2">
                      <div className="flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-slate-200">
                        <span>
                          Downloading {downloadProgress.label}
                          {downloadProgress.batchTotal && downloadProgress.batchTotal > 1
                            ? ` (${downloadProgress.batchIndex}/${downloadProgress.batchTotal})`
                            : ''}
                          ...
                        </span>
                        <span>
                          {formatBytes(downloadProgress.loadedBytes)}
                          {downloadProgress.totalBytes > 0
                            ? ` / ${formatBytes(downloadProgress.totalBytes)} (${Math.min(
                                100,
                                Math.round(
                                  (downloadProgress.loadedBytes / downloadProgress.totalBytes) * 100
                                )
                              )}%)`
                            : ''}
                        </span>
                      </div>
                      <div className="h-2 w-full rounded-full bg-slate-200 dark:bg-navy-800 overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-brand-purple to-brand-blue transition-all duration-150"
                          style={{
                            width:
                              downloadProgress.totalBytes > 0
                                ? `${Math.min(
                                    100,
                                    Math.round(
                                      (downloadProgress.loadedBytes / downloadProgress.totalBytes) *
                                        100
                                    )
                                  )}%`
                                : '100%',
                          }}
                        />
                      </div>
                    </div>
                  )}

                  {/* Technical Limitations / Server Notes */}
                  {result.limitations && result.limitations.length > 0 && (
                    <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-800 dark:text-amber-200 space-y-1">
                      <p className="font-bold">Stream & Server Notes:</p>
                      <ul className="list-disc pl-4 space-y-0.5">
                        {result.limitations.map((lim) => (
                          <li key={lim}>{lim}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {result.ytdlpAvailable === false && !backendStatus.ytdlpAvailable && (
                    <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-800 dark:text-amber-200">
                      <strong>Video & Audio extraction inactive:</strong> Your backend is running
                      in direct/public-image mode because <code className="font-mono">yt-dlp</code>{' '}
                      was not found on the server.
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Platform Support Overview */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <h2 className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white">
            Platform Compatibility & Limitations
          </h2>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            No DRM, login, or paywall bypasses
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {PLATFORMS.map((p) => (
            <div
              key={p.id}
              className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-navy-850 p-4 space-y-1.5 shadow-sm"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-bold text-slate-900 dark:text-white">{p.label}</span>
                <span className="rounded-lg bg-slate-100 dark:bg-navy-900 px-2 py-0.5 text-[10px] font-bold text-slate-600 dark:text-slate-300">
                  {p.supportBadge}
                </span>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                {p.supportSummary}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* 3-Step How to Use Section */}
      <section className="space-y-4">
        <h2 className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white">
          How to Use Toolzy Downloader
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[
            {
              step: '01',
              title: 'Copy & Paste Link',
              desc: 'Copy a public video, reel, image pin, or audio URL and paste it into the input box above.',
            },
            {
              step: '02',
              title: 'Check Formats & Data Usage',
              desc: 'Inspect available resolutions (360p, 480p, 720p), audio tracks, image dimensions, and exact/estimated data usage.',
            },
            {
              step: '03',
              title: 'Download Responsibly',
              desc: `Download single files or batch-selected items within the ${activeMaxMb} MB limit when permitted by the creator and platform.`,
            },
          ].map((item) => (
            <div
              key={item.step}
              className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-navy-850 p-5 shadow-sm"
            >
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-brand-purple to-brand-blue text-xs font-extrabold text-white">
                {item.step}
              </span>
              <h3 className="mt-3 text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                {item.title}
              </h3>
              <p className="mt-1.5 text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                {item.desc}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* FAQ Section */}
      <section className="rounded-3xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-navy-850 p-5 sm:p-7 space-y-4 shadow-sm">
        <div className="flex items-center gap-2">
          <HelpCircle className="h-5 w-5 text-brand-purple" />
          <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
            Frequently Asked Questions
          </h2>
        </div>
        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {FAQ_ITEMS.map((item, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div key={item.q} className="py-3 first:pt-1 last:pb-1">
                <button
                  type="button"
                  onClick={() => setOpenFaq(isOpen ? null : idx)}
                  aria-expanded={isOpen}
                  className="flex w-full items-center justify-between gap-4 text-left py-1 text-sm font-bold text-slate-900 dark:text-white hover:text-brand-purple dark:hover:text-violet-300 transition-colors"
                >
                  <span>{item.q}</span>
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 text-slate-400 transition-transform ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {isOpen && (
                  <p className="mt-2 text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                    {item.a}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Copyright & Creator-Rights Disclaimer */}
      <section className="rounded-2xl border border-amber-500/30 bg-amber-500/5 dark:bg-amber-500/10 p-4 sm:p-5 flex items-start gap-3">
        <ShieldAlert className="h-5 w-5 text-amber-500 shrink-0 mt-0.5" />
        <div className="space-y-1 text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
          <p className="font-bold text-slate-900 dark:text-white">
            Copyright, Creator Rights & Acceptable Use Disclaimer
          </p>
          <p>
            Toolzy respects intellectual property and platform terms of service. Only download media
            that you own, have explicit permission to save, or that is licensed for download. Toolzy
            does not bypass DRM, paywalls, private accounts, or login walls, and does not guarantee
            watermark removal or universal platform compatibility.
          </p>
        </div>
      </section>
    </div>
  );
};
