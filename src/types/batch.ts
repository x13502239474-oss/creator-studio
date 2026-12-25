export type BatchToolTab = 'watermark' | 'rename' | 'resize' | 'color' | 'convert';

export interface BatchImageItem {
  id: string;
  file: File;
  name: string;
  previewUrl: string;
  width: number;
  height: number;
  size: number;
  status: 'pending' | 'processing' | 'done' | 'error';
  errorMessage?: string;
  outputBlob?: Blob;
  outputUrl?: string;
  outputName?: string;
  outputWidth?: number;
  outputHeight?: number;
  outputSize?: number;
  outputQuality?: number;
  warningMessage?: string;
}

export type WatermarkType = 'text' | 'logo' | 'combo';
export type WatermarkPosition =
  | 'top-left'
  | 'top-right'
  | 'bottom-left'
  | 'bottom-right'
  | 'center'
  | 'custom'
  | 'tile';

export interface WatermarkConfig {
  type: WatermarkType;
  text: string;
  subText?: string;
  logoDataUrl?: string;
  fontFamily: string;
  fontSize: number;
  color: string;
  opacity: number; // 0..1
  rotation: number; // -180..180
  logoScale: number; // 0.05..0.5 relative to image min edge
  margin: number; // px
  position: WatermarkPosition;
  customX: number; // 0..1
  customY: number; // 0..1
  tileGapX: number; // px
  tileGapY: number; // px
  tileStagger: boolean;
  textShadow: boolean;
  outputFormat: 'keep' | 'jpeg' | 'png' | 'webp';
  quality: number;
}

export interface WatermarkPreset {
  id: string;
  name: string;
  brandId?: string;
  config: WatermarkConfig;
  createdAt: number;
}

export type RenameMode =
  | 'prefix'
  | 'suffix'
  | 'unified'
  | 'date-seq'
  | 'brand-code';

export interface RenameConfig {
  mode: RenameMode;
  prefix: string;
  suffix: string;
  baseName: string;
  brandName: string;
  productCode: string;
  startIndex: number;
  digits: number;
  findText: string;
  replaceText: string;
  removeChars: string;
  preserveExtension: boolean;
}

export type ResizeMode =
  | 'by-width'
  | 'by-height'
  | 'fixed'
  | 'percent'
  | 'max-edge'
  | 'min-edge';

export type FixedResizeStrategy = 'contain' | 'cover' | 'pad' | 'stretch';

export interface ResizeConfig {
  mode: ResizeMode;
  width: number;
  height: number;
  percent: number;
  edgeLimit: number;
  fixedStrategy: FixedResizeStrategy;
  padColor: string;
  outputFormat: 'keep' | 'jpeg' | 'png' | 'webp';
  quality: number;
}

export interface ColorGradingConfig {
  preset: string;
  brightness: number; // -100..100
  contrast: number; // -100..100
  saturation: number; // -100..100
  warmth: number; // -100..100
  tint: number; // -100..100
  clarity: number; // 0..100
  grayscale: boolean;
  blackAndWhite: boolean;
  vintage: boolean;
  outputFormat: 'keep' | 'jpeg' | 'png' | 'webp';
  quality: number;
}

export interface ConvertConfig {
  targetFormat: 'jpeg' | 'png' | 'webp';
  quality: number; // 0.1..1
  jpgBgColor: string;
}

export type CompressMode =
  | 'keep-size'
  | 'keep-quality'
  | 'auto-balance'
  | 'custom-quality';

export interface CompressConfig {
  targetBytes: number;
  mode: CompressMode;
  customQuality: number; // 0.1..1
  outputFormat: 'auto' | 'jpeg' | 'webp' | 'png';
  allowDownscale: boolean;
  minWidth: number;
}
