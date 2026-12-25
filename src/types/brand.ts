export interface BrandTitleStyle {
  id: string;
  name: string;
  fontFamily: string;
  fontWeight: number;
  color: string;
  highlightColor: string;
  strokeColor?: string;
}

export interface BrandProfile {
  id: string;
  name: string;
  logoDataUrl?: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  fontFamily: string;
  slogan: string;
  wechatId: string;
  phone: string;
  address?: string;
  qrCodeDataUrl?: string;
  defaultWatermarkText: string;
  defaultWatermarkOpacity: number;
  defaultWatermarkPosition:
    | 'top-left'
    | 'top-right'
    | 'bottom-left'
    | 'bottom-right'
    | 'center'
    | 'tile';
  titleStyles: BrandTitleStyle[];
  createdAt: number;
  updatedAt: number;
}
