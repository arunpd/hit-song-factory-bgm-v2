import React from "react";
import { Genre } from "@/lib/api";

interface Props {
  genres: Genre[];
  selected: string;
  onSelect: (name: string) => void;
  loading: boolean;
}

const GENRE_EMOJIS: Record<string, string> = {
  bollywood_romantic: "🎵",
  bollywood_dance: "💃",
  bollywood_devotional: "🙏",
  hip_hop_western: "🎹",
  pop_english: "🎤",
  country: "🪕",
  indie_rock: "🎸",
  lo_fi_chill: "❄️",
  punjabi_bhangra: "🎪",
  carnatic_fusion: "🎶",
};

const GENRE_COLORS: Record<string, string> = {
  bollywood_romantic: "from-rose-500/20 to-pink-500/20 border-rose-500/30",
  bollywood_dance: "from-orange-500/20 to-yellow-500/20 border-orange-500/30",
  bollywood_devotional: "from-amber-500/20 to-yellow-500/20 border-amber-500/30",
  hip_hop_western: "from-purple-500/20 to-indigo-500/20 border-purple-500/30",
  pop_english: "from-blue-500/20 to-cyan-500/20 border-blue-500/30",
  country: "from-green-500/20 to-emerald-500/20 border-green-500/30",
  indie_rock: "from-red-500/20 to-orange-500/20 border-red-500/30",
  lo_fi_chill: "from-sky-500/20 to-blue-500/20 border-sky-500/30",
  punjabi_bhangra: "from-yellow-500/20 to-red-500/20 border-yellow-500/30",
  carnatic_fusion: "from-teal-500/20 to-emerald-500/20 border-teal-500/30",
};

export function GenreSelector({ genres, selected, onSelect, loading }: Props) {
  if (loading) {
    return (
      <section className="max-w-5xl mx-auto px-6 py-12">
        <h2 className="text-2xl font-bold mb-6 text-center">Choose Your Genre</h2>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
          {[...Array(10)].map((_, i) => (
            <div key={i} className="h-32 rounded-xl bg-zinc-800/50 animate-pulse" />
          ))}
        </div>
      </section>
    );
  }

  return (
    <section className="max-w-5xl mx-auto px-6 py-12">
      <h2 className="text-2xl font-bold mb-2 text-center">Choose Your Genre</h2>
      <p className="text-zinc-400 text-center mb-8">Select a genre to set the foundation for your song</p>
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
        {genres.map((genre) => {
          const isSelected = selected === genre.name;
          const colors = GENRE_COLORS[genre.name] || "from-zinc-500/10 to-zinc-500/10 border-zinc-500/20";
          return (
            <button
              key={genre.name}
              onClick={() => onSelect(genre.name)}
              className={`genre-card relative p-4 rounded-xl border bg-gradient-to-br text-left transition-all ${
                isSelected
                  ? `${colors} ring-2 ring-brand-500/50 shadow-lg shadow-brand-500/10`
                  : "from-zinc-800/50 to-zinc-800/30 border-zinc-700/50 hover:border-zinc-600/50"
              }`}
            >
              <div className="text-2xl mb-2">{GENRE_EMOJIS[genre.name] || "🎵"}</div>
              <h3 className="font-semibold text-sm mb-1">{genre.display_name}</h3>
              <p className="text-xs text-zinc-400 line-clamp-2">{genre.description}</p>
              <div className="mt-2 flex flex-wrap gap-1">
                <span className="text-[10px] px-1.5 py-0.5 rounded bg-zinc-700/50 text-zinc-400">
                  {genre.default_bpm} BPM
                </span>
                <span className="text-[10px] px-1.5 py-0.5 rounded bg-zinc-700/50 text-zinc-400">
                  {genre.default_duration}s
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
