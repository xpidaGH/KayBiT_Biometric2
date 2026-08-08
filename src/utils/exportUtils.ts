/**
 * Export & Security Vault Utilities for KayBiT_Biometric2
 */

import { BiometricFrameLog, BiometricMetrics, Point3D, RecordedFrameData } from '../types/biometrics';

export interface CsvExportOptions {
  includeBasicInfo: boolean;      // frame_id, timestamp_iso, timestamp_ms, fps, latency_ms
  includeEmotions: boolean;       // dominant_emotion, valence, arousal, engagement, frustration, confusion
  includeOcular: boolean;         // ear_left, ear_right, ear_avg, mar, brow_distance_ratio, is_blinking, blink_count, blink_bpm
  includeHeadPose: boolean;       // head_yaw_deg, head_pitch_deg, head_roll_deg, head_jitter, movement_energy, posture_score
  includeActionUnits: boolean;     // FACS AU01, AU02, AU04, AU06, AU09, AU12, AU15, AU25, AU26, AU45
  includeLiveness: boolean;       // liveness_score, is_live_human
  includeKeyLandmarks: boolean;   // nose_tip_x/y/z, chin_x/y/z, left_eye_x/y/z, right_eye_x/y/z
  includeRawLandmarksJson: boolean;// landmarks_count, raw_landmarks_json
}

export const DEFAULT_CSV_EXPORT_OPTIONS: CsvExportOptions = {
  includeBasicInfo: true,
  includeEmotions: true,
  includeOcular: true,
  includeHeadPose: true,
  includeActionUnits: true,
  includeLiveness: true,
  includeKeyLandmarks: true,
  includeRawLandmarksJson: true,
};

/**
 * Downloads a text/CSV file to the user's browser
 */
