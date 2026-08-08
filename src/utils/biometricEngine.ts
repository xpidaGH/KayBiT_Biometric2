/**
 * KayBiT_Biometric2 - Offline Edge AI Biometric & Computer Vision Engine
 * Calculates Facial Expression Analysis (FEA), FACS Action Units, EAR/MAR, 
 * 3D Head Pose, Pose/Motion Biometrics, and Liveness Detection completely client-side.
 */

import { BiometricMetrics, FACSActionUnits, HeadPose, HardwareSettings, Point3D } from '../types/biometrics';

// MediaPipe landmark indices references
const LEFT_EYE = [33, 160, 158, 133, 153, 144];
const RIGHT_EYE = [362, 385, 387, 263, 373, 380];
const MOUTH_INNER = [78, 308, 13, 14, 82, 87, 312, 317];
const MOUTH_OUTER = [61, 291, 0, 17];
const NOSE_TIP = 1;
const CHIN = 152;
const LEFT_CHEEK = 234;
const RIGHT_CHEEK = 454;
const LEFT_EYEBROW = [70, 63, 105, 66, 107];
const RIGHT_EYEBROW = [300, 293, 334, 296, 336];

/**
 * Calculates Euclidean distance between two 3D or 2D points
 */
export function distance3D(p1: Point3D, p2: Point3D): number {
  const dx = p1.x - p2.x;
  const dy = p1.y - p2.y;
  const dz = (p1.z || 0) - (p2.z || 0);
  return Math.sqrt(dx * dx + dy * dy + dz * dz);
}

/**
 * Calculates Eye Aspect Ratio (EAR)
 * EAR = (||p2 - p6|| + ||p3 - p5||) / (2 * ||p1 - p4||)
 */
export function calculateEAR(landmarks: Point3D[], eyeIndices: number[]): number {
  if (!landmarks || landmarks.length < 300) return 0.28;
  const p1 = landmarks[eyeIndices[0]];
  const p2 = landmarks[eyeIndices[1]];
  const p3 = landmarks[eyeIndices[2]];
  const p4 = landmarks[eyeIndices[3]];
  const p5 = landmarks[eyeIndices[4]];
  const p6 = landmarks[eyeIndices[5]];

  if (!p1 || !p2 || !p3 || !p4 || !p5 || !p6) return 0.28;

  const vertical1 = distance3D(p2, p6);
  const vertical2 = distance3D(p3, p5);
  const horizontal = distance3D(p1, p4);

  if (horizontal === 0) return 0.28;
  return (vertical1 + vertical2) / (2.0 * horizontal);
}

/**
 * Calculates Mouth Aspect Ratio (MAR)
 * MAR = ||p_top - p_bottom|| / ||p_left - p_right||
 */
export function calculateMAR(landmarks: Point3D[]): number {
  if (!landmarks || landmarks.length < 300) return 0.15;
  const pLeft = landmarks[MOUTH_OUTER[0]];  // 61
  const pRight = landmarks[MOUTH_OUTER[1]]; // 291
  const pTop = landmarks[MOUTH_OUTER[2]];   // 0
  const pBottom = landmarks[MOUTH_OUTER[3]];// 17

  if (!pLeft || !pRight || !pTop || !pBottom) return 0.15;

  const horizontal = distance3D(pLeft, pRight);
  const vertical = distance3D(pTop, pBottom);

  if (horizontal === 0) return 0.15;
  return vertical / horizontal;
}

/**
 * Estimates 3D Head Pose (Yaw, Pitch, Roll) in degrees
 */
