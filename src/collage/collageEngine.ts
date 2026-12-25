import { loadImage } from '../utils/file';
import { drawRoundedRectPath } from '../editor/canvas/renderEngine';
import { clamp } from '../utils/id';

export type CollageMode = 'vertical' | 'horizontal' | 'grid' | 'custom' | 'product-detail';

export interface CollagePhotoItem {
  id: string;
  file?: File;
  name: string;
  src: string;
  width: number;
  height: number;
  caption?: string;
}

export interface CollageStyleConfig {
  mode: CollageMode;
  targetWidth: number;
  targetHeight: number; // used for horizontal mode
  gridCols: number;
  customRowPattern: string; // e.g. "1,2,1,3"
  spacing: number;
  padding: number;
  backgroundColor: string;
  borderRadius: number;
  showDivider: boolean;
  dividerColor: string;
  cropMode: 'contain' | 'cover';
  headerTitle: string;
  headerSubtitle: string;
  footerText: string;
  brandLogoUrl?: string;
  primaryColor: string;
}

export type ProductModuleType =
  | 'brand-intro'
  | 'hero'
  | 'selling-points'
  | 'specs'
  | 'materials'
  | 'craft'
  | 'details'
  | 'scenarios'
  | 'contact';

export interface ProductSpecRow {
  label: string;
  value: string;
}

export interface ProductDetailBlock {
  id: string;
  type: ProductModuleType;
  enabled: boolean;
  badge: string;
  title: string;
  subtitle: string;
  body: string;
  bulletPoints: string[];
  specs: ProductSpecRow[];
  images: string[]; // data URLs or object URLs
  phone?: string;
  wechat?: string;
  address?: string;
  qrCodeUrl?: string;
}

export const PRODUCT_MODULE_LIBRARY: Array<{ type: ProductModuleType; label: string }> = [
  { type: 'brand-intro', label: '品牌介绍' },
  { type: 'hero', label: '产品主图' },
  { type: 'selling-points', label: '核心卖点' },
  { type: 'specs', label: '产品参数' },
  { type: 'materials', label: '材质说明' },
  { type: 'craft', label: '工艺展示' },
  { type: 'details', label: '产品细节' },
  { type: 'scenarios', label: '应用场景' },
  { type: 'contact', label: '联系方式' },
];

