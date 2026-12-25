import type {
  CanvasLayer,
  ColorPalette,
  CoverTemplate,
  EditableFieldMeta,
  EditableFieldRole,
  EditorProject,
  ImageLayer,
  ShapeKind,
  ShapeLayer,
  TextLayer,
  TextLayerStyle,
} from '../types/editor';
import type { BrandProfile } from '../types/brand';
import { SYSTEM_FONTS } from '../editor/presets/platforms';
import { uid } from '../utils/id';

export const DEFAULT_FONT = SYSTEM_FONTS[0].value;
export const SERIF_FONT = SYSTEM_FONTS[2].value;
export const IMPACT_FONT = SYSTEM_FONTS[6].value;
export const MONO_FONT = SYSTEM_FONTS[5].value;

export function makeText(
  id: string,
  name: string,
  content: string,
  x: number,
  y: number,
  width: number,
  height: number,
  style: Partial<TextLayerStyle>,
  extra?: Partial<TextLayer>,
): TextLayer {
  return {
    id,
    type: 'text',
    name,
    content,
    x,
    y,
    width,
    height,
    rotation: extra?.rotation ?? 0,
    opacity: extra?.opacity ?? 1,
    locked: extra?.locked ?? false,
    visible: extra?.visible ?? true,
    zIndex: extra?.zIndex ?? 10,
    role: extra?.role,
    themeSlot: extra?.themeSlot,
    style: {
      fontFamily: DEFAULT_FONT,
      fontSize: 64,
      fontWeight: 700,
      color: '#0F1D3A',
      lineHeight: 1.24,
      letterSpacing: 0,
      align: 'left',
      autoShrink: true,
      ...style,
    },
  };
}

export function makeShape(
  id: string,
  name: string,
  shapeKind: ShapeKind,
  x: number,
  y: number,
  width: number,
  height: number,
  fill: string,
  extra?: Partial<ShapeLayer> & {
    strokeColor?: string;
    strokeWidth?: number;
    borderRadius?: number;
    badgeText?: string;
    badgeTextColor?: string;
    shadowColor?: string;
    shadowBlur?: number;
    shadowOffsetY?: number;
  },
): ShapeLayer {
  return {
    id,
    type: 'shape',
    name,
    x,
    y,
    width,
    height,
    rotation: extra?.rotation ?? 0,
    opacity: extra?.opacity ?? 1,
    locked: extra?.locked ?? false,
    visible: extra?.visible ?? true,
    zIndex: extra?.zIndex ?? 2,
    role: extra?.role,
    themeSlot: extra?.themeSlot,
    style: {
      shapeKind,
      fill,
      strokeColor: extra?.strokeColor,
      strokeWidth: extra?.strokeWidth,
      borderRadius: extra?.borderRadius,
      badgeText: extra?.badgeText,
      badgeTextColor: extra?.badgeTextColor,
      shadowColor: extra?.shadowColor,
      shadowBlur: extra?.shadowBlur,
      shadowOffsetY: extra?.shadowOffsetY,
    },
  };
}

export function makeImage(
  id: string,
  name: string,
  x: number,
  y: number,
  width: number,
  height: number,
  opts?: {
    src?: string;
    placeholderLabel?: string;
    placeholderBg?: string;
    borderRadius?: number;
    cropShape?: 'rect' | 'rounded' | 'circle';
    borderColor?: string;
    borderWidth?: number;
    zIndex?: number;
    role?: EditableFieldRole;
    rotation?: number;
    opacity?: number;
    shadowColor?: string;
    shadowBlur?: number;
    shadowOffsetY?: number;
  },
): ImageLayer {
  return {
    id,
    type: 'image',
    name,
    src: opts?.src ?? '',
    x,
    y,
    width,
    height,
    rotation: opts?.rotation ?? 0,
    opacity: opts?.opacity ?? 1,
    locked: false,
    visible: true,
    zIndex: opts?.zIndex ?? 4,
    role: opts?.role,
    style: {
      fitMode: 'cover',
      cropShape: opts?.cropShape ?? (opts?.borderRadius ? 'rounded' : 'rect'),
      borderRadius: opts?.borderRadius ?? 0,
      flipX: false,
      flipY: false,
      borderColor: opts?.borderColor,
      borderWidth: opts?.borderWidth,
      shadowColor: opts?.shadowColor,
      shadowBlur: opts?.shadowBlur,
      shadowOffsetY: opts?.shadowOffsetY,
      lockAspectRatio: true,
      focalX: 0.5,
      focalY: 0.5,
      zoom: 1,
      placeholderLabel: opts?.placeholderLabel ?? '点击替换图片',
      placeholderBg: opts?.placeholderBg ?? '#E6EEF9',
      filters: {
        brightness: 0,
        contrast: 0,
        saturation: 0,
        blur: 0,
        grayscale: false,
        blackAndWhite: false,
      },
    },
  };
}

