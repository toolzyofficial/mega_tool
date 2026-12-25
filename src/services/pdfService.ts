import { PDFDocument, StandardFonts, degrees, rgb } from 'pdf-lib';
import * as pdfjsLib from 'pdfjs-dist';

// Configure pdf.js worker for Vite bundling
pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
  'pdfjs-dist/build/pdf.worker.min.mjs',
  import.meta.url
).toString();

export async function getPdfPageCount(file: File): Promise<number> {
  const bytes = await file.arrayBuffer();
  const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
  return doc.getPageCount();
}

export async function mergePdfFiles(
  files: File[],
  onProgress?: (pct: number) => void
): Promise<Blob> {
  const merged = await PDFDocument.create();
  for (let i = 0; i < files.length; i++) {
    const bytes = await files[i].arrayBuffer();
    const doc = await PDFDocument.load(bytes);
    const copied = await merged.copyPages(doc, doc.getPageIndices());
    copied.forEach((p) => merged.addPage(p));
    onProgress?.(Math.round(((i + 1) / files.length) * 100));
  }
  const outBytes = await merged.save();
  return new Blob([outBytes.slice()], { type: 'application/pdf' });
}

export async function splitPdfFile(
  file: File,
  pageRangeStr: string,
  onProgress?: (pct: number) => void
): Promise<Blob> {
  const bytes = await file.arrayBuffer();
  const srcDoc = await PDFDocument.load(bytes);
  const totalPages = srcDoc.getPageCount();

  const indices = new Set<number>();
  const parts = pageRangeStr
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  for (const part of parts) {
    if (part.includes('-')) {
      const [a, b] = part.split('-').map((n) => parseInt(n.trim(), 10));
      if (!Number.isInteger(a) || !Number.isInteger(b) || a < 1 || b > totalPages || a > b) {
        throw new Error(`Invalid page range "${part}". Document has ${totalPages} pages.`);
      }
      for (let p = a; p <= b; p++) indices.add(p - 1);
    } else {
      const p = parseInt(part, 10);
      if (!Number.isInteger(p) || p < 1 || p > totalPages) {
        throw new Error(`Invalid page number "${part}". Document has ${totalPages} pages.`);
      }
      indices.add(p - 1);
    }
  }

  if (indices.size === 0) {
    throw new Error('Select at least one valid page to extract.');
  }

  onProgress?.(50);
  const outDoc = await PDFDocument.create();
  const sortedIndices = Array.from(indices).sort((a, b) => a - b);
  const copied = await outDoc.copyPages(srcDoc, sortedIndices);
  copied.forEach((p) => outDoc.addPage(p));
  const outBytes = await outDoc.save();
  onProgress?.(100);
  return new Blob([outBytes.slice()], { type: 'application/pdf' });
}

export async function rotatePdfFile(
  file: File,
  angle: 90 | 180 | 270,
  onProgress?: (pct: number) => void
): Promise<Blob> {
  const bytes = await file.arrayBuffer();
  const doc = await PDFDocument.load(bytes);
  const pages = doc.getPages();
  pages.forEach((page, idx) => {
    const current = page.getRotation().angle;
    page.setRotation(degrees((current + angle) % 360));
    onProgress?.(Math.round(((idx + 1) / pages.length) * 100));
  });
  const outBytes = await doc.save();
  return new Blob([outBytes.slice()], { type: 'application/pdf' });
}

export async function imagesToPdf(
  files: File[],
  pageSize: 'fit' | 'a4' | 'letter' = 'a4',
  onProgress?: (pct: number) => void
): Promise<Blob> {
  const doc = await PDFDocument.create();

  for (let i = 0; i < files.length; i++) {
    const file = files[i];
    const buffer = await file.arrayBuffer();
    let embeddedImage;

    if (file.type === 'image/png') {
      embeddedImage = await doc.embedPng(buffer);
    } else if (file.type === 'image/jpeg' || file.type === 'image/jpg') {
      embeddedImage = await doc.embedJpg(buffer);
    } else {
      // Convert WebP/other browser-supported image via canvas to PNG first
      const pngBuffer = await convertFileToPngBytes(file);
      embeddedImage = await doc.embedPng(pngBuffer);
    }

    const imgDims = embeddedImage.scale(1);
    let pageW = imgDims.width;
    let pageH = imgDims.height;

    if (pageSize === 'a4') {
      pageW = 595.28;
      pageH = 841.89;
    } else if (pageSize === 'letter') {
      pageW = 612;
      pageH = 792;
    }

    const page = doc.addPage([pageW, pageH]);
    const margin = pageSize === 'fit' ? 0 : 24;
    const maxW = pageW - margin * 2;
    const maxH = pageH - margin * 2;
    const scale = Math.min(maxW / imgDims.width, maxH / imgDims.height, 1);
    const drawW = imgDims.width * scale;
    const drawH = imgDims.height * scale;

    page.drawImage(embeddedImage, {
      x: (pageW - drawW) / 2,
      y: (pageH - drawH) / 2,
      width: drawW,
      height: drawH,
    });

    onProgress?.(Math.round(((i + 1) / files.length) * 100));
  }

  const outBytes = await doc.save();
  return new Blob([outBytes.slice()], { type: 'application/pdf' });
}

async function convertFileToPngBytes(file: File): Promise<ArrayBuffer> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Failed to load image'));
      el.src = url;
    });
    const canvas = document.createElement('canvas');
    canvas.width = img.naturalWidth;
    canvas.height = img.naturalHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas unavailable');
    ctx.drawImage(img, 0, 0);
    const blob = await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('PNG export failed'))), 'image/png')
    );
    return await blob.arrayBuffer();
  } finally {
    URL.revokeObjectURL(url);
  }
}

