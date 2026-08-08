/**
 * KayBiT_Biometric2 - Stack Architecture Switcher (Option A, B, C)
 */

import React, { useState } from 'react';
import { STACK_OPTIONS, StackOption } from '../data/stackGuides';
import { 
  Layers, 
  Code, 
  Copy, 
  Check, 
  Smartphone, 
  Monitor, 
  Globe, 
  Cpu, 
  CheckCircle2, 
  XCircle, 
  Sparkles 
} from 'lucide-react';

export const StackArchitectureTab: React.FC = () => {
  const [selectedStackId, setSelectedStackId] = useState<'A' | 'B' | 'C'>('B');
  const [copiedCode, setCopiedCode] = useState<boolean>(false);

  const activeStack = STACK_OPTIONS.find(s => s.id === selectedStackId) || STACK_OPTIONS[1];

  const handleCopyCode = () => {
    navigator.clipboard.writeText(activeStack.codeSnippet.code);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  return (
    <div className="space-y-6 text-slate-200">
      
      {/* Header Info */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center space-x-2">
              <span className="px-2.5 py-0.5 rounded-md bg-cyan-950 text-cyan-400 border border-cyan-800 text-xs font-mono font-bold">
                CS ARCHITECTURE
              </span>
              <h2 className="text-xl font-bold text-white">Cross-Platform Stack Switcher & Code Sandbox</h2>
            </div>
            <p className="text-xs text-slate-400 mt-1 max-w-2xl">
              Compare implementation architectures for Option A (Flutter Native), Option B (React Web WASM), and Option C (C++ OpenFace). Select a stack to inspect native source code patterns.
            </p>
          </div>
        </div>
      </div>

      {/* Stack Selection Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {STACK_OPTIONS.map(stack => (
          <button
            key={stack.id}
            onClick={() => setSelectedStackId(stack.id)}
            className={`p-5 rounded-2xl border text-left transition-all relative overflow-hidden ${
              selectedStackId === stack.id
                ? 'bg-slate-900 border-cyan-500 shadow-xl ring-1 ring-cyan-500/50'
                : 'bg-slate-950/80 border-slate-800 hover:border-slate-700 hover:bg-slate-900/60'
            }`}
          >
            {selectedStackId === stack.id && (
              <div className="absolute top-0 right-0 bg-cyan-500 text-slate-950 text-[10px] font-bold font-mono px-3 py-0.5 rounded-bl-lg">
                SELECTED
              </div>
            )}

            <div className="flex items-center space-x-3 mb-3">
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold font-mono ${
                stack.id === 'A'
                  ? 'bg-blue-500/20 text-blue-400 border border-blue-500/30'
                  : stack.id === 'B'
                  ? 'bg-cyan-500/20 text-cyan-400 border border-cyan-500/30'
                  : 'bg-purple-500/20 text-purple-400 border border-purple-500/30'
              }`}>
                {stack.id}
              </div>
              <div>
                <h3 className="font-bold text-sm text-white">{stack.framework}</h3>
                <span className="text-[11px] text-slate-400 block font-mono">
                  {stack.performanceLatency}
                </span>
              </div>
            </div>

            <p className="text-xs text-slate-300 line-clamp-2 mb-3">
              {stack.useCaseFit}
            </p>

            <div className="flex flex-wrap gap-1 text-[10px] font-mono">
              {stack.targetPlatforms.map((plat, i) => (
                <span key={i} className="bg-slate-800 text-slate-300 px-2 py-0.5 rounded border border-slate-700">
                  {plat}
                </span>
              ))}
            </div>
          </button>
        ))}
      </div>

      {/* Stack Details & Code Sandbox */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Architectural Breakdown */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-4">
          <h3 className="font-bold text-sm text-white flex items-center space-x-2">
            <Layers className="w-4 h-4 text-cyan-400" />
            <span>Option {activeStack.id} Trade-Off Analysis</span>
          </h3>

          <div className="space-y-3 text-xs">
            <div>
              <span className="font-semibold text-emerald-400 block mb-1">Key Advantages (Pros):</span>
              <ul className="space-y-1">
                {activeStack.pros.map((pro, i) => (
                  <li key={i} className="flex items-start space-x-1.5 text-slate-300">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                    <span>{pro}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="border-t border-slate-800 pt-3">
              <span className="font-semibold text-rose-400 block mb-1">Constraints & Limitations (Cons):</span>
              <ul className="space-y-1">
                {activeStack.cons.map((con, i) => (
                  <li key={i} className="flex items-start space-x-1.5 text-slate-300">
                    <XCircle className="w-3.5 h-3.5 text-rose-400 shrink-0 mt-0.5" />
                    <span>{con}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="border-t border-slate-800 pt-3">
              <span className="font-semibold text-slate-300 block mb-1">Primary Libraries:</span>
              <div className="flex flex-wrap gap-1.5 font-mono text-[11px]">
                {activeStack.primaryLibraries.map((lib, i) => (
                  <span key={i} className="bg-slate-950 text-cyan-300 px-2 py-1 rounded border border-slate-800">
                    {lib}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Embedded Code Previewer */}
        <div className="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-3">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <div className="flex items-center space-x-2">
              <Code className="w-4 h-4 text-cyan-400" />
              <h3 className="font-bold text-sm text-white">{activeStack.codeSnippet.title}</h3>
            </div>

            <button
              onClick={handleCopyCode}
              className="bg-slate-800 hover:bg-slate-700 text-slate-200 px-3 py-1.5 rounded-lg text-xs font-mono flex items-center space-x-1 transition-all border border-slate-700"
            >
              {copiedCode ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                  <span className="text-emerald-400">Copied!</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy Snippet</span>
                </>
              )}
            </button>
          </div>

          <pre className="bg-slate-950 p-4 rounded-xl border border-slate-800 text-slate-300 font-mono text-xs overflow-x-auto max-h-96 leading-relaxed">
            <code>{activeStack.codeSnippet.code}</code>
          </pre>
        </div>

      </div>

    </div>
  );
};
