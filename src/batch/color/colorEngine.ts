import type { ColorGradingConfig } from '../../types/batch';
import { loadImage } from '../../utils/file';
import { clamp } from '../../utils/id';

export interface ColorPresetDef {
  id: string;
  label: string;
  values: Partial<ColorGradingConfig>;
}

export const COLOR_PRESETS: ColorPresetDef[] = [
  {
    id: 'none',
    label: '原图无调整',
    values: { brightness: 0, contrast: 0, saturation: 0, warmth: 0, tint: 0, clarity: 0, grayscale: false, blackAndWhite: false, vintage: false },
  },
  {
    id: 'natural',
    label: '自然增强',
    values: { brightness: 6, contrast: 10, saturation: 12, warmth: 4, tint: 0, clarity: 18, grayscale: false, blackAndWhite: false, vintage: false },
  },
  {
    id: 'ecommerce-white',
    label: '电商白底',
    values: { brightness: 14, contrast: 16, saturation: 8, warmth: -4, tint: 0, clarity: 28, grayscale: false, blackAndWhite: false, vintage: false },
  },
  {
    id: 'fresh-bright',
    label: '清新明亮',
    values: { brightness: 12, contrast: 6, saturation: 16, warmth: -6, tint: 4, clarity: 10, grayscale: false, blackAndWhite: false, vintage: false },
  },
  {
    id: 'bw-pro',
    label: '黑白高级',
    values: { brightness: 4, contrast: 26, saturation: -100, warmth: 0, tint: 0, clarity: 24, grayscale: false, blackAndWhite: true, vintage: false },
  },
  {
    id: 'cool-tech',
    label: '冷色科技',
    values: { brightness: 2, contrast: 18, saturation: 6, warmth: -22, tint: -4, clarity: 22, grayscale: false, blackAndWhite: false, vintage: false },
  },
  {
    id: 'warm-life',
    label: '暖色生活',
    values: { brightness: 8, contrast: 8, saturation: 10, warmth: 20, tint: 4, clarity: 8, grayscale: false, blackAndWhite: false, vintage: false },
  },
  {
    id: 'product-pop',
    label: '产品突出',
    values: { brightness: 6, contrast: 22, saturation: 18, warmth: 2, tint: 0, clarity: 35, grayscale: false, blackAndWhite: false, vintage: false },
  },
];

export function applyColorGradingToContext(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  config: ColorGradingConfig,
): void {
  const needsPixelPass =
    config.warmth !== 0 ||
    config.tint !== 0 ||
    config.clarity > 0 ||
    config.vintage ||
    config.blackAndWhite ||
    config.grayscale ||
    config.brightness !== 0 ||
    config.contrast !== 0 ||
    config.saturation !== 0;

  if (!needsPixelPass) return;

  const imgData = ctx.getImageData(0, 0, width, height);
  const d = imgData.data;

  const bOffset = (config.brightness / 100) * 90;
  const cVal = (config.contrast / 100) * 1.1;
  const cFactor = (1 + cVal) / Math.max(0.1, 1 - cVal * 0.45);
  const satFactor = 1 + config.saturation / 100;
  const warmR = config.warmth * 0.65;
  const warmB = -config.warmth * 0.65;
  const tintG = -config.tint * 0.45;
  const tintR = config.tint * 0.22;

  for (let i = 0; i < d.length; i += 4) {
    let r = d[i];
    let g = d[i + 1];
    let b = d[i + 2];

    // Brightness
    r += bOffset;
    g += bOffset;
    b += bOffset;

    // Contrast
    r = (r - 128) * cFactor + 128;
    g = (g - 128) * cFactor + 128;
    b = (b - 128) * cFactor + 128;

    // Warmth & Tint
    r += warmR + tintR;
    g += tintG;
    b += warmB + tintR;

    // Saturation
    const luma = 0.299 * r + 0.587 * g + 0.114 * b;
    r = luma + (r - luma) * satFactor;
    g = luma + (g - luma) * satFactor;
    b = luma + (b - luma) * satFactor;

    if (config.vintage) {
      const vr = r * 0.88 + g * 0.18 + b * 0.06 + 10;
      const vg = r * 0.1 + g * 0.82 + b * 0.08 + 6;
      const vb = r * 0.06 + g * 0.12 + b * 0.68 + 8;
      r = vr;
      g = vg;
      b = vb;
    }

    if (config.blackAndWhite) {
      const bw = clamp(0.299 * r + 0.587 * g + 0.114 * b, 0, 255);
      const sharpBw = (bw - 128) * 1.35 + 128;
      r = sharpBw;
      g = sharpBw;
      b = sharpBw;
    } else if (config.grayscale) {
      const gray = 0.299 * r + 0.587 * g + 0.114 * b;
      r = gray;
      g = gray;
      b = gray;
    }

    d[i] = clamp(r, 0, 255);
    d[i + 1] = clamp(g, 0, 255);
    d[i + 2] = clamp(b, 0, 255);
  }

  // Lightweight clarity / local contrast sharpening pass
  if (config.clarity > 0 && width > 4 && height > 4) {
    const amount = (config.clarity / 100) * 0.55;
    const copy = new Uint8ClampedArray(d);
    const stride = width * 4;
    for (let y = 1; y < height - 1; y++) {
      for (let x = 1; x < width - 1; x++) {
        const idx = y * stride + x * 4;
        for (let c = 0; c < 3; c++) {
          const center = copy[idx + c];
          const avg =
            (copy[idx - 4 + c] +
              copy[idx + 4 + c] +
              copy[idx - stride + c] +
              copy[idx + stride + c]) *
            0.25;
          d[idx + c] = clamp(center + (center - avg) * amount, 0, 255);
        }
      }
    }
  }

  ctx.putImageData(imgData, 0, 0);
}

export async function processImageColorGrading(
  file: File,
  config: ColorGradingConfig,
): Promise<{ blob: Blob; width: number; height: number; mime: string }> {
  const url = URL.createObjectURL(file);
  try {
    const img = await loadImage(url);
    const w = img.naturalWidth;
    const h = img.naturalHeight;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) throw new Error('Canvas 上下文初始化失败');

    ctx.drawImage(img, 0, 0, w, h);
    applyColorGradingToContext(ctx, w, h, config);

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

    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (b) => (b ? resolve(b) : reject(new Error('调色导出失败'))),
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