export async function pdfToImages(
  file: File,
  format: 'png' | 'jpeg',
  scale = 1.75,
  onProgress?: (pct: number) => void
): Promise<Array<{ pageNumber: number; blob: Blob; previewUrl: string }>> {
  const bytes = await file.arrayBuffer();
  const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(bytes) });
  const pdf = await loadingTask.promise;
  const results: Array<{ pageNumber: number; blob: Blob; previewUrl: string }> = [];

  for (let p = 1; p <= pdf.numPages; p++) {
    const page = await pdf.getPage(p);
    const viewport = page.getViewport({ scale });
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(viewport.width);
    canvas.height = Math.round(viewport.height);
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas unavailable');

    if (format === 'jpeg') {
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }

    await page.render({ canvasContext: ctx, viewport }).promise;
    const mime = format === 'png' ? 'image/png' : 'image/jpeg';
    const blob = await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Failed to render page'))), mime, 0.9)
    );
    results.push({
      pageNumber: p,
      blob,
      previewUrl: URL.createObjectURL(blob),
    });
    onProgress?.(Math.round((p / pdf.numPages) * 100));
  }

  return results;
}

export async function compressPdfFile(
  file: File,
  level: 'low' | 'medium' | 'high',
  onProgress?: (pct: number) => void
): Promise<Blob> {
  // High/Medium compression renders pages to JPEG and rebuilds an optimized PDF;
  // Low compression strips unused objects via pdf-lib object streams.
  if (level === 'low') {
    onProgress?.(40);
    const bytes = await file.arrayBuffer();
    const doc = await PDFDocument.load(bytes);
    const outBytes = await doc.save({ useObjectStreams: true });
    onProgress?.(100);
    return new Blob([outBytes.slice()], { type: 'application/pdf' });
  }

  const jpegQuality = level === 'high' ? 0.52 : 0.72;
  const renderScale = level === 'high' ? 1.15 : 1.4;
  const bytes = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: new Uint8Array(bytes) }).promise;
  const outDoc = await PDFDocument.create();

  for (let p = 1; p <= pdf.numPages; p++) {
    const page = await pdf.getPage(p);
    const origViewport = page.getViewport({ scale: 1 });
    const renderViewport = page.getViewport({ scale: renderScale });

    const canvas = document.createElement('canvas');
    canvas.width = Math.round(renderViewport.width);
    canvas.height = Math.round(renderViewport.height);
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas unavailable');

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    await page.render({ canvasContext: ctx, viewport: renderViewport }).promise;

    const jpgBlob = await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob(
        (b) => (b ? resolve(b) : reject(new Error('JPEG encode failed'))),
        'image/jpeg',
        jpegQuality
      )
    );
    const jpgBytes = await jpgBlob.arrayBuffer();
    const embedded = await outDoc.embedJpg(jpgBytes);
    const outPage = outDoc.addPage([origViewport.width, origViewport.height]);
    outPage.drawImage(embedded, {
      x: 0,
      y: 0,
      width: origViewport.width,
      height: origViewport.height,
    });

    onProgress?.(Math.round((p / pdf.numPages) * 100));
  }

  const finalBytes = await outDoc.save({ useObjectStreams: true });
  return new Blob([finalBytes.slice()], { type: 'application/pdf' });
}

export async function addWatermarkToPdf(
  file: File,
  text: string,
  opacity: number,
  fontSize: number,
  onProgress?: (pct: number) => void
): Promise<Blob> {
  const bytes = await file.arrayBuffer();
  const doc = await PDFDocument.load(bytes);
  const font = await doc.embedFont(StandardFonts.HelveticaBold);
  const pages = doc.getPages();

  pages.forEach((page, idx) => {
    const { width, height } = page.getSize();
    const textWidth = font.widthOfTextAtSize(text, fontSize);
    page.drawText(text, {
      x: Math.max(20, (width - textWidth * 0.7) / 2),
      y: height / 2,
      size: fontSize,
      font,
      color: rgb(0.49, 0.23, 0.93),
      opacity: Math.min(1, Math.max(0.05, opacity)),
      rotate: degrees(35),
    });
    onProgress?.(Math.round(((idx + 1) / pages.length) * 100));
  });

  const outBytes = await doc.save();
  return new Blob([outBytes.slice()], { type: 'application/pdf' });
}

export async function addPageNumbersToPdf(
  file: File,
  position: 'bottom-center' | 'bottom-right' | 'top-right',
  prefix: string,
  onProgress?: (pct: number) => void
): Promise<Blob> {
  const bytes = await file.arrayBuffer();
  const doc = await PDFDocument.load(bytes);
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const pages = doc.getPages();
  const total = pages.length;

  pages.forEach((page, idx) => {
    const { width, height } = page.getSize();
    const label = `${prefix}${idx + 1} / ${total}`;
    const size = 11;
    const textWidth = font.widthOfTextAtSize(label, size);

    let x = (width - textWidth) / 2;
    let y = 24;
    if (position === 'bottom-right') {
      x = width - textWidth - 32;
      y = 24;
    } else if (position === 'top-right') {
      x = width - textWidth - 32;
      y = height - 30;
    }

    page.drawText(label, {
      x,
      y,
      size,
      font,
      color: rgb(0.25, 0.3, 0.38),
    });
    onProgress?.(Math.round(((idx + 1) / total) * 100));
  });

  const outBytes = await doc.save();
  return new Blob([outBytes.slice()], { type: 'application/pdf' });
}
