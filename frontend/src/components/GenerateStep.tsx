import React from "react";

interface Props {
  isGenerating: boolean;
  onGenerate: () => void;
  canGenerate: boolean;
  concept: string;
  genre: string;
  voice: string;
  lyrics: string;
  bpm: number;
  duration: number;
}

export function GenerateStep({
  isGenerating,
  onGenerate,
  canGenerate,
  concept,
  genre,
  voice,
  lyrics,
  bpm,
  duration,
}: Props) {
  return (
    <section className="max-w-3xl mx-auto px-6 py-12">
      <h2 className="text-2xl font-bold mb-2 text-center">Ready to Create</h2>
      <p className="text-zinc-400 text-center mb-8">Review your selections and hit generate</p>

      {/* Summary card */}
      <div className="p-6 rounded-2xl bg-zinc-800/30 border border-zinc-700/30 mb-8">
        <div className="grid grid-cols-2 gap-4 text-sm">
          <div>
            <span className="text-zinc-500">Genre</span>
            <p className="font-medium mt-0.5">{genre.replace(/_/g, " ").replace(/\b\w/g, c => c.toUpperCase())}</p>
          </div>
          <div>
            <span className="text-zinc-500">Voice</span>
            <p className="font-medium mt-0.5">{voice.replace(/_/g, " ").replace(/\b\w/g, c => c.toUpperCase())}</p>
          </div>
          <div>
            <span className="text-zinc-500">BPM</span>
            <p className="font-medium mt-0.5">{bpm}</p>
          </div>
          <div>
            <span className="text-zinc-500">Duration</span>
            <p className="font-medium mt-0.5">{Math.floor(duration / 60)}:{(duration % 60).toString().padStart(2, "0")}</p>
          </div>
        </div>
        <div className="mt-4 pt-4 border-t border-zinc-700/30">
          <span className="text-zinc-500 text-sm">Concept</span>
          <p className="text-sm mt-0.5 line-clamp-3">{concept || "No concept provided"}</p>
        </div>
        {lyrics && (
          <div className="mt-3 pt-3 border-t border-zinc-700/30">
            <span className="text-zinc-500 text-sm">Lyrics</span>
            <p className="text-xs text-zinc-300 mt-0.5 font-mono">
              {lyrics.split("\n").length} lines ready
            </p>
          </div>
        )}
      </div>

      {/* Generate button */}
      <button
        onClick={onGenerate}
        disabled={!canGenerate || isGenerating}
        className="w-full py-4 rounded-2xl text-lg font-bold transition-all disabled:opacity-50 disabled:cursor-not-allowed bg-gradient-to-r from-brand-600 via-purple-600 to-cyan-600 hover:from-brand-500 hover:via-purple-500 hover:to-cyan-500 text-white shadow-lg shadow-brand-500/20 glow"
      >
        {isGenerating ? (
          <span className="flex items-center justify-center gap-3">
            <svg className="w-5 h-5 animate-spin" viewBox="0 0 24 24" fill="none">
              <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeDasharray="32" />
            </svg>
            Generating Your Hit Song...
          </span>
        ) : (
          "🎧 Generate Hit Song"
        )}
      </button>

      {!canGenerate && (
        <p className="text-center text-zinc-500 text-sm mt-3">
          Please complete all steps above (concept + lyrics required)
        </p>
      )}
    </section>
  );
}
