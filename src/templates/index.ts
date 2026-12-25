import type { CoverTemplate, TemplateCategory } from '../types/editor';
import { COVER_TEMPLATES } from './cover';
import { COMPARISON_TEMPLATES } from './comparison';
import { CHECKLIST_TEMPLATES } from './checklist';
import { PRODUCT_TEMPLATES } from './product';
import { PERSONAL_IP_TEMPLATES } from './personal-ip';
import { generateThumbnailDataUrl } from '../editor/canvas/renderEngine';

export const TEMPLATE_CATEGORIES: Array<{ id: TemplateCategory | 'all'; label: string; count: number }> = [
  { id: 'all', label: '全部模板', count: 50 },
  { id: 'cover', label: '大字报风格', count: COVER_TEMPLATES.length },
  { id: 'comparison', label: '对比图风格', count: COMPARISON_TEMPLATES.length },
  { id: 'checklist', label: '清单干货风格', count: CHECKLIST_TEMPLATES.length },
  { id: 'product', label: '产品营销风格', count: PRODUCT_TEMPLATES.length },
  { id: 'personal-ip', label: '资讯与个人IP风格', count: PERSONAL_IP_TEMPLATES.length },
];

export const BUILTIN_TEMPLATES: CoverTemplate[] = [
  ...COVER_TEMPLATES,
  ...COMPARISON_TEMPLATES,
  ...CHECKLIST_TEMPLATES,
  ...PRODUCT_TEMPLATES,
  ...PERSONAL_IP_TEMPLATES,
];

export function getTemplateById(id: string): CoverTemplate | undefined {
  return BUILTIN_TEMPLATES.find((t) => t.id === id);
}

const thumbnailCache = new Map<string, string>();
const inflightMap = new Map<string, Promise<string>>();

/**
 * Generates and caches a real Canvas-rendered thumbnail from the template's actual layer data.
 * Never uses fake placeholder images.
 */
export async function getRealTemplateThumbnail(template: CoverTemplate): Promise<string> {
  if (template.thumbnail) return template.thumbnail;
  const cached = thumbnailCache.get(template.id);
  if (cached) return cached;

  const existing = inflightMap.get(template.id);
  if (existing) return existing;

  const promise = generateThumbnailDataUrl(
    {
      width: template.width,
      height: template.height,
      background: template.background,
      layers: template.layers,
    },
    340,
  )
    .then((url) => {
      thumbnailCache.set(template.id, url);
      inflightMap.delete(template.id);
      return url;
    })
    .catch((err) => {
      inflightMap.delete(template.id);
      throw err;
    });

  inflightMap.set(template.id, promise);
  return promise;
}