export function createDefaultProductBlocks(industry: 'doors' | 'furniture' | 'factory' = 'doors'): ProductDetailBlock[] {
  if (industry === 'furniture') {
    return [
      {
        id: 'blk_brand',
        type: 'brand-intro',
        enabled: true,
        badge: 'BRAND STORY',
        title: '高定整屋家居 · 源头工厂直出',
        subtitle: '专注全屋定制与实木家具 12 年 · 环保 ENF 级标准',
        body: '自有 18,000㎡ 现代化板式与实木智造基地，支持全屋免费上门量尺、3D 效果图出图与厂家直装交付。',
        bulletPoints: ['ENF级环保板材', '48小时快速出方案', '10年核心五金质保'],
        specs: [],
        images: [],
      },
      {
        id: 'blk_hero',
        type: 'hero',
        enabled: true,
        badge: 'FLAGSHIP',
        title: '意式极简一门到顶衣柜系列',
        subtitle: '隐形拉手 · 静音阻尼缓冲 · 大容量科学分区',
        body: '',
        bulletPoints: [],
        specs: [],
        images: [],
      },
      {
        id: 'blk_sell',
        type: 'selling-points',
        enabled: true,
        badge: 'CORE ADVANTAGES',
        title: '四大核心升级卖点',
        subtitle: '从板材环保到五金手感，细节肉眼可见',
        body: '',
        bulletPoints: [
          'ENF 级无醛添加实木多层板，母婴家庭安心入住',
          '德国 PUR 激光封边工艺，防潮防开裂无黑线',
          '进口百隆级阻尼铰链，10 万次开合轻柔静音',
          '一门到顶免拉手设计，延伸视觉层高更显大气',
        ],
        specs: [],
        images: [],
      },
      {
        id: 'blk_specs',
        type: 'specs',
        enabled: true,
        badge: 'SPECIFICATIONS',
        title: '产品核心参数清单',
        subtitle: '透明用料标准，合同逐项写明',
        body: '',
        bulletPoints: [],
        specs: [
          { label: '环保等级', value: '国标 ENF 级（甲醛释放量 ≤ 0.025mg/m³）' },
          { label: '柜体基材', value: '18mm 实木多层板 / 欧松板可选' },
          { label: '封边工艺', value: '全自动 PUR 热熔胶无痕封边' },
          { label: '五金配置', value: '标配缓冲铰链 + 静音三节托底轨' },
          { label: '定制周期', value: '下单确认图纸后 15-20 天送装' },
          { label: '售后服务', value: '柜体 5 年质保，核心五金终身换新' },
        ],
        images: [],
      },
      {
        id: 'blk_contact',
        type: 'contact',
        enabled: true,
        badge: 'CONTACT US',
        title: '预约免费量尺与全屋报价',
        subtitle: '同城支持到展厅看样板，外地支持发实物色卡',
        body: '点击保存本长图或扫描右侧二维码添加顾问，发送户型图即可获取免费方案与报价明细。',
        bulletPoints: [],
        specs: [],
        images: [],
        phone: '400-888-6688',
        wechat: 'CreatorHome2026',
        address: '佛山市顺德区高端家居定制产业园 A 栋 1-3 层',
      },
    ];
  }

  // Default: Doors & Windows (门窗/建材)
  return [
    {
      id: 'blk_brand',
      type: 'brand-intro',
      enabled: true,
      badge: 'FACTORY DIRECT',
      title: '高端断桥系统门窗 · 源头智造工厂',
      subtitle: '15年门窗研发制造经验 · 全国 200+ 城上门量尺安装',
      body: '采用 6063-T5 原生航空级铝锭与全自动数控精密加工中心，坚持透明清单报价，让每个家庭都能用上安静、安全、节能的好门窗。',
      bulletPoints: ['20,000㎡ 自有生产基地', '出厂 100% 气密水密全检', '10 年质保终身维护'],
      specs: [],
      images: [],
    },
    {
      id: 'blk_hero',
      type: 'hero',
      enabled: true,
      badge: '2026 NEW SERIES',
      title: '118 系列框扇齐平隔音系统窗',
      subtitle: '42dB 深睡静音 · 9 级抗台风 · 隐藏式等压排水',
      body: '',
      bulletPoints: [],
      specs: [],
      images: [],
    },
    {
      id: 'blk_sell',
      type: 'selling-points',
      enabled: true,
      badge: 'CORE HIGHLIGHTS',
      title: '六大硬核性能优势',
      subtitle: '针对临街噪音、高层台风与梅雨渗水专项设计',
      body: '',
      bulletPoints: [
        '2.0mm 新国标原生铝型材，多腔体结构稳固抗压',
        '35.3mm PA66-GF25 多腔断桥隔热条，冬暖夏凉更省电',
        '5+20A+5 双钢化中空玻璃（3C认证），可选夹胶静音配置',
        '三道汽车级三元乙丙（EPDM）等压密封胶条，滴水不漏',
      ],
      specs: [],
      images: [],
    },
    {
      id: 'blk_specs',
      type: 'specs',
      enabled: true,
      badge: 'PARAMETERS',
      title: '产品工程参数表',
      subtitle: '所有型材壁厚、玻璃规格与五金品牌均写入正式合同',
      body: '',
      bulletPoints: [],
      specs: [
        { label: '产品型号', value: 'CS-118 框扇齐平断桥系统平开窗' },
        { label: '型材壁厚', value: '主受力面 ≥ 2.0mm（6063-T5 原生铝）' },
        { label: '隔热条', value: '35.3mm 进口 PA66-GF25 尼龙隔热条' },
        { label: '玻璃配置', value: '5+20A+5 双层 3C 钢化中空（充氩气）' },
        { label: '表面处理', value: '室外氟碳耐候喷涂 / 室内木纹质感可选' },
        { label: '五金系统', value: '品牌承重铰链 + 多点蘑菇头防撬锁点' },
        { label: '性能实测', value: '隔音 42dB / 抗风压 9 级 / 水密性 6 级' },
      ],
      images: [],
    },
    {
      id: 'blk_materials',
      type: 'materials',
      enabled: true,
      badge: 'MATERIALS',
      title: '真材实料 · 截面解剖一目了然',
      subtitle: '拒绝回收废铝与 PVC 劣质隔热条，欢迎切样对比',
      body: '每一批铝型材均附带出厂材质检测报告；中空玻璃采用一体折弯暖边铝条与丁基胶双道密封，有效防止起雾结露。',
      bulletPoints: ['6063-T5 原生铝锭', '一体折弯中空铝条', 'EPDM 硫化一体折弯胶条'],
      specs: [],
      images: [],
    },
    {
      id: 'blk_craft',
      type: 'craft',
      enabled: true,
      badge: 'CRAFTSMANSHIP',
      title: '精工注胶组角 · 严谨交付标准',
      subtitle: '45° 销钉注胶无缝拼接 + 德系安装防水流程',
      body: '窗角采用双组份德国组角胶注入腔体固化，大幅增强角部强度与防水性；安装全程采用水平激光校平、三层发泡防水与耐候密封胶收口。',
      bulletPoints: ['销钉注胶无缝拼角', '垂直隐藏式排水槽', '标准化 18 道安装验收'],
      specs: [],
      images: [],
    },
    {
      id: 'blk_details',
      type: 'details',
      enabled: true,
      badge: 'DETAILS',
      title: '实拍细节特写',
      subtitle: '经得起放大检验的每一处边角与执手质感',
      body: '上传执手、拼角、防坠绳、排水孔等实拍照片，直观展现工厂工艺水平。',
      bulletPoints: [],
      specs: [],
      images: [],
    },
    {
      id: 'blk_scenarios',
      type: 'scenarios',
      enabled: true,
      badge: 'SCENARIOS',
      title: '全屋空间实景应用',
      subtitle: '客厅封阳台 · 卧室隔音窗 · 别墅阳光房一站适配',
      body: '根据不同朝向、楼层与气候条件，为您精准搭配玻璃厚度、开启方式与防蚊金刚网方案。',
      bulletPoints: [],
      specs: [],
      images: [],
    },
    {
      id: 'blk_contact',
      type: 'contact',
      enabled: true,
      badge: 'CONTACT',
      title: '工厂直供 · 免费预约上门量尺',
      subtitle: '发阳台/窗户尺寸，10分钟获取清晰报价方案',
      body: '支持本地工厂展厅预约看样，支持寄送型材小样。添加微信备注“门窗咨询”领取详细配置表。',
      bulletPoints: [],
      specs: [],
      images: [],
      phone: '138-0000-8888',
      wechat: 'MenChuangFactory',
      address: '广东省佛山市南海区系统门窗智造中心 8 号厂房',
    },
  ];
}

