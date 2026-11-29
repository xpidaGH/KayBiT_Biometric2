/**
 * KayBiT_Biometric2 - Use Case 3: Clinical Research & FACS Lab Mode
 */

import React, { useState, useEffect, useCallback } from 'react';
import { BiometricMetrics, Point3D, RecordedFrameData } from '../types/biometrics';
import { 
  downloadFile, 
  exportSessionToCSV, 
  exportSnapshotToCSV, 
  exportMultipleSessionsToCombinedCSV,
  CsvExportOptions, 
  DEFAULT_CSV_EXPORT_OPTIONS 
} from '../utils/exportUtils';
import {
  saveSessionToDb,
  getAllSessionsFromDb,
  deleteSessionFromDb,
  clearAllSessionsFromDb,
  updateSessionMetadataInDb,
  StoredResearchSession
} from '../utils/sessionDb';
import { BiometricJournalSection } from './BiometricJournalSection';
import { 
  ResponsiveContainer, 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Legend 
} from 'recharts';
import { 
  Activity, 
  Download, 
  Table, 
  FileJson, 
  FileSpreadsheet, 
  Zap, 
  Microscope,
  Play,
  Square,
  Trash2,
  TrendingUp,
  Clock,
  Sparkles,
  CheckSquare,
  Sliders,
  ChevronDown,
  ChevronUp,
  Filter,
  Eye,
  Smile,
  Move,
  Brain,
  ShieldCheck,
  Binary,
  Database,
  Save,
  HardDrive,
  Search,
  FolderOpen,
  Layers,
  FileText,
  Check,
  X,
  RefreshCw,
  Plus,
  AlertCircle,
  CheckCircle2,
  Edit,
  User,
  Tag,
  FlaskConical,
  GitCompare,
  ArrowRightLeft,
  Columns,
  Scale,
  BarChart2,
  BookOpen
} from 'lucide-react';

interface ClinicalResearchTabProps {
  metrics: BiometricMetrics;
  rawLandmarks: Point3D[];
}

interface TelemetryPoint {
  timeStr: string;
  timestamp: number;
  valence: number;
  engagement: number;
}

