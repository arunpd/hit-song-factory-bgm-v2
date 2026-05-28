"use client";
import React, { useState, useRef, useCallback, useEffect } from "react";

// ── Data: matches backend genre_engine.py ───────────────────────────

const ENERGY_LEVELS = [
  { id: "ambient", label: "Ambient", icon: "🌫️", desc: "Atmospheric, spacious, meditative" },
  { id: "chill", label: "Chill", icon: "🧊", desc: "Relaxed, groovy, warm" },
  { id: "upbeat", label: "Upbeat", icon: "⚡", desc: "Energetic, bright, driving" },
  { id: "intense", label: "Intense", icon: "🔥", desc: "Powerful, dramatic, cinematic" },
];

const INSTRUMENT_CATEGORIES: Record<string, string[]> = {
  electronic: ["synth pads", "sub bass", "electronic drums", "arpeggiated synth", "ambient textures"],
  acoustic: ["acoustic guitar", "piano", "soft percussion", "bass guitar", "strings"],
  cinematic: ["orchestral strings", "brass swells", "timpani", "ambient pads", "choral textures"],
  lofi: ["rhodes piano", "vinyl crackle", "boom bap drums", "warm bass", "guitar samples"],
  ambient: ["drone pads", "field recordings", "granular textures", "wind chimes", "reverb-drenched piano"],
  hipHop: ["808 bass", "trap hi-hats", "soul samples", "snap percussion", "warm synth"],
  retro: ["analog synth leads", "TR-808 drums", "palm mute bass", "FM bell tones", "tape delay"],
  indie: ["jangle guitar", "live drums", "bass lines", "organ", "percussion shakers"],
  corporate: ["bright guitar plucks", "piano motifs", "light percussion", "warm bass", "string ostinato"],
  hybrid: ["synth bass", "live strings", "electronic drums", "ambient pads", "piano"],
};

const DURATION_PRESETS = [30, 60, 90, 120, 180, 300];

const VIBE_SUGGESTIONS = [
  "Tech review video — sleek, modern, informative",
  "Travel vlog — adventurous, warm, golden hour vibes",
  "Tutorial / how-to — focused, clean, educational lofi",
  "Motivational / inspirational — cinematic, powerful, building",
  "Gaming / stream — energetic retro synth, high energy",
  "Morning routine vlog — chill acoustic, warm, cozy",
  "Product launch — corporate, bright, optimistic",
  "Late night coding — ambient electronic, minimal, focused",
  "Workout / fitness — intense, driving, powerful beats",
  "Calm meditation — spacious, ambient, peaceful",
];

// ── Component ───────────────────────────────────────────────────────

