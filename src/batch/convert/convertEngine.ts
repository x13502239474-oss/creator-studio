import type { ConvertConfig } from '../../types/batch';
import { loadImage } from '../../utils/file';
import { clamp } from '../../utils/id';

export async function processImageConvert(
  file: File,
  config: ConvertConfig,
): Promise<{ blob: Blob; width: number; height: number; mime: string; ext: string }> {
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
      config.targetFormat === 'jpeg'
        ? 'image/jpeg'
        : config.targetFormat === 'webp'
          ? 'image/webp'
          : 'image/png';
    const ext = config.targetFormat === 'jpeg' ? 'jpg' : config.targetFormat;

    if (mime === 'image/jpeg') {
      ctx.fillStyle = config.jpgBgColor || '#FFFFFF';
      ctx.fillRect(0, 0, w, h);
    } else {
      ctx.clearRect(0, 0, w, h);
    }
    ctx.drawImage(img, 0, 0, w, h);

    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (b) => (b ? resolve(b) : reject(new Error('格式转换失败'))),
        mime,
        mime === 'image/png' ? undefined : clamp(config.quality, 0.1, 1),
      );
    });
    canvas.width = 1;
    canvas.height = 1;
    return { blob, width: w, height: h, mime, ext };
  } finally {
    URL.revokeObjectURL(url);
  }
}
