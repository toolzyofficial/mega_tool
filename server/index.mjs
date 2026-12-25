import http from 'node:http';
import https from 'node:https';
import { execFile, spawn } from 'node:child_process';
import dns from 'node:dns/promises';
import fs from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { Readable } from 'node:stream';
import { fileURLToPath } from 'node:url';

const PORT = Number(process.env.PORT || process.env.TOOLZY_API_PORT || 8787);
const MAX_DOWNLOAD_MB = Math.min(1000, Math.max(10, Number(process.env.TOOLZY_MAX_DOWNLOAD_MB || 1000)));
const MAX_DOWNLOAD_BYTES = MAX_DOWNLOAD_MB * 1024 * 1024;
const MAX_HTML_BYTES = 1.5 * 1024 * 1024;
const MAX_THUMB_BYTES = 10 * 1024 * 1024;
const MAX_CONCURRENT_DOWNLOADS = 4;
let activeDownloads = 0;
const ALLOWED_ORIGINS = (process.env.TOOLZY_CORS_ORIGIN || '')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Sliding-window rate limiter per IP
const rateBuckets = new Map();

function checkRateLimit(ip, bucketName, limit, windowMs = 60_000) {
  const key = `${bucketName}:${ip}`;
  const now = Date.now();
  const entry = rateBuckets.get(key) || [];
  const fresh = entry.filter((ts) => now - ts < windowMs);
  if (fresh.length >= limit) {
    rateBuckets.set(key, fresh);
    return false;
  }
  fresh.push(now);
  rateBuckets.set(key, fresh);
  return true;
}

// Periodic cleanup so the map stays bounded
setInterval(() => {
  const now = Date.now();
  for (const [key, timestamps] of rateBuckets.entries()) {
    const fresh = timestamps.filter((ts) => now - ts < 120_000);
    if (fresh.length === 0) rateBuckets.delete(key);
    else rateBuckets.set(key, fresh);
  }
}, 60_000).unref();

function isPrivateOrBlockedIPv4(ip) {
  const parts = ip.split('.').map(Number);
  if (parts.length !== 4 || parts.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) {
    return true;
  }
  const [a, b, c] = parts;
  if (a === 0) return true; // 0.0.0.0/8
  if (a === 10) return true; // 10.0.0.0/8
  if (a === 100 && b >= 64 && b <= 127) return true; // 100.64.0.0/10 CGNAT
  if (a === 127) return true; // 127.0.0.0/8 loopback
  if (a === 169 && b === 254) return true; // 169.254.0.0/16 link-local / cloud metadata
  if (a === 172 && b >= 16 && b <= 31) return true; // 172.16.0.0/12
  if (a === 192 && b === 0 && c === 0) return true; // 192.0.0.0/24
  if (a === 192 && b === 0 && c === 2) return true; // TEST-NET-1
  if (a === 192 && b === 168) return true; // 192.168.0.0/16
  if (a === 198 && (b === 18 || b === 19)) return true; // Benchmarking
  if (a === 198 && b === 51 && c === 100) return true; // TEST-NET-2
  if (a === 203 && b === 0 && c === 113) return true; // TEST-NET-3
  if (a >= 224) return true; // Multicast & reserved
  return false;
}

function isPrivateOrBlockedIP(ip) {
  const normalized = ip.toLowerCase();
  if (net.isIPv4(normalized)) return isPrivateOrBlockedIPv4(normalized);
  if (!net.isIPv6(normalized)) return true;

  if (normalized === '::' || normalized === '::1') return true;
  if (normalized.startsWith('fe80:') || normalized.startsWith('fe9') || normalized.startsWith('fea') || normalized.startsWith('feb')) {
    return true; // fe80::/10 link-local
  }
  if (normalized.startsWith('fc') || normalized.startsWith('fd')) {
    return true; // fc00::/7 ULA
  }
  if (normalized.startsWith('ff')) return true; // Multicast
  if (normalized.startsWith('::ffff:')) {
    const mapped = normalized.slice('::ffff:'.length);
    if (net.isIPv4(mapped)) return isPrivateOrBlockedIPv4(mapped);
    return true;
  }
  return false;
}

function isBlockedHostname(hostname) {
  const lower = hostname.toLowerCase().replace(/\.$/, '');
  if (!lower) return true;
  if (
    lower === 'localhost' ||
    lower.endsWith('.localhost') ||
    lower.endsWith('.local') ||
    lower.endsWith('.internal') ||
    lower.endsWith('.home') ||
    lower.endsWith('.lan') ||
    lower.endsWith('.arpa') ||
    lower === 'broadcasthost' ||
    lower === 'ip6-localhost'
  ) {
    return true;
  }
  return false;
}

const fallbackDnsResolver = new dns.Resolver();
fallbackDnsResolver.setServers(['1.1.1.1', '8.8.8.8']);

async function resolveHostAddresses(hostname) {
  try {
    const records = await dns.lookup(hostname, { all: true });
    if (records && records.length > 0) return records;
  } catch {
    // Fall through to IPv4 / c-ares / public DNS fallback
  }

  try {
    const ipv4Records = await dns.lookup(hostname, { family: 4, all: true });
    if (ipv4Records && ipv4Records.length > 0) return ipv4Records;
  } catch {
    // Fall through
  }

  for (const resolver of [dns, fallbackDnsResolver]) {
    const results = [];
    try {
      const v4 = await resolver.resolve4(hostname);
      for (const addr of v4) results.push({ address: addr, family: 4 });
    } catch {
      // Ignore IPv4 lookup failure
    }
    if (results.length === 0) {
      try {
        const v6 = await resolver.resolve6(hostname);
        for (const addr of v6) results.push({ address: addr, family: 6 });
      } catch {
        // Ignore IPv6 lookup failure
      }
    }
    if (results.length > 0) return results;
  }

  return [];
}

async function validateExternalUrl(rawUrl) {
  if (typeof rawUrl !== 'string') {
    throw new Error('Please provide a valid URL.');
  }
  const trimmed = rawUrl.trim();
  if (!trimmed || trimmed.length > 2048) {
    throw new Error('URL must be between 1 and 2048 characters.');
  }

  let parsed;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new Error('Invalid URL format. Include https:// or http://.');
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    throw new Error('Only HTTP and HTTPS URLs are permitted.');
  }
  if (parsed.username || parsed.password) {
    throw new Error('URLs containing embedded credentials are not allowed.');
  }
  if (parsed.port && parsed.port !== '80' && parsed.port !== '443') {
    throw new Error('Only standard HTTP/HTTPS ports (80, 443) are allowed.');
  }

  const hostname = parsed.hostname;
  if (isBlockedHostname(hostname)) {
    throw new Error('Local or internal hostnames are blocked for security.');
  }

  if (net.isIP(hostname)) {
    if (isPrivateOrBlockedIP(hostname)) {
      throw new Error('Private or reserved IP addresses are blocked.');
    }
    parsed.resolvedAddresses = [{ address: hostname, family: net.isIPv6(hostname) ? 6 : 4 }];
    return parsed;
  }

  const addresses = await resolveHostAddresses(hostname);
  if (!addresses || addresses.length === 0) {
    throw Object.assign(
      new Error('Could not resolve domain name. Please check your internet connection and the URL.'),
      { code: 'NETWORK_ERROR', httpStatus: 502 }
    );
  }

  for (const record of addresses) {
    if (isPrivateOrBlockedIP(record.address)) {
      throw Object.assign(new Error('Target domain resolves to a restricted network address.'), {
        code: 'INVALID_URL',
        httpStatus: 400,
      });
    }
  }

  parsed.resolvedAddresses = addresses;
  return parsed;
}

function requestWithPinnedAddresses(urlStr, resolvedAddresses, options = {}) {
  return new Promise((resolve, reject) => {
    const parsed = new URL(urlStr);
    const transport = parsed.protocol === 'https:' ? https : http;
    const primary = resolvedAddresses?.[0];
    const req = transport.request(
      parsed,
      {
        method: options.method || 'GET',
        headers: {
          'User-Agent': 'ToolzyMediaHelper/1.0 (+https://localhost)',
          Accept: options.accept || '*/*',
        },
        timeout: options.timeoutMs || 15_000,
        ...(primary
          ? {
              lookup: (_host, opts, cb) => {
                if (opts?.all) return cb(null, resolvedAddresses);
                return cb(null, primary.address, primary.family || 4);
              },
            }
          : {}),
      },
      (res) => {
        const status = res.statusCode || 500;
        const headers = new Headers();
        for (const [k, v] of Object.entries(res.headers)) {
          if (Array.isArray(v)) {
            for (const item of v) headers.append(k, item);
          } else if (typeof v === 'string') {
            headers.set(k, v);
          }
        }
        const webBody = Readable.toWeb(res);
        resolve({
          ok: status >= 200 && status < 300,
          status,
          headers,
          body: webBody,
          arrayBuffer: async () => {
            const chunks = [];
            for await (const chunk of res) chunks.push(chunk);
            const buf = Buffer.concat(chunks);
            return buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
          },
        });
      }
    );
    req.on('timeout', () => {
      req.destroy(new Error('Request timed out'));
    });
    req.on('error', reject);
    req.end();
  });
}

async function safeFetchWithRedirects(rawUrl, options = {}, maxRedirects = 4) {
  let validParsed = await validateExternalUrl(rawUrl);
  let currentUrl = validParsed.toString();
  for (let hop = 0; hop <= maxRedirects; hop += 1) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), options.timeoutMs || 15_000);
    let response;
    try {
      try {
        response = await fetch(currentUrl, {
          method: options.method || 'GET',
          headers: {
            'User-Agent': 'ToolzyMediaHelper/1.0 (+https://localhost)',
            Accept: options.accept || '*/*',
          },
          redirect: 'manual',
          signal: controller.signal,
        });
      } catch (fetchErr) {
        const causeCode = fetchErr?.cause?.code || fetchErr?.code || '';
        const msg = String(fetchErr?.message || '').toLowerCase();
        if (
          (causeCode === 'ENOTFOUND' || causeCode === 'EAI_AGAIN' || msg.includes('fetch failed')) &&
          validParsed.resolvedAddresses?.length > 0
        ) {
          response = await requestWithPinnedAddresses(currentUrl, validParsed.resolvedAddresses, options);
        } else {
          throw fetchErr;
        }
      }

      if (response.status >= 300 && response.status < 400) {
        const location = response.headers.get('location');
        if (!location) {
          throw new Error('Redirect response missing location header.');
        }
        const nextUrl = new URL(location, currentUrl).toString();
        validParsed = await validateExternalUrl(nextUrl);
        currentUrl = validParsed.toString();
        continue;
      }

      return { response, finalUrl: currentUrl };
    } finally {
      clearTimeout(timeoutId);
    }
  }
  throw new Error('Too many redirects while checking the target URL.');
}

