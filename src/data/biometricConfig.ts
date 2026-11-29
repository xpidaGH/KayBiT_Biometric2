/**
 * KayBiT_Biometric2 - Centralized Default Configurations, Metric Schemas,
 * Sample Trial Data Generators, and Research Reference Data
 */

import {
  BiometricMetrics,
  CriticalThresholds,
  HardwareSettings,
  LivenessChallenge,
  RecordedFrameData,
} from '../types/biometrics';
import { CsvExportOptions } from '../utils/exportUtils';
import { JournalMetricKey } from '../utils/sessionDb';

/* ============================================================================
   1. Default Hardware & Biometric States
   ============================================================================ */

export const DEFAULT_CRITICAL_THRESHOLDS: CriticalThresholds = {
  enabled: true,
  soundAlarm: true,
  visualBanner: true,
  earMin: 0.20,
  earMax: 0.38,
  marMax: 0.40,
  frustrationMax: 0.65,
  yawMaxDeg: 25,
};

export const DEFAULT_HARDWARE_SETTINGS: HardwareSettings = {
  frameSkipping: 1,
  modelPrecision: 'INT8',
  delegate: 'GPU',
  cameraResolution: '480p',
  showMeshWireframe: true,
  showIrisGaze: true,
  showPoseSkeleton: true,
  showFacsHeatmap: true,
  show3DHeadAxis: true,
  thresholds: DEFAULT_CRITICAL_THRESHOLDS,
};

export const INITIAL_BIOMETRIC_METRICS: BiometricMetrics = {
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
};

export const DEFAULT_LIVENESS_CHALLENGES: LivenessChallenge[] = [
  {
    id: '1',
    type: 'blink',
    description: 'Blink eyes clearly twice',
    targetValue: 2,
    progress: 0,
    isCompleted: false,
  },
  {
    id: '2',
    type: 'head_right',
    description: 'Turn head slowly to the right (>20° Yaw)',
    targetValue: 20,
    progress: 0,
    isCompleted: false,
  },
  {
    id: '3',
    type: 'smile',
    description: 'Smile broadly to confirm vitality',
    targetValue: 0.4,
    progress: 0,
    isCompleted: false,
  },
];

/* ============================================================================
   2. Unified Metric Definitions (Comparison Tool & Biometric Journal)
   ============================================================================ */

export type BiometricTrendMetricKey =
  | 'valence_arousal'
  | 'valence'
  | 'arousal'
  | 'engagement'
  | 'frustration'
  | 'confusion'
  | 'earAverage'
  | 'mar'
  | 'au04'
  | 'au12'
  | 'pitch'
  | 'yaw';

export interface BiometricMetricDefinition {
  key: JournalMetricKey;
  label: string;
  shortLabel: string;
  color: string;
  formatVal: (v: number) => string;
  extract: (m: BiometricMetrics) => number;
}

export const BIOMETRIC_METRIC_DEFINITIONS: BiometricMetricDefinition[] = [
  {
    key: 'frustration',
    label: 'Frustration Index',
    shortLabel: 'Frustration',
    color: '#f43f5e',
    formatVal: v => `${(v * 100).toFixed(1)}%`,
    extract: m => Number((m.frustration ?? 0).toFixed(3)),
  },
  {
    key: 'valence',
    label: 'Affective Valence',
    shortLabel: 'Valence',
    color: '#06b6d4',
    formatVal: v => (v >= 0 ? `+${v.toFixed(3)}` : v.toFixed(3)),
    extract: m => Number((m.valence ?? 0).toFixed(3)),
  },
  {
    key: 'engagement',
    label: 'Cognitive Engagement',
    shortLabel: 'Engagement',
    color: '#a855f7',
    formatVal: v => `${(v * 100).toFixed(1)}%`,
    extract: m => Number((m.engagement ?? 0).toFixed(3)),
  },
  {
    key: 'confusion',
    label: 'Confusion Index',
    shortLabel: 'Confusion',
    color: '#f59e0b',
    formatVal: v => `${(v * 100).toFixed(1)}%`,
    extract: m => Number((m.confusion ?? 0).toFixed(3)),
  },
  {
    key: 'earAverage',
    label: 'Eye Aspect Ratio (EAR)',
    shortLabel: 'EAR',
    color: '#10b981',
    formatVal: v => v.toFixed(3),
    extract: m => Number((m.earAverage ?? 0).toFixed(3)),
  },
  {
    key: 'mar',
    label: 'Mouth Aspect Ratio (MAR)',
    shortLabel: 'MAR',
    color: '#38bdf8',
    formatVal: v => v.toFixed(3),
    extract: m => Number((m.mar ?? 0).toFixed(3)),
  },
  {
    key: 'au04',
    label: 'FACS AU04 (Brow Lowerer)',
    shortLabel: 'AU04',
    color: '#fb7185',
    formatVal: v => v.toFixed(3),
    extract: m => Number((m.actionUnits?.AU04_BrowLowerer ?? 0).toFixed(3)),
  },
  {
    key: 'au12',
    label: 'FACS AU12 (Lip Corner Puller)',
    shortLabel: 'AU12',
    color: '#4ade80',
    formatVal: v => v.toFixed(3),
    extract: m => Number((m.actionUnits?.AU12_LipCornerPuller ?? 0).toFixed(3)),
  },
];

