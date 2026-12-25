import { describe, expect, it } from 'vitest';
import React from 'react';
import { renderToString } from 'react-dom/server';
import App from '../src/App';
import { BUILTIN_TEMPLATES, TEMPLATE_CATEGORIES } from '../src/templates';
import {
  applyBrandToProject,
  applyColorPaletteToProject,
  applyQuickFillToProject,
  createProjectFromTemplate,
} from '../src/templates/factory';
import { CURATED_PALETTES, PLATFORM_PRESETS } from '../src/editor/presets/platforms';
import { adaptProjectToPlatform } from '../src/editor/canvas/adaptPlatform';
import { computeBatchRename } from '../src/batch/rename/renameEngine';
import { computeResizePlan } from '../src/batch/resize/resizeEngine';
import { computeGridCropRect } from '../src/grid-split/gridEngine';
import { createDefaultProductBlocks } from '../src/collage/collageEngine';
import { runBatchQueue } from '../src/batch/queueRunner';
import type { BrandProfile } from '../src/types/brand';

describe('50 套可编辑原创封面模板校验', () => {
  it('内置正好 50 套不重复模板，5 大分类各 10 套', () => {
    expect(BUILTIN_TEMPLATES.length).toBe(50);
    const ids = new Set(BUILTIN_TEMPLATES.map((t) => t.id));
    expect(ids.size).toBe(50);

    const names = new Set(BUILTIN_TEMPLATES.map((t) => t.name));
    expect(names.size).toBe(50);

    for (const cat of TEMPLATE_CATEGORIES) {
      if (cat.id === 'all') continue;
      const inCat = BUILTIN_TEMPLATES.filter((t) => t.category === cat.id);
      expect(inCat.length).toBe(10);
    }
  });

  it('每套模板均包含多个独立可编辑图层（非单张静态占位图）', () => {
    for (const tpl of BUILTIN_TEMPLATES) {
      expect(tpl.width).toBeGreaterThanOrEqual(500);
      expect(tpl.height).toBeGreaterThanOrEqual(380);
      expect(tpl.layers.length).toBeGreaterThanOrEqual(4);
      const hasText = tpl.layers.some((l) => l.type === 'text');
      expect(hasText).toBe(true);
    }
  });

  it('一键替换文案、切换配色、套用品牌均不破坏原始模板', () => {
    const tpl = BUILTIN_TEMPLATES[0];
    const proj = createProjectFromTemplate(tpl);
    const filled = applyQuickFillToProject(proj, {
      mainTitle: '测试自定义标题',
      highlightKeywords: '自定义',
    });
    const titleLayer = filled.layers.find((l) => l.type === 'text' && l.role === 'mainTitle');
    expect(titleLayer && titleLayer.type === 'text' ? titleLayer.content : '').toBe('测试自定义标题');

    // Original template untouched
    const origTitle = tpl.layers.find((l) => l.type === 'text' && l.role === 'mainTitle');
    expect(origTitle && origTitle.type === 'text' ? origTitle.content : '').not.toBe('测试自定义标题');

    const recolored = applyColorPaletteToProject(filled, CURATED_PALETTES[2]);
    expect(recolored.background.color).toBe(CURATED_PALETTES[2].bg);

    const mockBrand: BrandProfile = {
      id: 'b1',
      name: '极智门窗',
      primaryColor: '#059669',
      secondaryColor: '#064E3B',
      accentColor: '#10B981',
      fontFamily: '"PingFang SC", sans-serif',
      slogan: '隔音42dB',
      wechatId: 'jzmc888',
      phone: '13800001111',
      defaultWatermarkText: '极智门窗',
      defaultWatermarkOpacity: 0.7,
      defaultWatermarkPosition: 'bottom-right',
      titleStyles: [],
      createdAt: 1,
      updatedAt: 1,
    };
    const branded = applyBrandToProject(recolored, mockBrand);
    expect(branded.layers.length).toBeGreaterThanOrEqual(recolored.layers.length);
  });
});

describe('一键多平台智能适配', () => {
  it('从 3:4 竖版适配到 16:9 横版与 9:16 竖屏均保持合法坐标且不崩溃', () => {
    const base = createProjectFromTemplate(BUILTIN_TEMPLATES[1]);
    const bili = PLATFORM_PRESETS.find((p) => p.id === 'bili-16-9')!;
    const dy = PLATFORM_PRESETS.find((p) => p.id === 'dy-9-16')!;

    for (const target of [bili, dy]) {
      const adapted = adaptProjectToPlatform(base, target);
      expect(adapted.width).toBe(target.width);
      expect(adapted.height).toBe(target.height);
      expect(adapted.layers.length).toBe(base.layers.length);
      for (const l of adapted.layers) {
        expect(l.width).toBeGreaterThan(0);
        expect(l.height).toBeGreaterThan(0);
      }
    }
  });
});

