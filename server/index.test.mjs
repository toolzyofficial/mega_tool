import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MAX_DOWNLOAD_MB,
  MAX_DOWNLOAD_BYTES,
  validateExternalUrl,
  classifyYtDlpError,
  buildOptionsFromYtDlp,
  parseImageDimensions,
  classifyMediaContentType,
} from './index.mjs';

test('MAX_DOWNLOAD_MB is upgraded to 1000 MB by default', () => {
  assert.equal(MAX_DOWNLOAD_MB, 1000);
  assert.equal(MAX_DOWNLOAD_BYTES, 1000 * 1024 * 1024);
});

test('Facebook sd/hd formats with unknown codec/dimensions are detected as muxed MP4 videos', () => {
  const fbInfo = {
    title: 'Sample Facebook Video',
    duration: 45,
    formats: [
      { format_id: 'sd', ext: 'mp4', protocol: 'https', filesize_approx: null, tbr: null },
      { format_id: 'hd', ext: 'mp4', protocol: 'https', filesize_approx: null, tbr: null },
      { format_id: 'dash_a', ext: 'm4a', vcodec: 'none', acodec: 'mp4a.40.2', abr: 63, tbr: 63, protocol: 'https' },
    ],
  };

  const { options } = buildOptionsFromYtDlp(fbInfo, 'https://www.facebook.com/watch/?v=123', { ffmpegAvailable: false });
  const ids = options.map((o) => o.id);
  assert.ok(ids.includes('video-sd'), 'Expected video-sd option for Facebook');
  assert.ok(ids.includes('video-hd'), 'Expected video-hd option for Facebook');
  assert.ok(ids.includes('audio-m4a'), 'Expected audio-m4a option for Facebook');
  const hd = options.find((o) => o.id === 'video-hd');
  assert.equal(hd.hasAudio, true);
  assert.equal(hd.sizeAccuracy, 'unknown');
});

test('YouTube formats build 360p without FFmpeg and 360p/480p/720p/1080p + MP3 with FFmpeg', () => {
  const ytInfo = {
    duration: 600,
    formats: [
      { format_id: '18', ext: 'mp4', width: 640, height: 360, vcodec: 'avc1.42001E', acodec: 'mp4a.40.2', protocol: 'https', tbr: 400 },
      { format_id: '135', ext: 'mp4', width: 854, height: 480, vcodec: 'avc1.4D401E', acodec: 'none', protocol: 'https', filesize: 15_000_000 },
      { format_id: '136', ext: 'mp4', width: 1280, height: 720, vcodec: 'avc1.4D401F', acodec: 'none', protocol: 'https', filesize: 40_000_000 },
      { format_id: '137', ext: 'mp4', width: 1920, height: 1080, vcodec: 'avc1.640028', acodec: 'none', protocol: 'https', filesize: 90_000_000 },
      { format_id: '401', ext: 'mp4', width: 3840, height: 2160, vcodec: 'av01.0.13M.08', acodec: 'none', protocol: 'https', filesize: 1_200_000_000 },
      { format_id: '140', ext: 'm4a', vcodec: 'none', acodec: 'mp4a.40.2', abr: 129, audio_channels: 2, protocol: 'https', filesize: 9_600_000 },
      { format_id: '258', ext: 'm4a', vcodec: 'none', acodec: 'mp4a.40.2', abr: 388, audio_channels: 6, protocol: 'https', filesize: 29_000_000 },
      { format_id: '251', ext: 'webm', vcodec: 'none', acodec: 'opus', abr: 135, protocol: 'https', filesize: 10_100_000 },
    ],
  };

  const noFfmpeg = buildOptionsFromYtDlp(ytInfo, 'https://youtube.com/watch?v=test', { ffmpegAvailable: false });
  assert.deepEqual(
    noFfmpeg.options.map((o) => o.id),
    ['video-360p', 'audio-m4a', 'audio-original']
  );
  assert.ok(noFfmpeg.limitations.some((l) => l.includes('480p, 720p, 1080p')));
  assert.equal(noFfmpeg.options.find((o) => o.id === 'audio-m4a').bitrateKbps, 129);

  const withFfmpeg = buildOptionsFromYtDlp(ytInfo, 'https://youtube.com/watch?v=test', { ffmpegAvailable: true });
  assert.deepEqual(
    withFfmpeg.options.map((o) => o.id),
    ['video-360p', 'video-480p', 'video-720p', 'video-1080p', 'audio-m4a', 'audio-original', 'audio-mp3-converted']
  );
  const p720 = withFfmpeg.options.find((o) => o.id === 'video-720p');
  assert.equal(p720.requiresMerge, true);
  assert.equal(p720.hasAudio, true);
  assert.equal(p720.sizeBytes, 49_600_000);
});

