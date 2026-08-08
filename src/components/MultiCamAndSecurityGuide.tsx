/**
 * KayBiT_Biometric2 - Multi-Camera Synchronization & Encrypted Vault Guide
 */

import React, { useState } from 'react';
import { MULTI_CAM_SYNC_GUIDE } from '../data/studentWorksheets';
import { getSQLCipherSchema } from '../utils/exportUtils';
import { 
  Camera, 
  Lock, 
  Clock, 
  Database, 
  ShieldCheck, 
  Copy, 
  Check, 
  HardDrive, 
  Zap, 
  Cpu 
} from 'lucide-react';

export const MultiCamAndSecurityGuide: React.FC = () => {
  const [copiedSchema, setCopiedSchema] = useState<boolean>(false);

  const handleCopySchema = () => {
    navigator.clipboard.writeText(getSQLCipherSchema());
    setCopiedSchema(true);
    setTimeout(() => setCopiedSchema(false), 2000);
  };

  return (
    <div className="space-y-6 text-slate-200">
      
      {/* Header Info */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center space-x-2">
              <span className="px-2.5 py-0.5 rounded-md bg-indigo-950 text-indigo-400 border border-indigo-800 text-xs font-mono font-bold">
                ADVANCED RESEARCH & SECURITY
              </span>
              <h2 className="text-xl font-bold text-white">Multi-Cam Sync & Encrypted Vault Architecture</h2>
            </div>
            <p className="text-xs text-slate-400 mt-1 max-w-2xl">
              Guide for hardware frame genlock across dual-camera research workstations (Facial Cam + Pose Cam), plus local AES-256 encrypted database topology (SQLCipher / Hive).
            </p>
          </div>
        </div>
      </div>

      {/* Multi-Camera Synchronization Guide */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-4">
        <div className="flex items-center space-x-2 border-b border-slate-800 pb-3">
          <Camera className="w-5 h-5 text-cyan-400" />
          <h3 className="font-bold text-sm text-white">{MULTI_CAM_SYNC_GUIDE.title}</h3>
        </div>

        <p className="text-xs text-slate-300 leading-relaxed">
          {MULTI_CAM_SYNC_GUIDE.overview}
        </p>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 border-t border-slate-800 pt-4">
          {MULTI_CAM_SYNC_GUIDE.steps.map(s => (
            <div key={s.step} className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-2">
              <div className="flex items-center space-x-2">
                <span className="w-6 h-6 rounded-full bg-cyan-500/20 border border-cyan-500/40 text-cyan-400 font-bold font-mono text-xs flex items-center justify-center">
                  {s.step}
                </span>
                <h4 className="font-semibold text-xs text-white">{s.title}</h4>
              </div>
              <p className="text-xs text-slate-400 leading-relaxed">
                {s.description}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Local Encrypted Storage Database (SQLCipher / Hive) */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-4">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center space-x-2">
            <Lock className="w-5 h-5 text-emerald-400" />
            <h3 className="font-bold text-sm text-white">Encrypted Local Database Topology (SQLCipher DDL Schema)</h3>
          </div>

          <button
            onClick={handleCopySchema}
            className="bg-slate-800 hover:bg-slate-700 text-slate-200 px-3 py-1.5 rounded-lg text-xs font-mono flex items-center space-x-1 transition-all border border-slate-700"
          >
            {copiedSchema ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-400" />
                <span className="text-emerald-400">Copied!</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                <span>Copy SQL DDL</span>
              </>
            )}
          </button>
        </div>

        <p className="text-xs text-slate-300">
          Because this app processes sensitive biometric coordinates offline, raw landmark files are protected using SQLCipher (SQLite with page-level AES-256 encryption and PBKDF2 HMAC-SHA512 key derivation).
        </p>

        <pre className="bg-slate-950 p-4 rounded-xl border border-slate-800 text-emerald-400 font-mono text-xs overflow-x-auto max-h-80 leading-relaxed">
          <code>{getSQLCipherSchema()}</code>
        </pre>
      </div>

    </div>
  );
};
