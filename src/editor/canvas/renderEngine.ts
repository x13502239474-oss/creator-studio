import type {
  CanvasBackground,
  CanvasLayer,
  ImageLayer,
  ShapeLayer,
  TextLayer,
  SafeAreaSpec,
  ExportOptions,
} from '../../types/editor';
import { loadImage } from '../../utils/file';
import { clamp } from '../../utils/id';

export interface RenderOptions {
  scale?: number;
  transparentBg?: boolean;
  includeBackground?: boolean;
  showGrid?: boolean;
  gridSize?: number;
  safeArea?: SafeAreaSpec;
  showSafeArea?: boolean;
  watermarkText?: string;
  watermarkOpacity?: number;
  isExport?: boolean;
}

export interface RenderDoc {
  width: number;
  height: number;
  background: CanvasBackground;
  layers: CanvasLayer[];
}

export function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  const radius = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function drawCheckerboard(ctx: CanvasRenderingContext2D, width: number, height: number): void {
  const size = Math.max(16, Math.round(Math.min(width, height) / 40));
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = '#E8EDF5';
  for (let y = 0; y < height; y += size) {
    for (let x = 0; x < width; x += size) {
      if (((x / size) + (y / size)) % 2 === 0) {
        ctx.fillRect(x, y, size, size);
      }
    }
  }
}

async function drawBackground(
  ctx: CanvasRenderingContext2D,
  doc: RenderDoc,
  opts: RenderOptions,
): Promise<void> {
  const { width, height, background } = doc;
  if (opts.transparentBg || opts.includeBackground === false || background.type === 'transparent') {
    if (!opts.isExport) {
      drawCheckerboard(ctx, width, height);
    }
    return;
  }

  ctx.fillStyle = background.color || '#FFFFFF';
  ctx.fillRect(0, 0, width, height);

  if (background.type === 'image' && background.imageSrc) {
    try {
      const img = await loadImage(background.imageSrc);
      ctx.save();
      ctx.globalAlpha = clamp(background.imageOpacity ?? 1, 0, 1);
      drawImageWithFit(ctx, img, 0, 0, width, height, background.imageFit || 'cover', 0.5, 0.5, 1);
      ctx.restore();
    } catch {
      // Keep solid fallback
    }
  }

  if (background.overlayColor && (background.overlayOpacity ?? 0) > 0) {
    ctx.save();
    ctx.globalAlpha = clamp(background.overlayOpacity ?? 0, 0, 1);
    ctx.fillStyle = background.overlayColor;
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
  }
}

function drawImageWithFit(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  dx: number,
  dy: number,
  dw: number,
  dh: number,
  fitMode: 'cover' | 'contain' | 'stretch' | 'custom',
  focalX: number,
  focalY: number,
  zoom: number,
): void {
  const iw = img.naturalWidth || img.width;
  const ih = img.naturalHeight || img.height;
  if (!iw || !ih) return;

  if (fitMode === 'stretch') {
    ctx.drawImage(img, dx, dy, dw, dh);
    return;
  }

  if (fitMode === 'contain') {
    const ratio = Math.min(dw / iw, dh / ih) * zoom;
    const rw = iw * ratio;
    const rh = ih * ratio;
    const ox = dx + (dw - rw) * focalX;
    const oy = dy + (dh - rh) * focalY;
    ctx.drawImage(img, ox, oy, rw, rh);
    return;
  }

  // cover or custom
  const scale = Math.max(dw / iw, dh / ih) * Math.max(1, zoom);
  const sw = dw / scale;
  const sh = dh / scale;
  const sx = clamp((iw - sw) * focalX, 0, Math.max(0, iw - sw));
  const sy = clamp((ih - sh) * focalY, 0, Math.max(0, ih - sh));
  ctx.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh);
}

function buildCssFilter(layer: ImageLayer): string {
  const f = layer.style.filters;
  const parts: string[] = [];
  if (f.brightness !== 0) parts.push(`brightness(${100 + f.brightness}%)`);
  if (f.contrast !== 0) parts.push(`contrast(${100 + f.contrast}%)`);
  if (f.saturation !== 0) parts.push(`saturate(${100 + f.saturation}%)`);
  if (f.blur > 0) parts.push(`blur(${f.blur}px)`);
  if (f.blackAndWhite) {
    parts.push('grayscale(100%) contrast(140%)');
  } else if (f.grayscale) {
    parts.push('grayscale(100%)');
  }
  return parts.length ? parts.join(' ') : 'none';
}

