export type LayerType = 'text' | 'image' | 'shape';

export type TextAlign = 'left' | 'center' | 'right';
export type WritingMode = 'horizontal' | 'vertical';

export type ShapeKind =
  | 'rect'
  | 'roundedRect'
  | 'circle'
  | 'triangle'
  | 'arrow'
  | 'speechBubble'
  | 'tag'
  | 'star'
  | 'underline'
  | 'divider'
  | 'highlightBlock'
  | 'handCircle'
  | 'handArrow'
  | 'numberBadge'
  | 'checkmark'
  | 'warning'
  | 'iconSparkle'
  | 'iconFire'
  | 'iconCrown'
  | 'iconShield'
  | 'iconPhone'
  | 'iconWechat'
  | 'iconLocation';

export type ImageFitMode = 'cover' | 'contain' | 'stretch' | 'custom';
export type ImageCropShape = 'rect' | 'rounded' | 'circle';

export type EditableFieldRole =
  | 'mainTitle'
  | 'subtitle'
  | 'highlightKeywords'
  | 'authorName'
  | 'brandName'
  | 'price'
  | 'tag'
  | 'body'
  | 'number'
  | 'bgImage'
  | 'productImage'
  | 'brandLogo';

export interface TextLayerStyle {
  fontFamily: string;
  fontSize: number;
  fontWeight: number;
  color: string;
  lineHeight: number;
  letterSpacing: number;
  align: TextAlign;
  writingMode?: WritingMode;
  strokeColor?: string;
  strokeWidth?: number;
  shadowColor?: string;
  shadowBlur?: number;
  shadowOffsetX?: number;
  shadowOffsetY?: number;
  backgroundColor?: string;
  backgroundPaddingX?: number;
  backgroundPaddingY?: number;
  backgroundRadius?: number;
  highlightKeywords?: string[];
  highlightColor?: string;
  highlightBgColor?: string;
  highlightBold?: boolean;
  autoShrink?: boolean;
  minFontSize?: number;
}

export interface ImageFilters {
  brightness: number; // -100..100
  contrast: number; // -100..100
  saturation: number; // -100..100
  blur: number; // 0..20
  grayscale: boolean;
  blackAndWhite: boolean;
}

export interface ImageLayerStyle {
  fitMode: ImageFitMode;
  cropShape: ImageCropShape;
  borderRadius: number;
  flipX: boolean;
  flipY: boolean;
  borderColor?: string;
  borderWidth?: number;
  shadowColor?: string;
  shadowBlur?: number;
  shadowOffsetX?: number;
  shadowOffsetY?: number;
  lockAspectRatio: boolean;
  focalX: number; // 0..1
  focalY: number; // 0..1
  zoom: number; // 1..3
  filters: ImageFilters;
  placeholderLabel?: string;
  placeholderBg?: string;
}

export interface ShapeLayerStyle {
  shapeKind: ShapeKind;
  fill: string;
  strokeColor?: string;
  strokeWidth?: number;
  borderRadius?: number;
  shadowColor?: string;
  shadowBlur?: number;
  shadowOffsetX?: number;
  shadowOffsetY?: number;
  badgeText?: string;
  badgeTextColor?: string;
}

export interface BaseLayer {
  id: string;
  type: LayerType;
  name: string;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  opacity: number;
  locked: boolean;
  visible: boolean;
  zIndex: number;
  groupId?: string;
  role?: EditableFieldRole;
  themeSlot?: 'primary' | 'secondary' | 'accent' | 'bg' | 'surface' | 'textPrimary' | 'textSecondary' | 'textOnPrimary';
}

export interface TextLayer extends BaseLayer {
  type: 'text';
  content: string;
  style: TextLayerStyle;
}

export interface ImageLayer extends BaseLayer {
  type: 'image';
  src: string; // data URL or empty for placeholder slot
  naturalWidth?: number;
  naturalHeight?: number;
  style: ImageLayerStyle;
}

export interface ShapeLayer extends BaseLayer {
  type: 'shape';
  style: ShapeLayerStyle;
}

export type CanvasLayer = TextLayer | ImageLayer | ShapeLayer;

export interface CanvasBackground {
  type: 'solid' | 'transparent' | 'image';
  color: string;
  imageSrc?: string;
  imageFit?: ImageFitMode;
  imageOpacity?: number;
  overlayColor?: string;
  overlayOpacity?: number;
}

export interface SafeAreaSpec {
  id: string;
  name: string;
  top?: number; // ratio 0..1
  bottom?: number;
  left?: number;
  right?: number;
  centerCropRatio?: number; // e.g., 1 for 1:1 preview inside 3:4
  notes?: string;
}

export interface PlatformPreset {
  id: string;
  platform: string;
  label: string;
  ratioLabel: string;
  width: number;
  height: number;
  safeArea?: SafeAreaSpec;
  note?: string;
}

export type TemplateCategory =
  | 'cover'
  | 'comparison'
  | 'checklist'
  | 'product'
  | 'personal-ip';

export interface EditableFieldMeta {
  role: EditableFieldRole;
  label: string;
  placeholder: string;
  kind: 'text' | 'image';
}

export interface CoverTemplate {
  id: string;
  name: string;
  category: TemplateCategory;
  categoryLabel: string;
  platform: string;
  styleTag: string;
  width: number;
  height: number;
  background: CanvasBackground;
  layers: CanvasLayer[];
  tags: string[];
  thumbnail?: string;
  editableFields: EditableFieldMeta[];
}

export interface EditorProject {
  id: string;
  name: string;
  createdAt: number;
  updatedAt: number;
  width: number;
  height: number;
  platformId?: string;
  templateId?: string;
  background: CanvasBackground;
  layers: CanvasLayer[];
  thumbnail?: string;
  safeAreaEnabled?: boolean;
  safeAreaPadding?: { top: number; bottom: number; left: number; right: number };
}

export interface ColorPalette {
  id: string;
  name: string;
  bg: string;
  surface: string;
  primary: string;
  secondary: string;
  accent: string;
  textPrimary: string;
  textSecondary: string;
  textOnPrimary: string;
}

export interface ExportOptions {
  format: 'png' | 'jpeg' | 'webp';
  scale: number;
  quality: number; // 0.1..1
  transparentBg: boolean;
  includeBackground: boolean;
  includeWatermark: boolean;
  watermarkText?: string;
  watermarkOpacity?: number;
  filename: string;
}

export interface CustomFontRecord {
  id: string;
  name: string;
  family: string;
  dataUrl: string;
  createdAt: number;
}