function detectPlatform(urlStr) {
  const lower = urlStr.toLowerCase();
  if (lower.includes('instagram.com') || lower.includes('instagr.am')) return 'instagram';
  if (lower.includes('youtube.com') || lower.includes('youtu.be')) return 'youtube';
  if (lower.includes('facebook.com') || lower.includes('fb.watch') || lower.includes('fb.com')) return 'facebook';
  if (lower.includes('tiktok.com')) return 'tiktok';
  if (lower.includes('pinterest.') || lower.includes('pin.it')) return 'pinterest';
  if (lower.includes('soundcloud.com') || lower.includes('on.soundcloud.com')) return 'soundcloud';
  return 'other';
}

function sanitizeFilename(name, fallback = 'toolzy-media') {
  const cleaned = String(name || fallback)
    .replace(/[<>:"/\\|?*\x00-\x1F]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 80);
  return cleaned || fallback;
}

function decodeHtmlEntities(str) {
  return str
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>');
}

function extractMetaTags(html) {
  const metas = {};
  const tagRegex = /<meta\s+([^>]*?)>/gi;
  let match;
  while ((match = tagRegex.exec(html)) !== null) {
    const attrs = match[1];
    const propMatch = attrs.match(/(?:property|name)\s*=\s*["']([^"']+)["']/i);
    const contentMatch = attrs.match(/content\s*=\s*["']([^"']*)["']/i);
    if (propMatch && contentMatch) {
      const key = propMatch[1].toLowerCase();
      if (!metas[key]) metas[key] = decodeHtmlEntities(contentMatch[1]);
    }
  }
  const titleMatch = html.match(/<title[^>]*>([^<]+)<\/title>/i);
  if (titleMatch && !metas['og:title']) {
    metas['og:title'] = decodeHtmlEntities(titleMatch[1].trim());
  }
  return metas;
}

let cachedYtDlpCheck = { checkedAt: 0, available: false, bin: 'yt-dlp' };

function getYtDlpCandidates() {
  const candidates = [];
  if (process.env.YTDLP_PATH) candidates.push(process.env.YTDLP_PATH);
  candidates.push('yt-dlp');

  if (process.platform === 'win32') {
    candidates.push(path.join(__dirname, 'yt-dlp.exe'));
    candidates.push(path.join(__dirname, '..', 'yt-dlp.exe'));

    const localAppData = process.env.LOCALAPPDATA || '';
    if (localAppData) {
      candidates.push(path.join(localAppData, 'Microsoft', 'WinGet', 'Links', 'yt-dlp.exe'));
      const wingetPkgs = path.join(localAppData, 'Microsoft', 'WinGet', 'Packages');
      try {
        if (fs.existsSync(wingetPkgs)) {
          for (const dir of fs.readdirSync(wingetPkgs)) {
            if (dir.toLowerCase().startsWith('yt-dlp.yt-dlp')) {
              candidates.push(path.join(wingetPkgs, dir, 'yt-dlp.exe'));
            }
          }
        }
      } catch {
        // Ignore directory scan errors
      }
    }

    const userProfile = process.env.USERPROFILE || '';
    if (userProfile) {
      candidates.push(path.join(userProfile, 'scoop', 'shims', 'yt-dlp.exe'));
    }
    candidates.push('C:\\ProgramData\\chocolatey\\bin\\yt-dlp.exe');
  }

  return Array.from(new Set(candidates));
}

function testYtDlpBin(binPath) {
  return new Promise((resolve) => {
    if (binPath !== 'yt-dlp' && !fs.existsSync(binPath)) {
      return resolve(false);
    }
    execFile(binPath, ['--version'], { shell: false, timeout: 12_000 }, (err) => {
      resolve(!err);
    });
  });
}

async function resolveYtDlpBinary() {
  const now = Date.now();
  const ttl = cachedYtDlpCheck.available ? 60_000 : 5_000;
  if (now - cachedYtDlpCheck.checkedAt < ttl) {
    return cachedYtDlpCheck.available ? cachedYtDlpCheck.bin : null;
  }

  for (const candidate of getYtDlpCandidates()) {
    if (await testYtDlpBin(candidate)) {
      cachedYtDlpCheck = { checkedAt: now, available: true, bin: candidate };
      return candidate;
    }
  }

  cachedYtDlpCheck = { checkedAt: now, available: false, bin: 'yt-dlp' };
  return null;
}

async function isYtDlpAvailable() {
  const bin = await resolveYtDlpBinary();
  return Boolean(bin);
}

let cachedFfmpegCheck = { checkedAt: 0, available: false, bin: 'ffmpeg' };

function getFfmpegCandidates() {
  const candidates = [];
  if (process.env.FFMPEG_PATH) candidates.push(process.env.FFMPEG_PATH);
  candidates.push('ffmpeg');

  if (process.platform === 'win32') {
    candidates.push(path.join(__dirname, 'ffmpeg.exe'));
    candidates.push(path.join(__dirname, '..', 'ffmpeg.exe'));
    const userProfile = process.env.USERPROFILE || '';
    if (userProfile) {
      candidates.push(path.join(userProfile, 'scoop', 'shims', 'ffmpeg.exe'));
    }
    const localAppData = process.env.LOCALAPPDATA || '';
    if (localAppData) {
      candidates.push(path.join(localAppData, 'Microsoft', 'WinGet', 'Links', 'ffmpeg.exe'));
    }
    candidates.push('C:\\ProgramData\\chocolatey\\bin\\ffmpeg.exe');
  }

  return Array.from(new Set(candidates));
}

function testFfmpegBin(binPath) {
  return new Promise((resolve) => {
    if (binPath !== 'ffmpeg' && !fs.existsSync(binPath)) {
      return resolve(false);
    }
    execFile(binPath, ['-version'], { shell: false, timeout: 8_000 }, (err) => {
      resolve(!err);
    });
  });
}

async function resolveFfmpegBinary() {
  const now = Date.now();
  const ttl = cachedFfmpegCheck.available ? 60_000 : 15_000;
  if (now - cachedFfmpegCheck.checkedAt < ttl) {
    return cachedFfmpegCheck.available ? cachedFfmpegCheck.bin : null;
  }

  for (const candidate of getFfmpegCandidates()) {
    if (await testFfmpegBin(candidate)) {
      cachedFfmpegCheck = { checkedAt: now, available: true, bin: candidate };
      return candidate;
    }
  }

  cachedFfmpegCheck = { checkedAt: now, available: false, bin: 'ffmpeg' };
  return null;
}

function getYtDlpJsRuntimeArgs() {
  return ['--js-runtimes', `node:${process.execPath}`];
}

let cachedYtDlpVersion = null;
async function getYtDlpVersion(bin) {
  if (cachedYtDlpVersion) return cachedYtDlpVersion;
  return new Promise((resolve) => {
    execFile(bin, ['--version'], { shell: false, timeout: 6_000 }, (err, stdout) => {
      if (!err && stdout) {
        cachedYtDlpVersion = stdout.trim();
        return resolve(cachedYtDlpVersion);
      }
      resolve(null);
    });
  });
}

function classifyYtDlpError(stderr, errMsg, platform) {
  const errText = `${stderr || ''} ${errMsg || ''}`.toLowerCase();

  if (errText.includes('larger than max-filesize') || errText.includes('max-filesize')) {
    return {
      code: 'SIZE_LIMIT_EXCEEDED',
      httpStatus: 413,
      message: `This media exceeds the ${MAX_DOWNLOAD_MB} MB maximum download limit.`,
    };
  }

  if (
    errText.includes('timed out') ||
    errText.includes('etimedout') ||
    errText.includes('econnreset') ||
    errText.includes('enotfound') ||
    errText.includes('getaddrinfo') ||
    errText.includes('sslerror') ||
    errText.includes('ssl:') ||
    errText.includes('unexpected_eof_while_reading') ||
    errText.includes('eof occurred in violation of protocol') ||
    errText.includes('connection aborted') ||
    errText.includes('remotedisconnected') ||
    errText.includes('unable to download webpage') ||
    errText.includes('http error 429') ||
    errText.includes('http error 5')
  ) {
    return {
      code: 'NETWORK_ERROR',
      httpStatus: 502,
      message: 'Network timeout or upstream platform error while fetching media details. Please try again later.',
    };
  }

  if (
    errText.includes('drm') ||
    errText.includes('sign in') ||
    errText.includes('login') ||
    errText.includes('logged-in') ||
    errText.includes('private') ||
    errText.includes('age') ||
    errText.includes('cookies') ||
    errText.includes('members-only') ||
    errText.includes('paywall') ||
    errText.includes('you must log in') ||
    (platform === 'facebook' && errText.includes('cannot parse data')) ||
    (platform === 'instagram' && (errText.includes('rate-limit') || errText.includes('login required')))
  ) {
    const platformHint =
      platform === 'facebook'
        ? 'Facebook frequently blocks automated access to private, group, or login-gated videos/reels.'
        : platform === 'instagram'
        ? 'Instagram requires login or blocks unauthenticated server requests for this post.'
        : 'This content requires authentication, is private/age-restricted, or is DRM-protected.';
    return {
      code: 'RESTRICTED_OR_PRIVATE',
      httpStatus: 403,
      message: `${platformHint} Toolzy does not bypass login walls, privacy settings, or DRM.`,
    };
  }

  if (errText.includes('unsupported url')) {
    return {
      code: 'UNSUPPORTED_PLATFORM',
      httpStatus: 422,
      message: 'This URL format or platform is not supported for automated media extraction.',
    };
  }

  return {
    code: 'UNAVAILABLE',
    httpStatus: 422,
    message:
      'Media details could not be extracted from this URL. The post may be removed, region-locked, or restricted.',
  };
}

async function inspectWithYtDlp(targetUrl, platform) {
  const bin = (await resolveYtDlpBinary()) || 'yt-dlp';
  return new Promise((resolve, reject) => {
    const args = [
      ...getYtDlpJsRuntimeArgs(),
      '--dump-single-json',
      '--no-playlist',
      '--no-warnings',
      '--skip-download',
      '--no-exec',
      '--socket-timeout',
      '15',
      '--',
      targetUrl,
    ];
    execFile(
      bin,
      args,
      { shell: false, timeout: 35_000, maxBuffer: 8 * 1024 * 1024 },
      (err, stdout, stderr) => {
        if (err) {
          const classified = classifyYtDlpError(stderr, err.message, platform);
          return reject(
            Object.assign(new Error(classified.message), {
              code: classified.code,
              httpStatus: classified.httpStatus,
            })
          );
        }

        try {
          const info = JSON.parse(stdout);
          resolve(info);
        } catch {
          reject(
            Object.assign(new Error('Received malformed metadata from extractor.'), {
              code: 'UNAVAILABLE',
              httpStatus: 502,
            })
          );
        }
      }
    );
  });
}

function formatCodecLabel(codec) {
  if (!codec || codec === 'none') return null;
  const c = codec.toLowerCase();
  if (c.startsWith('avc1') || c.includes('h264')) return 'H.264';
  if (c.startsWith('vp09') || c.startsWith('vp9')) return 'VP9';
  if (c.startsWith('av01')) return 'AV1';
  if (c.startsWith('hev1') || c.startsWith('hvc1') || c.includes('hevc')) return 'H.265';
  if (c.startsWith('mp4a')) return 'AAC';
  if (c.includes('opus')) return 'Opus';
  if (c.includes('mp3')) return 'MP3';
  return codec.split('.')[0].toUpperCase();
}

function estimateFormatSize(f, durationSec) {
  if (typeof f?.filesize === 'number' && f.filesize > 0) {
    return { sizeBytes: f.filesize, sizeAccuracy: 'exact' };
  }
  if (typeof f?.filesize_approx === 'number' && f.filesize_approx > 0) {
    return { sizeBytes: f.filesize_approx, sizeAccuracy: 'estimated' };
  }
  if (typeof f?.tbr === 'number' && f.tbr > 0 && typeof durationSec === 'number' && durationSec > 0) {
    return { sizeBytes: Math.round(((f.tbr * 1000) / 8) * durationSec), sizeAccuracy: 'estimated' };
  }
  return { sizeBytes: null, sizeAccuracy: 'unknown' };
}

function getEffectiveTierHeight(f) {
  const w = Number(f?.width || 0);
  const h = Number(f?.height || 0);
  if (w > 0 && h > 0) return Math.min(w, h);
  return h || w || 0;
}

function scoreVideoCandidate(f) {
  let score = 0;
  if (f.ext === 'mp4') score += 50;
  if (f.protocol === 'https' || f.protocol === 'http') score += 30;
  const vc = (f.vcodec || '').toLowerCase();
  if (vc.startsWith('avc1') || vc.includes('h264')) score += 20;
  else if (vc.startsWith('vp09') || vc.startsWith('vp9')) score += 10;
  if (f.acodec && f.acodec !== 'none') score += 100;
  return score;
}

function buildOptionsFromYtDlp(info, sourceUrl, { ffmpegAvailable = false } = {}) {
  const formats = Array.isArray(info.formats) ? info.formats : [];
  const durationSec = typeof info.duration === 'number' && info.duration > 0 ? Math.round(info.duration) : null;
  const options = [];
  const limitations = [];
  const skippedOverLimit = [];
  const skippedFormatIds = new Set();
  const unmergeableHeights = new Set();

  const recordOverLimit = (formatKey, label) => {
    if (skippedFormatIds.has(formatKey)) return;
    skippedFormatIds.add(formatKey);
    skippedOverLimit.push(label);
  };

  const AUDIO_ONLY_EXTS = new Set(['m4a', 'mp3', 'opus', 'ogg', 'aac', 'wav', 'flac', 'oga']);
  const VIDEO_CONTAINER_EXTS = new Set(['mp4', 'webm', 'mov', 'mkv', 'm4v']);

  const isAudioOnlyFormat = (f) =>
    f.vcodec === 'none' || (!f.vcodec && AUDIO_ONLY_EXTS.has((f.ext || '').toLowerCase()) && !f.height);

  const isVideoOnlyFormat = (f) =>
    Boolean(f.vcodec && f.vcodec !== 'none' && f.acodec === 'none');

  const isMuxedVideoFormat = (f) => {
    if (isAudioOnlyFormat(f) || isVideoOnlyFormat(f)) return false;
    const ext = (f.ext || '').toLowerCase();
    if (ext === 'mhtml') return false;
    const hasVideo = (f.vcodec && f.vcodec !== 'none') || VIDEO_CONTAINER_EXTS.has(ext) || Boolean(f.height);
    if (!hasVideo) return false;
    return f.acodec !== 'none';
  };

  const scoreAudio = (f) => {
    let s = 0;
    if (f.protocol === 'https' || f.protocol === 'http') s += 1000;
    const ch = Number(f.audio_channels || 2);
    if (ch <= 2) s += 500;
    if (f.format_id === '140') s += 200;
    s += Math.min(200, Number(f.abr || 0));
    return s;
  };

  const audioM4a = formats
    .filter((f) => f.ext === 'm4a' && isAudioOnlyFormat(f) && f.acodec !== 'none')
    .sort((a, b) => scoreAudio(b) - scoreAudio(a));
  const audioMp3Native = formats
    .filter((f) => f.ext === 'mp3' && isAudioOnlyFormat(f) && f.acodec !== 'none')
    .sort((a, b) => scoreAudio(b) - scoreAudio(a));
  const audioAny = formats
    .filter((f) => isAudioOnlyFormat(f) && f.acodec !== 'none')
    .sort((a, b) => scoreAudio(b) - scoreAudio(a));

  const mergeAudio = audioM4a[0] || audioAny[0] || null;
  const mergeAudioEst = mergeAudio ? estimateFormatSize(mergeAudio, durationSec) : { sizeBytes: null, sizeAccuracy: 'unknown' };

  const muxedVideos = formats
    .filter(isMuxedVideoFormat)
    .sort((a, b) => scoreVideoCandidate(b) - scoreVideoCandidate(a));

  const videoOnlyStreams = formats
    .filter(isVideoOnlyFormat)
    .sort((a, b) => scoreVideoCandidate(b) - scoreVideoCandidate(a));

  const TARGET_TIERS = [
    { key: '360p', min: 300, max: 400 },
    { key: '480p', min: 401, max: 580 },
    { key: '720p', min: 581, max: 800 },
    { key: '1080p', min: 801, max: 1150 },
  ];

  const usedIds = new Set();

  for (const tier of TARGET_TIERS) {
    const muxedInTier = muxedVideos
      .filter((f) => {
        const h = getEffectiveTierHeight(f);
        return h >= tier.min && h <= tier.max;
      })
      .sort((a, b) => scoreVideoCandidate(b) - scoreVideoCandidate(a))[0];

    if (muxedInTier) {
      const est = estimateFormatSize(muxedInTier, durationSec);
      if (est.sizeBytes && est.sizeBytes > MAX_DOWNLOAD_BYTES) {
        recordOverLimit(muxedInTier.format_id, `${tier.key} (${(est.sizeBytes / (1024 * 1024)).toFixed(1)} MB)`);
        continue;
      }
      usedIds.add(muxedInTier.format_id);
      const extUpper = (muxedInTier.ext || 'mp4').toUpperCase();
      const extLower = (muxedInTier.ext || 'mp4').toLowerCase();
      options.push({
        id: `video-${tier.key}`,
        kind: 'video',
        label: `Video ${extUpper} — ${tier.key}`,
        format: extUpper,
        ext: extLower,
        quality: tier.key,
        resolution: tier.key,
        dimensions: muxedInTier.width && muxedInTier.height ? `${muxedInTier.width} × ${muxedInTier.height}` : undefined,
        width: muxedInTier.width || null,
        height: muxedInTier.height || null,
        vcodec: formatCodecLabel(muxedInTier.vcodec),
        acodec: formatCodecLabel(muxedInTier.acodec),
        hasAudio: true,
        requiresMerge: false,
        durationSec,
        sizeBytes: est.sizeBytes,
        sizeAccuracy: est.sizeAccuracy,
        downloadPath: `/api/media/download?url=${encodeURIComponent(sourceUrl)}&preset=video-${tier.key}&formatId=${encodeURIComponent(muxedInTier.format_id)}&ext=${encodeURIComponent(extLower)}`,
      });
      continue;
    }

    const vOnlyInTier = videoOnlyStreams
      .filter((f) => {
        const h = getEffectiveTierHeight(f);
        return h >= tier.min && h <= tier.max;
      })
      .sort((a, b) => scoreVideoCandidate(b) - scoreVideoCandidate(a))[0];

    if (!vOnlyInTier) continue;

    if (!ffmpegAvailable) {
      unmergeableHeights.add(tier.key);
      continue;
    }

    if (!mergeAudio) {
      unmergeableHeights.add(tier.key);
      continue;
    }

    const vEst = estimateFormatSize(vOnlyInTier, durationSec);
    let combinedSize = null;
    let combinedAccuracy = 'unknown';
    if (vEst.sizeBytes && mergeAudioEst.sizeBytes) {
      combinedSize = vEst.sizeBytes + mergeAudioEst.sizeBytes;
      combinedAccuracy = 'estimated';
    } else if (vEst.sizeBytes) {
      combinedSize = vEst.sizeBytes;
      combinedAccuracy = 'estimated';
    }

    if (combinedSize && combinedSize > MAX_DOWNLOAD_BYTES) {
      recordOverLimit(`${vOnlyInTier.format_id}+${mergeAudio.format_id}`, `${tier.key} (~${(combinedSize / (1024 * 1024)).toFixed(1)} MB)`);
      continue;
    }

    const mergeFormatId = `${vOnlyInTier.format_id}+${mergeAudio.format_id}`;
    options.push({
      id: `video-${tier.key}`,
      kind: 'video',
      label: `Video MP4 — ${tier.key}`,
      format: 'MP4',
      ext: 'mp4',
      quality: tier.key,
      resolution: tier.key,
      dimensions: vOnlyInTier.width && vOnlyInTier.height ? `${vOnlyInTier.width} × ${vOnlyInTier.height}` : undefined,
      width: vOnlyInTier.width || null,
      height: vOnlyInTier.height || null,
      vcodec: formatCodecLabel(vOnlyInTier.vcodec),
      acodec: formatCodecLabel(mergeAudio.acodec),
      hasAudio: true,
      requiresMerge: true,
      durationSec,
      sizeBytes: combinedSize,
      sizeAccuracy: combinedAccuracy,
      downloadPath: `/api/media/download?url=${encodeURIComponent(sourceUrl)}&preset=video-${tier.key}&formatId=${encodeURIComponent(mergeFormatId)}&ext=mp4`,
    });
  }

  // Fallback for unlabelled muxed formats (e.g., Facebook sd/hd with unknown height) or non-standard heights (e.g., 240p/540p)
  if (!options.some((o) => o.kind === 'video')) {
    const pushMuxedFallback = (f, qualityLabel, idSuffix, presetName) => {
      const est = estimateFormatSize(f, durationSec);
      if (est.sizeBytes && est.sizeBytes > MAX_DOWNLOAD_BYTES) {
        recordOverLimit(f.format_id, `${qualityLabel} (${(est.sizeBytes / (1024 * 1024)).toFixed(1)} MB)`);
        return;
      }
      const extUpper = (f.ext || 'mp4').toUpperCase();
      const extLower = (f.ext || 'mp4').toLowerCase();
      options.push({
        id: `video-${idSuffix}`,
        kind: 'video',
        label: `Video ${extUpper} — ${qualityLabel}`,
        format: extUpper,
        ext: extLower,
        quality: qualityLabel,
        resolution: qualityLabel,
        dimensions: f.width && f.height ? `${f.width} × ${f.height}` : undefined,
        width: f.width || null,
        height: f.height || null,
        vcodec: formatCodecLabel(f.vcodec),
        acodec: formatCodecLabel(f.acodec),
        hasAudio: true,
        requiresMerge: false,
        durationSec,
        sizeBytes: est.sizeBytes,
        sizeAccuracy: est.sizeAccuracy,
        downloadPath: `/api/media/download?url=${encodeURIComponent(sourceUrl)}&preset=${presetName}&formatId=${encodeURIComponent(f.format_id)}&ext=${encodeURIComponent(extLower)}`,
      });
    };

    const hdByLabel = muxedVideos.find((f) => /\bhd\b|high/i.test(String(f.format_id || '')));
    const sdByLabel = muxedVideos.find((f) => /\bsd\b|low/i.test(String(f.format_id || '')));

    if (hdByLabel || sdByLabel) {
      if (sdByLabel) pushMuxedFallback(sdByLabel, 'SD', 'sd', 'video-sd');
      if (hdByLabel && hdByLabel.format_id !== sdByLabel?.format_id) {
        pushMuxedFallback(hdByLabel, 'HD', 'hd', 'video-hd');
      }
    } else if (muxedVideos.length > 0) {
      for (const f of muxedVideos.slice(0, 2)) {
        const h = getEffectiveTierHeight(f);
        const resLabel = h ? `${h}p` : 'Standard';
        const suffix = h ? `${h}p` : (f.format_id || 'standard').replace(/[^a-z0-9_-]/gi, '').toLowerCase() || 'standard';
        if (!options.some((o) => o.id === `video-${suffix}`)) {
          pushMuxedFallback(f, resLabel, suffix, 'video-hd');
        }
      }
    } else if (info.vcodec !== 'none' && info.acodec !== 'none' && VIDEO_CONTAINER_EXTS.has((info.ext || '').toLowerCase())) {
      const est = estimateFormatSize(info, durationSec);
      if (est.sizeBytes && est.sizeBytes > MAX_DOWNLOAD_BYTES) {
        recordOverLimit('original', `Original Video (${(est.sizeBytes / (1024 * 1024)).toFixed(1)} MB)`);
      } else {
        const h = getEffectiveTierHeight(info);
        const resLabel = h ? `${h}p` : 'Standard';
        const extUpper = info.ext.toUpperCase();
        const extLower = info.ext.toLowerCase();
        options.push({
          id: 'video-original',
          kind: 'video',
          label: `Video ${extUpper} — ${resLabel}`,
          format: extUpper,
          ext: extLower,
          quality: resLabel,
          resolution: resLabel,
          vcodec: formatCodecLabel(info.vcodec),
          acodec: formatCodecLabel(info.acodec),
          hasAudio: true,
          requiresMerge: false,
          durationSec,
          sizeBytes: est.sizeBytes,
          sizeAccuracy: est.sizeAccuracy,
          downloadPath: `/api/media/download?url=${encodeURIComponent(sourceUrl)}&preset=video-hd&ext=${encodeURIComponent(extLower)}`,
        });
      }
    } else if (videoOnlyStreams.length > 0 && !ffmpegAvailable) {
      unmergeableHeights.add('Video streams');
    }
  }

  // Audio options (genuine formats only — never label M4A as MP3 unless native MP3 or FFmpeg conversion)
  if (audioMp3Native[0]) {
    const f = audioMp3Native[0];
    const est = estimateFormatSize(f, durationSec);
    if (!est.sizeBytes || est.sizeBytes <= MAX_DOWNLOAD_BYTES) {
      options.push({
        id: 'audio-mp3',
        kind: 'audio',
        label: 'Audio MP3 (Original)',
        format: 'MP3',
        ext: 'mp3',
        quality: f.abr ? `${Math.round(f.abr)} kbps` : 'Original MP3',
        bitrateKbps: f.abr ? Math.round(f.abr) : null,
        acodec: 'MP3',
        durationSec,
        sizeBytes: est.sizeBytes,
        sizeAccuracy: est.sizeAccuracy,
        downloadPath: `/api/media/download?url=${encodeURIComponent(sourceUrl)}&preset=audio-original&formatId=${encodeURIComponent(f.format_id)}&ext=mp3`,
      });
    }
  }

  if (audioM4a[0]) {
    const f = audioM4a[0];
    const est = estimateFormatSize(f, durationSec);
    if (!est.sizeBytes || est.sizeBytes <= MAX_DOWNLOAD_BYTES) {
      options.push({
        id: 'audio-m4a',
        kind: 'audio',
        label: 'Audio M4A (AAC)',
        format: 'M4A',
        ext: 'm4a',
        quality: f.abr ? `${Math.round(f.abr)} kbps` : 'AAC Audio',
        bitrateKbps: f.abr ? Math.round(f.abr) : null,
        acodec: formatCodecLabel(f.acodec) || 'AAC',
        durationSec,
        sizeBytes: est.sizeBytes,
        sizeAccuracy: est.sizeAccuracy,
        downloadPath: `/api/media/download?url=${encodeURIComponent(sourceUrl)}&preset=audio-m4a&formatId=${encodeURIComponent(f.format_id)}&ext=m4a`,
      });
    }
  }

  const otherAudio = audioAny.find((f) => f.ext !== 'm4a' && f.ext !== 'mp3');
  if (otherAudio) {
    const est = estimateFormatSize(otherAudio, durationSec);
    if (!est.sizeBytes || est.sizeBytes <= MAX_DOWNLOAD_BYTES) {
      const extUpper = (otherAudio.ext || 'audio').toUpperCase();
      const extLower = (otherAudio.ext || 'webm').toLowerCase();
      options.push({
        id: 'audio-original',
        kind: 'audio',
        label: `Audio ${extUpper} (Original)`,
        format: extUpper,
        ext: extLower,
        quality: otherAudio.abr ? `${Math.round(otherAudio.abr)} kbps` : 'Original Audio',
        bitrateKbps: otherAudio.abr ? Math.round(otherAudio.abr) : null,
        acodec: formatCodecLabel(otherAudio.acodec),
        durationSec,
        sizeBytes: est.sizeBytes,
        sizeAccuracy: est.sizeAccuracy,
        downloadPath: `/api/media/download?url=${encodeURIComponent(sourceUrl)}&preset=audio-original&formatId=${encodeURIComponent(otherAudio.format_id)}&ext=${encodeURIComponent(extLower)}`,
      });
    }
  }

  // Converted MP3 option ONLY when FFmpeg is actually installed and no native MP3 was already added
  if (ffmpegAvailable && !audioMp3Native[0] && (audioAny[0] || (info.acodec && info.acodec !== 'none'))) {
    const baseAudio = audioM4a[0] || audioAny[0];
    const est = baseAudio ? estimateFormatSize(baseAudio, durationSec) : { sizeBytes: null, sizeAccuracy: 'unknown' };
    if (!est.sizeBytes || est.sizeBytes <= MAX_DOWNLOAD_BYTES) {
      options.push({
        id: 'audio-mp3-converted',
        kind: 'audio',
        label: 'Audio MP3 (FFmpeg Converted)',
        format: 'MP3',
        ext: 'mp3',
        quality: 'High Quality MP3',
        bitrateKbps: baseAudio?.abr ? Math.round(baseAudio.abr) : null,
        acodec: 'MP3',
        requiresMerge: true,
        durationSec,
        sizeBytes: est.sizeBytes,
        sizeAccuracy: est.sizeBytes ? 'estimated' : 'unknown',
        downloadPath: `/api/media/download?url=${encodeURIComponent(sourceUrl)}&preset=audio-mp3&ext=mp3`,
      });
    }
  }

  if (unmergeableHeights.size > 0) {
    const list = Array.from(unmergeableHeights).join(', ');
    limitations.push(
      `${list} on this source are separate video-only streams. Merging them with audio requires FFmpeg on the backend server.`
    );
  }
  if (skippedOverLimit.length > 0) {
    limitations.push(
      `Excluded because file size exceeds the ${MAX_DOWNLOAD_MB} MB limit: ${skippedOverLimit.join(', ')}.`
    );
  }
  if (!ffmpegAvailable && !audioMp3Native[0] && audioAny.length > 0) {
    limitations.push(
      'Native M4A/WebM audio is available directly; MP3 transcoding requires FFmpeg on the server.'
    );
  }

  return { options, limitations, skippedOverLimit };
}

function parseImageDimensions(buf, contentType) {
  if (!buf || buf.length < 10) return null;
  const ct = (contentType || '').toLowerCase();

  // PNG: 89 50 4E 47 0D 0A 1A 0A, IHDR width/height at offset 16..24
  if (buf.length >= 24 && buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) {
    return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20), format: 'PNG', ext: 'png' };
  }

  // GIF: GIF87a / GIF89a
  if (buf.length >= 10 && buf[0] === 0x47 && buf[1] === 0x49 && buf[2] === 0x46) {
    return { width: buf.readUInt16LE(6), height: buf.readUInt16LE(8), format: 'GIF', ext: 'gif' };
  }

  // WebP: RIFF....WEBP
  if (
    buf.length >= 30 &&
    buf.toString('ascii', 0, 4) === 'RIFF' &&
    buf.toString('ascii', 8, 12) === 'WEBP'
  ) {
    const chunk = buf.toString('ascii', 12, 16);
    if (chunk === 'VP8X' && buf.length >= 30) {
      const w = 1 + (buf[24] | (buf[25] << 8) | (buf[26] << 16));
      const h = 1 + (buf[27] | (buf[28] << 8) | (buf[29] << 16));
      return { width: w, height: h, format: 'WEBP', ext: 'webp' };
    }
    if (chunk === 'VP8 ' && buf.length >= 30) {
      const w = buf.readUInt16LE(26) & 0x3fff;
      const h = buf.readUInt16LE(28) & 0x3fff;
      return { width: w, height: h, format: 'WEBP', ext: 'webp' };
    }
    if (chunk === 'VP8L' && buf.length >= 25) {
      const bits = buf.readUInt32LE(21);
      const w = (bits & 0x3fff) + 1;
      const h = ((bits >> 14) & 0x3fff) + 1;
      return { width: w, height: h, format: 'WEBP', ext: 'webp' };
    }
  }

  // JPEG: FF D8
  if (buf[0] === 0xff && buf[1] === 0xd8) {
    let i = 2;
    while (i + 9 < buf.length) {
      if (buf[i] !== 0xff) {
        i += 1;
        continue;
      }
      const marker = buf[i + 1];
      if (marker === 0xd8 || marker === 0xd9 || (marker >= 0xd0 && marker <= 0xd7) || marker === 0x01) {
        i += 2;
        continue;
      }
      if (i + 3 >= buf.length) break;
      const segLen = buf.readUInt16BE(i + 2);
      if (segLen < 2) break;
      if ((marker >= 0xc0 && marker <= 0xc3) || (marker >= 0xc5 && marker <= 0xc7) || (marker >= 0xc9 && marker <= 0xcb)) {
        if (i + 8 < buf.length) {
          const height = buf.readUInt16BE(i + 5);
          const width = buf.readUInt16BE(i + 7);
          return { width, height, format: 'JPG', ext: 'jpg' };
        }
      }
      i += 2 + segLen;
    }
    return { width: null, height: null, format: 'JPG', ext: 'jpg' };
  }

  if (ct.includes('png')) return { width: null, height: null, format: 'PNG', ext: 'png' };
  if (ct.includes('webp')) return { width: null, height: null, format: 'WEBP', ext: 'webp' };
  if (ct.includes('gif')) return { width: null, height: null, format: 'GIF', ext: 'gif' };
  if (ct.includes('jpeg') || ct.includes('jpg')) return { width: null, height: null, format: 'JPG', ext: 'jpg' };
  return null;
}

