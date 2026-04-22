import React from "react";
import { Voice } from "@/lib/api";

interface Props {
  voices: Voice[];
  selected: string;
  onSelect: (name: string) => void;
  loading: boolean;
}

const VOICE_ICONS: Record<string, string> = {
  male: "👤",
  female: "👩",
  neutral: "🎤",
};

export function VoiceSelector({ voices, selected, onSelect, loading }: Props) {
  if (loading) {
    return (
      <section className="max-w-5xl mx-auto px-6 py-12">
        <h2 className="text-2xl font-bold mb-6 text-center">Pick a Voice</h2>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {[...Array(8)].map((_, i) => (
            <div key={i} className="h-24 rounded-xl bg-zinc-800/50 animate-pulse" />
          ))}
        </div>
      </section>
    );
  }

  return (
    <section className="max-w-5xl mx-auto px-6 py-12">
      <h2 className="text-2xl font-bold mb-2 text-center">Pick a Voice</h2>
      <p className="text-zinc-400 text-center mb-8">Choose the vocal style for your song</p>
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
        {voices.map((voice) => {
          const isSelected = selected === voice.name;
          return (
            <button
              key={voice.name}
              onClick={() => onSelect(voice.name)}
              className={`voice-card p-4 rounded-xl border text-left transition-all ${
                isSelected
                  ? "border-brand-500 bg-brand-500/10 shadow-lg shadow-brand-500/10"
                  : "border-zinc-700/50 bg-zinc-800/30 hover:border-zinc-600/50"
              }`}
            >
              <div className="flex items-center gap-3 mb-2">
                <span className="text-xl">{VOICE_ICONS[voice.gender] || "🎤"}</span>
                <div>
                  <h3 className="font-semibold text-sm">{voice.display_name}</h3>
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-zinc-700/50 text-zinc-400 uppercase">
                    {voice.gender}
                  </span>
                </div>
              </div>
              <p className="text-xs text-zinc-400 line-clamp-2">{voice.description}</p>
            </button>
          );
        })}
      </div>
    </section>
  );
}