export function inferEditableFields(layers: CanvasLayer[]): EditableFieldMeta[] {
  const map: Record<EditableFieldRole, EditableFieldMeta> = {
    mainTitle: { role: 'mainTitle', label: '主标题', placeholder: '输入醒目主标题', kind: 'text' },
    subtitle: { role: 'subtitle', label: '副标题', placeholder: '输入补充副标题', kind: 'text' },
    highlightKeywords: { role: 'highlightKeywords', label: '重点关键词', placeholder: '多个关键词用逗号分隔', kind: 'text' },
    tag: { role: 'tag', label: '顶部标签', placeholder: '如：干货收藏 / 新品上市', kind: 'text' },
    price: { role: 'price', label: '价格信息', placeholder: '如：¥299 / 限时特惠', kind: 'text' },
    brandName: { role: 'brandName', label: '品牌名称', placeholder: '输入品牌或账号名', kind: 'text' },
    authorName: { role: 'authorName', label: '作者名称', placeholder: '输入主理人/作者名', kind: 'text' },
    number: { role: 'number', label: '核心数字', placeholder: '如：01 / 5 / 99%', kind: 'text' },
    body: { role: 'body', label: '正文/卖点', placeholder: '输入要点或说明文字', kind: 'text' },
    bgImage: { role: 'bgImage', label: '背景图片', placeholder: '上传封面背景图', kind: 'image' },
    productImage: { role: 'productImage', label: '产品/主体图片', placeholder: '上传主图素材', kind: 'image' },
    brandLogo: { role: 'brandLogo', label: '品牌 Logo', placeholder: '上传透明 PNG Logo', kind: 'image' },
  };
  const seen = new Set<EditableFieldRole>();
  const fields: EditableFieldMeta[] = [];
  for (const l of layers) {
    if (l.role && !seen.has(l.role)) {
      seen.add(l.role);
      fields.push(map[l.role]);
    }
  }
  if (!seen.has('highlightKeywords')) {
    fields.splice(Math.min(2, fields.length), 0, map.highlightKeywords);
  }
  if (!seen.has('bgImage')) {
    fields.push(map.bgImage);
  }
  return fields;
}

export function createProjectFromTemplate(template: CoverTemplate): EditorProject {
  const clonedLayers: CanvasLayer[] = JSON.parse(JSON.stringify(template.layers)).map(
    (l: CanvasLayer, idx: number) => ({
      ...l,
      id: uid('layer'),
      zIndex: l.zIndex ?? idx + 1,
    }),
  );

  return {
    id: uid('proj'),
    name: `${template.name}`,
    createdAt: Date.now(),
    updatedAt: Date.now(),
    width: template.width,
    height: template.height,
    templateId: template.id,
    background: JSON.parse(JSON.stringify(template.background)),
    layers: clonedLayers,
  };
}

export function applyColorPaletteToProject(
  project: EditorProject,
  palette: ColorPalette,
): EditorProject {
  const next: EditorProject = JSON.parse(JSON.stringify(project));
  next.background.color = palette.bg;
  if (next.background.overlayColor) {
    next.background.overlayColor = palette.bg;
  }

  next.layers = next.layers.map((layer) => {
    const slot = layer.themeSlot;
    if (layer.type === 'shape') {
      if (slot === 'primary') layer.style.fill = palette.primary;
      else if (slot === 'secondary') layer.style.fill = palette.secondary;
      else if (slot === 'accent') layer.style.fill = palette.accent;
      else if (slot === 'surface') layer.style.fill = palette.surface;
      else if (slot === 'bg') layer.style.fill = palette.bg;
      if (layer.style.strokeColor && slot === 'primary') {
        layer.style.strokeColor = palette.primary;
      }
      if (layer.style.badgeTextColor && (slot === 'primary' || slot === 'secondary')) {
        layer.style.badgeTextColor = palette.textOnPrimary;
      }
    } else if (layer.type === 'text') {
      if (slot === 'primary') layer.style.color = palette.primary;
      else if (slot === 'secondary') layer.style.color = palette.secondary;
      else if (slot === 'accent') layer.style.color = palette.accent;
      else if (slot === 'textOnPrimary') layer.style.color = palette.textOnPrimary;
      else if (slot === 'textSecondary') layer.style.color = palette.textSecondary;
      else layer.style.color = palette.textPrimary;

      if (layer.style.backgroundColor && layer.style.backgroundColor !== 'transparent') {
        if (slot === 'textOnPrimary') {
          layer.style.backgroundColor = palette.primary;
        } else {
          layer.style.backgroundColor = palette.surface;
        }
      }
      if (layer.style.highlightColor) {
        layer.style.highlightColor = palette.primary;
      }
      if (layer.style.highlightBgColor) {
        layer.style.highlightBgColor = palette.accent;
      }
    }
    return layer;
  });

  next.updatedAt = Date.now();
  return next;
}

