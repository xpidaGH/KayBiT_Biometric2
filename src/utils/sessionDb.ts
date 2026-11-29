/**
 * KayBiT_Biometric2 - IndexedDB Persistent Storage for Clinical Research Sessions
 */

import { RecordedFrameData } from '../types/biometrics';

export type JournalMetricKey =
  | 'valence'
  | 'engagement'
  | 'frustration'
  | 'confusion'
  | 'earAverage'
  | 'mar'
  | 'au04'
  | 'au12';

export interface JournalAnnotation {
  id: string;
  sessionId: string;
  frameId: number;
  relativeTimeSec: number;
  timestampIso: string;
  metricKey: JournalMetricKey;
  metricLabel: string;
  metricValue: number;
  spikeType: 'peak' | 'drop' | 'threshold' | 'manual';
  spikeMagnitude?: string;
  note: string;
  author?: string;
  createdAtMs: number;
}

export interface ResearchSessionMetadata {
  experimentName?: string;
  researcherNotes?: string;
  researcherName?: string;
  subjectId?: string;
  tags?: string;
}

export interface StoredResearchSession {
  id: string;
  title: string;
  notes?: string;
  experimentName?: string;
  researcherNotes?: string;
  researcherName?: string;
  subjectId?: string;
  tags?: string;
  createdAtIso: string;
  createdAtMs: number;
  frameCount: number;
  durationSeconds: number;
  summaryStats: {
    avgValence: number;
    avgEngagement: number;
    avgEar: number;
    avgMar: number;
    dominantEmotion: string;
  };
  frames: RecordedFrameData[];
  annotations?: JournalAnnotation[];
}

const DB_NAME = 'KayBiT_ClinicalResearchSessionsDB';
const DB_VERSION = 1;
const STORE_NAME = 'research_sessions';

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        const store = db.createObjectStore(STORE_NAME, { keyPath: 'id' });
        store.createIndex('createdAtMs', 'createdAtMs', { unique: false });
      }
    };

    request.onsuccess = (event) => {
      resolve((event.target as IDBOpenDBRequest).result);
    };

    request.onerror = (event) => {
      reject((event.target as IDBOpenDBRequest).error);
    };
  });
}

/**
 * Saves a new research experiment session to IndexedDB with custom metadata
 */
export async function saveSessionToDb(
  frames: RecordedFrameData[],
  customTitle?: string,
  notes?: string,
  metadata?: ResearchSessionMetadata
): Promise<StoredResearchSession> {
  if (frames.length === 0) {
    throw new Error('Cannot save empty session.');
  }

  const db = await openDatabase();
  const now = Date.now();
  const startTime = frames[0].timestamp;
  const endTime = frames[frames.length - 1].timestamp;
  const durationSeconds = Math.max(1, Math.round((endTime - startTime) / 1000));

  // Compute summary statistics across all frames
  let totalValence = 0;
  let totalEngagement = 0;
  let totalEar = 0;
  let totalMar = 0;
  const emotionCounts: Record<string, number> = {};

  frames.forEach(f => {
    totalValence += f.metrics.valence ?? 0;
    totalEngagement += f.metrics.engagement ?? 0;
    totalEar += f.metrics.earAverage ?? 0;
    totalMar += f.metrics.mar ?? 0;
    const emo = f.metrics.dominantEmotion || 'Neutral';
    emotionCounts[emo] = (emotionCounts[emo] || 0) + 1;
  });

  const count = frames.length;
  let dominantEmotion = 'Neutral';
  let maxCount = 0;
  Object.entries(emotionCounts).forEach(([emo, cnt]) => {
    if (cnt > maxCount) {
      maxCount = cnt;
      dominantEmotion = emo;
    }
  });

  const experimentName = metadata?.experimentName || customTitle || '';
  const researcherNotes = metadata?.researcherNotes || notes || '';

  const sessionObj: StoredResearchSession = {
    id: `session_${now}_${Math.random().toString(36).substring(2, 7)}`,
    title: customTitle || experimentName || `Research Trial ${new Date(now).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}`,
    notes: researcherNotes,
    experimentName: experimentName || customTitle || `Trial ${new Date(now).toLocaleDateString()}`,
    researcherNotes: researcherNotes,
    researcherName: metadata?.researcherName || '',
    subjectId: metadata?.subjectId || '',
    tags: metadata?.tags || '',
    createdAtIso: new Date(now).toISOString(),
    createdAtMs: now,
    frameCount: count,
    durationSeconds,
    summaryStats: {
      avgValence: Number((totalValence / count).toFixed(3)),
      avgEngagement: Number((totalEngagement / count).toFixed(3)),
      avgEar: Number((totalEar / count).toFixed(3)),
      avgMar: Number((totalMar / count).toFixed(3)),
      dominantEmotion,
    },
    frames,
    annotations: [],
  };

  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    const req = store.put(sessionObj);

    req.onsuccess = () => resolve(sessionObj);
    req.onerror = () => reject(req.error);
  });
}

/**
 * Updates metadata for an existing saved session in IndexedDB
 */