export function BgmPage({
  onNavigate,
}: {
  onNavigate: (tab: "home" | "create" | "remix" | "clone" | "bgm" | "library") => void;
}) {
  // State
  const [vibe, setVibe] = useState("");
  const [energy, setEnergy] = useState("chill");
  const [selectedCategories, setSelectedCategories] = useState<string[]>(["corporate"]);
  const [duration, setDuration] = useState(120);
  const [loopable, setLoopable] = useState(true);
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedCaption, setGeneratedCaption] = useState<string | null>(null);
  const [jobId, setJobId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // BGM job polling state
  const [bgmJob, setBgmJob] = useState<{ status: string; result?: any } | null>(null);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (!jobId) return;

    const poll = async () => {
      try {
        const res = await fetch(`/api/bgm-jobs/${jobId}`);
        const data = await res.json();
        setBgmJob({ status: data.status, result: data.result || null });

        if (data.status === "completed") {
          if (pollRef.current) clearInterval(pollRef.current);
        } else if (data.status === "failed") {
          if (pollRef.current) clearInterval(pollRef.current);
          setError(data.error || "Generation failed");
        }
      } catch (e: any) {
        setError(e.message || "Polling failed");
      }
    };

    poll();
    pollRef.current = setInterval(poll, 3000);

    return () => {
      if (pollRef.current) clearInterval(pollRef.current);
    };
  }, [jobId]);

  // Derived: all individual instruments from selected categories
  const allInstruments = React.useMemo(() => {
    const set = new Set<string>();
    selectedCategories.forEach((cat) => {
      INSTRUMENT_CATEGORIES[cat]?.forEach((inst) => set.add(inst));
    });
    return Array.from(set);
  }, [selectedCategories]);

  // Handlers
  const toggleCategory = (cat: string) => {
    setSelectedCategories((prev) =>
      prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]
    );
  };

  const generatePreview = useCallback(() => {
    // Build caption client-side (mirrors backend logic)
    const energyCfg = ENERGY_LEVELS.find((e) => e.id === energy);
    const bpmRange: Record<string, [number, number]> = {
      ambient: [50, 70],
      chill: [70, 90],
      upbeat: [90, 120],
      intense: [120, 150],
    };
    const [low, high] = bpmRange[energy] || [70, 90];
    const midBpm = Math.round((low + high) / 2);

    const parts: string[] = [];
    if (vibe) parts.push(vibe);
    if (allInstruments.length > 0) {
      parts.push(`featuring ${allInstruments.join(", ")}`);
    }
    if (energyCfg) parts.push(energyCfg.desc);
    parts.push("instrumental only, no vocals, music sits behind spoken narration");
    if (loopable) parts.push("seamless loop structure, no dramatic ending, consistent energy throughout");
    parts.push(`${midBpm} BPM`);

    setGeneratedCaption(parts.join(". "));
  }, [vibe, energy, allInstruments, loopable]);

  const handleGenerate = useCallback(async () => {
    if (!vibe.trim()) {
      setError("Describe your video vibe first — this drives the music generation.");
      return;
    }

    setIsGenerating(true);
    setError(null);
    setGeneratedCaption(null);

    try {
      const res = await fetch("/api/generate-bgm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          vibe: vibe.trim(),
          energy,
          instruments: allInstruments.length > 0 ? allInstruments : null,
          duration,
          loopable,
          do_mastering: true,
        }),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.detail || "Generation failed");
      }

      const data = await res.json();
      setJobId(data.job_id);
    } catch (e: any) {
      setError(e.message || "Something went wrong");
    } finally {
      setIsGenerating(false);
    }
  }, [vibe, energy, allInstruments, duration, loopable]);

  // ── Render ────────────────────────────────────────────────────────

  return (
    <>
      <TopBar
        subtitle="♪ BGM · Background Music"
        title="BACKGROUND MUSIC"
        actions={
          <button className="btn sm ghost" onClick={() => onNavigate("home")}>
            ← BACK
          </button>
        }
      />

      <div style={{ padding: 32, display: "grid", gridTemplateColumns: "1fr 400px", gap: 32 }}>
        {/* LEFT: Controls */}
        <div style={{ display: "flex", flexDirection: "column", gap: 32 }}>
          {/* Vibe Description */}
          <section>
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 16 }}>
              <h2 className="display" style={{ fontSize: 20, margin: 0 }}>
                VIDEO VIBE
              </h2>
              <Sticker bg="var(--hot)" rotate={-2}>ESSENTIAL</Sticker>
            </div>
            <p style={{ fontFamily: "var(--f-body)", fontSize: 13, opacity: 0.6, marginBottom: 12 }}>
              Describe what your video is about. The AI uses this to compose the perfect background track.
            </p>

            {/* Vibe suggestions */}
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 12 }}>
              {VIBE_SUGGESTIONS.map((s, i) => (
                <button
                  key={i}
                  className="btn sm ghost"
                  onClick={() => setVibe(s)}
                  style={{ fontSize: 11, fontFamily: "var(--f-mono)", padding: "4px 8px" }}
                >
                  {s.length > 40 ? s.slice(0, 40) + "…" : s}
                </button>
              ))}
            </div>

            <textarea
              value={vibe}
              onChange={(e) => setVibe(e.target.value)}
              placeholder="e.g. A tech review video about the new iPhone — sleek, modern, informative..."
              rows={4}
              style={{
                width: "100%",
                padding: 16,
                fontFamily: "var(--f-body)",
                fontSize: 15,
                lineHeight: 1.6,
                border: "var(--b-thick)",
                borderRadius: "var(--r-md)",
                background: "var(--paper)",
                resize: "vertical",
              }}
            />
          </section>

          {/* Energy Level */}
          <section>
            <h2 className="display" style={{ fontSize: 20, margin: "0 0 16px" }}>
              ENERGY LEVEL
            </h2>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: 12 }}>
              {ENERGY_LEVELS.map((level) => (
                <button
                  key={level.id}
                  onClick={() => setEnergy(level.id)}
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "flex-start",
                    gap: 6,
                    padding: 16,
                    border: energy === level.id ? "var(--b-thick)" : "2px solid var(--smudge)",
                    borderRadius: "var(--r-md)",
                    background: energy === level.id ? "var(--ink)" : "var(--paper)",
                    color: energy === level.id ? "var(--paper)" : "var(--ink)",
                    cursor: "pointer",
                    transition: "all 0.12s",
                    textAlign: "left" as const,
                  }}
                >
                  <span style={{ fontSize: 24 }}>{level.icon}</span>
                  <span style={{ fontFamily: "var(--f-display)", fontSize: 16, fontWeight: 800, textTransform: "uppercase" }}>
                    {level.label}
                  </span>
                  <span style={{ fontFamily: "var(--f-mono)", fontSize: 11, opacity: energy === level.id ? 0.7 : 0.5 }}>
                    {level.desc}
                  </span>
                </button>
              ))}
            </div>
          </section>

          {/* Instrument Categories */}
          <section>
            <h2 className="display" style={{ fontSize: 20, margin: "0 0 16px" }}>
              INSTRUMENTS
            </h2>
            <p style={{ fontFamily: "var(--f-body)", fontSize: 13, opacity: 0.6, marginBottom: 12 }}>
              Pick instrument categories. You'll see individual instruments below.
            </p>

            <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 20 }}>
              {Object.keys(INSTRUMENT_CATEGORIES).map((cat) => (
                <button
                  key={cat}
                  onClick={() => toggleCategory(cat)}
                  style={{
                    padding: "8px 14px",
                    border: selectedCategories.includes(cat) ? "var(--b-thick)" : "2px solid var(--smudge)",
                    borderRadius: "var(--r-pill)",
                    background: selectedCategories.includes(cat) ? "var(--acid)" : "var(--paper)",
                    color: selectedCategories.includes(cat) ? "var(--ink)" : "var(--ink)",
                    fontFamily: "var(--f-display)",
                    fontSize: 13,
                    fontWeight: 800,
                    textTransform: "uppercase",
                    cursor: "pointer",
                    transition: "all 0.12s",
                  }}
                >
                  {cat}
                </button>
              ))}
            </div>

            {/* Individual instrument chips */}
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
              {allInstruments.map((inst) => (
                <span
                  key={inst}
                  style={{
                    padding: "4px 10px",
                    border: "1px solid var(--smudge)",
                    borderRadius: "var(--r-pill)",
                    fontFamily: "var(--f-mono)",
                    fontSize: 11,
                    background: "var(--cream)",
                    color: "var(--ink)",
                  }}
                >
                  {inst}
                </span>
              ))}
            </div>
          </section>

          {/* Duration */}
          <section>
            <h2 className="display" style={{ fontSize: 20, margin: "0 0 16px" }}>
              DURATION
            </h2>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              {DURATION_PRESETS.map((d) => (
                <button
                  key={d}
                  onClick={() => setDuration(d)}
                  style={{
                    padding: "10px 20px",
                    border: duration === d ? "var(--b-thick)" : "2px solid var(--smudge)",
                    borderRadius: "var(--r-md)",
                    background: duration === d ? "var(--ink)" : "var(--paper)",
                    color: duration === d ? "var(--paper)" : "var(--ink)",
                    fontFamily: "var(--f-display)",
                    fontSize: 14,
                    fontWeight: 800,
                    cursor: "pointer",
                    transition: "all 0.12s",
                  }}
                >
                  {d >= 60 ? `${d / 60}m` : `${d}s`}
                </button>
              ))}
            </div>
          </section>

          {/* Loop Toggle */}
          <section>
            <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
              <button
                onClick={() => setLoopable(!loopable)}
                style={{
                  width: 56,
                  height: 30,
                  borderRadius: 15,
                  border: "var(--b-thick)",
                  background: loopable ? "var(--acid)" : "var(--paper)",
                  cursor: "pointer",
                  position: "relative",
                  transition: "all 0.12s",
                }}
              >
                <div
                  style={{
                    width: 22,
                    height: 22,
                    borderRadius: "50%",
                    background: "var(--ink)",
                    position: "absolute",
                    top: 2,
                    left: loopable ? 28 : 4,
                    transition: "left 0.12s",
                  }}
                />
              </button>
              <div>
                <div style={{ fontFamily: "var(--f-display)", fontSize: 15, fontWeight: 800, textTransform: "uppercase" }}>
                  Loop-Friendly Structure
                </div>
                <div style={{ fontFamily: "var(--f-mono)", fontSize: 11, opacity: 0.5, marginTop: 2 }}>
                  Seamless loop, no dramatic ending, consistent energy
                </div>
              </div>
            </div>
          </section>

          {/* Generate Button */}
          <button
            className="btn xl hot"
            onClick={handleGenerate}
            disabled={isGenerating || !vibe.trim()}
            style={{ opacity: isGenerating || !vibe.trim() ? 0.5 : 1 }}
          >
            {isGenerating ? "⏳ GENERATING BGM..." : "♪ GENERATE BACKGROUND MUSIC"}
          </button>

          {/* Error */}
          {error && (
            <div style={{
              padding: 16,
              border: "var(--b-thick)",
              borderRadius: "var(--r-md)",
              background: "var(--hot)",
              color: "var(--ink)",
              fontFamily: "var(--f-mono)",
              fontSize: 13,
            }}>
              {error}
            </div>
          )}
        </div>

        {/* RIGHT: Preview Panel */}
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <div style={{
            padding: 24,
            border: "var(--b-thick)",
            borderRadius: "var(--r-lg)",
            background: jobId ? "var(--ink)" : "var(--cream)",
            color: jobId ? "var(--paper)" : "inherit",
          }}>
            {jobId && bgmJob ? (
              /* Progress / Result View */
              <>
                <h3 className="display" style={{ fontSize: 16, margin: "0 0 16px" }}>
                  {bgmJob.status === "completed" ? "✓ GENERATED" : bgmJob.status === "failed" ? "✗ FAILED" : "⏳ GENERATING"}
                </h3>
                {bgmJob.status === "completed" && bgmJob.result ? (
                  <>
                    <div style={{ marginBottom: 16 }}>
                      <p style={{ fontFamily: "var(--f-display)", fontSize: 18, fontWeight: 800, margin: "0 0 4px" }}>
                        {bgmJob.result.title}
                      </p>
                      <p style={{ fontFamily: "var(--f-mono)", fontSize: 11, opacity: 0.5 }}>
                        {bgmJob.result.instruments?.join(" · ")} · {bgmJob.result.bpm} BPM · {bgmJob.result.duration}s
                      </p>
                    </div>
                    {bgmJob.result.audio_file && (
                      <audio controls autoPlay style={{ width: "100%", marginBottom: 16, borderRadius: 8 }}>
                        <source src={`/api/bgm-jobs/${jobId}/audio`} />
                        Your browser does not support audio.
                      </audio>
                    )}
                    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                      <a href={`/api/bgm-jobs/${jobId}/audio`} download className="btn sm hot" style={{ textAlign: "center", textDecoration: "none" }}>
                        ⬇ DOWNLOAD AUDIO
                      </a>
                      <button className="btn sm" onClick={() => { setJobId(null); setBgmJob(null); setError(null); }} style={{ width: "100%" }}>
                        GENERATE ANOTHER
                      </button>
                    </div>
                  </>
                ) : bgmJob.status === "failed" ? (
                  <>
                    <p style={{ fontFamily: "var(--f-body)", fontSize: 13, opacity: 0.7, marginBottom: 12 }}>
                      {bgmJob.result?.error || "Generation failed. Try adjusting your vibe or instruments."}
                    </p>
                    <button className="btn sm" onClick={() => { setJobId(null); setBgmJob(null); setError(null); }} style={{ width: "100%" }}>
                      TRY AGAIN
                    </button>
                  </>
                ) : (
                  <>
                    {/* Progress bar */}
                    <div style={{
                      height: 6, borderRadius: 3, background: "var(--smudge)", marginBottom: 16, overflow: "hidden",
                    }}>
                      <div style={{
                        height: "100%", borderRadius: 3, background: "var(--hot)",
                        width: bgmJob.status === "processing" ? "60%" : "30%",
                        transition: "width 0.5s ease",
                      }} />
                    </div>
                    <p style={{ fontFamily: "var(--f-mono)", fontSize: 12, opacity: 0.6 }}>
                      {bgmJob.status === "pending" ? "📋 Queueing your track..." : "🎵 Composing background music..."}
                    </p>
                    <p style={{ fontFamily: "var(--f-mono)", fontSize: 10, opacity: 0.3 }}>
                      Job: {jobId.slice(0, 8)}… · {bgmJob.result?.vibe || vibe}
                    </p>
                  </>
                )}
              </>
            ) : (
              /* Prompt Preview */
              <>
                <h3 className="display" style={{ fontSize: 16, margin: "0 0 16px" }}>
                  PROMPT PREVIEW
                </h3>
                <p style={{ fontFamily: "var(--f-body)", fontSize: 12, opacity: 0.5, marginBottom: 12 }}>
                  This is what gets sent to the AI music generator. Click "Update Preview" after changing settings.
                </p>

                {generatedCaption ? (
                  <div style={{
                    padding: 16,
                    border: "var(--b-hairline)",
                    borderRadius: "var(--r-md)",
                    background: "var(--paper)",
                    fontFamily: "var(--f-mono)",
                    fontSize: 12,
                    lineHeight: 1.6,
                    whiteSpace: "pre-wrap",
                  }}>
                    {generatedCaption}
                  </div>
                ) : (
                  <div style={{
                    padding: 16,
                    border: "2px dashed var(--smudge)",
                    borderRadius: "var(--r-md)",
                    fontFamily: "var(--f-mono)",
                    fontSize: 12,
                    opacity: 0.4,
                    textAlign: "center" as const,
                  }}>
                    Fill in your vibe and settings, then preview the prompt
                  </div>
                )}

                <button
                  className="btn sm"
                  onClick={generatePreview}
                  style={{ marginTop: 12, width: "100%" }}
                >
                  UPDATE PREVIEW
                </button>
              </>
            )}
          </div>

          {/* Quick Info */}
          <div style={{
            padding: 24,
            border: "var(--b-thick)",
            borderRadius: "var(--r-lg)",
            background: "var(--ink)",
            color: "var(--paper)",
          }}>
            <h3 className="display" style={{ fontSize: 16, margin: "0 0 16px" }}>
              BGM SPECS
            </h3>
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              <InfoRow label="VOCALS" value="NONE (instrumental only)" />
              <InfoRow label="ENDINGS" value={loopable ? "Seamless loop" : "Fade out"} />
              <InfoRow label="DYNAMICS" value={getDynamicsDesc(energy)} />
              <InfoRow label="EST. BPM" value={`${getBpmRange(energy)}`} />
              <InfoRow label="FORMAT" value="MP3 (optimized for video)" />
            </div>
          </div>

          {/* Tips */}
          <div style={{
            padding: 20,
            border: "var(--b-hairline)",
            borderRadius: "var(--r-md)",
            background: "var(--paper)",
          }}>
            <h4 style={{ fontFamily: "var(--f-display)", fontSize: 13, fontWeight: 800, textTransform: "uppercase", margin: "0 0 10px" }}>
              💡 Pro Tips
            </h4>
            <ul style={{ margin: 0, paddingLeft: 16, fontFamily: "var(--f-body)", fontSize: 12, lineHeight: 1.8, opacity: 0.7 }}>
              <li>Be specific about your video type — tech review, vlog, tutorial, etc.</li>
              <li>Lower energy = better for voiceover-heavy videos</li>
              <li>Loop-friendly means the track can repeat without jarring cuts</li>
              <li>Multiple instrument categories add rich texture</li>
            </ul>
          </div>
        </div>
      </div>
    </>
  );
}

