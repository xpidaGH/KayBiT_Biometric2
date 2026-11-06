/**
 * KayBiT_Biometric2 - Top Navigation & Status Header
 */

import React from 'react';
import { AppTabMode, InputSourceMode, BiometricMetrics } from '../types/biometrics';
import { 
  Camera, 
  Cpu, 
  Activity, 
  ShieldCheck, 
  LineChart, 
  Layers, 
  BookOpen, 
  Lock, 
  Zap, 
  Sliders,
  Palette
} from 'lucide-react';
import { WebHeaderLogo } from './BrandLogo';

interface NavbarProps {
  activeTab: AppTabMode;
  setActiveTab: (tab: AppTabMode) => void;
  inputMode: InputSourceMode;
  setInputMode: (mode: InputSourceMode) => void;
  metrics: BiometricMetrics;
  syntheticExpression: 'neutral' | 'smile' | 'frown' | 'surprise' | 'blink' | 'head_turn';
  setSyntheticExpression: (expr: 'neutral' | 'smile' | 'frown' | 'surprise' | 'blink' | 'head_turn') => void;
  onOpenThemeSettings: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  setActiveTab,
  inputMode,
  setInputMode,
  metrics,
  syntheticExpression,
  setSyntheticExpression,
  onOpenThemeSettings,
}) => {
  return (
    <header className="bg-slate-900 border-b border-slate-800 text-white sticky top-0 z-40 shadow-xl">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between py-3 gap-3">
          
          {/* Brand Title & Edge AI Badge */}
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center space-x-3">
              <WebHeaderLogo />
              <div>
                <div className="flex items-center space-x-2">
                  <h1 className="text-xl font-bold tracking-tight bg-gradient-to-r from-white via-slate-100 to-slate-300 bg-clip-text text-transparent">
                    KayBiT_Biometric2
                  </h1>
                  <span className="text-[10px] font-mono font-semibold px-2 py-0.5 rounded-full bg-cyan-950 text-cyan-400 border border-cyan-800/60 uppercase">
                    v2.4 Offline Edge
                  </span>
                </div>
                <p className="text-xs text-slate-400 hidden sm:block">
                  Computer Vision & Behavioral Science Engine for CS Students
                </p>
              </div>
            </div>

            {/* Offline Edge Guard Indicator */}
            <div className="flex items-center space-x-2 bg-emerald-950/80 text-emerald-400 border border-emerald-800/80 px-2.5 py-1 rounded-lg text-xs font-medium">
              <Zap className="w-3.5 h-3.5 fill-emerald-400 text-emerald-400" />
              <span className="hidden sm:inline">100% On-Device Edge AI</span>
              <span className="sm:hidden">Edge AI</span>
            </div>
          </div>

          {/* Real-time Status Pills & Source Input Selector */}
          <div className="flex flex-wrap items-center gap-2 text-xs">
            {/* Live Metrics Pill */}
            <div className="flex items-center space-x-2 bg-slate-800/90 border border-slate-700/80 px-3 py-1.5 rounded-lg">
              <span className="flex h-2 w-2 relative">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-cyan-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-cyan-500"></span>
              </span>
              <span className="font-mono text-cyan-300 font-medium">
                {metrics.fps} FPS
              </span>
              <span className="text-slate-500">|</span>
              <span className="font-mono text-slate-300">
                {metrics.latencyMs} ms
              </span>
            </div>

            {/* Input Source Toggle */}
            <div className="flex items-center bg-slate-800/90 border border-slate-700/80 rounded-lg p-0.5">
              <button
                onClick={() => setInputMode('webcam')}
                className={`flex items-center space-x-1 px-2.5 py-1 rounded-md transition-all ${
                  inputMode === 'webcam'
                    ? 'bg-cyan-600 text-white font-medium shadow-sm'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Camera className="w-3.5 h-3.5" />
                <span>Webcam</span>
              </button>
              <button
                onClick={() => setInputMode('synthetic')}
                className={`flex items-center space-x-1 px-2.5 py-1 rounded-md transition-all ${
                  inputMode === 'synthetic'
                    ? 'bg-cyan-600 text-white font-medium shadow-sm'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Cpu className="w-3.5 h-3.5" />
                <span>Simulator</span>
              </button>
            </div>

            {/* Synthetic expression triggers when in simulator mode */}
            {inputMode === 'synthetic' && (
              <div className="flex items-center space-x-1 bg-slate-800/80 border border-slate-700/80 rounded-lg px-2 py-0.5">
                <Sliders className="w-3 h-3 text-cyan-400 mr-1" />
                {(['neutral', 'smile', 'frown', 'surprise', 'blink', 'head_turn'] as const).map(expr => (
                  <button
                    key={expr}
                    onClick={() => setSyntheticExpression(expr)}
                    className={`px-1.5 py-0.5 rounded text-[10px] capitalize transition-colors whitespace-nowrap shrink-0 ${
                      syntheticExpression === expr
                        ? 'bg-cyan-500 text-slate-950 font-bold'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {expr.replace('_', ' ')}
                  </button>
                ))}
              </div>
            )}

            {/* Theme Settings Button */}
            <button
              type="button"
              onClick={onOpenThemeSettings}
              className="flex items-center space-x-1.5 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 px-3 py-1.5 rounded-lg font-medium transition-all whitespace-nowrap shrink-0 cursor-pointer"
              title="Customize UI Theme & Typography"
            >
              <Palette className="w-3.5 h-3.5 text-cyan-400" />
              <span>Theme Settings</span>
            </button>
          </div>

        </div>

        {/* Navigation Tabs */}
        <nav className="flex space-x-1 overflow-x-auto py-2 border-t border-slate-800/80 scrollbar-none text-xs">
          <button
            onClick={() => setActiveTab('vision')}
            className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg whitespace-nowrap transition-all font-medium ${
              activeTab === 'vision'
                ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/30'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
            }`}
          >
            <Camera className="w-3.5 h-3.5" />
            <span>Live Vision Lab</span>
          </button>

          <button
            onClick={() => setActiveTab('ux_testing')}
            className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg whitespace-nowrap transition-all font-medium ${
              activeTab === 'ux_testing'
                ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/30'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
            }`}
          >
            <LineChart className="w-3.5 h-3.5" />
            <span>UX Testing Engine</span>
          </button>

          <button
            onClick={() => setActiveTab('liveness')}
            className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg whitespace-nowrap transition-all font-medium ${
              activeTab === 'liveness'
                ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/30'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Liveness & Security</span>
          </button>

          <button
            onClick={() => setActiveTab('clinical')}
            className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg whitespace-nowrap transition-all font-medium ${
              activeTab === 'clinical'
                ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/30'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
            }`}
          >
            <Activity className="w-3.5 h-3.5" />
            <span>FACS & Research Lab</span>
          </button>

          <button
            onClick={() => setActiveTab('architecture')}
            className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg whitespace-nowrap transition-all font-medium ${
              activeTab === 'architecture'
                ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/30'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>Stack Switcher (A/B/C)</span>
          </button>

          <button
            onClick={() => setActiveTab('multicam_security')}
            className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg whitespace-nowrap transition-all font-medium ${
              activeTab === 'multicam_security'
                ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/30'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
            }`}
          >
            <Lock className="w-3.5 h-3.5" />
            <span>Multi-Cam & DB Vault</span>
          </button>

          <button
            onClick={() => setActiveTab('student_lab')}
            className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg whitespace-nowrap transition-all font-medium ${
              activeTab === 'student_lab'
                ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/30'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>CS Worksheets & Quizzes</span>
          </button>
        </nav>
      </div>
    </header>
  );
};