export async function updateSessionMetadataInDb(
  id: string,
  updatedFields: Partial<ResearchSessionMetadata & { title: string; notes: string }>
): Promise<StoredResearchSession> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    const getReq = store.get(id);

    getReq.onsuccess = () => {
      const existing: StoredResearchSession | undefined = getReq.result;
      if (!existing) {
        reject(new Error(`Session with ID ${id} not found.`));
        return;
      }

      const updated: StoredResearchSession = {
        ...existing,
        title: updatedFields.title ?? updatedFields.experimentName ?? existing.title,
        notes: updatedFields.researcherNotes ?? updatedFields.notes ?? existing.notes,
        experimentName: updatedFields.experimentName ?? existing.experimentName ?? existing.title,
        researcherNotes: updatedFields.researcherNotes ?? existing.researcherNotes ?? existing.notes,
        researcherName: updatedFields.researcherName ?? existing.researcherName,
        subjectId: updatedFields.subjectId ?? existing.subjectId,
        tags: updatedFields.tags ?? existing.tags,
        annotations: existing.annotations ?? [],
      };

      const putReq = store.put(updated);
      putReq.onsuccess = () => resolve(updated);
      putReq.onerror = () => reject(putReq.error);
    };

    getReq.onerror = () => reject(getReq.error);
  });
}

/**
 * Adds a time-stamped Biometric Journal annotation to a saved session in IndexedDB
 */
export async function addJournalAnnotationToDb(
  sessionId: string,
  annotationInput: Omit<JournalAnnotation, 'id' | 'sessionId' | 'createdAtMs'>
): Promise<StoredResearchSession> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    const getReq = store.get(sessionId);

    getReq.onsuccess = () => {
      const existing: StoredResearchSession | undefined = getReq.result;
      if (!existing) {
        reject(new Error(`Session with ID ${sessionId} not found.`));
        return;
      }

      const now = Date.now();
      const newAnnotation: JournalAnnotation = {
        ...annotationInput,
        id: `ann_${now}_${Math.random().toString(36).substring(2, 7)}`,
        sessionId,
        createdAtMs: now,
      };

      const updatedAnnotations = [...(existing.annotations || []), newAnnotation].sort(
        (a, b) => a.frameId - b.frameId || a.createdAtMs - b.createdAtMs
      );

      const updated: StoredResearchSession = {
        ...existing,
        annotations: updatedAnnotations,
      };

      const putReq = store.put(updated);
      putReq.onsuccess = () => resolve(updated);
      putReq.onerror = () => reject(putReq.error);
    };

    getReq.onerror = () => reject(getReq.error);
  });
}

/**
 * Updates the observation note of an existing Biometric Journal annotation in IndexedDB
 */
export async function updateJournalAnnotationInDb(
  sessionId: string,
  annotationId: string,
  updatedNote: string
): Promise<StoredResearchSession> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    const getReq = store.get(sessionId);

    getReq.onsuccess = () => {
      const existing: StoredResearchSession | undefined = getReq.result;
      if (!existing) {
        reject(new Error(`Session with ID ${sessionId} not found.`));
        return;
      }

      const updatedAnnotations = (existing.annotations || []).map(ann =>
        ann.id === annotationId ? { ...ann, note: updatedNote } : ann
      );

      const updated: StoredResearchSession = {
        ...existing,
        annotations: updatedAnnotations,
      };

      const putReq = store.put(updated);
      putReq.onsuccess = () => resolve(updated);
      putReq.onerror = () => reject(putReq.error);
    };

    getReq.onerror = () => reject(getReq.error);
  });
}

/**
 * Deletes a Biometric Journal annotation from a saved session in IndexedDB
 */
export async function deleteJournalAnnotationFromDb(
  sessionId: string,
  annotationId: string
): Promise<StoredResearchSession> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    const getReq = store.get(sessionId);

    getReq.onsuccess = () => {
      const existing: StoredResearchSession | undefined = getReq.result;
      if (!existing) {
        reject(new Error(`Session with ID ${sessionId} not found.`));
        return;
      }

      const updatedAnnotations = (existing.annotations || []).filter(
        ann => ann.id !== annotationId
      );

      const updated: StoredResearchSession = {
        ...existing,
        annotations: updatedAnnotations,
      };

      const putReq = store.put(updated);
      putReq.onsuccess = () => resolve(updated);
      putReq.onerror = () => reject(putReq.error);
    };

    getReq.onerror = () => reject(getReq.error);
  });
}

/**
 * Retrieves all saved research sessions metadata & frames
 */
export async function getAllSessionsFromDb(): Promise<StoredResearchSession[]> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const store = tx.objectStore(STORE_NAME);
    const req = store.getAll();

    req.onsuccess = () => {
      const results: StoredResearchSession[] = req.result || [];
      results.sort((a, b) => b.createdAtMs - a.createdAtMs);
      resolve(results);
    };
    req.onerror = () => reject(req.error);
  });
}

/**
 * Deletes a single session from IndexedDB by ID
 */
export async function deleteSessionFromDb(id: string): Promise<void> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    const req = store.delete(id);

    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}

/**
 * Clears all stored sessions from IndexedDB
 */
export async function clearAllSessionsFromDb(): Promise<void> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    const req = store.clear();

    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}