async function probeRemoteImage(imageUrl, timeoutMs = 8_000) {
  try {
    const { response, finalUrl } = await safeFetchWithRedirects(imageUrl, {
      method: 'GET',
      accept: 'image/avif,image/webp,image/png,image/jpeg,image/*,*/*;q=0.8',
      timeoutMs,
    });
    if (!response.ok || !response.body) return null;

    const ct = (response.headers.get('content-type') || '').toLowerCase();
    if (!ct.startsWith('image/')) return null;

    const headerLen = Number(response.headers.get('content-length') || 0) || null;
    if (headerLen && headerLen > MAX_DOWNLOAD_BYTES) {
      await response.body.cancel();
      return { overLimit: true, sizeBytes: headerLen };
    }

    const reader = response.body.getReader();
    const chunks = [];
    let total = 0;
    let parsed = null;
    const maxProbeBytes = headerLen ? 262_144 : MAX_THUMB_BYTES;

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      chunks.push(value);
      total += value.byteLength;
      const combined = Buffer.concat(chunks);
      parsed = parseImageDimensions(combined, ct);
      if (headerLen && parsed && parsed.width && parsed.height) {
        await reader.cancel();
        break;
      }
      if (total >= maxProbeBytes) {
        await reader.cancel();
        break;
      }
    }

    const finalBuf = Buffer.concat(chunks);
    if (!parsed) parsed = parseImageDimensions(finalBuf, ct);
    const exactSize = headerLen || (total < maxProbeBytes ? total : null);

    const rawExt = ct.split('/')[1]?.split(';')[0]?.toLowerCase() || 'jpg';
    const normExt = parsed?.ext || (rawExt === 'jpeg' ? 'jpg' : rawExt);
    const normFormat = parsed?.format || normExt.toUpperCase();

    return {
      overLimit: false,
      finalUrl,
      width: parsed?.width || null,
      height: parsed?.height || null,
      format: normFormat,
      ext: normExt,
      sizeBytes: exactSize,
      sizeAccuracy: exactSize ? 'exact' : 'unknown',
    };
  } catch {
    return null;
  }
}