export function calculateHeadPose(landmarks: Point3D[]): HeadPose {
  if (!landmarks || landmarks.length < 450) {
    return { yaw: 0, pitch: 0, roll: 0 };
  }

  const nose = landmarks[NOSE_TIP]; // 1
  const chin = landmarks[CHIN]; // 152
  const leftCheek = landmarks[LEFT_CHEEK]; // 234
  const rightCheek = landmarks[RIGHT_CHEEK]; // 454

  if (!nose || !chin || !leftCheek || !rightCheek) {
    return { yaw: 0, pitch: 0, roll: 0 };
  }

  // Yaw: Horizontal rotation based on nose position relative to cheek midpoint
  const cheekMidX = (leftCheek.x + rightCheek.x) / 2;
  const cheekDist = Math.abs(rightCheek.x - leftCheek.x) || 0.1;
  const yawRad = ((nose.x - cheekMidX) / cheekDist) * 2.5;
  const yawDeg = Math.min(Math.max(yawRad * (180 / Math.PI) * 20, -75), 75);

  // Pitch: Vertical tilt based on nose-chin distance vs cheek height
  const cheekMidY = (leftCheek.y + rightCheek.y) / 2;
  const pitchRad = (nose.y - cheekMidY) * 3.0;
  const pitchDeg = Math.min(Math.max(pitchRad * (180 / Math.PI) * 15, -60), 60);

  // Roll: Head tilt sideways
  const dy = rightCheek.y - leftCheek.y;
  const dx = rightCheek.x - leftCheek.x;
  const rollDeg = Math.atan2(dy, dx) * (180 / Math.PI);

  return {
    yaw: Math.round(yawDeg * 10) / 10,
    pitch: Math.round(pitchDeg * 10) / 10,
    roll: Math.round(rollDeg * 10) / 10,
  };
}

/**
 * Calculates FACS (Facial Action Coding System) Action Units
 */
export function calculateActionUnits(
  landmarks: Point3D[],
  earAvg: number,
  mar: number
): FACSActionUnits {
  if (!landmarks || landmarks.length < 300) {
    return {
      AU01_InnerBrowRaiser: 0.1,
      AU02_OuterBrowRaiser: 0.1,
      AU04_BrowLowerer: 0.05,
      AU06_CheekRaiser: 0.1,
      AU09_NoseWrinkler: 0.05,
      AU12_LipCornerPuller: 0.1,
      AU15_LipCornerDepressor: 0.05,
      AU25_LipsPart: 0.1,
      AU26_JawDrop: 0.05,
      AU45_Blink: earAvg < 0.20 ? 0.95 : 0.05,
    };
  }

  const pMouthLeft = landmarks[MOUTH_OUTER[0]];
  const pMouthRight = landmarks[MOUTH_OUTER[1]];
  const pMouthTop = landmarks[MOUTH_OUTER[2]];
  const pMouthBottom = landmarks[MOUTH_OUTER[3]];
  const pNose = landmarks[NOSE_TIP];

  // Mouth width ratio (AU12 - Lip Corner Puller / Smile)
  const mouthWidth = distance3D(pMouthLeft, pMouthRight);
  const faceWidth = distance3D(landmarks[LEFT_CHEEK], landmarks[RIGHT_CHEEK]);
  const mouthRatio = faceWidth > 0 ? mouthWidth / faceWidth : 0.4;

  // AU12: Smile intensity
  const au12 = Math.min(Math.max((mouthRatio - 0.38) * 4.5, 0), 1.0);

  // AU15: Lip Corner Depressor (frown) - mouth corners pulling down relative to top lip
  const mouthCenterY = (pMouthLeft.y + pMouthRight.y) / 2;
  const au15 = Math.min(Math.max((mouthCenterY - pMouthTop.y - 0.03) * 10, 0), 1.0);

  // AU25 Lips part & AU26 Jaw drop
  const au25 = Math.min(Math.max((mar - 0.15) * 3.0, 0), 1.0);
  const au26 = Math.min(Math.max((mar - 0.35) * 3.5, 0), 1.0);

  // Eyebrow calculations
  const leftEyebrowY = landmarks[LEFT_EYEBROW[2]].y;
  const noseY = pNose.y;
  const browNoseDist = noseY - leftEyebrowY;

  // AU01 Inner brow raiser vs AU04 Brow lowerer
  const au01 = Math.min(Math.max((browNoseDist - 0.12) * 5.0, 0), 1.0);
  const au04 = Math.min(Math.max((0.11 - browNoseDist) * 6.0, 0), 1.0);
  const au02 = au01 * 0.8;
  const au06 = au12 * 0.7; // Cheek raiser typically accompanies smile
  const au09 = au04 * 0.6; // Nose wrinkler with brow lowerer

  // AU45 Blink
  const au45 = earAvg < 0.20 ? 0.95 : Math.min(Math.max((0.28 - earAvg) * 5, 0), 1.0);

  return {
    AU01_InnerBrowRaiser: Math.round(au01 * 100) / 100,
    AU02_OuterBrowRaiser: Math.round(au02 * 100) / 100,
    AU04_BrowLowerer: Math.round(au04 * 100) / 100,
    AU06_CheekRaiser: Math.round(au06 * 100) / 100,
    AU09_NoseWrinkler: Math.round(au09 * 100) / 100,
    AU12_LipCornerPuller: Math.round(au12 * 100) / 100,
    AU15_LipCornerDepressor: Math.round(au15 * 100) / 100,
    AU25_LipsPart: Math.round(au25 * 100) / 100,
    AU26_JawDrop: Math.round(au26 * 100) / 100,
    AU45_Blink: Math.round(au45 * 100) / 100,
  };
}

