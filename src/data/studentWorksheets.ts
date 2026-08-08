/**
 * KayBiT_Biometric2 - Student Lab Worksheets & Multi-Cam Protocol Guides
 */

export interface StudentExperiment {
  id: string;
  title: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  category: 'Math & Biometrics' | 'Edge Computer Vision' | 'Liveness Security' | 'Multi-Cam Research';
  objective: string;
  instructions: string[];
  formula?: string;
  quizQuestion: {
    question: string;
    options: string[];
    correctIndex: number;
    explanation: string;
  };
}

export const STUDENT_EXPERIMENTS: StudentExperiment[] = [
  {
    id: 'exp1',
    title: 'Lab 1: Deriving Eye Aspect Ratio (EAR) for Blink & Fatigue Detection',
    difficulty: 'Beginner',
    category: 'Math & Biometrics',
    objective: 'Implement Soukupová and Čech’s Eye Aspect Ratio formula to detect real-time blinks and calculate fatigue frequency in Hz.',
    formula: 'EAR = (||p2 - p6|| + ||p3 - p5||) / (2 * ||p1 - p4||)',
    instructions: [
      'Observe the EAR graph in the Live Vision tab while blinking normally versus closing your eyes.',
      'Note the threshold EAR value where an eye is considered closed (typically EAR < 0.20).',
      'Experiment with changing the frame rate skipping parameter (1 vs 5) and analyze how frame rate affects blink detection accuracy.'
    ],
    quizQuestion: {
      question: 'Why does Eye Aspect Ratio (EAR) drop dramatically during a blink event?',
      options: [
        'The horizontal distance ||p1 - p4|| increases exponentially',
        'The vertical distances ||p2 - p6|| and ||p3 - p5|| approach zero as eyelids touch',
        'The 3D head pitch rotation matrix flips sign',
        'The camera exposure compensates for eye occlusion'
      ],
      correctIndex: 1,
      explanation: 'During a blink, the upper and lower eyelid landmarks move closer together, causing the vertical distance parameters in the numerator to approach zero while the horizontal eye corner distance remains relatively constant.'
    }
  },
  {
    id: 'exp2',
    title: 'Lab 2: Liveness Challenge Anti-Spoofing & 3D Head Pose Yaw/Pitch/Roll',
    difficulty: 'Intermediate',
    category: 'Liveness Security',
    objective: 'Understand how continuous micro-jitter and 3D head rotation matrix estimation prevent static photo presentation attacks (spoofing).',
    instructions: [
      'Switch to the Liveness & Security tab.',
      'Complete the interactive 3D challenge: Turn Head Right -> Blink -> Look Up.',
      'Test presenting a photo or printed picture to the webcam and observe why static images fail the liveness challenge.'
    ],
    quizQuestion: {
      question: 'What biometric artifact prevents a high-resolution 2D photograph from passing KayBiT_Biometric2 liveness verification?',
      options: [
        'Lack of dynamic 3D depth variance, zero EAR oscillation, and missing micro-jitter in head pose yaw/pitch/roll',
        'Lack of RGB color saturation in printed photo paper',
        'Inability of 2D photos to reflect infrared LED pulses',
        'Difference in screen resolution refresh rate'
      ],
      correctIndex: 0,
      explanation: 'A 2D photo lacks dynamic 3D depth changes, natural eye aspect ratio oscillations (blinking), and micro-tremors in head pose orientation that local Edge AI models continuously track.'
    }
  },
  {
    id: 'exp3',
    title: 'Lab 3: FACS Action Unit Decoding & UX Valence/Arousal Mapping',
    difficulty: 'Intermediate',
    category: 'Edge Computer Vision',
    objective: 'Analyze how specific facial muscle contractions (Action Units AU12, AU15, AU04) map into the Circumplex Model of Affect (Valence vs Arousal).',
    instructions: [
      'Navigate to the UX Testing Engine view.',
      'Smile broadly (activating AU12 Lip Corner Puller & AU06 Cheek Raiser) and note the positive spike in Valence.',
      'Frown and lower eyebrows (AU15 + AU04) to observe negative Valence and rising Frustration metrics.'
    ],
    quizQuestion: {
      question: 'In Paul Ekman’s Facial Action Coding System (FACS), which pair of Action Units defines a genuine Duchenne Smile?',
      options: [
        'AU01 (Inner Brow) + AU26 (Jaw Drop)',
        'AU06 (Cheek Raiser / Eye Wrinkle) + AU12 (Lip Corner Puller)',
        'AU04 (Brow Lowerer) + AU15 (Lip Depressor)',
        'AU09 (Nose Wrinkler) + AU25 (Lips Part)'
      ],
      correctIndex: 1,
      explanation: 'A genuine Duchenne smile requires both AU12 (zygomatic major pulling mouth corners) and AU06 (orbicularis oculi raising cheeks and crinkling eye corners).'
    }
  },
  {
    id: 'exp4',
    title: 'Lab 4: Hardware Constraints Optimization - Frame Skipping & Quantization',
    difficulty: 'Advanced',
    category: 'Edge Computer Vision',
    objective: 'Evaluate trade-offs between model quantization (INT8 vs Float32), resolution scaling, and frame skipping on low-resource mobile hardware.',
    instructions: [
      'Use the Performance Bar to toggle frame skipping from "1 (All Frames)" to "3 (Every 3rd Frame)".',
      'Observe CPU/GPU frame processing time (ms) and overall system FPS.',
      'Determine the minimum sampling rate required to reliably detect transient micro-expressions (< 200 ms duration).'
    ],
    quizQuestion: {
      question: 'When analyzing micro-expressions lasting under 200 milliseconds, what happens if frame skipping is set to every 5th frame on a 30 FPS camera?',
      options: [
        'The model accuracy increases due to higher frame buffer cache',
        'The sampling interval becomes 166.6 ms, risking complete loss or temporal aliasing of the micro-expression event',
        'The camera automatically drops resolution to 360p',
        'The local Edge AI model switches from CPU to GPU delegate'
      ],
      correctIndex: 1,
      explanation: 'At 30 FPS, each frame is ~33.3 ms. Analyzing every 5th frame means sampling every ~166.7 ms. A rapid 150 ms micro-expression could fall entirely between sampled frames.'
    }
  }
];

export const MULTI_CAM_SYNC_GUIDE = {
  title: 'Multi-Camera Hardware Synchronization Guide for Windows/Linux Research Labs',
  overview: 'Advanced clinical research labs often use dual-camera setups (e.g. Cam 1: Frontal Facial Expression FEA + Cam 2: Side Body Posture & Gait Analysis). Coordinating multiple cameras requires strict timestamp synchronization.',
  steps: [
    {
      step: 1,
      title: 'Hardware Frame Genlock / External Triggering',
      description: 'Connect industrial USB3 / GigE vision cameras with GPIO pin triggers so a single hardware pulse triggers simultaneous exposure across all sensors.'
    },
    {
      step: 2,
      title: 'Precision Time Protocol (PTP IEEE 1588) Clock Sync',
      description: 'Align system clocks across host PCs using PTP network time synchronization, achieving sub-microsecond timestamp alignment.'
    },
    {
      step: 3,
      title: 'Software Buffer Queue Alignment in C++/Python',
      description: 'Implement a sliding temporal buffer matching frames based on monotonically increasing high-resolution system timestamps (std::chrono::high_resolution_clock).'
    }
  ]
};
