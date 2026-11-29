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
import { StoredSessionTrendsChart } from './StoredSessionTrendsChart';
import {
  BiometricTrendMetricKey,
  CSV_EXPORT_OPTION_CARDS,
  CsvOptionCardConfig,
  FACS_ACTION_UNIT_DEFINITIONS,
  KEY_LANDMARK_ANATOMY_MAP,
  RESEARCH_IMPORT_SNIPPETS,
} from '../data/biometricConfig';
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
  CheckSquare,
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
  FileText,
  Check,
  X,
  AlertCircle,
  CheckCircle2,
  Edit,
  User,
  Tag,
  FlaskConical,
  GitCompare,
  BookOpen
} from 'lucide-react';

function renderCsvOptionIcon(iconName: CsvOptionCardConfig['iconName'], colorClass: string) {
  const cls = `w-3.5 h-3.5 ${colorClass}`;
  switch (iconName) {
    case 'clock':
      return <Clock className={cls} />;
    case 'eye':
      return <Eye className={cls} />;
    case 'smile':
      return <Smile className={cls} />;
    case 'move':
      return <Move className={cls} />;
    case 'brain':
      return <Brain className={cls} />;
    case 'shield':
      return <ShieldCheck className={cls} />;
    case 'activity':
      return <Activity className={cls} />;
    case 'binary':
      return <Binary className={cls} />;
  }
}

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
  const [selectedTrendSessionId, setSelectedTrendSessionId] = useState<string>('');
  const [trendChartMode, setTrendChartMode] = useState<'single' | 'compare'>('single');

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

  // Inline LineChart Comparison Overlay State
  const [compareSessionAId, setCompareSessionAId] = useState<string>('');
  const [compareSessionBId, setCompareSessionBId] = useState<string>('');
  const [compareMetricKey, setCompareMetricKey] = useState<BiometricTrendMetricKey>('valence_arousal');
  const [compareXAxisMode, setCompareXAxisMode] = useState<'time' | 'frame'>('time');

  // Switch the existing IndexedDB LineChart into Compare Overlay mode and scroll to it
  const handleOpenCompareOverlay = (initialAId?: string, initialBId?: string) => {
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
    setTrendChartMode('compare');

    const chartEl = document.getElementById('stored-session-trends-chart');
    if (chartEl) {
      chartEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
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
    const filename = `KayBiT_Current_Session_Metrics_${timestampStr}.csv`;
    downloadFile(filename, csvContent, 'text/csv;charset=utf-8;');
    setDbNotification({
      type: 'success',
      message: `Exported ${framesToExport.length} frame${framesToExport.length === 1 ? '' : 's'} to ${filename} for R, Python, SPSS, or Excel.`,
    });
    setTimeout(() => setDbNotification(null), 4000);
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

            {/* Export Current Session Metrics CSV (R / Python / SPSS / Excel) */}
            <button
              onClick={handleDownloadCurrentSessionMetricsCSV}
              className="bg-cyan-600 hover:bg-cyan-500 text-white font-semibold px-3.5 py-2 rounded-xl text-xs flex items-center space-x-1.5 transition-all shadow-md cursor-pointer"
              title="Export current session's biometric metrics to CSV for external research tools (R, Python/Pandas, SPSS, Excel)"
            >
              <Download className="w-3.5 h-3.5" />
              <span>
                Export Current Session CSV ({recordedSession.length > 0 ? `${recordedSession.length}f` : 'Live'})
              </span>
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
            {CSV_EXPORT_OPTION_CARDS.map(card => {
              const isChecked = exportOptions[card.key];
              return (
                <label
                  key={card.key}
                  className={`flex items-start space-x-3 p-3 rounded-xl border transition-all cursor-pointer ${
                    isChecked
                      ? 'bg-cyan-950/30 border-cyan-800/80 text-cyan-200'
                      : 'bg-slate-950/50 border-slate-800 text-slate-400 hover:border-slate-700'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={isChecked}
                    onChange={() => toggleOption(card.key)}
                    className="mt-0.5 rounded bg-slate-900 border-slate-700 text-cyan-500 focus:ring-cyan-500 w-4 h-4"
                  />
                  <div className="space-y-0.5">
                    <span className="font-semibold text-xs text-white flex items-center space-x-1.5">
                      {renderCsvOptionIcon(card.iconName, card.iconColorClass)}
                      <span>{card.title}</span>
                    </span>
                    <p className="text-[10px] text-slate-400">{card.description}</p>
                  </div>
                </label>
              );
            })}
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

            {/* Overlay Comparison Trigger Buttons on LineChart */}
            {selectedSessionIds.length === 2 && (
              <button
                onClick={() => handleOpenCompareOverlay()}
                className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 text-white transition-all shadow flex items-center space-x-1.5 animate-pulse cursor-pointer"
                title="Overlay 2 selected trials directly on the IndexedDB LineChart"
              >
                <GitCompare className="w-3.5 h-3.5" />
                <span>Compare Selected (2)</span>
              </button>
            )}

            {savedSessions.length >= 2 && selectedSessionIds.length !== 2 && (
              <button
                onClick={() => handleOpenCompareOverlay()}
                className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-cyan-950 hover:bg-cyan-900 border border-cyan-800 text-cyan-300 transition-all flex items-center space-x-1.5 cursor-pointer"
                title="Compare two saved trials overlaid on the IndexedDB LineChart"
              >
                <GitCompare className="w-3.5 h-3.5 text-cyan-400" />
                <span>Overlay Compare</span>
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
                        onClick={() => handleOpenCompareOverlay(session.id)}
                        className="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-purple-950/80 hover:bg-purple-900 border border-purple-800 text-purple-200 transition-all flex items-center space-x-1 cursor-pointer"
                        title="Overlay this trial side-by-side with another saved trial on the LineChart"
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

      {/* IndexedDB Session Analytics & Side-by-Side Comparison Overlay LineChart */}
      <StoredSessionTrendsChart
        savedSessions={savedSessions}
        mode={trendChartMode}
        onModeChange={(nextMode) => {
          if (nextMode === 'compare' && (!compareSessionAId || !compareSessionBId) && savedSessions.length > 0) {
            setCompareSessionAId(savedSessions[0].id);
            setCompareSessionBId((savedSessions[1] || savedSessions[0]).id);
          }
          setTrendChartMode(nextMode);
        }}
        selectedSessionId={selectedTrendSessionId}
        onSelectSessionId={setSelectedTrendSessionId}
        compareSessionAId={compareSessionAId}
        onCompareSessionAIdChange={setCompareSessionAId}
        compareSessionBId={compareSessionBId}
        onCompareSessionBIdChange={setCompareSessionBId}
        compareMetricKey={compareMetricKey}
        onCompareMetricKeyChange={setCompareMetricKey}
        compareXAxisMode={compareXAxisMode}
        onCompareXAxisModeChange={setCompareXAxisMode}
      />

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
          {FACS_ACTION_UNIT_DEFINITIONS.map(au => {
            const val = au.getValue(aus);
            return (
              <div key={au.code} className="bg-slate-950 p-3 rounded-xl border border-slate-800 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-mono font-bold text-cyan-400">{au.code}</span>
                  <span className="text-xs font-mono font-bold text-white">{val.toFixed(2)}</span>
                </div>
                <span className="text-[11px] font-medium text-slate-300 block truncate">{au.name}</span>
                <div className="w-full bg-slate-900 rounded-full h-1.5 overflow-hidden border border-slate-800">
                  <div
                    className="h-full bg-purple-500 transition-all duration-200"
                    style={{ width: `${val * 100}%` }}
                  />
                </div>
                <span className="text-[9px] text-slate-500 block truncate">{au.desc}</span>
              </div>
            );
          })}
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
                      {KEY_LANDMARK_ANATOMY_MAP[idx] ?? `Face Landmark #${idx}`}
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
            {RESEARCH_IMPORT_SNIPPETS.map(snippet => (
              <div key={snippet.id} className="bg-slate-950 p-3 rounded-xl border border-slate-800 space-y-1">
                <span className={`text-[10px] block font-bold ${snippet.accentClass}`}>{snippet.title}</span>
                <code className="text-slate-300 text-[11px] block bg-slate-900 p-1.5 rounded select-all overflow-x-auto">
                  {snippet.lines.map((line, i) => (
                    <React.Fragment key={i}>
                      {line}
                      {i < snippet.lines.length - 1 && <br />}
                    </React.Fragment>
                  ))}
                </code>
              </div>
            ))}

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
                <span>Session Biometric Dynamics (Valence, Arousal &amp; Engagement)</span>
              </h4>
              <div className="w-full h-48 bg-slate-950 p-2 rounded-xl border border-slate-800">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={activeInspectedSession.frames.map((f, i) => ({
                    frame: i + 1,
                    valence: Number((f.metrics.valence ?? 0).toFixed(3)),
                    arousal: Number((f.metrics.arousal ?? 0).toFixed(3)),
                    engagement: Number((f.metrics.engagement ?? 0).toFixed(3))
                  }))}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                    <XAxis dataKey="frame" stroke="#64748b" fontSize={10} />
                    <YAxis domain={[-1, 1]} stroke="#64748b" fontSize={10} />
                    <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', color: '#fff', fontSize: '12px' }} />
                    <Legend verticalAlign="top" height={24} wrapperStyle={{ fontSize: '11px' }} />
                    <Line type="monotone" dataKey="valence" name="Valence" stroke="#06b6d4" strokeWidth={2} dot={false} />
                    <Line type="monotone" dataKey="arousal" name="Arousal" stroke="#f59e0b" strokeWidth={2} dot={false} />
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
                        <td className="px-3 py-1 text-amber-400">{f.metrics.mar?.toFixed(3)}</td>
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
                      handleOpenCompareOverlay(inspectedId);
                    }}
                    className="px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-purple-950/90 hover:bg-purple-900 border border-purple-800 text-purple-200 transition-all flex items-center space-x-1.5 cursor-pointer"
                  >
                    <GitCompare className="w-3.5 h-3.5 text-purple-400" />
                    <span>Compare on LineChart</span>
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

    </div>
  );
};

