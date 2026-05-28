/**
 * SettingsStep — Song length, format, mastering, YouTube MP4, and video settings.
 * No genre selection — everything is inferred from the concept.
 */
"use client";

export function SettingsStep({
  bpm,
  setBpm,
  duration,
  setDuration,
  audioFormat,
  setAudioFormat,
  doMastering,
  setDoMastering,
  renderYoutube,
  setRenderYoutube,
  youtubeTitle,
  setYoutubeTitle,
  videoPalette,
  setVideoPalette,
  videoTitle,
  setVideoTitle,
}: {
  bpm: number;
  setBpm: (v: number) => void;
  duration: number;
  setDuration: (v: number) => void;
  audioFormat: string;
  setAudioFormat: (v: string) => void;
  doMastering: boolean;
  setDoMastering: (v: boolean) => void;
  renderYoutube: boolean;
  setRenderYoutube: (v: boolean) => void;
  youtubeTitle: string;
  setYoutubeTitle: (v: string) => void;
  videoPalette: string;
  setVideoPalette: (v: string) => void;
  videoTitle: string;
  setVideoTitle: (v: string) => void;
}) {
  const formatOptions = ["mp3", "wav", "flac"];
  const palettes = ["neon", "sunset", "ocean", "forest", "royal", "gold", "midnight", "cherry"];

  return (
    <section className="bg-zinc-900 rounded-2xl border border-zinc-800 p-6 space-y-6">
      {/* Duration */}
      <div>
        <label className="block text-sm font-medium text-zinc-300 mb-2">
          Song Length: <span className="text-amber-400">{duration}s</span> ({Math.floor(duration / 60)}m {duration % 60}s)
        </label>
        <input
          type="range"
          min={30}
          max={360}
          step={15}
          value={duration}
          onChange={(e) => setDuration(Number(e.target.value))}
          className="w-full accent-amber-500"
        />
        <div className="flex justify-between text-xs text-zinc-500 mt-1">
          <span>30s</span>
          <span>6 min</span>
        </div>
      </div>

      {/* BPM */}
      <div>
        <label className="block text-sm font-medium text-zinc-300 mb-2">
          BPM: <span className="text-amber-400">{bpm}</span>
        </label>
        <input
          type="range"
          min={60}
          max={180}
          step={5}
          value={bpm}
          onChange={(e) => setBpm(Number(e.target.value))}
          className="w-full accent-amber-500"
        />
        <div className="flex justify-between text-xs text-zinc-500 mt-1">
          <span>Slow (60)</span>
          <span>Fast (180)</span>
        </div>
      </div>

      {/* Audio Format */}
      <div>
        <label className="block text-sm font-medium text-zinc-300 mb-2">Audio Format</label>
        <div className="flex gap-2">
          {formatOptions.map((fmt) => (
            <button
              key={fmt}
              onClick={() => setAudioFormat(fmt)}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                audioFormat === fmt ? "bg-amber-500 text-black" : "bg-zinc-800 text-zinc-400 hover:bg-zinc-700"
              }`}
            >
              {fmt.toUpperCase()}
            </button>
          ))}
        </div>
      </div>

      {/* Mastering */}
      <label className="flex items-center gap-3 cursor-pointer">
        <input
          type="checkbox"
          checked={doMastering}
          onChange={(e) => setDoMastering(e.target.checked)}
          className="w-4 h-4 accent-amber-500"
        />
        <span className="text-sm text-zinc-300">Professional Audio Mastering</span>
      </label>

      {/* YouTube MP4 */}
      <div className="border-t border-zinc-800 pt-4">
        <label className="flex items-center gap-3 cursor-pointer mb-3">
          <input
            type="checkbox"
            checked={renderYoutube}
            onChange={(e) => setRenderYoutube(e.target.checked)}
            className="w-4 h-4 accent-amber-500"
          />
          <span className="text-sm text-zinc-300">Generate YouTube MP4</span>
        </label>
        {renderYoutube && (
          <input
            type="text"
            value={youtubeTitle}
            onChange={(e) => setYoutubeTitle(e.target.value)}
            placeholder="YouTube video title"
            className="w-full px-3 py-2 bg-zinc-800 border border-zinc-700 rounded-lg text-sm text-white placeholder-zinc-500"
          />
        )}
      </div>

      {/* Video Settings */}
      <div className="border-t border-zinc-800 pt-4">
        <h3 className="text-sm font-medium text-zinc-300 mb-3">Lyrical Video Palette</h3>
        <div className="flex flex-wrap gap-2">
          {palettes.map((p) => (
            <button
              key={p}
              onClick={() => setVideoPalette(p)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium capitalize transition-colors ${
                videoPalette === p ? "bg-amber-500 text-black" : "bg-zinc-800 text-zinc-400 hover:bg-zinc-700"
              }`}
            >
              {p}
            </button>
          ))}
        </div>
      </div>

      {/* Video Title */}
      <div>
        <label className="block text-sm font-medium text-zinc-300 mb-2">Video Title</label>
        <input
          type="text"
          value={videoTitle}
          onChange={(e) => setVideoTitle(e.target.value)}
          placeholder="Song title"
          className="w-full px-3 py-2 bg-zinc-800 border border-zinc-700 rounded-lg text-sm text-white placeholder-zinc-500"
        />
      </div>
    </section>
  );
}