function classifyMediaContentType(ct, urlStr) {
  const lowerCt = (ct || '').toLowerCase();
  if (lowerCt.startsWith('video/')) return 'video';
  if (lowerCt.startsWith('audio/') || lowerCt.startsWith('application/ogg')) return 'audio';
  if (lowerCt.startsWith('image/')) return 'image';
  if (lowerCt === 'application/octet-stream' && urlStr) {
    if (/\.(mp4|webm|mov)(\?|$)/i.test(urlStr)) return 'video';
    if (/\.(mp3|m4a|ogg|wav|opus)(\?|$)/i.test(urlStr)) return 'audio';
    if (/\.(jpg|jpeg|png|webp|gif)(\?|$)/i.test(urlStr)) return 'image';
  }
  return null;
}

async function buildDirectOptionFromMeta(urlStr, kind, ct, lenHeader) {
  if (lenHeader && lenHeader > MAX_DOWNLOAD_BYTES) {
    return { overLimit: true, sizeBytes: lenHeader };
  }
  if (kind === 'image') {
    const probed = await probeRemoteImage(urlStr);
    if (probed?.overLimit) {
      return { overLimit: true, sizeBytes: probed.sizeBytes };
    }
    if (probed) {
      return {
        overLimit: false,
        option: {
          id: 'image-original',
          kind: 'image',
          label: `Original Image (${probed.format})`,
          format: probed.format,
          ext: probed.ext,
          quality: probed.width && probed.height ? `${probed.width} × ${probed.height}` : 'Original',
          dimensions: probed.width && probed.height ? `${probed.width} × ${probed.height}` : undefined,
          width: probed.width,
          height: probed.height,
          sizeBytes: probed.sizeBytes,
          sizeAccuracy: probed.sizeAccuracy,
          downloadPath: `/api/media/download?url=${encodeURIComponent(probed.finalUrl || urlStr)}&preset=direct-image`,
        },
        resolvedUrl: probed.finalUrl || urlStr,
      };
    }
  }

  const rawExt = ct.split('/')[1]?.split(';')[0]?.toLowerCase() || (kind === 'video' ? 'mp4' : kind === 'audio' ? 'mp3' : 'jpg');
  const extLower = rawExt === 'jpeg' ? 'jpg' : rawExt === 'mpeg' ? 'mp3' : rawExt;
  const extUpper = extLower.toUpperCase();
  return {
    overLimit: false,
    option: {
      id: `direct-${kind}`,
      kind,
      label: `${kind === 'video' ? 'Video' : kind === 'audio' ? 'Audio' : 'Original Image'} (${extUpper})`,
      format: extUpper,
      ext: extLower,
      quality: 'Original',
      hasAudio: kind === 'video' ? true : undefined,
      sizeBytes: lenHeader || null,
      sizeAccuracy: lenHeader ? 'exact' : 'unknown',
      downloadPath: `/api/media/download?url=${encodeURIComponent(urlStr)}&preset=${kind === 'image' ? 'direct-image' : 'direct'}`,
    },
    resolvedUrl: urlStr,
  };
}

