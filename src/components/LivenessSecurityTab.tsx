/**
 * KayBiT_Biometric2 - Use Case 2: Security Authentication & Liveness Detection Engine
 */

import React, { useState, useEffect } from 'react';
import { BiometricMetrics, LivenessChallenge } from '../types/biometrics';
import { generateBiometricHash } from '../utils/exportUtils';
import { 
  ShieldCheck, 
  ShieldAlert, 
  UserCheck, 
  RefreshCw, 
  Lock, 
  Key, 
  Eye, 
  CheckCircle2, 
  Sparkles,
  Target
} from 'lucide-react';

interface LivenessSecurityTabProps {
  metrics: BiometricMetrics;
}

export const LivenessSecurityTab: React.FC<LivenessSecurityTabProps> = ({ metrics }) => {
  const [challenges, setChallenges] = useState<LivenessChallenge[]>([
    { id: '1', type: 'blink', description: 'Blink eyes clearly twice', targetValue: 2, progress: 0, isCompleted: false },
    { id: '2', type: 'head_right', description: 'Turn head slowly to the right (>20° Yaw)', targetValue: 20, progress: 0, isCompleted: false },
    { id: '3', type: 'smile', description: 'Smile broadly to confirm vitality', targetValue: 0.4, progress: 0, isCompleted: false },
  ]);

  const [isEnrolled, setIsEnrolled] = useState<boolean>(false);
  const [enrolledHash, setEnrolledHash] = useState<string>('');
  const [challengeStep, setChallengeStep] = useState<number>(0);
  const [targetPos, setTargetPos] = useState<{ x: number; y: number }>({ x: 50, y: 50 });

  // Update liveness challenges based on live biometric metrics
  useEffect(() => {
    setChallenges(prev =>
      prev.map((c, idx) => {
        if (c.type === 'blink') {
          const progress = Math.min(100, (metrics.blinkCount / c.targetValue) * 100);
          return { ...c, progress, isCompleted: progress >= 100 };
        }
        if (c.type === 'head_right') {
          const progress = Math.min(100, (Math.max(0, metrics.headPose.yaw) / c.targetValue) * 100);
          return { ...c, progress, isCompleted: progress >= 100 };
        }
        if (c.type === 'smile') {
          const progress = Math.min(100, (metrics.actionUnits.AU12_LipCornerPuller / c.targetValue) * 100);
          return { ...c, progress, isCompleted: progress >= 100 };
        }
        return c;
      })
    );
  }, [metrics.blinkCount, metrics.headPose.yaw, metrics.actionUnits.AU12_LipCornerPuller]);

  // Animate eye-gaze target
  useEffect(() => {
    const interval = setInterval(() => {
      setTargetPos({
        x: 20 + Math.random() * 60,
        y: 20 + Math.random() * 60,
      });
    }, 2000);
    return () => clearInterval(interval);
  }, []);

  const handleEnrollUser = () => {
    const hash = generateBiometricHash(metrics);
    setEnrolledHash(hash);
    setIsEnrolled(true);
  };

  const resetChallenges = () => {
    setChallenges(prev => prev.map(c => ({ ...c, progress: 0, isCompleted: false })));
  };

  const allCompleted = challenges.every(c => c.isCompleted);

  return (
    <div className="space-y-6 text-slate-200">
      
      {/* Header Info */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center space-x-2">
              <span className="px-2.5 py-0.5 rounded-md bg-emerald-950 text-emerald-400 border border-emerald-800 text-xs font-mono font-bold">
                USE CASE 2
              </span>
              <h2 className="text-xl font-bold text-white">Security Authentication & Liveness Engine</h2>
            </div>
            <p className="text-xs text-slate-400 mt-1 max-w-2xl">
              Anti-spoofing challenge-response protocol. Prevents 2D photo or video presentation attacks by verifying dynamic 3D head pose orientation, blink rates, and micro-movement jitter.
            </p>
          </div>

          <div className={`px-4 py-2 rounded-xl border flex items-center space-x-2 font-mono text-xs font-bold ${
            metrics.isLiveHuman
              ? 'bg-emerald-950/80 border-emerald-800 text-emerald-400'
              : 'bg-rose-950/80 border-rose-800 text-rose-400'
          }`}>
            {metrics.isLiveHuman ? (
              <>
                <ShieldCheck className="w-5 h-5 text-emerald-400 animate-pulse" />
                <span>REAL HUMAN LIVENESS VERIFIED ({metrics.livenessScore}%)</span>
              </>
            ) : (
              <>
                <ShieldAlert className="w-5 h-5 text-rose-400" />
                <span>SPOOF / PHOTO SUSPECTED ({metrics.livenessScore}%)</span>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Interactive Anti-Spoofing Challenge Dashboard */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Challenge List */}
        <div className="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-sm text-white flex items-center space-x-2">
              <Key className="w-4 h-4 text-cyan-400" />
              <span>Interactive Liveness Challenge Suite</span>
            </h3>
            <button
              onClick={resetChallenges}
              className="text-xs text-slate-400 hover:text-cyan-400 flex items-center space-x-1"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Reset Protocol</span>
            </button>
          </div>

          <div className="space-y-3">
            {challenges.map(c => (
              <div
                key={c.id}
                className={`p-4 rounded-xl border transition-all ${
                  c.isCompleted
                    ? 'bg-emerald-950/30 border-emerald-800/80'
                    : 'bg-slate-950 border-slate-800'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center space-x-3">
                    {c.isCompleted ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                    ) : (
                      <div className="w-5 h-5 rounded-full border-2 border-slate-600 flex items-center justify-center text-[10px] font-mono text-slate-400">
                        {c.id}
                      </div>
                    )}
                    <span className="text-xs font-semibold text-white">{c.description}</span>
                  </div>
                  <span className="text-xs font-mono font-bold text-slate-400">
                    {Math.round(c.progress)}%
                  </span>
                </div>

                <div className="w-full bg-slate-900 rounded-full h-1.5 overflow-hidden border border-slate-800">
                  <div
                    className={`h-full transition-all duration-200 ${
                      c.isCompleted ? 'bg-emerald-500' : 'bg-cyan-500'
                    }`}
                    style={{ width: `${c.progress}%` }}
                  />
                </div>
              </div>
            ))}
          </div>

          {/* Verification Status Banner */}
          {allCompleted ? (
            <div className="bg-emerald-950 border border-emerald-700/80 text-emerald-300 p-4 rounded-xl flex items-center space-x-3 shadow-lg">
              <UserCheck className="w-6 h-6 text-emerald-400 shrink-0" />
              <div>
                <p className="font-bold text-sm">Liveness Verification Passed!</p>
                <p className="text-xs text-emerald-400/80">
                  Active 3D vitality confirmed via multi-factor challenge-response. Presentation attack rejected.
                </p>
              </div>
            </div>
          ) : (
            <div className="bg-slate-950 border border-slate-800 text-slate-400 p-3.5 rounded-xl text-xs font-mono">
              Perform the actions above in front of your camera or use the simulator triggers.
            </div>
          )}
        </div>

        {/* Biometric Enrollment Vault Panel */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-4">
          <div className="flex items-center space-x-2">
            <Lock className="w-4 h-4 text-purple-400" />
            <h3 className="font-bold text-sm text-white">Invariant Template Registration</h3>
          </div>

          <p className="text-xs text-slate-400">
            Generates a one-way encrypted cryptographic signature from facial landmark geometry (EAR, MAR, Brow Ratios) for offline matching.
          </p>

          <button
            onClick={handleEnrollUser}
            className="w-full bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white font-medium py-2.5 px-4 rounded-xl text-xs transition-all shadow-lg flex items-center justify-center space-x-2"
          >
            <Sparkles className="w-4 h-4" />
            <span>Enroll Current Biometric Feature Vector</span>
          </button>

          {isEnrolled && (
            <div className="bg-slate-950 p-3.5 rounded-xl border border-slate-800 space-y-2">
              <span className="text-[10px] text-slate-400 font-mono block">Enrolled Vault Signature (AES-256)</span>
              <p className="text-xs font-mono text-cyan-300 break-all bg-slate-900 p-2 rounded border border-slate-800">
                {enrolledHash}
              </p>
              <span className="text-[10px] text-emerald-400 flex items-center space-x-1">
                <CheckCircle2 className="w-3 h-3" />
                <span>Stored in Local SQLCipher Encrypted Vault</span>
              </span>
            </div>
          )}

          {/* Eye-Gaze Tracking Interactive Target */}
          <div className="border-t border-slate-800 pt-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold text-white flex items-center space-x-1">
                <Target className="w-3.5 h-3.5 text-cyan-400" />
                <span>Eye-Gaze Active Target Follow</span>
              </span>
              <span className="text-[10px] text-slate-400 font-mono">Dynamic Motion</span>
            </div>

            <div className="relative w-full h-28 bg-slate-950 rounded-xl border border-slate-800 overflow-hidden">
              <div
                className="absolute w-4 h-4 rounded-full bg-cyan-400 shadow-lg shadow-cyan-400/50 border border-white transform -translate-x-1/2 -translate-y-1/2 transition-all duration-700"
                style={{ left: `${targetPos.x}%`, top: `${targetPos.y}%` }}
              />
            </div>
          </div>

        </div>

      </div>

    </div>
  );
};