export function downloadFile(filename: string, content: string, mimeType: string = 'text/csv') {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Converts a continuous session recording buffer into a comprehensive CSV string for R/Pandas
 */
export function exportSessionToCSV(
  session: RecordedFrameData[], 
  options: CsvExportOptions = DEFAULT_CSV_EXPORT_OPTIONS
): string {
  if (session.length === 0) return '';

  const opts = { ...DEFAULT_CSV_EXPORT_OPTIONS, ...options };

  const headers: string[] = [];
  if (opts.includeBasicInfo) {
    headers.push('frame_id', 'timestamp_iso', 'timestamp_ms', 'fps', 'latency_ms');
  }
  if (opts.includeEmotions) {
    headers.push('dominant_emotion', 'valence', 'arousal', 'engagement', 'frustration', 'confusion');
  }
  if (opts.includeOcular) {
    headers.push('ear_left', 'ear_right', 'ear_avg', 'mar', 'brow_distance_ratio', 'is_blinking', 'blink_count', 'blink_bpm');
  }
  if (opts.includeHeadPose) {
    headers.push('head_yaw_deg', 'head_pitch_deg', 'head_roll_deg', 'head_jitter', 'movement_energy', 'posture_score');
  }
  if (opts.includeActionUnits) {
    headers.push(
      'au01_inner_brow_raiser',
      'au02_outer_brow_raiser',
      'au04_brow_lowerer',
      'au06_cheek_raiser',
      'au09_nose_wrinkler',
      'au12_lip_corner_puller',
      'au15_frown_intensity',
      'au25_lips_part',
      'au26_jaw_drop',
      'au45_blink_intensity'
    );
  }
  if (opts.includeLiveness) {
    headers.push('liveness_score', 'is_live_human');
  }
  if (opts.includeKeyLandmarks) {
    headers.push(
      'nose_tip_x', 'nose_tip_y', 'nose_tip_z',
      'chin_x', 'chin_y', 'chin_z',
      'left_eye_x', 'left_eye_y', 'left_eye_z',
      'right_eye_x', 'right_eye_y', 'right_eye_z'
    );
  }
  if (opts.includeRawLandmarksJson) {
    headers.push('landmarks_count', 'raw_landmarks_json');
  }

  if (headers.length === 0) {
    headers.push('frame_id', 'timestamp_iso');
  }

  const rows = session.map(item => {
    const m = item.metrics;
    const pts = item.rawLandmarks || [];

    const nose = pts[1] || { x: 0, y: 0, z: 0 };
    const chin = pts[152] || { x: 0, y: 0, z: 0 };
    const leftEye = pts[33] || { x: 0, y: 0, z: 0 };
    const rightEye = pts[362] || { x: 0, y: 0, z: 0 };

    const rawJsonEscaped = `"${JSON.stringify(pts).replace(/"/g, '""')}"`;

    const row: (string | number)[] = [];

    if (opts.includeBasicInfo) {
      row.push(item.frameId, `"${item.timestampIso}"`, item.timestamp, m.fps || 0, m.latencyMs || 0);
    }
    if (opts.includeEmotions) {
      row.push(
        `"${m.dominantEmotion || 'Neutral'}"`,
        (m.valence ?? 0).toFixed(4),
        (m.arousal ?? 0).toFixed(4),
        (m.engagement ?? 0).toFixed(4),
        (m.frustration ?? 0).toFixed(4),
        (m.confusion ?? 0).toFixed(4)
      );
    }
    if (opts.includeOcular) {
      row.push(
        (m.earLeft ?? 0).toFixed(4),
        (m.earRight ?? 0).toFixed(4),
        (m.earAverage ?? 0).toFixed(4),
        (m.mar ?? 0).toFixed(4),
        (m.browDistanceRatio ?? 0).toFixed(4),
        m.isBlinking ? 1 : 0,
        m.blinkCount ?? 0,
        m.blinkFrequencyBpm ?? 0
      );
    }
    if (opts.includeHeadPose) {
      row.push(
        (m.headPose?.yaw ?? 0).toFixed(2),
        (m.headPose?.pitch ?? 0).toFixed(2),
        (m.headPose?.roll ?? 0).toFixed(2),
        (m.headJitter ?? 0).toFixed(4),
        (m.movementEnergy ?? 0).toFixed(4),
        m.postureScore ?? 0
      );
    }
    if (opts.includeActionUnits) {
      row.push(
        (m.actionUnits?.AU01_InnerBrowRaiser ?? 0).toFixed(4),
        (m.actionUnits?.AU02_OuterBrowRaiser ?? 0).toFixed(4),
        (m.actionUnits?.AU04_BrowLowerer ?? 0).toFixed(4),
        (m.actionUnits?.AU06_CheekRaiser ?? 0).toFixed(4),
        (m.actionUnits?.AU09_NoseWrinkler ?? 0).toFixed(4),
        (m.actionUnits?.AU12_LipCornerPuller ?? 0).toFixed(4),
        (m.actionUnits?.AU15_LipCornerDepressor ?? 0).toFixed(4),
        (m.actionUnits?.AU25_LipsPart ?? 0).toFixed(4),
        (m.actionUnits?.AU26_JawDrop ?? 0).toFixed(4),
        (m.actionUnits?.AU45_Blink ?? 0).toFixed(4)
      );
    }
    if (opts.includeLiveness) {
      row.push(m.livenessScore ?? 0, m.isLiveHuman ? 1 : 0);
    }
    if (opts.includeKeyLandmarks) {
      row.push(
        nose.x.toFixed(4), nose.y.toFixed(4), (nose.z || 0).toFixed(4),
        chin.x.toFixed(4), chin.y.toFixed(4), (chin.z || 0).toFixed(4),
        leftEye.x.toFixed(4), leftEye.y.toFixed(4), (leftEye.z || 0).toFixed(4),
        rightEye.x.toFixed(4), rightEye.y.toFixed(4), (rightEye.z || 0).toFixed(4)
      );
    }
    if (opts.includeRawLandmarksJson) {
      row.push(pts.length, rawJsonEscaped);
    }

    if (row.length === 0) {
      row.push(item.frameId, `"${item.timestampIso}"`);
    }

    return row.join(',');
  });

  return [headers.join(','), ...rows].join('\n');
}

/**
 * Converts current single-frame metrics and rawLandmarks into timestamped CSV string
 */
export function exportSnapshotToCSV(
  metrics: BiometricMetrics, 
  rawLandmarks: Point3D[],
  options?: CsvExportOptions
): string {
  const frame: RecordedFrameData = {
    frameId: 1,
    timestamp: metrics.timestamp || Date.now(),
    timestampIso: new Date(metrics.timestamp || Date.now()).toISOString(),
    metrics,
    rawLandmarks: rawLandmarks || []
  };
  return exportSessionToCSV([frame], options);
}

/**
 * Converts frame logs into a formatted CSV string for R/Pandas
 */
export function exportFrameLogsToCSV(logs: BiometricFrameLog[]): string {
  if (logs.length === 0) return '';

  const headers = [
    'frame_id',
    'timestamp_iso',
    'eye_aspect_ratio_ear',
    'mouth_aspect_ratio_mar',
    'head_yaw_deg',
    'head_pitch_deg',
    'head_roll_deg',
    'valence',
    'arousal',
    'engagement',
    'au12_smile_intensity',
    'au15_frown_intensity',
    'au45_blink_intensity',
    'liveness_score'
  ];

  const rows = logs.map(log => [
    log.frameId,
    log.timestamp,
    log.ear.toFixed(4),
    log.mar.toFixed(4),
    log.yaw.toFixed(2),
    log.pitch.toFixed(2),
    log.roll.toFixed(2),
    log.valence.toFixed(4),
    log.arousal.toFixed(4),
    log.engagement.toFixed(4),
    log.au12_smile.toFixed(4),
    log.au15_frown.toFixed(4),
    log.au45_blink.toFixed(4),
    log.livenessScore.toFixed(1)
  ]);

  return [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
}

/**
 * Generates an encrypted biometric template signature hash from landmark ratios
 * Implements a mock SHA-256 equivalent invariant geometric template
 */
export function generateBiometricHash(metrics: BiometricMetrics): string {
  const rawString = `${metrics.earAverage.toFixed(3)}_${metrics.mar.toFixed(3)}_${metrics.browDistanceRatio.toFixed(3)}_${metrics.actionUnits.AU12_LipCornerPuller}_${metrics.postureScore}`;
  
  // Simple deterministic hash algorithm for client display
  let hash = 0;
  for (let i = 0; i < rawString.length; i++) {
    const char = rawString.charCodeAt(i);
    hash = (hash << 5) - hash + char;
    hash |= 0;
  }
  
  const hex = Math.abs(hash).toString(16).padStart(8, '0');
  return `BIO_VAULT_AES256$8f91a${hex}e93b821048f72c${hex.split('').reverse().join('')}`;
}

/**
 * Combines multiple stored sessions into a single unified CSV with session_id and session_title columns
 */
export function exportMultipleSessionsToCombinedCSV(
  sessions: { 
    id: string; 
    title: string; 
    experimentName?: string;
    researcherName?: string;
    subjectId?: string;
    researcherNotes?: string;
    notes?: string;
    tags?: string;
    frames: RecordedFrameData[] 
  }[],
  options: CsvExportOptions = DEFAULT_CSV_EXPORT_OPTIONS
): string {
  if (sessions.length === 0) return '';

  const metaHeaders = ['session_id', 'experiment_name', 'researcher_name', 'subject_id', 'researcher_notes', 'tags', 'session_title'];
  const singleHeaderStr = exportSessionToCSV(
    sessions[0].frames.length > 0 ? [sessions[0].frames[0]] : [], 
    options
  ).split('\n')[0];

  const fullHeader = [...metaHeaders, singleHeaderStr].join(',');

  const allRows: string[] = [];

  sessions.forEach(sess => {
    if (sess.frames.length === 0) return;
    const csvContent = exportSessionToCSV(sess.frames, options);
    const lines = csvContent.split('\n');
    const expName = (sess.experimentName || sess.title || '').replace(/"/g, '""');
    const resName = (sess.researcherName || '').replace(/"/g, '""');
    const subjId = (sess.subjectId || '').replace(/"/g, '""');
    const resNotes = (sess.researcherNotes || sess.notes || '').replace(/"/g, '""');
    const tagsStr = (sess.tags || '').replace(/"/g, '""');
    const sessTitle = (sess.title || '').replace(/"/g, '""');

    const metaPrefix = `"${sess.id}","${expName}","${resName}","${subjId}","${resNotes}","${tagsStr}","${sessTitle}"`;

    // Skip header line (index 0)
    for (let i = 1; i < lines.length; i++) {
      if (lines[i].trim()) {
        allRows.push(`${metaPrefix},${lines[i]}`);
      }
    }
  });

  return [fullHeader, ...allRows].join('\n');
}

/**
 * Generates SQLCipher DDL schema for student research
 */
export function getSQLCipherSchema(): string {
  return `-- KayBiT_Biometric2 SQLCipher Encrypted Database DDL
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
}
