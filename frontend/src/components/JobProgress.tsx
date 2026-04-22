"use client";
import React, { useState, useEffect, useCallback, useRef } from "react";
import { fetchJob, SongJob, getDownloadUrl } from "@/lib/api";

const STATUS_LABELS: Record<string, string> = {
  queued: "In Queue...",
  generating_lyrics: "Writing Lyrics...",
  generating_music: "Composing Music...",
  mastering: "Mastering Audio...",
  stems: "Separating Stems...",
  youtube: "Rendering YouTube MP4...",
  converting: "Converting Format...",
  completed: "Complete!",
  failed: "Failed",
};

const STATUS_ICONS: Record<string, string> = {
  queued: "\u23F3",
  generating_lyrics: "📝",
  generating_music: "🎵",
  mastering: "🎛",
  stems: "🎶",
  youtube: "🎬",
  converting: "📦",
  completed: "\u2705",
  failed: "\u274C",
};

interface Props {
  jobId: string;
  onBack: () => void;
}

export function JobProgress({ jobId, onBack }: Props) {
  const [job, setJob] = useState<SongJob | null>(null);
  const [error, setError] = useState<string | null>(null);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);

  const poll = useCallback(async () => {
    try {
      const data = await fetchJob(jobId);
      setJob(data);
      if (data.status === "completed" || data.status === "failed") {
        if (intervalRef.current) clearInterval(intervalRef.current);
      }
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Failed to fetch status");
    }
  }, [jobId]);

  useEffect(() => {
    poll();
    intervalRef.current = setInterval(poll, 3000);
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [poll]);

  if (error) {
    return (
      <section className="max-w-3xl mx-auto px-6 py-12 text-center">
        <p className="text-red-400 mb-4">{error}</p>
        <button onClick={onBack} className="px-6 py-2 rounded-lg bg-zinc-800 border border-zinc-700 text-sm">
          Go Back
        </button>
      </section>
    );
  }

  if (!job) {
    return (
      <section className="max-w-3xl mx-auto px-6 py-12 text-center">
        <div className="w-8 h-8 border-2 border-brand-500 border-t-transparent rounded-full animate-spin mx-auto" />
        <p className="text-zinc-400 mt-4 text-sm">Loading job...</p>
      </section>
    );
  }

  const isComplete = job.status === "completed";
  const isFailed = job.status === "failed";
  const isWorking = !isComplete && !isFailed;

  return (
    <section className="max-w-3xl mx-auto px-6 py-12">
      <h2 className="text-2xl font-bold mb-8 text-center">
        {isComplete ? "Your Song is Ready!" : isFailed ? "Generation Failed" : "Creating Your Song..."}
      </h2>

      {/* Progress card */}
      <div className="p-6 rounded-2xl bg-zinc-800/30 border border-zinc-700/30 mb-8">
        <div className="flex items-center gap-4 mb-4">
          <span className="text-3xl">{STATUS_ICONS[job.status] || "\u23F3"}</span>
          <div>
            <h3 className="font-semibold">{STATUS_LABELS[job.status] || job.status}</h3>
            <p className="text-sm text-zinc-400">{job.progress}</p>
          </div>
        </div>

        {/* Progress bar */}
        {isWorking && (
          <div className="h-2 rounded-full bg-zinc-700/50 overflow-hidden">
            <div className="h-full rounded-full progress-shimmer" style={{ width: "60%" }} />
          </div>
        )}

        {isFailed && job.error && (
          <div className="mt-4 p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-sm">
            {job.error}
          </div>
        )}
      </div>

      {/* Completed: show results */}
      {isComplete && job.result && (
        <div className="space-y-6">
          {/* Song info */}
          <div className="p-6 rounded-2xl bg-gradient-to-br from-brand-500/10 to-purple-500/10 border border-brand-500/20">
            <h3 className="text-xl font-bold mb-1">{job.result.title}</h3>
            <div className="flex flex-wrap gap-2 mt-2">
              <span className="text-xs px-2 py-1 rounded-full bg-zinc-700/50 text-zinc-300">
                {job.result.genre.replace(/_/g, " ")}
              </span>
              <span className="text-xs px-2 py-1 rounded-full bg-zinc-700/50 text-zinc-300">
                {job.result.voice.replace(/_/g, " ")}
              </span>
              <span className="text-xs px-2 py-1 rounded-full bg-zinc-700/50 text-zinc-300">
                {job.result.bpm} BPM
              </span>
              <span className="text-xs px-2 py-1 rounded-full bg-zinc-700/50 text-zinc-300">
                {job.result.key}
              </span>
              <span className="text-xs px-2 py-1 rounded-full bg-zinc-700/50 text-zinc-300">
                {Math.floor(job.result.duration / 60)}:{(job.result.duration % 60).toString().padStart(2, "0")}
              </span>
            </div>
          </div>

          {/* Audio player */}
          <div className="p-6 rounded-2xl bg-zinc-800/30 border border-zinc-700/30">
            <h4 className="text-sm font-semibold text-zinc-300 mb-3">🎵 Final Track</h4>
            <audio
              controls
              src={getDownloadUrl(jobId, `final.${job.result.format}`)}
              className="w-full"
            />
          </div>

          {/* Download buttons */}
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
            <a
              href={getDownloadUrl(jobId, `final.${job.result.format}`)}
              download
              className="flex items-center justify-center gap-2 py-3 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-sm font-medium transition-colors"
            >
              📥 Download Audio
            </a>

            {job.result.youtube_file && (
              <a
                href={getDownloadUrl(jobId, "youtube.mp4")}
                download
                className="flex items-center justify-center gap-2 py-3 rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-medium transition-colors"
              >
                🎬 YouTube MP4
              </a>
            )}

            {job.result.lyrics_file && (
              <a
                href={getDownloadUrl(jobId, "lyrics.txt")}
                download
                className="flex items-center justify-center gap-2 py-3 rounded-xl bg-zinc-700 hover:bg-zinc-600 text-white text-sm font-medium transition-colors"
              >
                📝 Lyrics
              </a>
            )}
          </div>

          {/* Generate another */}
          <button
            onClick={onBack}
            className="w-full py-3 rounded-xl bg-zinc-800 border border-zinc-700/50 hover:border-zinc-600 text-sm font-medium transition-colors"
          >
            \u2B6E\uFE0F Generate Another Song
          </button>
        </div>
      )}

      {/* Failed: back button */}
      {isFailed && (
        <button
          onClick={onBack}
          className="w-full py-3 rounded-xl bg-zinc-800 border border-zinc-700/50 hover:border-zinc-600 text-sm font-medium transition-colors"
        >
          Try Again
        </button>
      )}
    </section>
  );
}
