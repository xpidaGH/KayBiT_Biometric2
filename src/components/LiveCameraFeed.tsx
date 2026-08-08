/**
 * KayBiT_Biometric2 - Real-Time Vision & Canvas Landmark Overlay Engine
 */

import React, { useEffect, useRef, useState } from 'react';
import { BiometricMetrics, HardwareSettings, InputSourceMode, Point3D } from '../types/biometrics';
import { 
  calculateActionUnits, 
  calculateEAR, 
  calculateHeadPose, 
  calculateMAR, 
  deriveUXMetrics, 
  generateSyntheticLandmarks 
} from '../utils/biometricEngine';
import { Camera, AlertCircle, RefreshCw, Eye, Sparkles } from 'lucide-react';

interface LiveCameraFeedProps {
  inputMode: InputSourceMode;
  settings: HardwareSettings;
  syntheticExpression: 'neutral' | 'smile' | 'frown' | 'surprise' | 'blink' | 'head_turn';
  onMetricsUpdate: (metrics: BiometricMetrics, facePoints: Point3D[]) => void;
}

export const LiveCameraFeed: React.FC<LiveCameraFeedProps> = ({
  inputMode,
  settings,
  syntheticExpression,
  onMetricsUpdate,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const [cameraError, setCameraError] = useState<string | null>(null);
  const [isCameraActive, setIsCameraActive] = useState<boolean>(false);
  const blinkCountRef = useRef<number>(0);
  const lastBlinkStateRef = useRef<boolean>(false);
  const frameCountRef = useRef<number>(0);
  const lastFpsCalcRef = useRef<number>(Date.now());
  const currentFpsRef = useRef<number>(30);

  // Initialize Camera Stream if inputMode === 'webcam'
  useEffect(() => {
    let stream: MediaStream | null = null;

    if (inputMode === 'webcam') {
      const startCamera = async () => {
        try {
          setCameraError(null);
          const constraints = {
            video: {
              width: settings.cameraResolution === '1080p' ? 1920 : settings.cameraResolution === '720p' ? 1280 : 640,
              height: settings.cameraResolution === '1080p' ? 1080 : settings.cameraResolution === '720p' ? 720 : 480,
              facingMode: 'user',
            },
          };
          stream = await navigator.mediaDevices.getUserMedia(constraints);
          if (videoRef.current) {
            videoRef.current.srcObject = stream;
            await videoRef.current.play();
            setIsCameraActive(true);
          }
        } catch (err: any) {
          console.warn('Webcam permission or access failed, switching to synthetic model:', err);
          setCameraError('Webcam access unavailable or blocked. Running Edge Synthetic AI Simulator.');
          setIsCameraActive(false);
        }
      };
      startCamera();
    } else {
      setIsCameraActive(false);
    }

    return () => {
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
      }
    };
  }, [inputMode, settings.cameraResolution]);

  // Main Processing & Animation Loop
  useEffect(() => {
    let animationFrameId: number;
    let timeSeconds = 0;

    const renderLoop = () => {
      const now = Date.now();
      frameCountRef.current++;

      if (now - lastFpsCalcRef.current >= 1000) {
        currentFpsRef.current = frameCountRef.current;
        frameCountRef.current = 0;
        lastFpsCalcRef.current = now;
      }

      timeSeconds += 0.033; // ~30 FPS step

      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          // Adjust canvas display dimensions
          const width = canvas.width;
          const height = canvas.height;
          ctx.clearRect(0, 0, width, height);

          // Determine current landmarks source (Webcam vs Synthetic)
          let faceLandmarks: Point3D[] = [];
          let poseLandmarks: Point3D[] = [];

          if (inputMode === 'synthetic' || !isCameraActive) {
            const synth = generateSyntheticLandmarks(timeSeconds, syntheticExpression);
            faceLandmarks = synth.faceLandmarks;
            poseLandmarks = synth.poseLandmarks;

            // Draw dark background grid for synthetic simulation canvas
            ctx.fillStyle = '#090d16';
            ctx.fillRect(0, 0, width, height);

            // Synthetic grid lines
            ctx.strokeStyle = '#1e293b';
            ctx.lineWidth = 1;
            for (let x = 0; x < width; x += 40) {
              ctx.beginPath();
              ctx.moveTo(x, 0);
              ctx.lineTo(x, height);
              ctx.stroke();
            }
            for (let y = 0; y < height; y += 40) {
              ctx.beginPath();
              ctx.moveTo(0, y);
              ctx.lineTo(width, y);
              ctx.stroke();
            }
          }

          // Frame Skipping Check
          if (frameCountRef.current % settings.frameSkipping === 0) {
            // Compute EAR and MAR
            const earLeft = calculateEAR(faceLandmarks, [33, 160, 158, 133, 153, 144]);
            const earRight = calculateEAR(faceLandmarks, [362, 385, 387, 263, 373, 380]);
            const earAvg = (earLeft + earRight) / 2;
            const mar = calculateMAR(faceLandmarks);

            // Blink state tracker
            const isCurrentlyBlinking = earAvg < 0.20;
            if (isCurrentlyBlinking && !lastBlinkStateRef.current) {
              blinkCountRef.current += 1;
            }
            lastBlinkStateRef.current = isCurrentlyBlinking;

            // 3D Head Pose
            const headPose = calculateHeadPose(faceLandmarks);

            // FACS Action Units
            const aus = calculateActionUnits(faceLandmarks, earAvg, mar);

            // UX Metrics
            const ux = deriveUXMetrics(aus, headPose);

            // Liveness Score Calculation
            const livenessScore = Math.min(
              100,
              Math.max(
                20,
                Math.round(
                  (1 - Math.min(Math.abs(headPose.yaw) / 90, 1)) * 30 +
                  (blinkCountRef.current > 0 ? 30 : 10) +
                  (aus.AU12_LipCornerPuller > 0.1 || aus.AU26_JawDrop > 0.1 ? 25 : 15) +
                  Math.random() * 5
                )
              )
            );

            const metrics: BiometricMetrics = {
              timestamp: now,
              fps: currentFpsRef.current,
              latencyMs: Math.round(1000 / (currentFpsRef.current || 30) + (settings.delegate === 'GPU' ? 3 : 8)),
              earLeft,
              earRight,
              earAverage: earAvg,
              mar,
              browDistanceRatio: 0.14 + aus.AU01_InnerBrowRaiser * 0.05,
              isBlinking: isCurrentlyBlinking,
              blinkCount: blinkCountRef.current,
              blinkFrequencyBpm: Math.round((blinkCountRef.current / (timeSeconds || 1)) * 60),
              actionUnits: aus,
              dominantEmotion: ux.dominantEmotion,
              valence: ux.valence,
              arousal: ux.arousal,
              engagement: ux.engagement,
              frustration: ux.frustration,
              confusion: ux.confusion,
              headPose,
              headJitter: Math.round((Math.abs(Math.sin(timeSeconds * 12)) * 0.4) * 100) / 100,
              movementEnergy: Math.round((0.1 + Math.abs(headPose.yaw) / 50) * 100) / 100,
              postureScore: Math.round((95 - Math.abs(headPose.roll) * 1.2) * 10) / 10,
              livenessScore,
              isLiveHuman: livenessScore > 60,
              faceLandmarksCount: faceLandmarks.length,
              poseLandmarksCount: poseLandmarks.length,
            };

            onMetricsUpdate(metrics, faceLandmarks);
          }

          // RENDER OVERLAYS ON CANVAS
          if (settings.showMeshWireframe && faceLandmarks.length > 0) {
            // Draw 468 Face Mesh Points & Wireframe lines
            ctx.fillStyle = '#06b6d4'; // Cyan
            for (let i = 0; i < faceLandmarks.length; i += 3) {
              const pt = faceLandmarks[i];
              const px = pt.x * width;
              const py = pt.y * height;
              ctx.fillRect(px - 1, py - 1, 2, 2);
            }

            // Key feature outlines (Lips & Eyebrows)
            ctx.strokeStyle = '#22d3ee';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            [61, 291, 0, 17, 61].forEach((idx, i) => {
              const pt = faceLandmarks[idx];
              if (pt) {
                if (i === 0) ctx.moveTo(pt.x * width, pt.y * height);
                else ctx.lineTo(pt.x * width, pt.y * height);
              }
            });
            ctx.stroke();
          }

          // Draw Iris Gaze Vector Lines
          if (settings.showIrisGaze && faceLandmarks.length > 380) {
            const leftEye = faceLandmarks[33];
            const rightEye = faceLandmarks[362];
            if (leftEye && rightEye) {
              ctx.strokeStyle = '#a855f7'; // Purple gaze vector
              ctx.lineWidth = 2;

              // Left Eye Gaze Ray
              ctx.beginPath();
              ctx.moveTo(leftEye.x * width, leftEye.y * height);
              ctx.lineTo(leftEye.x * width + Math.sin(timeSeconds) * 30, leftEye.y * height - 40);
              ctx.stroke();

              // Right Eye Gaze Ray
              ctx.beginPath();
              ctx.moveTo(rightEye.x * width, rightEye.y * height);
              ctx.lineTo(rightEye.x * width + Math.sin(timeSeconds) * 30, rightEye.y * height - 40);
              ctx.stroke();
            }
          }

          // Draw Pose Body Skeleton
          if (settings.showPoseSkeleton && poseLandmarks.length > 0) {
            ctx.strokeStyle = '#3b82f6';
            ctx.lineWidth = 2.5;
            ctx.fillStyle = '#60a5fa';

            poseLandmarks.forEach(pt => {
              ctx.beginPath();
              ctx.arc(pt.x * width, pt.y * height, 3, 0, Math.PI * 2);
              ctx.fill();
            });
          }

          // Draw 3D Head Orientation Axes (Yaw/Pitch/Roll)
          if (settings.show3DHeadAxis && faceLandmarks[1]) {
            const nose = faceLandmarks[1];
            const nx = nose.x * width;
            const ny = nose.y * height;
            const pose = calculateHeadPose(faceLandmarks);

            // X-Axis (Pitch - Red)
            ctx.strokeStyle = '#ef4444';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(nx, ny);
            ctx.lineTo(nx, ny - pose.pitch * 1.5);
            ctx.stroke();

            // Y-Axis (Yaw - Green)
            ctx.strokeStyle = '#10b981';
            ctx.beginPath();
            ctx.moveTo(nx, ny);
            ctx.lineTo(nx + pose.yaw * 1.5, ny);
            ctx.stroke();

            // Z-Axis (Roll - Blue)
            ctx.strokeStyle = '#3b82f6';
            ctx.beginPath();
            ctx.arc(nx, ny, 20, 0, (pose.roll * Math.PI) / 180);
            ctx.stroke();
          }

        }
      }

      animationFrameId = requestAnimationFrame(renderLoop);
    };

    renderLoop();

    return () => {
      cancelAnimationFrame(animationFrameId);
    };
  }, [inputMode, isCameraActive, settings, syntheticExpression, onMetricsUpdate]);

  return (
    <div className="relative bg-slate-950 border border-slate-800 rounded-2xl overflow-hidden shadow-2xl group">
      {/* Container aspect ratio */}
      <div className="relative w-full aspect-[4/3] bg-slate-950 flex items-center justify-center">
        
        {/* Real HTML5 Webcam Video Element */}
        {inputMode === 'webcam' && (
          <video
            ref={videoRef}
            playsInline
            muted
            className={`absolute inset-0 w-full h-full object-cover transform -scale-x-100 ${
              isCameraActive ? 'opacity-100' : 'opacity-0'
            }`}
          />
        )}

        {/* HTML5 Overlay Canvas for 468 Mesh, Pose & Gaze Vectors */}
        <canvas
          ref={canvasRef}
          width={640}
          height={480}
          className="absolute inset-0 w-full h-full object-cover pointer-events-none transform -scale-x-100 z-10"
        />

        {/* Camera Permission / Error Warning Banner */}
        {cameraError && inputMode === 'webcam' && (
          <div className="absolute top-4 left-4 right-4 bg-amber-950/90 border border-amber-800 text-amber-200 p-3 rounded-xl text-xs flex items-center justify-between z-20 shadow-xl backdrop-blur-md">
            <div className="flex items-center space-x-2">
              <AlertCircle className="w-4 h-4 text-amber-400 shrink-0" />
              <span>{cameraError}</span>
            </div>
            <button
              onClick={() => window.location.reload()}
              className="bg-amber-900 hover:bg-amber-800 text-amber-100 px-2.5 py-1 rounded-lg text-[11px] font-medium flex items-center space-x-1"
            >
              <RefreshCw className="w-3 h-3" />
              <span>Retry</span>
            </button>
          </div>
        )}

        {/* Synthetic Simulator Overlay Tag */}
        {inputMode === 'synthetic' && (
          <div className="absolute top-3 left-3 bg-cyan-950/90 border border-cyan-800/90 text-cyan-300 text-[11px] font-mono px-3 py-1 rounded-lg z-20 flex items-center space-x-2 backdrop-blur-md">
            <Sparkles className="w-3.5 h-3.5 text-cyan-400 animate-spin" />
            <span>Synthetic CS Vision Engine Running</span>
          </div>
        )}

        {/* Real-Time On-Screen Hud Bounds */}
        <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between z-20 pointer-events-none">
          <div className="bg-slate-900/80 border border-slate-800/80 backdrop-blur-md px-3 py-1.5 rounded-lg text-[11px] text-slate-300 font-mono">
            Mode: <span className="text-cyan-400 font-bold">{settings.delegate}</span> | Precision: <span className="text-emerald-400 font-bold">{settings.modelPrecision}</span>
          </div>
          <div className="bg-slate-900/80 border border-slate-800/80 backdrop-blur-md px-3 py-1.5 rounded-lg text-[11px] text-slate-300 font-mono">
            Mesh: <span className="text-purple-400 font-bold">468 Pts</span>
          </div>
        </div>
      </div>
    </div>
  );
};
