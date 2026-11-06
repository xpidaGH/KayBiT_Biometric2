/**
 * KayBiT_Biometric2 - Main Application Container
 * Offline Biometric Computer Vision & Behavioral Science Engine for Computer Programming Students
 */

import React, { useState, useCallback, useEffect, useMemo } from 'react';
import { 
  AppTabMode, 
  BiometricMetrics, 
  HardwareSettings, 
  InputSourceMode, 
  Point3D 
} from './types/biometrics';
import { evaluateThresholdBreaches, triggerAudioAlarm } from './utils/thresholdUtils';
import { Navbar } from './components/Navbar';
import { PerformanceBar } from './components/PerformanceBar';
import { LiveCameraFeed } from './components/LiveCameraFeed';
import { UxTestingTab } from './components/UxTestingTab';
import { LivenessSecurityTab } from './components/LivenessSecurityTab';
import { ClinicalResearchTab } from './components/ClinicalResearchTab';
import { StackArchitectureTab } from './components/StackArchitectureTab';
import { MultiCamAndSecurityGuide } from './components/MultiCamAndSecurityGuide';
import { StudentWorksheetsTab } from './components/StudentWorksheetsTab';
import { ThemeSettingsModal } from './components/ThemeSettingsModal';
import { MultiPlatformBrandStrip } from './components/BrandLogo';
import { applyUiTheme, getSavedUiTheme, UiThemeId } from './types/theme';
import { 
  Camera, 
  ShieldCheck, 
  Activity, 
  LineChart, 
  Layers, 
  Lock, 
  BookOpen, 
  Sliders, 
  Eye, 
  Zap, 
  CheckCircle2, 
  Info,
  AlertTriangle,
  BellRing,
  X
} from 'lucide-react';

