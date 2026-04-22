import React from "react";

export function Hero() {
  return (
    <section className="relative overflow-hidden py-20 px-6">
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="particle absolute top-20 left-[10%] w-2 h-2 bg-brand-500/30 rounded-full" />
        <div className="particle absolute top-40 right-[15%] w-3 h-3 bg-brand-400/20 rounded-full" style={{ animationDelay: "1s" }} />
        <div className="particle absolute bottom-32 left-[25%] w-2 h-2 bg-cyan-500/20 rounded-full" style={{ animationDelay: "2s" }} />
        <div className="particle absolute top-1/3 right-[30%] w-1.5 h-1.5 bg-brand-300/25 rounded-full" style={{ animationDelay: "3s" }} />
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-brand-500/5 rounded-full blur-3xl" />
        <div className="absolute bottom-1/4 right-1/4 w-80 h-80 bg-cyan-500/5 rounded-full blur-3xl" />
      </div>

      <div className="max-w-5xl mx-auto text-center relative">
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-brand-500/10 border border-brand-500/20 text-brand-400 text-sm font-medium mb-8">
          <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
          Powered by ACE-Step 1.5 + GPT-4
        </div>
        <h1 className="text-6xl md:text-8xl font-bold tracking-tight mb-6">
          <span className="gradient-text">HIT SONG</span>
          <br />
          <span className="text-white/90">FACTORY</span>
        </h1>
        <p className="text-xl text-zinc-400 max-w-2xl mx-auto mb-10 leading-relaxed">
          Generate commercial-grade songs with AI. Pick a genre, describe your vision,
          choose a voice — get a studio-quality track in minutes.
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          {["Bollywood", "Hip-Hop", "Devotional", "Pop", "Country", "Bhangra", "Lo-Fi"].map((g) => (
            <span key={g} className="px-3 py-1.5 rounded-full bg-zinc-800/80 border border-zinc-700/50 text-sm text-zinc-300">
              {g}
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}
