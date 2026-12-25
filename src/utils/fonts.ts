import type { CustomFontRecord } from '../types/editor';
import { listCustomFonts, saveCustomFont } from '../storage/db';
import { readFileAsDataUrl } from './file';
import { uid } from './id';

const loadedFontFamilies = new Set<string>();

export async function registerFontFace(record: CustomFontRecord): Promise<void> {
  if (loadedFontFamilies.has(record.family)) return;
  if (typeof FontFace === 'undefined' || typeof document === 'undefined') return;
  try {
    const face = new FontFace(record.family, `url(${record.dataUrl})`);
    await face.load();
    document.fonts.add(face);
    loadedFontFamilies.add(record.family);
  } catch (err) {
    console.warn('字体加载失败:', record.name, err);
  }
}

export async function hydrateSavedFonts(): Promise<CustomFontRecord[]> {
  try {
    const fonts = await listCustomFonts();
    await Promise.all(fonts.map((f) => registerFontFace(f)));
    return fonts;
  } catch {
    return [];
  }
}

export async function importCustomFontFile(file: File): Promise<CustomFontRecord> {
  const ext = file.name.split('.').pop()?.toLowerCase() || '';
  if (!['ttf', 'otf', 'woff', 'woff2'].includes(ext)) {
    throw new Error('仅支持 .ttf / .otf / .woff / .woff2 字体文件');
  }
  const baseName = file.name.replace(/\.[^.]+$/, '');
  const family = `CSCustom_${baseName.replace(/[^a-zA-Z0-9\u4e00-\u9fa5_-]/g, '')}_${Date.now().toString(36)}`;
  const dataUrl = await readFileAsDataUrl(file);
  const record: CustomFontRecord = {
    id: uid('font'),
    name: baseName,
    family,
    dataUrl,
    createdAt: Date.now(),
  };
  await registerFontFace(record);
  await saveCustomFont(record);
  return record;
}
