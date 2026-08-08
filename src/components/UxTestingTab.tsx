/**
 * KayBiT_Biometric2 - Use Case 1: User Experience (UX) Testing Engine
 */

import React, { useState, useEffect } from 'react';
import { BiometricMetrics } from '../types/biometrics';
import { 
  ResponsiveContainer, 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  Tooltip, 
  Legend 
} from 'recharts';
import { 
  Smile, 
  Frown, 
  Activity, 
  Clock, 
  TrendingUp, 
  Flame, 
  Sparkles, 
  AlertTriangle 
} from 'lucide-react';

interface UxTestingTabProps {
  metrics: BiometricMetrics;
}

interface TimelineDataPoint {
  time: string;
  valence: number;
  engagement: number;
  frustration: number;
  confusion: number;
}

export const UxTestingTab: React.FC<UxTestingTabProps> = ({ metrics }) => {
  const [history, setHistory] = useState<TimelineDataPoint[]>([]);
  const [eventLogs, setEventLogs] = useState<{ id: string; time: string; type: string; text: string }[]>([]);

  // Update rolling history chart data
  useEffect(() => {
    const timeStr = new Date().toLocaleTimeString().split(' ')[0];
    const newPoint: TimelineDataPoint = {
      time: timeStr,
      valence: metrics.valence,
      engagement: metrics.engagement,
      frustration: metrics.frustration,
      confusion: metrics.confusion,
    };

    setHistory(prev => {
      const updated = [...prev, newPoint];
      return updated.slice(-25); // Keep last 25 time ticks
    });

    // Detect significant emotional events for the log
    if (metrics.valence > 0.4) {
      setEventLogs(prev => [
        { id: Math.random().toString(), time: timeStr, type: 'positive', text: `Positive reaction detected (Valence: +${metrics.valence})` },
        ...prev.slice(0, 10),
      ]);
    } else if (metrics.frustration > 0.4) {
      setEventLogs(prev => [
        { id: Math.random().toString(), time: timeStr, type: 'frustration', text: `UX Friction / Frustration spike detected (${Math.round(metrics.frustration * 100)}%)` },
        ...prev.slice(0, 10),
      ]);
    } else if (metrics.confusion > 0.35) {
      setEventLogs(prev => [
        { id: Math.random().toString(), time: timeStr, type: 'confusion', text: `User confusion triggered (Eyebrow contraction & Roll)` },
        ...prev.slice(0, 10),
      ]);
    }
  }, [metrics.timestamp]);

  return (
    <div className="space-y-6 text-slate-200">
      
      {/* Header Info */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center space-x-2">
              <span className="px-2.5 py-0.5 rounded-md bg-cyan-950 text-cyan-400 border border-cyan-800 text-xs font-mono font-bold">
                USE CASE 1
              </span>
              <h2 className="text-xl font-bold text-white">User Experience (UX) & Sentiment Testing</h2>
            </div>
            <p className="text-xs text-slate-400 mt-1 max-w-2xl">
              Maps facial landmark distance ratios (mouth corners, brow-to-nose) over time to plot Valence (positive vs. negative emotional reaction), Engagement, and Friction points in real-time.
            </p>
          </div>

          <div className="flex items-center space-x-3 bg-slate-950/80 border border-slate-800 p-3 rounded-xl">
            <div className="text-right">
              <span className="text-[10px] text-slate-400 block font-mono">Dominant State</span>
              <span className="text-sm font-bold text-cyan-400">{metrics.dominantEmotion}</span>
            </div>
            <div className="w-10 h-10 rounded-lg bg-cyan-500/20 border border-cyan-500/30 flex items-center justify-center">
              {metrics.valence >= 0 ? (
                <Smile className="w-6 h-6 text-cyan-400" />
              ) : (
                <Frown className="w-6 h-6 text-rose-400" />
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Primary Real-Time Metric Gauges */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        
        {/* Valence */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 shadow-md">
          <div className="flex justify-between items-center mb-2">
            <span className="text-xs font-medium text-slate-400">Valence (Reaction)</span>
            <span className={`text-xs font-mono font-bold ${metrics.valence >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
              {metrics.valence >= 0 ? `+${metrics.valence}` : metrics.valence}
            </span>
          </div>
          <div className="w-full bg-slate-950 rounded-full h-2 overflow-hidden border border-slate-800">
            <div
              className={`h-full transition-all duration-300 ${metrics.valence >= 0 ? 'bg-emerald-500' : 'bg-rose-500'}`}
              style={{ width: `${Math.abs(metrics.valence) * 100}%` }}
            />
          </div>
          <div className="flex justify-between text-[10px] text-slate-500 mt-1 font-mono">
            <span>-1.0 (Negative)</span>
            <span>+1.0 (Positive)</span>
          </div>
        </div>

        {/* Engagement */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 shadow-md">
          <div className="flex justify-between items-center mb-2">
            <span className="text-xs font-medium text-slate-400">Engagement</span>
            <span className="text-xs font-mono font-bold text-cyan-400">
              {Math.round(metrics.engagement * 100)}%
            </span>
          </div>
          <div className="w-full bg-slate-950 rounded-full h-2 overflow-hidden border border-slate-800">
            <div
              className="h-full bg-cyan-500 transition-all duration-300"
              style={{ width: `${metrics.engagement * 100}%` }}
            />
          </div>
          <span className="text-[10px] text-slate-500 block mt-1 font-mono">Attentiveness Index</span>
        </div>

        {/* Frustration */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 shadow-md">
          <div className="flex justify-between items-center mb-2">
            <span className="text-xs font-medium text-slate-400">UX Frustration</span>
            <span className="text-xs font-mono font-bold text-amber-400">
              {Math.round(metrics.frustration * 100)}%
            </span>
          </div>
          <div className="w-full bg-slate-950 rounded-full h-2 overflow-hidden border border-slate-800">
            <div
              className="h-full bg-amber-500 transition-all duration-300"
              style={{ width: `${metrics.frustration * 100}%` }}
            />
          </div>
          <span className="text-[10px] text-slate-500 block mt-1 font-mono">Friction Marker</span>
        </div>

        {/* Confusion */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 shadow-md">
          <div className="flex justify-between items-center mb-2">
            <span className="text-xs font-medium text-slate-400">Confusion Index</span>
            <span className="text-xs font-mono font-bold text-purple-400">
              {Math.round(metrics.confusion * 100)}%
            </span>
          </div>
          <div className="w-full bg-slate-950 rounded-full h-2 overflow-hidden border border-slate-800">
            <div
              className="h-full bg-purple-500 transition-all duration-300"
              style={{ width: `${metrics.confusion * 100}%` }}
            />
          </div>
          <span className="text-[10px] text-slate-500 block mt-1 font-mono">Eyebrow Contraction</span>
        </div>

      </div>

      {/* Real-Time Sentiment Chart */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center space-x-2">
            <TrendingUp className="w-5 h-5 text-cyan-400" />
            <h3 className="font-bold text-sm text-white">Live Valence vs Engagement Time Series</h3>
          </div>
          <span className="text-xs text-slate-400 font-mono">Rolling Window (Last 25 Frames)</span>
        </div>

        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={history}>
              <defs>
                <linearGradient id="colorValence" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#10b981" stopOpacity={0.4} />
                  <stop offset="95%" stopColor="#10b981" stopOpacity={0.0} />
                </linearGradient>
                <linearGradient id="colorEngagement" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.4} />
                  <stop offset="95%" stopColor="#06b6d4" stopOpacity={0.0} />
                </linearGradient>
              </defs>
              <XAxis dataKey="time" stroke="#64748b" fontSize={10} tickLine={false} />
              <YAxis domain={[-1, 1]} stroke="#64748b" fontSize={10} tickLine={false} />
              <Tooltip
                contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '8px' }}
                itemStyle={{ fontSize: '11px' }}
              />
              <Legend wrapperStyle={{ fontSize: '12px' }} />
              <Area type="monotone" dataKey="valence" stroke="#10b981" fillOpacity={1} fill="url(#colorValence)" name="Valence (-1 to +1)" />
              <Area type="monotone" dataKey="engagement" stroke="#06b6d4" fillOpacity={1} fill="url(#colorEngagement)" name="Engagement (0 to 1)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* UX Event Log & Geometric Ratios */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Event Logs */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl">
          <div className="flex items-center space-x-2 mb-3">
            <Clock className="w-4 h-4 text-cyan-400" />
            <h3 className="font-bold text-sm text-white">Automated Sentiment Event Feed</h3>
          </div>
          <div className="space-y-2 max-h-52 overflow-y-auto pr-1 text-xs">
            {eventLogs.length === 0 ? (
              <p className="text-slate-500 italic py-4 text-center">Monitoring live video stream for sentiment triggers...</p>
            ) : (
              eventLogs.map(log => (
                <div key={log.id} className="bg-slate-950 p-2.5 rounded-lg border border-slate-800 flex items-center justify-between">
                  <span className="font-mono text-slate-400">{log.time}</span>
                  <span className="text-slate-200">{log.text}</span>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Geometric Ratios */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-3">
          <h3 className="font-bold text-sm text-white flex items-center space-x-2">
            <Sparkles className="w-4 h-4 text-purple-400" />
            <span>Raw Geometric Ratio Tracker</span>
          </h3>

          <div className="grid grid-cols-2 gap-3 text-xs font-mono">
            <div className="bg-slate-950 p-3 rounded-lg border border-slate-800">
              <span className="text-slate-400 block text-[10px]">Mouth Aspect Ratio (MAR)</span>
              <span className="text-cyan-300 font-bold text-base">{metrics.mar.toFixed(3)}</span>
            </div>
            <div className="bg-slate-950 p-3 rounded-lg border border-slate-800">
              <span className="text-slate-400 block text-[10px]">Eye Aspect Ratio (EAR)</span>
              <span className="text-purple-300 font-bold text-base">{metrics.earAverage.toFixed(3)}</span>
            </div>
            <div className="bg-slate-950 p-3 rounded-lg border border-slate-800">
              <span className="text-slate-400 block text-[10px]">Brow Height Ratio</span>
              <span className="text-emerald-300 font-bold text-base">{metrics.browDistanceRatio.toFixed(3)}</span>
            </div>
            <div className="bg-slate-950 p-3 rounded-lg border border-slate-800">
              <span className="text-slate-400 block text-[10px]">3D Head Yaw Angle</span>
              <span className="text-amber-300 font-bold text-base">{metrics.headPose.yaw}°</span>
            </div>
          </div>
        </div>

      </div>

    </div>
  );
};
