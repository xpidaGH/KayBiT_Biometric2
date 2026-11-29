/**
 * KayBiT_Biometric2 - Stored IndexedDB Session Trends & Side-by-Side Overlay LineChart
 * Supports both Single Session (Valence & Arousal) and Compare Two Sessions (Overlay) modes
 * directly on the unified Recharts LineChart canvas.
 */

import React, { useMemo } from 'react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ReferenceLine,
} from 'recharts';
import {
  BarChart2,
  GitCompare,
  ArrowRightLeft,
  Download,
  Scale,
  TrendingUp,
} from 'lucide-react';
import { StoredResearchSession } from '../utils/sessionDb';
import { downloadFile, exportComparisonReportToCSV } from '../utils/exportUtils';
import {
  BiometricTrendMetricKey,
  COMPARISON_METRIC_OPTIONS,
  extractComparisonMetricValue,
} from '../data/biometricConfig';

export interface StoredSessionTrendsChartProps {
  savedSessions: StoredResearchSession[];
  mode: 'single' | 'compare';
  onModeChange: (mode: 'single' | 'compare') => void;
  selectedSessionId: string;
  onSelectSessionId: (id: string) => void;
  compareSessionAId: string;
  onCompareSessionAIdChange: (id: string) => void;
  compareSessionBId: string;
  onCompareSessionBIdChange: (id: string) => void;
  compareMetricKey: BiometricTrendMetricKey;
  onCompareMetricKeyChange: (key: BiometricTrendMetricKey) => void;
  compareXAxisMode: 'time' | 'frame';
  onCompareXAxisModeChange: (axis: 'time' | 'frame') => void;
}

