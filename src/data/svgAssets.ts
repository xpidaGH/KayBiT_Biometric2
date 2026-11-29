/**
 * KayBiT_Biometric2 - Structured SVG Geometry, Masks & Brand Asset Specifications
 */

export const SQUIRCLE_VIEWBOX = '0 0 100 100';

export const SQUIRCLE_PATH_D =
  'M 0,50 C 0,4 4,0 50,0 C 96,0 100,4 100,50 C 100,96 96,100 50,100 C 4,100 0,96 0,50 Z';

export const SQUIRCLE_SVG_DATA_URI = `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="${SQUIRCLE_VIEWBOX}"><path fill="black" d="${SQUIRCLE_PATH_D}"/></svg>`;

export const KBT_APP_ICON_SRC = '/src/assets/images/kbt_app_icon_1793931768519.jpg';
export const KBT_BRAND_LOGO_SRC = '/src/assets/images/kbt_brand_logo_1793931768983.jpg';

export interface BrandIconVariantSpec {
  id: 'desktop' | 'mobile' | 'web';
  title: string;
  specLabel: string;
  sizeClass: string;
  previewSrc: string;
  previewAlt: string;
  statusLabel?: string;
}

export const BRAND_ICON_VARIANTS: BrandIconVariantSpec[] = [
  {
    id: 'desktop',
    title: 'Desktop Title Bar',
    specLabel: 'Windows .ico / macOS .icns · 20×20px',
    sizeClass: 'w-5 h-5',
    previewSrc: KBT_APP_ICON_SRC,
    previewAlt: 'Desktop 48px App Icon',
  },
  {
    id: 'mobile',
    title: 'Mobile App Bar',
    specLabel: 'iOS & Android Adaptive · 28×28px',
    sizeClass: 'w-7 h-7',
    previewSrc: KBT_BRAND_LOGO_SRC,
    previewAlt: 'Mobile 48px Brand Logo',
  },
  {
    id: 'web',
    title: 'Web Header Bar',
    specLabel: 'Browser & PWA · 40×40px',
    sizeClass: 'w-10 h-10',
    previewSrc: KBT_BRAND_LOGO_SRC,
    previewAlt: 'KBT Web Brand Logo',
    statusLabel: 'Active',
  },
];
