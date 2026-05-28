/**
 * LyricsStep — Concept input, lyrics preview, and lyrics editor.
 * No genre selection — everything is inferred from the concept.
 */
"use client";

import { LyricsResult } from "@/lib/api";

export function LyricsStep({
  concept,
  setConcept,
  lyricsInstructions,
  setLyricsInstructions,
  lyrics,
  setLyrics,
  lyricsPreview,
  showLyricsPreview,
  setShowLyricsPreview,
  showLyricsEditor,
  setShowLyricsEditor,
  onPreview,
}: {
  concept: string;
  setConcept: (v: string) => void;
  lyricsInstructions: string;
  setLyricsInstructions: (v: string) => void;
  lyrics: string;
  setLyrics: (v: string) => void;
  lyricsPreview: LyricsResult | null;
  showLyricsPreview: boolean;
  setShowLyricsPreview: (v: boolean) => void;
  showLyricsEditor: boolean;
  setShowLyricsEditor: (v: boolean) => void;
  onPreview: () => void;
}) {
  return (
    <section className="bg-zinc-900 rounded-2xl border border-zinc-800 p-6">
      <h2 className="text-xl font-bold mb-4">Song Concept</h2>
      <p className="text-zinc-400 mb-4 text-sm">
        Describe your song in detail. The AI will infer the mood, instruments, BPM, and language from your description.
      </p>
      <textarea
        value={concept}
        onChange={(e) => setConcept(e.target.value)}
        placeholder="e.g., A romantic song about meeting someone during monsoon rain in Mumbai, with a male vocalist and acoustic guitar"
        className="w-full h-32 px-4 py-3 bg-zinc-800 border border-zinc-700 rounded-xl text-white placeholder-zinc-500 resize-none focus:outline-none focus:border-amber-500"
      />

      <div className="mt-4">
        <label className="block text-sm font-medium text-zinc-300 mb-2">
          Additional Instructions <span className="text-zinc-500">(optional)</span>
        </label>
        <textarea
          value={lyricsInstructions}
          onChange={(e) => setLyricsInstructions(e.target.value)}
          placeholder="e.g., Use Hindi lyrics, add a bridge section, make it emotional"
          className="w-full h-20 px-4 py-3 bg-zinc-800 border border-zinc-700 rounded-xl text-white placeholder-zinc-500 resize-none focus:outline-none focus:border-amber-500"
        />
      </div>

      <button
        onClick={onPreview}
        disabled={!concept.trim()}
        className="mt-4 bg-zinc-800 text-white font-medium py-2 px-6 rounded-lg hover:bg-zinc-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors border border-zinc-700"
      >
        ✨ Preview Lyrics
      </button>

      {/* Lyrics Preview */}
      {showLyricsPreview && lyricsPreview && (
        <div className="mt-6 p-4 bg-zinc-800 rounded-xl border border-zinc-700">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-semibold text-amber-400">{lyricsPreview.title as string}</h3>
            <button
              onClick={() => setShowLyricsEditor(true)}
              className="text-sm text-zinc-400 hover:text-white transition-colors"
            >
              ✏️ Edit Lyrics
            </button>
          </div>
          <pre className="text-sm text-zinc-300 whitespace-pre-wrap font-mono max-h-60 overflow-y-auto">
            {lyricsPreview.lyrics_text as string}
          </pre>
        </div>
      )}

      {/* Lyrics Editor */}
      {showLyricsEditor && (
        <div className="mt-6 p-4 bg-zinc-800 rounded-xl border border-zinc-700">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-semibold text-amber-400">Edit Lyrics</h3>
            <button
              onClick={() => setShowLyricsEditor(false)}
              className="text-sm text-zinc-400 hover:text-white transition-colors"
            >
              ✕ Close
            </button>
          </div>
          <textarea
            value={lyrics}
            onChange={(e) => setLyrics(e.target.value)}
            className="w-full h-64 px-4 py-3 bg-zinc-900 border border-zinc-700 rounded-lg text-sm text-white placeholder-zinc-500 resize-none focus:outline-none focus:border-amber-500 font-mono"
            placeholder="Write your lyrics here..."
          />
          <p className="text-xs text-zinc-500 mt-2">
            Use section headers like [Verse], [Chorus], [Bridge], [Outro]
          </p>
        </div>
      )}
    </section>
  );
}
