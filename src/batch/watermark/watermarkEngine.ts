import type { WatermarkConfig } from '../../types/batch';
import { loadImage } from '../../utils/file';
import { clamp } from '../../utils/id';

export async function drawWatermarkOnCanvas(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  config: WatermarkConfig,
): Promise<void> {
  const minEdge = Math.min(width, height);
  // Scale font & margin relative to 1080px reference so 4000px photos look proportional
  const refScale = clamp(minEdge / 1080, 0.35, 3.2);
  const fontSize = Math.max(12, Math.round(config.fontSize * refScale));
  const subFontSize = Math.max(10, Math.round(fontSize * 0.62));
  const margin = Math.round(config.margin * refScale);

  let logoImg: HTMLImageElement | null = null;
  if ((config.type === 'logo' || config.type === 'combo') && config.logoDataUrl) {
    try {
      logoImg = await loadImage(config.logoDataUrl);
    } catch {
      logoImg = null;
    }
  }

  const drawSingleStamp = (cx: number, cy: number, stampW: number, stampH: number) => {
    ctx.save();
    ctx.globalAlpha = clamp(config.opacity, 0.05, 1);
    ctx.translate(cx, cy);
    if (config.rotation) {
      ctx.rotate((config.rotation * Math.PI) / 180);
    }

    if (config.textShadow) {
      ctx.shadowColor = 'rgba(0, 0, 0, 0.42)';
      ctx.shadowBlur = Math.max(4, Math.round(fontSize * 0.18));
      ctx.shadowOffsetX = 0;
      ctx.shadowOffsetY = Math.max(1, Math.round(fontSize * 0.06));
    }

    const gap = Math.round(fontSize * 0.35);
    const hasLogo = Boolean(logoImg && (config.type === 'logo' || config.type === 'combo'));
    const hasText = Boolean(config.text.trim() && (config.type === 'text' || config.type === 'combo'));

    let logoW = 0;
    let logoH = 0;
    if (hasLogo && logoImg) {
      const targetH = Math.round(minEdge * clamp(config.logoScale, 0.04, 0.45));
      const aspect = (logoImg.naturalWidth || 1) / (logoImg.naturalHeight || 1);
      logoH = targetH;
      logoW = Math.round(targetH * aspect);
    }

    let cursorX = -stampW / 2;

    if (hasLogo && logoImg) {
      ctx.drawImage(logoImg, cursorX, -logoH / 2, logoW, logoH);
      cursorX += logoW + (hasText ? gap : 0);
    }

    if (hasText) {
      ctx.fillStyle = config.color || '#FFFFFF';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.font = `700 ${fontSize}px ${config.fontFamily}`;
      const hasSub = Boolean(config.subText && config.subText.trim());
      if (hasSub) {
        ctx.fillText(config.text, cursorX, -subFontSize * 0.58);
        ctx.font = `500 ${subFontSize}px ${config.fontFamily}`;
        ctx.fillText(config.subText!.trim(), cursorX, fontSize * 0.52);
      } else {
        ctx.fillText(config.text, cursorX, 0);
      }
    }

    ctx.restore();
  };

  // Measure stamp box
  let logoW = 0;
  let logoH = 0;
  if (logoImg && (config.type === 'logo' || config.type === 'combo')) {
    const targetH = Math.round(minEdge * clamp(config.logoScale, 0.04, 0.45));
    const aspect = (logoImg.naturalWidth || 1) / (logoImg.naturalHeight || 1);
    logoH = targetH;
    logoW = Math.round(targetH * aspect);
  }

  let textW = 0;
  let textH = 0;
  if (config.text.trim() && (config.type === 'text' || config.type === 'combo')) {
    ctx.save();
    ctx.font = `700 ${fontSize}px ${config.fontFamily}`;
    textW = ctx.measureText(config.text).width;
    textH = fontSize * 1.15;
    if (config.subText && config.subText.trim()) {
      ctx.font = `500 ${subFontSize}px ${config.fontFamily}`;
      textW = Math.max(textW, ctx.measureText(config.subText.trim()).width);
      textH = fontSize * 1.15 + subFontSize * 1.15;
    }
    ctx.restore();
  }

  const gap = logoW > 0 && textW > 0 ? Math.round(fontSize * 0.35) : 0;
  const stampW = Math.max(20, logoW + gap + textW);
  const stampH = Math.max(20, Math.max(logoH, textH));

  if (config.position === 'tile') {
    const stepX = Math.max(stampW + Math.round(config.tileGapX * refScale), 80);
    const stepY = Math.max(stampH + Math.round(config.tileGapY * refScale), 80);
    let row = 0;
    for (let y = -stepY; y < height + stepY; y += stepY) {
      const offsetX = config.tileStagger && row % 2 === 1 ? stepX / 2 : 0;
      for (let x = -stepX; x < width + stepX; x += stepX) {
        drawSingleStamp(x + offsetX, y, stampW, stampH);
      }
      row += 1;
    }
    return;
  }

  let cx = width / 2;
  let cy = height / 2;

  switch (config.position) {
    case 'top-left':
      cx = margin + stampW / 2;
      cy = margin + stampH / 2;
      break;
    case 'top-right':
      cx = width - margin - stampW / 2;
      cy = margin + stampH / 2;
      break;
    case 'bottom-left':
      cx = margin + stampW / 2;
      cy = height - margin - stampH / 2;
      break;
    case 'bottom-right':
      cx = width - margin - stampW / 2;
      cy = height - margin - stampH / 2;
      break;
    case 'center':
      cx = width / 2;
      cy = height / 2;
      break;
    case 'custom':
      cx = clamp(config.customX, 0.05, 0.95) * width;
      cy = clamp(config.customY, 0.05, 0.95) * height;
      break;
  }

  drawSingleStamp(cx, cy, stampW, stampH);
}

export async function processImageWatermark(
  file: File,
  config: WatermarkConfig,
): Promise<{ blob: Blob; width: number; height: number; mime: string }> {
  const url = URL.createObjectURL(file);
  try {
    const img = await loadImage(url);
    const w = img.naturalWidth;
    const h = img.naturalHeight;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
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

    if (mime === 'image/jpeg') {
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, w, h);
    }
    ctx.drawImage(img, 0, 0, w, h);
    await drawWatermarkOnCanvas(ctx, w, h, config);

    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (b) => (b ? resolve(b) : reject(new Error('水印导出失败'))),
        mime,
        mime === 'image/png' ? undefined : clamp(config.quality, 0.3, 1),
      );
    });
    canvas.width = 1;
    canvas.height = 1;
    return { blob, width: w, height: h, mime };
  } finally {
    URL.revokeObjectURL(url);
  }
}