export const SAFE_SINGLE_CANVAS_HEIGHT = 11000;

export interface RenderedCollageOutput {
  segments: Array<{ canvas: HTMLCanvasElement; width: number; height: number; index: number }>;
  totalWidth: number;
  totalHeight: number;
  wasSegmented: boolean;
}

function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxW: number): string[] {
  const paras = (text || '').split('\n');
  const lines: string[] = [];
  for (const p of paras) {
    if (!p) {
      lines.push('');
      continue;
    }
    let cur = '';
    for (const ch of Array.from(p)) {
      const next = cur + ch;
      if (cur && ctx.measureText(next).width > maxW) {
        lines.push(cur);
        cur = ch;
      } else {
        cur = next;
      }
    }
    if (cur) lines.push(cur);
  }
  return lines;
}

function drawCroppedImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  dx: number,
  dy: number,
  dw: number,
  dh: number,
  radius: number,
  cropMode: 'contain' | 'cover',
): void {
  ctx.save();
  drawRoundedRectPath(ctx, dx, dy, dw, dh, radius);
  ctx.clip();
  const iw = img.naturalWidth || 1;
  const ih = img.naturalHeight || 1;
  if (cropMode === 'cover') {
    const scale = Math.max(dw / iw, dh / ih);
    const sw = dw / scale;
    const sh = dh / scale;
    ctx.drawImage(img, (iw - sw) / 2, (ih - sh) / 2, sw, sh, dx, dy, dw, dh);
  } else {
    const scale = Math.min(dw / iw, dh / ih);
    const rw = iw * scale;
    const rh = ih * scale;
    ctx.drawImage(img, dx + (dw - rw) / 2, dy + (dh - rh) / 2, rw, rh);
  }
  ctx.restore();
}

function splitCanvasIntoSegments(
  source: HTMLCanvasElement,
  maxSegHeight = SAFE_SINGLE_CANVAS_HEIGHT,
): RenderedCollageOutput {
  const totalW = source.width;
  const totalH = source.height;
  if (totalH <= maxSegHeight) {
    return {
      segments: [{ canvas: source, width: totalW, height: totalH, index: 1 }],
      totalWidth: totalW,
      totalHeight: totalH,
      wasSegmented: false,
    };
  }
  const segments: Array<{ canvas: HTMLCanvasElement; width: number; height: number; index: number }> = [];
  let y = 0;
  let index = 1;
  while (y < totalH) {
    const segH = Math.min(maxSegHeight, totalH - y);
    const seg = document.createElement('canvas');
    seg.width = totalW;
    seg.height = segH;
    const sctx = seg.getContext('2d')!;
    sctx.drawImage(source, 0, y, totalW, segH, 0, 0, totalW, segH);
    segments.push({ canvas: seg, width: totalW, height: segH, index });
    y += segH;
    index += 1;
  }
  source.width = 1;
  source.height = 1;
  return {
    segments,
    totalWidth: totalW,
    totalHeight: totalH,
    wasSegmented: true,
  };
}

/**
 * Render Photo Collage (Vertical / Horizontal / Grid / Custom row pattern)
 */