export const COMPARISON_METRIC_OPTIONS: {
  key: BiometricTrendMetricKey;
  label: string;
}[] = [
  { key: 'valence_arousal', label: 'Valence + Arousal' },
  { key: 'valence', label: 'Valence' },
  { key: 'arousal', label: 'Arousal' },
  { key: 'engagement', label: 'Engagement (%)' },
  { key: 'earAverage', label: 'EAR' },
  { key: 'mar', label: 'MAR' },
  { key: 'frustration', label: 'Frustration (%)' },
  { key: 'confusion', label: 'Confusion (%)' },
  { key: 'au04', label: 'FACS AU04' },
  { key: 'au12', label: 'FACS AU12' },
  { key: 'pitch', label: 'Head Pitch' },
  { key: 'yaw', label: 'Head Yaw' },
];

export function extractComparisonMetricValue(
  frame: RecordedFrameData | undefined,
  metricKey: Exclude<BiometricTrendMetricKey, 'valence_arousal'>
): number | null {
  if (!frame || !frame.metrics) return null;
  const m = frame.metrics;
  switch (metricKey) {
    case 'valence':
      return Number((m.valence ?? 0).toFixed(3));
    case 'arousal':
      return Number((m.arousal ?? 0).toFixed(3));
    case 'engagement':
      return Number(((m.engagement ?? 0) * 100).toFixed(1));
    case 'earAverage':
      return Number((m.earAverage ?? 0).toFixed(3));
    case 'mar':
      return Number((m.mar ?? 0).toFixed(3));
    case 'frustration':
      return Number(((m.frustration ?? 0) * 100).toFixed(1));
    case 'confusion':
      return Number(((m.confusion ?? 0) * 100).toFixed(1));
    case 'au04':
      return Number((m.actionUnits?.AU04_BrowLowerer ?? 0).toFixed(3));
    case 'au12':
      return Number((m.actionUnits?.AU12_LipCornerPuller ?? 0).toFixed(3));
    case 'pitch':
      return Number((m.headPose?.pitch ?? 0).toFixed(1));
    case 'yaw':
      return Number((m.headPose?.yaw ?? 0).toFixed(1));
    default:
      return Number((m.valence ?? 0).toFixed(3));
  }
}

/* ============================================================================
   3. Clinical Research Tab Configuration & Reference Data
   ============================================================================ */

export interface CsvOptionCardConfig {
  key: keyof CsvExportOptions;
  title: string;
  description: string;
  iconName: 'clock' | 'eye' | 'smile' | 'move' | 'brain' | 'shield' | 'activity' | 'binary';
  iconColorClass: string;
}

export const CSV_EXPORT_OPTION_CARDS: CsvOptionCardConfig[] = [
  {
    key: 'includeBasicInfo',
    title: 'Basic Frame Info',
    description: 'Frame ID, ISO timestamp, epoch MS, FPS, Latency',
    iconName: 'clock',
    iconColorClass: 'text-cyan-400',
  },
  {
    key: 'includeOcular',
    title: 'Ocular Ratios (EAR & MAR)',
    description: 'EAR Left/Right/Avg, MAR, Brow Ratio, Blinks, BPM',
    iconName: 'eye',
    iconColorClass: 'text-cyan-400',
  },
  {
    key: 'includeActionUnits',
    title: 'FACS Action Units',
    description: 'AU01, AU02, AU04, AU06, AU09, AU12, AU15, AU25, AU26, AU45',
    iconName: 'smile',
    iconColorClass: 'text-purple-400',
  },
  {
    key: 'includeHeadPose',
    title: 'Head Pose & Kinematics',
    description: 'Yaw, Pitch, Roll, Head Jitter, Movement Energy',
    iconName: 'move',
    iconColorClass: 'text-emerald-400',
  },
  {
    key: 'includeEmotions',
    title: 'Affective Emotions',
    description: 'Dominant Emotion, Valence, Arousal, Engagement, Frustration',
    iconName: 'brain',
    iconColorClass: 'text-amber-400',
  },
  {
    key: 'includeLiveness',
    title: 'Liveness & Anti-Spoof',
    description: 'Liveness Score (%), Is Live Human (0/1)',
    iconName: 'shield',
    iconColorClass: 'text-emerald-400',
  },
  {
    key: 'includeKeyLandmarks',
    title: 'Key Anatomical 3D Points',
    description: 'Nose Tip X/Y/Z, Chin X/Y/Z, Left/Right Eye X/Y/Z',
    iconName: 'activity',
    iconColorClass: 'text-indigo-400',
  },
  {
    key: 'includeRawLandmarksJson',
    title: 'Raw 468 Landmark JSON',
    description: 'Count & escaped JSON array of all 468 3D MediaPipe coordinates',
    iconName: 'binary',
    iconColorClass: 'text-rose-400',
  },
];

