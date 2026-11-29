/**
 * KayBiT_Biometric2 - Biometric Journal Component
 * Enables students to inspect saved IndexedDB sessions, auto-detect biometric spikes,
 * click timeline points/spikes, and persist time-stamped text annotations in IndexedDB.
 */

import React, { useState, useMemo, useEffect } from 'react';
import { RecordedFrameData, BiometricMetrics } from '../types/biometrics';
import {
  StoredResearchSession,
  JournalAnnotation,
  JournalMetricKey,
  addJournalAnnotationToDb,
  updateJournalAnnotationInDb,
  deleteJournalAnnotationFromDb,
  saveSessionToDb,
} from '../utils/sessionDb';
import { downloadFile } from '../utils/exportUtils';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
  ReferenceDot,
} from 'recharts';
import {
  BookOpen,
  Zap,
  Clock,
  Plus,
  Trash2,
  Edit,
  Check,
  X,
  Download,
  FileText,
  Sparkles,
  AlertTriangle,
  TrendingUp,
  Search,
  User,
  Bookmark,
} from 'lucide-react';

interface BiometricJournalSectionProps {
  savedSessions: StoredResearchSession[];
  selectedSessionId: string;
  onSelectSessionId: (id: string) => void;
  onSessionsChanged: () => Promise<void>;
  onNotify: (notification: { type: 'success' | 'error'; message: string }) => void;
}

interface MetricConfig {
  key: JournalMetricKey;
  label: string;
  shortLabel: string;
  color: string;
  unit: string;
  formatVal: (v: number) => string;
  extract: (m: BiometricMetrics) => number;
}

const JOURNAL_METRICS: MetricConfig[] = [
  {
    key: 'frustration',
    label: 'Frustration Index',
    shortLabel: 'Frustration',
    color: '#f43f5e',
    unit: '',
    formatVal: v => `${(v * 100).toFixed(1)}%`,
    extract: m => Number((m.frustration ?? 0).toFixed(3)),
  },
  {
    key: 'valence',
    label: 'Affective Valence',
    shortLabel: 'Valence',
    color: '#06b6d4',
    unit: '',
    formatVal: v => (v >= 0 ? `+${v.toFixed(3)}` : v.toFixed(3)),
    extract: m => Number((m.valence ?? 0).toFixed(3)),
  },
  {
    key: 'engagement',
    label: 'Cognitive Engagement',
    shortLabel: 'Engagement',
    color: '#a855f7',
    unit: '',
    formatVal: v => `${(v * 100).toFixed(1)}%`,
    extract: m => Number((m.engagement ?? 0).toFixed(3)),
  },
  {
    key: 'confusion',
    label: 'Confusion Index',
    shortLabel: 'Confusion',
    color: '#f59e0b',
    unit: '',
    formatVal: v => `${(v * 100).toFixed(1)}%`,
    extract: m => Number((m.confusion ?? 0).toFixed(3)),
  },
  {
    key: 'earAverage',
    label: 'Eye Aspect Ratio (EAR)',
    shortLabel: 'EAR',
    color: '#10b981',
    unit: '',
    formatVal: v => v.toFixed(3),
    extract: m => Number((m.earAverage ?? 0).toFixed(3)),
  },
  {
    key: 'mar',
    label: 'Mouth Aspect Ratio (MAR)',
    shortLabel: 'MAR',
    color: '#38bdf8',
    unit: '',
    formatVal: v => v.toFixed(3),
    extract: m => Number((m.mar ?? 0).toFixed(3)),
  },
  {
    key: 'au04',
    label: 'FACS AU04 (Brow Lowerer)',
    shortLabel: 'AU04',
    color: '#fb7185',
    unit: '',
    formatVal: v => v.toFixed(3),
    extract: m => Number((m.actionUnits?.AU04_BrowLowerer ?? 0).toFixed(3)),
  },
  {
    key: 'au12',
    label: 'FACS AU12 (Lip Corner Puller)',
    shortLabel: 'AU12',
    color: '#4ade80',
    unit: '',
    formatVal: v => v.toFixed(3),
    extract: m => Number((m.actionUnits?.AU12_LipCornerPuller ?? 0).toFixed(3)),
  },
];

interface DetectedSpike {
  id: string;
  frameIndex: number;
  frameId: number;
  relativeTimeSec: number;
  timestampIso: string;
  metricKey: JournalMetricKey;
  metricLabel: string;
  metricValue: number;
  formattedValue: string;
  spikeType: 'peak' | 'drop' | 'threshold';
  magnitudeLabel: string;
}

const OBSERVATION_TEMPLATES = [
  'Task difficulty increased; visible brow furrow',
  'Temporary cognitive overload / hesitation',
  'Sustained attention peak during stimulus',
  'Micro-blink fatigue or ocular dip observed',
  'Verbal response / reading mouth movement',
  'Recovery smile after completing task item',
];

