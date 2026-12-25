import JSZip from 'jszip';
import type { EditorProject, CanvasLayer } from '../types/editor';
import { uid } from './id';

export function readFileAsDataUrl(file: File | Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('读取文件失败'));
    reader.readAsDataURL(file);
  });
}

const imageCache = new Map<string, HTMLImageElement>();

export function loadImage(src: string): Promise<HTMLImageElement> {
  if (!src) return Promise.reject(new Error('图片路径为空'));
  const cached = imageCache.get(src);
  if (cached && cached.complete && cached.naturalWidth > 0) {
    return Promise.resolve(cached);
  }
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      if (imageCache.size > 120) {
        const firstKey = imageCache.keys().next().value;
        if (firstKey) imageCache.delete(firstKey);
      }
      imageCache.set(src, img);
      resolve(img);
    };
    img.onerror = () => reject(new Error('图片加载失败'));
    img.src = src;
  });
}

export function getImageDimensions(file: File): Promise<{ width: number; height: number; previewUrl: string }> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      resolve({ width: img.naturalWidth, height: img.naturalHeight, previewUrl: url });
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error(`无法解析图片：${file.name}`));
    };
    img.src = url;
  });
}

export function isIOSDevice(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  return /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
}

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.rel = 'noopener';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export async function shareOrDownloadBlob(
  blob: Blob,
  filename: string,
  preferShare = false,
): Promise<'shared' | 'downloaded'> {
  if (preferShare && typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
    try {
      const file = new File([blob], filename, { type: blob.type || 'image/png' });
      const navWithCanShare = navigator as Navigator & { canShare?: (data: ShareData) => boolean };
      if (!navWithCanShare.canShare || navWithCanShare.canShare({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: filename,
        });
        return 'shared';
      }
    } catch {
      // Fall back to regular download if user cancels or share unsupported
    }
  }
  downloadBlob(blob, filename);
  return 'downloaded';
}

export async function createZipBlob(
  entries: Array<{ name: string; blob: Blob | string }>,
): Promise<Blob> {
  const zip = new JSZip();
  const usedNames = new Set<string>();
  for (const entry of entries) {
    let safeName = entry.name.replace(/[<>:"|?*]/g, '_');
    if (usedNames.has(safeName)) {
      const dotIdx = safeName.lastIndexOf('.');
      const base = dotIdx > 0 ? safeName.slice(0, dotIdx) : safeName;
      const ext = dotIdx > 0 ? safeName.slice(dotIdx) : '';
      let n = 1;
      while (usedNames.has(`${base}_${n}${ext}`)) n += 1;
      safeName = `${base}_${n}${ext}`;
    }
    usedNames.add(safeName);
    zip.file(safeName, entry.blob);
  }
  return zip.generateAsync({ type: 'blob', compression: 'DEFLATE', compressionOptions: { level: 6 } });
}

export function dataUrlToBlob(dataUrl: string): Blob {
  const parts = dataUrl.split(',');
  const mimeMatch = parts[0].match(/:(.*?);/);
  const mime = mimeMatch ? mimeMatch[1] : 'application/octet-stream';
  const binary = atob(parts[1] || '');
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: mime });
}

export function getExtFromMime(mime: string): string {
  if (mime.includes('jpeg') || mime.includes('jpg')) return 'jpg';
  if (mime.includes('webp')) return 'webp';
  if (mime.includes('png')) return 'png';
  return 'png';
}

export function getMimeFromFormat(format: 'png' | 'jpeg' | 'webp'): string {
  if (format === 'jpeg') return 'image/jpeg';
  if (format === 'webp') return 'image/webp';
  return 'image/png';
}

/**
 * Export an editable project as a ZIP package containing project.json + assets/
 */
export async function exportProjectAsZip(project: EditorProject): Promise<Blob> {
  const zip = new JSZip();
  const cloned: EditorProject = JSON.parse(JSON.stringify(project));
  let assetIndex = 0;

  const extractDataUrl = (dataUrl: string | undefined, prefix: string): string | undefined => {
    if (!dataUrl || !dataUrl.startsWith('data:')) return dataUrl;
    const blob = dataUrlToBlob(dataUrl);
    const ext = getExtFromMime(blob.type);
    assetIndex += 1;
    const path = `assets/${prefix}_${assetIndex}.${ext}`;
    zip.file(path, blob);
    return path;
  };

  if (cloned.background.imageSrc) {
    cloned.background.imageSrc = extractDataUrl(cloned.background.imageSrc, 'bg');
  }
  cloned.layers = cloned.layers.map((layer) => {
    if (layer.type === 'image' && layer.src) {
      return {
        ...layer,
        src: extractDataUrl(layer.src, 'layer') || '',
      };
    }
    return layer;
  });

  zip.file('project.json', JSON.stringify(cloned, null, 2));
  return zip.generateAsync({ type: 'blob', compression: 'DEFLATE' });
}

/**
 * Import a project from either a Creator Studio ZIP package or JSON file.
 */
export async function importProjectFromFile(file: File): Promise<EditorProject> {
  if (file.name.toLowerCase().endsWith('.json')) {
    const text = await file.text();
    const parsed = JSON.parse(text) as EditorProject;
    if (!parsed || !Array.isArray(parsed.layers)) {
      throw new Error('JSON 文件缺少项目图层数据');
    }
    return {
      ...parsed,
      id: uid('proj'),
      updatedAt: Date.now(),
    };
  }

  const zip = await JSZip.loadAsync(file);
  const projectFile = zip.file('project.json');
  if (!projectFile) {
    throw new Error('压缩包中未找到 project.json');
  }
  const project = JSON.parse(await projectFile.async('string')) as EditorProject;

  const restoreAsset = async (assetPath: string | undefined): Promise<string | undefined> => {
    if (!assetPath || assetPath.startsWith('data:')) return assetPath;
    const zf = zip.file(assetPath);
    if (!zf) return assetPath;
    const blob = await zf.async('blob');
    const ext = assetPath.split('.').pop()?.toLowerCase() || 'png';
    const mime = ext === 'jpg' || ext === 'jpeg' ? 'image/jpeg' : ext === 'webp' ? 'image/webp' : 'image/png';
    const typedBlob = new Blob([blob], { type: mime });
    return readFileAsDataUrl(typedBlob);
  };

  if (project.background?.imageSrc) {
    project.background.imageSrc = await restoreAsset(project.background.imageSrc);
  }

  const restoredLayers: CanvasLayer[] = [];
  for (const layer of project.layers || []) {
    if (layer.type === 'image' && layer.src) {
      restoredLayers.push({
        ...layer,
        src: (await restoreAsset(layer.src)) || '',
      });
    } else {
      restoredLayers.push(layer);
    }
  }

  return {
    ...project,
    id: uid('proj'),
    layers: restoredLayers,
    updatedAt: Date.now(),
  };
}