// ── Helpers ─────────────────────────────────────────────────────────

function getDynamicsDesc(energy: string): string {
  switch (energy) {
    case "ambient": return "Minimal, static texture";
    case "chill": return "Gentle movement";
    case "upbeat": return "Clear build & release";
    case "intense": return "Strong progression";
    default: return "Gentle movement";
  }
}

function getBpmRange(energy: string): string {
  switch (energy) {
    case "ambient": return "50-70";
    case "chill": return "70-90";
    case "upbeat": return "90-120";
    case "intense": return "120-150";
    default: return "70-90";
  }
}

// ── Mini inline components (avoids import issues) ───────────────────

function TopBar({
  title,
  subtitle,
  actions,
}: {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
}) {
  return (
    <div style={{
      display: "flex", alignItems: "flex-end", justifyContent: "space-between",
      padding: "20px 32px", borderBottom: "var(--b-thick)",
      background: "var(--paper)", gap: 24,
    }}>
      <div>
        {subtitle && (
          <div style={{ fontFamily: "var(--f-mono)", fontSize: 10, fontWeight: 600, letterSpacing: "0.15em", opacity: 0.6, marginBottom: 4 }}>
            {subtitle}
          </div>
        )}
        <h1 style={{ fontFamily: "var(--f-display)", fontSize: 44, lineHeight: 0.9, margin: 0 }}>
          {title}
        </h1>
      </div>
      <div style={{ display: "flex", gap: 8, alignItems: "center" }}>{actions}</div>
    </div>
  );
}

function Sticker({
  children,
  bg = "var(--acid)",
  rotate = -4,
  style = {},
}: {
  children: React.ReactNode;
  bg?: string;
  rotate?: number;
  style?: React.CSSProperties;
}) {
  return (
    <div style={{
      display: "inline-block", padding: "6px 12px", background: bg,
      border: "var(--b-thick)", borderRadius: 999,
      fontFamily: "var(--f-display)", fontWeight: 900, fontSize: 13,
      textTransform: "uppercase", letterSpacing: "0.02em",
      transform: `rotate(${rotate}deg)`,
      boxShadow: "3px 3px 0 var(--ink)",
      ...style,
    }}>{children}</div>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
      <span style={{ fontFamily: "var(--f-mono)", fontSize: 10, opacity: 0.5 }}>{label}</span>
      <span style={{ fontFamily: "var(--f-display)", fontSize: 13, fontWeight: 700 }}>{value}</span>
    </div>
  );
}