export const StoredSessionTrendsChart: React.FC<StoredSessionTrendsChartProps> = ({
  savedSessions,
  mode,
  onModeChange,
  selectedSessionId,
  onSelectSessionId,
  compareSessionAId,
  onCompareSessionAIdChange,
  compareSessionBId,
  onCompareSessionBIdChange,
  compareMetricKey,
  onCompareMetricKeyChange,
  compareXAxisMode,
  onCompareXAxisModeChange,
}) => {
  const selectedSession = useMemo(() => {
    if (savedSessions.length === 0) return null;
    return savedSessions.find(s => s.id === selectedSessionId) || savedSessions[0];
  }, [savedSessions, selectedSessionId]);

  const sessionA = useMemo(() => {
    if (savedSessions.length === 0) return null;
    return savedSessions.find(s => s.id === compareSessionAId) || savedSessions[0];
  }, [savedSessions, compareSessionAId]);

  const sessionB = useMemo(() => {
    if (savedSessions.length === 0) return null;
    return (
      savedSessions.find(s => s.id === compareSessionBId) ||
      savedSessions[1] ||
      savedSessions[0]
    );
  }, [savedSessions, compareSessionBId]);

  const singleSessionData = useMemo(() => {
    if (!selectedSession || !selectedSession.frames?.length) return [];
    const baseMs = selectedSession.frames[0].timestamp;
    return selectedSession.frames.map((frame, index) => {
      const elapsedSec = Math.max(0, (frame.timestamp - baseMs) / 1000);
      return {
        frameId: frame.frameId || index + 1,
        timeLabel: `+${elapsedSec.toFixed(1)}s`,
        timeIso: frame.timestampIso
          ? frame.timestampIso.split('T')[1]?.slice(0, 8) || `+${elapsedSec.toFixed(1)}s`
          : `+${elapsedSec.toFixed(1)}s`,
        valence: Number((frame.metrics?.valence ?? 0).toFixed(3)),
        arousal: Number((frame.metrics?.arousal ?? 0).toFixed(3)),
        emotion: frame.metrics?.dominantEmotion || 'Neutral',
      };
    });
  }, [selectedSession]);

  const singleStats = useMemo(() => {
    if (singleSessionData.length === 0) {
      return { avgValence: 0, avgArousal: 0, peakArousal: 0 };
    }
    let valSum = 0;
    let aroSum = 0;
    let maxAro = 0;
    singleSessionData.forEach(pt => {
      valSum += pt.valence;
      aroSum += pt.arousal;
      if (pt.arousal > maxAro) maxAro = pt.arousal;
    });
    const len = singleSessionData.length;
    return {
      avgValence: Number((valSum / len).toFixed(3)),
      avgArousal: Number((aroSum / len).toFixed(3)),
      peakArousal: Number(maxAro.toFixed(3)),
    };
  }, [singleSessionData]);

  const comparisonData = useMemo(() => {
    if (!sessionA && !sessionB) return [];
    const framesA = sessionA?.frames || [];
    const framesB = sessionB?.frames || [];
    const maxLen = Math.max(framesA.length, framesB.length);
    const baseA = framesA[0]?.timestamp || 0;
    const baseB = framesB[0]?.timestamp || 0;

    const points = [];
    for (let i = 0; i < maxLen; i++) {
      const fA = framesA[i];
      const fB = framesB[i];

      let secLabel = `+${(i * 0.1).toFixed(1)}s`;
      if (fA && baseA) {
        secLabel = `+${Math.max(0, (fA.timestamp - baseA) / 1000).toFixed(1)}s`;
      } else if (fB && baseB) {
        secLabel = `+${Math.max(0, (fB.timestamp - baseB) / 1000).toFixed(1)}s`;
      }

      if (compareMetricKey === 'valence_arousal') {
        points.push({
          frameIdx: i + 1,
          timeLabel: compareXAxisMode === 'time' ? secLabel : `#${i + 1}`,
          valenceA: extractComparisonMetricValue(fA, 'valence'),
          valenceB: extractComparisonMetricValue(fB, 'valence'),
          arousalA: extractComparisonMetricValue(fA, 'arousal'),
          arousalB: extractComparisonMetricValue(fB, 'arousal'),
        });
      } else {
        points.push({
          frameIdx: i + 1,
          timeLabel: compareXAxisMode === 'time' ? secLabel : `#${i + 1}`,
          valA: extractComparisonMetricValue(fA, compareMetricKey),
          valB: extractComparisonMetricValue(fB, compareMetricKey),
        });
      }
    }
    return points;
  }, [sessionA, sessionB, compareMetricKey, compareXAxisMode]);

  const handleSwapSessions = () => {
    const prevA = sessionA?.id || compareSessionAId;
    const prevB = sessionB?.id || compareSessionBId;
    onCompareSessionAIdChange(prevB);
    onCompareSessionBIdChange(prevA);
  };

  const handleExportComparison = () => {
    if (!sessionA || !sessionB) return;
    const csv = exportComparisonReportToCSV(sessionA, sessionB);
    downloadFile(
      `Trial_Comparison_${sessionA.id.slice(-5)}_vs_${sessionB.id.slice(-5)}.csv`,
      csv,
      'text/csv'
    );
  };

  const isSignedDomain = compareMetricKey === 'valence_arousal' || compareMetricKey === 'valence';
  const sessionALabel = sessionA ? sessionA.experimentName || sessionA.title : 'Session A';
  const sessionBLabel = sessionB ? sessionB.experimentName || sessionB.title : 'Session B';
  const activeMetricLabel =
    COMPARISON_METRIC_OPTIONS.find(m => m.key === compareMetricKey)?.label || 'Valence + Arousal';

  return (
    <div
      id="stored-session-trends-chart"
      className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-4"
    >
      {/* Header & Mode Switcher */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4 border-b border-slate-800 pb-4">
        <div className="flex items-start space-x-3">
          <div className="p-2.5 bg-cyan-950/80 border border-cyan-800/80 rounded-xl text-cyan-400 shrink-0">
            {mode === 'compare' ? (
              <GitCompare className="w-5 h-5" />
            ) : (
              <BarChart2 className="w-5 h-5" />
            )}
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="font-bold text-sm text-white">
                {mode === 'compare'
                  ? 'Session Comparison Overlay: Side-by-Side LineChart'
                  : 'Stored Session Trends: Valence & Arousal Over Time'}
              </h3>
              <span className="text-[11px] font-mono text-cyan-400">
                IndexedDB Source
              </span>
            </div>
            <p className="text-[11px] text-slate-400 mt-0.5">
              {mode === 'compare'
                ? 'Overlay two saved IndexedDB sessions directly on the LineChart to compare behavioral waveforms, FACS action units, and statistical deltas.'
                : 'Plots affective valence (-1.0 to +1.0) and physiological arousal (0.0 to 1.0) over elapsed session time from frames persisted in IndexedDB.'}
            </p>
          </div>
        </div>

        {/* Mode Toggle + Quick Actions */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div className="bg-slate-950 p-1 rounded-xl border border-slate-800 flex items-center gap-1 text-xs">
            <button
              type="button"
              onClick={() => onModeChange('single')}
              className={`px-3 py-1.5 rounded-lg font-medium transition-all flex items-center space-x-1.5 cursor-pointer ${
                mode === 'single'
                  ? 'bg-cyan-600 text-white shadow'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <TrendingUp className="w-3.5 h-3.5" />
              <span>Single Session</span>
            </button>
            <button
              type="button"
              onClick={() => onModeChange('compare')}
              disabled={savedSessions.length === 0}
              className={`px-3 py-1.5 rounded-lg font-medium transition-all flex items-center space-x-1.5 ${
                savedSessions.length === 0
                  ? 'text-slate-600 cursor-not-allowed'
                  : mode === 'compare'
                  ? 'bg-purple-600 text-white shadow cursor-pointer'
                  : 'text-slate-400 hover:text-slate-200 cursor-pointer'
              }`}
            >
              <GitCompare className="w-3.5 h-3.5" />
              <span>Compare Two Sessions (Overlay)</span>
            </button>
          </div>

          {mode === 'compare' && sessionA && sessionB && (
            <button
              type="button"
              onClick={handleExportComparison}
              className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-purple-600 hover:bg-purple-500 text-white transition-all shadow flex items-center space-x-1.5 cursor-pointer"
              title="Export aligned comparison report and statistical deltas to CSV"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export Comparison CSV</span>
            </button>
          )}
        </div>
      </div>

      {/* Single Mode Controls */}
      {mode === 'single' && savedSessions.length > 0 && selectedSession && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <select
            value={selectedSession.id}
            onChange={e => onSelectSessionId(e.target.value)}
            aria-label="Select IndexedDB session for Valence and Arousal trend chart"
            className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white font-mono focus:outline-none focus:border-cyan-500 max-w-sm"
          >
            {savedSessions.map(s => (
              <option key={s.id} value={s.id}>
                {s.experimentName || s.title} ({s.frameCount}f · {s.durationSeconds}s)
              </option>
            ))}
          </select>

          <div className="flex flex-wrap items-center gap-2 font-mono text-[11px]">
            <span className="px-2.5 py-1 rounded-lg bg-cyan-950/60 border border-cyan-800/60 text-cyan-300 tabular-nums">
              Avg Valence: {singleStats.avgValence >= 0 ? `+${singleStats.avgValence}` : singleStats.avgValence}
            </span>
            <span className="px-2.5 py-1 rounded-lg bg-amber-950/60 border border-amber-800/60 text-amber-300 tabular-nums">
              Avg Arousal: {singleStats.avgArousal}
            </span>
            <span className="px-2.5 py-1 rounded-lg bg-slate-950 border border-slate-800 text-slate-300 tabular-nums">
              Peak Arousal: {singleStats.peakArousal}
            </span>
          </div>
        </div>
      )}

      {/* Compare Mode Controls: Session A / B Selectors, Metric Pills & X-Axis Toggle */}
      {mode === 'compare' && savedSessions.length > 0 && (
        <div className="space-y-3">
          <div className="bg-slate-950 p-3.5 rounded-xl border border-slate-800 grid grid-cols-1 md:grid-cols-11 gap-3 items-center">
            <div className="md:col-span-5 space-y-1">
              <label className="text-xs font-bold text-cyan-400 flex items-center space-x-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-cyan-500" />
                <span>Session A (Solid Line)</span>
              </label>
              <select
                value={sessionA?.id || ''}
                onChange={e => onCompareSessionAIdChange(e.target.value)}
                aria-label="Select Session A for overlay comparison"
                className="w-full bg-slate-900 border border-cyan-800/80 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-400 font-mono"
              >
                {savedSessions.map(s => (
                  <option key={`cmp_a_${s.id}`} value={s.id}>
                    {s.experimentName || s.title} {s.subjectId ? `[Subj: ${s.subjectId}]` : ''} ({s.frameCount}f / {s.durationSeconds}s)
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-1 text-center pt-2 md:pt-4">
              <button
                type="button"
                onClick={handleSwapSessions}
                className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700 transition-all shadow cursor-pointer"
                title="Swap Session A and Session B"
              >
                <ArrowRightLeft className="w-4 h-4 mx-auto" />
              </button>
            </div>

            <div className="md:col-span-5 space-y-1">
              <label className="text-xs font-bold text-amber-400 flex items-center space-x-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
                <span>Session B (Dashed Line)</span>
              </label>
              <select
                value={sessionB?.id || ''}
                onChange={e => onCompareSessionBIdChange(e.target.value)}
                aria-label="Select Session B for overlay comparison"
                className="w-full bg-slate-900 border border-amber-800/80 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-400 font-mono"
              >
                {savedSessions.map(s => (
                  <option key={`cmp_b_${s.id}`} value={s.id}>
                    {s.experimentName || s.title} {s.subjectId ? `[Subj: ${s.subjectId}]` : ''} ({s.frameCount}f / {s.durationSeconds}s)
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Metric Picker & X-Axis Alignment */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2">
            <div className="bg-slate-950 p-1 rounded-xl border border-slate-800 flex flex-wrap items-center gap-1 text-[11px]">
              {COMPARISON_METRIC_OPTIONS.map(opt => (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => onCompareMetricKeyChange(opt.key)}
                  className={`px-2.5 py-1 rounded-lg font-medium transition-all cursor-pointer ${
                    compareMetricKey === opt.key
                      ? 'bg-purple-600 text-white shadow'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <div className="bg-slate-950 p-1 rounded-xl border border-slate-800 flex items-center space-x-1 text-[11px] font-mono self-start lg:self-auto shrink-0">
              <button
                type="button"
                onClick={() => onCompareXAxisModeChange('time')}
                className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer ${
                  compareXAxisMode === 'time' ? 'bg-slate-800 text-white' : 'text-slate-500 hover:text-slate-300'
                }`}
              >
                Seconds
              </button>
              <button
                type="button"
                onClick={() => onCompareXAxisModeChange('frame')}
                className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer ${
                  compareXAxisMode === 'frame' ? 'bg-slate-800 text-white' : 'text-slate-500 hover:text-slate-300'
                }`}
              >
                Frames
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Unified Recharts LineChart Canvas */}
      <div className="w-full h-72 bg-slate-950 p-3 rounded-xl border border-slate-800">
        {savedSessions.length === 0 ? (
          <div className="w-full h-full flex flex-col items-center justify-center text-center px-4 space-y-1.5">
            <TrendingUp className="w-7 h-7 text-slate-600" />
            <p className="text-xs font-semibold text-slate-300">
              No Saved IndexedDB Session Selected
            </p>
            <p className="text-[11px] text-slate-500 max-w-md">
              Record a session and save it to IndexedDB (or generate a sample trial in the Biometric Journal below) to visualize stored Valence and Arousal trends or compare two sessions side-by-side.
            </p>
          </div>
        ) : mode === 'single' ? (
          singleSessionData.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={singleSessionData} margin={{ top: 10, right: 16, left: -12, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                <XAxis
                  dataKey="timeLabel"
                  stroke="#64748b"
                  fontSize={10}
                  tickLine={false}
                  minTickGap={24}
                />
                <YAxis
                  domain={[-1, 1]}
                  stroke="#64748b"
                  fontSize={10}
                  tickLine={false}
                  ticks={[-1, -0.5, 0, 0.5, 1]}
                />
                <ReferenceLine y={0} stroke="#334155" strokeDasharray="4 4" />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    borderColor: '#334155',
                    borderRadius: '0.75rem',
                    color: '#f8fafc',
                    fontSize: '12px',
                    boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.5)',
                  }}
                  labelFormatter={(label, payload) => {
                    const pt = payload?.[0]?.payload;
                    return pt
                      ? `Frame #${pt.frameId} (${label} · ${pt.timeIso}) — ${pt.emotion}`
                      : String(label);
                  }}
                />
                <Legend
                  verticalAlign="top"
                  align="right"
                  wrapperStyle={{ fontSize: '11px', paddingBottom: '8px' }}
                />
                <Line
                  type="monotone"
                  dataKey="valence"
                  name="Valence (-1.0 to +1.0)"
                  stroke="#06b6d4"
                  strokeWidth={2.5}
                  dot={false}
                  activeDot={{ r: 4, stroke: '#ffffff', strokeWidth: 1.5 }}
                />
                <Line
                  type="monotone"
                  dataKey="arousal"
                  name="Arousal (0.0 to 1.0)"
                  stroke="#f59e0b"
                  strokeWidth={2.5}
                  dot={false}
                  activeDot={{ r: 4, stroke: '#ffffff', strokeWidth: 1.5 }}
                />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <div className="w-full h-full flex items-center justify-center text-slate-500 text-xs">
              Selected session contains no frame telemetry.
            </div>
          )
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={comparisonData} margin={{ top: 10, right: 16, left: -12, bottom: 4 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
              <XAxis
                dataKey="timeLabel"
                stroke="#64748b"
                fontSize={10}
                tickLine={false}
                minTickGap={24}
              />
              <YAxis
                domain={isSignedDomain ? [-1, 1] : ['auto', 'auto']}
                stroke="#64748b"
                fontSize={10}
                tickLine={false}
                ticks={isSignedDomain ? [-1, -0.5, 0, 0.5, 1] : undefined}
              />
              {isSignedDomain && <ReferenceLine y={0} stroke="#334155" strokeDasharray="4 4" />}
              <Tooltip
                contentStyle={{
                  backgroundColor: '#0f172a',
                  borderColor: '#334155',
                  borderRadius: '0.75rem',
                  color: '#f8fafc',
                  fontSize: '12px',
                  boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.5)',
                }}
                labelFormatter={(label, payload) => {
                  const pt = payload?.[0]?.payload;
                  return pt
                    ? `Aligned Frame #${pt.frameIdx} (${label}) · ${activeMetricLabel}`
                    : String(label);
                }}
              />
              <Legend
                verticalAlign="top"
                align="right"
                wrapperStyle={{ fontSize: '11px', paddingBottom: '8px' }}
              />
              {compareMetricKey === 'valence_arousal' ? (
                <>
                  <Line
                    type="monotone"
                    dataKey="valenceA"
                    name={`A (${sessionALabel}) · Valence`}
                    stroke="#06b6d4"
                    strokeWidth={2.5}
                    dot={false}
                    connectNulls
                  />
                  <Line
                    type="monotone"
                    dataKey="arousalA"
                    name={`A (${sessionALabel}) · Arousal`}
                    stroke="#38bdf8"
                    strokeWidth={1.8}
                    dot={false}
                    connectNulls
                  />
                  <Line
                    type="monotone"
                    dataKey="valenceB"
                    name={`B (${sessionBLabel}) · Valence`}
                    stroke="#f59e0b"
                    strokeWidth={2.5}
                    strokeDasharray="6 3"
                    dot={false}
                    connectNulls
                  />
                  <Line
                    type="monotone"
                    dataKey="arousalB"
                    name={`B (${sessionBLabel}) · Arousal`}
                    stroke="#fb7185"
                    strokeWidth={1.8}
                    strokeDasharray="4 3"
                    dot={false}
                    connectNulls
                  />
                </>
              ) : (
                <>
                  <Line
                    type="monotone"
                    dataKey="valA"
                    name={`Session A: ${sessionALabel}`}
                    stroke="#06b6d4"
                    strokeWidth={2.5}
                    dot={false}
                    connectNulls
                  />
                  <Line
                    type="monotone"
                    dataKey="valB"
                    name={`Session B: ${sessionBLabel}`}
                    stroke="#f59e0b"
                    strokeWidth={2.5}
                    strokeDasharray="6 3"
                    dot={false}
                    connectNulls
                  />
                </>
              )}
            </LineChart>
          </ResponsiveContainer>
        )}
      </div>

      {/* Side-by-Side Behavioral Summary & Statistical Delta Cards (Compare Mode) */}
      {mode === 'compare' && sessionA && sessionB && (
        <div className="space-y-3 pt-1">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-bold text-slate-200 flex items-center space-x-1.5">
              <Scale className="w-4 h-4 text-purple-400" />
              <span>Side-by-Side Behavioral Summary &amp; Statistical Deltas</span>
            </h4>
            <span className="text-[11px] font-mono text-slate-500">
              {comparisonData.length} synchronized points
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Session A Card */}
            <div className="bg-slate-950 p-4 rounded-xl border border-cyan-800/80 space-y-2.5 font-mono text-xs">
              <div className="border-b border-cyan-900/60 pb-2">
                <span className="text-[10px] text-cyan-400 font-bold uppercase tracking-wider block">
                  Session A (Solid)
                </span>
                <h5 className="font-bold text-sm text-white truncate">{sessionALabel}</h5>
                <p className="text-[10px] text-slate-400 truncate">
                  {sessionA.frameCount} frames ({sessionA.durationSeconds}s)
                </p>
              </div>
              <div className="space-y-1 text-[11px]">
                <div className="flex justify-between">
                  <span className="text-slate-500">Dominant Emotion:</span>
                  <span className="font-bold text-purple-300">{sessionA.summaryStats.dominantEmotion}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Avg Valence:</span>
                  <span className="font-bold text-cyan-400">
                    {sessionA.summaryStats.avgValence >= 0
                      ? `+${sessionA.summaryStats.avgValence}`
                      : sessionA.summaryStats.avgValence}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Avg Engagement:</span>
                  <span className="font-bold text-purple-400">
                    {(sessionA.summaryStats.avgEngagement * 100).toFixed(1)}%
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Avg EAR / MAR:</span>
                  <span className="text-emerald-400">
                    {sessionA.summaryStats.avgEar} / {sessionA.summaryStats.avgMar}
                  </span>
                </div>
              </div>
            </div>

            {/* Statistical Delta Card */}
            <div className="bg-slate-950 p-4 rounded-xl border border-purple-800/80 space-y-2.5 font-mono text-xs flex flex-col justify-between">
              <div className="space-y-2">
                <div className="border-b border-purple-900/60 pb-2">
                  <span className="text-[10px] text-purple-400 font-bold uppercase tracking-wider block">
                    Behavioral Delta (Δ = B − A)
                  </span>
                  <h5 className="font-bold text-sm text-white">Statistical Variance</h5>
                </div>

                {(() => {
                  const deltaVal = sessionB.summaryStats.avgValence - sessionA.summaryStats.avgValence;
                  const deltaEng =
                    (sessionB.summaryStats.avgEngagement - sessionA.summaryStats.avgEngagement) * 100;
                  return (
                    <div className="space-y-1.5 text-[11px]">
                      <div className="flex items-center justify-between bg-slate-900 p-2 rounded-lg border border-slate-800">
                        <span className="text-slate-400">Δ Valence:</span>
                        <span className={`font-bold ${deltaVal >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                          {deltaVal >= 0 ? `+${deltaVal.toFixed(3)}` : deltaVal.toFixed(3)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between bg-slate-900 p-2 rounded-lg border border-slate-800">
                        <span className="text-slate-400">Δ Engagement:</span>
                        <span className={`font-bold ${deltaEng >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                          {deltaEng >= 0 ? `+${deltaEng.toFixed(1)}%` : `${deltaEng.toFixed(1)}%`}
                        </span>
                      </div>
                      <div className="flex items-center justify-between bg-slate-900 p-2 rounded-lg border border-slate-800">
                        <span className="text-slate-400">Emotion Shift:</span>
                        <span className="font-bold text-slate-200">
                          <span className="text-cyan-400">{sessionA.summaryStats.dominantEmotion}</span>
                          {' → '}
                          <span className="text-amber-400">{sessionB.summaryStats.dominantEmotion}</span>
                        </span>
                      </div>
                    </div>
                  );
                })()}
              </div>

              <div className="p-2 rounded-lg bg-purple-950/40 border border-purple-800/60 text-[11px] text-purple-200 font-sans">
                {sessionA.id === sessionB.id
                  ? 'Select two distinct sessions to contrast baseline vs task-loaded affective dynamics.'
                  : sessionB.summaryStats.avgEngagement >= sessionA.summaryStats.avgEngagement
                  ? `Session B shows +${((sessionB.summaryStats.avgEngagement - sessionA.summaryStats.avgEngagement) * 100).toFixed(1)}% higher engagement than Session A.`
                  : `Session A shows +${((sessionA.summaryStats.avgEngagement - sessionB.summaryStats.avgEngagement) * 100).toFixed(1)}% higher engagement than Session B.`}
              </div>
            </div>

            {/* Session B Card */}
            <div className="bg-slate-950 p-4 rounded-xl border border-amber-800/80 space-y-2.5 font-mono text-xs">
              <div className="border-b border-amber-900/60 pb-2">
                <span className="text-[10px] text-amber-400 font-bold uppercase tracking-wider block">
                  Session B (Dashed)
                </span>
                <h5 className="font-bold text-sm text-white truncate">{sessionBLabel}</h5>
                <p className="text-[10px] text-slate-400 truncate">
                  {sessionB.frameCount} frames ({sessionB.durationSeconds}s)
                </p>
              </div>
              <div className="space-y-1 text-[11px]">
                <div className="flex justify-between">
                  <span className="text-slate-500">Dominant Emotion:</span>
                  <span className="font-bold text-amber-300">{sessionB.summaryStats.dominantEmotion}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Avg Valence:</span>
                  <span className="font-bold text-cyan-400">
                    {sessionB.summaryStats.avgValence >= 0
                      ? `+${sessionB.summaryStats.avgValence}`
                      : sessionB.summaryStats.avgValence}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Avg Engagement:</span>
                  <span className="font-bold text-purple-400">
                    {(sessionB.summaryStats.avgEngagement * 100).toFixed(1)}%
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Avg EAR / MAR:</span>
                  <span className="text-emerald-400">
                    {sessionB.summaryStats.avgEar} / {sessionB.summaryStats.avgMar}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