async function inspectDirectOrOpenGraph(targetUrl) {
  // First try HEAD to detect direct media files
  let headRes = null;
  let headFinalUrl = targetUrl;
  try {
    const { response, finalUrl } = await safeFetchWithRedirects(targetUrl, { method: 'HEAD', timeoutMs: 10_000 });
    headRes = response;
    headFinalUrl = finalUrl;
  } catch {
    headRes = null;
  }

  if (headRes && headRes.ok) {
    const ct = (headRes.headers.get('content-type') || '').toLowerCase();
    const lenHeader = Number(headRes.headers.get('content-length') || 0) || null;
    const kind = classifyMediaContentType(ct, headFinalUrl);
    if (kind) {
      const built = await buildDirectOptionFromMeta(headFinalUrl, kind, ct, lenHeader);
      const fileTitle = sanitizeFilename(path.basename(new URL(headFinalUrl).pathname) || 'Direct Media');
      if (built.overLimit) {
        return {
          title: fileTitle,
          thumbnail: kind === 'image' ? headFinalUrl : null,
          duration: null,
          author: new URL(headFinalUrl).hostname,
          options: [],
          overLimitBytes: built.sizeBytes,
          limitations: [`File size (${(built.sizeBytes / (1024 * 1024)).toFixed(1)} MB) exceeds the ${MAX_DOWNLOAD_MB} MB limit.`],
        };
      }
      return {
        title: fileTitle,
        thumbnail: kind === 'image' ? built.resolvedUrl : null,
        duration: null,
        author: new URL(headFinalUrl).hostname,
        options: [built.option],
        limitations: [],
      };
    }
  }

  // Fallback: inspect public HTML OpenGraph tags or direct GET media (for servers that reject HEAD)
  const { response, finalUrl } = await safeFetchWithRedirects(targetUrl, {
    method: 'GET',
    accept: 'text/html,application/xhtml+xml,image/*,video/*,audio/*',
    timeoutMs: 12_000,
  });

  if (!response.ok) {
    return null;
  }

  const contentType = (response.headers.get('content-type') || '').toLowerCase();
  const directKind = classifyMediaContentType(contentType, finalUrl);
  if (directKind) {
    const kind = directKind;
    const lenHeader = Number(response.headers.get('content-length') || 0) || null;
    if (response.body) {
      await response.body.cancel().catch(() => {});
    }
    const built = await buildDirectOptionFromMeta(finalUrl, kind, contentType, lenHeader);
    const fileTitle = sanitizeFilename(path.basename(new URL(finalUrl).pathname) || 'Direct Media');
    if (built.overLimit) {
      return {
        title: fileTitle,
        thumbnail: kind === 'image' ? finalUrl : null,
        duration: null,
        author: new URL(finalUrl).hostname,
        options: [],
        overLimitBytes: built.sizeBytes,
        limitations: [`File size (${(built.sizeBytes / (1024 * 1024)).toFixed(1)} MB) exceeds the ${MAX_DOWNLOAD_MB} MB limit.`],
      };
    }
    return {
      title: fileTitle,
      thumbnail: kind === 'image' ? built.resolvedUrl : null,
      duration: null,
      author: new URL(finalUrl).hostname,
      options: [built.option],
      limitations: [],
    };
  }

  if (!contentType.includes('text/html')) {
    return null;
  }

  const reader = response.body?.getReader();
  if (!reader) return null;
  const chunks = [];
  let total = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > MAX_HTML_BYTES) {
      await reader.cancel();
      break;
    }
    chunks.push(value);
  }
  const html = Buffer.concat(chunks).toString('utf8');
  const metas = extractMetaTags(html);

  const options = [];
  const limitations = [];

  if (metas['og:video:secure_url'] || metas['og:video']) {
    const videoUrl = metas['og:video:secure_url'] || metas['og:video'];
    try {
      const resolvedVideo = new URL(videoUrl, finalUrl).toString();
      await validateExternalUrl(resolvedVideo);
      if (/\.(mp4|webm|mov)(\?|$)/i.test(resolvedVideo)) {
        let vLen = null;
        try {
          const headV = await safeFetchWithRedirects(resolvedVideo, { method: 'HEAD', timeoutMs: 6_000 });
          vLen = Number(headV.response.headers.get('content-length') || 0) || null;
        } catch {
          vLen = null;
        }
        if (vLen && vLen > MAX_DOWNLOAD_BYTES) {
          limitations.push(`Public video (${(vLen / (1024 * 1024)).toFixed(1)} MB) exceeds the ${MAX_DOWNLOAD_MB} MB limit.`);
        } else {
          const extLower = resolvedVideo.toLowerCase().includes('.webm') ? 'webm' : 'mp4';
          options.push({
            id: 'og-video',
            kind: 'video',
            label: `Video ${extLower.toUpperCase()} (Public Stream)`,
            format: extLower.toUpperCase(),
            ext: extLower,
            quality: 'Standard',
            hasAudio: true,
            sizeBytes: vLen,
            sizeAccuracy: vLen ? 'exact' : 'unknown',
            downloadPath: `/api/media/download?url=${encodeURIComponent(resolvedVideo)}&preset=direct`,
          });
        }
      }
    } catch {
      // Ignore unsafe URL
    }
  }

  if (metas['og:audio']) {
    const audioUrl = metas['og:audio'];
    try {
      const resolvedAudio = new URL(audioUrl, finalUrl).toString();
      await validateExternalUrl(resolvedAudio);
      if (/\.(mp3|m4a|wav|ogg)(\?|$)/i.test(resolvedAudio)) {
        const extMatch = resolvedAudio.toLowerCase().match(/\.(mp3|m4a|wav|ogg)(\?|$)/);
        const extLower = extMatch ? extMatch[1] : 'mp3';
        options.push({
          id: 'og-audio',
          kind: 'audio',
          label: `Audio ${extLower.toUpperCase()}`,
          format: extLower.toUpperCase(),
          ext: extLower,
          quality: 'Original',
          sizeBytes: null,
          sizeAccuracy: 'unknown',
          downloadPath: `/api/media/download?url=${encodeURIComponent(resolvedAudio)}&preset=direct`,
        });
      }
    } catch {
      // Ignore unsafe URL
    }
  }

  let thumbUrl = metas['og:image:secure_url'] || metas['og:image'] || null;
  if (thumbUrl) {
    try {
      const resolvedThumb = new URL(thumbUrl, finalUrl).toString();
      await validateExternalUrl(resolvedThumb);
      thumbUrl = resolvedThumb;
      const probed = await probeRemoteImage(resolvedThumb);
      if (probed?.overLimit) {
        limitations.push(`Image (${(probed.sizeBytes / (1024 * 1024)).toFixed(1)} MB) exceeds the ${MAX_DOWNLOAD_MB} MB limit.`);
      } else if (probed) {
        options.push({
          id: 'og-image',
          kind: 'image',
          label: `Image (${probed.format})`,
          format: probed.format,
          ext: probed.ext,
          quality: probed.width && probed.height ? `${probed.width} × ${probed.height}` : 'Original',
          dimensions: probed.width && probed.height ? `${probed.width} × ${probed.height}` : undefined,
          width: probed.width,
          height: probed.height,
          sizeBytes: probed.sizeBytes,
          sizeAccuracy: probed.sizeAccuracy,
          downloadPath: `/api/media/download?url=${encodeURIComponent(probed.finalUrl || resolvedThumb)}&preset=direct-image`,
        });
      }
    } catch {
      thumbUrl = null;
    }
  }

  if (options.length === 0 && !metas['og:title']) return null;

  return {
    title: sanitizeFilename(metas['og:title'] || 'Public Media Item'),
    thumbnail: thumbUrl,
    duration: null,
    author: metas['og:site_name'] || new URL(finalUrl).hostname,
    options,
    limitations,
  };
}

