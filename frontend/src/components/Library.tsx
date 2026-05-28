"use client";
import React, { useState, useEffect } from "react";
import { SongJob, fetchJobs, deleteJob, getDownloadUrl } from "@/lib/api";

export function Library({ onRefresh }: { onRefresh?: () => void }) {
  const [jobs, setJobs] = useState<SongJob[]>([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    try {
      const data = await fetchJobs();
      setJobs(data.filter((j) => j.status === "completed").reverse());
    } catch {
      /* ignore */
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    const i = setInterval(load, 10000);
    return () => clearInterval(i);
  }, []);

  const handleDelete = async (jobId: string) => {
    if (!confirm("Delete this song and all its files?")) return;
    await deleteJob(jobId);
    load();
    onRefresh?.();
  };

  if (loading) {
    return (
      <section className="max-w-5xl mx-auto px-6 py-12">
        <h2 className="text-2xl font-bold mb-6 text-center">Song Library</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="h-40 rounded-xl bg-zinc-800/50 animate-pulse" />
          ))}
        </div>
      </section>
    );
  }

  if (jobs.length === 0) {
    return (
      <section className="max-w-5xl mx-auto px-6 py-12 text-center">
        <h2 className="text-2xl font-bold mb-2 text-center">Song Library</h2>
        <p className="text-zinc-400 text-sm">No songs yet. Generate your first hit!</p>
      </section>
    );
  }

  return (
    <section className="max-w-5xl mx-auto px-6 py-12">
      <h2 className="text-2xl font-bold mb-6 text-center">Song Library ({jobs.length})</h2>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {jobs.map((job) => {
          const r = job.result!;
          return (
            <div
              key={job.job_id}
              className="p-5 rounded-xl bg-zinc-800/30 border border-zinc-700/30 hover:border-zinc-600/50 transition-all group"
            >
              <div className="flex items-start justify-between mb-3">
                <div>
                  <h3 className="font-semibold text-sm">{r.title}</h3>
                  <p className="text-xs text-zinc-400 mt-0.5">
                    {(r.concept || r.voice?.replace(/_/g, " ") || "Unknown")} · {r.bpm} BPM
                  </p>
                </div>
                <button
                  onClick={() => handleDelete(job.job_id)}
                  className="opacity-0 group-hover:opacity-100 text-zinc-500 hover:text-red-400 text-xs transition-opacity"
                >
                  🗑
                </button>
              </div>

              <audio
                controls
                src={getDownloadUrl(job.job_id, `final.${r.format}`)}
                className="w-full mb-3"
              />

              <div className="flex gap-2">
                <a
                  href={getDownloadUrl(job.job_id, `final.${r.format}`)}
                  download
                  className="flex-1 text-center py-1.5 rounded-lg bg-zinc-700/50 hover:bg-zinc-700 text-xs font-medium transition-colors"
                >
                  📥 Audio
                </a>
                {r.youtube_file && (
                  <a
                    href={getDownloadUrl(job.job_id, "youtube.mp4")}
                    download
                    className="flex-1 text-center py-1.5 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-red-400 text-xs font-medium transition-colors"
                  >
                    🎬 MP4
                  </a>
                )}
                {r.lyrics_file && (
                  <a
                    href={getDownloadUrl(job.job_id, "lyrics.txt")}
                    download
                    className="flex-1 text-center py-1.5 rounded-lg bg-zinc-700/50 hover:bg-zinc-700 text-xs font-medium transition-colors"
                  >
                    📝
                  </a>
                )}
              </div>

              <p className="text-[10px] text-zinc-500 mt-2">
                {new Date(job.created_at).toLocaleDateString("en-IN", {
                  day: "numeric",
                  month: "short",
                  year: "numeric",
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </p>
            </div>
          );
        })}
      </div>
    </section>
  );
}