export async function renderPhotoCollage(
  photos: CollagePhotoItem[],
  config: CollageStyleConfig,
): Promise<RenderedCollageOutput> {
  if (!photos.length) throw new Error('请先上传至少一张图片');

  const loaded = await Promise.all(
    photos.map(async (p) => ({
      item: p,
      img: await loadImage(p.src),
    })),
  );

  const pad = clamp(config.padding, 0, 120);
  const gap = clamp(config.spacing, 0, 100);
  const radius = clamp(config.borderRadius, 0, 60);
  const hasHeader = Boolean(config.headerTitle.trim() || config.headerSubtitle.trim() || config.brandLogoUrl);
  const hasFooter = Boolean(config.footerText.trim());
  const headerH = hasHeader ? 168 : 0;
  const footerH = hasFooter ? 92 : 0;

  let logoImg: HTMLImageElement | null = null;
  if (config.brandLogoUrl) {
    try {
      logoImg = await loadImage(config.brandLogoUrl);
    } catch {
      logoImg = null;
    }
  }

  const drawHeaderFooter = (ctx: CanvasRenderingContext2D, totalW: number, totalH: number) => {
    ctx.fillStyle = config.backgroundColor || '#FFFFFF';
    ctx.fillRect(0, 0, totalW, totalH);

    if (hasHeader) {
      let textX = pad;
      if (logoImg) {
        const lh = 72;
        const lw = Math.round(lh * ((logoImg.naturalWidth || 1) / (logoImg.naturalHeight || 1)));
        ctx.drawImage(logoImg, pad, pad + 18, Math.min(lw, 200), lh);
        textX += Math.min(lw, 200) + 24;
      }
      ctx.fillStyle = '#0F1D3A';
      ctx.font = '800 44px "PingFang SC", "Microsoft YaHei", sans-serif';
      ctx.textBaseline = 'top';
      ctx.textAlign = 'left';
      if (config.headerTitle.trim()) {
        ctx.fillText(config.headerTitle.trim(), textX, pad + 18);
      }
      if (config.headerSubtitle.trim()) {
        ctx.fillStyle = '#475569';
        ctx.font = '500 28px "PingFang SC", "Microsoft YaHei", sans-serif';
        ctx.fillText(config.headerSubtitle.trim(), textX, pad + 78);
      }
      ctx.fillStyle = config.primaryColor || '#1A6BFF';
      ctx.fillRect(pad, pad + headerH - 22, 88, 6);
    }

    if (hasFooter) {
      ctx.fillStyle = '#64748B';
      ctx.font = '500 26px "PingFang SC", "Microsoft YaHei", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(config.footerText.trim(), totalW / 2, totalH - pad - footerH / 2 + 8);
    }
  };

  if (config.mode === 'horizontal') {
    const contentH = clamp(config.targetHeight || 1080, 320, 2400);
    const widths = loaded.map(({ img }) => Math.round((img.naturalWidth / Math.max(1, img.naturalHeight)) * contentH));
    const totalW = pad * 2 + widths.reduce((a, b) => a + b, 0) + gap * Math.max(0, loaded.length - 1);
    const totalH = pad * 2 + headerH + contentH + footerH;
    const canvas = document.createElement('canvas');
    canvas.width = Math.min(totalW, 14000);
    canvas.height = totalH;
    const ctx = canvas.getContext('2d')!;
    drawHeaderFooter(ctx, canvas.width, totalH);

    let x = pad;
    const y = pad + headerH;
    loaded.forEach(({ img }, idx) => {
      const w = widths[idx];
      drawCroppedImage(ctx, img, x, y, w, contentH, radius, config.cropMode);
      if (config.showDivider && idx < loaded.length - 1 && gap >= 4) {
        ctx.fillStyle = config.dividerColor || '#E2E8F0';
        ctx.fillRect(x + w + gap / 2 - 1, y, 2, contentH);
      }
      x += w + gap;
    });
    return { segments: [{ canvas, width: canvas.width, height: canvas.height, index: 1 }], totalWidth: canvas.width, totalHeight: canvas.height, wasSegmented: false };
  }

  const totalW = clamp(config.targetWidth || 1080, 480, 2400);
  const innerW = totalW - pad * 2;

  if (config.mode === 'vertical') {
    const heights = loaded.map(({ img, item }) => {
      const imgH = Math.round((img.naturalHeight / Math.max(1, img.naturalWidth)) * innerW);
      return imgH + (item.caption?.trim() ? 58 : 0);
    });
    const totalH = pad * 2 + headerH + heights.reduce((a, b) => a + b, 0) + gap * Math.max(0, loaded.length - 1) + footerH;

    // Render segmented cleanly if height > safe limit
    const segLimit = SAFE_SINGLE_CANVAS_HEIGHT;
    if (totalH <= segLimit) {
      const canvas = document.createElement('canvas');
      canvas.width = totalW;
      canvas.height = totalH;
      const ctx = canvas.getContext('2d')!;
      drawHeaderFooter(ctx, totalW, totalH);

      let y = pad + headerH;
      loaded.forEach(({ img, item }, idx) => {
        const imgH = Math.round((img.naturalHeight / Math.max(1, img.naturalWidth)) * innerW);
        drawCroppedImage(ctx, img, pad, y, innerW, imgH, radius, config.cropMode);
        y += imgH;
        if (item.caption?.trim()) {
          ctx.fillStyle = '#334155';
          ctx.font = '600 28px "PingFang SC", "Microsoft YaHei", sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(item.caption.trim(), totalW / 2, y + 30);
          y += 58;
        }
        if (config.showDivider && idx < loaded.length - 1) {
          ctx.fillStyle = config.dividerColor || '#E2E8F0';
          ctx.fillRect(pad, y + gap / 2 - 1, innerW, 2);
        }
        y += gap;
      });
      return { segments: [{ canvas, width: totalW, height: totalH, index: 1 }], totalWidth: totalW, totalHeight: totalH, wasSegmented: false };
    }

    // Build segments directly without overflowing a single Canvas
    const segments: Array<{ canvas: HTMLCanvasElement; width: number; height: number; index: number }> = [];
    let currentIdx = 0;
    let segNum = 1;
    while (currentIdx < loaded.length) {
      const chunk: typeof loaded = [];
      let chunkH = pad * 2 + (segNum === 1 ? headerH : 0);
      while (currentIdx < loaded.length) {
        const nextH = heights[currentIdx] + (chunk.length > 0 ? gap : 0);
        if (chunk.length > 0 && chunkH + nextH + footerH > segLimit) break;
        chunk.push(loaded[currentIdx]);
        chunkH += nextH;
        currentIdx += 1;
      }
      const isLast = currentIdx >= loaded.length;
      if (isLast) chunkH += footerH;
      const segCanvas = document.createElement('canvas');
      segCanvas.width = totalW;
      segCanvas.height = Math.min(chunkH, segLimit);
      const sctx = segCanvas.getContext('2d')!;
      sctx.fillStyle = config.backgroundColor || '#FFFFFF';
      sctx.fillRect(0, 0, segCanvas.width, segCanvas.height);
      if (segNum === 1 && hasHeader) {
        drawHeaderFooter(sctx, segCanvas.width, segCanvas.height);
      }
      let y = pad + (segNum === 1 ? headerH : 0);
      chunk.forEach(({ img, item }, idx) => {
        const imgH = Math.round((img.naturalHeight / Math.max(1, img.naturalWidth)) * innerW);
        drawCroppedImage(sctx, img, pad, y, innerW, imgH, radius, config.cropMode);
        y += imgH;
        if (item.caption?.trim()) {
          sctx.fillStyle = '#334155';
          sctx.font = '600 28px "PingFang SC", "Microsoft YaHei", sans-serif';
          sctx.textAlign = 'center';
          sctx.textBaseline = 'middle';
          sctx.fillText(item.caption.trim(), totalW / 2, y + 30);
          y += 58;
        }
        if (config.showDivider && idx < chunk.length - 1) {
          sctx.fillStyle = config.dividerColor || '#E2E8F0';
          sctx.fillRect(pad, y + gap / 2 - 1, innerW, 2);
        }
        y += gap;
      });
      if (isLast && hasFooter) {
        sctx.fillStyle = '#64748B';
        sctx.font = '500 26px "PingFang SC", "Microsoft YaHei", sans-serif';
        sctx.textAlign = 'center';
        sctx.textBaseline = 'middle';
        sctx.fillText(config.footerText.trim(), totalW / 2, segCanvas.height - pad - footerH / 2 + 8);
      }
      segments.push({ canvas: segCanvas, width: segCanvas.width, height: segCanvas.height, index: segNum });
      segNum += 1;
    }
    return { segments, totalWidth: totalW, totalHeight: totalH, wasSegmented: true };
  }

  // Grid or Custom Row Pattern
  const rows: Array<typeof loaded> = [];
  if (config.mode === 'custom') {
    const pattern = config.customRowPattern
      .split(/[,，\s]+/)
      .map((n) => clamp(parseInt(n, 10) || 1, 1, 5))
      .filter((n) => n > 0);
    let cursor = 0;
    let pIdx = 0;
    while (cursor < loaded.length) {
      const count = pattern[pIdx % Math.max(1, pattern.length)] || 2;
      rows.push(loaded.slice(cursor, cursor + count));
      cursor += count;
      pIdx += 1;
    }
  } else {
    const cols = clamp(config.gridCols || 2, 1, 5);
    for (let i = 0; i < loaded.length; i += cols) {
      rows.push(loaded.slice(i, i + cols));
    }
  }

  const rowHeights = rows.map((row) => {
    const cellW = (innerW - gap * (row.length - 1)) / row.length;
    if (row.length === 1) {
      const img = row[0].img;
      return Math.round((img.naturalHeight / Math.max(1, img.naturalWidth)) * cellW);
    }
    return Math.round(cellW);
  });

  const totalH = pad * 2 + headerH + rowHeights.reduce((a, b) => a + b, 0) + gap * Math.max(0, rows.length - 1) + footerH;
  const canvas = document.createElement('canvas');
  canvas.width = totalW;
  canvas.height = totalH;
  const ctx = canvas.getContext('2d')!;
  drawHeaderFooter(ctx, totalW, totalH);

  let y = pad + headerH;
  rows.forEach((row, rIdx) => {
    const rh = rowHeights[rIdx];
    const cellW = (innerW - gap * (row.length - 1)) / row.length;
    row.forEach(({ img }, cIdx) => {
      const x = pad + cIdx * (cellW + gap);
      drawCroppedImage(ctx, img, x, y, cellW, rh, radius, config.cropMode);
    });
    y += rh + gap;
  });

  return splitCanvasIntoSegments(canvas);
}