/**
 * Derives Valence, Arousal, Engagement, Frustration, Confusion from Action Units & Motion
 */
export function deriveUXMetrics(aus: FACSActionUnits, headPose: HeadPose) {
  // Valence: +1 (positive/happy) to -1 (negative/frustrated)
  const positiveSignal = aus.AU12_LipCornerPuller * 0.8 + aus.AU06_CheekRaiser * 0.2;
  const negativeSignal = aus.AU15_LipCornerDepressor * 0.6 + aus.AU04_BrowLowerer * 0.4;
  let valence = positiveSignal - negativeSignal;
  valence = Math.min(Math.max(valence, -1.0), 1.0);

  // Arousal: 0 (calm) to 1 (excited/active)
  const movement = (Math.abs(headPose.yaw) + Math.abs(headPose.pitch)) / 90;
  let arousal = aus.AU26_JawDrop * 0.4 + aus.AU25_LipsPart * 0.2 + aus.AU01_InnerBrowRaiser * 0.2 + movement * 0.2;
  arousal = Math.min(Math.max(arousal, 0.0), 1.0);

  // Engagement: Attentiveness & eye focus
  const engagement = Math.min(Math.max(0.3 + (1 - aus.AU45_Blink) * 0.4 + (1 - Math.abs(headPose.yaw) / 60) * 0.3, 0), 1.0);

  // Frustration: Brow lowerer + Lip depressor + Head movement
  const frustration = Math.min(Math.max(aus.AU04_BrowLowerer * 0.6 + aus.AU15_LipCornerDepressor * 0.4, 0), 1.0);

  // Confusion: Brow lowerer + asymmetric brow/head tilt
  const confusion = Math.min(Math.max(aus.AU04_BrowLowerer * 0.5 + Math.abs(headPose.roll) / 30 * 0.5, 0), 1.0);

  // Dominant emotion label
  let dominantEmotion: BiometricMetrics['dominantEmotion'] = 'Neutral';
  if (aus.AU12_LipCornerPuller > 0.35) dominantEmotion = 'Happy';
  else if (aus.AU26_JawDrop > 0.4 && aus.AU01_InnerBrowRaiser > 0.3) dominantEmotion = 'Surprised';
  else if (frustration > 0.45) dominantEmotion = 'Frustrated';
  else if (confusion > 0.4) dominantEmotion = 'Confused';
  else if (engagement > 0.75) dominantEmotion = 'Focused';

  return {
    valence: Math.round(valence * 100) / 100,
    arousal: Math.round(arousal * 100) / 100,
    engagement: Math.round(engagement * 100) / 100,
    frustration: Math.round(frustration * 100) / 100,
    confusion: Math.round(confusion * 100) / 100,
    dominantEmotion,
  };
}

