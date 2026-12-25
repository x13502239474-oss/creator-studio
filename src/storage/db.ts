import type { EditorProject, PlatformPreset, CustomFontRecord, CoverTemplate } from '../types/editor';
import type { BrandProfile } from '../types/brand';
import type { WatermarkPreset } from '../types/batch';

const DB_NAME = 'creator-studio-db';
const DB_VERSION = 1;

export type StoreName =
  | 'projects'
  | 'brands'
  | 'watermarkPresets'
  | 'customTemplates'
  | 'customSizes'
  | 'customFonts'
  | 'meta';

let dbPromise: Promise<IDBDatabase> | null = null;

function openDB(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('当前环境不支持 IndexedDB'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      const stores: StoreName[] = [
        'projects',
        'brands',
        'watermarkPresets',
        'customTemplates',
        'customSizes',
        'customFonts',
        'meta',
      ];
      for (const s of stores) {
        if (!db.objectStoreNames.contains(s)) {
          db.createObjectStore(s, { keyPath: 'id' });
        }
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('无法打开本地数据库'));
  });
  return dbPromise;
}

async function getAll<T>(store: StoreName): Promise<T[]> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(store, 'readonly');
    const req = tx.objectStore(store).getAll();
    req.onsuccess = () => resolve((req.result || []) as T[]);
    req.onerror = () => reject(req.error);
  });
}

async function getOne<T>(store: StoreName, id: string): Promise<T | undefined> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(store, 'readonly');
    const req = tx.objectStore(store).get(id);
    req.onsuccess = () => resolve(req.result as T | undefined);
    req.onerror = () => reject(req.error);
  });
}

async function putOne<T extends { id: string }>(store: StoreName, item: T): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(store, 'readwrite');
    tx.objectStore(store).put(item);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

async function deleteOne(store: StoreName, id: string): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(store, 'readwrite');
    tx.objectStore(store).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

// Projects
export async function listProjects(): Promise<EditorProject[]> {
  const items = await getAll<EditorProject>('projects');
  return items.sort((a, b) => b.updatedAt - a.updatedAt);
}
export const getProject = (id: string) => getOne<EditorProject>('projects', id);
export const saveProject = (project: EditorProject) => putOne('projects', project);
export const deleteProject = (id: string) => deleteOne('projects', id);

// Brands
export async function listBrands(): Promise<BrandProfile[]> {
  const items = await getAll<BrandProfile>('brands');
  return items.sort((a, b) => b.updatedAt - a.updatedAt);
}
export const saveBrand = (brand: BrandProfile) => putOne('brands', brand);
export const deleteBrand = (id: string) => deleteOne('brands', id);

// Watermark Presets
export async function listWatermarkPresets(): Promise<WatermarkPreset[]> {
  const items = await getAll<WatermarkPreset>('watermarkPresets');
  return items.sort((a, b) => b.createdAt - a.createdAt);
}
export const saveWatermarkPreset = (preset: WatermarkPreset) => putOne('watermarkPresets', preset);
export const deleteWatermarkPreset = (id: string) => deleteOne('watermarkPresets', id);

// Custom Templates
export async function listCustomTemplates(): Promise<CoverTemplate[]> {
  return getAll<CoverTemplate>('customTemplates');
}
export const saveCustomTemplate = (tpl: CoverTemplate) => putOne('customTemplates', tpl);
export const deleteCustomTemplate = (id: string) => deleteOne('customTemplates', id);

// Custom Sizes
export async function listCustomSizes(): Promise<PlatformPreset[]> {
  return getAll<PlatformPreset>('customSizes');
}
export const saveCustomSize = (size: PlatformPreset) => putOne('customSizes', size);
export const deleteCustomSize = (id: string) => deleteOne('customSizes', id);

// Custom Fonts
export async function listCustomFonts(): Promise<CustomFontRecord[]> {
  return getAll<CustomFontRecord>('customFonts');
}
export const saveCustomFont = (font: CustomFontRecord) => putOne('customFonts', font);
export const deleteCustomFont = (id: string) => deleteOne('customFonts', id);

// Meta key-value (favorites, recent templates, active brand)
interface MetaRecord {
  id: string;
  value: unknown;
}
export async function getMeta<T>(key: string, fallback: T): Promise<T> {
  const rec = await getOne<MetaRecord>('meta', key);
  return rec ? (rec.value as T) : fallback;
}
export async function setMeta<T>(key: string, value: T): Promise<void> {
  await putOne('meta', { id: key, value });
}

// Full Backup & Restore
export interface FullBackupPayload {
  version: number;
  exportedAt: number;
  app: 'creator-studio';
  projects: EditorProject[];
  brands: BrandProfile[];
  watermarkPresets: WatermarkPreset[];
  customTemplates: CoverTemplate[];
  customSizes: PlatformPreset[];
  customFonts: CustomFontRecord[];
  meta: MetaRecord[];
}

export async function exportAllLocalData(): Promise<FullBackupPayload> {
  const [projects, brands, watermarkPresets, customTemplates, customSizes, customFonts, meta] =
    await Promise.all([
      getAll<EditorProject>('projects'),
      getAll<BrandProfile>('brands'),
      getAll<WatermarkPreset>('watermarkPresets'),
      getAll<CoverTemplate>('customTemplates'),
      getAll<PlatformPreset>('customSizes'),
      getAll<CustomFontRecord>('customFonts'),
      getAll<MetaRecord>('meta'),
    ]);

  return {
    version: 1,
    exportedAt: Date.now(),
    app: 'creator-studio',
    projects,
    brands,
    watermarkPresets,
    customTemplates,
    customSizes,
    customFonts,
    meta,
  };
}

export async function importAllLocalData(payload: FullBackupPayload): Promise<{
  projects: number;
  brands: number;
  watermarkPresets: number;
  customTemplates: number;
}> {
  if (!payload || payload.app !== 'creator-studio') {
    throw new Error('无效的备份文件格式（非自媒体视觉工坊备份包）');
  }

  for (const p of payload.projects || []) await saveProject(p);
  for (const b of payload.brands || []) await saveBrand(b);
  for (const w of payload.watermarkPresets || []) await saveWatermarkPreset(w);
  for (const t of payload.customTemplates || []) await saveCustomTemplate(t);
  for (const s of payload.customSizes || []) await saveCustomSize(s);
  for (const f of payload.customFonts || []) await saveCustomFont(f);
  for (const m of payload.meta || []) await putOne('meta', m);

  return {
    projects: (payload.projects || []).length,
    brands: (payload.brands || []).length,
    watermarkPresets: (payload.watermarkPresets || []).length,
    customTemplates: (payload.customTemplates || []).length,
  };
}
