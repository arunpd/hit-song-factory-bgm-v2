/**
 * VoiceSelector — Simplified to Male / Female / Duet only.
 * No genre-based voice profiles. Voice is controlled by the user's concept text.
 */
"use client";
import { useState, useEffect } from "react";
import { Voice, fetchVoices } from "@/lib/api";

export function VoiceSelector({
  selected,
  onSelect,
  loading,
}: {
  selected: string;
  onSelect: (id: string) => void;
  loading: boolean;
}) {
  const [voices, setVoices] = useState<Voice[]>([]);

  useEffect(() => {
    fetchVoices().then(setVoices).catch(() => {});
  }, []);

  return (
    <section className="bg-zinc-900 rounded-2xl border border-zinc-800 p-6">
      <h2 className="text-xl font-bold mb-4">Voice Type</h2>
      <p className="text-zinc-400 mb-6 text-sm">
        Select the vocal style for your song. Everything else (mood, instruments, BPM) is inferred from your concept.
      </p>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {voices.map((voice) => (
          <button
            key={voice.id}
            onClick={() => onSelect(voice.id)}
            className={`p-4 rounded-xl border-2 text-left transition-all ${
              selected === voice.id
                ? "border-amber-500 bg-amber-500/10"
                : "border-zinc-700 bg-zinc-800/50 hover:border-zinc-600"
            }`}
          >
            <div className="text-lg font-semibold">{voice.display_name}</div>
            <div className="text-sm text-zinc-400 mt-1">{voice.description}</div>
          </button>
        ))}
      </div>
      {loading && <p className="text-zinc-500 text-sm mt-3">Loading voices...</p>}
    </section>
  );
}
