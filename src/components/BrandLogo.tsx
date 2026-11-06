/**
 * KBT Brand Logo & Multi-Platform App Icon Components
 * Sized and masked per kbt-integration-guide.txt for:
 * - Web Header Bars (40x40px squircle)
 * - Mobile App Bars (iOS/Android 28x28px squircle)
 * - Desktop Title Bars (Windows/macOS 20x20px & 64x64px app icon)
 */

import React from 'react';
import { Activity } from 'lucide-react';

export const KBT_APP_ICON_SRC = '/src/assets/images/kbt_app_icon_1793931768519.jpg';
export const KBT_BRAND_LOGO_SRC = '/src/assets/images/kbt_brand_logo_1793931768983.jpg';

interface LogoProps {
  className?: string;
}

/**
 * Web Header Bar Brand Logo (40x40px with squircle mask)
 */
export const WebHeaderLogo: React.FC<LogoProps> = ({ className = '' }) => {
  const [imgError, setImgError] = React.useState(false);

  return (
    <div
      className={`relative w-10 h-10 bg-gradient-to-br from-zinc-900 to-black p-1 mask-squircle flex items-center justify-center border border-lime-400/30 shrink-0 ${className}`}
    >
      {!imgError ? (
        <img
          src={KBT_BRAND_LOGO_SRC}
          alt="KBT Web Brand Logo"
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className="w-full h-full object-cover mask-squircle filter drop-shadow-[0_0_8px_rgba(163,230,53,0.45)]"
        />
      ) : (
        <Activity className="w-5 h-5 text-lime-400" />
      )}
    </div>
  );
};

/**
 * Mobile App Bar Brand Logo (iOS / Android 28x28px squircle)
 */
export const MobileAppBarLogo: React.FC<LogoProps> = ({ className = '' }) => {
  const [imgError, setImgError] = React.useState(false);

  return (
    <div
      className={`relative w-7 h-7 bg-zinc-950 p-0.5 mask-squircle flex items-center justify-center border border-lime-400/30 shrink-0 ${className}`}
    >
      {!imgError ? (
        <img
          src={KBT_BRAND_LOGO_SRC}
          alt="KBT Mobile App Bar Logo"
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className="w-full h-full object-cover mask-squircle"
        />
      ) : (
        <Activity className="w-4 h-4 text-lime-400" />
      )}
    </div>
  );
};

/**
 * Desktop Title Bar Application Icon (Windows / macOS 20x20px compact icon)
 */
export const DesktopTitleBarIcon: React.FC<LogoProps> = ({ className = '' }) => {
  const [imgError, setImgError] = React.useState(false);

  return (
    <div
      className={`relative w-5 h-5 bg-zinc-950 rounded-md overflow-hidden flex items-center justify-center border border-lime-400/25 shrink-0 ${className}`}
    >
      {!imgError ? (
        <img
          src={KBT_APP_ICON_SRC}
          alt="KBT Desktop Title Bar Icon"
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className="w-full h-full object-cover"
        />
      ) : (
        <Activity className="w-3.5 h-3.5 text-lime-400" />
      )}
    </div>
  );
};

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
        {/* Desktop Title Bar (Windows / macOS) */}
        <div className="bg-slate-950 border border-slate-800 rounded-xl p-3 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <DesktopTitleBarIcon />
            <div>
              <div className="text-xs font-semibold text-slate-200">Desktop Title Bar</div>
              <div className="text-[11px] font-mono text-slate-400">Windows .ico / macOS .icns · 20×20px</div>
            </div>
          </div>
          <img
            src={KBT_APP_ICON_SRC}
            alt="Desktop 48px App Icon"
            referrerPolicy="no-referrer"
            className="w-10 h-10 mask-squircle object-cover border border-lime-400/20"
          />
        </div>

        {/* Mobile App Bar (iOS / Android) */}
        <div className="bg-slate-950 border border-slate-800 rounded-xl p-3 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <MobileAppBarLogo />
            <div>
              <div className="text-xs font-semibold text-slate-200">Mobile App Bar</div>
              <div className="text-[11px] font-mono text-slate-400">iOS &amp; Android Adaptive · 28×28px</div>
            </div>
          </div>
          <img
            src={KBT_BRAND_LOGO_SRC}
            alt="Mobile 48px Brand Logo"
            referrerPolicy="no-referrer"
            className="w-10 h-10 mask-squircle object-cover border border-lime-400/20"
          />
        </div>

        {/* Web Header Bar */}
        <div className="bg-slate-950 border border-slate-800 rounded-xl p-3 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <WebHeaderLogo />
            <div>
              <div className="text-xs font-semibold text-slate-200">Web Header Bar</div>
              <div className="text-[11px] font-mono text-slate-400">Browser &amp; PWA · 40×40px</div>
            </div>
          </div>
          <span className="text-[11px] font-mono text-emerald-400">Active</span>
        </div>
      </div>
    </div>
  );
};