export default function App() {
  const [activeTab, setActiveTab] = useState<AppTabMode>('vision');
  const [inputMode, setInputMode] = useState<InputSourceMode>('synthetic');
  const [syntheticExpression, setSyntheticExpression] = useState<'neutral' | 'smile' | 'frown' | 'surprise' | 'blink' | 'head_turn'>('neutral');
  const [uiTheme, setUiTheme] = useState<UiThemeId>(() => getSavedUiTheme());
  const [isThemeModalOpen, setIsThemeModalOpen] = useState<boolean>(false);

  useEffect(() => {
    applyUiTheme(uiTheme);
  }, [uiTheme]);

  const handleSelectTheme = useCallback((themeId: UiThemeId) => {
    setUiTheme(themeId);
    applyUiTheme(themeId);
  }, []);

  // Hardware constraints & overlay settings
  const [settings, setSettings] = useState<HardwareSettings>({
    frameSkipping: 1,
    modelPrecision: 'INT8',
    delegate: 'GPU',
    cameraResolution: '480p',
    showMeshWireframe: true,
    showIrisGaze: true,
    showPoseSkeleton: true,
    showFacsHeatmap: true,
    show3DHeadAxis: true,
    thresholds: {
      enabled: true,
      soundAlarm: true,
      visualBanner: true,
      earMin: 0.20,
      earMax: 0.38,
      marMax: 0.40,
      frustrationMax: 0.65,
      yawMaxDeg: 25,
    }
  });

  // Live Metrics State
  const [metrics, setMetrics] = useState<BiometricMetrics>({
    timestamp: Date.now(),
    fps: 30,
    latencyMs: 12,
    earLeft: 0.28,
    earRight: 0.28,
    earAverage: 0.28,
    mar: 0.15,
    browDistanceRatio: 0.14,
    isBlinking: false,
    blinkCount: 0,
    blinkFrequencyBpm: 12,
    actionUnits: {
      AU01_InnerBrowRaiser: 0.1,
      AU02_OuterBrowRaiser: 0.1,
      AU04_BrowLowerer: 0.05,
      AU06_CheekRaiser: 0.1,
      AU09_NoseWrinkler: 0.05,
      AU12_LipCornerPuller: 0.1,
      AU15_LipCornerDepressor: 0.05,
      AU25_LipsPart: 0.1,
      AU26_JawDrop: 0.05,
      AU45_Blink: 0.05,
    },
    dominantEmotion: 'Neutral',
    valence: 0.05,
    arousal: 0.2,
    engagement: 0.85,
    frustration: 0.05,
    confusion: 0.05,
    headPose: { yaw: 0, pitch: 0, roll: 0 },
    headJitter: 0.02,
    movementEnergy: 0.1,
    postureScore: 98,
    livenessScore: 88,
    isLiveHuman: true,
    faceLandmarksCount: 468,
    poseLandmarksCount: 33,
  });

  const [rawLandmarks, setRawLandmarks] = useState<Point3D[]>([]);
  const [dismissedBreaches, setDismissedBreaches] = useState<boolean>(false);

  // Evaluate active threshold breaches
  const activeBreaches = useMemo(() => {
    if (!settings.thresholds?.enabled) return [];
    return evaluateThresholdBreaches(metrics, settings.thresholds);
  }, [metrics, settings.thresholds]);

  // Trigger audio alarm if configured and threshold is breached
  useEffect(() => {
    if (activeBreaches.length > 0 && settings.thresholds?.soundAlarm) {
      const isCritical = activeBreaches.some(b => b.severity === 'critical');
      triggerAudioAlarm(isCritical ? 'critical' : 'warning');
    }
  }, [activeBreaches, settings.thresholds?.soundAlarm]);

  // Update handler from video feed
  const handleMetricsUpdate = useCallback((newMetrics: BiometricMetrics, points: Point3D[]) => {
    setMetrics(newMetrics);
    if (points && points.length > 0) {
      setRawLandmarks(points);
    }
  }, []);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-cyan-500 selection:text-slate-950">
      
      {/* Top Navigation Header */}
      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        inputMode={inputMode}
        setInputMode={setInputMode}
        metrics={metrics}
        syntheticExpression={syntheticExpression}
        setSyntheticExpression={setSyntheticExpression}
        onOpenThemeSettings={() => setIsThemeModalOpen(true)}
      />

      {/* Centered Theme Settings Modal */}
      <ThemeSettingsModal
        isOpen={isThemeModalOpen}
        currentTheme={uiTheme}
        onSelectTheme={handleSelectTheme}
        onClose={() => setIsThemeModalOpen(false)}
      />

      {/* Main Content Workspace */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        
        {/* Critical Biometric Threshold Visual Warning Banner */}
        {settings.thresholds?.enabled && settings.thresholds?.visualBanner && activeBreaches.length > 0 && (
          <div className="bg-rose-950/90 border-2 border-rose-500/80 text-rose-100 rounded-xl p-4 shadow-2xl animate-pulse flex flex-col md:flex-row items-start md:items-center justify-between gap-3">
            <div className="flex items-start space-x-3">
              <div className="p-2 bg-rose-900/90 border border-rose-500/80 rounded-lg shrink-0 text-rose-300">
                <AlertTriangle className="w-5 h-5 animate-bounce" />
              </div>
              <div className="space-y-1">
                <div className="flex items-center space-x-2">
                  <h3 className="font-bold text-sm text-white uppercase tracking-wider">
                    CRITICAL BIOMETRIC THRESHOLD BREACHED ({activeBreaches.length})
                  </h3>
                  {settings.thresholds.soundAlarm && (
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-rose-900 text-rose-200 border border-rose-700 flex items-center space-x-1">
                      <BellRing className="w-3 h-3 text-rose-300 animate-spin" />
                      <span>Audio Alarm Active</span>
                    </span>
                  )}
                </div>
                <ul className="text-xs space-y-0.5 text-rose-200 font-mono">
                  {activeBreaches.map(b => (
                    <li key={b.id} className="flex items-center space-x-1.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-rose-400 shrink-0" />
                      <span><strong>[{b.metricName}]:</strong> {b.message}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="flex items-center space-x-2 self-end md:self-center shrink-0">
              <button
                onClick={() => setSettings(prev => ({
                  ...prev,
                  thresholds: { ...prev.thresholds, soundAlarm: !prev.thresholds.soundAlarm }
                }))}
                className="bg-rose-900/80 hover:bg-rose-800 border border-rose-600/80 text-rose-100 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all"
              >
                {settings.thresholds.soundAlarm ? 'Mute Sound' : 'Enable Sound'}
              </button>
            </div>
          </div>
        )}

        {/* Hardware Tuning Controls - Visible on top across all tabs */}
        <PerformanceBar settings={settings} setSettings={setSettings} />

        {/* Tab 1: Live Vision Lab - Combined Vision Stream + Live Metric Cards */}
        {activeTab === 'vision' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            
            {/* Left 7 Cols: Video Stream & Canvas */}
            <div className="lg:col-span-7 space-y-4">
              <LiveCameraFeed
                inputMode={inputMode}
                settings={settings}
                syntheticExpression={syntheticExpression}
                onMetricsUpdate={handleMetricsUpdate}
              />

              <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl text-xs flex items-center justify-between text-slate-400">
                <div className="flex items-center space-x-2">
                  <Info className="w-4 h-4 text-cyan-400 shrink-0" />
                  <span>
                    Toggle overlays above or switch to <strong>Webcam</strong> to process live camera frames completely on-device.
                  </span>
                </div>
                <span className="font-mono text-cyan-400 font-semibold shrink-0">
                  {metrics.faceLandmarksCount} Facial 3D Points
                </span>
              </div>
            </div>

            {/* Right 5 Cols: Live Metric Dashboard */}
            <div className="lg:col-span-5 space-y-4">
              
              {/* Primary Emotion & Valence Card */}
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-mono font-bold text-slate-400 uppercase">
                    Real-Time Affective State
                  </span>
                  <span className="text-xs px-2.5 py-0.5 rounded-full bg-cyan-950 text-cyan-400 border border-cyan-800 font-mono font-bold">
                    {metrics.dominantEmotion}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3 font-mono text-xs">
                  <div className="bg-slate-950 p-3 rounded-xl border border-slate-800">
                    <span className="text-slate-400 text-[10px] block">Valence (-1 to +1)</span>
                    <span className={`text-lg font-bold ${metrics.valence >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                      {metrics.valence >= 0 ? `+${metrics.valence}` : metrics.valence}
                    </span>
                  </div>

                  <div className="bg-slate-950 p-3 rounded-xl border border-slate-800">
                    <span className="text-slate-400 text-[10px] block">Arousal (0 to 1)</span>
                    <span className="text-cyan-400 text-lg font-bold">
                      {metrics.arousal}
                    </span>
                  </div>
                </div>
              </div>

              {/* 3D Head Pose Orientation */}
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-3">
                <span className="text-xs font-mono font-bold text-slate-400 uppercase block">
                  3D Head Pose Orientation (Euler Angles)
                </span>

                <div className="grid grid-cols-3 gap-2 text-center font-mono text-xs">
                  <div className="bg-slate-950 p-2.5 rounded-xl border border-slate-800">
                    <span className="text-slate-400 text-[10px] block">Yaw (Turn)</span>
                    <span className="text-emerald-400 font-bold">{metrics.headPose.yaw}°</span>
                  </div>
                  <div className="bg-slate-950 p-2.5 rounded-xl border border-slate-800">
                    <span className="text-slate-400 text-[10px] block">Pitch (Tilt)</span>
                    <span className="text-cyan-400 font-bold">{metrics.headPose.pitch}°</span>
                  </div>
                  <div className="bg-slate-950 p-2.5 rounded-xl border border-slate-800">
                    <span className="text-slate-400 text-[10px] block">Roll (Side)</span>
                    <span className="text-purple-400 font-bold">{metrics.headPose.roll}°</span>
                  </div>
                </div>
              </div>

              {/* Eye & Mouth Aspect Ratios */}
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-3">
                <span className="text-xs font-mono font-bold text-slate-400 uppercase block">
                  Eye & Mouth Aspect Ratios (EAR / MAR)
                </span>

                <div className="space-y-2 text-xs font-mono">
                  <div>
                    <div className="flex justify-between text-slate-300 mb-1">
                      <span>EAR (Blink threshold &lt; 0.20):</span>
                      <span className="text-cyan-400 font-bold">{metrics.earAverage.toFixed(3)}</span>
                    </div>
                    <div className="w-full bg-slate-950 rounded-full h-1.5 border border-slate-800">
                      <div
                        className="bg-cyan-500 h-full rounded-full transition-all duration-200"
                        style={{ width: `${Math.min(100, metrics.earAverage * 250)}%` }}
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between text-slate-300 mb-1">
                      <span>MAR (Mouth open ratio):</span>
                      <span className="text-purple-400 font-bold">{metrics.mar.toFixed(3)}</span>
                    </div>
                    <div className="w-full bg-slate-950 rounded-full h-1.5 border border-slate-800">
                      <div
                        className="bg-purple-500 h-full rounded-full transition-all duration-200"
                        style={{ width: `${Math.min(100, metrics.mar * 200)}%` }}
                      />
                    </div>
                  </div>
                </div>
              </div>

            </div>
          </div>
        )}

        {/* Tab 2: UX Testing Engine */}
        {activeTab === 'ux_testing' && <UxTestingTab metrics={metrics} />}

        {/* Tab 3: Security & Liveness */}
        {activeTab === 'liveness' && <LivenessSecurityTab metrics={metrics} />}

        {/* Tab 4: FACS Clinical Research */}
        {activeTab === 'clinical' && <ClinicalResearchTab metrics={metrics} rawLandmarks={rawLandmarks} />}

        {/* Tab 5: Stack Architecture Switcher (A/B/C) */}
        {activeTab === 'architecture' && <StackArchitectureTab />}

        {/* Tab 6: Multi-Cam & Security Guide */}
        {activeTab === 'multicam_security' && <MultiCamAndSecurityGuide />}

        {/* Tab 7: CS Student Worksheets */}
        {activeTab === 'student_lab' && <StudentWorksheetsTab />}

        {/* Multi-Platform Brand & Application Icon Specification */}
        <MultiPlatformBrandStrip />

      </main>

      {/* Footer */}
      <footer className="border-t border-slate-800/80 bg-slate-950 py-4 mt-8 text-center text-xs text-slate-500">
        <p>
          KayBiT_Biometric2 — Offline Computer Vision & Behavioral Science Engine for Programming Students | MediaPipe, TFLite, OpenFace & WebAssembly
        </p>
      </footer>
    </div>
  );
}
