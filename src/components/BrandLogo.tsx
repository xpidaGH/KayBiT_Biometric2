/**
 * KBT Brand Logo & Multi-Platform App Icon Components
 * Reads squircle mask geometry & variant specs from src/data/svgAssets.ts
 */

import React from 'react';
import { Activity } from 'lucide-react';
import {
  BRAND_ICON_VARIANTS,
  KBT_APP_ICON_SRC,
  KBT_BRAND_LOGO_SRC,
  SQUIRCLE_SVG_DATA_URI,
} from '../data/svgAssets';

interface KbtLogoMarkProps {
  src: string;
  alt: string;
  sizeClass: string;
  iconSizeClass: string;
  useSquircle?: boolean;
  className?: string;
}

const squircleMaskStyle: React.CSSProperties = {
  maskImage: `url("${SQUIRCLE_SVG_DATA_URI}")`,
  WebkitMaskImage: `url("${SQUIRCLE_SVG_DATA_URI}")`,
  maskSize: '100% 100%',
  WebkitMaskSize: '100% 100%',
  maskRepeat: 'no-repeat',
  WebkitMaskRepeat: 'no-repeat',
};

const KbtLogoMark: React.FC<KbtLogoMarkProps> = ({
  src,
  alt,
  sizeClass,
  iconSizeClass,
  useSquircle = true,
  className = '',
}) => {
  const [imgError, setImgError] = React.useState(false);

  return (
    <div
      style={useSquircle ? squircleMaskStyle : undefined}
      className={`relative ${sizeClass} bg-gradient-to-br from-zinc-900 to-black p-0.5 flex items-center justify-center border border-lime-400/30 shrink-0 ${
        useSquircle ? '' : 'rounded-md overflow-hidden'
      } ${className}`}
    >
      {!imgError ? (
        <img
          src={src}
          alt={alt}
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className="w-full h-full object-cover"
        />
      ) : (
        <Activity className={`${iconSizeClass} text-lime-400`} />
      )}
    </div>
  );
};

export const WebHeaderLogo: React.FC<{ className?: string }> = ({ className }) => (
  <KbtLogoMark
    src={KBT_BRAND_LOGO_SRC}
    alt="KBT Web Brand Logo"
    sizeClass="w-10 h-10 p-1"
    iconSizeClass="w-5 h-5"
    className={className}
  />
);

export const MobileAppBarLogo: React.FC<{ className?: string }> = ({ className }) => (
  <KbtLogoMark
    src={KBT_BRAND_LOGO_SRC}
    alt="KBT Mobile App Bar Logo"
    sizeClass="w-7 h-7"
    iconSizeClass="w-4 h-4"
    className={className}
  />
);

export const DesktopTitleBarIcon: React.FC<{ className?: string }> = ({ className }) => (
  <KbtLogoMark
    src={KBT_APP_ICON_SRC}
    alt="KBT Desktop Title Bar Icon"
    sizeClass="w-5 h-5"
    iconSizeClass="w-3.5 h-3.5"
    useSquircle={false}
    className={className}
  />
);

/**
 * Multi-Platform Icon & Brand Logo Size Specification Strip
 */
export const MultiPlatformBrandStrip: React.FC = () => {
  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 mb-3 border-b border-slate-800">
        <div>
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-200">
            Multi-Platform Brand &amp; Application Icon System
          </h3>
          <p className="text-[11px] text-slate-400">
            Squircle-masked KBT spider emblem scaled for Desktop Title Bars, Mobile App Bars, and Web Headers
          </p>
        </div>
        <span className="text-[11px] font-mono text-cyan-400 shrink-0">
          SVG Squircle Mask · Tauri / Capacitor / Web
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {BRAND_ICON_VARIANTS.map(variant => (
          <div
            key={variant.id}
            className="bg-slate-950 border border-slate-800 rounded-xl p-3 flex items-center justify-between"
          >
            <div className="flex items-center gap-2.5">
              {variant.id === 'desktop' && <DesktopTitleBarIcon />}
              {variant.id === 'mobile' && <MobileAppBarLogo />}
              {variant.id === 'web' && <WebHeaderLogo />}
              <div>
                <div className="text-xs font-semibold text-slate-200">{variant.title}</div>
                <div className="text-[11px] font-mono text-slate-400">{variant.specLabel}</div>
              </div>
            </div>

            {variant.statusLabel ? (
              <span className="text-[11px] font-mono text-emerald-400">{variant.statusLabel}</span>
            ) : (
              <img
                src={variant.previewSrc}
                alt={variant.previewAlt}
                referrerPolicy="no-referrer"
                style={squircleMaskStyle}
                className="w-10 h-10 object-cover border border-lime-400/20"
              />
            )}
          </div>
        ))}
      </div>
    </div>
  );
};