function buildSampleSessionFrames(): RecordedFrameData[] {
  const baseTime = Date.now() - 18000;
  const totalFrames = 60;
  const frames: RecordedFrameData[] = [];

  for (let i = 0; i < totalFrames; i++) {
    const t = baseTime + i * 300;
    let valence = 0.15 + Math.sin(i * 0.15) * 0.08;
    let engagement = 0.72 + Math.cos(i * 0.12) * 0.06;
    let frustration = 0.12;
    let confusion = 0.14;
    let ear = 0.285 + Math.sin(i * 0.3) * 0.01;
    let mar = 0.12;
    let au04 = 0.08;
    let au12 = 0.15;
    let emotion: BiometricMetrics['dominantEmotion'] = 'Focused';

    // Spike 1: Frames 14-18 -> Frustration & AU04 peak (cognitive stressor)
    if (i >= 13 && i <= 19) {
      const intensity = 1 - Math.abs(i - 16) / 4;
      frustration = 0.25 + intensity * 0.58;
      au04 = 0.2 + intensity * 0.65;
      valence = -0.15 - intensity * 0.55;
      confusion = 0.3 + intensity * 0.35;
      emotion = 'Frustrated';
    }

    // Spike 2: Frames 29-33 -> Blink fatigue / EAR drop
    if (i >= 29 && i <= 33) {
      const dip = 1 - Math.abs(i - 31) / 3;
      ear = 0.28 - dip * 0.13;
      engagement = 0.68 - dip * 0.32;
      emotion = 'Neutral';
    }

    // Spike 3: Frames 44-50 -> Positive relief / AU12 Smile & MAR speech burst
    if (i >= 44 && i <= 50) {
      const joy = 1 - Math.abs(i - 47) / 4;
      valence = 0.2 + joy * 0.68;
      au12 = 0.2 + joy * 0.72;
      mar = 0.15 + joy * 0.32;
      engagement = 0.78 + joy * 0.18;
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
          AU02_OuterBrowRaiser: 0.10,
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
        arousal: Number((0.35 + frustration * 0.4).toFixed(3)),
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

export const BiometricJournalSection: React.FC<BiometricJournalSectionProps> = ({
  savedSessions,
  selectedSessionId,
  onSelectSessionId,
  onSessionsChanged,
  onNotify,
}) => {
  const [activeMetricKey, setActiveMetricKey] = useState<JournalMetricKey>('frustration');
  const [selectedFrameIndex, setSelectedFrameIndex] = useState<number>(0);
  const [selectedSpikeType, setSelectedSpikeType] = useState<'peak' | 'drop' | 'threshold' | 'manual'>('manual');
  const [selectedMagnitude, setSelectedMagnitude] = useState<string>('');
  const [noteInput, setNoteInput] = useState<string>('');
  const [authorInput, setAuthorInput] = useState<string>('');
  const [isSavingAnnotation, setIsSavingAnnotation] = useState<boolean>(false);
  const [isGeneratingSample, setIsGeneratingSample] = useState<boolean>(false);
  const [journalSearch, setJournalSearch] = useState<string>('');
  const [editingAnnotationId, setEditingAnnotationId] = useState<string | null>(null);
  const [editingNoteText, setEditingNoteText] = useState<string>('');

  // Resolve active session from IndexedDB sessions list
  const activeSession = useMemo(() => {
    if (savedSessions.length === 0) return null;
    return savedSessions.find(s => s.id === selectedSessionId) || savedSessions[0];
  }, [savedSessions, selectedSessionId]);

  const activeMetricConfig = useMemo(
    () => JOURNAL_METRICS.find(m => m.key === activeMetricKey) || JOURNAL_METRICS[0],
    [activeMetricKey]
  );

  // Reset frame index when switching sessions
  useEffect(() => {
    setSelectedFrameIndex(0);
    setSelectedSpikeType('manual');
    setSelectedMagnitude('');
  }, [activeSession?.id]);

  // Build chart data for selected session
  const chartData = useMemo(() => {
    if (!activeSession || !activeSession.frames.length) return [];
    const baseMs = activeSession.frames[0].timestamp;
    return activeSession.frames.map((frame, idx) => {
      const relSec = Number(((frame.timestamp - baseMs) / 1000).toFixed(2));
      return {
        idx,
        frameId: frame.frameId,
        relativeTimeSec: relSec,
        timeLabel: `+${relSec.toFixed(1)}s`,
        timestampIso: frame.timestampIso,
        value: activeMetricConfig.extract(frame.metrics),
        emotion: frame.metrics.dominantEmotion,
      };
    });
  }, [activeSession, activeMetricConfig]);

  // Auto-detect significant biometric spikes across all metrics in the active session
  const detectedSpikes = useMemo<DetectedSpike[]>(() => {
    if (!activeSession || activeSession.frames.length < 3) return [];
    const frames = activeSession.frames;
    const baseMs = frames[0].timestamp;
    const spikes: DetectedSpike[] = [];

    JOURNAL_METRICS.forEach(metricCfg => {
      const values = frames.map(f => metricCfg.extract(f.metrics));
      const mean = values.reduce((acc, v) => acc + v, 0) / values.length;
      const variance = values.reduce((acc, v) => acc + Math.pow(v - mean, 2), 0) / values.length;
      const std = Math.sqrt(variance);

      let lastSpikeIdx = -4;
      for (let i = 1; i < values.length - 1; i++) {
        const curr = values[i];
        const prev = values[i - 1];
        const next = values[i + 1];
        const zScore = std > 0.005 ? (curr - mean) / std : 0;

        const isLocalMax = curr >= prev && curr > next;
        const isLocalMin = curr <= prev && curr < next;

        let spikeType: 'peak' | 'drop' | 'threshold' | null = null;
        let magnitudeLabel = '';

        // Clinical threshold checks
        if (metricCfg.key === 'earAverage' && curr < 0.205 && isLocalMin) {
          spikeType = 'threshold';
          magnitudeLabel = 'EAR < 0.20 (Blink/Fatigue)';
        } else if (metricCfg.key === 'mar' && curr > 0.36 && isLocalMax) {
          spikeType = 'threshold';
          magnitudeLabel = 'MAR > 0.36 (Speech/Open)';
        } else if (metricCfg.key === 'frustration' && curr >= 0.45 && isLocalMax) {
          spikeType = 'threshold';
          magnitudeLabel = 'Elevated Stress';
        } else if (isLocalMax && zScore >= 1.25) {
          spikeType = 'peak';
          magnitudeLabel = `+${zScore.toFixed(1)}σ peak`;
        } else if (isLocalMin && zScore <= -1.25) {
          spikeType = 'drop';
          magnitudeLabel = `${zScore.toFixed(1)}σ drop`;
        }

        if (spikeType && i - lastSpikeIdx >= 3) {
          lastSpikeIdx = i;
          const relSec = Number(((frames[i].timestamp - baseMs) / 1000).toFixed(2));
          spikes.push({
            id: `spike_${metricCfg.key}_${i}`,
            frameIndex: i,
            frameId: frames[i].frameId,
            relativeTimeSec: relSec,
            timestampIso: frames[i].timestampIso,
            metricKey: metricCfg.key,
            metricLabel: metricCfg.shortLabel,
            metricValue: curr,
            formattedValue: metricCfg.formatVal(curr),
            spikeType,
            magnitudeLabel,
          });
        }
      }
    });

    return spikes.sort((a, b) => a.frameIndex - b.frameIndex);
  }, [activeSession]);

  const activeMetricSpikes = useMemo(
    () => detectedSpikes.filter(s => s.metricKey === activeMetricKey),
    [detectedSpikes, activeMetricKey]
  );

  // Selected frame details for composer
  const selectedFramePoint = chartData[selectedFrameIndex] || chartData[0] || null;

  const annotations = useMemo(() => {
    const list = activeSession?.annotations || [];
    if (!journalSearch.trim()) return list;
    const q = journalSearch.toLowerCase();
    return list.filter(
      a =>
        a.note.toLowerCase().includes(q) ||
        a.metricLabel.toLowerCase().includes(q) ||
        (a.author && a.author.toLowerCase().includes(q)) ||
        `#${a.frameId}`.includes(q)
    );
  }, [activeSession?.annotations, journalSearch]);

  // Select a detected spike and link it to the annotation composer
  const handleSelectSpike = (spike: DetectedSpike) => {
    setActiveMetricKey(spike.metricKey);
    setSelectedFrameIndex(spike.frameIndex);
    setSelectedSpikeType(spike.spikeType);
    setSelectedMagnitude(spike.magnitudeLabel);
  };

  // Click on chart data point
  const handleChartClick = (state: { activeTooltipIndex?: number | string | null } | null) => {
    if (!state || state.activeTooltipIndex === undefined || state.activeTooltipIndex === null) return;
    const idx = Number(state.activeTooltipIndex);
    if (!Number.isNaN(idx) && chartData[idx]) {
      setSelectedFrameIndex(idx);
      const matchingSpike = activeMetricSpikes.find(s => Math.abs(s.frameIndex - idx) <= 1);
      if (matchingSpike) {
        setSelectedSpikeType(matchingSpike.spikeType);
        setSelectedMagnitude(matchingSpike.magnitudeLabel);
      } else {
        setSelectedSpikeType('manual');
        setSelectedMagnitude('');
      }
    }
  };

  // Save new annotation to IndexedDB
  const handleSaveAnnotation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeSession || !selectedFramePoint || !noteInput.trim()) return;

    setIsSavingAnnotation(true);
    try {
      await addJournalAnnotationToDb(activeSession.id, {
        frameId: selectedFramePoint.frameId,
        relativeTimeSec: selectedFramePoint.relativeTimeSec,
        timestampIso: selectedFramePoint.timestampIso,
        metricKey: activeMetricConfig.key,
        metricLabel: activeMetricConfig.shortLabel,
        metricValue: selectedFramePoint.value,
        spikeType: selectedSpikeType,
        spikeMagnitude: selectedMagnitude || undefined,
        note: noteInput.trim(),
        author: authorInput.trim() || activeSession.researcherName || undefined,
      });

      setNoteInput('');
      setSelectedSpikeType('manual');
      setSelectedMagnitude('');
      await onSessionsChanged();
      onNotify({
        type: 'success',
        message: `Saved journal annotation at Frame #${selectedFramePoint.frameId} (+${selectedFramePoint.relativeTimeSec.toFixed(1)}s) to IndexedDB.`,
      });
    } catch (err) {
      console.error('Failed to save journal annotation:', err);
      onNotify({
        type: 'error',
        message: 'Failed to persist annotation to IndexedDB.',
      });
    } finally {
      setIsSavingAnnotation(false);
    }
  };

  const handleSaveEditedAnnotation = async (annotationId: string) => {
    if (!activeSession || !editingNoteText.trim()) return;
    try {
      await updateJournalAnnotationInDb(activeSession.id, annotationId, editingNoteText.trim());
      setEditingAnnotationId(null);
      setEditingNoteText('');
      await onSessionsChanged();
      onNotify({ type: 'success', message: 'Journal entry updated in IndexedDB.' });
    } catch (err) {
      console.error('Failed to update annotation:', err);
      onNotify({ type: 'error', message: 'Failed to update journal entry.' });
    }
  };

  const handleDeleteAnnotation = async (annotationId: string) => {
    if (!activeSession) return;
    try {
      await deleteJournalAnnotationFromDb(activeSession.id, annotationId);
      await onSessionsChanged();
      onNotify({ type: 'success', message: 'Journal entry deleted from IndexedDB.' });
    } catch (err) {
      console.error('Failed to delete annotation:', err);
      onNotify({ type: 'error', message: 'Failed to delete journal entry.' });
    }
  };

  const handleGenerateSampleTrial = async () => {
    setIsGeneratingSample(true);
    try {
      const sampleFrames = buildSampleSessionFrames();
      const saved = await saveSessionToDb(
        sampleFrames,
        `Cognitive Load N-Back Lab Trial #${savedSessions.length + 1}`,
        'Sample 18s trial with simulated frustration spike, ocular fatigue dip, and recovery smile for Biometric Journal annotation.',
        {
          experimentName: `Cognitive Load N-Back Lab Trial #${savedSessions.length + 1}`,
          researcherName: 'Student Lab Demo',
          subjectId: `SUBJ-0${savedSessions.length + 1}`,
          tags: 'n-back, stress-spike, sample-trial',
          researcherNotes: 'Generated sample trial with realistic biometric spikes for student journaling.',
        }
      );
      await onSessionsChanged();
      onSelectSessionId(saved.id);
      onNotify({
        type: 'success',
        message: `Generated & saved "${saved.experimentName}" (${saved.frameCount} frames) to IndexedDB.`,
      });
    } catch (err) {
      console.error('Failed to create sample trial:', err);
      onNotify({ type: 'error', message: 'Could not generate sample trial.' });
    } finally {
      setIsGeneratingSample(false);
    }
  };

  const handleExportJournalCSV = () => {
    if (!activeSession) return;
    const list = activeSession.annotations || [];
    const header =
      'session_id,experiment_name,frame_id,relative_time_sec,timestamp_iso,metric_key,metric_label,metric_value,spike_type,spike_magnitude,author,observation_note,created_at_iso';
    const rows = list.map(a => {
      const esc = (s: string) => `"${(s || '').replace(/"/g, '""')}"`;
      return [
        esc(activeSession.id),
        esc(activeSession.experimentName || activeSession.title),
        a.frameId,
        a.relativeTimeSec.toFixed(2),
        esc(a.timestampIso),
        esc(a.metricKey),
        esc(a.metricLabel),
        a.metricValue,
        esc(a.spikeType),
        esc(a.spikeMagnitude || ''),
        esc(a.author || ''),
        esc(a.note),
        esc(new Date(a.createdAtMs).toISOString()),
      ].join(',');
    });
    const csv = [header, ...rows].join('\n');
    const safeName = (activeSession.experimentName || activeSession.title).replace(/[^a-zA-Z0-9_-]/g, '_');
    downloadFile(`Biometric_Journal_${safeName}.csv`, csv, 'text/csv');
  };

  const handleExportJournalMarkdown = () => {
    if (!activeSession) return;
    const list = activeSession.annotations || [];
    const lines = [
      `# Biometric Journal: ${activeSession.experimentName || activeSession.title}`,
      ``,
      `- **Session ID:** \`${activeSession.id}\``,
      `- **Subject ID:** ${activeSession.subjectId || 'N/A'}`,
      `- **Researcher:** ${activeSession.researcherName || 'N/A'}`,
      `- **Recorded:** ${new Date(activeSession.createdAtMs).toLocaleString()} (${activeSession.frameCount} frames / ${activeSession.durationSeconds}s)`,
      `- **Dominant Emotion:** ${activeSession.summaryStats.dominantEmotion}`,
      ``,
      `## Time-Stamped Biometric Observations (${list.length})`,
      ``,
      ...list.map(
        (a, i) =>
          `### ${i + 1}. Frame #${a.frameId} (+${a.relativeTimeSec.toFixed(2)}s) — ${a.metricLabel}: ${a.metricValue} (${a.spikeType.toUpperCase()}${a.spikeMagnitude ? ` · ${a.spikeMagnitude}` : ''})\n` +
          `- **Timestamp:** ${a.timestampIso}\n` +
          `- **Author:** ${a.author || 'Student Researcher'}\n` +
          `- **Observation:** ${a.note}\n`
      ),
    ];
    const safeName = (activeSession.experimentName || activeSession.title).replace(/[^a-zA-Z0-9_-]/g, '_');
    downloadFile(`Biometric_Journal_${safeName}.md`, lines.join('\n'), 'text/markdown');
  };

  return (
    <section
      id="biometric-journal-section"
      className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-5"
    >
      {/* Section Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-800 pb-4">
        <div className="flex items-start space-x-3">
          <div className="p-2.5 bg-amber-950/80 border border-amber-800/80 rounded-xl text-amber-400 shrink-0">
            <BookOpen className="w-5 h-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="font-bold text-base text-white">
                Biometric Journal &amp; Spike Annotation Log
              </h3>
              <span className="text-[11px] font-mono text-amber-400">
                IndexedDB Persistent · {(activeSession?.annotations || []).length} Entries
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5 max-w-2xl">
              Link time-stamped field notes to specific biometric spikes in your saved IndexedDB sessions. Click any auto-detected spike or point on the timeline to annotate.
            </p>
          </div>
        </div>

        {/* Session Picker & Export Actions */}
        {savedSessions.length > 0 && activeSession && (
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <select
              value={activeSession.id}
              onChange={e => onSelectSessionId(e.target.value)}
              aria-label="Select saved IndexedDB session for Biometric Journal"
              className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white font-mono focus:outline-none focus:border-amber-500 max-w-xs"
            >
              {savedSessions.map(s => (
                <option key={s.id} value={s.id}>
                  {s.experimentName || s.title} ({(s.annotations || []).length} notes · {s.frameCount}f)
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={handleExportJournalCSV}
              disabled={(activeSession.annotations || []).length === 0}
              className={`px-3 py-2 rounded-xl text-xs font-semibold flex items-center space-x-1.5 transition-all ${
                (activeSession.annotations || []).length > 0
                  ? 'bg-cyan-600 hover:bg-cyan-500 text-white shadow cursor-pointer'
                  : 'bg-slate-800 text-slate-500 border border-slate-700 cursor-not-allowed'
              }`}
              title="Export journal annotations as CSV for Excel or R"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export Journal CSV</span>
            </button>

            <button
              type="button"
              onClick={handleExportJournalMarkdown}
              disabled={(activeSession.annotations || []).length === 0}
              className={`px-3 py-2 rounded-xl text-xs font-medium flex items-center space-x-1.5 transition-all border ${
                (activeSession.annotations || []).length > 0
                  ? 'bg-slate-800 hover:bg-slate-700 text-slate-200 border-slate-700 cursor-pointer'
                  : 'bg-slate-900 text-slate-600 border-slate-800 cursor-not-allowed'
              }`}
              title="Export formatted Markdown lab notes"
            >
              <FileText className="w-3.5 h-3.5" />
              <span>Lab Notes (.md)</span>
            </button>
          </div>
        )}
      </div>

      {/* Empty State when no sessions exist in IndexedDB */}
      {!activeSession ? (
        <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-8 text-center space-y-3">
          <Bookmark className="w-8 h-8 text-amber-400 mx-auto" />
          <h4 className="text-sm font-bold text-white">
            Save a Session to Start Your Biometric Journal
          </h4>
          <p className="text-xs text-slate-400 max-w-lg mx-auto">
            Record a live session above and click <strong>Save to DB</strong>, or generate a sample 60-frame cognitive stress trial directly into IndexedDB to test spike-linked journaling.
          </p>
          <div className="pt-1">
            <button
              type="button"
              onClick={handleGenerateSampleTrial}
              disabled={isGeneratingSample}
              className="px-4 py-2 rounded-xl text-xs font-semibold bg-amber-600 hover:bg-amber-500 text-white transition-all shadow inline-flex items-center space-x-1.5 cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>
                {isGeneratingSample
                  ? 'Generating Trial...'
                  : 'Generate Sample Trial in IndexedDB'}
              </span>
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-5">
          {/* Metric Stream Selector & Auto-Detected Spikes Strip */}
          <div className="space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-300 flex items-center space-x-1.5">
                <TrendingUp className="w-4 h-4 text-cyan-400" />
                <span>Select Biometric Stream &amp; Click Any Point or Spike to Annotate</span>
              </span>

              <div className="flex flex-wrap items-center gap-1 bg-slate-950 p-1 rounded-xl border border-slate-800">
                {JOURNAL_METRICS.map(m => (
                  <button
                    key={m.key}
                    type="button"
                    onClick={() => setActiveMetricKey(m.key)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition-all cursor-pointer ${
                      activeMetricKey === m.key
                        ? 'bg-cyan-600 text-white shadow'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {m.shortLabel}
                  </button>
                ))}
              </div>
            </div>

            {/* Interactive Recharts Timeline with Spike Dots & Annotation Lines */}
            <div className="w-full h-60 bg-slate-950 p-3 rounded-xl border border-slate-800">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData} onClick={handleChartClick}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                  <XAxis dataKey="timeLabel" stroke="#64748b" fontSize={10} minTickGap={20} />
                  <YAxis stroke="#64748b" fontSize={10} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0f172a',
                      borderColor: '#334155',
                      borderRadius: '0.75rem',
                      color: '#f8fafc',
                      fontSize: '12px',
                    }}
                    formatter={(val: number) => [activeMetricConfig.formatVal(val), activeMetricConfig.shortLabel]}
                    labelFormatter={(label, payload) => {
                      const pt = payload?.[0]?.payload;
                      return pt
                        ? `Frame #${pt.frameId} (${label}) · ${pt.emotion}`
                        : String(label);
                    }}
                  />

                  {/* Existing Journal Annotations as Vertical Reference Lines */}
                  {(activeSession.annotations || []).map(ann => {
                    const pt = chartData.find(d => d.frameId === ann.frameId);
                    if (!pt) return null;
                    return (
                      <ReferenceLine
                        key={ann.id}
                        x={pt.timeLabel}
                        stroke="#f59e0b"
                        strokeDasharray="4 3"
                        strokeWidth={1.5}
                      />
                    );
                  })}

                  {/* Active Selected Frame Cursor */}
                  {selectedFramePoint && (
                    <ReferenceLine
                      x={selectedFramePoint.timeLabel}
                      stroke="#ffffff"
                      strokeWidth={1.5}
                    />
                  )}

                  <Line
                    type="monotone"
                    dataKey="value"
                    name={activeMetricConfig.label}
                    stroke={activeMetricConfig.color}
                    strokeWidth={2.2}
                    dot={false}
                    activeDot={{ r: 5, strokeWidth: 2, stroke: '#ffffff' }}
                    isAnimationActive={false}
                  />

                  {/* Detected Spike Markers on Active Metric */}
                  {activeMetricSpikes.map(spike => {
                    const pt = chartData[spike.frameIndex];
                    if (!pt) return null;
                    return (
                      <ReferenceDot
                        key={spike.id}
                        x={pt.timeLabel}
                        y={pt.value}
                        r={5}
                        fill={spike.spikeType === 'drop' ? '#38bdf8' : '#f43f5e'}
                        stroke="#ffffff"
                        strokeWidth={1.5}
                      />
                    );
                  })}
                </LineChart>
              </ResponsiveContainer>
            </div>

            {/* Precision Frame Scrubber */}
            {chartData.length > 1 && (
              <div className="flex items-center gap-3 bg-slate-950 px-3 py-2 rounded-xl border border-slate-800 text-xs font-mono">
                <span className="text-slate-400 shrink-0">Scrub Frame:</span>
                <input
                  type="range"
                  min={0}
                  max={chartData.length - 1}
                  value={selectedFrameIndex}
                  onChange={e => {
                    setSelectedFrameIndex(Number(e.target.value));
                    setSelectedSpikeType('manual');
                    setSelectedMagnitude('');
                  }}
                  className="flex-1 accent-cyan-500 cursor-pointer"
                />
                {selectedFramePoint && (
                  <span className="text-cyan-400 font-bold shrink-0 tabular-nums">
                    #{selectedFramePoint.frameId} ({selectedFramePoint.timeLabel}) ·{' '}
                    {activeMetricConfig.formatVal(selectedFramePoint.value)}
                  </span>
                )}
              </div>
            )}
          </div>

          {/* Detected Biometric Spikes Bar */}
          <div className="bg-slate-950 p-3.5 rounded-xl border border-slate-800 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-200 flex items-center space-x-1.5">
                <Zap className="w-3.5 h-3.5 text-amber-400" />
                <span>Auto-Detected Biometric Spikes ({detectedSpikes.length})</span>
              </span>
              <span className="text-[11px] text-slate-400">
                Click a spike to link it to your journal note
              </span>
            </div>

            {detectedSpikes.length === 0 ? (
              <p className="text-xs text-slate-500">
                No sharp statistical spikes detected in this session. Click any point on the chart or use the scrubber above to annotate manually.
              </p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {detectedSpikes.slice(0, 12).map(spike => {
                  const isTarget =
                    selectedFrameIndex === spike.frameIndex &&
                    activeMetricKey === spike.metricKey;
                  const alreadyAnnotated = (activeSession.annotations || []).some(
                    a => a.frameId === spike.frameId && a.metricKey === spike.metricKey
                  );
                  return (
                    <button
                      key={spike.id}
                      type="button"
                      onClick={() => handleSelectSpike(spike)}
                      className={`px-2.5 py-1.5 rounded-lg text-[11px] font-mono border transition-all flex items-center space-x-1.5 cursor-pointer ${
                        isTarget
                          ? 'bg-amber-600 border-amber-400 text-white shadow'
                          : alreadyAnnotated
                          ? 'bg-emerald-950/60 border-emerald-700/80 text-emerald-300 hover:bg-emerald-900/60'
                          : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-cyan-600'
                      }`}
                    >
                      <AlertTriangle className="w-3 h-3 text-amber-400 shrink-0" />
                      <span>
                        +{spike.relativeTimeSec.toFixed(1)}s · {spike.metricLabel}:{' '}
                        <strong>{spike.formattedValue}</strong> ({spike.magnitudeLabel})
                      </span>
                      {alreadyAnnotated && <Check className="w-3 h-3 text-emerald-400" />}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Two-Column Split: Annotation Composer (Left) & Chronological Journal Log (Right) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Left 5 Cols: Time-Stamped Annotation Composer */}
            <form
              onSubmit={handleSaveAnnotation}
              className="lg:col-span-5 bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-3.5"
            >
              <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
                <h4 className="text-xs font-bold text-white flex items-center space-x-1.5">
                  <Plus className="w-4 h-4 text-emerald-400" />
                  <span>New Time-Stamped Observation</span>
                </h4>
                {selectedFramePoint && (
                  <span className="text-[11px] font-mono text-cyan-400 tabular-nums">
                    Frame #{selectedFramePoint.frameId} · {selectedFramePoint.timeLabel}
                  </span>
                )}
              </div>

              {/* Linked Spike Summary Readout */}
              {selectedFramePoint && (
                <div className="bg-slate-900 p-3 rounded-lg border border-slate-800 text-xs font-mono space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">Linked Metric:</span>
                    <span className="text-amber-400 font-bold">
                      {activeMetricConfig.shortLabel}: {activeMetricConfig.formatVal(selectedFramePoint.value)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">Event Classification:</span>
                    <span className="text-purple-400 capitalize">
                      {selectedSpikeType}
                      {selectedMagnitude ? ` (${selectedMagnitude})` : ''}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">UTC Timestamp:</span>
                    <span className="text-slate-300">
                      {selectedFramePoint.timestampIso.split('T')[1]?.slice(0, 12)}
                    </span>
                  </div>
                </div>
              )}

              {/* Student / Author Name */}
              <div>
                <label className="block text-[11px] font-semibold text-slate-300 mb-1 flex items-center space-x-1">
                  <User className="w-3.5 h-3.5 text-cyan-400" />
                  <span>Student / Researcher Name (Optional)</span>
                </label>
                <input
                  type="text"
                  value={authorInput}
                  onChange={e => setAuthorInput(e.target.value)}
                  placeholder={activeSession.researcherName || 'e.g. Jordan Lee'}
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500"
                />
              </div>

              {/* Observation Textarea */}
              <div>
                <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                  Observation Linked to Biometric Spike *
                </label>
                <textarea
                  required
                  rows={3}
                  value={noteInput}
                  onChange={e => setNoteInput(e.target.value)}
                  placeholder="Describe what happened at this timestamp (e.g., participant furrowed brows during N-Back phase 2, causing AU04 and frustration to spike)..."
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500 resize-none"
                />
              </div>

              {/* Quick Observation Templates */}
              <div className="space-y-1.5">
                <span className="text-[10px] font-mono text-slate-400 block">
                  Quick Lab Note Templates:
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {OBSERVATION_TEMPLATES.map(tpl => (
                    <button
                      key={tpl}
                      type="button"
                      onClick={() => setNoteInput(prev => (prev ? `${prev} ${tpl}` : tpl))}
                      className="px-2 py-1 rounded-md text-[10px] bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 transition-colors cursor-pointer"
                    >
                      + {tpl}
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="submit"
                disabled={isSavingAnnotation || !noteInput.trim() || !selectedFramePoint}
                className={`w-full py-2.5 rounded-xl text-xs font-semibold flex items-center justify-center space-x-1.5 transition-all ${
                  noteInput.trim() && selectedFramePoint
                    ? 'bg-emerald-600 hover:bg-emerald-500 text-white shadow cursor-pointer'
                    : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                }`}
              >
                <Bookmark className="w-3.5 h-3.5" />
                <span>
                  {isSavingAnnotation ? 'Saving to IndexedDB...' : 'Save Time-Stamped Annotation'}
                </span>
              </button>
            </form>

            {/* Right 7 Cols: Saved Biometric Journal Entries */}
            <div className="lg:col-span-7 bg-slate-950 p-4 rounded-xl border border-slate-800 flex flex-col space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-2.5">
                <h4 className="text-xs font-bold text-white flex items-center space-x-1.5">
                  <Clock className="w-4 h-4 text-amber-400" />
                  <span>
                    Saved Journal Annotations ({(activeSession.annotations || []).length})
                  </span>
                </h4>

                <div className="relative w-full sm:w-56">
                  <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={journalSearch}
                    onChange={e => setJournalSearch(e.target.value)}
                    placeholder="Filter journal entries..."
                    className="w-full bg-slate-900 border border-slate-800 rounded-lg pl-8 pr-2.5 py-1 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500"
                  />
                </div>
              </div>

              {annotations.length === 0 ? (
                <div className="flex-1 flex flex-col items-center justify-center py-10 text-center space-y-2">
                  <BookOpen className="w-7 h-7 text-slate-600" />
                  <p className="text-xs font-semibold text-slate-300">
                    No journal annotations for this session yet
                  </p>
                  <p className="text-[11px] text-slate-500 max-w-sm">
                    Select a detected biometric spike above or click a point on the timeline chart, then add your observation on the left.
                  </p>
                </div>
              ) : (
                <div className="space-y-2.5 max-h-96 overflow-y-auto pr-1">
                  {annotations.map((ann: JournalAnnotation) => {
                    const isEditing = editingAnnotationId === ann.id;
                    const frameIdx = activeSession.frames.findIndex(f => f.frameId === ann.frameId);
                    return (
                      <div
                        key={ann.id}
                        className="p-3 rounded-xl bg-slate-900 border border-slate-800 hover:border-slate-700 transition-all space-y-2"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setActiveMetricKey(ann.metricKey);
                              if (frameIdx >= 0) setSelectedFrameIndex(frameIdx);
                            }}
                            className="flex flex-wrap items-center gap-2 text-left text-[11px] font-mono cursor-pointer hover:opacity-85"
                            title="Jump timeline cursor to this annotated frame"
                          >
                            <span className="text-cyan-400 font-bold tabular-nums">
                              +{ann.relativeTimeSec.toFixed(2)}s (Frame #{ann.frameId})
                            </span>
                            <span className="text-slate-600">·</span>
                            <span className="text-amber-400 font-semibold">
                              {ann.metricLabel}: {ann.metricValue}
                            </span>
                            <span className="text-slate-600">·</span>
                            <span className="text-purple-400 capitalize">
                              {ann.spikeType}
                              {ann.spikeMagnitude ? ` (${ann.spikeMagnitude})` : ''}
                            </span>
                          </button>

                          <div className="flex items-center space-x-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingAnnotationId(ann.id);
                                setEditingNoteText(ann.note);
                              }}
                              className="p-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-amber-400 transition-colors cursor-pointer"
                              title="Edit observation"
                            >
                              <Edit className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteAnnotation(ann.id)}
                              className="p-1 rounded-lg bg-slate-800 hover:bg-rose-950 text-slate-400 hover:text-rose-300 transition-colors cursor-pointer"
                              title="Delete annotation"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        {isEditing ? (
                          <div className="space-y-2">
                            <textarea
                              rows={2}
                              value={editingNoteText}
                              onChange={e => setEditingNoteText(e.target.value)}
                              className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-amber-500 resize-none"
                            />
                            <div className="flex items-center justify-end space-x-2">
                              <button
                                type="button"
                                onClick={() => setEditingAnnotationId(null)}
                                className="px-2.5 py-1 rounded-lg text-[11px] bg-slate-800 text-slate-300 hover:bg-slate-700 flex items-center space-x-1"
                              >
                                <X className="w-3 h-3" />
                                <span>Cancel</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => handleSaveEditedAnnotation(ann.id)}
                                className="px-2.5 py-1 rounded-lg text-[11px] bg-amber-600 text-white hover:bg-amber-500 font-semibold flex items-center space-x-1"
                              >
                                <Check className="w-3 h-3" />
                                <span>Save</span>
                              </button>
                            </div>
                          </div>
                        ) : (
                          <p className="text-xs text-slate-200 leading-relaxed">{ann.note}</p>
                        )}

                        <div className="flex items-center justify-between text-[10px] font-mono text-slate-500">
                          <span>{ann.author ? `Author: ${ann.author}` : 'Student Researcher'}</span>
                          <span>UTC: {ann.timestampIso.split('T')[1]?.slice(0, 8)}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
