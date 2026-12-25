import type { ResizeConfig } from '../../types/batch';
import { loadImage } from '../../utils/file';
import { clamp } from '../../utils/id';

export interface ComputedResizePlan {
  outWidth: number;
  outHeight: number;
  sx: number;
  sy: number;
  sw: number;
  sh: number;
  dx: number;
  dy: number;
  dw: number;
  dh: number;
  needsPad: boolean;
}

export function computeResizePlan(
  srcW: number,
  srcH: number,
  config: ResizeConfig,
): ComputedResizePlan {
  const aspect = srcW / Math.max(1, srcH);

  if (config.mode === 'by-width') {
    const outW = Math.max(1, Math.round(config.width));
    const outH = Math.max(1, Math.round(outW / aspect));
    return { outWidth: outW, outHeight: outH, sx: 0, sy: 0, sw: srcW, sh: srcH, dx: 0, dy: 0, dw: outW, dh: outH, needsPad: false };
  }

  if (config.mode === 'by-height') {
    const outH = Math.max(1, Math.round(config.height));
    const outW = Math.max(1, Math.round(outH * aspect));
    return { outWidth: outW, outHeight: outH, sx: 0, sy: 0, sw: srcW, sh: srcH, dx: 0, dy: 0, dw: outW, dh: outH, needsPad: false };
  }

  if (config.mode === 'percent') {
    const ratio = clamp(config.percent / 100, 0.05, 4);
    const outW = Math.max(1, Math.round(srcW * ratio));
    const outH = Math.max(1, Math.round(srcH * ratio));
    return { outWidth: outW, outHeight: outH, sx: 0, sy: 0, sw: srcW, sh: srcH, dx: 0, dy: 0, dw: outW, dh: outH, needsPad: false };
  }

  if (config.mode === 'max-edge') {
    const limit = Math.max(16, Math.round(config.edgeLimit));
    const maxEdge = Math.max(srcW, srcH);
    const ratio = maxEdge > limit ? limit / maxEdge : 1;
    const outW = Math.max(1, Math.round(srcW * ratio));
    const outH = Math.max(1, Math.round(srcH * ratio));
    return { outWidth: outW, outHeight: outH, sx: 0, sy: 0, sw: srcW, sh: srcH, dx: 0, dy: 0, dw: outW, dh: outH, needsPad: false };
  }

  if (config.mode === 'min-edge') {
    const limit = Math.max(16, Math.round(config.edgeLimit));
    const minEdge = Math.min(srcW, srcH);
    const ratio = limit / Math.max(1, minEdge);
    const outW = Math.max(1, Math.round(srcW * ratio));
    const outH = Math.max(1, Math.round(srcH * ratio));
    return { outWidth: outW, outHeight: outH, sx: 0, sy: 0, sw: srcW, sh: srcH, dx: 0, dy: 0, dw: outW, dh: outH, needsPad: false };
  }

  // Fixed width x height
  const targetW = Math.max(16, Math.round(config.width));
  const targetH = Math.max(16, Math.round(config.height));

  if (config.fixedStrategy === 'stretch') {
    return {
      outWidth: targetW,
      outHeight: targetH,
      sx: 0,
      sy: 0,
      sw: srcW,
      sh: srcH,
      dx: 0,
      dy: 0,
      dw: targetW,
      dh: targetH,
      needsPad: false,
    };
  }

  if (config.fixedStrategy === 'cover') {
    const scale = Math.max(targetW / srcW, targetH / srcH);
    const sw = targetW / scale;
    const sh = targetH / scale;
    const sx = (srcW - sw) / 2;
    const sy = (srcH - sh) / 2;
    return {
      outWidth: targetW,
      outHeight: targetH,
      sx,
      sy,
      sw,
      sh,
      dx: 0,
      dy: 0,
      dw: targetW,
      dh: targetH,
      needsPad: false,
    };
  }

  if (config.fixedStrategy === 'pad') {
    const scale = Math.min(targetW / srcW, targetH / srcH);
    const dw = Math.round(srcW * scale);
    const dh = Math.round(srcH * scale);
    const dx = Math.round((targetW - dw) / 2);
    const dy = Math.round((targetH - dh) / 2);
    return {
      outWidth: targetW,
      outHeight: targetH,
      sx: 0,
      sy: 0,
      sw: srcW,
      sh: srcH,
      dx,
      dy,
      dw,
      dh,
      needsPad: true,
    };
  }

  // Default 'contain': preserve aspect ratio fitting inside target box
  const scale = Math.min(targetW / srcW, targetH / srcH);
  const outW = Math.max(1, Math.round(srcW * scale));
  const outH = Math.max(1, Math.round(srcH * scale));
  return {
    outWidth: outW,
    outHeight: outH,
    sx: 0,
    sy: 0,
    sw: srcW,
    sh: srcH,
    dx: 0,
    dy: 0,
    dw: outW,
    dh: outH,
    needsPad: false,
  };
}

export async function processImageResize(
  file: File,
  config: ResizeConfig,
): Promise<{ blob: Blob; width: number; height: number; mime: string }> {
  const url = URL.createObjectURL(file);
  try {
    const img = await loadImage(url);
    const plan = computeResizePlan(img.naturalWidth, img.naturalHeight, config);

    const canvas = document.createElement('canvas');
    canvas.width = plan.outWidth;
    canvas.height = plan.outHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 上下文初始化失败');

    const mime =
      config.outputFormat === 'keep'
        ? file.type === 'image/png' || file.type === 'image/webp'
          ? file.type
          : 'image/jpeg'
        : config.outputFormat === 'png'
          ? 'image/png'
          : config.outputFormat === 'webp'
            ? 'image/webp'
            : 'image/jpeg';

    if (plan.needsPad || mime === 'image/jpeg') {
      ctx.fillStyle = config.padColor || '#FFFFFF';
      ctx.fillRect(0, 0, plan.outWidth, plan.outHeight);
    }

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, plan.sx, plan.sy, plan.sw, plan.sh, plan.dx, plan.dy, plan.dw, plan.dh);

    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (b) => (b ? resolve(b) : reject(new Error('缩放导出失败'))),
        mime,
        mime === 'image/png' ? undefined : clamp(config.quality, 0.3, 1),
      );
    });
    canvas.width = 1;
    canvas.height = 1;
    return { blob, width: plan.outWidth, height: plan.outHeight, mime };
  } finally {
    URL.revokeObjectURL(url);
  }
}