test('Over-1000MB formats are excluded cleanly', () => {
  const hugeInfo = {
    duration: 3600,
    formats: [
      { format_id: '18', ext: 'mp4', width: 640, height: 360, vcodec: 'avc1', acodec: 'mp4a', filesize: 1_100 * 1024 * 1024 },
    ],
  };
  const res = buildOptionsFromYtDlp(hugeInfo, 'https://youtube.com/watch?v=huge', { ffmpegAvailable: false });
  assert.equal(res.options.length, 0);
  assert.equal(res.skippedOverLimit.length, 1);
  assert.ok(res.limitations[0].includes('1000 MB'));
});

test('parseImageDimensions accurately extracts PNG and GIF dimensions', () => {
  // Minimal PNG header (1280 x 720)
  const png = Buffer.alloc(24);
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]).copy(png, 0);
  png.writeUInt32BE(1280, 16);
  png.writeUInt32BE(720, 20);
  assert.deepEqual(parseImageDimensions(png, 'image/png'), {
    width: 1280,
    height: 720,
    format: 'PNG',
    ext: 'png',
  });

  // Minimal GIF header (640 x 480)
  const gif = Buffer.alloc(10);
  gif.write('GIF89a', 0, 'ascii');
  gif.writeUInt16LE(640, 6);
  gif.writeUInt16LE(480, 8);
  assert.deepEqual(parseImageDimensions(gif, 'image/gif'), {
    width: 640,
    height: 480,
    format: 'GIF',
    ext: 'gif',
  });
});

test('classifyMediaContentType handles application/ogg and octet-stream extensions', () => {
  assert.equal(classifyMediaContentType('application/ogg', 'https://example.org/test.ogg'), 'audio');
  assert.equal(classifyMediaContentType('application/octet-stream', 'https://example.org/video.mp4'), 'video');
  assert.equal(classifyMediaContentType('text/html', 'https://example.org/page'), null);
});

test('classifyYtDlpError prioritizes network/SSL drops over Facebook parse errors', () => {
  const sslErr = classifyYtDlpError('[SSL: UNEXPECTED_EOF_WHILE_READING] EOF occurred in violation of protocol', '', 'youtube');
  assert.equal(sslErr.code, 'NETWORK_ERROR');

  const fbPrivate = classifyYtDlpError('ERROR: [facebook] Cannot parse data; please report this issue', '', 'facebook');
  assert.equal(fbPrivate.code, 'RESTRICTED_OR_PRIVATE');
});

test('validateExternalUrl blocks SSRF localhost, private IPs, and non-standard ports', async () => {
  await assert.rejects(() => validateExternalUrl('http://127.0.0.1:8787/test'));
  await assert.rejects(() => validateExternalUrl('http://169.254.169.254/latest/meta-data/'));
  await assert.rejects(() => validateExternalUrl('http://10.0.0.1/video.mp4'));
  await assert.rejects(() => validateExternalUrl('https://localhost/video.mp4'));
  await assert.rejects(() => validateExternalUrl('https://user:pass@example.com/video.mp4'));
  await assert.rejects(() => validateExternalUrl('ftp://example.com/video.mp4'));
});
