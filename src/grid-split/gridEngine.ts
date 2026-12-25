import { loadImage } from '../utils/file';
import { clamp } from '../utils/id';

export interface GridSplitConfig {
  rows: number;
  cols: number;
  tileWidth: number;
  tileHeight: number;
  lockSquare: boolean;
  zoom: number; // 1..3
  panX: number; // -1..1
  panY: number; // -1..1
  format: 'png' | 'jpeg' | 'webp';
  quality: number;
  gapPreviewPx: number;
}

export interface GridSliceResult {
  index: number; // 1-based
  row: number;
  col: number;
  filename: string;
  blob: Blob;
  previewUrl: string;
  width: number;
  height: number;
}

export interface GridSplitOutput {
  slices: GridSliceResult[];
  overviewBlob: Blob;
  overviewUrl: string;
}

export function computeGridCropRect(
  imgW: number,
  imgH: number,
  totalAspect: number,
  zoom: number,
  panX: number,
  panY: number,
): { sx: number; sy: number; sw: number; sh: number } {
  const imgAspect = imgW / Math.max(1, imgH);
  let baseW = imgW;
  let baseH = imgH;
  if (imgAspect > totalAspect) {
    baseH = imgH;
    baseW = imgH * totalAspect;
  } else {
    baseW = imgW;
    baseH = imgW / totalAspect;
  }

  const safeZoom = clamp(zoom, 1, 4);
  const sw = baseW / safeZoom;
  const sh = baseH / safeZoom;

  const maxOffsetX = Math.max(0, (imgW - sw) / 2);
  const maxOffsetY = Math.max(0, (imgH - sh) / 2);

  const sx = clamp((imgW - sw) / 2 + clamp(panX, -1, 1) * maxOffsetX, 0, Math.max(0, imgW - sw));
  const sy = clamp((imgH - sh) / 2 + clamp(panY, -1, 1) * maxOffsetY, 0, Math.max(0, imgH - sh));

  return { sx, sy, sw, sh };
}

export async function generateGridSlices(
  imageSrc: string,
  config: GridSplitConfig,
): Promise<GridSplitOutput> {
  const img = await loadImage(imageSrc);
  const rows = clamp(Math.round(config.rows), 1, 6);
  const cols = clamp(Math.round(config.cols), 1, 6);
  const tileW = clamp(Math.round(config.tileWidth), 120, 2000);
  const tileH = config.lockSquare ? tileW : clamp(Math.round(config.tileHeight), 120, 2000);
  const totalAspect = (cols * tileW) / (rows * tileH);

  const crop = computeGridCropRect(
    img.naturalWidth,
    img.naturalHeight,
    totalAspect,
    config.zoom,
    config.panX,
    config.panY,
  );

  const cellSrcW = crop.sw / cols;
  const cellSrcH = crop.sh / rows;

  const mime =
    config.format === 'jpeg'
      ? 'image/jpeg'
      : config.format === 'webp'
        ? 'image/webp'
        : 'image/png';
  const ext = config.format === 'jpeg' ? 'jpg' : config.format;

  const slices: GridSliceResult[] = [];
  let idx = 1;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const canvas = document.createElement('canvas');
      canvas.width = tileW;
      canvas.height = tileH;
      const ctx = canvas.getContext('2d')!;
      if (mime === 'image/jpeg') {
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, tileW, tileH);
      }
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(
        img,
        crop.sx + c * cellSrcW,
        crop.sy + r * cellSrcH,
        cellSrcW,
        cellSrcH,
        0,
        0,
        tileW,
        tileH,
      );

      const blob = await new Promise<Blob>((resolve, reject) => {
        canvas.toBlob(
          (b) => (b ? resolve(b) : reject(new Error('切片导出失败'))),
          mime,
          mime === 'image/png' ? undefined : clamp(config.quality, 0.3, 1),
        );
      });
      canvas.width = 1;
      canvas.height = 1;

      const filename = `${String(idx).padStart(2, '0')}.${ext}`;
      slices.push({
        index: idx,
        row: r,
        col: c,
        filename,
        blob,
        previewUrl: URL.createObjectURL(blob),
        width: tileW,
        height: tileH,
      });
      idx += 1;
    }
  }

  // Generate overall grid preview sheet with clean white gaps + order numbers
  const gap = clamp(config.gapPreviewPx ?? 14, 4, 36);
  const previewCellW = Math.min(tileW, 420);
  const previewCellH = Math.round(previewCellW * (tileH / tileW));
  const pad = 28;
  const ovCanvas = document.createElement('canvas');
  ovCanvas.width = pad * 2 + cols * previewCellW + (cols - 1) * gap;
  ovCanvas.height = pad * 2 + rows * previewCellH + (rows - 1) * gap;
  const octx = ovCanvas.getContext('2d')!;
  octx.fillStyle = '#FFFFFF';
  octx.fillRect(0, 0, ovCanvas.width, ovCanvas.height);

  for (const s of slices) {
    const sImg = await loadImage(s.previewUrl);
    const dx = pad + s.col * (previewCellW + gap);
    const dy = pad + s.row * (previewCellH + gap);
    octx.drawImage(sImg, dx, dy, previewCellW, previewCellH);
  }

  const overviewBlob = await new Promise<Blob>((resolve, reject) => {
    ovCanvas.toBlob((b) => (b ? resolve(b) : reject(new Error('整体预览图生成失败'))), 'image/png');
  });
  ovCanvas.width = 1;
  ovCanvas.height = 1;

  return {
    slices,
    overviewBlob,
    overviewUrl: URL.createObjectURL(overviewBlob),
  };
}
