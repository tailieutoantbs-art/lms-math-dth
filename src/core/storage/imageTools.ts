import { callUnifiedGas, loadSheetsSyncConfig } from './sheetsSync';

export interface CompressedImageResult {
  dataUrl: string;
  base64: string;
  mimeType: string;
  width: number;
  height: number;
  bytes: number;
}

/**
 * Compresses an uploaded or clipboard-pasted image File/Blob in-browser using Canvas
 * so math diagrams stay crisp (max 1200px) while keeping storage compact (~40–150 KB).
 */
export async function compressImageFileToDataUrl(
  file: Blob,
  maxWidth = 1200,
  quality = 0.84
): Promise<CompressedImageResult> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Không thể đọc tệp ảnh.'));
      el.src = objectUrl;
    });

    const scale = img.width > maxWidth ? maxWidth / img.width : 1;
    const width = Math.max(1, Math.round(img.width * scale));
    const height = Math.max(1, Math.round(img.height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Trình duyệt không hỗ trợ Canvas 2D.');

    // White background for transparent PNG diagrams so JPEG/WebP stays legible
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(img, 0, 0, width, height);

    const mimeType = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
    const dataUrl = canvas.toDataURL(mimeType, quality);
    const base64 = dataUrl.split(',')[1] ?? '';
    const bytes = Math.round((base64.length * 3) / 4);
    return { dataUrl, base64, mimeType, width, height, bytes };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

/**
 * Attempts to upload a compressed image to Google Drive (`BankQ_Images`) via the Unified GAS Bridge
 * if configured; otherwise returns the compressed local DataURL for instant offline usage.
 */
export async function uploadMathImageOrLocal(
  file: Blob,
  fileName = `bankq-${Date.now()}.jpg`
): Promise<{ ref: string; uploadedToDrive: boolean; note: string }> {
  const compressed = await compressImageFileToDataUrl(file);
  const gasCfg = loadSheetsSyncConfig();

  if (gasCfg.gasWebAppUrl.trim()) {
    try {
      const res = await callUnifiedGas<{ fileId?: string }>('uploadImage', gasCfg, {
        fileName,
        mimeType: compressed.mimeType,
        base64: compressed.base64,
      });
      if (res.data?.fileId) {
        return {
          ref: `https://drive.google.com/file/d/${res.data.fileId}/view`,
          uploadedToDrive: true,
          note: `Đã tải lên Google Drive BankQ_Images (${(compressed.bytes / 1024).toFixed(0)} KB).`,
        };
      }
    } catch {
      // Graceful offline/local fallback
    }
  }

  return {
    ref: compressed.dataUrl,
    uploadedToDrive: false,
    note: `Đã nén & lưu cục bộ (${compressed.width}×${compressed.height}px · ${(compressed.bytes / 1024).toFixed(0)} KB). Cấu hình GAS ở Quản trị để tự đẩy lên Drive.`,
  };
}

/**
 * Strips executable vectors (`<script>`, `<foreignObject>`, `<object>`, `<iframe>`, `on*=`, `javascript:`)
 * from inline math SVG strings before rendering.
 */
export function sanitizeInlineSvg(rawSvg: string): string {
  return rawSvg
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<foreignObject[\s\S]*?<\/foreignObject>/gi, '')
    .replace(/<(?:iframe|object|embed)[\s\S]*?(?:<\/(?:iframe|object|embed)>|\/>)/gi, '')
    .replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/javascript\s*:/gi, '');
}
