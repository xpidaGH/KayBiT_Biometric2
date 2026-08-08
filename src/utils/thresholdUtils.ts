/**
 * KayBiT_Biometric2 - Critical Biometric Threshold & Alert Engine
 */

import { BiometricMetrics, CriticalThresholds } from '../types/biometrics';

export interface ThresholdBreach {
  id: string;
  metricName: string;
  currentValue: number;
  thresholdValue: number;
  message: string;
  severity: 'critical' | 'warning';
}

/**
 * Evaluates current biometric metrics against user-defined critical threshold configurations
 */
export function evaluateThresholdBreaches(
  metrics: BiometricMetrics,
  thresholds: CriticalThresholds
): ThresholdBreach[] {
  if (!thresholds || !thresholds.enabled) return [];

  const breaches: ThresholdBreach[] = [];

  // 1. EAR Min Threshold (Drowsiness / Micro-sleep)
  if (metrics.earAverage > 0 && metrics.earAverage < thresholds.earMin) {
    breaches.push({
      id: 'ear_min',
      metricName: 'Eye Aspect Ratio (EAR)',
      currentValue: metrics.earAverage,
      thresholdValue: thresholds.earMin,
      message: `Low EAR (${metrics.earAverage.toFixed(3)} < min ${thresholds.earMin.toFixed(2)}) - Drowsiness / Eye Closure Warning`,
      severity: 'critical',
    });
  }

  // 2. EAR Max Threshold (Surprise / Wide Eye)
  if (metrics.earAverage > thresholds.earMax) {
    breaches.push({
      id: 'ear_max',
      metricName: 'Eye Aspect Ratio (EAR)',
      currentValue: metrics.earAverage,
      thresholdValue: thresholds.earMax,
      message: `High EAR (${metrics.earAverage.toFixed(3)} > max ${thresholds.earMax.toFixed(2)}) - Hyper-vigilance / Shock Alert`,
      severity: 'warning',
    });
  }

  // 3. MAR Max Threshold (Yawn / Mouth Open)
  if (metrics.mar > thresholds.marMax) {
    breaches.push({
      id: 'mar_max',
      metricName: 'Mouth Aspect Ratio (MAR)',
      currentValue: metrics.mar,
      thresholdValue: thresholds.marMax,
      message: `High MAR (${metrics.mar.toFixed(3)} > max ${thresholds.marMax.toFixed(2)}) - Mouth Open / Yawning Breach`,
      severity: 'warning',
    });
  }

  // 4. Frustration Max Threshold
  if (metrics.frustration > thresholds.frustrationMax) {
    breaches.push({
      id: 'frustration_max',
      metricName: 'Cognitive Frustration',
      currentValue: metrics.frustration,
      thresholdValue: thresholds.frustrationMax,
      message: `Frustration Spike (${(metrics.frustration * 100).toFixed(0)}% > max ${(thresholds.frustrationMax * 100).toFixed(0)}%) - Stress / Burnout Threshold`,
      severity: 'critical',
    });
  }

  // 5. Head Yaw Offset Threshold
  const absYaw = Math.abs(metrics.headPose?.yaw || 0);
  if (absYaw > thresholds.yawMaxDeg) {
    breaches.push({
      id: 'yaw_max',
      metricName: 'Head Yaw Angle',
      currentValue: absYaw,
      thresholdValue: thresholds.yawMaxDeg,
      message: `Off-Screen Yaw (${absYaw.toFixed(0)}° > max ${thresholds.yawMaxDeg}°) - Attention Deflection`,
      severity: 'warning',
    });
  }

  return breaches;
}

// Global throttle tracking for audio alarms to prevent spamming audio context
let lastAudioAlertTime = 0;

/**
 * Triggers a Web Audio synthesizer alarm sound when a critical threshold is breached
 */
export function triggerAudioAlarm(type: 'critical' | 'warning' = 'critical', force: boolean = false) {
  const now = Date.now();
  if (!force && now - lastAudioAlertTime < 1500) {
    return; // Throttle sound trigger to max once per 1.5 seconds
  }
  lastAudioAlertTime = now;

  try {
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContextClass) return;

    const ctx = new AudioContextClass();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    if (type === 'critical') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(880, ctx.currentTime); // A5
      osc.frequency.setValueAtTime(1046.50, ctx.currentTime + 0.1); // C6
      gain.gain.setValueAtTime(0.2, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
      osc.start();
      osc.stop(ctx.currentTime + 0.35);
    } else {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(587.33, ctx.currentTime); // D5
      gain.gain.setValueAtTime(0.15, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.25);
      osc.start();
      osc.stop(ctx.currentTime + 0.25);
    }
  } catch (e) {
    // Autoplay restrictions or browser muted state
  }
}

/**
 * Pre-defined Threshold Configuration Presets
 */
export const THRESHOLD_PRESETS = {
  drowsiness: {
    name: 'Drowsiness & Micro-Sleep Detection',
    description: 'Alerts if EAR drops below 0.20 or MAR exceeds 0.35 for micro-sleep prevention.',
    config: {
      enabled: true,
      soundAlarm: true,
      visualBanner: true,
      earMin: 0.20,
      earMax: 0.40,
      marMax: 0.35,
      frustrationMax: 0.70,
      yawMaxDeg: 30,
    }
  },
  proctoring: {
    name: 'Exam Proctoring & Attention Guard',
    description: 'Strict gaze yaw limits (>20°) and stress/frustration triggers.',
    config: {
      enabled: true,
      soundAlarm: true,
      visualBanner: true,
      earMin: 0.18,
      earMax: 0.36,
      marMax: 0.45,
      frustrationMax: 0.50,
      yawMaxDeg: 20,
    }
  },
  relaxed: {
    name: 'Relaxed Baseline (Wide Tolerances)',
    description: 'Standard tolerances for general classroom coding labs.',
    config: {
      enabled: true,
      soundAlarm: false,
      visualBanner: true,
      earMin: 0.15,
      earMax: 0.45,
      marMax: 0.55,
      frustrationMax: 0.80,
      yawMaxDeg: 45,
    }
  }
};