async function drawImageLayer(ctx: CanvasRenderingContext2D, layer: ImageLayer): Promise<void> {
  const { width: w, height: h, style } = layer;
  const cx = w / 2;
  const cy = h / 2;

  ctx.save();
  if (style.shadowColor && (style.shadowBlur ?? 0) > 0) {
    ctx.shadowColor = style.shadowColor;
    ctx.shadowBlur = style.shadowBlur ?? 0;
    ctx.shadowOffsetX = style.shadowOffsetX ?? 0;
    ctx.shadowOffsetY = style.shadowOffsetY ?? 0;
  }

  const clipPath = () => {
    if (style.cropShape === 'circle') {
      ctx.beginPath();
      ctx.arc(cx, cy, Math.min(w, h) / 2, 0, Math.PI * 2);
      ctx.closePath();
    } else if (style.cropShape === 'rounded' || style.borderRadius > 0) {
      drawRoundedRectPath(ctx, 0, 0, w, h, style.borderRadius || 16);
    } else {
      ctx.beginPath();
      ctx.rect(0, 0, w, h);
    }
  };

  // Fill background for shadow & placeholder
  if (!layer.src) {
    clipPath();
    ctx.fillStyle = style.placeholderBg || '#E6EEF9';
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.save();
    clipPath();
    ctx.clip();

    // Subtle geometric studio placeholder pattern
    ctx.strokeStyle = 'rgba(26, 107, 255, 0.16)';
    ctx.lineWidth = Math.max(2, Math.min(w, h) * 0.004);
    ctx.beginPath();
    ctx.moveTo(0, h);
    ctx.lineTo(w * 0.34, h * 0.56);
    ctx.lineTo(w * 0.62, h * 0.78);
    ctx.lineTo(w * 0.82, h * 0.48);
    ctx.lineTo(w, h * 0.72);
    ctx.stroke();

    ctx.fillStyle = 'rgba(26, 107, 255, 0.14)';
    ctx.beginPath();
    ctx.arc(w * 0.25, h * 0.28, Math.min(w, h) * 0.08, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#3B5998';
    const fontSize = clamp(Math.round(Math.min(w, h) * 0.065), 18, 40);
    ctx.font = `600 ${fontSize}px "PingFang SC", "Microsoft YaHei", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(style.placeholderLabel || '点击替换图片素材', cx, cy);
    ctx.restore();
  } else {
    try {
      const img = await loadImage(layer.src);
      // Draw shadow silhouette first if shadow set
      if (style.shadowColor && (style.shadowBlur ?? 0) > 0) {
        clipPath();
        ctx.fillStyle = 'rgba(0,0,0,0.01)';
        ctx.fill();
      }
      ctx.shadowColor = 'transparent';
      ctx.save();
      clipPath();
      ctx.clip();
      ctx.filter = buildCssFilter(layer);
      if (style.flipX || style.flipY) {
        ctx.translate(cx, cy);
        ctx.scale(style.flipX ? -1 : 1, style.flipY ? -1 : 1);
        ctx.translate(-cx, -cy);
      }
      drawImageWithFit(
        ctx,
        img,
        0,
        0,
        w,
        h,
        style.fitMode || 'cover',
        style.focalX ?? 0.5,
        style.focalY ?? 0.5,
        style.zoom ?? 1,
      );
      ctx.restore();
    } catch {
      clipPath();
      ctx.fillStyle = '#E2E8F0';
      ctx.fill();
    }
  }

  // Border
  if (style.borderColor && (style.borderWidth ?? 0) > 0) {
    ctx.shadowColor = 'transparent';
    clipPath();
    ctx.strokeStyle = style.borderColor;
    ctx.lineWidth = style.borderWidth ?? 2;
    ctx.stroke();
  }
  ctx.restore();
}

function drawShapeLayer(ctx: CanvasRenderingContext2D, layer: ShapeLayer): void {
  const { width: w, height: h, style } = layer;
  ctx.save();

  if (style.shadowColor && (style.shadowBlur ?? 0) > 0) {
    ctx.shadowColor = style.shadowColor;
    ctx.shadowBlur = style.shadowBlur ?? 0;
    ctx.shadowOffsetX = style.shadowOffsetX ?? 0;
    ctx.shadowOffsetY = style.shadowOffsetY ?? 0;
  }

  ctx.fillStyle = style.fill;
  if (style.strokeColor && (style.strokeWidth ?? 0) > 0) {
    ctx.strokeStyle = style.strokeColor;
    ctx.lineWidth = style.strokeWidth ?? 2;
  }

  const shouldFill = style.fill && style.fill !== 'transparent';
  const shouldStroke = Boolean(style.strokeColor && (style.strokeWidth ?? 0) > 0);

  switch (style.shapeKind) {
    case 'rect': {
      ctx.beginPath();
      ctx.rect(0, 0, w, h);
      if (shouldFill) ctx.fill();
      if (shouldStroke) ctx.stroke();
      break;
    }
    case 'roundedRect':
    case 'highlightBlock': {
      drawRoundedRectPath(ctx, 0, 0, w, h, style.borderRadius ?? Math.min(w, h) * 0.16);
      if (shouldFill) ctx.fill();
      if (shouldStroke) ctx.stroke();
      break;
    }
    case 'circle': {
      ctx.beginPath();
      ctx.ellipse(w / 2, h / 2, w / 2, h / 2, 0, 0, Math.PI * 2);
      if (shouldFill) ctx.fill();
      if (shouldStroke) ctx.stroke();
      break;
    }
    case 'triangle': {
      ctx.beginPath();
      ctx.moveTo(w / 2, 0);
      ctx.lineTo(w, h);
      ctx.lineTo(0, h);
      ctx.closePath();
      if (shouldFill) ctx.fill();
      if (shouldStroke) ctx.stroke();
      break;
    }
    case 'arrow': {
      const shaftH = h * 0.36;
      const headW = Math.min(w * 0.42, h * 0.8);
      ctx.beginPath();
      ctx.moveTo(0, (h - shaftH) / 2);
      ctx.lineTo(w - headW, (h - shaftH) / 2);
      ctx.lineTo(w - headW, 0);
      ctx.lineTo(w, h / 2);
      ctx.lineTo(w - headW, h);
      ctx.lineTo(w - headW, (h + shaftH) / 2);
      ctx.lineTo(0, (h + shaftH) / 2);
      ctx.closePath();
      if (shouldFill) ctx.fill();
      if (shouldStroke) ctx.stroke();
      break;
    }
    case 'speechBubble': {
      const tailH = Math.min(h * 0.24, 34);
      const bodyH = h - tailH;
      const r = Math.min(style.borderRadius ?? 20, bodyH / 2, w / 2);
      ctx.beginPath();
      ctx.moveTo(r, 0);
      ctx.arcTo(w, 0, w, bodyH, r);
      ctx.arcTo(w, bodyH, 0, bodyH, r);
      ctx.lineTo(w * 0.34, bodyH);
      ctx.lineTo(w * 0.2, h);
      ctx.lineTo(w * 0.22, bodyH);
      ctx.arcTo(0, bodyH, 0, 0, r);
      ctx.arcTo(0, 0, w, 0, r);
      ctx.closePath();
      if (shouldFill) ctx.fill();
      if (shouldStroke) ctx.stroke();
      break;
    }
    case 'tag': {
      const tip = Math.min(h * 0.45, w * 0.2);
      ctx.beginPath();
      ctx.moveTo(tip, 0);
      ctx.lineTo(w, 0);
      ctx.lineTo(w, h);
      ctx.lineTo(tip, h);
      ctx.lineTo(0, h / 2);
      ctx.closePath();
      if (shouldFill) ctx.fill();
      if (shouldStroke) ctx.stroke();
      // punch dot
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(tip * 0.9, h / 2, Math.max(4, h * 0.09), 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'star': {
      const spikes = 5;
      const cx = w / 2;
      const cy = h / 2;
      const outerR = Math.min(w, h) / 2;
      const innerR = outerR * 0.46;
      ctx.beginPath();
      for (let i = 0; i < spikes * 2; i++) {
        const rad = (i * Math.PI) / spikes - Math.PI / 2;
        const r = i % 2 === 0 ? outerR : innerR;
        const px = cx + Math.cos(rad) * r;
        const py = cy + Math.sin(rad) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      if (shouldFill) ctx.fill();
      if (shouldStroke) ctx.stroke();
      break;
    }
    case 'underline':
    case 'divider': {
      drawRoundedRectPath(ctx, 0, h * 0.2, w, Math.max(4, h * 0.6), h * 0.3);
      if (shouldFill) ctx.fill();
      break;
    }
    case 'handCircle': {
      ctx.strokeStyle = style.strokeColor || style.fill;
      ctx.lineWidth = Math.max(4, style.strokeWidth ?? Math.min(w, h) * 0.05);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.ellipse(w / 2, h / 2, w * 0.46, h * 0.44, -0.05, 0.15, Math.PI * 2.08);
      ctx.stroke();
      break;
    }
    case 'handArrow': {
      ctx.strokeStyle = style.strokeColor || style.fill;
      ctx.lineWidth = Math.max(5, style.strokeWidth ?? Math.min(w, h) * 0.08);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(w * 0.08, h * 0.72);
      ctx.quadraticCurveTo(w * 0.45, h * 0.15, w * 0.88, h * 0.45);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(w * 0.7, h * 0.24);
      ctx.lineTo(w * 0.9, h * 0.46);
      ctx.lineTo(w * 0.68, h * 0.64);
      ctx.stroke();
      break;
    }
    case 'numberBadge': {
      ctx.beginPath();
      ctx.arc(w / 2, h / 2, Math.min(w, h) / 2, 0, Math.PI * 2);
      if (shouldFill) ctx.fill();
      if (shouldStroke) ctx.stroke();
      ctx.shadowColor = 'transparent';
      ctx.fillStyle = style.badgeTextColor || '#FFFFFF';
      ctx.font = `800 ${Math.round(Math.min(w, h) * 0.52)}px "PingFang SC", "Microsoft YaHei", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(style.badgeText || '01', w / 2, h / 2 + 1);
      break;
    }
    case 'checkmark': {
      ctx.beginPath();
      ctx.arc(w / 2, h / 2, Math.min(w, h) / 2, 0, Math.PI * 2);
      if (shouldFill) ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.strokeStyle = style.badgeTextColor || '#FFFFFF';
      ctx.lineWidth = Math.max(4, Math.min(w, h) * 0.12);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(w * 0.27, h * 0.52);
      ctx.lineTo(w * 0.44, h * 0.69);
      ctx.lineTo(w * 0.74, h * 0.34);
      ctx.stroke();
      break;
    }
    case 'warning': {
      ctx.beginPath();
      ctx.moveTo(w / 2, h * 0.06);
      ctx.lineTo(w * 0.95, h * 0.92);
      ctx.lineTo(w * 0.05, h * 0.92);
      ctx.closePath();
      if (shouldFill) ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.fillStyle = style.badgeTextColor || '#FFFFFF';
      ctx.font = `900 ${Math.round(Math.min(w, h) * 0.52)}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('!', w / 2, h * 0.64);
      break;
    }
    case 'iconSparkle': {
      const cx = w / 2;
      const cy = h / 2;
      ctx.beginPath();
      ctx.moveTo(cx, 0);
      ctx.quadraticCurveTo(cx, cy, w, cy);
      ctx.quadraticCurveTo(cx, cy, cx, h);
      ctx.quadraticCurveTo(cx, cy, 0, cy);
      ctx.quadraticCurveTo(cx, cy, cx, 0);
      ctx.closePath();
      if (shouldFill) ctx.fill();
      break;
    }
    case 'iconFire': {
      ctx.beginPath();
      ctx.moveTo(w * 0.52, h * 0.05);
      ctx.bezierCurveTo(w * 0.85, h * 0.35, w * 0.92, h * 0.72, w * 0.5, h * 0.96);
      ctx.bezierCurveTo(w * 0.08, h * 0.72, w * 0.18, h * 0.38, w * 0.4, h * 0.22);
      ctx.bezierCurveTo(w * 0.38, h * 0.38, w * 0.5, h * 0.36, w * 0.52, h * 0.05);
      ctx.closePath();
      if (shouldFill) ctx.fill();
      break;
    }
    case 'iconCrown': {
      ctx.beginPath();
      ctx.moveTo(w * 0.08, h * 0.84);
      ctx.lineTo(w * 0.14, h * 0.28);
      ctx.lineTo(w * 0.36, h * 0.52);
      ctx.lineTo(w * 0.5, h * 0.16);
      ctx.lineTo(w * 0.64, h * 0.52);
      ctx.lineTo(w * 0.86, h * 0.28);
      ctx.lineTo(w * 0.92, h * 0.84);
      ctx.closePath();
      if (shouldFill) ctx.fill();
      break;
    }
    case 'iconShield': {
      ctx.beginPath();
      ctx.moveTo(w * 0.5, h * 0.05);
      ctx.lineTo(w * 0.9, h * 0.22);
      ctx.lineTo(w * 0.86, h * 0.62);
      ctx.quadraticCurveTo(w * 0.76, h * 0.85, w * 0.5, h * 0.96);
      ctx.quadraticCurveTo(w * 0.24, h * 0.85, w * 0.14, h * 0.62);
      ctx.lineTo(w * 0.1, h * 0.22);
      ctx.closePath();
      if (shouldFill) ctx.fill();
      break;
    }
    case 'iconPhone':
    case 'iconWechat':
    case 'iconLocation': {
      drawRoundedRectPath(ctx, 0, 0, w, h, Math.min(w, h) * 0.26);
      if (shouldFill) ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.fillStyle = style.badgeTextColor || '#FFFFFF';
      ctx.font = `700 ${Math.round(Math.min(w, h) * 0.45)}px "PingFang SC", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const glyph = style.shapeKind === 'iconPhone' ? '电' : style.shapeKind === 'iconWechat' ? '微' : '址';
      ctx.fillText(glyph, w / 2, h / 2 + 1);
      break;
    }
  }

  ctx.restore();
}