function setSecurityHeaders(req, res) {
  const origin = req.headers.origin || '';
  if (ALLOWED_ORIGINS.includes(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
  } else if (/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
  }
  res.setHeader('Vary', 'Origin');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Access-Control-Expose-Headers', 'Content-Disposition, Content-Length');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'no-referrer');
}

function sendJson(res, status, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
  });
  res.end(body);
}

async function readJsonBody(req, limitBytes = 16_384) {
  return new Promise((resolve, reject) => {
    let total = 0;
    const chunks = [];
    req.on('data', (chunk) => {
      total += chunk.length;
      if (total > limitBytes) {
        reject(new Error('Request payload too large.'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      try {
        const raw = Buffer.concat(chunks).toString('utf8');
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        reject(new Error('Invalid JSON payload.'));
      }
    });
    req.on('error', () => reject(new Error('Failed to read request body.')));
  });
}

function getClientIp(req) {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.trim()) {
    return forwarded.split(',')[0].trim();
  }
  return req.socket.remoteAddress || 'unknown';
}

async function handleInspect(req, res) {
  const ip = getClientIp(req);
  if (!checkRateLimit(ip, 'inspect', 25, 60_000)) {
    return sendJson(res, 429, {
      ok: false,
      code: 'RATE_LIMITED',
      message: 'Too many requests. Please wait a minute before checking another link.',
    });
  }

  let body;
  try {
    body = await readJsonBody(req);
  } catch (err) {
    return sendJson(res, 400, { ok: false, code: 'BAD_REQUEST', message: err.message });
  }

  let validUrl;
  try {
    validUrl = await validateExternalUrl(body.url);
  } catch (err) {
    return sendJson(res, err.httpStatus || 400, {
      ok: false,
      code: err.code || 'INVALID_URL',
      message: err.message,
    });
  }

  const normalizedUrl = validUrl.toString();
  const platform = detectPlatform(normalizedUrl);
  const [ytdlpBin, ffmpegBin] = await Promise.all([resolveYtDlpBinary(), resolveFfmpegBinary()]);
  const ytdlpReady = Boolean(ytdlpBin);
  const ffmpegAvailable = Boolean(ffmpegBin);

  try {
    // 1. Direct media or non-extractor URLs first
    const directExt = /\.(mp4|webm|mov|mp3|wav|ogg|m4a|jpg|jpeg|png|webp|gif)(\?|$)/i.test(normalizedUrl);
    if (directExt || !ytdlpReady || platform === 'other') {
      const directOrOg = await inspectDirectOrOpenGraph(normalizedUrl).catch(() => null);
      if (directOrOg && (directOrOg.options.length > 0 || directOrOg.overLimitBytes)) {
        const downloadAvailable = directOrOg.options.length > 0;
        const statusCode = downloadAvailable
          ? 'DOWNLOAD_FORMATS_AVAILABLE'
          : directOrOg.overLimitBytes
          ? 'SIZE_LIMIT_EXCEEDED'
          : 'DOWNLOAD_UNAVAILABLE';
        return sendJson(res, 200, {
          ok: true,
          downloadAvailable,
          statusCode,
          unavailableReason: downloadAvailable
            ? null
            : directOrOg.limitations?.[0] || 'No downloadable formats are available within server limits.',
          platform,
          officialUrl: normalizedUrl,
          ytdlpAvailable: ytdlpReady,
          ffmpegAvailable,
          maxDownloadMb: MAX_DOWNLOAD_MB,
          ...directOrOg,
          thumbnailProxy: directOrOg.thumbnail
            ? `/api/media/thumbnail?url=${encodeURIComponent(directOrOg.thumbnail)}`
            : null,
        });
      }
    }

    if (!ytdlpReady) {
      return sendJson(res, 503, {
        ok: false,
        code: 'YTDLP_MISSING',
        platform,
        officialUrl: normalizedUrl,
        ytdlpAvailable: false,
        ffmpegAvailable,
        maxDownloadMb: MAX_DOWNLOAD_MB,
        message:
          'yt-dlp is not installed on the backend server. Install yt-dlp to inspect public platform links, or paste a direct media/image link.',
      });
    }

    let info;
    try {
      info = await inspectWithYtDlp(normalizedUrl, platform);
    } catch (ytErr) {
      // Fallback to OpenGraph if yt-dlp says unsupported (e.g. Pinterest/direct image page)
      if (ytErr.code === 'UNSUPPORTED_PLATFORM' || platform === 'pinterest') {
        const ogFallback = await inspectDirectOrOpenGraph(normalizedUrl).catch(() => null);
        if (ogFallback && ogFallback.options.length > 0) {
          return sendJson(res, 200, {
            ok: true,
            downloadAvailable: true,
            statusCode: 'DOWNLOAD_FORMATS_AVAILABLE',
            unavailableReason: null,
            platform,
            officialUrl: normalizedUrl,
            ytdlpAvailable: true,
            ffmpegAvailable,
            maxDownloadMb: MAX_DOWNLOAD_MB,
            ...ogFallback,
            thumbnailProxy: ogFallback.thumbnail
              ? `/api/media/thumbnail?url=${encodeURIComponent(ogFallback.thumbnail)}`
              : null,
          });
        }
      }
      throw ytErr;
    }

    const { options, limitations, skippedOverLimit } = buildOptionsFromYtDlp(info, normalizedUrl, {
      ffmpegAvailable,
    });

    const thumb = info.thumbnail || null;
    if (thumb) {
      try {
        await validateExternalUrl(thumb);
        const probedThumb = await probeRemoteImage(thumb, 6_000);
        if (probedThumb && !probedThumb.overLimit) {
          options.push({
            id: 'image-thumb',
            kind: 'image',
            label: `Video Cover Image (${probedThumb.format})`,
            format: probedThumb.format,
            ext: probedThumb.ext,
            quality:
              probedThumb.width && probedThumb.height
                ? `${probedThumb.width} × ${probedThumb.height}`
                : 'Cover Image',
            dimensions:
              probedThumb.width && probedThumb.height
                ? `${probedThumb.width} × ${probedThumb.height}`
                : undefined,
            width: probedThumb.width,
            height: probedThumb.height,
            sizeBytes: probedThumb.sizeBytes,
            sizeAccuracy: probedThumb.sizeAccuracy,
            downloadPath: `/api/media/download?url=${encodeURIComponent(probedThumb.finalUrl || thumb)}&preset=direct-image`,
          });
        } else if (!probedThumb) {
          options.push({
            id: 'image-thumb',
            kind: 'image',
            label: 'Video Cover Image (JPG)',
            format: 'JPG',
            ext: 'jpg',
            quality: 'Cover Image',
            sizeBytes: null,
            sizeAccuracy: 'unknown',
            downloadPath: `/api/media/download?url=${encodeURIComponent(thumb)}&preset=direct-image`,
          });
        }
      } catch {
        // Ignore unsafe thumbnail URL
      }
    }

    const mediaOptions = options.filter((o) => o.kind !== 'image');
    const downloadAvailable = options.length > 0;
    const onlyThumbOverLimit = mediaOptions.length === 0 && skippedOverLimit.length > 0;
    const statusCode = !downloadAvailable
      ? skippedOverLimit.length > 0
        ? 'SIZE_LIMIT_EXCEEDED'
        : 'DOWNLOAD_UNAVAILABLE'
      : 'DOWNLOAD_FORMATS_AVAILABLE';

    let unavailableReason = null;
    if (!downloadAvailable) {
      unavailableReason =
        limitations[0] ||
        'Metadata was retrieved, but no downloadable formats were exposed under public access rules.';
    } else if (onlyThumbOverLimit) {
      unavailableReason = `All video/audio streams exceed the ${MAX_DOWNLOAD_MB} MB limit (${skippedOverLimit.join(', ')}). Only the cover image is within limit.`;
    }

    return sendJson(res, 200, {
      ok: true,
      downloadAvailable,
      statusCode,
      unavailableReason,
      limitations,
      platform,
      officialUrl: info.webpage_url || normalizedUrl,
      ytdlpAvailable: true,
      ffmpegAvailable,
      maxDownloadMb: MAX_DOWNLOAD_MB,
      title: sanitizeFilename(info.title || 'Media Download'),
      thumbnail: thumb,
      thumbnailProxy: thumb ? `/api/media/thumbnail?url=${encodeURIComponent(thumb)}` : null,
      duration: typeof info.duration === 'number' ? Math.round(info.duration) : null,
      author: info.uploader || info.channel || validUrl.hostname,
      options,
    });
  } catch (err) {
    return sendJson(res, err.httpStatus || (err.code === 'RESTRICTED_OR_PRIVATE' ? 403 : 422), {
      ok: false,
      code: err.code || 'UNAVAILABLE',
      platform,
      officialUrl: normalizedUrl,
      ytdlpAvailable: ytdlpReady,
      ffmpegAvailable,
      maxDownloadMb: MAX_DOWNLOAD_MB,
      message: err.message || 'Unable to process this URL right now.',
    });
  }
}

async function handleThumbnail(req, res, urlObj) {
  const target = urlObj.searchParams.get('url');
  if (!target) {
    res.writeHead(400);
    return res.end('Missing url');
  }

  try {
    const { response } = await safeFetchWithRedirects(target, {
      method: 'GET',
      accept: 'image/*',
      timeoutMs: 10_000,
    });
    if (!response.ok) {
      res.writeHead(404);
      return res.end('Thumbnail unavailable');
    }
    const ct = (response.headers.get('content-type') || '').toLowerCase();
    if (!ct.startsWith('image/')) {
      res.writeHead(415);
      return res.end('Not an image');
    }
    const len = Number(response.headers.get('content-length') || 0);
    if (len > MAX_THUMB_BYTES) {
      res.writeHead(413);
      return res.end('Thumbnail too large');
    }

    const buf = Buffer.from(await response.arrayBuffer());
    if (buf.byteLength > MAX_THUMB_BYTES) {
      res.writeHead(413);
      return res.end('Thumbnail too large');
    }
    res.writeHead(200, {
      'Content-Type': ct,
      'Content-Length': buf.byteLength,
      'Cache-Control': 'public, max-age=600',
    });
    return res.end(buf);
  } catch {
    res.writeHead(400);
    return res.end('Invalid thumbnail URL');
  }
}

function resolveContentTypeForExt(ext, isAudio) {
  const e = (ext || '').toLowerCase();
  if (e === 'mp3') return 'audio/mpeg';
  if (e === 'm4a') return 'audio/mp4';
  if (e === 'ogg' || e === 'opus') return 'audio/ogg';
  if (e === 'wav') return 'audio/wav';
  if (e === 'webm') return isAudio ? 'audio/webm' : 'video/webm';
  if (e === 'mp4') return isAudio ? 'audio/mp4' : 'video/mp4';
  return isAudio ? 'audio/mp4' : 'video/mp4';
}

async function handleDownload(req, res, urlObj) {
  const ip = getClientIp(req);
  if (!checkRateLimit(ip, 'download', 15, 60_000)) {
    return sendJson(res, 429, {
      ok: false,
      code: 'RATE_LIMITED',
      message: 'Download rate limit reached. Please wait a minute.',
    });
  }

  const rawUrl = urlObj.searchParams.get('url') || '';
  const preset = urlObj.searchParams.get('preset') || 'video-hd';
  const rawFormatId = urlObj.searchParams.get('formatId') || '';
  const rawExt = urlObj.searchParams.get('ext') || '';

  const formatId = /^[a-zA-Z0-9._+-]{1,40}$/.test(rawFormatId) ? rawFormatId : '';
  const safeExtParam = /^[a-z0-9]{2,5}$/.test(rawExt.toLowerCase()) ? rawExt.toLowerCase() : '';

  let validUrl;
  try {
    validUrl = await validateExternalUrl(rawUrl);
  } catch (err) {
    return sendJson(res, 400, { ok: false, code: 'INVALID_URL', message: err.message });
  }

  const targetUrl = validUrl.toString();
  const platform = detectPlatform(targetUrl);

  // Direct stream path for direct media URLs or thumbnails
  if (preset === 'direct' || preset === 'direct-image') {
    try {
      const { response, finalUrl } = await safeFetchWithRedirects(targetUrl, {
        method: 'GET',
        timeoutMs: 30_000,
      });
      if (!response.ok || !response.body) {
        return sendJson(res, 502, { ok: false, code: 'NETWORK_ERROR', message: 'Upstream media returned an error.' });
      }
      const ct = (response.headers.get('content-type') || 'application/octet-stream').toLowerCase();
      if (!classifyMediaContentType(ct, finalUrl)) {
        return sendJson(res, 415, { ok: false, code: 'UNSUPPORTED_FORMAT', message: 'Target URL did not return a media file.' });
      }

      const contentLen = Number(response.headers.get('content-length') || 0);
      if (contentLen > MAX_DOWNLOAD_BYTES) {
        return sendJson(res, 413, {
          ok: false,
          code: 'SIZE_LIMIT_EXCEEDED',
          message: `File exceeds the ${MAX_DOWNLOAD_MB} MB safety limit.`,
        });
      }

      const rawSub = ct.split('/')[1]?.split(';')[0]?.toLowerCase() || 'bin';
      const ext = rawSub === 'jpeg' ? 'jpg' : rawSub === 'mpeg' ? 'mp3' : rawSub;
      const base = sanitizeFilename(path.basename(new URL(finalUrl).pathname).replace(/\.[^.]+$/, '') || 'toolzy-media');
      res.writeHead(200, {
        'Content-Type': ct,
        'Content-Disposition': `attachment; filename="${base}.${ext}"`,
        ...(contentLen > 0 ? { 'Content-Length': contentLen } : {}),
      });

      const reader = response.body.getReader();
      let streamed = 0;
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        streamed += value.byteLength;
        if (streamed > MAX_DOWNLOAD_BYTES) {
          await reader.cancel();
          res.destroy();
          return;
        }
        res.write(value);
      }
      res.end();
      return;
    } catch (err) {
      if (!res.headersSent) {
        return sendJson(res, 500, { ok: false, code: 'NETWORK_ERROR', message: err.message || 'Download failed.' });
      }
      res.destroy();
      return;
    }
  }

  if (activeDownloads >= MAX_CONCURRENT_DOWNLOADS) {
    return sendJson(res, 503, {
      ok: false,
      code: 'SERVER_BUSY',
      message: 'Server is currently processing several downloads. Please try again in a few seconds.',
    });
  }

  // yt-dlp streaming download for video/audio presets
  const [ytdlpBin, ffmpegBin] = await Promise.all([resolveYtDlpBinary(), resolveFfmpegBinary()]);
  if (!ytdlpBin) {
    return sendJson(res, 503, {
      ok: false,
      code: 'YTDLP_MISSING',
      message: 'yt-dlp is not available on the server.',
    });
  }

  const isAudioPreset = preset.startsWith('audio-');
  const needsMerge = formatId.includes('+');
  const needsMp3Convert = preset === 'audio-mp3' && !formatId;

  if ((needsMerge || needsMp3Convert) && !ffmpegBin) {
    return sendJson(res, 422, {
      ok: false,
      code: 'CONVERSION_FAILED',
      message: needsMp3Convert
        ? 'MP3 conversion requires FFmpeg on the backend server. Select M4A or Original Audio instead.'
        : 'Merging separate video and audio streams requires FFmpeg on the backend server.',
    });
  }

  const ext = safeExtParam || (preset === 'audio-mp3' ? 'mp3' : isAudioPreset ? 'm4a' : 'mp4');
  const contentType = resolveContentTypeForExt(ext, isAudioPreset);

  activeDownloads += 1;
  try {
    // Temp-file path when FFmpeg is needed (merging video+audio or converting audio to MP3)
    if (ffmpegBin && (needsMerge || needsMp3Convert)) {
      let tempDir = null;
      try {
        tempDir = await fs.promises.mkdtemp(path.join(os.tmpdir(), 'toolzy-dl-'));
        const outTemplate = path.join(tempDir, 'media.%(ext)s');
        const args = [
          ...getYtDlpJsRuntimeArgs(),
          '--ffmpeg-location',
          ffmpegBin,
          ...(needsMp3Convert
            ? ['-f', 'bestaudio/best', '-x', '--audio-format', 'mp3', '--audio-quality', '0']
            : ['-f', formatId, '--merge-output-format', 'mp4']),
          '--no-playlist',
          '--no-warnings',
          '--no-part',
          '--no-exec',
          '--max-filesize',
          `${MAX_DOWNLOAD_MB}M`,
          '--socket-timeout',
          '15',
          '-o',
          outTemplate,
          '--',
          targetUrl,
        ];

        await new Promise((resolve, reject) => {
          execFile(ytdlpBin, args, { shell: false, timeout: 600_000, maxBuffer: 2 * 1024 * 1024 }, (err, _stdout, stderr) => {
            if (err) {
              reject(Object.assign(new Error(stderr || err.message || 'Media processing failed'), { stderr }));
            } else {
              resolve();
            }
          });
        });

        const files = await fs.promises.readdir(tempDir);
        const outFile = files.find((f) => !f.endsWith('.part') && !f.endsWith('.ytdl'));
        if (!outFile) {
          return sendJson(res, 422, {
            ok: false,
            code: 'CONVERSION_FAILED',
            message: 'Media processing produced no output file.',
          });
        }

        const fullOutPath = path.join(tempDir, outFile);
        const stat = await fs.promises.stat(fullOutPath);
        if (stat.size > MAX_DOWNLOAD_BYTES) {
          return sendJson(res, 413, {
            ok: false,
            code: 'SIZE_LIMIT_EXCEEDED',
            message: `Merged file (${(stat.size / (1024 * 1024)).toFixed(1)} MB) exceeds the ${MAX_DOWNLOAD_MB} MB limit.`,
          });
        }

        const actualExt = path.extname(outFile).replace('.', '').toLowerCase() || ext;
        res.writeHead(200, {
          'Content-Type': resolveContentTypeForExt(actualExt, isAudioPreset),
          'Content-Length': stat.size,
          'Content-Disposition': `attachment; filename="toolzy-download.${actualExt}"`,
        });

        await new Promise((resolve, reject) => {
          const readStream = fs.createReadStream(fullOutPath);
          res.on('close', () => {
            readStream.destroy();
            resolve();
          });
          readStream.on('error', reject);
          readStream.on('end', resolve);
          readStream.pipe(res);
        });
        return;
      } catch (err) {
        const classified = classifyYtDlpError(err?.stderr || '', err?.message || '', platform);
        console.error('[Toolzy Media API] yt-dlp FFmpeg download error:', err?.message || err);
        if (!res.headersSent) {
          return sendJson(res, classified.httpStatus, {
            ok: false,
            code: classified.code,
            message: classified.message,
          });
        }
        res.destroy();
        return;
      } finally {
        if (tempDir) {
          fs.promises.rm(tempDir, { recursive: true, force: true }).catch(() => {});
        }
      }
    }

    // Direct stdout streaming for single muxed video or native audio stream
    let formatSelector = formatId;
    if (!formatSelector) {
      if (preset === 'video-360p' || preset === 'video-sd') {
        formatSelector = `best[ext=mp4][height<=480][filesize<=${MAX_DOWNLOAD_MB}M]/best[ext=mp4][height<=480]/best[height<=480][vcodec!=none][acodec!=none]/best[ext=mp4]/best[vcodec!=none][acodec!=none]`;
      } else if (preset === 'video-480p') {
        formatSelector = `best[ext=mp4][height<=580][filesize<=${MAX_DOWNLOAD_MB}M]/best[ext=mp4][height<=580]/best[height<=580][vcodec!=none][acodec!=none]/best[ext=mp4]`;
      } else if (preset === 'video-720p') {
        formatSelector = `best[ext=mp4][height<=800][filesize<=${MAX_DOWNLOAD_MB}M]/best[ext=mp4][height<=800]/best[height<=800][vcodec!=none][acodec!=none]/best[ext=mp4]`;
      } else if (preset === 'audio-m4a' || preset === 'audio-mp3') {
        formatSelector = `bestaudio[ext=m4a][filesize<=${MAX_DOWNLOAD_MB}M]/bestaudio[ext=m4a]/bestaudio[filesize<=${MAX_DOWNLOAD_MB}M]/bestaudio`;
      } else if (preset === 'audio-original') {
        formatSelector = `bestaudio[filesize<=${MAX_DOWNLOAD_MB}M]/bestaudio`;
      } else {
        formatSelector = `best[ext=mp4][height<=1080][filesize<=${MAX_DOWNLOAD_MB}M]/best[ext=mp4][height<=1080]/best[ext=mp4]/best[vcodec!=none][acodec!=none]`;
      }
    }

    const args = [
      ...getYtDlpJsRuntimeArgs(),
      '-f',
      formatSelector,
      '--no-playlist',
      '--no-warnings',
      '--no-part',
      '--no-exec',
      '--max-filesize',
      `${MAX_DOWNLOAD_MB}M`,
      '--socket-timeout',
      '15',
      '-o',
      '-',
      '--',
      targetUrl,
    ];

    await new Promise((resolve) => {
      const child = spawn(ytdlpBin, args, { shell: false });
      let headersSent = false;
      let bytesSent = 0;
      let stderrText = '';

      const killTimer = setTimeout(() => {
        if (!child.killed) child.kill('SIGTERM');
      }, 600_000);

      res.on('close', () => {
        clearTimeout(killTimer);
        if (!res.writableEnded && !child.killed) {
          child.kill('SIGTERM');
        }
      });

      child.stderr.on('data', (chunk) => {
        if (stderrText.length < 4096) {
          stderrText += chunk.toString('utf8');
        }
      });

      child.stdout.on('data', (chunk) => {
        bytesSent += chunk.length;
        if (bytesSent > MAX_DOWNLOAD_BYTES) {
          clearTimeout(killTimer);
          child.kill('SIGTERM');
          if (!res.headersSent) {
            sendJson(res, 413, {
              ok: false,
              code: 'SIZE_LIMIT_EXCEEDED',
              message: `File exceeds ${MAX_DOWNLOAD_MB} MB limit.`,
            });
          } else {
            res.destroy();
          }
          return;
        }

        if (!headersSent) {
          headersSent = true;
          res.writeHead(200, {
            'Content-Type': contentType,
            'Content-Disposition': `attachment; filename="toolzy-download.${ext}"`,
          });
        }
        res.write(chunk);
      });

      child.on('close', (code) => {
        clearTimeout(killTimer);
        if (!headersSent) {
          if (stderrText.trim()) {
            console.error(`[Toolzy Media API] yt-dlp exited (${code}):`, stderrText.trim());
          }
          const classified = classifyYtDlpError(stderrText, '', platform);
          sendJson(res, classified.httpStatus, {
            ok: false,
            code: classified.code,
            message: classified.message,
          });
          return resolve();
        }
        res.end();
        resolve();
      });

      child.on('error', () => {
        clearTimeout(killTimer);
        if (!headersSent) {
          sendJson(res, 500, { ok: false, code: 'SERVER_ERROR', message: 'Failed to launch media extractor.' });
        } else {
          res.destroy();
        }
        resolve();
      });
    });
  } finally {
    activeDownloads = Math.max(0, activeDownloads - 1);
  }
}

const server = http.createServer(async (req, res) => {
  setSecurityHeaders(req, res);

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    return res.end();
  }

  const host = req.headers.host || `localhost:${PORT}`;
  const urlObj = new URL(req.url || '/', `http://${host}`);

  if (req.method === 'GET' && (urlObj.pathname === '/' || urlObj.pathname === '/healthz')) {
    return sendJson(res, 200, {
      ok: true,
      service: 'Toolzy Media API',
      health: '/api/media/health',
    });
  }

  if (req.method === 'GET' && urlObj.pathname === '/api/media/health') {
    const [ytdlpBin, ffmpegBin] = await Promise.all([resolveYtDlpBinary(), resolveFfmpegBinary()]);
    const ytdlpVersion = ytdlpBin ? await getYtDlpVersion(ytdlpBin) : null;
    return sendJson(res, 200, {
      ok: true,
      ytdlpAvailable: Boolean(ytdlpBin),
      ytdlpVersion,
      ffmpegAvailable: Boolean(ffmpegBin),
      maxDownloadMb: MAX_DOWNLOAD_MB,
      serverDir: path.basename(__dirname),
    });
  }

  if (req.method === 'POST' && urlObj.pathname === '/api/media/inspect') {
    return handleInspect(req, res);
  }

  if (req.method === 'GET' && urlObj.pathname === '/api/media/thumbnail') {
    return handleThumbnail(req, res, urlObj);
  }

  if (req.method === 'GET' && urlObj.pathname === '/api/media/download') {
    return handleDownload(req, res, urlObj);
  }

  return sendJson(res, 404, { ok: false, message: 'Endpoint not found.' });
});

server.requestTimeout = 0;

export {
  MAX_DOWNLOAD_MB,
  MAX_DOWNLOAD_BYTES,
  validateExternalUrl,
  classifyYtDlpError,
  buildOptionsFromYtDlp,
  parseImageDimensions,
  classifyMediaContentType,
  server,
};

const isMainModule =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(__filename);

if (isMainModule) {
  server.listen(PORT, async () => {
    const bin = await resolveYtDlpBinary();
    console.log(
      `[Toolzy Media API] Listening on http://localhost:${PORT} (Max file size: ${MAX_DOWNLOAD_MB} MB, yt-dlp: ${
        bin ? `active (${bin})` : 'not found - direct/image mode'
      })`
    );
  });
}
