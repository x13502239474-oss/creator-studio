import type { CompressConfig } from '../../types/batch';
import { loadImage } from '../../utils/file';
import { clamp, formatBytes } from '../../utils/id';

export interface CompressResult {
  blob: Blob;
  width: number;
  height: number;
  quality: number;
  mime: string;
  reachedTarget: boolean;
  warningMessage?: string;
}

function encodeCanvas(
  canvas: HTMLCanvasElement,
  mime: string,
  quality: number,
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error('图片编码失败'))),
      mime,
      mime === 'image/png' ? undefined : clamp(quality, 0.08, 0.98),
    );
  });
}

function renderScaled(
  img: HTMLImageElement,
  w: number,
  h: number,
  mime: string,
): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(w));
  canvas.height = Math.max(1, Math.round(h));
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 上下文初始化失败');
  if (mime === 'image/jpeg') {
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  return canvas;
}

/**
 * Target-size image compression using binary search over quality (8 steps)
 * and adaptive dimension scaling when allowed.
 * Never fakes success: reports honest warning if target bytes cannot be met.
 */
export async function processImageCompress(
  file: File,
  config: CompressConfig,
): Promise<CompressResult> {
  const url = URL.createObjectURL(file);
  try {
    const img = await loadImage(url);
    const origW = img.naturalWidth;
    const origH = img.naturalHeight;

    const targetMime =
      config.outputFormat === 'auto'
        ? file.type === 'image/webp'
          ? 'image/webp'
          : 'image/jpeg'
        : config.outputFormat === 'png'
          ? 'image/png'
          : config.outputFormat === 'webp'
            ? 'image/webp'
            : 'image/jpeg';

    // Custom quality direct mode
    if (config.mode === 'custom-quality') {
      const canvas = renderScaled(img, origW, origH, targetMime);
      const q = clamp(config.customQuality, 0.1, 1);
      const blob = await encodeCanvas(canvas, targetMime, q);
      canvas.width = 1;
      canvas.height = 1;
      return {
        blob,
        width: origW,
        height: origH,
        quality: q,
        mime: targetMime,
        reachedTarget: true,
      };
    }

    const targetBytes = Math.max(10 * 1024, config.targetBytes);

    // Helper: binary search quality at given dimensions
    const searchQualityAtDims = async (
      w: number,
      h: number,
      minQ: number,
      maxQ: number,
    ): Promise<{ blob: Blob; quality: number; met: boolean }> => {
      const canvas = renderScaled(img, w, h, targetMime);
      try {
        if (targetMime === 'image/png') {
          const blob = await encodeCanvas(canvas, targetMime, 1);
          return { blob, quality: 1, met: blob.size <= targetBytes };
        }

        // Fast check at maxQ
        const topBlob = await encodeCanvas(canvas, targetMime, maxQ);
        if (topBlob.size <= targetBytes) {
          return { blob: topBlob, quality: maxQ, met: true };
        }

        // Fast check at minQ
        const lowBlob = await encodeCanvas(canvas, targetMime, minQ);
        if (lowBlob.size > targetBytes) {
          return { blob: lowBlob, quality: minQ, met: false };
        }

        let lo = minQ;
        let hi = maxQ;
        let bestBlob = lowBlob;
        let bestQ = minQ;

        for (let i = 0; i < 8; i++) {
          const mid = (lo + hi) / 2;
          const b = await encodeCanvas(canvas, targetMime, mid);
          if (b.size <= targetBytes) {
            bestBlob = b;
            bestQ = mid;
            lo = mid;
          } else {
            hi = mid;
          }
        }
        return { blob: bestBlob, quality: Number(bestQ.toFixed(2)), met: true };
      } finally {
        canvas.width = 1;
        canvas.height = 1;
      }
    };

    if (config.mode === 'keep-size') {
      const res = await searchQualityAtDims(origW, origH, 0.12, 0.94);
      if (res.met) {
        return {
          blob: res.blob,
          width: origW,
          height: origH,
          quality: res.quality,
          mime: targetMime,
          reachedTarget: true,
        };
      }
      const reason =
        targetMime === 'image/png'
          ? `PNG 为无损格式，保持原尺寸（${origW}×${origH}）最小为 ${formatBytes(res.blob.size)}，无法压到 ${formatBytes(targetBytes)}。建议切换为 JPG/WebP 或允许缩小尺寸。`
          : `保持原始尺寸（${origW}×${origH}）且画质降至最低（12%）后仍为 ${formatBytes(res.blob.size)}，未达到 ${formatBytes(targetBytes)}。可点击“进一步缩小尺寸”重试。`;
      return {
        blob: res.blob,
        width: origW,
        height: origH,
        quality: res.quality,
        mime: targetMime,
        reachedTarget: false,
        warningMessage: reason,
      };
    }

    // Mode: 'keep-quality' (prefer high quality >= 0.78 and scale down) or 'auto-balance'
    const minQ = config.mode === 'keep-quality' ? 0.78 : 0.45;
    const maxQ = 0.92;
    const minW = Math.max(240, config.minWidth || 320);

    let scale = 1;
    let lastRes: { blob: Blob; quality: number; w: number; h: number } | null = null;

    for (let step = 0; step < 10; step++) {
      const curW = Math.max(minW, Math.round(origW * scale));
      const curH = Math.max(1, Math.round((origH / origW) * curW));
      const attempt = await searchQualityAtDims(curW, curH, minQ, maxQ);
      lastRes = { blob: attempt.blob, quality: attempt.quality, w: curW, h: curH };

      if (attempt.met) {
        return {
          blob: attempt.blob,
          width: curW,
          height: curH,
          quality: attempt.quality,
          mime: targetMime,
          reachedTarget: true,
        };
      }

      if (!config.allowDownscale || curW <= minW) break;
      // Estimate next scale ratio gently
      const sizeRatio = Math.sqrt(targetBytes / Math.max(1, attempt.blob.size));
      scale *= clamp(sizeRatio * 0.92, 0.55, 0.85);
    }

    // Final fallback at minW with lower quality if auto-balance
    if (lastRes && config.mode === 'auto-balance' && targetMime !== 'image/png') {
      const finalAttempt = await searchQualityAtDims(lastRes.w, lastRes.h, 0.16, minQ);
      if (finalAttempt.met) {
        return {
          blob: finalAttempt.blob,
          width: lastRes.w,
          height: lastRes.h,
          quality: finalAttempt.quality,
          mime: targetMime,
          reachedTarget: true,
        };
      }
      lastRes = { blob: finalAttempt.blob, quality: finalAttempt.quality, w: lastRes.w, h: lastRes.h };
    }

    return {
      blob: lastRes!.blob,
      width: lastRes!.w,
      height: lastRes!.h,
      quality: lastRes!.quality,
      mime: targetMime,
      reachedTarget: false,
      warningMessage: `已尽力压缩至 ${formatBytes(lastRes!.blob.size)}（${lastRes!.w}×${lastRes!.h}），仍高于目标 ${formatBytes(targetBytes)}。建议进一步放宽最小宽度或改用 WebP 格式。`,
    };
  } finally {
    URL.revokeObjectURL(url);
  }
}