interface TextSegment {
  text: string;
  highlighted: boolean;
}

function splitHighlightedSegments(line: string, keywords?: string[]): TextSegment[] {
  const valid = (keywords || []).map((k) => k.trim()).filter(Boolean);
  if (!valid.length || !line) return [{ text: line, highlighted: false }];

  const escaped = valid
    .sort((a, b) => b.length - a.length)
    .map((k) => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  const regex = new RegExp(`(${escaped.join('|')})`, 'g');
  const parts = line.split(regex).filter((p) => p.length > 0);
  return parts.map((p) => ({
    text: p,
    highlighted: valid.includes(p),
  }));
}

function measureTextWithTracking(
  ctx: CanvasRenderingContext2D,
  text: string,
  letterSpacing: number,
): number {
  if (!text) return 0;
  const base = ctx.measureText(text).width;
  if (!letterSpacing) return base;
  return base + Math.max(0, text.length - 1) * letterSpacing;
}

function wrapChineseText(
  ctx: CanvasRenderingContext2D,
  content: string,
  maxWidth: number,
  letterSpacing: number,
): string[] {
  const paragraphs = (content || '').split('\n');
  const lines: string[] = [];

  for (const para of paragraphs) {
    if (!para) {
      lines.push('');
      continue;
    }
    let current = '';
    const chars = Array.from(para);
    for (const ch of chars) {
      const next = current + ch;
      if (current && measureTextWithTracking(ctx, next, letterSpacing) > maxWidth) {
        lines.push(current);
        current = ch;
      } else {
        current = next;
      }
    }
    if (current) lines.push(current);
  }
  return lines;
}

function drawTextRun(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  letterSpacing: number,
  strokeWidth: number,
): number {
  if (!letterSpacing) {
    if (strokeWidth > 0) ctx.strokeText(text, x, y);
    ctx.fillText(text, x, y);
    return ctx.measureText(text).width;
  }
  let cursor = x;
  const chars = Array.from(text);
  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    if (strokeWidth > 0) ctx.strokeText(ch, cursor, y);
    ctx.fillText(ch, cursor, y);
    cursor += ctx.measureText(ch).width + letterSpacing;
  }
  return cursor - x - (chars.length > 0 ? letterSpacing : 0);
}

