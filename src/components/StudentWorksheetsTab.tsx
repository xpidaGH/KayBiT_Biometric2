/**
 * KayBiT_Biometric2 - Student Worksheets & Interactive Quizzes
 */

import React, { useState } from 'react';
import { STUDENT_EXPERIMENTS, StudentExperiment } from '../data/studentWorksheets';
import { 
  BookOpen, 
  HelpCircle, 
  CheckCircle2, 
  XCircle, 
  Sparkles, 
  GraduationCap, 
  Award 
} from 'lucide-react';

export const StudentWorksheetsTab: React.FC = () => {
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, number>>({});
  const [showResults, setShowResults] = useState<Record<string, boolean>>({});

  const handleSelectOption = (expId: string, optionIdx: number) => {
    setSelectedAnswers(prev => ({ ...prev, [expId]: optionIdx }));
    setShowResults(prev => ({ ...prev, [expId]: true }));
  };

  return (
    <div className="space-y-6 text-slate-200">
      
      {/* Header Info */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center space-x-2">
              <span className="px-2.5 py-0.5 rounded-md bg-cyan-950 text-cyan-400 border border-cyan-800 text-xs font-mono font-bold">
                COMPUTER SCIENCE CURRICULUM
              </span>
              <h2 className="text-xl font-bold text-white">CS Student Lab Worksheets & Quizzes</h2>
            </div>
            <p className="text-xs text-slate-400 mt-1 max-w-2xl">
              Practical computer vision, math derivation, and behavioral science lab experiments designed for programming students studying Edge AI.
            </p>
          </div>

          <div className="flex items-center space-x-2 bg-slate-950 border border-slate-800 p-3 rounded-xl">
            <GraduationCap className="w-6 h-6 text-cyan-400" />
            <div>
              <span className="text-[10px] text-slate-400 font-mono block">Course Track</span>
              <span className="text-xs font-bold text-white">CS-408: Applied Edge AI Biometrics</span>
            </div>
          </div>
        </div>
      </div>

      {/* Experiments & Quizzes */}
      <div className="space-y-6">
        {STUDENT_EXPERIMENTS.map((exp, idx) => {
          const selectedOption = selectedAnswers[exp.id];
          const isAnswered = showResults[exp.id];
          const isCorrect = selectedOption === exp.quizQuestion.correctIndex;

          return (
            <div key={exp.id} className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-4">
              
              {/* Title & Badge */}
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <div className="flex items-center space-x-2">
                  <span className="w-7 h-7 rounded-lg bg-cyan-500/20 text-cyan-400 font-bold font-mono text-xs flex items-center justify-center border border-cyan-500/30">
                    {idx + 1}
                  </span>
                  <h3 className="font-bold text-sm text-white">{exp.title}</h3>
                </div>

                <div className="flex items-center space-x-2">
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700">
                    {exp.category}
                  </span>
                  <span className={`text-[10px] font-mono px-2 py-0.5 rounded font-bold ${
                    exp.difficulty === 'Beginner'
                      ? 'bg-emerald-950 text-emerald-400 border border-emerald-800'
                      : exp.difficulty === 'Intermediate'
                      ? 'bg-amber-950 text-amber-400 border border-amber-800'
                      : 'bg-purple-950 text-purple-400 border border-purple-800'
                  }`}>
                    {exp.difficulty}
                  </span>
                </div>
              </div>

              {/* Objective & Formula */}
              <div className="space-y-2 text-xs">
                <p className="text-slate-300 font-medium">
                  <strong className="text-white">Objective:</strong> {exp.objective}
                </p>

                {exp.formula && (
                  <div className="bg-slate-950 p-2.5 rounded-lg border border-slate-800 font-mono text-cyan-300">
                    <strong>Formula:</strong> {exp.formula}
                  </div>
                )}
              </div>

              {/* Lab Instructions */}
              <div className="space-y-1 text-xs">
                <strong className="text-slate-200 block">Lab Instructions:</strong>
                <ol className="list-decimal list-inside space-y-1 text-slate-400 pl-1">
                  {exp.instructions.map((inst, i) => (
                    <li key={i}>{inst}</li>
                  ))}
                </ol>
              </div>

              {/* Interactive Quiz */}
              <div className="border-t border-slate-800 pt-4 space-y-3">
                <div className="flex items-center space-x-2">
                  <HelpCircle className="w-4 h-4 text-purple-400" />
                  <h4 className="font-bold text-xs text-white">Self-Assessing CS Quiz Question</h4>
                </div>

                <p className="text-xs text-slate-200 font-medium">{exp.quizQuestion.question}</p>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs">
                  {exp.quizQuestion.options.map((opt, optIdx) => {
                    const isSelected = selectedOption === optIdx;
                    const isCorrectAnswer = exp.quizQuestion.correctIndex === optIdx;

                    let btnStyle = 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-700';
                    if (isAnswered) {
                      if (isCorrectAnswer) {
                        btnStyle = 'bg-emerald-950/80 border-emerald-700 text-emerald-300 font-bold';
                      } else if (isSelected) {
                        btnStyle = 'bg-rose-950/80 border-rose-700 text-rose-300 font-bold';
                      }
                    }

                    return (
                      <button
                        key={optIdx}
                        onClick={() => handleSelectOption(exp.id, optIdx)}
                        className={`p-3 rounded-xl border text-left transition-all text-xs flex items-center justify-between ${btnStyle}`}
                      >
                        <span>{opt}</span>
                        {isAnswered && isCorrectAnswer && (
                          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 ml-2" />
                        )}
                        {isAnswered && isSelected && !isCorrectAnswer && (
                          <XCircle className="w-4 h-4 text-rose-400 shrink-0 ml-2" />
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* Explanation Banner */}
                {isAnswered && (
                  <div className={`p-3.5 rounded-xl border text-xs leading-relaxed ${
                    isCorrect
                      ? 'bg-emerald-950/50 border-emerald-800/80 text-emerald-200'
                      : 'bg-amber-950/50 border-amber-800/80 text-amber-200'
                  }`}>
                    <strong>{isCorrect ? 'Correct!' : 'Incorrect.'}</strong> {exp.quizQuestion.explanation}
                  </div>
                )}
              </div>

            </div>
          );
        })}
      </div>

    </div>
  );
};