export interface FacsActionUnitDef {
  code: string;
  name: string;
  desc: string;
  getValue: (aus: BiometricMetrics['actionUnits']) => number;
}

export const FACS_ACTION_UNIT_DEFINITIONS: FacsActionUnitDef[] = [
  { code: 'AU01', name: 'Inner Brow Raiser', desc: 'Frontalis (medialis)', getValue: a => a.AU01_InnerBrowRaiser },
  { code: 'AU02', name: 'Outer Brow Raiser', desc: 'Frontalis (lateralis)', getValue: a => a.AU02_OuterBrowRaiser },
  { code: 'AU04', name: 'Brow Lowerer', desc: 'Corrugator supercilii', getValue: a => a.AU04_BrowLowerer },
  { code: 'AU06', name: 'Cheek Raiser', desc: 'Orbicularis oculi', getValue: a => a.AU06_CheekRaiser },
  { code: 'AU09', name: 'Nose Wrinkler', desc: 'Levator labii superioris', getValue: a => a.AU09_NoseWrinkler },
  { code: 'AU12', name: 'Lip Corner Puller (Smile)', desc: 'Zygomaticus major', getValue: a => a.AU12_LipCornerPuller },
  { code: 'AU15', name: 'Lip Corner Depressor (Frown)', desc: 'Depressor anguli oris', getValue: a => a.AU15_LipCornerDepressor },
  { code: 'AU25', name: 'Lips Part', desc: 'Depressor labii inferioris', getValue: a => a.AU25_LipsPart },
  { code: 'AU26', name: 'Jaw Drop (Surprise)', desc: 'Masseter relaxation', getValue: a => a.AU26_JawDrop },
  { code: 'AU45', name: 'Blink Rate', desc: 'Orbicularis oculi', getValue: a => a.AU45_Blink },
];

export const KEY_LANDMARK_ANATOMY_MAP: Record<number, string> = {
  1: 'Nose Tip',
  33: 'Left Eye Corner',
  152: 'Chin Base',
  362: 'Right Eye Corner',
};

export const RESEARCH_IMPORT_SNIPPETS = [
  {
    id: 'pandas',
    title: 'Python (Pandas)',
    accentClass: 'text-cyan-400',
    lines: ['import pandas as pd', 'df = pd.read_csv("session.csv")'],
  },
  {
    id: 'r',
    title: 'R Statistical Environment',
    accentClass: 'text-purple-400',
    lines: ['df <- read.csv("session.csv")', 'plot(df$ear_avg, type="l")'],
  },
];

/* ============================================================================
   4. Biometric Journal Templates & Sample Trial Generator
   ============================================================================ */

export const JOURNAL_OBSERVATION_TEMPLATES: string[] = [
  'Task difficulty increased; visible brow furrow',
  'Temporary cognitive overload / hesitation',
  'Sustained attention peak during stimulus',
  'Micro-blink fatigue or ocular dip observed',
  'Verbal response / reading mouth movement',
  'Recovery smile after completing task item',
];

