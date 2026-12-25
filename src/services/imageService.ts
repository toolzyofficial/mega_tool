export interface ImageDimensions {
  width: number;
  height: number;
  aspectRatio: string;
  megapixels: string;
  mimeType: string;
  fileName: string;
  fileSizeBytes: number;
}

function gcd(a: number, b: number): number {
  return b === 0 ? a : gcd(b, a % b);
}

export function loadImageElement(file: File): Promise<{ img: HTMLImageElement; objectUrl: string }> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => resolve({ img, objectUrl });
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Could not decode image file.'));
    };
    img.src = objectUrl;
  });
}

export async function inspectImageFile(file: File): Promise<ImageDimensions> {
  const { img, objectUrl } = await loadImageElement(file);
  try {
    const divisor = gcd(img.naturalWidth, img.naturalHeight) || 1;
    const ratioW = Math.round(img.naturalWidth / divisor);
    const ratioH = Math.round(img.naturalHeight / divisor);
    return {
      width: img.naturalWidth,
      height: img.naturalHeight,
      aspectRatio: `${ratioW}:${ratioH}`,
      megapixels: ((img.naturalWidth * img.naturalHeight) / 1_000_000).toFixed(2),
      mimeType: file.type || 'unknown',
      fileName: file.name,
      fileSizeBytes: file.size,
    };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export async function processImageWithCanvas(params: {
  file: File;
  targetMime?: 'image/jpeg' | 'image/png' | 'image/webp';
  quality?: number; // 0.1 - 1.0
  width?: number;
  height?: number;
  crop?: { x: number; y: number; width: number; height: number };
  backgroundColor?: string;
}): Promise<{ blob: Blob; width: number; height: number; previewUrl: string }> {
  const { file, targetMime, quality = 0.85, width, height, crop, backgroundColor } = params;
  const { img, objectUrl } = await loadImageElement(file);

  try {
    const sx = crop ? Math.max(0, Math.round(crop.x)) : 0;
    const sy = crop ? Math.max(0, Math.round(crop.y)) : 0;
    const sw = crop ? Math.max(1, Math.round(crop.width)) : img.naturalWidth;
    const sh = crop ? Math.max(1, Math.round(crop.height)) : img.naturalHeight;

    const outWidth = Math.max(1, Math.round(width ?? sw));
    const outHeight = Math.max(1, Math.round(height ?? sh));

    const canvas = document.createElement('canvas');
    canvas.width = outWidth;
    canvas.height = outHeight;

    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D context is not available.');

    const outputMime =
      targetMime ??
      (file.type === 'image/png' || file.type === 'image/webp' || file.type === 'image/jpeg'
        ? (file.type as 'image/jpeg' | 'image/png' | 'image/webp')
        : 'image/jpeg');

    if (outputMime === 'image/jpeg' || backgroundColor) {
      ctx.fillStyle = backgroundColor ?? '#FFFFFF';
      ctx.fillRect(0, 0, outWidth, outHeight);
    }

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, outWidth, outHeight);

    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (result) => {
          if (result) resolve(result);
          else reject(new Error('Failed to encode image output.'));
        },
        outputMime,
        outputMime === 'image/png' ? undefined : quality
      );
    });

    return {
      blob,
      width: outWidth,
      height: outHeight,
      previewUrl: URL.createObjectURL(blob),
    };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
