/**
 * KayBiT_Biometric2 - Hardware Constraints & Performance Tuning Panel
 */

import React, { useState } from 'react';
import { HardwareSettings, CriticalThresholds } from '../types/biometrics';
import { triggerAudioAlarm, THRESHOLD_PRESETS } from '../utils/thresholdUtils';
import { 
  Sliders, 
  Bell, 
  Volume2, 
  VolumeX, 
  AlertTriangle, 
  ShieldAlert, 
  ChevronDown, 
  ChevronUp, 
  RotateCcw,
  Sparkles,
  Zap,
  Cpu,
  Eye,
  Grid
} from 'lucide-react';

interface PerformanceBarProps {
  settings: HardwareSettings;
  setSettings: React.Dispatch<React.SetStateAction<HardwareSettings>>;
}

const defaultThresholds: CriticalThresholds = {
  enabled: true,
  soundAlarm: true,
  visualBanner: true,
  earMin: 0.20,
  earMax: 0.38,
  marMax: 0.40,
  frustrationMax: 0.65,
  yawMaxDeg: 25,
};

export const PerformanceBar: React.FC<PerformanceBarProps> = ({ settings, setSettings }) => {
  const [showThresholdPanel, setShowThresholdPanel] = useState<boolean>(true);

  const thresholds = settings.thresholds || defaultThresholds;

  const updateSetting = <K extends keyof HardwareSettings>(key: K, value: HardwareSettings[K]) => {
    setSettings(prev => ({ ...prev, [key]: value }));
  };

  const updateThreshold = <K extends keyof CriticalThresholds>(key: K, value: CriticalThresholds[K]) => {
    const updatedThresholds = { ...thresholds, [key]: value };
    setSettings(prev => ({ ...prev, thresholds: updatedThresholds }));
  };

  const applyPreset = (presetKey: keyof typeof THRESHOLD_PRESETS) => {
    const preset = THRESHOLD_PRESETS[presetKey];
    if (preset) {
      setSettings(prev => ({ ...prev, thresholds: { ...preset.config } }));
    }
  };

  const handleTestSound = () => {
    triggerAudioAlarm('critical', true);
  };

  return (
    <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-4 shadow-lg text-slate-200 space-y-4">
      {/* Top Header & Settings Drawer Toggles */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-2">
        <div className="flex items-center space-x-2">
          <Sliders className="w-4 h-4 text-cyan-400" />
          <h3 className="font-semibold text-sm text-white">Hardware Constraints & Edge AI Settings</h3>
        </div>

        <div className="flex items-center space-x-2 text-xs">
          <button
            onClick={() => setShowThresholdPanel(!showThresholdPanel)}
            className={`flex items-center space-x-1.5 px-3 py-1 rounded-lg transition-all font-medium border ${
              thresholds.enabled && thresholds.visualBanner
                ? 'bg-amber-950/60 border-amber-800/80 text-amber-300'
                : 'bg-slate-800 border-slate-700 text-slate-300'
            }`}
          >
            <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
            <span>Critical Threshold Config</span>
            {showThresholdPanel ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {/* Hardware Configuration Bar */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3 text-xs">
        {/* Frame Skipping Selector */}
        <div className="bg-slate-950/60 p-2.5 rounded-lg border border-slate-800">
          <label className="block text-[11px] text-slate-400 mb-1 font-medium">Frame Skipping</label>
          <select
            value={settings.frameSkipping}
            onChange={e => updateSetting('frameSkipping', Number(e.target.value) as any)}
            className="w-full bg-slate-900 border border-slate-700 text-white rounded px-2 py-1 text-xs focus:ring-1 focus:ring-cyan-500 outline-none"
          >
            <option value={1}>1 (All Frames - High Load)</option>
            <option value={2}>2 (Every 2nd - Balanced)</option>
            <option value={3}>3 (Every 3rd - Low CPU)</option>
            <option value={5}>5 (Every 5th - Budget Hardware)</option>
          </select>
        </div>

        {/* Model Precision */}
        <div className="bg-slate-950/60 p-2.5 rounded-lg border border-slate-800">
          <label className="block text-[11px] text-slate-400 mb-1 font-medium">Model Precision</label>
          <select
            value={settings.modelPrecision}
            onChange={e => updateSetting('modelPrecision', e.target.value as any)}
            className="w-full bg-slate-900 border border-slate-700 text-white rounded px-2 py-1 text-xs focus:ring-1 focus:ring-cyan-500 outline-none"
          >
            <option value="INT8">INT8 Quantized (Fastest)</option>
            <option value="FLOAT16">FLOAT16 (Balanced)</option>
            <option value="FLOAT32">FLOAT32 (Max Precision)</option>
          </select>
        </div>

        {/* Execution Delegate */}
        <div className="bg-slate-950/60 p-2.5 rounded-lg border border-slate-800">
          <label className="block text-[11px] text-slate-400 mb-1 font-medium">Delegate Backend</label>
          <select
            value={settings.delegate}
            onChange={e => updateSetting('delegate', e.target.value as any)}
            className="w-full bg-slate-900 border border-slate-700 text-white rounded px-2 py-1 text-xs focus:ring-1 focus:ring-cyan-500 outline-none"
          >
            <option value="GPU">GPU (WebGL / WebGPU)</option>
            <option value="CPU_WASM">CPU (SIMD WebAssembly)</option>
          </select>
        </div>

        {/* Camera Resolution */}
        <div className="bg-slate-950/60 p-2.5 rounded-lg border border-slate-800">
          <label className="block text-[11px] text-slate-400 mb-1 font-medium">Camera Input Res</label>
          <select
            value={settings.cameraResolution}
            onChange={e => updateSetting('cameraResolution', e.target.value as any)}
            className="w-full bg-slate-900 border border-slate-700 text-white rounded px-2 py-1 text-xs focus:ring-1 focus:ring-cyan-500 outline-none"
          >
            <option value="360p">360p (640 x 360)</option>
            <option value="480p">480p (854 x 480)</option>
            <option value="720p">720p (1280 x 720)</option>
            <option value="1080p">1080p (1920 x 1080)</option>
          </select>
        </div>

        {/* Overlay Mesh Toggles */}
        <div className="bg-slate-950/60 p-2.5 rounded-lg border border-slate-800 col-span-2 flex flex-wrap items-center gap-3">
          <label className="flex items-center space-x-1.5 cursor-pointer text-slate-300 hover:text-white">
            <input
              type="checkbox"
              checked={settings.showMeshWireframe}
              onChange={e => updateSetting('showMeshWireframe', e.target.checked)}
              className="rounded bg-slate-800 border-slate-700 text-cyan-500 focus:ring-cyan-500"
            />
            <span>468 Face Mesh</span>
          </label>

          <label className="flex items-center space-x-1.5 cursor-pointer text-slate-300 hover:text-white">
            <input
              type="checkbox"
              checked={settings.showIrisGaze}
              onChange={e => updateSetting('showIrisGaze', e.target.checked)}
              className="rounded bg-slate-800 border-slate-700 text-cyan-500 focus:ring-cyan-500"
            />
            <span>Iris Vector</span>
          </label>

          <label className="flex items-center space-x-1.5 cursor-pointer text-slate-300 hover:text-white">
            <input
              type="checkbox"
              checked={settings.showPoseSkeleton}
              onChange={e => updateSetting('showPoseSkeleton', e.target.checked)}
              className="rounded bg-slate-800 border-slate-700 text-cyan-500 focus:ring-cyan-500"
            />
            <span>Pose Body</span>
          </label>

          <label className="flex items-center space-x-1.5 cursor-pointer text-slate-300 hover:text-white">
            <input
              type="checkbox"
              checked={settings.show3DHeadAxis}
              onChange={e => updateSetting('show3DHeadAxis', e.target.checked)}
              className="rounded bg-slate-800 border-slate-700 text-cyan-500 focus:ring-cyan-500"
            />
            <span>3D Pose Axis</span>
          </label>
        </div>
      </div>

      {/* Critical Biometric Threshold Configuration Panel */}
      {showThresholdPanel && (
        <div className="bg-slate-950/90 border border-amber-900/50 rounded-xl p-4 space-y-4 shadow-inner">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-slate-800 pb-3">
            <div className="flex items-center space-x-2.5">
              <div className="p-2 bg-amber-950/80 border border-amber-800/80 rounded-lg text-amber-400">
                <Bell className="w-4 h-4 animate-bounce" />
              </div>
              <div>
                <h4 className="font-bold text-sm text-white flex items-center space-x-2">
                  <span>Critical Biometric Threshold Configuration</span>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-amber-950 text-amber-300 border border-amber-800">
                    Real-Time Safety Guards
                  </span>
                </h4>
                <p className="text-xs text-slate-400 mt-0.5">
                  Define custom geometric & affective cutoff values. Breaching triggers visual warning banners and Web Audio alarms.
                </p>
              </div>
            </div>

            {/* Presets & Controls */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() => applyPreset('drowsiness')}
                className="bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-[11px] px-2.5 py-1 rounded-lg transition-all"
                title="Drowsiness & Micro-Sleep Preset"
              >
                Drowsiness Preset
              </button>
              <button
                onClick={() => applyPreset('proctoring')}
                className="bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-[11px] px-2.5 py-1 rounded-lg transition-all"
                title="Exam Proctoring Strict Preset"
              >
                Proctoring Preset
              </button>

              <button
                onClick={handleTestSound}
                className="bg-amber-600 hover:bg-amber-500 text-white font-medium text-[11px] px-3 py-1 rounded-lg flex items-center space-x-1 transition-all shadow-sm"
              >
                <Volume2 className="w-3.5 h-3.5" />
                <span>Test Alarm Sound</span>
              </button>
            </div>
          </div>

          {/* Master Toggles */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <label className="flex items-center justify-between bg-slate-900 p-2.5 rounded-lg border border-slate-800 cursor-pointer">
              <span className="text-xs text-slate-300 font-medium">Master Threshold Alerts</span>
              <input
                type="checkbox"
                checked={thresholds.enabled}
                onChange={e => updateThreshold('enabled', e.target.checked)}
                className="w-4 h-4 rounded bg-slate-800 border-slate-700 text-amber-500 focus:ring-amber-500"
              />
            </label>

            <label className="flex items-center justify-between bg-slate-900 p-2.5 rounded-lg border border-slate-800 cursor-pointer">
              <div className="flex items-center space-x-1.5">
                <Volume2 className="w-3.5 h-3.5 text-cyan-400" />
                <span className="text-xs text-slate-300 font-medium">Sound Alarm (Web Audio)</span>
              </div>
              <input
                type="checkbox"
                checked={thresholds.soundAlarm}
                onChange={e => updateThreshold('soundAlarm', e.target.checked)}
                className="w-4 h-4 rounded bg-slate-800 border-slate-700 text-cyan-500 focus:ring-cyan-500"
              />
            </label>

            <label className="flex items-center justify-between bg-slate-900 p-2.5 rounded-lg border border-slate-800 cursor-pointer">
              <div className="flex items-center space-x-1.5">
                <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
                <span className="text-xs text-slate-300 font-medium">Visual Warning Banner</span>
              </div>
              <input
                type="checkbox"
                checked={thresholds.visualBanner}
                onChange={e => updateThreshold('visualBanner', e.target.checked)}
                className="w-4 h-4 rounded bg-slate-800 border-slate-700 text-amber-500 focus:ring-amber-500"
              />
            </label>
          </div>

          {/* Threshold Sliders & Value Controls */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 text-xs">
            {/* EAR Min Threshold */}
            <div className="bg-slate-900 p-3 rounded-lg border border-slate-800 space-y-1.5">
              <div className="flex justify-between items-center">
                <label className="text-[11px] text-slate-300 font-medium">EAR Min (Drowsy)</label>
                <span className="font-mono text-cyan-400 font-bold">{thresholds.earMin.toFixed(2)}</span>
              </div>
              <input
                type="range"
                min={0.08}
                max={0.30}
                step={0.01}
                value={thresholds.earMin}
                onChange={e => updateThreshold('earMin', Number(e.target.value))}
                className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-cyan-500"
              />
              <span className="text-[10px] text-slate-500 block">Triggers if EAR &lt; {thresholds.earMin.toFixed(2)}</span>
            </div>

            {/* EAR Max Threshold */}
            <div className="bg-slate-900 p-3 rounded-lg border border-slate-800 space-y-1.5">
              <div className="flex justify-between items-center">
                <label className="text-[11px] text-slate-300 font-medium">EAR Max (Wide Eye)</label>
                <span className="font-mono text-purple-400 font-bold">{thresholds.earMax.toFixed(2)}</span>
              </div>
              <input
                type="range"
                min={0.25}
                max={0.50}
                step={0.01}
                value={thresholds.earMax}
                onChange={e => updateThreshold('earMax', Number(e.target.value))}
                className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-purple-500"
              />
              <span className="text-[10px] text-slate-500 block">Triggers if EAR &gt; {thresholds.earMax.toFixed(2)}</span>
            </div>

            {/* MAR Max Threshold */}
            <div className="bg-slate-900 p-3 rounded-lg border border-slate-800 space-y-1.5">
              <div className="flex justify-between items-center">
                <label className="text-[11px] text-slate-300 font-medium">MAR Max (Mouth Open)</label>
                <span className="font-mono text-amber-400 font-bold">{thresholds.marMax.toFixed(2)}</span>
              </div>
              <input
                type="range"
                min={0.15}
                max={0.65}
                step={0.01}
                value={thresholds.marMax}
                onChange={e => updateThreshold('marMax', Number(e.target.value))}
                className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-amber-500"
              />
              <span className="text-[10px] text-slate-500 block">Triggers if MAR &gt; {thresholds.marMax.toFixed(2)}</span>
            </div>

            {/* Frustration Max Threshold */}
            <div className="bg-slate-900 p-3 rounded-lg border border-slate-800 space-y-1.5">
              <div className="flex justify-between items-center">
                <label className="text-[11px] text-slate-300 font-medium">Max Frustration</label>
                <span className="font-mono text-rose-400 font-bold">{(thresholds.frustrationMax * 100).toFixed(0)}%</span>
              </div>
              <input
                type="range"
                min={0.20}
                max={0.90}
                step={0.05}
                value={thresholds.frustrationMax}
                onChange={e => updateThreshold('frustrationMax', Number(e.target.value))}
                className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-rose-500"
              />
              <span className="text-[10px] text-slate-500 block">Triggers if Frustration &gt; {(thresholds.frustrationMax * 100).toFixed(0)}%</span>
            </div>

            {/* Yaw Angle Max Threshold */}
            <div className="bg-slate-900 p-3 rounded-lg border border-slate-800 space-y-1.5">
              <div className="flex justify-between items-center">
                <label className="text-[11px] text-slate-300 font-medium">Head Yaw Max</label>
                <span className="font-mono text-emerald-400 font-bold">{thresholds.yawMaxDeg}°</span>
              </div>
              <input
                type="range"
                min={10}
                max={60}
                step={1}
                value={thresholds.yawMaxDeg}
                onChange={e => updateThreshold('yawMaxDeg', Number(e.target.value))}
                className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-emerald-500"
              />
              <span className="text-[10px] text-slate-500 block">Triggers if |Yaw| &gt; {thresholds.yawMaxDeg}°</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