/**
 * Render Modular E-commerce Product Detail Long Image (门窗/家具/全屋定制/建材/工厂产品)
 */
export async function renderProductDetailLongImage(
  blocks: ProductDetailBlock[],
  config: CollageStyleConfig,
): Promise<RenderedCollageOutput> {
  const activeBlocks = blocks.filter((b) => b.enabled);
  if (!activeBlocks.length) throw new Error('请至少启用一个产品详情模块');

  const W = clamp(config.targetWidth || 1080, 750, 1600);
  const pad = 56;
  const innerW = W - pad * 2;
  const primary = config.primaryColor || '#1A6BFF';
  const bg = config.backgroundColor || '#F5F7FA';

  const blockCanvases: HTMLCanvasElement[] = [];

  for (const blk of activeBlocks) {
    const loadedImgs: HTMLImageElement[] = [];
    for (const src of blk.images) {
      try {
        loadedImgs.push(await loadImage(src));
      } catch {
        // skip broken image
      }
    }

    // Measure & render each block on its own clean sub-canvas (avoids single canvas overflow!)
    const measureCtx = document.createElement('canvas').getContext('2d')!;
    let blockH = 260;

    if (blk.type === 'brand-intro') {
      measureCtx.font = '500 30px "PingFang SC", "Microsoft YaHei", sans-serif';
      const bodyLines = wrapLines(measureCtx, blk.body, innerW - 72);
      blockH = 270 + bodyLines.length * 48 + (blk.bulletPoints.length ? 110 : 0) + (loadedImgs.length ? 460 : 0);
    } else if (blk.type === 'hero') {
      const imgH = loadedImgs[0]
        ? Math.min(1080, Math.round((loadedImgs[0].naturalHeight / Math.max(1, loadedImgs[0].naturalWidth)) * innerW))
        : 580;
      blockH = 260 + imgH;
    } else if (blk.type === 'selling-points') {
      const items = blk.bulletPoints.filter((s) => s.trim());
      blockH = 230 + Math.max(1, items.length) * 116;
    } else if (blk.type === 'specs') {
      const rows = blk.specs.filter((r) => r.label.trim() || r.value.trim());
      blockH = 240 + Math.max(1, rows.length) * 86;
    } else if (blk.type === 'contact') {
      blockH = 440;
    } else {
      // materials, craft, details, scenarios
      measureCtx.font = '500 30px "PingFang SC", "Microsoft YaHei", sans-serif';
      const bodyLines = wrapLines(measureCtx, blk.body, innerW - 64);
      let imgsH = 0;
      if (loadedImgs.length === 1) {
        imgsH = Math.min(820, Math.round((loadedImgs[0].naturalHeight / Math.max(1, loadedImgs[0].naturalWidth)) * (innerW - 64))) + 32;
      } else if (loadedImgs.length >= 2) {
        const rowsCount = Math.ceil(loadedImgs.length / 2);
        imgsH = rowsCount * 360 + 24;
      } else {
        imgsH = 340;
      }
      blockH = 220 + bodyLines.length * 46 + (blk.bulletPoints.length ? 84 : 0) + imgsH;
    }

    const bc = document.createElement('canvas');
    bc.width = W;
    bc.height = Math.max(240, blockH);
    const ctx = bc.getContext('2d')!;

    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, bc.height);

    const drawModuleHeader = (startY: number, dark = false) => {
      ctx.fillStyle = dark ? '#93C5FD' : primary;
      ctx.font = '700 24px "PingFang SC", "Microsoft YaHei", sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(blk.badge || blk.type.toUpperCase(), pad + 36, startY);

      ctx.fillStyle = dark ? '#FFFFFF' : '#0F1D3A';
      ctx.font = '900 48px "PingFang SC", "Microsoft YaHei", sans-serif';
      ctx.fillText(blk.title, pad + 36, startY + 38);

      if (blk.subtitle.trim()) {
        ctx.fillStyle = dark ? '#CBD5E1' : '#64748B';
        ctx.font = '500 28px "PingFang SC", "Microsoft YaHei", sans-serif';
        ctx.fillText(blk.subtitle, pad + 36, startY + 104);
        return startY + 158;
      }
      return startY + 114;
    };

    if (blk.type === 'brand-intro') {
      drawRoundedRectPath(ctx, pad, 20, innerW, bc.height - 40, 22);
      ctx.fillStyle = '#0F1D3A';
      ctx.fill();
      let y = drawModuleHeader(56, true);
      ctx.fillStyle = '#E2E8F0';
      ctx.font = '500 30px "PingFang SC", "Microsoft YaHei", sans-serif';
      for (const line of wrapLines(ctx, blk.body, innerW - 72)) {
        ctx.fillText(line, pad + 36, y);
        y += 46;
      }
      if (blk.bulletPoints.length) {
        y += 20;
        const bw = (innerW - 72 - 24 * (blk.bulletPoints.length - 1)) / blk.bulletPoints.length;
        blk.bulletPoints.forEach((pt, idx) => {
          const bx = pad + 36 + idx * (bw + 24);
          drawRoundedRectPath(ctx, bx, y, bw, 72, 12);
          ctx.fillStyle = '#1B2E52';
          ctx.fill();
          ctx.fillStyle = '#FFFFFF';
          ctx.font = '700 26px "PingFang SC", sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(pt, bx + bw / 2, y + 36);
        });
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        y += 96;
      }
      if (loadedImgs[0]) {
        drawCroppedImage(ctx, loadedImgs[0], pad + 36, y, innerW - 72, 420, 14, 'cover');
      }
    } else if (blk.type === 'hero') {
      drawRoundedRectPath(ctx, pad, 16, innerW, bc.height - 32, 22);
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
      const y = drawModuleHeader(48, false);
      const imgH = bc.height - y - 48;
      if (loadedImgs[0]) {
        drawCroppedImage(ctx, loadedImgs[0], pad + 24, y, innerW - 48, imgH, 16, 'cover');
      } else {
        drawRoundedRectPath(ctx, pad + 24, y, innerW - 48, imgH, 16);
        ctx.fillStyle = '#E6F0FF';
        ctx.fill();
        ctx.fillStyle = '#3B5998';
        ctx.font = '700 32px "PingFang SC", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('请在此模块上传高清产品主图', W / 2, y + imgH / 2);
      }
    } else if (blk.type === 'selling-points') {
      drawRoundedRectPath(ctx, pad, 16, innerW, bc.height - 32, 22);
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
      let y = drawModuleHeader(48, false);
      const pts = blk.bulletPoints.filter((s) => s.trim());
      pts.forEach((pt, idx) => {
        drawRoundedRectPath(ctx, pad + 36, y, innerW - 72, 94, 14);
        ctx.fillStyle = '#F4F8FF';
        ctx.fill();
        drawRoundedRectPath(ctx, pad + 56, y + 20, 54, 54, 12);
        ctx.fillStyle = primary;
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.font = '800 26px "PingFang SC", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(idx + 1).padStart(2, '0'), pad + 83, y + 48);

        ctx.fillStyle = '#0F1D3A';
        ctx.font = '700 30px "PingFang SC", "Microsoft YaHei", sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(pt, pad + 132, y + 48);
        y += 112;
      });
    } else if (blk.type === 'specs') {
      drawRoundedRectPath(ctx, pad, 16, innerW, bc.height - 32, 22);
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
      let y = drawModuleHeader(48, false);
      const rows = blk.specs.filter((r) => r.label.trim() || r.value.trim());
      rows.forEach((row, idx) => {
        drawRoundedRectPath(ctx, pad + 36, y, innerW - 72, 74, 10);
        ctx.fillStyle = idx % 2 === 0 ? '#F8FAFC' : '#FFFFFF';
        ctx.fill();
        ctx.strokeStyle = '#E2E8F0';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        ctx.fillStyle = primary;
        ctx.font = '700 28px "PingFang SC", sans-serif';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(row.label, pad + 60, y + 37);

        ctx.fillStyle = '#0F1D3A';
        ctx.font = '600 28px "PingFang SC", sans-serif';
        ctx.fillText(row.value, pad + 280, y + 37);
        y += 82;
      });
    } else if (blk.type === 'contact') {
      drawRoundedRectPath(ctx, pad, 16, innerW, bc.height - 32, 22);
      ctx.fillStyle = '#0F1D3A';
      ctx.fill();
      const y = drawModuleHeader(48, true);
      const hasQr = Boolean(blk.qrCodeUrl);
      const leftW = hasQr ? innerW - 320 : innerW - 72;

      ctx.fillStyle = '#E2E8F0';
      ctx.font = '500 28px "PingFang SC", sans-serif';
      let ty = y;
      for (const line of wrapLines(ctx, blk.body, leftW)) {
        ctx.fillText(line, pad + 36, ty);
        ty += 42;
      }
      ty += 16;
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '700 30px "PingFang SC", sans-serif';
      if (blk.phone) {
        ctx.fillText(`咨询热线：${blk.phone}`, pad + 36, ty);
        ty += 46;
      }
      if (blk.wechat) {
        ctx.fillText(`官方微信：${blk.wechat}`, pad + 36, ty);
        ty += 46;
      }
      if (blk.address) {
        ctx.fillStyle = '#93C5FD';
        ctx.font = '500 26px "PingFang SC", sans-serif';
        ctx.fillText(`展厅/工厂地址：${blk.address}`, pad + 36, ty);
      }

      if (blk.qrCodeUrl) {
        try {
          const qrImg = await loadImage(blk.qrCodeUrl);
          drawRoundedRectPath(ctx, W - pad - 246, y - 6, 210, 210, 14);
          ctx.fillStyle = '#FFFFFF';
          ctx.fill();
          ctx.drawImage(qrImg, W - pad - 234, y + 6, 186, 186);
        } catch {
          // ignore
        }
      }
    } else {
      // materials / craft / details / scenarios
      drawRoundedRectPath(ctx, pad, 16, innerW, bc.height - 32, 22);
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
      let y = drawModuleHeader(48, false);
      ctx.fillStyle = '#334155';
      ctx.font = '500 30px "PingFang SC", "Microsoft YaHei", sans-serif';
      for (const line of wrapLines(ctx, blk.body, innerW - 72)) {
        ctx.fillText(line, pad + 36, y);
        y += 46;
      }
      if (blk.bulletPoints.length) {
        y += 12;
        let bx = pad + 36;
        blk.bulletPoints.forEach((tag) => {
          ctx.font = '700 24px "PingFang SC", sans-serif';
          const tw = ctx.measureText(tag).width + 36;
          drawRoundedRectPath(ctx, bx, y, tw, 48, 24);
          ctx.fillStyle = '#EFF6FF';
          ctx.fill();
          ctx.fillStyle = primary;
          ctx.textBaseline = 'middle';
          ctx.fillText(tag, bx + 18, y + 24);
          bx += tw + 14;
        });
        ctx.textBaseline = 'top';
        y += 68;
      } else {
        y += 16;
      }

      if (loadedImgs.length === 1) {
        const ih = Math.min(820, Math.round((loadedImgs[0].naturalHeight / Math.max(1, loadedImgs[0].naturalWidth)) * (innerW - 72)));
        drawCroppedImage(ctx, loadedImgs[0], pad + 36, y, innerW - 72, ih, 14, 'cover');
      } else if (loadedImgs.length >= 2) {
        const cellW = (innerW - 72 - 20) / 2;
        loadedImgs.forEach((img, idx) => {
          const r = Math.floor(idx / 2);
          const c = idx % 2;
          drawCroppedImage(ctx, img, pad + 36 + c * (cellW + 20), y + r * 356, cellW, 336, 14, 'cover');
        });
      } else {
        drawRoundedRectPath(ctx, pad + 36, y, innerW - 72, 280, 14);
        ctx.fillStyle = '#F1F5F9';
        ctx.fill();
        ctx.fillStyle = '#64748B';
        ctx.font = '600 28px "PingFang SC", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('可上传实拍图片展示材质 / 工艺 / 细节', W / 2, y + 140);
      }
    }

    blockCanvases.push(bc);
  }

  // Merge block canvases into segments within SAFE_SINGLE_CANVAS_HEIGHT
  const totalHeight = blockCanvases.reduce((sum, c) => sum + c.height, 0);
  const segments: Array<{ canvas: HTMLCanvasElement; width: number; height: number; index: number }> = [];
  let idx = 0;
  let segNum = 1;

  while (idx < blockCanvases.length) {
    const group: HTMLCanvasElement[] = [];
    let groupH = 0;
    while (idx < blockCanvases.length) {
      const nextH = blockCanvases[idx].height;
      if (group.length > 0 && groupH + nextH > SAFE_SINGLE_CANVAS_HEIGHT) break;
      group.push(blockCanvases[idx]);
      groupH += nextH;
      idx += 1;
    }
    const merged = document.createElement('canvas');
    merged.width = W;
    merged.height = groupH;
    const mctx = merged.getContext('2d')!;
    let y = 0;
    for (const c of group) {
      mctx.drawImage(c, 0, y);
      y += c.height;
      c.width = 1;
      c.height = 1;
    }
    segments.push({ canvas: merged, width: W, height: groupH, index: segNum });
    segNum += 1;
  }

  return {
    segments,
    totalWidth: W,
    totalHeight,
    wasSegmented: segments.length > 1,
  };
}
