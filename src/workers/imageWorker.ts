/// <reference lib="webworker" />

export interface WorkerResizeRequest {
  id: string;
  task: 'resize-convert';
  blob: Blob;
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
  padColor?: string;
  mime: string;
  quality: number;
}

export interface WorkerResponse {
  id: string;
  ok: boolean;
  blob?: Blob;
  error?: string;
}

self.onmessage = async (event: MessageEvent<WorkerResizeRequest>) => {
  const req = event.data;
  try {
    if (typeof OffscreenCanvas === 'undefined' || typeof createImageBitmap === 'undefined') {
      throw new Error('UNSUPPORTED_OFFSCREEN');
    }
    const bitmap = await createImageBitmap(req.blob);
    const canvas = new OffscreenCanvas(req.outWidth, req.outHeight);
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('OFFSCREEN_CTX_FAILED');

    if (req.padColor || req.mime === 'image/jpeg') {
      ctx.fillStyle = req.padColor || '#FFFFFF';
      ctx.fillRect(0, 0, req.outWidth, req.outHeight);
    }
    ctx.drawImage(bitmap, req.sx, req.sy, req.sw, req.sh, req.dx, req.dy, req.dw, req.dh);
    bitmap.close();

    const outBlob = await canvas.convertToBlob({
      type: req.mime,
      quality: req.mime === 'image/png' ? undefined : req.quality,
    });

    const response: WorkerResponse = { id: req.id, ok: true, blob: outBlob };
    self.postMessage(response);
  } catch (err) {
    const response: WorkerResponse = {
      id: req.id,
      ok: false,
      error: err instanceof Error ? err.message : 'Worker 处理失败',
    };
    self.postMessage(response);
  }
};