export function buildSampleTrialFrames(variant: 'stress' | 'baseline' = 'stress'): RecordedFrameData[] {
  const baseTime = Date.now() - 18000;
  const totalFrames = 60;
  const frames: RecordedFrameData[] = [];

  for (let i = 0; i < totalFrames; i++) {
    const t = baseTime + i * 300;
    let valence = variant === 'baseline' ? 0.1 + Math.sin(i * 0.1) * 0.05 : 0.15 + Math.sin(i * 0.15) * 0.08;
    let engagement = variant === 'baseline' ? 0.62 + Math.cos(i * 0.1) * 0.04 : 0.72 + Math.cos(i * 0.12) * 0.06;
    let frustration = 0.1;
    let confusion = 0.12;
    let ear = 0.285 + Math.sin(i * 0.3) * 0.01;
    let mar = 0.12;
    let au04 = 0.08;
    let au12 = 0.14;
    let emotion: BiometricMetrics['dominantEmotion'] = variant === 'baseline' ? 'Neutral' : 'Focused';

    if (variant === 'stress') {
      if (i >= 13 && i <= 19) {
        const intensity = 1 - Math.abs(i - 16) / 4;
        frustration = 0.25 + intensity * 0.58;
        au04 = 0.2 + intensity * 0.65;
        valence = -0.15 - intensity * 0.55;
        confusion = 0.3 + intensity * 0.35;
        emotion = 'Frustrated';
      }
      if (i >= 29 && i <= 33) {
        const dip = 1 - Math.abs(i - 31) / 3;
        ear = 0.28 - dip * 0.13;
        engagement = 0.68 - dip * 0.32;
        emotion = 'Neutral';
      }
      if (i >= 44 && i <= 50) {
        const joy = 1 - Math.abs(i - 47) / 4;
        valence = 0.2 + joy * 0.68;
        au12 = 0.2 + joy * 0.72;
        mar = 0.15 + joy * 0.32;
        engagement = 0.78 + joy * 0.18;
        emotion = 'Happy';
      }
    } else if (i >= 25 && i <= 30) {
      valence = 0.35;
      au12 = 0.35;
      emotion = 'Happy';
    }

    frames.push({
      frameId: i + 1,
      timestamp: t,
      timestampIso: new Date(t).toISOString(),
      metrics: {
        timestamp: t,
        fps: 30,
        latencyMs: 11,
        earLeft: ear,
        earRight: ear,
        earAverage: Number(ear.toFixed(3)),
        mar: Number(mar.toFixed(3)),
        browDistanceRatio: 0.14,
        isBlinking: ear < 0.20,
        blinkCount: i > 31 ? 2 : 1,
        blinkFrequencyBpm: 14,
        actionUnits: {
          AU01_InnerBrowRaiser: 0.12,
          AU02_OuterBrowRaiser: 0.1,
          AU04_BrowLowerer: Number(au04.toFixed(3)),
          AU06_CheekRaiser: Number((au12 * 0.7).toFixed(3)),
          AU09_NoseWrinkler: 0.05,
          AU12_LipCornerPuller: Number(au12.toFixed(3)),
          AU15_LipCornerDepressor: Number((frustration * 0.4).toFixed(3)),
          AU25_LipsPart: Number((mar * 0.8).toFixed(3)),
          AU26_JawDrop: Number((mar * 0.5).toFixed(3)),
          AU45_Blink: ear < 0.20 ? 0.9 : 0.05,
        },
        dominantEmotion: emotion,
        valence: Number(valence.toFixed(3)),
        arousal: Number((0.32 + frustration * 0.45 + (au12 > 0.3 ? 0.2 : 0)).toFixed(3)),
        engagement: Number(engagement.toFixed(3)),
        frustration: Number(frustration.toFixed(3)),
        confusion: Number(confusion.toFixed(3)),
        headPose: { yaw: Number((Math.sin(i * 0.2) * 5).toFixed(1)), pitch: -2, roll: 1 },
        headJitter: 0.02,
        movementEnergy: 0.14,
        postureScore: 95,
        livenessScore: 94,
        isLiveHuman: true,
        faceLandmarksCount: 468,
        poseLandmarksCount: 33,
      },
      rawLandmarks: [],
    });
  }

  return frames;
}

/* ============================================================================
   5. SQLCipher DDL Schema Reference
   ============================================================================ */

export const SQLCIPHER_DDL_SCHEMA = `-- KayBiT_Biometric2 SQLCipher Encrypted Database DDL
-- Cipher: AES-256-CBC with HMAC-SHA512 verification

PRAGMA key = 'SECRET_STUDENT_PASSPHRASE_KAYBIT_2026';
PRAGMA cipher_page_size = 4096;
PRAGMA kdf_iter = 256000;

CREATE TABLE IF NOT EXISTS biometric_users (
    user_id TEXT PRIMARY KEY,
    enrolled_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    template_hash TEXT NOT NULL,
    feature_vector_blob BLOB NOT NULL
);

CREATE TABLE IF NOT EXISTS research_sessions (
    session_id TEXT PRIMARY KEY,
    subject_id TEXT,
    started_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    fps_average REAL,
    total_frames INTEGER,
    FOREIGN KEY(subject_id) REFERENCES biometric_users(user_id)
);

CREATE TABLE IF NOT EXISTS time_series_landmarks (
    frame_id INTEGER PRIMARY KEY AUTOINCREMENT,
    session_id TEXT NOT NULL,
    timestamp_ms INTEGER NOT NULL,
    ear REAL,
    mar REAL,
    yaw REAL,
    pitch REAL,
    roll REAL,
    valence REAL,
    arousal REAL,
    action_units_json TEXT,
    FOREIGN KEY(session_id) REFERENCES research_sessions(session_id)
);
`;