/**
 * Synthetic Landmark Generator for Offline/No-Camera Testing & Simulation
 * Generates smooth 468 3D landmarks for faces and 33 pose points
 */
export function generateSyntheticLandmarks(
  timeSeconds: number,
  targetExpression: 'neutral' | 'smile' | 'frown' | 'surprise' | 'blink' | 'head_turn' = 'neutral'
): { faceLandmarks: Point3D[]; poseLandmarks: Point3D[] } {
  const faceLandmarks: Point3D[] = [];
  
  // Base parametric dimensions
  const centerX = 0.5 + (targetExpression === 'head_turn' ? Math.sin(timeSeconds * 1.5) * 0.12 : Math.sin(timeSeconds * 0.3) * 0.015);
  const centerY = 0.45 + (targetExpression === 'head_turn' ? Math.cos(timeSeconds * 1.2) * 0.05 : Math.sin(timeSeconds * 0.4) * 0.01);

  // Expression shifts
  const smileFactor = targetExpression === 'smile' ? 0.8 : (Math.sin(timeSeconds * 0.8) > 0.6 ? 0.5 : 0.05);
  const frownFactor = targetExpression === 'frown' ? 0.7 : 0.05;
  const surpriseFactor = targetExpression === 'surprise' ? 0.9 : 0.05;
  const isBlinking = targetExpression === 'blink' || Math.sin(timeSeconds * 2.5) > 0.92;

  for (let i = 0; i < 468; i++) {
    // Distribute points spherically/ellipsoidally around head
    const angle = (i / 468) * Math.PI * 2 * 15;
    const radius = 0.15 + (i % 10) * 0.005;

    let x = centerX + Math.cos(angle) * radius * 0.8;
    let y = centerY + Math.sin(angle) * radius * 1.1;
    let z = Math.sin(i) * 0.05;

    // Specific landmark index adjustments
    if (i === NOSE_TIP) {
      x = centerX;
      y = centerY;
      z = -0.08;
    } else if (i === CHIN) {
      x = centerX;
      y = centerY + 0.18 + surpriseFactor * 0.04;
      z = -0.02;
    } else if (i === LEFT_CHEEK) {
      x = centerX - 0.14;
      y = centerY;
    } else if (i === RIGHT_CHEEK) {
      x = centerX + 0.14;
      y = centerY;
    } else if (MOUTH_OUTER.includes(i) || MOUTH_INNER.includes(i)) {
      if (i === MOUTH_OUTER[0]) x = centerX - 0.05 - smileFactor * 0.025; // Left mouth corner
      if (i === MOUTH_OUTER[1]) x = centerX + 0.05 + smileFactor * 0.025; // Right mouth corner
      if (i === MOUTH_OUTER[2]) y = centerY + 0.07 - smileFactor * 0.01;  // Top lip
      if (i === MOUTH_OUTER[3]) y = centerY + 0.09 + surpriseFactor * 0.03 + frownFactor * 0.01; // Bottom lip
    } else if (LEFT_EYE.includes(i) || RIGHT_EYE.includes(i)) {
      if (isBlinking) {
        y = i < 200 ? centerY - 0.04 : centerY - 0.04; // Closed eyes
      }
    }

    faceLandmarks.push({ x, y, z });
  }

  // 33 Pose landmarks
  const poseLandmarks: Point3D[] = [];
  for (let i = 0; i < 33; i++) {
    const px = centerX + (i % 2 === 0 ? -0.1 : 0.1) * (i > 10 ? 1.5 : 0.8);
    const py = 0.3 + (i / 33) * 0.6;
    poseLandmarks.push({ x: px, y: py, z: 0 });
  }

  return { faceLandmarks, poseLandmarks };
}
