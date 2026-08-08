/**
 * KayBiT_Biometric2 - Core Biometric Data Types
 */

export interface Point3D {
  x: number; // Normalized [0, 1]
  y: number; // Normalized [0, 1]
  z: number; // Normalized depth
}

export interface HeadPose {
  yaw: number;   // Turning left/right (-90 to +90 deg)
  pitch: number; // Looking up/down (-90 to +90 deg)
  roll: number;  // Tilting side-to-side (-90 to +90 deg)
}

export interface FACSActionUnits {
  AU01_InnerBrowRaiser: number;  // 0.0 to 1.0 intensity
  AU02_OuterBrowRaiser: number;  // 0.0 to 1.0 intensity
  AU04_BrowLowerer: number;      // 0.0 to 1.0 intensity
  AU06_CheekRaiser: number;      // 0.0 to 1.0 intensity
  AU09_NoseWrinkler: number;     // 0.0 to 1.0 intensity
  AU12_LipCornerPuller: number;  // Smile: 0.0 to 1.0 intensity
  AU15_LipCornerDepressor: number;// Frown: 0.0 to 1.0 intensity
  AU25_LipsPart: number;          // 0.0 to 1.0 intensity
  AU26_JawDrop: number;           // Surprise/open: 0.0 to 1.0
  AU45_Blink: number;             // Eye aspect ratio drop
}

export interface BiometricMetrics {
  timestamp: number;
  fps: number;
  latencyMs: number;
  
  // Geometric Ratios
  earLeft: number;
  earRight: number;
  earAverage: number;
  mar: number;
  browDistanceRatio: number;
  
  // States
  isBlinking: boolean;
  blinkCount: number;
  blinkFrequencyBpm: number;
  
  // FACS & Expressions
  actionUnits: FACSActionUnits;
  dominantEmotion: 'Happy' | 'Surprised' | 'Focused' | 'Confused' | 'Frustrated' | 'Neutral';
  
  // UX Core Metrics
  valence: number;     // -1.0 (Negative) to +1.0 (Positive)
  arousal: number;     // 0.0 (Calm) to 1.0 (Excited)
  engagement: number;  // 0.0 to 1.0
  frustration: number; // 0.0 to 1.0
  confusion: number;   // 0.0 to 1.0
  
  // Pose & Motion
  headPose: HeadPose;
  headJitter: number;  // Micro-tremor value
  movementEnergy: number; // Gait / Body motion index
  postureScore: number;   // Shoulder / neck alignment
  
  // Security
  livenessScore: number; // 0 to 100%
  isLiveHuman: boolean;
  
  // Raw Landmarks Sample
  faceLandmarksCount: number;
  poseLandmarksCount: number;
}

export type LivenessChallengeType = 'blink' | 'head_right' | 'head_left' | 'smile' | 'track_target';

export interface LivenessChallenge {
  id: string;
  type: LivenessChallengeType;
  description: string;
  targetValue: number;
  progress: number; // 0 to 100
  isCompleted: boolean;
}

export interface BiometricFrameLog {
  frameId: number;
  timestamp: string;
  ear: number;
  mar: number;
  yaw: number;
  pitch: number;
  roll: number;
  valence: number;
  arousal: number;
  engagement: number;
  au12_smile: number;
  au15_frown: number;
  au45_blink: number;
  livenessScore: number;
}

export interface RecordedFrameData {
  frameId: number;
  timestamp: number;
  timestampIso: string;
  metrics: BiometricMetrics;
  rawLandmarks: Point3D[];
}

export interface CriticalThresholds {
  enabled: boolean;
  soundAlarm: boolean;
  visualBanner: boolean;
  earMin: number;         // EAR below this -> Drowsiness warning (e.g. 0.20)
  earMax: number;         // EAR above this -> Wide Eye/Surprise warning (e.g. 0.38)
  marMax: number;         // MAR above this -> Open Mouth/Yawn warning (e.g. 0.40)
  frustrationMax: number; // Frustration above this -> High Stress warning (e.g. 0.65)
  yawMaxDeg: number;      // Head Yaw angle above this -> Off-Screen Gaze warning (e.g. 25 deg)
}

export interface HardwareSettings {
  frameSkipping: 1 | 2 | 3 | 5; // Process every Nth frame
  modelPrecision: 'FLOAT32' | 'FLOAT16' | 'INT8';
  delegate: 'GPU' | 'CPU_WASM';
  cameraResolution: '360p' | '480p' | '720p' | '1080p';
  showMeshWireframe: boolean;
  showIrisGaze: boolean;
  showPoseSkeleton: boolean;
  showFacsHeatmap: boolean;
  show3DHeadAxis: boolean;
  thresholds: CriticalThresholds;
}

export type AppTabMode = 'vision' | 'ux_testing' | 'liveness' | 'clinical' | 'architecture' | 'multicam_security' | 'student_lab';

export type InputSourceMode = 'webcam' | 'synthetic' | 'video_sample';