describe('批量重命名防冲突与批量尺寸保护', () => {
  it('统一名称 + 序号输出无重复冲突', () => {
    const rows = computeBatchRename(
      [
        { id: '1', name: 'a.jpg' },
        { id: '2', name: 'b.jpg' },
        { id: '3', name: 'c.png' },
      ],
      {
        mode: 'unified',
        prefix: '',
        suffix: '',
        baseName: '产品图片',
        brandName: '',
        productCode: '',
        startIndex: 1,
        digits: 3,
        findText: '',
        replaceText: '',
        removeChars: '',
        preserveExtension: true,
      },
    );
    expect(rows.map((r) => r.newName)).toEqual(['产品图片_001.jpg', '产品图片_002.jpg', '产品图片_003.png']);
  });

  it('源文件名完全相同时自动追加后缀避免文件名冲突', () => {
    const rows = computeBatchRename(
      [
        { id: '1', name: 'photo.jpg' },
        { id: '2', name: 'photo.jpg' },
      ],
      {
        mode: 'prefix',
        prefix: 'new_',
        suffix: '',
        baseName: '',
        brandName: '',
        productCode: '',
        startIndex: 1,
        digits: 3,
        findText: '',
        replaceText: '',
        removeChars: '',
        preserveExtension: true,
      },
    );
    expect(rows[0].newName).toBe('new_photo.jpg');
    expect(rows[1].newName).toBe('new_photo_1.jpg');
    expect(rows[1].hadCollision).toBe(true);
  });

  it('按宽度缩放与固定尺寸默认 contain 均不拉伸比例', () => {
    const p1 = computeResizePlan(2000, 1000, {
      mode: 'by-width',
      width: 1000,
      height: 1000,
      percent: 100,
      edgeLimit: 1000,
      fixedStrategy: 'contain',
      padColor: '#FFFFFF',
      outputFormat: 'keep',
      quality: 0.9,
    });
    expect(p1.outWidth).toBe(1000);
    expect(p1.outHeight).toBe(500);

    const p2 = computeResizePlan(2000, 1000, {
      mode: 'fixed',
      width: 1000,
      height: 1000,
      percent: 100,
      edgeLimit: 1000,
      fixedStrategy: 'pad',
      padColor: '#FFFFFF',
      outputFormat: 'keep',
      quality: 0.9,
    });
    expect(p2.outWidth).toBe(1000);
    expect(p2.outHeight).toBe(1000);
    expect(p2.dw).toBe(1000);
    expect(p2.dh).toBe(500);
    expect(p2.needsPad).toBe(true);
  });
});

describe('九宫格裁剪、详情长图与队列容错', () => {
  it('九宫格裁剪坐标始终处于原图有效边界内', () => {
    const rect = computeGridCropRect(1920, 1080, 1, 1.5, 0.8, -0.5);
    expect(rect.sx).toBeGreaterThanOrEqual(0);
    expect(rect.sy).toBeGreaterThanOrEqual(0);
    expect(rect.sx + rect.sw).toBeLessThanOrEqual(1920.01);
    expect(rect.sy + rect.sh).toBeLessThanOrEqual(1080.01);
  });

  it('门窗与家具产品详情长图预设模块完整可用', () => {
    const doors = createDefaultProductBlocks('doors');
    const furniture = createDefaultProductBlocks('furniture');
    expect(doors.length).toBeGreaterThanOrEqual(8);
    expect(furniture.length).toBeGreaterThanOrEqual(5);
  });

  it('批量队列单张报错不影响其余图片继续完成', async () => {
    const res = await runBatchQueue({
      items: [1, 2, 3, 4],
      concurrency: 2,
      worker: async (n) => {
        if (n === 2) throw new Error('模拟坏图');
        return n * 10;
      },
    });
    expect(res.total).toBe(4);
    expect(res.success).toBe(3);
    expect(res.failed).toBe(1);
    expect(res.cancelled).toBe(false);
  });

  it('App 根节点能够正常渲染（无缺失图标或初始化异常）', () => {
    const html = renderToString(React.createElement(App));
    expect(html).toContain('自媒体视觉工坊');
  });
});