function drawTextLayer(ctx: CanvasRenderingContext2D, layer: TextLayer): void {
  const { width: boxW, height: boxH, style } = layer;
  const content = layer.content || '';
  if (!content.trim()) return;

  ctx.save();
  const padX = style.backgroundPaddingX ?? (style.backgroundColor ? 18 : 0);
  const padY = style.backgroundPaddingY ?? (style.backgroundColor ? 10 : 0);

  if (style.backgroundColor && style.backgroundColor !== 'transparent') {
    ctx.save();
    if (style.shadowColor && (style.shadowBlur ?? 0) > 0) {
      ctx.shadowColor = style.shadowColor;
      ctx.shadowBlur = style.shadowBlur ?? 0;
      ctx.shadowOffsetX = style.shadowOffsetX ?? 0;
      ctx.shadowOffsetY = style.shadowOffsetY ?? 0;
    }
    drawRoundedRectPath(ctx, 0, 0, boxW, boxH, style.backgroundRadius ?? 12);
    ctx.fillStyle = style.backgroundColor;
    ctx.fill();
    ctx.restore();
  }

  // Vertical writing mode
  if (style.writingMode === 'vertical') {
    const fontSize = style.fontSize;
    const colSpacing = fontSize * (style.lineHeight || 1.25);
    const charStep = fontSize + (style.letterSpacing || 4);
    const cols = content.split('\n');
    const totalW = cols.length * colSpacing;
    const startX = style.align === 'left'
      ? padX + fontSize / 2
      : style.align === 'right'
        ? boxW - padX - fontSize / 2
        : (boxW + totalW) / 2 - colSpacing / 2;

    ctx.font = `${style.fontWeight} ${fontSize}px ${style.fontFamily}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if (style.shadowColor && (style.shadowBlur ?? 0) > 0 && !style.backgroundColor) {
      ctx.shadowColor = style.shadowColor;
      ctx.shadowBlur = style.shadowBlur ?? 0;
      ctx.shadowOffsetX = style.shadowOffsetX ?? 0;
      ctx.shadowOffsetY = style.shadowOffsetY ?? 0;
    }
    const strokeW = style.strokeWidth ?? 0;
    if (strokeW > 0 && style.strokeColor) {
      ctx.strokeStyle = style.strokeColor;
      ctx.lineWidth = strokeW * 2;
      ctx.lineJoin = 'round';
    }

    cols.forEach((col, colIdx) => {
      const x = startX - colIdx * colSpacing;
      let y = padY + fontSize / 2;
      const chars = Array.from(col);
      for (const ch of chars) {
        const isHl = (style.highlightKeywords || []).some((kw) => kw && kw.includes(ch));
        ctx.fillStyle = isHl && style.highlightColor ? style.highlightColor : style.color;
        if (strokeW > 0 && style.strokeColor) ctx.strokeText(ch, x, y);
        ctx.fillText(ch, x, y);
        y += charStep;
      }
    });
    ctx.restore();
    return;
  }

  // Horizontal writing mode with optional auto-shrink
  const availW = Math.max(20, boxW - padX * 2);
  const availH = Math.max(20, boxH - padY * 2);
  let fontSize = style.fontSize;
  const minFont = style.minFontSize ?? Math.max(16, Math.round(style.fontSize * 0.45));
  const tracking = style.letterSpacing || 0;
  const lineHeightRatio = style.lineHeight || 1.25;

  let lines: string[] = [];
  for (let attempt = 0; attempt < 18; attempt++) {
    ctx.font = `${style.fontWeight} ${fontSize}px ${style.fontFamily}`;
    lines = wrapChineseText(ctx, content, availW, tracking);
    const totalH = lines.length * fontSize * lineHeightRatio;
    if (!style.autoShrink || totalH <= availH || fontSize <= minFont) break;
    fontSize = Math.max(minFont, Math.floor(fontSize * 0.92));
  }

  const lineH = fontSize * lineHeightRatio;
  const totalTextH = lines.length * lineH;
  const startY = style.backgroundColor
    ? Math.max(padY, (boxH - totalTextH) / 2)
    : padY;

  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';

  if (style.shadowColor && (style.shadowBlur ?? 0) > 0 && !style.backgroundColor) {
    ctx.shadowColor = style.shadowColor;
    ctx.shadowBlur = style.shadowBlur ?? 0;
    ctx.shadowOffsetX = style.shadowOffsetX ?? 0;
    ctx.shadowOffsetY = style.shadowOffsetY ?? 0;
  }

  const strokeW = style.strokeWidth ?? 0;
  if (strokeW > 0 && style.strokeColor) {
    ctx.strokeStyle = style.strokeColor;
    ctx.lineWidth = strokeW * 2;
    ctx.lineJoin = 'round';
  }

  lines.forEach((line, idx) => {
    const segments = splitHighlightedSegments(line, style.highlightKeywords);
    // Measure total line width with per-segment weights
    let lineWidth = 0;
    segments.forEach((seg, sIdx) => {
      const weight = seg.highlighted && style.highlightBold ? Math.min(900, Math.max(700, style.fontWeight + 200)) : style.fontWeight;
      ctx.font = `${weight} ${fontSize}px ${style.fontFamily}`;
      lineWidth += measureTextWithTracking(ctx, seg.text, tracking);
      if (sIdx < segments.length - 1 && tracking) lineWidth += tracking;
    });

    let x = padX;
    if (style.align === 'center') {
      x = padX + (availW - lineWidth) / 2;
    } else if (style.align === 'right') {
      x = boxW - padX - lineWidth;
    }
    const y = startY + idx * lineH + (lineH - fontSize) * 0.12;

    segments.forEach((seg) => {
      const weight = seg.highlighted && style.highlightBold ? Math.min(900, Math.max(700, style.fontWeight + 200)) : style.fontWeight;
      ctx.font = `${weight} ${fontSize}px ${style.fontFamily}`;
      const segW = measureTextWithTracking(ctx, seg.text, tracking);

      if (seg.highlighted && style.highlightBgColor) {
        ctx.save();
        ctx.shadowColor = 'transparent';
        ctx.fillStyle = style.highlightBgColor;
        drawRoundedRectPath(ctx, x - 6, y - 2, segW + 12, fontSize * 1.12, 8);
        ctx.fill();
        ctx.restore();
      }

      ctx.fillStyle = seg.highlighted && style.highlightColor ? style.highlightColor : style.color;
      drawTextRun(ctx, seg.text, x, y, tracking, strokeW);
      x += segW + (tracking || 0);
    });
  });

  ctx.restore();
}

function drawGridOverlay(ctx: CanvasRenderingContext2D, width: number, height: number, gridSize: number): void {
  ctx.save();
  ctx.strokeStyle = 'rgba(26, 107, 255, 0.14)';
  ctx.lineWidth = 1;
  for (let x = gridSize; x < width; x += gridSize) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height);
    ctx.stroke();
  }
  for (let y = gridSize; y < height; y += gridSize) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
  }
  // Center axes
  ctx.strokeStyle = 'rgba(26, 107, 255, 0.3)';
  ctx.setLineDash([8, 6]);
  ctx.beginPath();
  ctx.moveTo(width / 2, 0);
  ctx.lineTo(width / 2, height);
  ctx.moveTo(0, height / 2);
  ctx.lineTo(width, height / 2);
  ctx.stroke();
  ctx.restore();
}

function drawSafeAreaOverlay(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  safe: SafeAreaSpec,
): void {
  ctx.save();
  const top = Math.round(height * (safe.top ?? 0.08));
  const bottom = Math.round(height * (safe.bottom ?? 0.12));
  const left = Math.round(width * (safe.left ?? 0.06));
  const right = Math.round(width * (safe.right ?? 0.06));

  // Shaded unsafe zones
  ctx.fillStyle = 'rgba(239, 68, 68, 0.10)';
  ctx.fillRect(0, 0, width, top);
  ctx.fillRect(0, height - bottom, width, bottom);
  ctx.fillRect(0, top, left, height - top - bottom);
  ctx.fillRect(width - right, top, right, height - top - bottom);

  // Dashed safe zone border
  ctx.strokeStyle = 'rgba(239, 68, 68, 0.75)';
  ctx.lineWidth = Math.max(2, width * 0.0025);
  ctx.setLineDash([12, 8]);
  ctx.strokeRect(left, top, width - left - right, height - top - bottom);

  // Optional center crop guide (e.g. 1:1 preview inside 3:4)
  if (safe.centerCropRatio) {
    let cropW = width;
    let cropH = width / safe.centerCropRatio;
    if (cropH > height) {
      cropH = height;
      cropW = height * safe.centerCropRatio;
    }
    const cx = (width - cropW) / 2;
    const cy = (height - cropH) / 2;
    ctx.strokeStyle = 'rgba(26, 107, 255, 0.78)';
    ctx.setLineDash([10, 6]);
    ctx.strokeRect(cx, cy, cropW, cropH);
  }

  // Label
  const labelSize = clamp(Math.round(width * 0.022), 16, 28);
  ctx.setLineDash([]);
  ctx.fillStyle = 'rgba(220, 38, 38, 0.88)';
  ctx.font = `600 ${labelSize}px "PingFang SC", sans-serif`;
  ctx.fillText(`安全区参考：${safe.name}（导出时自动隐藏）`, left + 12, Math.max(labelSize + 10, top - 12));
  ctx.restore();
}

function drawExportWatermark(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  text: string,
  opacity: number,
): void {
  if (!text.trim()) return;
  ctx.save();
  ctx.globalAlpha = clamp(opacity, 0.05, 1);
  const fontSize = clamp(Math.round(Math.min(width, height) * 0.032), 18, 48);
  ctx.font = `600 ${fontSize}px "PingFang SC", "Microsoft YaHei", sans-serif`;
  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = 'rgba(15, 29, 58, 0.45)';
  ctx.lineWidth = 3;
  ctx.textAlign = 'right';
  ctx.textBaseline = 'bottom';
  const x = width - Math.round(width * 0.035);
  const y = height - Math.round(height * 0.03);
  ctx.strokeText(text, x, y);
  ctx.fillText(text, x, y);
  ctx.restore();
}

export async function renderSceneToCanvas(
  canvas: HTMLCanvasElement,
  doc: RenderDoc,
  opts: RenderOptions = {},
): Promise<void> {
  const scale = opts.scale ?? 1;
  const targetW = Math.max(1, Math.round(doc.width * scale));
  const targetH = Math.max(1, Math.round(doc.height * scale));

  if (canvas.width !== targetW || canvas.height !== targetH) {
    canvas.width = targetW;
    canvas.height = targetH;
  }

  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('浏览器不支持 2D Canvas 上下文');

  ctx.clearRect(0, 0, targetW, targetH);
  ctx.save();
  ctx.scale(scale, scale);

  await drawBackground(ctx, doc, opts);

  const sorted = [...doc.layers]
    .filter((l) => l.visible)
    .sort((a, b) => a.zIndex - b.zIndex);

  for (const layer of sorted) {
    ctx.save();
    ctx.globalAlpha = clamp(layer.opacity, 0, 1);
    const cx = layer.x + layer.width / 2;
    const cy = layer.y + layer.height / 2;
    ctx.translate(cx, cy);
    if (layer.rotation) {
      ctx.rotate((layer.rotation * Math.PI) / 180);
    }
    ctx.translate(-layer.width / 2, -layer.height / 2);

    if (layer.type === 'shape') {
      drawShapeLayer(ctx, layer);
    } else if (layer.type === 'image') {
      await drawImageLayer(ctx, layer);
    } else if (layer.type === 'text') {
      drawTextLayer(ctx, layer);
    }
    ctx.restore();
  }

  if (opts.watermarkText && opts.isExport) {
    drawExportWatermark(ctx, doc.width, doc.height, opts.watermarkText, opts.watermarkOpacity ?? 0.55);
  }

  if (opts.showGrid && !opts.isExport) {
    drawGridOverlay(ctx, doc.width, doc.height, opts.gridSize || 60);
  }

  if (opts.showSafeArea && opts.safeArea && !opts.isExport) {
    drawSafeAreaOverlay(ctx, doc.width, doc.height, opts.safeArea);
  }

  ctx.restore();
}

export async function generateThumbnailDataUrl(
  doc: RenderDoc,
  maxDimension = 320,
): Promise<string> {
  const scale = Math.min(maxDimension / doc.width, maxDimension / doc.height, 1);
  const canvas = document.createElement('canvas');
  await renderSceneToCanvas(canvas, doc, { scale, isExport: true });
  const url = canvas.toDataURL('image/jpeg', 0.82);
  canvas.width = 1;
  canvas.height = 1;
  return url;
}

export const MAX_SAFE_CANVAS_PIXELS = 26_000_000; // ~5100x5100 safe across desktop/mobile
export const MAX_SAFE_CANVAS_EDGE = 8192;

export function checkExportMemorySafety(width: number, height: number, scale: number): {
  safe: boolean;
  outputWidth: number;
  outputHeight: number;
  warning?: string;
} {
  const outputWidth = Math.round(width * scale);
  const outputHeight = Math.round(height * scale);
  const pixels = outputWidth * outputHeight;
  if (outputWidth > MAX_SAFE_CANVAS_EDGE || outputHeight > MAX_SAFE_CANVAS_EDGE || pixels > MAX_SAFE_CANVAS_PIXELS) {
    return {
      safe: false,
      outputWidth,
      outputHeight,
      warning: `导出分辨率 ${outputWidth}×${outputHeight}（${(pixels / 1e6).toFixed(1)}MP）可能超出部分浏览器或手机内存上限，建议降低导出倍率至 1× 或 2×。`,
    };
  }
  return { safe: true, outputWidth, outputHeight };
}

export async function exportSceneToBlob(
  doc: RenderDoc,
  options: ExportOptions,
): Promise<Blob> {
  const canvas = document.createElement('canvas');
  await renderSceneToCanvas(canvas, doc, {
    scale: options.scale,
    transparentBg: options.format !== 'jpeg' && options.transparentBg,
    includeBackground: options.includeBackground,
    watermarkText: options.includeWatermark ? options.watermarkText : undefined,
    watermarkOpacity: options.watermarkOpacity ?? 0.55,
    isExport: true,
  });

  const mime =
    options.format === 'jpeg'
      ? 'image/jpeg'
      : options.format === 'webp'
        ? 'image/webp'
        : 'image/png';

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => {
        if (b) resolve(b);
        else reject(new Error('导出图片失败：画布尺寸可能超出浏览器限制'));
      },
      mime,
      options.format === 'png' ? undefined : options.quality,
    );
  });

  // Release canvas memory
  canvas.width = 1;
  canvas.height = 1;
  return blob;
}