export function applyBrandToProject(
  project: EditorProject,
  brand: BrandProfile,
): EditorProject {
  const next: EditorProject = JSON.parse(JSON.stringify(project));
  let hasLogoLayer = false;

  next.layers = next.layers.map((layer) => {
    if (layer.type === 'text') {
      if (layer.role === 'brandName') {
        layer.content = brand.name;
      } else if (layer.role === 'authorName' && brand.slogan) {
        layer.content = `${brand.name} · ${brand.slogan}`;
      }
      if (brand.fontFamily && (layer.role === 'mainTitle' || layer.role === 'brandName')) {
        layer.style.fontFamily = brand.fontFamily;
      }
      if (layer.themeSlot === 'primary') {
        layer.style.color = brand.primaryColor;
      }
      if (layer.style.highlightColor) {
        layer.style.highlightColor = brand.primaryColor;
      }
      if (layer.style.backgroundColor && layer.themeSlot === 'textOnPrimary') {
        layer.style.backgroundColor = brand.primaryColor;
      }
    } else if (layer.type === 'shape') {
      if (layer.themeSlot === 'primary') {
        layer.style.fill = brand.primaryColor;
      } else if (layer.themeSlot === 'secondary') {
        layer.style.fill = brand.secondaryColor;
      } else if (layer.themeSlot === 'accent') {
        layer.style.fill = brand.accentColor || brand.primaryColor;
      }
    } else if (layer.type === 'image' && layer.role === 'brandLogo' && brand.logoDataUrl) {
      hasLogoLayer = true;
      layer.src = brand.logoDataUrl;
    }
    return layer;
  });

  // If brand has a logo and template didn't have a logo slot, add one neatly top-right
  if (brand.logoDataUrl && !hasLogoLayer) {
    const logoSize = Math.round(Math.min(next.width, next.height) * 0.11);
    next.layers.push(
      makeImage(
        uid('layer'),
        '品牌 Logo',
        next.width - logoSize - 44,
        44,
        logoSize,
        logoSize,
        {
          src: brand.logoDataUrl,
          borderRadius: 12,
          zIndex: 99,
          role: 'brandLogo',
        },
      ),
    );
  }

  next.updatedAt = Date.now();
  return next;
}

export interface QuickFillPayload {
  mainTitle?: string;
  subtitle?: string;
  highlightKeywords?: string;
  authorName?: string;
  brandName?: string;
  price?: string;
  tag?: string;
  bgImage?: string;
  productImage?: string;
  brandLogo?: string;
}

export function applyQuickFillToProject(
  project: EditorProject,
  payload: QuickFillPayload,
): EditorProject {
  const next: EditorProject = JSON.parse(JSON.stringify(project));

  if (payload.bgImage !== undefined && payload.bgImage !== '') {
    next.background = {
      ...next.background,
      type: 'image',
      imageSrc: payload.bgImage,
      imageFit: 'cover',
      imageOpacity: next.background.imageOpacity ?? 0.9,
    };
  }

  const keywords = payload.highlightKeywords
    ? payload.highlightKeywords
        .split(/[,，\s]+/)
        .map((s) => s.trim())
        .filter(Boolean)
    : undefined;

  let productFilled = false;
  let logoFilled = false;

  next.layers = next.layers.map((layer) => {
    if (layer.type === 'text') {
      if (layer.role === 'mainTitle') {
        if (payload.mainTitle !== undefined && payload.mainTitle !== '') {
          layer.content = payload.mainTitle;
        }
        if (keywords !== undefined) {
          layer.style.highlightKeywords = keywords;
          if (!layer.style.highlightColor) layer.style.highlightColor = '#1A6BFF';
        }
      }
      if (layer.role === 'subtitle' && payload.subtitle) layer.content = payload.subtitle;
      if (layer.role === 'authorName' && payload.authorName) layer.content = payload.authorName;
      if (layer.role === 'brandName' && payload.brandName) layer.content = payload.brandName;
      if (layer.role === 'price' && payload.price) layer.content = payload.price;
      if (layer.role === 'tag' && payload.tag) layer.content = payload.tag;
    } else if (layer.type === 'image') {
      if (layer.role === 'productImage' && payload.productImage && !productFilled) {
        layer.src = payload.productImage;
        productFilled = true;
      }
      if (layer.role === 'brandLogo' && payload.brandLogo && !logoFilled) {
        layer.src = payload.brandLogo;
        logoFilled = true;
      }
    }
    return layer;
  });

  if (payload.productImage && !productFilled) {
    const w = Math.round(next.width * 0.62);
    const h = Math.round(next.height * 0.36);
    next.layers.push(
      makeImage(uid('layer'), '产品主图', Math.round((next.width - w) / 2), Math.round(next.height * 0.45), w, h, {
        src: payload.productImage,
        borderRadius: 18,
        zIndex: 30,
        role: 'productImage',
      }),
    );
  }

  if (payload.brandLogo && !logoFilled) {
    const size = Math.round(Math.min(next.width, next.height) * 0.11);
    next.layers.push(
      makeImage(uid('layer'), '品牌 Logo', next.width - size - 44, 44, size, size, {
        src: payload.brandLogo,
        borderRadius: 12,
        zIndex: 99,
        role: 'brandLogo',
      }),
    );
  }

  next.updatedAt = Date.now();
  return next;
}