export const ClinicalResearchTab: React.FC<ClinicalResearchTabProps> = ({ metrics, rawLandmarks }) => {
  const [isContinuousRecording, setIsContinuousRecording] = useState<boolean>(false);
  const [recordedSession, setRecordedSession] = useState<RecordedFrameData[]>([]);
  const [timeSeriesBuffer, setTimeSeriesBuffer] = useState<TelemetryPoint[]>([]);
  const [exportOptions, setExportOptions] = useState<CsvExportOptions>(DEFAULT_CSV_EXPORT_OPTIONS);
  const [showConfigPanel, setShowConfigPanel] = useState<boolean>(true);

  // IndexedDB Persistent Storage State
  const [savedSessions, setSavedSessions] = useState<StoredResearchSession[]>([]);
  const [selectedSessionIds, setSelectedSessionIds] = useState<string[]>([]);
  const [sessionTitleInput, setSessionTitleInput] = useState<string>('');
  const [sessionNotesInput, setSessionNotesInput] = useState<string>('');
  const [showSaveModal, setShowSaveModal] = useState<boolean>(false);
  const [isSavingToDb, setIsSavingToDb] = useState<boolean>(false);
  const [activeInspectedSession, setActiveInspectedSession] = useState<StoredResearchSession | null>(null);
  const [dbNotification, setDbNotification] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [journalSessionId, setJournalSessionId] = useState<string>('');

  const handleOpenJournalForSession = (sessionId: string) => {
    setJournalSessionId(sessionId);
    const el = document.getElementById('biometric-journal-section');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  // Save Modal Custom Metadata Inputs
  const [experimentNameInput, setExperimentNameInput] = useState<string>('');
  const [researcherNameInput, setResearcherNameInput] = useState<string>('');
  const [subjectIdInput, setSubjectIdInput] = useState<string>('');
  const [tagsInput, setTagsInput] = useState<string>('');
  const [researcherNotesInput, setResearcherNotesInput] = useState<string>('');

  // Editing Metadata Modal State
  const [editingSession, setEditingSession] = useState<StoredResearchSession | null>(null);
  const [editExpName, setEditExpName] = useState<string>('');
  const [editResName, setEditResName] = useState<string>('');
  const [editSubjId, setEditSubjId] = useState<string>('');
  const [editTags, setEditTags] = useState<string>('');
  const [editNotes, setEditNotes] = useState<string>('');
  const [isUpdatingMetadata, setIsUpdatingMetadata] = useState<boolean>(false);

  // Side-by-Side Comparison Modal State
  const [showCompareModal, setShowCompareModal] = useState<boolean>(false);
  const [compareSessionAId, setCompareSessionAId] = useState<string>('');
  const [compareSessionBId, setCompareSessionBId] = useState<string>('');
  const [compareMetricKey, setCompareMetricKey] = useState<
    'valence' | 'engagement' | 'earAverage' | 'mar' | 'frustration' | 'confusion' | 'au04' | 'au12' | 'pitch' | 'yaw'
  >('valence');
  const [compareXAxisMode, setCompareXAxisMode] = useState<'frame' | 'time'>('frame');

  // Open compare modal with optional default selection
  const handleOpenCompareModal = (initialAId?: string, initialBId?: string) => {
    let aId = initialAId;
    let bId = initialBId;

    if (!aId && !bId) {
      if (selectedSessionIds.length >= 2) {
        aId = selectedSessionIds[0];
        bId = selectedSessionIds[1];
      } else if (savedSessions.length >= 2) {
        aId = savedSessions[0].id;
        bId = savedSessions[1].id;
      } else if (savedSessions.length === 1) {
        aId = savedSessions[0].id;
        bId = savedSessions[0].id;
      }
    } else if (aId && !bId) {
      const other = savedSessions.find(s => s.id !== aId);
      bId = other ? other.id : aId;
    }

    if (aId) setCompareSessionAId(aId);
    if (bId) setCompareSessionBId(bId);
    setShowCompareModal(true);
  };

  // Swap Session A and Session B
  const handleSwapCompareSessions = () => {
    setCompareSessionAId(prevA => {
      setCompareSessionBId(prevA);
      return compareSessionBId;
    });
  };

  // Get active session objects for comparison
  const sessionA = savedSessions.find(s => s.id === compareSessionAId) || savedSessions[0] || null;
  const sessionB = savedSessions.find(s => s.id === compareSessionBId) || savedSessions[1] || savedSessions[0] || null;

  // Build overlaid comparison dataset for Recharts
  const comparisonGraphData = React.useMemo(() => {
    if (!sessionA && !sessionB) return [];
    const framesA = sessionA?.frames || [];
    const framesB = sessionB?.frames || [];
    const maxLen = Math.max(framesA.length, framesB.length);

    const getMetricVal = (frame: RecordedFrameData | undefined, metricKey: string): number | null => {
      if (!frame || !frame.metrics) return null;
      const m = frame.metrics;
      switch (metricKey) {
        case 'valence':
          return Number((m.valence ?? 0).toFixed(3));
        case 'engagement':
          return Number(((m.engagement ?? 0) * 100).toFixed(1));
        case 'earAverage':
          return Number((m.earAverage ?? 0).toFixed(3));
        case 'mar':
          return Number((m.mar ?? 0).toFixed(3));
        case 'frustration':
          return Number(((m.frustration ?? 0) * 100).toFixed(1));
        case 'confusion':
          return Number(((m.confusion ?? 0) * 100).toFixed(1));
        case 'au04':
          return Number((m.actionUnits?.AU04_BrowLowerer ?? 0).toFixed(3));
        case 'au12':
          return Number((m.actionUnits?.AU12_LipCornerPuller ?? 0).toFixed(3));
        case 'pitch':
          return Number((m.headPose?.pitch ?? 0).toFixed(1));
        case 'yaw':
          return Number((m.headPose?.yaw ?? 0).toFixed(1));
        default:
          return Number((m.valence ?? 0).toFixed(3));
      }
    };

    const points = [];
    for (let i = 0; i < maxLen; i++) {
      const fA = framesA[i];
      const fB = framesB[i];
      points.push({
        frameIdx: i + 1,
        timeLabel: compareXAxisMode === 'time' ? `${(i * 0.1).toFixed(1)}s` : `#${i + 1}`,
        valA: getMetricVal(fA, compareMetricKey),
        valB: getMetricVal(fB, compareMetricKey),
      });
    }
    return points;
  }, [sessionA, sessionB, compareMetricKey, compareXAxisMode]);

  // Handle Export Comparison Report as CSV
  const handleExportComparisonCSV = () => {
    if (!sessionA || !sessionB) return;
    const lines = [];
    lines.push('EXPERIMENTAL TRIAL BEHAVIORAL COMPARISON REPORT');
    lines.push(`Generated,${new Date().toISOString()}`);
    lines.push(`Session A ID,${sessionA.id},Experiment Name,"${(sessionA.experimentName || sessionA.title).replace(/"/g, '""')}",Subject ID,"${(sessionA.subjectId || 'N/A').replace(/"/g, '""')}",Researcher,"${(sessionA.researcherName || 'N/A').replace(/"/g, '""')}",Dominant Emotion,${sessionA.summaryStats.dominantEmotion}`);
    lines.push(`Session B ID,${sessionB.id},Experiment Name,"${(sessionB.experimentName || sessionB.title).replace(/"/g, '""')}",Subject ID,"${(sessionB.subjectId || 'N/A').replace(/"/g, '""')}",Researcher,"${(sessionB.researcherName || 'N/A').replace(/"/g, '""')}",Dominant Emotion,${sessionB.summaryStats.dominantEmotion}`);
    lines.push('');
    lines.push('SUMMARY STATISTICAL DELTAS');
    lines.push('Metric,Session A,Session B,Delta (B - A)');
    lines.push(`Avg Valence,${sessionA.summaryStats.avgValence},${sessionB.summaryStats.avgValence},${(sessionB.summaryStats.avgValence - sessionA.summaryStats.avgValence).toFixed(3)}`);
    lines.push(`Avg Engagement (%),${(sessionA.summaryStats.avgEngagement * 100).toFixed(1)},${(sessionB.summaryStats.avgEngagement * 100).toFixed(1)},${((sessionB.summaryStats.avgEngagement - sessionA.summaryStats.avgEngagement) * 100).toFixed(1)}`);
    lines.push(`Avg EAR,${sessionA.summaryStats.avgEar},${sessionB.summaryStats.avgEar},${(sessionB.summaryStats.avgEar - sessionA.summaryStats.avgEar).toFixed(3)}`);
    lines.push(`Avg MAR,${sessionA.summaryStats.avgMar},${sessionB.summaryStats.avgMar},${(sessionB.summaryStats.avgMar - sessionA.summaryStats.avgMar).toFixed(3)}`);
    lines.push('');
    lines.push('TIME-SERIES OVERLAY FRAME DATA');
    lines.push('Frame_Index,Time_Seconds,Valence_SessionA,Valence_SessionB,Engagement_Pct_SessionA,Engagement_Pct_SessionB,EAR_SessionA,EAR_SessionB,MAR_SessionA,MAR_SessionB');

    const maxLen = Math.max(sessionA.frames.length, sessionB.frames.length);
    for (let i = 0; i < maxLen; i++) {
      const fA = sessionA.frames[i];
      const fB = sessionB.frames[i];
      const valA = fA ? fA.metrics.valence?.toFixed(3) ?? '' : '';
      const valB = fB ? fB.metrics.valence?.toFixed(3) ?? '' : '';
      const engA = fA ? ((fA.metrics.engagement ?? 0) * 100).toFixed(1) : '';
      const engB = fB ? ((fB.metrics.engagement ?? 0) * 100).toFixed(1) : '';
      const earA = fA ? fA.metrics.earAverage?.toFixed(3) ?? '' : '';
      const earB = fB ? fB.metrics.earAverage?.toFixed(3) ?? '' : '';
      const marA = fA ? fA.metrics.mar?.toFixed(3) ?? '' : '';
      const marB = fB ? fB.metrics.mar?.toFixed(3) ?? '' : '';
      lines.push(`${i + 1},${(i * 0.1).toFixed(1)},${valA},${valB},${engA},${engB},${earA},${earB},${marA},${marB}`);
    }

    const csvStr = lines.join('\n');
    downloadFile(csvStr, `Trial_Comparison_${sessionA.id.slice(-5)}_vs_${sessionB.id.slice(-5)}.csv`, 'text/csv');
  };

  // Load saved IndexedDB sessions on mount
  const loadSavedSessions = useCallback(async () => {
    try {
      const sessions = await getAllSessionsFromDb();
      setSavedSessions(sessions);
    } catch (err) {
      console.error('Error loading sessions from IndexedDB:', err);
    }
  }, []);

  useEffect(() => {
    loadSavedSessions();
  }, [loadSavedSessions]);

  // Handle saving current active buffer into IndexedDB with rich metadata
  const handleSaveCurrentSessionToDb = async () => {
    if (recordedSession.length === 0) return;
    setIsSavingToDb(true);
    try {
      const expTitle = experimentNameInput.trim() || sessionTitleInput.trim() || `Experiment Trial #${savedSessions.length + 1}`;
      const finalNotes = researcherNotesInput.trim() || sessionNotesInput.trim() || undefined;

      const saved = await saveSessionToDb(
        recordedSession,
        expTitle,
        finalNotes,
        {
          experimentName: expTitle,
          researcherName: researcherNameInput.trim() || undefined,
          subjectId: subjectIdInput.trim() || undefined,
          tags: tagsInput.trim() || undefined,
          researcherNotes: finalNotes
        }
      );

      setDbNotification({
        type: 'success',
        message: `Saved "${saved.experimentName || saved.title}" (${saved.frameCount} frames) with metadata!`
      });

      // Clear metadata inputs
      setSessionTitleInput('');
      setSessionNotesInput('');
      setExperimentNameInput('');
      setResearcherNameInput('');
      setSubjectIdInput('');
      setTagsInput('');
      setResearcherNotesInput('');
      setShowSaveModal(false);

      await loadSavedSessions();
      setTimeout(() => setDbNotification(null), 4000);
    } catch (err) {
      console.error('Failed to save to IndexedDB:', err);
      setDbNotification({
        type: 'error',
        message: 'Failed to save experiment to IndexedDB.'
      });
    } finally {
      setIsSavingToDb(false);
    }
  };

  // Open modal to edit existing metadata
  const handleOpenEditMetadataModal = (session: StoredResearchSession) => {
    setEditingSession(session);
    setEditExpName(session.experimentName || session.title || '');
    setEditResName(session.researcherName || '');
    setEditSubjId(session.subjectId || '');
    setEditTags(session.tags || '');
    setEditNotes(session.researcherNotes || session.notes || '');
  };

  // Save updated metadata for an existing trial
  const handleSaveEditedMetadata = async () => {
    if (!editingSession) return;
    setIsUpdatingMetadata(true);
    try {
      const updated = await updateSessionMetadataInDb(editingSession.id, {
        experimentName: editExpName.trim() || editingSession.title,
        title: editExpName.trim() || editingSession.title,
        researcherName: editResName.trim(),
        subjectId: editSubjId.trim(),
        tags: editTags.trim(),
        researcherNotes: editNotes.trim(),
        notes: editNotes.trim()
      });

      setDbNotification({
        type: 'success',
        message: `Updated metadata for "${updated.experimentName || updated.title}".`
      });

      setEditingSession(null);
      if (activeInspectedSession?.id === updated.id) {
        setActiveInspectedSession(updated);
      }
      await loadSavedSessions();
      setTimeout(() => setDbNotification(null), 3000);
    } catch (err) {
      console.error('Failed to update metadata:', err);
      setDbNotification({
        type: 'error',
        message: 'Failed to update metadata.'
      });
    } finally {
      setIsUpdatingMetadata(false);
    }
  };

  // Delete a single session from IndexedDB
  const handleDeleteSession = async (id: string) => {
    try {
      await deleteSessionFromDb(id);
      setSelectedSessionIds(prev => prev.filter(sId => sId !== id));
      if (activeInspectedSession?.id === id) {
        setActiveInspectedSession(null);
      }
      await loadSavedSessions();
      setDbNotification({ type: 'success', message: 'Experiment session removed.' });
      setTimeout(() => setDbNotification(null), 3000);
    } catch (err) {
      console.error('Delete failed:', err);
    }
  };

  // Delete all selected sessions
  const handleBatchDeleteSessions = async () => {
    if (selectedSessionIds.length === 0) return;
    if (!window.confirm(`Delete ${selectedSessionIds.length} selected research session(s)?`)) return;

    try {
      for (const id of selectedSessionIds) {
        await deleteSessionFromDb(id);
      }
      setSelectedSessionIds([]);
      await loadSavedSessions();
      setDbNotification({ type: 'success', message: 'Selected sessions deleted.' });
      setTimeout(() => setDbNotification(null), 3000);
    } catch (err) {
      console.error('Batch delete failed:', err);
    }
  };

  // Clear all IndexedDB sessions
  const handleClearAllSessions = async () => {
    if (savedSessions.length === 0) return;
    if (!window.confirm('Wipe all stored research experiment sessions from IndexedDB?')) return;

    try {
      await clearAllSessionsFromDb();
      setSavedSessions([]);
      setSelectedSessionIds([]);
      setActiveInspectedSession(null);
      setDbNotification({ type: 'success', message: 'IndexedDB experiment buffer cleared.' });
      setTimeout(() => setDbNotification(null), 3000);
    } catch (err) {
      console.error('Clear DB failed:', err);
    }
  };

  // Multi-selection toggles
  const toggleSelectSession = (id: string) => {
    setSelectedSessionIds(prev =>
      prev.includes(id) ? prev.filter(sId => sId !== id) : [...prev, id]
    );
  };

  const toggleSelectAllSessions = () => {
    if (selectedSessionIds.length === filteredSessions.length) {
      setSelectedSessionIds([]);
    } else {
      setSelectedSessionIds(filteredSessions.map(s => s.id));
    }
  };

  // Single session CSV download using custom field options
  const handleDownloadSingleStoredCSV = (session: StoredResearchSession) => {
    const csv = exportSessionToCSV(session.frames, exportOptions);
    const sanitizedTitle = session.title.replace(/[^a-zA-Z0-9_-]/g, '_');
    downloadFile(`${sanitizedTitle}.csv`, csv, 'text/csv');
  };

  // Batch CSV download for selected sessions
  const handleDownloadSelectedBatchCSV = () => {
    const targetSessions = savedSessions.filter(s => selectedSessionIds.includes(s.id));
    if (targetSessions.length === 0) return;

    const combinedCsv = exportMultipleSessionsToCombinedCSV(targetSessions, exportOptions);
    const timestampStr = new Date().toISOString().replace(/[:.]/g, '-');
    downloadFile(`KayBiT_Batch_Research_Sessions_${timestampStr}.csv`, combinedCsv, 'text/csv');
  };

  // Download all saved sessions CSV
  const handleDownloadAllBatchCSV = () => {
    if (savedSessions.length === 0) return;
    const combinedCsv = exportMultipleSessionsToCombinedCSV(savedSessions, exportOptions);
    const timestampStr = new Date().toISOString().replace(/[:.]/g, '-');
    downloadFile(`KayBiT_All_Saved_Research_Sessions_${timestampStr}.csv`, combinedCsv, 'text/csv');
  };

  // Collect real-time telemetry points for the last 60 seconds Recharts graph
  useEffect(() => {
    const now = metrics.timestamp || Date.now();
    const timeStr = new Date(now).toLocaleTimeString([], { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' });
    
    const newPoint: TelemetryPoint = {
      timeStr,
      timestamp: now,
      valence: Number((metrics.valence ?? 0).toFixed(3)),
      engagement: Number((metrics.engagement ?? 0).toFixed(3)),
    };

    setTimeSeriesBuffer(prev => {
      const windowStart = now - 60000; // 60 seconds cutoff
      const filtered = prev.filter(pt => pt.timestamp >= windowStart);
      return [...filtered, newPoint];
    });
  }, [metrics.timestamp, metrics.valence, metrics.engagement]);

  // Collect frames for continuous recording session
  useEffect(() => {
    if (!isContinuousRecording) return;

    const newFrame: RecordedFrameData = {
      frameId: recordedSession.length + 1,
      timestamp: metrics.timestamp || Date.now(),
      timestampIso: new Date(metrics.timestamp || Date.now()).toISOString(),
      metrics,
      rawLandmarks: rawLandmarks || [],
    };

    setRecordedSession(prev => [...prev, newFrame]);
  }, [metrics.timestamp, isContinuousRecording]);

  const handleToggleContinuousRecording = () => {
    setIsContinuousRecording(prev => !prev);
  };

  const handleExportSessionCSV = () => {
    if (recordedSession.length === 0) return;
    const csvContent = exportSessionToCSV(recordedSession, exportOptions);
    const timestampStr = new Date().toISOString().replace(/[:.]/g, '-');
    downloadFile(`KayBiT_Biometric_Session_${timestampStr}.csv`, csvContent, 'text/csv');
  };

  const handleDownloadCurrentSessionMetricsCSV = () => {
    const framesToExport: RecordedFrameData[] =
      recordedSession.length > 0
        ? recordedSession
        : [
            {
              frameId: 1,
              timestamp: metrics.timestamp || Date.now(),
              timestampIso: new Date(metrics.timestamp || Date.now()).toISOString(),
              metrics,
              rawLandmarks: rawLandmarks || [],
            },
          ];
    const csvContent = exportSessionToCSV(framesToExport, exportOptions);
    const timestampStr = new Date().toISOString().replace(/[:.]/g, '-');
    downloadFile(`KayBiT_Current_Session_Metrics_${timestampStr}.csv`, csvContent, 'text/csv');
  };

  const handleExportSnapshotCSV = () => {
    const csvContent = exportSnapshotToCSV(metrics, rawLandmarks, exportOptions);
    const timestampStr = new Date().toISOString().replace(/[:.]/g, '-');
    downloadFile(`KayBiT_Biometric_Snapshot_${timestampStr}.csv`, csvContent, 'text/csv');
  };

  const toggleOption = (key: keyof CsvExportOptions) => {
    setExportOptions(prev => ({ ...prev, [key]: !prev[key] }));
  };

  const selectAllOptions = () => {
    setExportOptions({
      includeBasicInfo: true,
      includeEmotions: true,
      includeOcular: true,
      includeHeadPose: true,
      includeActionUnits: true,
      includeLiveness: true,
      includeKeyLandmarks: true,
      includeRawLandmarksJson: true,
    });
  };

  const deselectAllOptions = () => {
    setExportOptions({
      includeBasicInfo: true, // keep basic timestamp for csv validity
      includeEmotions: false,
      includeOcular: false,
      includeHeadPose: false,
      includeActionUnits: false,
      includeLiveness: false,
      includeKeyLandmarks: false,
      includeRawLandmarksJson: false,
    });
  };

  const handleExportSessionJSON = () => {
    if (recordedSession.length === 0) return;
    const jsonContent = JSON.stringify(recordedSession, null, 2);
    const timestampStr = new Date().toISOString().replace(/[:.]/g, '-');
    downloadFile(`KayBiT_Biometric_Session_${timestampStr}.json`, jsonContent, 'application/json');
  };

  const handleClearBuffer = () => {
    setRecordedSession([]);
  };

  const aus = metrics.actionUnits;

  const faCsList = [
    { code: 'AU01', name: 'Inner Brow Raiser', val: aus.AU01_InnerBrowRaiser, desc: 'Frontalis (medialis)' },
    { code: 'AU02', name: 'Outer Brow Raiser', val: aus.AU02_OuterBrowRaiser, desc: 'Frontalis (lateralis)' },
    { code: 'AU04', name: 'Brow Lowerer', val: aus.AU04_BrowLowerer, desc: 'Corrugator supercilii' },
    { code: 'AU06', name: 'Cheek Raiser', val: aus.AU06_CheekRaiser, desc: 'Orbicularis oculi' },
    { code: 'AU09', name: 'Nose Wrinkler', val: aus.AU09_NoseWrinkler, desc: 'Levator labii superioris' },
    { code: 'AU12', name: 'Lip Corner Puller (Smile)', val: aus.AU12_LipCornerPuller, desc: 'Zygomaticus major' },
    { code: 'AU15', name: 'Lip Corner Depressor (Frown)', val: aus.AU15_LipCornerDepressor, desc: 'Depressor anguli oris' },
    { code: 'AU25', name: 'Lips Part', val: aus.AU25_LipsPart, desc: 'Depressor labii inferioris' },
    { code: 'AU26', name: 'Jaw Drop (Surprise)', val: aus.AU26_JawDrop, desc: 'Masseter relaxation' },
    { code: 'AU45', name: 'Blink Rate', val: aus.AU45_Blink, desc: 'Orbicularis oculi' },
  ];

  const durationSec = recordedSession.length / (metrics.fps || 30);

  const filteredSessions = savedSessions.filter(s => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      s.title.toLowerCase().includes(q) ||
      (s.experimentName && s.experimentName.toLowerCase().includes(q)) ||
      (s.researcherName && s.researcherName.toLowerCase().includes(q)) ||
      (s.subjectId && s.subjectId.toLowerCase().includes(q)) ||
      (s.tags && s.tags.toLowerCase().includes(q)) ||
      (s.researcherNotes && s.researcherNotes.toLowerCase().includes(q)) ||
      (s.notes && s.notes.toLowerCase().includes(q)) ||
      s.summaryStats.dominantEmotion.toLowerCase().includes(q) ||
      s.id.toLowerCase().includes(q)
    );
  });

  const totalStoredFrames = savedSessions.reduce((acc, s) => acc + s.frameCount, 0);
  const totalStoredDurationSec = savedSessions.reduce((acc, s) => acc + s.durationSeconds, 0);

  return (
    <div className="space-y-6 text-slate-200">
      
      {/* Header Info & Recording Controls */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="flex items-center space-x-2">
              <span className="px-2.5 py-0.5 rounded-md bg-purple-950 text-purple-400 border border-purple-800 text-xs font-mono font-bold">
                USE CASE 3
              </span>
              <h2 className="text-xl font-bold text-white">Clinical Research & FACS Action Unit Lab</h2>
            </div>
            <p className="text-xs text-slate-400 mt-1 max-w-2xl">
              Extracts specific Facial Action Coding System (FACS) Action Units and raw 468 3D landmark matrix traces. Record continuous streams or capture single snapshots into timestamped CSV datasets for statistical analysis in R, Python (Pandas), or SPSS.
            </p>
          </div>

          {/* Action Control Buttons */}
          <div className="flex flex-wrap items-center gap-2">
            
            {/* Toggle Continuous Recording */}
            <button
              onClick={handleToggleContinuousRecording}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center space-x-2 transition-all shadow-md ${
                isContinuousRecording
                  ? 'bg-rose-600 hover:bg-rose-500 text-white animate-pulse'
                  : 'bg-emerald-600 hover:bg-emerald-500 text-white'
              }`}
            >
              {isContinuousRecording ? (
                <>
                  <Square className="w-3.5 h-3.5 fill-current" />
                  <span>Stop Recording Session</span>
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>Start Continuous Recording</span>
                </>
              )}
            </button>

            {/* Save Active Buffer to IndexedDB */}
            <button
              onClick={() => setShowSaveModal(true)}
              disabled={recordedSession.length === 0}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center space-x-1.5 transition-all shadow-md ${
                recordedSession.length > 0
                  ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                  : 'bg-slate-800 text-slate-500 border border-slate-700/50 cursor-not-allowed'
              }`}
              title="Save current recorded frame buffer into IndexedDB persistent browser database"
            >
              <Save className="w-3.5 h-3.5" />
              <span>Save to DB ({recordedSession.length})</span>
            </button>

            {/* Download Current Session Metrics CSV (Excel / R) */}
            <button
              onClick={handleDownloadCurrentSessionMetricsCSV}
              className="bg-cyan-600 hover:bg-cyan-500 text-white font-semibold px-3.5 py-2 rounded-xl text-xs flex items-center space-x-1.5 transition-all shadow-md cursor-pointer"
              title="Download current session's metrics in CSV format for offline analysis in Excel or R"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download Current Session CSV</span>
            </button>

            {/* Export Current Snapshot CSV */}
            <button
              onClick={handleExportSnapshotCSV}
              className="bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-medium px-3 py-2 rounded-xl text-xs flex items-center space-x-1.5 transition-all"
              title="Convert current snapshot metrics into a timestamped CSV file"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Snapshot CSV</span>
            </button>

            {/* Export Recorded Session CSV */}
            <button
              onClick={handleExportSessionCSV}
              disabled={recordedSession.length === 0}
              className={`px-3.5 py-2 rounded-xl text-xs font-medium flex items-center space-x-1.5 transition-all shadow-md ${
                recordedSession.length > 0
                  ? 'bg-purple-600 hover:bg-purple-500 text-white'
                  : 'bg-slate-800 text-slate-500 border border-slate-700/50 cursor-not-allowed'
              }`}
              title="Save entire buffered continuous session as a single timestamped CSV file for R or Pandas"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span>Export Session CSV ({recordedSession.length})</span>
            </button>

            {/* Export Session JSON */}
            <button
              onClick={handleExportSessionJSON}
              disabled={recordedSession.length === 0}
              className={`px-3 py-2 rounded-xl text-xs font-medium flex items-center space-x-1.5 transition-all border ${
                recordedSession.length > 0
                  ? 'bg-slate-800 hover:bg-slate-700 text-slate-200 border-slate-700'
                  : 'bg-slate-900/50 text-slate-600 border-slate-800 cursor-not-allowed'
              }`}
            >
              <FileJson className="w-3.5 h-3.5" />
              <span>JSON</span>
            </button>

            {/* Clear Buffer Button */}
            {recordedSession.length > 0 && (
              <button
                onClick={handleClearBuffer}
                className="bg-slate-800 hover:bg-rose-900/60 hover:text-rose-300 text-slate-400 p-2 rounded-xl transition-all border border-slate-700"
                title="Clear recorded buffer"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            )}

          </div>
        </div>
      </div>

      {/* CSV Export Metrics Checkbox Configuration Panel */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-3">
          <div className="flex items-center space-x-2.5">
            <div className="p-2 bg-cyan-950/80 border border-cyan-800/80 rounded-xl text-cyan-400">
              <Filter className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-bold text-sm text-white flex items-center space-x-2">
                <span>CSV Export Metric Fields Configuration</span>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-cyan-950 text-cyan-300 border border-cyan-800/80">
                  Custom Field Selection
                </span>
              </h3>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Check or uncheck specific metric groups (Action Units, EAR, MAR, Head Pose, Raw Landmarks) to customize exported CSV column fields for research analysis.
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-2 shrink-0">
            <button
              onClick={selectAllOptions}
              className="px-2.5 py-1 rounded-lg text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 transition-all"
            >
              Select All
            </button>
            <button
              onClick={deselectAllOptions}
              className="px-2.5 py-1 rounded-lg text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 transition-all"
            >
              Reset
            </button>
            <button
              onClick={() => setShowConfigPanel(!showConfigPanel)}
              className="p-1.5 rounded-lg bg-slate-800 text-slate-400 hover:text-white transition-all border border-slate-700"
            >
              {showConfigPanel ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {showConfigPanel && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {/* Basic Info */}
            <label className={`flex items-start space-x-3 p-3 rounded-xl border transition-all cursor-pointer ${
              exportOptions.includeBasicInfo 
                ? 'bg-cyan-950/30 border-cyan-800/80 text-cyan-200' 
                : 'bg-slate-950/50 border-slate-800 text-slate-400 hover:border-slate-700'
            }`}>
              <input
                type="checkbox"
                checked={exportOptions.includeBasicInfo}
                onChange={() => toggleOption('includeBasicInfo')}
                className="mt-0.5 rounded bg-slate-900 border-slate-700 text-cyan-500 focus:ring-cyan-500 w-4 h-4"
              />
              <div className="space-y-0.5">
                <span className="font-semibold text-xs text-white flex items-center space-x-1.5">
                  <Clock className="w-3.5 h-3.5 text-cyan-400" />
                  <span>Basic Frame Info</span>
                </span>
                <p className="text-[10px] text-slate-400">
                  Frame ID, ISO timestamp, epoch MS, FPS, Latency
                </p>
              </div>
            </label>

            {/* Ocular Ratios (EAR & MAR) */}
            <label className={`flex items-start space-x-3 p-3 rounded-xl border transition-all cursor-pointer ${
              exportOptions.includeOcular 
                ? 'bg-cyan-950/30 border-cyan-800/80 text-cyan-200' 
                : 'bg-slate-950/50 border-slate-800 text-slate-400 hover:border-slate-700'
            }`}>
              <input
                type="checkbox"
                checked={exportOptions.includeOcular}
                onChange={() => toggleOption('includeOcular')}
                className="mt-0.5 rounded bg-slate-900 border-slate-700 text-cyan-500 focus:ring-cyan-500 w-4 h-4"
              />
              <div className="space-y-0.5">
                <span className="font-semibold text-xs text-white flex items-center space-x-1.5">
                  <Eye className="w-3.5 h-3.5 text-cyan-400" />
                  <span>Ocular Ratios (EAR & MAR)</span>
                </span>
                <p className="text-[10px] text-slate-400">
                  EAR Left/Right/Avg, MAR, Brow Ratio, Blinks, BPM
                </p>
              </div>
            </label>

            {/* Action Units (FACS) */}
            <label className={`flex items-start space-x-3 p-3 rounded-xl border transition-all cursor-pointer ${
              exportOptions.includeActionUnits 
                ? 'bg-cyan-950/30 border-cyan-800/80 text-cyan-200' 
                : 'bg-slate-950/50 border-slate-800 text-slate-400 hover:border-slate-700'
            }`}>
              <input
                type="checkbox"
                checked={exportOptions.includeActionUnits}
                onChange={() => toggleOption('includeActionUnits')}
                className="mt-0.5 rounded bg-slate-900 border-slate-700 text-cyan-500 focus:ring-cyan-500 w-4 h-4"
              />
              <div className="space-y-0.5">
                <span className="font-semibold text-xs text-white flex items-center space-x-1.5">
                  <Smile className="w-3.5 h-3.5 text-purple-400" />
                  <span>FACS Action Units</span>
                </span>
                <p className="text-[10px] text-slate-400">
                  AU01, AU02, AU04, AU06, AU09, AU12, AU15, AU25, AU26, AU45
                </p>
              </div>
            </label>

            {/* Head Pose & Posture */}
            <label className={`flex items-start space-x-3 p-3 rounded-xl border transition-all cursor-pointer ${
              exportOptions.includeHeadPose 
                ? 'bg-cyan-950/30 border-cyan-800/80 text-cyan-200' 
                : 'bg-slate-950/50 border-slate-800 text-slate-400 hover:border-slate-700'
            }`}>
              <input
                type="checkbox"
                checked={exportOptions.includeHeadPose}
                onChange={() => toggleOption('includeHeadPose')}
                className="mt-0.5 rounded bg-slate-900 border-slate-700 text-cyan-500 focus:ring-cyan-500 w-4 h-4"
              />
              <div className="space-y-0.5">
                <span className="font-semibold text-xs text-white flex items-center space-x-1.5">
                  <Move className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Head Pose & Kinematics</span>
                </span>
                <p className="text-[10px] text-slate-400">
                  Yaw, Pitch, Roll, Head Jitter, Movement Energy
                </p>
              </div>
            </label>

            {/* Affective Emotions */}
            <label className={`flex items-start space-x-3 p-3 rounded-xl border transition-all cursor-pointer ${
              exportOptions.includeEmotions 
                ? 'bg-cyan-950/30 border-cyan-800/80 text-cyan-200' 
                : 'bg-slate-950/50 border-slate-800 text-slate-400 hover:border-slate-700'
            }`}>
              <input
                type="checkbox"
                checked={exportOptions.includeEmotions}
                onChange={() => toggleOption('includeEmotions')}
                className="mt-0.5 rounded bg-slate-900 border-slate-700 text-cyan-500 focus:ring-cyan-500 w-4 h-4"
              />
              <div className="space-y-0.5">
                <span className="font-semibold text-xs text-white flex items-center space-x-1.5">
                  <Brain className="w-3.5 h-3.5 text-amber-400" />
                  <span>Affective Emotion Dynamics</span>
                </span>
                <p className="text-[10px] text-slate-400">
                  Dominant Emotion, Valence, Arousal, Engagement, Frustration
                </p>
              </div>
            </label>

            {/* Liveness Score */}
            <label className={`flex items-start space-x-3 p-3 rounded-xl border transition-all cursor-pointer ${
              exportOptions.includeLiveness 
                ? 'bg-cyan-950/30 border-cyan-800/80 text-cyan-200' 
                : 'bg-slate-950/50 border-slate-800 text-slate-400 hover:border-slate-700'
            }`}>
              <input
                type="checkbox"
                checked={exportOptions.includeLiveness}
                onChange={() => toggleOption('includeLiveness')}
                className="mt-0.5 rounded bg-slate-900 border-slate-700 text-cyan-500 focus:ring-cyan-500 w-4 h-4"
              />
              <div className="space-y-0.5">
                <span className="font-semibold text-xs text-white flex items-center space-x-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-teal-400" />
                  <span>Liveness & Anti-Spoofing</span>
                </span>
                <p className="text-[10px] text-slate-400">
                  Liveness Score, Real Human Authenticity Flag
                </p>
              </div>
            </label>

            {/* Key Vector Landmarks */}
            <label className={`flex items-start space-x-3 p-3 rounded-xl border transition-all cursor-pointer ${
              exportOptions.includeKeyLandmarks 
                ? 'bg-cyan-950/30 border-cyan-800/80 text-cyan-200' 
                : 'bg-slate-950/50 border-slate-800 text-slate-400 hover:border-slate-700'
            }`}>
              <input
                type="checkbox"
                checked={exportOptions.includeKeyLandmarks}
                onChange={() => toggleOption('includeKeyLandmarks')}
                className="mt-0.5 rounded bg-slate-900 border-slate-700 text-cyan-500 focus:ring-cyan-500 w-4 h-4"
              />
              <div className="space-y-0.5">
                <span className="font-semibold text-xs text-white flex items-center space-x-1.5">
                  <Activity className="w-3.5 h-3.5 text-indigo-400" />
                  <span>Key Anatomical 3D Points</span>
                </span>
                <p className="text-[10px] text-slate-400">
                  Nose Tip X/Y/Z, Chin X/Y/Z, Left/Right Eye X/Y/Z
                </p>
              </div>
            </label>

            {/* Full 468 Landmark JSON */}
            <label className={`flex items-start space-x-3 p-3 rounded-xl border transition-all cursor-pointer ${
              exportOptions.includeRawLandmarksJson 
                ? 'bg-cyan-950/30 border-cyan-800/80 text-cyan-200' 
                : 'bg-slate-950/50 border-slate-800 text-slate-400 hover:border-slate-700'
            }`}>
              <input
                type="checkbox"
                checked={exportOptions.includeRawLandmarksJson}
                onChange={() => toggleOption('includeRawLandmarksJson')}
                className="mt-0.5 rounded bg-slate-900 border-slate-700 text-cyan-500 focus:ring-cyan-500 w-4 h-4"
              />
              <div className="space-y-0.5">
                <span className="font-semibold text-xs text-white flex items-center space-x-1.5">
                  <Binary className="w-3.5 h-3.5 text-rose-400" />
                  <span>Raw 468 Landmark JSON</span>
                </span>
                <p className="text-[10px] text-slate-400">
                  Count & escaped JSON array of all 468 3D MediaPipe coordinates
                </p>
              </div>
            </label>
          </div>
        )}
      </div>

      {/* Session Buffer Banner / Recording Status Monitor */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center space-x-3">
          <div className={`p-2.5 rounded-xl border ${
            isContinuousRecording 
              ? 'bg-rose-950/80 border-rose-800 text-rose-400' 
              : 'bg-slate-950 border-slate-800 text-slate-400'
          }`}>
            <Activity className={`w-5 h-5 ${isContinuousRecording ? 'animate-spin' : ''}`} />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <span className={`w-2 h-2 rounded-full ${
                isContinuousRecording ? 'bg-rose-500 animate-ping' : 'bg-slate-600'
              }`} />
              <span className="text-xs font-mono font-bold uppercase tracking-wider text-slate-200">
                {isContinuousRecording ? 'Continuous Session Recording Active' : 'Session Buffer Idle'}
              </span>
            </div>
            <p className="text-[11px] text-slate-400 mt-0.5">
              {isContinuousRecording 
                ? 'Buffering live metrics, EAR/MAR, FACS Action Units & raw 3D landmark points into memory...' 
                : 'Press "Start Continuous Recording" to record time-series biometric streams or "Download Snapshot (CSV)" for single-frame data.'}
            </p>
          </div>
        </div>

        {/* Live Counters & Quick Save Button */}
        <div className="flex flex-wrap items-center gap-3 font-mono text-xs shrink-0">
          <div className="bg-slate-950 px-3.5 py-2 rounded-xl border border-slate-800 text-center">
            <span className="text-slate-400 text-[10px] block">Buffered Frames</span>
            <span className="text-cyan-400 font-bold text-sm">{recordedSession.length}</span>
          </div>

          <div className="bg-slate-950 px-3.5 py-2 rounded-xl border border-slate-800 text-center">
            <span className="text-slate-400 text-[10px] block">Est. Duration</span>
            <span className="text-purple-400 font-bold text-sm">{durationSec.toFixed(1)}s</span>
          </div>

          {recordedSession.length > 0 && (
            <button
              onClick={() => setShowSaveModal(true)}
              className="bg-emerald-600 hover:bg-emerald-500 text-white font-sans text-xs font-semibold px-3.5 py-2 rounded-xl transition-all shadow-md flex items-center space-x-1.5"
            >
              <Save className="w-3.5 h-3.5" />
              <span>Save to IndexedDB Buffer</span>
            </button>
          )}
        </div>
      </div>

      {/* IndexedDB Persistent Experiment Storage Manager Panel */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-5">
        
        {/* DB Toast Notification Feedback Banner */}
        {dbNotification && (
          <div className={`p-3 rounded-xl border flex items-center justify-between text-xs font-semibold ${
            dbNotification.type === 'success' 
              ? 'bg-emerald-950/90 border-emerald-700 text-emerald-200' 
              : 'bg-rose-950/90 border-rose-700 text-rose-200'
          }`}>
            <div className="flex items-center space-x-2">
              {dbNotification.type === 'success' ? <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" /> : <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />}
              <span>{dbNotification.message}</span>
            </div>
            <button onClick={() => setDbNotification(null)} className="text-slate-400 hover:text-white">
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Panel Header & Summary Statistics */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-800 pb-4">
          <div className="flex items-center space-x-3">
            <div className="p-2.5 bg-emerald-950/80 border border-emerald-800/80 rounded-xl text-emerald-400">
              <Database className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h3 className="font-bold text-sm text-white">IndexedDB Persistent Research Buffer</h3>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-950 text-emerald-300 border border-emerald-800/80">
                  {savedSessions.length} Stored Experiment Trial{savedSessions.length === 1 ? '' : 's'}
                </span>
              </div>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Saved experiment trials persist across browser reloads. Browse, manage, inspect frame time-series, or batch export merged CSV files for statistical analysis.
              </p>
            </div>
          </div>

          {/* Quick Metrics Cards */}
          <div className="flex items-center space-x-3 font-mono text-xs shrink-0">
            <div className="bg-slate-950 px-3 py-1.5 rounded-xl border border-slate-800 text-center">
              <span className="text-slate-400 text-[10px] block">Total Trials</span>
              <span className="text-emerald-400 font-bold">{savedSessions.length}</span>
            </div>
            <div className="bg-slate-950 px-3 py-1.5 rounded-xl border border-slate-800 text-center">
              <span className="text-slate-400 text-[10px] block">Stored Frames</span>
              <span className="text-cyan-400 font-bold">{totalStoredFrames}</span>
            </div>
            <div className="bg-slate-950 px-3 py-1.5 rounded-xl border border-slate-800 text-center">
              <span className="text-slate-400 text-[10px] block">Total Duration</span>
              <span className="text-purple-400 font-bold">{totalStoredDurationSec}s</span>
            </div>
          </div>
        </div>

        {/* Toolbar: Search & Batch Action Controls */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          
          {/* Search Input */}
          <div className="relative flex-1 max-w-xs">
            <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Filter experiments by title, notes..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-3 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500 transition-all"
            />
            {searchQuery && (
              <button 
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white text-xs"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Batch CSV Export & DB Controls */}
          <div className="flex flex-wrap items-center gap-2">
            
            {/* Select All Checkbox */}
            {filteredSessions.length > 0 && (
              <button
                onClick={toggleSelectAllSessions}
                className="px-2.5 py-1.5 rounded-xl text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 transition-all flex items-center space-x-1.5"
              >
                {selectedSessionIds.length === filteredSessions.length && filteredSessions.length > 0 ? (
                  <CheckSquare className="w-3.5 h-3.5 text-emerald-400" />
                ) : (
                  <Square className="w-3.5 h-3.5 text-slate-400" />
                )}
                <span>Select All ({selectedSessionIds.length})</span>
              </button>
            )}

            {/* Side-by-Side Comparison Modal Trigger Buttons */}
            {selectedSessionIds.length === 2 && (
              <button
                onClick={() => handleOpenCompareModal()}
                className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 text-white transition-all shadow flex items-center space-x-1.5 animate-pulse"
                title="Compare 2 selected trials side-by-side with overlaid Recharts metrics"
              >
                <GitCompare className="w-3.5 h-3.5" />
                <span>Compare Selected (2)</span>
              </button>
            )}

            {savedSessions.length >= 2 && selectedSessionIds.length !== 2 && (
              <button
                onClick={() => handleOpenCompareModal()}
                className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-cyan-950 hover:bg-cyan-900 border border-cyan-800 text-cyan-300 transition-all flex items-center space-x-1.5"
                title="Open side-by-side behavioral comparison view for two saved trials"
              >
                <GitCompare className="w-3.5 h-3.5 text-cyan-400" />
                <span>Side-by-Side Compare</span>
              </button>
            )}

            {/* Batch Export Selected CSV */}
            <button
              onClick={handleDownloadSelectedBatchCSV}
              disabled={selectedSessionIds.length === 0}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center space-x-1.5 transition-all shadow ${
                selectedSessionIds.length > 0
                  ? 'bg-purple-600 hover:bg-purple-500 text-white'
                  : 'bg-slate-800/60 text-slate-600 border border-slate-800 cursor-not-allowed'
              }`}
              title="Export all selected experiment sessions into a single unified CSV file with session_id header"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span>Download Selected CSV ({selectedSessionIds.length})</span>
            </button>

            {/* Batch Export All CSV */}
            {savedSessions.length > 0 && (
              <button
                onClick={handleDownloadAllBatchCSV}
                className="px-3 py-1.5 rounded-xl text-xs font-medium bg-cyan-950 hover:bg-cyan-900 border border-cyan-800/80 text-cyan-300 transition-all flex items-center space-x-1.5"
                title="Download all saved sessions merged into one CSV dataset"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export All ({savedSessions.length})</span>
              </button>
            )}

            {/* Batch Delete Selected */}
            {selectedSessionIds.length > 0 && (
              <button
                onClick={handleBatchDeleteSessions}
                className="px-2.5 py-1.5 rounded-xl text-xs font-medium bg-rose-950 hover:bg-rose-900 border border-rose-800 text-rose-300 transition-all flex items-center space-x-1"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete Selected ({selectedSessionIds.length})</span>
              </button>
            )}

            {/* Clear All Storage */}
            {savedSessions.length > 0 && (
              <button
                onClick={handleClearAllSessions}
                className="px-2.5 py-1.5 rounded-xl text-xs font-medium bg-slate-950 hover:bg-rose-950 hover:text-rose-300 border border-slate-800 hover:border-rose-800 text-slate-500 transition-all"
                title="Wipe IndexedDB database"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Saved Sessions Grid / Table */}
        {filteredSessions.length === 0 ? (
          <div className="bg-slate-950/60 border border-slate-800/80 rounded-xl p-8 text-center space-y-2">
            <HardDrive className="w-8 h-8 text-slate-600 mx-auto" />
            <h4 className="text-sm font-bold text-slate-300">No Stored Research Sessions</h4>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              Start a continuous recording session above and click <strong className="text-slate-300">"Save to IndexedDB Buffer"</strong> to store multi-trial biometric datasets directly in browser storage.
            </p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {filteredSessions.map((session) => {
              const isSelected = selectedSessionIds.includes(session.id);
              const isInspected = activeInspectedSession?.id === session.id;

              return (
                <div
                  key={session.id}
                  className={`p-3.5 rounded-xl border transition-all flex flex-col md:flex-row md:items-center justify-between gap-3 ${
                    isSelected
                      ? 'bg-purple-950/20 border-purple-800/80'
                      : isInspected
                      ? 'bg-cyan-950/20 border-cyan-800/80'
                      : 'bg-slate-950/60 border-slate-800 hover:border-slate-700'
                  }`}
                >
                  {/* Left Metadata Info */}
                  <div className="flex items-start space-x-3">
                    <button
                      onClick={() => toggleSelectSession(session.id)}
                      className="mt-1 text-slate-400 hover:text-white transition-colors"
                    >
                      {isSelected ? (
                        <CheckSquare className="w-4 h-4 text-purple-400" />
                      ) : (
                        <Square className="w-4 h-4 text-slate-600" />
                      )}
                    </button>

                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-xs text-white hover:text-cyan-300 transition-colors cursor-pointer flex items-center space-x-1" onClick={() => setActiveInspectedSession(session)}>
                          <FlaskConical className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                          <span>{session.experimentName || session.title}</span>
                        </span>
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-900 border border-slate-800 text-slate-400">
                          {new Date(session.createdAtMs).toLocaleString([], { dateStyle: 'short', timeStyle: 'medium' })}
                        </span>
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-purple-950 text-purple-300 border border-purple-800">
                          {session.summaryStats.dominantEmotion}
                        </span>
                        {session.subjectId && (
                          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-amber-950 text-amber-300 border border-amber-800/80 flex items-center space-x-1">
                            <User className="w-3 h-3 text-amber-400" />
                            <span>Subj: {session.subjectId}</span>
                          </span>
                        )}
                        {session.researcherName && (
                          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-cyan-950 text-cyan-300 border border-cyan-800/80">
                            Researcher: {session.researcherName}
                          </span>
                        )}
                        {session.tags && (
                          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-900 text-slate-300 border border-slate-700/80 flex items-center space-x-1">
                            <Tag className="w-3 h-3 text-emerald-400" />
                            <span>{session.tags}</span>
                          </span>
                        )}
                      </div>

                      {/* Summary Metrics Badges */}
                      <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] text-slate-400">
                        <span><strong>{session.frameCount}</strong> frames ({session.durationSeconds}s)</span>
                        <span className="text-slate-600">•</span>
                        <span>Avg Valence: <span className="text-cyan-300">{session.summaryStats.avgValence >= 0 ? `+${session.summaryStats.avgValence}` : session.summaryStats.avgValence}</span></span>
                        <span className="text-slate-600">•</span>
                        <span>Avg Engagement: <span className="text-purple-300">{(session.summaryStats.avgEngagement * 100).toFixed(0)}%</span></span>
                        <span className="text-slate-600">•</span>
                        <span>EAR: <span className="text-emerald-300">{session.summaryStats.avgEar}</span></span>
                        <span className="text-slate-600">•</span>
                        <span>MAR: <span className="text-amber-300">{session.summaryStats.avgMar}</span></span>
                      </div>

                      {(session.researcherNotes || session.notes) && (
                        <p className="text-[11px] text-slate-400 italic bg-slate-900/60 px-2.5 py-1 rounded-lg border border-slate-800/60 max-w-xl">
                          "{session.researcherNotes || session.notes}"
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Right Action Buttons */}
                  <div className="flex flex-wrap items-center gap-2 self-end md:self-center shrink-0">
                    <button
                      onClick={() => handleOpenJournalForSession(session.id)}
                      className="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-amber-950/80 hover:bg-amber-900 border border-amber-800 text-amber-200 transition-all flex items-center space-x-1 cursor-pointer"
                      title="Open Biometric Journal to annotate biometric spikes for this session"
                    >
                      <BookOpen className="w-3.5 h-3.5 text-amber-400" />
                      <span>Journal ({(session.annotations || []).length})</span>
                    </button>

                    {savedSessions.length >= 2 && (
                      <button
                        onClick={() => handleOpenCompareModal(session.id)}
                        className="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-purple-950/80 hover:bg-purple-900 border border-purple-800 text-purple-200 transition-all flex items-center space-x-1"
                        title="Compare this trial side-by-side with another saved trial"
                      >
                        <GitCompare className="w-3.5 h-3.5 text-purple-400" />
                        <span>Compare</span>
                      </button>
                    )}

                    <button
                      onClick={() => handleOpenEditMetadataModal(session)}
                      className="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 transition-all flex items-center space-x-1"
                      title="Edit metadata (Experiment Name, Researcher Notes, Subject ID, Tags)"
                    >
                      <Edit className="w-3.5 h-3.5 text-amber-400" />
                      <span>Edit Meta</span>
                    </button>

                    <button
                      onClick={() => setActiveInspectedSession(session)}
                      className="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-cyan-950/80 hover:bg-cyan-900 border border-cyan-800 text-cyan-200 transition-all flex items-center space-x-1"
                      title="Inspect frame time-series chart and frame table for this trial"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>Inspect</span>
                    </button>

                    <button
                      onClick={() => handleDownloadSingleStoredCSV(session)}
                      className="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 transition-all flex items-center space-x-1"
                      title="Download CSV for this single trial using configured CSV export fields"
                    >
                      <Download className="w-3.5 h-3.5 text-cyan-400" />
                      <span>CSV</span>
                    </button>

                    <button
                      onClick={() => {
                        const jsonStr = JSON.stringify(session.frames, null, 2);
                        downloadFile(`${session.title.replace(/[^a-zA-Z0-9_-]/g, '_')}.json`, jsonStr, 'application/json');
                      }}
                      className="px-2.5 py-1.5 rounded-lg text-xs font-medium bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 transition-all"
                      title="Download JSON file for this trial"
                    >
                      <FileJson className="w-3.5 h-3.5" />
                    </button>

                    <button
                      onClick={() => handleDeleteSession(session.id)}
                      className="p-1.5 rounded-lg bg-slate-900 hover:bg-rose-950 hover:text-rose-300 border border-slate-800 hover:border-rose-800 text-slate-500 transition-all"
                      title="Delete trial from IndexedDB"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Biometric Journal: Time-Stamped Spike Annotations Persisted in IndexedDB */}
      <BiometricJournalSection
        savedSessions={savedSessions}
        selectedSessionId={journalSessionId}
        onSelectSessionId={setJournalSessionId}
        onSessionsChanged={loadSavedSessions}
        onNotify={(notif) => {
          setDbNotification(notif);
          setTimeout(() => setDbNotification(null), 4000);
        }}
      />

      {/* Real-Time Telemetry Stream Chart (Last 60 Seconds: Valence & Engagement) */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-3">
          <div className="flex items-center space-x-2">
            <TrendingUp className="w-5 h-5 text-cyan-400" />
            <div>
              <h3 className="font-bold text-sm text-white">
                Real-Time Valence & Engagement Dynamics (Last 60 Seconds)
              </h3>
              <p className="text-[11px] text-slate-400">
                Visualizing time-series biometric trends to assist students in interpreting exported research data.
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-3 text-xs font-mono shrink-0">
            <div className="flex items-center space-x-1.5 px-2.5 py-1 rounded-lg bg-cyan-950/60 border border-cyan-800/60 text-cyan-300">
              <span className="w-2 h-2 rounded-full bg-cyan-400" />
              <span>Valence: {(metrics.valence ?? 0) >= 0 ? `+${(metrics.valence ?? 0).toFixed(2)}` : (metrics.valence ?? 0).toFixed(2)}</span>
            </div>
            <div className="flex items-center space-x-1.5 px-2.5 py-1 rounded-lg bg-purple-950/60 border border-purple-800/60 text-purple-300">
              <span className="w-2 h-2 rounded-full bg-purple-400" />
              <span>Engagement: {((metrics.engagement ?? 0) * 100).toFixed(0)}%</span>
            </div>
            <div className="hidden md:flex items-center space-x-1 text-slate-400 text-[11px]">
              <Clock className="w-3.5 h-3.5 text-slate-500" />
              <span>{timeSeriesBuffer.length} pts (60s window)</span>
            </div>
          </div>
        </div>

        {/* Recharts Chart Canvas */}
        <div className="w-full h-64 pt-2">
          {timeSeriesBuffer.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={timeSeriesBuffer} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                <XAxis 
                  dataKey="timeStr" 
                  stroke="#64748b" 
                  fontSize={10} 
                  tickLine={false} 
                  minTickGap={20}
                />
                <YAxis 
                  domain={[-1, 1]} 
                  stroke="#64748b" 
                  fontSize={10} 
                  tickLine={false} 
                  ticks={[-1, -0.5, 0, 0.5, 1]}
                />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: '#0f172a', 
                    borderColor: '#334155', 
                    borderRadius: '0.75rem', 
                    color: '#f8fafc',
                    fontSize: '12px',
                    boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.5)'
                  }}
                  labelStyle={{ color: '#94a3b8', fontWeight: 'bold' }}
                />
                <Legend 
                  verticalAlign="top" 
                  align="right" 
                  wrapperStyle={{ fontSize: '11px', paddingTop: '0px', paddingBottom: '10px' }} 
                />
                <Line 
                  type="monotone" 
                  dataKey="valence" 
                  name="Valence (-1.0 to +1.0)" 
                  stroke="#06b6d4" 
                  strokeWidth={2} 
                  dot={false} 
                  isAnimationActive={false} 
                />
                <Line 
                  type="monotone" 
                  dataKey="engagement" 
                  name="Engagement (0.0 to 1.0)" 
                  stroke="#a855f7" 
                  strokeWidth={2} 
                  dot={false} 
                  isAnimationActive={false} 
                />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <div className="w-full h-full flex items-center justify-center text-slate-500 text-xs font-mono">
              Initializing real-time 60s biometric stream...
            </div>
          )}
        </div>
      </div>

      {/* FACS Action Unit Monitor Grid */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-4">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center space-x-2">
            <Microscope className="w-5 h-5 text-purple-400" />
            <h3 className="font-bold text-sm text-white">FACS Action Unit Intensity Matrix (0.0 to 1.0)</h3>
          </div>
          <span className="text-xs text-slate-400 font-mono">Paul Ekman FACS Standard</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-3">
          {faCsList.map(au => (
            <div key={au.code} className="bg-slate-950 p-3 rounded-xl border border-slate-800 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono font-bold text-cyan-400">{au.code}</span>
                <span className="text-xs font-mono font-bold text-white">{au.val.toFixed(2)}</span>
              </div>
              <span className="text-[11px] font-medium text-slate-300 block truncate">{au.name}</span>
              <div className="w-full bg-slate-900 rounded-full h-1.5 overflow-hidden border border-slate-800">
                <div
                  className="h-full bg-purple-500 transition-all duration-200"
                  style={{ width: `${au.val * 100}%` }}
                />
              </div>
              <span className="text-[9px] text-slate-500 block truncate">{au.desc}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Raw Landmark Matrix & Micro-Expression Monitor */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Raw Landmark Coordinates Table */}
        <div className="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-sm text-white flex items-center space-x-2">
              <Table className="w-4 h-4 text-cyan-400" />
              <span>Raw 3D Landmark Matrix Stream (468 Mesh Points)</span>
            </h3>
            <span className="text-xs text-slate-400 font-mono">{rawLandmarks.length} Landmarks</span>
          </div>

          <div className="bg-slate-950 rounded-xl border border-slate-800 overflow-x-auto max-h-56">
            <table className="w-full text-left text-xs font-mono">
              <thead className="bg-slate-900 text-slate-400 sticky top-0 border-b border-slate-800">
                <tr>
                  <th className="px-3 py-2">Point ID</th>
                  <th className="px-3 py-2">X (Normalized)</th>
                  <th className="px-3 py-2">Y (Normalized)</th>
                  <th className="px-3 py-2">Z (Depth)</th>
                  <th className="px-3 py-2">Anatomical Association</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 text-slate-300">
                {rawLandmarks.slice(0, 12).map((pt, idx) => (
                  <tr key={idx} className="hover:bg-slate-900/50">
                    <td className="px-3 py-1.5 font-bold text-cyan-400">#{idx}</td>
                    <td className="px-3 py-1.5">{pt.x.toFixed(4)}</td>
                    <td className="px-3 py-1.5">{pt.y.toFixed(4)}</td>
                    <td className="px-3 py-1.5">{pt.z ? pt.z.toFixed(4) : '0.0000'}</td>
                    <td className="px-3 py-1.5 text-slate-400 font-sans text-[11px]">
                      {idx === 1 ? 'Nose Tip' : idx === 152 ? 'Chin Base' : idx === 33 ? 'Left Eye Corner' : idx === 362 ? 'Right Eye Corner' : `Face Landmark #${idx}`}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Clinical Statistics & Research Import Code Snippets */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-4">
          <h3 className="font-bold text-sm text-white flex items-center space-x-2">
            <Zap className="w-4 h-4 text-amber-400" />
            <span>Research Tool Import Snippets</span>
          </h3>

          <div className="space-y-3 font-mono text-xs">
            <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 space-y-1">
              <span className="text-slate-400 text-[10px] block font-bold text-cyan-400">Python (Pandas)</span>
              <code className="text-slate-300 text-[11px] block bg-slate-900 p-1.5 rounded select-all overflow-x-auto">
                import pandas as pd<br/>
                df = pd.read_csv("session.csv")
              </code>
            </div>

            <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 space-y-1">
              <span className="text-slate-400 text-[10px] block font-bold text-purple-400">R Statistical Environment</span>
              <code className="text-slate-300 text-[11px] block bg-slate-900 p-1.5 rounded select-all overflow-x-auto">
                df &lt;- read.csv("session.csv")<br/>
                plot(df$ear_avg, type="l")
              </code>
            </div>

            <div className="bg-slate-950 p-3 rounded-xl border border-slate-800">
              <span className="text-slate-400 text-[10px] block">Blink Frequency</span>
              <span className="text-purple-400 text-base font-bold">
                {metrics.blinkFrequencyBpm} BPM
              </span>
            </div>
          </div>
        </div>

      </div>

      {/* Save Session Modal Popup */}
      {showSaveModal && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-4 my-8">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center space-x-2.5">
                <div className="p-2 bg-emerald-950 border border-emerald-800 rounded-xl text-emerald-400">
                  <Save className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-sm text-white">Save Trial to IndexedDB</h3>
                  <p className="text-[11px] text-slate-400">Attach custom research metadata & store {recordedSession.length} frames in browser storage.</p>
                </div>
              </div>
              <button onClick={() => setShowSaveModal(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3.5 text-xs">
              <div>
                <label className="block text-slate-300 font-semibold mb-1 flex items-center space-x-1">
                  <FlaskConical className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Experiment / Trial Name <span className="text-emerald-400">*</span></span>
                </label>
                <input
                  type="text"
                  placeholder={`e.g. Cognitive Stress Task Trial #${savedSessions.length + 1}`}
                  value={experimentNameInput}
                  onChange={e => setExperimentNameInput(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white placeholder-slate-600 focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1 flex items-center space-x-1">
                    <User className="w-3.5 h-3.5 text-cyan-400" />
                    <span>Researcher / Student Name</span>
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Alex Chen, Lab Lead"
                    value={researcherNameInput}
                    onChange={e => setResearcherNameInput(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white placeholder-slate-600 focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-slate-300 font-semibold mb-1 flex items-center space-x-1">
                    <User className="w-3.5 h-3.5 text-amber-400" />
                    <span>Subject / Participant ID</span>
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. SUBJ-2026-042"
                    value={subjectIdInput}
                    onChange={e => setSubjectIdInput(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white placeholder-slate-600 focus:outline-none focus:border-emerald-500 font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1 flex items-center space-x-1">
                  <Tag className="w-3.5 h-3.5 text-purple-400" />
                  <span>Experiment Tags / Conditions</span>
                </label>
                <input
                  type="text"
                  placeholder="e.g. baseline, high-stress, FACS-AU04, fatigue-study"
                  value={tagsInput}
                  onChange={e => setTagsInput(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white placeholder-slate-600 focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1 flex items-center space-x-1">
                  <FileText className="w-3.5 h-3.5 text-slate-400" />
                  <span>Researcher Notes & Experimental Observations</span>
                </label>
                <textarea
                  placeholder="e.g. Subject completed 3-minute N-Back cognitive arithmetic task. Noted elevated MAR during speech segments and increased blink rate..."
                  value={researcherNotesInput}
                  onChange={e => setResearcherNotesInput(e.target.value)}
                  rows={3}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white placeholder-slate-600 focus:outline-none focus:border-emerald-500 resize-none"
                />
              </div>

              <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 font-mono text-[11px] text-slate-400 space-y-1">
                <div className="flex justify-between">
                  <span>Buffered Frame Count:</span>
                  <span className="text-cyan-400 font-bold">{recordedSession.length} frames</span>
                </div>
                <div className="flex justify-between">
                  <span>Estimated Duration:</span>
                  <span className="text-purple-400 font-bold">{durationSec.toFixed(1)} seconds</span>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end space-x-2 pt-2 border-t border-slate-800">
              <button
                onClick={() => setShowSaveModal(false)}
                className="px-4 py-2 rounded-xl text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-300 transition-all"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveCurrentSessionToDb}
                disabled={isSavingToDb}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 text-white transition-all shadow-md flex items-center space-x-1.5"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{isSavingToDb ? 'Saving...' : 'Save Session to IndexedDB'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Metadata Modal Popup */}
      {editingSession && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-4 my-8">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center space-x-2.5">
                <div className="p-2 bg-amber-950 border border-amber-800 rounded-xl text-amber-400">
                  <Edit className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-sm text-white">Edit Trial Metadata</h3>
                  <p className="text-[11px] text-slate-400">Update metadata for session <span className="font-mono text-cyan-400">{editingSession.id}</span></p>
                </div>
              </div>
              <button onClick={() => setEditingSession(null)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3.5 text-xs">
              <div>
                <label className="block text-slate-300 font-semibold mb-1 flex items-center space-x-1">
                  <FlaskConical className="w-3.5 h-3.5 text-amber-400" />
                  <span>Experiment Name / Title</span>
                </label>
                <input
                  type="text"
                  value={editExpName}
                  onChange={e => setEditExpName(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white placeholder-slate-600 focus:outline-none focus:border-amber-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1 flex items-center space-x-1">
                    <User className="w-3.5 h-3.5 text-cyan-400" />
                    <span>Researcher Name</span>
                  </label>
                  <input
                    type="text"
                    value={editResName}
                    onChange={e => setEditResName(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white placeholder-slate-600 focus:outline-none focus:border-amber-500"
                  />
                </div>

                <div>
                  <label className="block text-slate-300 font-semibold mb-1 flex items-center space-x-1">
                    <User className="w-3.5 h-3.5 text-amber-400" />
                    <span>Subject / Participant ID</span>
                  </label>
                  <input
                    type="text"
                    value={editSubjId}
                    onChange={e => setEditSubjId(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white placeholder-slate-600 focus:outline-none focus:border-amber-500 font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1 flex items-center space-x-1">
                  <Tag className="w-3.5 h-3.5 text-purple-400" />
                  <span>Tags / Conditions</span>
                </label>
                <input
                  type="text"
                  value={editTags}
                  onChange={e => setEditTags(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white placeholder-slate-600 focus:outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1 flex items-center space-x-1">
                  <FileText className="w-3.5 h-3.5 text-slate-400" />
                  <span>Researcher Notes</span>
                </label>
                <textarea
                  value={editNotes}
                  onChange={e => setEditNotes(e.target.value)}
                  rows={3}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white placeholder-slate-600 focus:outline-none focus:border-amber-500 resize-none"
                />
              </div>
            </div>

            <div className="flex items-center justify-end space-x-2 pt-2 border-t border-slate-800">
              <button
                onClick={() => setEditingSession(null)}
                className="px-4 py-2 rounded-xl text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-300 transition-all"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveEditedMetadata}
                disabled={isUpdatingMetadata}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-amber-600 hover:bg-amber-500 text-white transition-all shadow-md flex items-center space-x-1.5"
              >
                <Check className="w-3.5 h-3.5" />
                <span>{isUpdatingMetadata ? 'Updating...' : 'Save Metadata Changes'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Inspect Stored Session Modal */}
      {activeInspectedSession && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-3xl w-full p-6 shadow-2xl space-y-5 my-8">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center space-x-3">
                <div className="p-2.5 bg-cyan-950 border border-cyan-800 rounded-xl text-cyan-400">
                  <Eye className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center space-x-2">
                    <h3 className="font-bold text-base text-white">{activeInspectedSession.experimentName || activeInspectedSession.title}</h3>
                    <button
                      onClick={() => handleOpenEditMetadataModal(activeInspectedSession)}
                      className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-[10px] text-amber-400 border border-slate-700 flex items-center space-x-1"
                    >
                      <Edit className="w-3 h-3" />
                      <span>Edit Meta</span>
                    </button>
                  </div>
                  <p className="text-xs text-slate-400">
                    Recorded {new Date(activeInspectedSession.createdAtMs).toLocaleString()} • {activeInspectedSession.frameCount} frames ({activeInspectedSession.durationSeconds}s)
                  </p>
                </div>
              </div>
              <button onClick={() => setActiveInspectedSession(null)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Custom Research Metadata Row */}
            <div className="flex flex-wrap items-center gap-2 text-xs">
              {activeInspectedSession.subjectId && (
                <span className="px-2.5 py-1 rounded-lg bg-amber-950/80 border border-amber-800/80 text-amber-300 font-mono flex items-center space-x-1">
                  <User className="w-3.5 h-3.5" />
                  <span>Subject: {activeInspectedSession.subjectId}</span>
                </span>
              )}
              {activeInspectedSession.researcherName && (
                <span className="px-2.5 py-1 rounded-lg bg-cyan-950/80 border border-cyan-800/80 text-cyan-300 font-mono">
                  Researcher: {activeInspectedSession.researcherName}
                </span>
              )}
              {activeInspectedSession.tags && (
                <span className="px-2.5 py-1 rounded-lg bg-slate-950 border border-slate-800 text-slate-300 font-mono flex items-center space-x-1">
                  <Tag className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Tags: {activeInspectedSession.tags}</span>
                </span>
              )}
            </div>

            {/* Notes if any */}
            {(activeInspectedSession.researcherNotes || activeInspectedSession.notes) && (
              <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 text-xs text-slate-300 italic flex items-start space-x-2">
                <FileText className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
                <span>"{activeInspectedSession.researcherNotes || activeInspectedSession.notes}"</span>
              </div>
            )}

            {/* Summary Statistics Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 font-mono text-xs">
              <div className="bg-slate-950 p-3 rounded-xl border border-slate-800">
                <span className="text-[10px] text-slate-500 block">Dominant Emotion</span>
                <span className="text-purple-400 font-bold text-sm">{activeInspectedSession.summaryStats.dominantEmotion}</span>
              </div>
              <div className="bg-slate-950 p-3 rounded-xl border border-slate-800">
                <span className="text-[10px] text-slate-500 block">Avg Valence</span>
                <span className="text-cyan-400 font-bold text-sm">
                  {activeInspectedSession.summaryStats.avgValence >= 0 ? `+${activeInspectedSession.summaryStats.avgValence}` : activeInspectedSession.summaryStats.avgValence}
                </span>
              </div>
              <div className="bg-slate-950 p-3 rounded-xl border border-slate-800">
                <span className="text-[10px] text-slate-500 block">Avg Engagement</span>
                <span className="text-emerald-400 font-bold text-sm">
                  {(activeInspectedSession.summaryStats.avgEngagement * 100).toFixed(0)}%
                </span>
              </div>
              <div className="bg-slate-950 p-3 rounded-xl border border-slate-800">
                <span className="text-[10px] text-slate-500 block">Avg EAR / MAR</span>
                <span className="text-amber-400 font-bold text-sm">
                  {activeInspectedSession.summaryStats.avgEar} / {activeInspectedSession.summaryStats.avgMar}
                </span>
              </div>
            </div>

            {/* Time Series Chart Preview for this Session */}
            <div className="space-y-2">
              <h4 className="text-xs font-bold text-slate-300 flex items-center space-x-1.5">
                <TrendingUp className="w-4 h-4 text-cyan-400" />
                <span>Session Biometric Dynamics (Valence & Engagement)</span>
              </h4>
              <div className="w-full h-48 bg-slate-950 p-2 rounded-xl border border-slate-800">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={activeInspectedSession.frames.map((f, i) => ({
                    frame: i + 1,
                    valence: Number((f.metrics.valence ?? 0).toFixed(3)),
                    engagement: Number((f.metrics.engagement ?? 0).toFixed(3))
                  }))}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                    <XAxis dataKey="frame" stroke="#64748b" fontSize={10} />
                    <YAxis domain={[-1, 1]} stroke="#64748b" fontSize={10} />
                    <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', color: '#fff', fontSize: '12px' }} />
                    <Line type="monotone" dataKey="valence" name="Valence" stroke="#06b6d4" strokeWidth={2} dot={false} />
                    <Line type="monotone" dataKey="engagement" name="Engagement" stroke="#a855f7" strokeWidth={2} dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Frame Table Sample */}
            <div className="space-y-2">
              <h4 className="text-xs font-bold text-slate-300 flex items-center space-x-1.5">
                <Table className="w-4 h-4 text-purple-400" />
                <span>Frame Log Preview (First 10 Frames)</span>
              </h4>
              <div className="bg-slate-950 rounded-xl border border-slate-800 overflow-x-auto max-h-40 font-mono text-[11px]">
                <table className="w-full text-left">
                  <thead className="bg-slate-900 text-slate-400 border-b border-slate-800">
                    <tr>
                      <th className="px-3 py-1.5">Frame #</th>
                      <th className="px-3 py-1.5">Time ISO</th>
                      <th className="px-3 py-1.5">Emotion</th>
                      <th className="px-3 py-1.5">Valence</th>
                      <th className="px-3 py-1.5">EAR</th>
                      <th className="px-3 py-1.5">MAR</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60 text-slate-300">
                    {activeInspectedSession.frames.slice(0, 10).map((f) => (
                      <tr key={f.frameId} className="hover:bg-slate-900/50">
                        <td className="px-3 py-1 text-cyan-400 font-bold">#{f.frameId}</td>
                        <td className="px-3 py-1 text-slate-400 text-[10px]">{f.timestampIso.split('T')[1]?.slice(0, 8)}</td>
                        <td className="px-3 py-1 text-purple-400">{f.metrics.dominantEmotion}</td>
                        <td className="px-3 py-1">{f.metrics.valence?.toFixed(3)}</td>
                        <td className="px-3 py-1 text-emerald-400">{f.metrics.earAverage?.toFixed(3)}</td>
                        <td className="px-3 py-1 text-amber-400">{f.metrics.marAverage?.toFixed(3)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="flex items-center justify-between border-t border-slate-800 pt-3">
              <span className="text-[11px] text-slate-500 font-mono">ID: {activeInspectedSession.id}</span>
              <div className="flex items-center space-x-2">
                {savedSessions.length >= 2 && (
                  <button
                    onClick={() => {
                      const inspectedId = activeInspectedSession.id;
                      setActiveInspectedSession(null);
                      handleOpenCompareModal(inspectedId);
                    }}
                    className="px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-purple-950/90 hover:bg-purple-900 border border-purple-800 text-purple-200 transition-all flex items-center space-x-1.5"
                  >
                    <GitCompare className="w-3.5 h-3.5 text-purple-400" />
                    <span>Compare Trial</span>
                  </button>
                )}
                <button
                  onClick={() => handleDownloadSingleStoredCSV(activeInspectedSession)}
                  className="px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-cyan-600 hover:bg-cyan-500 text-white transition-all shadow flex items-center space-x-1.5"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download Trial CSV</span>
                </button>
                <button
                  onClick={() => setActiveInspectedSession(null)}
                  className="px-3 py-1.5 rounded-xl text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-300 transition-all"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Side-by-Side Trial Comparison Modal */}
      {showCompareModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-5xl w-full p-6 shadow-2xl space-y-6 my-8">
            
            {/* Modal Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-800 pb-4 gap-3">
              <div className="flex items-center space-x-3">
                <div className="p-2.5 bg-cyan-950 border border-cyan-800 rounded-xl text-cyan-400">
                  <GitCompare className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="font-bold text-base text-white flex items-center space-x-2">
                    <span>Side-by-Side Behavioral Trial Comparison</span>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-purple-950 text-purple-300 border border-purple-800">
                      IndexedDB Overlaid Analytics
                    </span>
                  </h3>
                  <p className="text-xs text-slate-400">
                    Compare two experimental trials directly. Overlay time-series biometric streams on Recharts and evaluate statistical behavioral deltas.
                  </p>
                </div>
              </div>

              <div className="flex items-center space-x-2">
                {sessionA && sessionB && (
                  <button
                    onClick={handleExportComparisonCSV}
                    className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-purple-600 hover:bg-purple-500 text-white transition-all shadow flex items-center space-x-1.5"
                    title="Export comparison report and frame-by-frame aligned time-series to CSV"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Export Comparison CSV</span>
                  </button>
                )}
                <button
                  onClick={() => setShowCompareModal(false)}
                  className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Trial Selectors Bar */}
            <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-3">
              <div className="grid grid-cols-1 md:grid-cols-11 gap-3 items-center">
                
                {/* Session A Selector */}
                <div className="md:col-span-5 space-y-1">
                  <label className="text-xs font-bold text-cyan-400 flex items-center space-x-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-cyan-500" />
                    <span>Session A (Cyan Stream)</span>
                  </label>
                  <select
                    value={compareSessionAId}
                    onChange={e => setCompareSessionAId(e.target.value)}
                    className="w-full bg-slate-900 border border-cyan-800/80 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-400 font-mono"
                  >
                    {savedSessions.map(s => (
                      <option key={`a_${s.id}`} value={s.id}>
                        {s.experimentName || s.title} {s.subjectId ? `[Subj: ${s.subjectId}]` : ''} ({s.frameCount}f / {s.durationSeconds}s)
                      </option>
                    ))}
                  </select>
                </div>

                {/* Swap Button */}
                <div className="md:col-span-1 text-center pt-3 md:pt-4">
                  <button
                    onClick={handleSwapCompareSessions}
                    className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700 transition-all shadow"
                    title="Swap Session A and Session B"
                  >
                    <ArrowRightLeft className="w-4 h-4 mx-auto" />
                  </button>
                </div>

                {/* Session B Selector */}
                <div className="md:col-span-5 space-y-1">
                  <label className="text-xs font-bold text-amber-400 flex items-center space-x-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
                    <span>Session B (Amber Stream)</span>
                  </label>
                  <select
                    value={compareSessionBId}
                    onChange={e => setCompareSessionBId(e.target.value)}
                    className="w-full bg-slate-900 border border-amber-800/80 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-400 font-mono"
                  >
                    {savedSessions.map(s => (
                      <option key={`b_${s.id}`} value={s.id}>
                        {s.experimentName || s.title} {s.subjectId ? `[Subj: ${s.subjectId}]` : ''} ({s.frameCount}f / {s.durationSeconds}s)
                      </option>
                    ))}
                  </select>
                </div>

              </div>
            </div>

            {/* Overlaid Recharts Metric Chart Section */}
            {sessionA && sessionB && (
              <div className="space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <h4 className="text-xs font-bold text-slate-200 flex items-center space-x-1.5">
                    <TrendingUp className="w-4 h-4 text-cyan-400" />
                    <span>Overlaid Time-Series Biometric Stream</span>
                  </h4>

                  {/* Graph Metric Picker & Axis Settings */}
                  <div className="flex flex-wrap items-center gap-2">
                    {/* Metric Selection Tabs */}
                    <div className="bg-slate-950 p-1 rounded-xl border border-slate-800 flex flex-wrap items-center gap-1 text-[11px]">
                      {[
                        { key: 'valence', label: 'Valence' },
                        { key: 'engagement', label: 'Engagement (%)' },
                        { key: 'earAverage', label: 'EAR' },
                        { key: 'mar', label: 'MAR' },
                        { key: 'frustration', label: 'Frustration' },
                        { key: 'confusion', label: 'Confusion' },
                        { key: 'au04', label: 'FACS AU04' },
                        { key: 'au12', label: 'FACS AU12' },
                        { key: 'pitch', label: 'Head Pitch' }
                      ].map(m => (
                        <button
                          key={m.key}
                          onClick={() => setCompareMetricKey(m.key as any)}
                          className={`px-2.5 py-1 rounded-lg font-medium transition-all ${
                            compareMetricKey === m.key
                              ? 'bg-purple-600 text-white shadow'
                              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
                          }`}
                        >
                          {m.label}
                        </button>
                      ))}
                    </div>

                    {/* X-Axis Mode Toggle */}
                    <div className="bg-slate-950 p-1 rounded-xl border border-slate-800 flex items-center space-x-1 text-[11px] font-mono">
                      <button
                        onClick={() => setCompareXAxisMode('frame')}
                        className={`px-2 py-1 rounded-lg transition-all ${
                          compareXAxisMode === 'frame' ? 'bg-slate-800 text-white' : 'text-slate-500 hover:text-slate-300'
                        }`}
                      >
                        Frames
                      </button>
                      <button
                        onClick={() => setCompareXAxisMode('time')}
                        className={`px-2 py-1 rounded-lg transition-all ${
                          compareXAxisMode === 'time' ? 'bg-slate-800 text-white' : 'text-slate-500 hover:text-slate-300'
                        }`}
                      >
                        Seconds
                      </button>
                    </div>
                  </div>
                </div>

                {/* Overlaid Recharts Line Chart */}
                <div className="w-full h-64 bg-slate-950 p-3 rounded-2xl border border-slate-800">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={comparisonGraphData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                      <XAxis dataKey="timeLabel" stroke="#64748b" fontSize={10} />
                      <YAxis stroke="#64748b" fontSize={10} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#0f172a',
                          borderColor: '#334155',
                          borderRadius: '0.75rem',
                          color: '#fff',
                          fontSize: '12px',
                          boxShadow: '0 10px 25px -5px rgba(0,0,0,0.5)'
                        }}
                      />
                      <Legend
                        verticalAlign="top"
                        height={36}
                        wrapperStyle={{ fontSize: '11px', color: '#94a3b8' }}
                      />
                      <Line
                        type="monotone"
                        dataKey="valA"
                        name={`Session A: ${sessionA.experimentName || sessionA.title}`}
                        stroke="#06b6d4"
                        strokeWidth={2.5}
                        dot={false}
                        connectNulls
                      />
                      <Line
                        type="monotone"
                        dataKey="valB"
                        name={`Session B: ${sessionB.experimentName || sessionB.title}`}
                        stroke="#f59e0b"
                        strokeWidth={2.5}
                        dot={false}
                        connectNulls
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>
            )}

            {/* Side-by-Side Metric Comparison & Behavioral Delta Analysis Cards */}
            {sessionA && sessionB && (
              <div className="space-y-3">
                <h4 className="text-xs font-bold text-slate-200 flex items-center space-x-1.5">
                  <Scale className="w-4 h-4 text-purple-400" />
                  <span>Behavioral Summary & Statistical Delta Comparison</span>
                </h4>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  
                  {/* Session A Card */}
                  <div className="bg-slate-950 p-4 rounded-xl border border-cyan-800/80 space-y-3 font-mono text-xs">
                    <div className="border-b border-cyan-900/60 pb-2">
                      <span className="text-[10px] text-cyan-400 font-bold uppercase tracking-wider block">Session A</span>
                      <h5 className="font-bold text-sm text-white truncate">{sessionA.experimentName || sessionA.title}</h5>
                      <p className="text-[10px] text-slate-400 truncate">
                        ID: {sessionA.id} • {sessionA.frameCount} frames ({sessionA.durationSeconds}s)
                      </p>
                    </div>

                    <div className="space-y-1.5 text-[11px]">
                      {sessionA.subjectId && (
                        <div className="flex justify-between text-slate-300">
                          <span className="text-slate-500">Subject ID:</span>
                          <span className="font-bold text-amber-300">{sessionA.subjectId}</span>
                        </div>
                      )}
                      {sessionA.researcherName && (
                        <div className="flex justify-between text-slate-300">
                          <span className="text-slate-500">Researcher:</span>
                          <span className="text-cyan-300">{sessionA.researcherName}</span>
                        </div>
                      )}
                      <div className="flex justify-between text-slate-300">
                        <span className="text-slate-500">Dominant Emotion:</span>
                        <span className="font-bold text-purple-300">{sessionA.summaryStats.dominantEmotion}</span>
                      </div>
                      <div className="flex justify-between text-slate-300">
                        <span className="text-slate-500">Avg Valence:</span>
                        <span className="font-bold text-cyan-400">
                          {sessionA.summaryStats.avgValence >= 0 ? `+${sessionA.summaryStats.avgValence}` : sessionA.summaryStats.avgValence}
                        </span>
                      </div>
                      <div className="flex justify-between text-slate-300">
                        <span className="text-slate-500">Avg Engagement:</span>
                        <span className="font-bold text-purple-400">
                          {(sessionA.summaryStats.avgEngagement * 100).toFixed(1)}%
                        </span>
                      </div>
                      <div className="flex justify-between text-slate-300">
                        <span className="text-slate-500">Avg EAR / MAR:</span>
                        <span className="text-emerald-400">
                          {sessionA.summaryStats.avgEar} / {sessionA.summaryStats.avgMar}
                        </span>
                      </div>
                    </div>

                    {(sessionA.researcherNotes || sessionA.notes) && (
                      <p className="text-[10px] text-slate-400 italic bg-slate-900 p-2 rounded-lg border border-slate-800">
                        "{sessionA.researcherNotes || sessionA.notes}"
                      </p>
                    )}
                  </div>

                  {/* Behavioral Delta Analysis Card (Middle) */}
                  <div className="bg-slate-950 p-4 rounded-xl border border-purple-800/80 space-y-3 font-mono text-xs flex flex-col justify-between">
                    <div>
                      <div className="border-b border-purple-900/60 pb-2">
                        <span className="text-[10px] text-purple-400 font-bold uppercase tracking-wider block">Behavioral Delta (Δ = B - A)</span>
                        <h5 className="font-bold text-sm text-white">Statistical Variance</h5>
                      </div>

                      <div className="space-y-2 mt-3 text-[11px]">
                        {/* Valence Delta */}
                        {(() => {
                          const deltaVal = sessionB.summaryStats.avgValence - sessionA.summaryStats.avgValence;
                          return (
                            <div className="flex items-center justify-between bg-slate-900 p-2 rounded-lg border border-slate-800">
                              <span className="text-slate-400">Δ Valence:</span>
                              <span className={`font-bold ${deltaVal >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                                {deltaVal >= 0 ? `+${deltaVal.toFixed(3)}` : deltaVal.toFixed(3)}
                              </span>
                            </div>
                          );
                        })()}

                        {/* Engagement Delta */}
                        {(() => {
                          const deltaEng = (sessionB.summaryStats.avgEngagement - sessionA.summaryStats.avgEngagement) * 100;
                          return (
                            <div className="flex items-center justify-between bg-slate-900 p-2 rounded-lg border border-slate-800">
                              <span className="text-slate-400">Δ Engagement:</span>
                              <span className={`font-bold ${deltaEng >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                                {deltaEng >= 0 ? `+${deltaEng.toFixed(1)}%` : `${deltaEng.toFixed(1)}%`}
                              </span>
                            </div>
                          );
                        })()}

                        {/* EAR / MAR Deltas */}
                        <div className="flex items-center justify-between bg-slate-900 p-2 rounded-lg border border-slate-800">
                          <span className="text-slate-400">Δ EAR / Δ MAR:</span>
                          <span className="font-bold text-amber-300">
                            {(sessionB.summaryStats.avgEar - sessionA.summaryStats.avgEar).toFixed(3)} / {(sessionB.summaryStats.avgMar - sessionA.summaryStats.avgMar).toFixed(3)}
                          </span>
                        </div>

                        {/* Emotion Shift Indicator */}
                        <div className="bg-slate-900 p-2 rounded-lg border border-slate-800 space-y-1">
                          <span className="text-[10px] text-slate-500 block">Emotion State Transition:</span>
                          <div className="flex items-center space-x-2 text-xs">
                            <span className="text-cyan-400 font-bold">{sessionA.summaryStats.dominantEmotion}</span>
                            <span className="text-slate-500">➔</span>
                            <span className="text-amber-400 font-bold">{sessionB.summaryStats.dominantEmotion}</span>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="p-2.5 rounded-lg bg-purple-950/40 border border-purple-800/60 text-[11px] text-purple-200 font-sans mt-3">
                      <strong className="block text-[10px] font-mono text-purple-300 uppercase font-bold mb-0.5">Automated Finding:</strong>
                      {sessionA.id === sessionB.id ? (
                        <span>Selecting two distinct sessions allows comparing baseline vs task-loaded trial responses.</span>
                      ) : sessionB.summaryStats.avgEngagement > sessionA.summaryStats.avgEngagement ? (
                        <span>Trial B exhibited higher cognitive engagement (+{((sessionB.summaryStats.avgEngagement - sessionA.summaryStats.avgEngagement) * 100).toFixed(1)}%) than Trial A.</span>
                      ) : (
                        <span>Trial A demonstrated higher cognitive focus than Trial B.</span>
                      )}
                    </div>
                  </div>

                  {/* Session B Card */}
                  <div className="bg-slate-950 p-4 rounded-xl border border-amber-800/80 space-y-3 font-mono text-xs">
                    <div className="border-b border-amber-900/60 pb-2">
                      <span className="text-[10px] text-amber-400 font-bold uppercase tracking-wider block">Session B</span>
                      <h5 className="font-bold text-sm text-white truncate">{sessionB.experimentName || sessionB.title}</h5>
                      <p className="text-[10px] text-slate-400 truncate">
                        ID: {sessionB.id} • {sessionB.frameCount} frames ({sessionB.durationSeconds}s)
                      </p>
                    </div>

                    <div className="space-y-1.5 text-[11px]">
                      {sessionB.subjectId && (
                        <div className="flex justify-between text-slate-300">
                          <span className="text-slate-500">Subject ID:</span>
                          <span className="font-bold text-amber-300">{sessionB.subjectId}</span>
                        </div>
                      )}
                      {sessionB.researcherName && (
                        <div className="flex justify-between text-slate-300">
                          <span className="text-slate-500">Researcher:</span>
                          <span className="text-cyan-300">{sessionB.researcherName}</span>
                        </div>
                      )}
                      <div className="flex justify-between text-slate-300">
                        <span className="text-slate-500">Dominant Emotion:</span>
                        <span className="font-bold text-amber-300">{sessionB.summaryStats.dominantEmotion}</span>
                      </div>
                      <div className="flex justify-between text-slate-300">
                        <span className="text-slate-500">Avg Valence:</span>
                        <span className="font-bold text-cyan-400">
                          {sessionB.summaryStats.avgValence >= 0 ? `+${sessionB.summaryStats.avgValence}` : sessionB.summaryStats.avgValence}
                        </span>
                      </div>
                      <div className="flex justify-between text-slate-300">
                        <span className="text-slate-500">Avg Engagement:</span>
                        <span className="font-bold text-purple-400">
                          {(sessionB.summaryStats.avgEngagement * 100).toFixed(1)}%
                        </span>
                      </div>
                      <div className="flex justify-between text-slate-300">
                        <span className="text-slate-500">Avg EAR / MAR:</span>
                        <span className="text-emerald-400">
                          {sessionB.summaryStats.avgEar} / {sessionB.summaryStats.avgMar}
                        </span>
                      </div>
                    </div>

                    {(sessionB.researcherNotes || sessionB.notes) && (
                      <p className="text-[10px] text-slate-400 italic bg-slate-900 p-2 rounded-lg border border-slate-800">
                        "{sessionB.researcherNotes || sessionB.notes}"
                      </p>
                    )}
                  </div>

                </div>
              </div>
            )}

            {/* Modal Footer */}
            <div className="flex items-center justify-between border-t border-slate-800 pt-3">
              <span className="text-[11px] text-slate-500 font-mono">
                Showing {comparisonGraphData.length} synchronized data points across trials
              </span>
              <button
                onClick={() => setShowCompareModal(false)}
                className="px-4 py-2 rounded-xl text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-300 transition-all"
              >
                Close Comparison
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
};

