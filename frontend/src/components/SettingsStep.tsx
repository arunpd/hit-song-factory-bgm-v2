import React from "react";

interface Props {
  bpm: number;
  onBpmChange: (val: number) => void;
  duration: number;
  onDurationChange: (val: number) => void;
  audioFormat: string;
  onFormatChange: (val: string) => void;
  doMastering: boolean;
  onMasteringChange: (val: boolean) => void;
  renderYoutube: boolean;
  onYoutubeChange: (val: boolean) => void;
  youtubeTitle: string;
  onYoutubeTitleChange: (val: string) => void;
}

export function SettingsStep({
  bpm,
  onBpmChange,
  duration,
  onDurationChange,
  audioFormat,
  onFormatChange,
  doMastering,
  onMasteringChange,
  renderYoutube,
  onYoutubeChange,
  youtubeTitle,
  onYoutubeTitleChange,
}: Props) {
  return (
    <section className="max-w-3xl mx-auto px-6 py-12">
      <h2 className="text-2xl font-bold mb-2 text-center">Fine-Tune Settings</h2>
      <p className="text-zinc-400 text-center mb-8">Adjust BPM, duration, format, and post-production options</p>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* BPM */}
        <div>
          <label className="block text-sm font-medium text-zinc-300 mb-2">BPM</label>
          <div className="flex items-center gap-3">
            <input
              type="range"
              min={60}
              max={180}
              value={bpm}
              onChange={(e) => onBpmChange(Number(e.target.value))}
              className="flex-1 accent-brand-500"
            />
            <span className="w-12 text-center text-sm font-mono bg-zinc-800 rounded-lg py-1.5 border border-zinc-700/50">
              {bpm}
            </span>
          </div>
        </div>

        {/* Duration */}
        <div>
          <label className="block text-sm font-medium text-zinc-300 mb-2">Duration (seconds)</label>
          <div className="flex items-center gap-3">
            <input
              type="range"
              min={30}
              max={600}
              step={10}
              value={duration}
              onChange={(e) => onDurationChange(Number(e.target.value))}
              className="flex-1 accent-brand-500"
            />
            <span className="w-16 text-center text-sm font-mono bg-zinc-800 rounded-lg py-1.5 border border-zinc-700/50">
              {Math.floor(duration / 60)}:{(duration % 60).toString().padStart(2, "0")}
            </span>
          </div>
        </div>

        {/* Format */}
        <div>
          <label className="block text-sm font-medium text-zinc-300 mb-2">Output Format</label>
          <div className="flex gap-2">
            {["mp3", "wav", "flac", "aac"].map((fmt) => (
              <button
                key={fmt}
                onClick={() => onFormatChange(fmt)}
                className={`flex-1 py-2 rounded-lg text-sm font-medium uppercase transition-colors ${
                  audioFormat === fmt
                    ? "bg-brand-600 text-white"
                    : "bg-zinc-800 border border-zinc-700/50 text-zinc-400 hover:text-white"
                }`}
              >
                {fmt}
              </button>
            ))}
          </div>
        </div>

        {/* Mastering */}
        <div>
          <label className="block text-sm font-medium text-zinc-300 mb-2">Post-Production</label>
          <div className="space-y-2">
            <button
              onClick={() => onMasteringChange(!doMastering)}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl border transition-colors ${
                doMastering
                  ? "border-brand-500/50 bg-brand-500/10 text-white"
                  : "border-zinc-700/50 bg-zinc-800/30 text-zinc-400"
              }`}
            >
              <span className={`w-5 h-5 rounded border-2 flex items-center justify-center ${
                doMastering ? "border-brand-500 bg-brand-500" : "border-zinc-600"
              }`}>
                {doMastering && <span className="text-white text-xs">\u2713</span>}
              </span>
              <div className="text-left">
                <div className="text-sm font-medium">Professional Mastering</div>
                <div className="text-xs text-zinc-400">EQ, compression, loudness normalization (-14 LUFS)</div>
              </div>
            </button>

            <button
              onClick={() => onYoutubeChange(!renderYoutube)}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl border transition-colors ${
                renderYoutube
                  ? "border-red-500/50 bg-red-500/10 text-white"
                  : "border-zinc-700/50 bg-zinc-800/30 text-zinc-400"
              }`}
            >
              <span className={`w-5 h-5 rounded border-2 flex items-center justify-center ${
                renderYoutube ? "border-red-500 bg-red-500" : "border-zinc-600"
              }`}>
                {renderYoutube && <span className="text-white text-xs">\u2713</span>}
              </span>
              <div className="text-left">
                <div className="text-sm font-medium">YouTube MP4 Export</div>
                <div className="text-xs text-zinc-400">Render 1920x1080 MP4 with album art background</div>
              </div>
            </button>

            {renderYoutube && (
              <input
                type="text"
                value={youtubeTitle}
                onChange={(e) => onYoutubeTitleChange(e.target.value)}
                placeholder="YouTube video title..."
                className="w-full px-4 py-2.5 rounded-xl bg-zinc-800/50 border border-zinc-700/50 text-white placeholder:text-zinc-500 focus:outline-none focus:border-red-500/50 text-sm"
              />
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
