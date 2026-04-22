import React from "react";

interface Props {
  concept: string;
  onConceptChange: (val: string) => void;
  lyrics: string;
  onLyricsChange: (val: string) => void;
  isGeneratingLyrics: boolean;
  onGenerateLyrics: () => void;
  showLyricsEditor: boolean;
  onToggleEditor: () => void;
  lyricsInstructions: string;
  onLyricsInstructionsChange: (val: string) => void;
}

export function LyricsStep({
  concept,
  onConceptChange,
  lyrics,
  onLyricsChange,
  isGeneratingLyrics,
  onGenerateLyrics,
  showLyricsEditor,
  onToggleEditor,
  lyricsInstructions,
  onLyricsInstructionsChange,
}: Props) {
  return (
    <section className="max-w-3xl mx-auto px-6 py-12">
      <h2 className="text-2xl font-bold mb-2 text-center">Describe Your Song</h2>
      <p className="text-zinc-400 text-center mb-8">
        Tell the AI what kind of song you want — theme, story, mood, any specifics
      </p>

      <div className="space-y-6">
        {/* Concept input */}
        <div>
          <label className="block text-sm font-medium text-zinc-300 mb-2">
            Song Concept <span className="text-zinc-500">(be descriptive)</span>
          </label>
          <textarea
            value={concept}
            onChange={(e) => onConceptChange(e.target.value)}
            placeholder="e.g., A romantic Bollywood song about two lovers reuniting during monsoon season, with emotional verses and a powerful chorus..."
            className="w-full h-32 px-4 py-3 rounded-xl bg-zinc-800/50 border border-zinc-700/50 text-white placeholder:text-zinc-500 focus:outline-none focus:border-brand-500/50 focus:ring-1 focus:ring-brand-500/20 resize-none text-sm leading-relaxed"
          />
        </div>

        {/* Custom instructions */}
        <div>
          <label className="block text-sm font-medium text-zinc-300 mb-2">
            Lyrics Instructions <span className="text-zinc-500">(optional)</span>
          </label>
          <input
            type="text"
            value={lyricsInstructions}
            onChange={(e) => onLyricsInstructionsChange(e.target.value)}
            placeholder="e.g., Use Hinglish, make the chorus very catchy, include rain metaphors..."
            className="w-full px-4 py-3 rounded-xl bg-zinc-800/50 border border-zinc-700/50 text-white placeholder:text-zinc-500 focus:outline-none focus:border-brand-500/50 text-sm"
          />
        </div>

        {/* Generate / Edit Lyrics buttons */}
        <div className="flex gap-3">
          <button
            onClick={onGenerateLyrics}
            disabled={!concept.trim() || isGeneratingLyrics}
            className="flex-1 py-3 rounded-xl bg-brand-600 hover:bg-brand-700 disabled:bg-zinc-700 disabled:text-zinc-500 text-white font-semibold text-sm transition-colors"
          >
            {isGeneratingLyrics ? (
              <span className="flex items-center justify-center gap-2">
                <svg className="w-4 h-4 animate-spin" viewBox="0 0 24 24" fill="none">
                  <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeDasharray="32" />
                </svg>
                Generating Lyrics...
              </span>
            ) : (
              "\u2728 Generate Lyrics with AI"
            )}
          </button>
          {lyrics && (
            <button
              onClick={onToggleEditor}
              className="px-5 py-3 rounded-xl bg-zinc-800 border border-zinc-700/50 hover:border-zinc-600 text-sm font-medium transition-colors"
            >
              {showLyricsEditor ? "Hide Editor" : "\u270F\uFE0F Edit Lyrics"}
            </button>
          )}
        </div>

        {/* Lyrics editor */}
        {showLyricsEditor && lyrics && (
          <div className="animate-in">
            <label className="block text-sm font-medium text-zinc-300 mb-2">
              Lyrics <span className="text-zinc-500">(edit as needed before generating)</span>
            </label>
            <textarea
              value={lyrics}
              onChange={(e) => onLyricsChange(e.target.value)}
              className="w-full h-72 px-4 py-3 rounded-xl bg-zinc-800/50 border border-zinc-700/50 text-white font-mono text-xs leading-relaxed focus:outline-none focus:border-brand-500/50 resize-y"
            />
          </div>
        )}

        {/* Lyrics preview (read-only) */}
        {!showLyricsEditor && lyrics && (
          <div className="p-5 rounded-xl bg-zinc-800/30 border border-zinc-700/30">
            <h3 className="text-sm font-semibold text-zinc-300 mb-3 flex items-center gap-2">
              <span>📝</span> Generated Lyrics Preview
            </h3>
            <pre className="text-xs text-zinc-300 whitespace-pre-wrap font-mono leading-relaxed max-h-60 overflow-y-auto">
              {lyrics}
            </pre>
          </div>
        )}
      </div>
    </section>
  );
}
