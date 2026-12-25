import type { RenameConfig } from '../../types/batch';
import { formatDateCompact } from '../../utils/id';

export interface RenamePreviewRow {
  id: string;
  originalName: string;
  newName: string;
  hadCollision: boolean;
}

function splitName(filename: string): { stem: string; ext: string } {
  const idx = filename.lastIndexOf('.');
  if (idx <= 0) return { stem: filename, ext: '' };
  return { stem: filename.slice(0, idx), ext: filename.slice(idx) };
}

function sanitizeFilename(raw: string): string {
  return raw.replace(/[<>:"/\\|?*\x00-\x1F]/g, '_').trim() || 'image';
}

export function computeBatchRename(
  items: Array<{ id: string; name: string }>,
  config: RenameConfig,
  dateOverride?: string,
): RenamePreviewRow[] {
  const used = new Set<string>();
  const dateStr = dateOverride || formatDateCompact();
  const digits = Math.max(1, Math.min(8, Math.round(config.digits || 3)));
  const start = Math.max(0, Math.round(config.startIndex ?? 1));

  return items.map((item, idx) => {
    const { stem: origStem, ext: origExt } = splitName(item.name);
    let workingStem = origStem;

    if (config.findText) {
      workingStem = workingStem.split(config.findText).join(config.replaceText || '');
    }
    if (config.removeChars) {
      for (const ch of Array.from(config.removeChars)) {
        workingStem = workingStem.split(ch).join('');
      }
    }

    const seq = String(start + idx).padStart(digits, '0');
    let base = workingStem;

    switch (config.mode) {
      case 'prefix':
        base = `${config.prefix || ''}${workingStem}`;
        break;
      case 'suffix':
        base = `${workingStem}${config.suffix || ''}`;
        break;
      case 'unified':
        base = `${config.baseName || '产品图片'}_${seq}`;
        break;
      case 'date-seq':
        base = `${dateStr}_${seq}`;
        break;
      case 'brand-code': {
        const brand = (config.brandName || '品牌').trim();
        const code = (config.productCode || 'P').trim();
        base = `${brand}_${code}_${seq}`;
        break;
      }
    }

    base = sanitizeFilename(base);
    const ext = config.preserveExtension ? origExt : origExt || '.jpg';
    let candidate = `${base}${ext}`;
    let hadCollision = false;

    if (used.has(candidate.toLowerCase())) {
      hadCollision = true;
      let dup = 1;
      while (used.has(`${base}_${dup}${ext}`.toLowerCase())) {
        dup += 1;
      }
      candidate = `${base}_${dup}${ext}`;
    }

    used.add(candidate.toLowerCase());
    return {
      id: item.id,
      originalName: item.name,
      newName: candidate,
      hadCollision,
    };
  });
}
