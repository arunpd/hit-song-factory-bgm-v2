/**
 * GenerateStep — Generate song button, video generation, and download links.
 */
"use client";

export function GenerateStep({
  isGenerating,
  generationComplete,
  onGenerate,
  onGenerateVideo,
  isVideoGenerating,
}: {
  isGenerating: boolean;
  generationComplete: boolean;
  onGenerate: () => void;
  onGenerateVideo: () => void;
  isVideoGenerating: boolean;
}) {
  return (
    <section className="bg-zinc-900 rounded-2xl border border-zinc-800 p-6">
      <div className="flex flex-col sm:flex-row gap-4">
        <button
          onClick={onGenerate}
          disabled={isGenerating}
          className="flex-1 bg-gradient-to-r from-amber-500 to-orange-500 text-black font-bold py-4 px-8 rounded-xl text-lg hover:from-amber-400 hover:to-orange-400 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
        >
          {isGenerating ? "⏳ Generating..." : "🎵 Generate Song"}
        </button>
        <button
          onClick={onGenerateVideo}
          disabled={isVideoGenerating}
          className="flex-1 bg-zinc-800 text-white font-bold py-4 px-8 rounded-xl text-lg hover:bg-zinc-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all border border-zinc-700"
        >
          {isVideoGenerating ? "⏳ Rendering Video..." : "🎬 Generate Lyrical Video"}
        </button>
      </div>
      {generationComplete && (
        <p className="text-green-400 text-sm mt-4 text-center">✅ Song generated successfully!</p>
      )}
    </section>
  );
}
