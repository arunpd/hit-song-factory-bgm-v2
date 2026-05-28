"use client";
import React, { useState, useEffect, useMemo } from "react";
import { getDownloadUrl } from "@/lib/api";

export function Logo({ size = 32, color = "var(--ink)", compact = false }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
      <svg width={size} height={size} viewBox="0 0 40 40" style={{ flexShrink: 0 }}>
        <rect x="2" y="2" width="36" height="36" rx="8" fill={color} />
        <circle cx="20" cy="20" r="10" fill="var(--acid)" stroke={color} strokeWidth="2" />
        <circle cx="20" cy="20" r="3" fill={color} />
        <rect x="17" y="6" width="6" height="4" fill="var(--hot)" stroke={color} strokeWidth="1.5" />
      </svg>
      {!compact && (
        <div style={{ lineHeight: 0.9 }}>
          <div style={{ fontFamily: "var(--f-display)", fontSize: 16, fontWeight: 900, letterSpacing: "-0.02em", color }}>HIT MUSIC</div>
          <div style={{ fontFamily: "var(--f-mono)", fontSize: 9, fontWeight: 600, letterSpacing: "0.2em", color, opacity: 0.7 }}>★ FACTORY ★</div>
        </div>
      )}
    </div>
  );
}

export function Waveform({ width = 800, height = 80, seed = 1, color = "var(--ink)", accent = "var(--hot)", progress = 0, bars = 120 }: {
  width?: number; height?: number; seed?: number; color?: string; accent?: string; progress?: number; bars?: number;
}) {
  const data = useMemo(() => {
    const arr: number[] = [];
    let s = seed * 9301 + 49297;
    for (let i = 0; i < bars; i++) {
      s = (s * 9301 + 49297) % 233280;
      const base = 0.2 + (s / 233280) * 0.8;
      const env = Math.sin((i / bars) * Math.PI);
      arr.push(Math.max(0.08, base * (0.4 + 0.7 * env)));
    }
    return arr;
  }, [seed, bars]);

  const barW = width / bars;
  const progBar = Math.floor(progress * bars);

  return (
    <svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none">
      {data.map((v, i) => {
        const rawH = v * height * 0.9;
        const h = Math.round(rawH * 100) / 100;
        const rawY = (height - rawH) / 2;
        const y = Math.round(rawY * 100) / 100;
        const isPast = i < progBar;
        return (
          <rect key={i} x={Math.round((i * barW + 0.5) * 100) / 100} y={y} width={Math.round(Math.max(1, barW - 1.5) * 100) / 100} height={h} fill={isPast ? accent : color} rx={1} />
        );
      })}
    </svg>
  );
}

export function LiveWaveform({ height = 60, bars = 32, color = "var(--ink)" }: { height?: number; bars?: number; color?: string }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 2, height, width: "100%" }}>
      {Array.from({ length: bars }).map((_, i) => (
        <div
          key={i}
          style={{
            flex: 1, height: "100%", background: color,
            transformOrigin: "center",
            animation: `bar-wave ${0.6 + (i % 5) * 0.12}s ease-in-out ${i * 0.03}s infinite`,
            borderRadius: 1,
          }}
        />
      ))}
    </div>
  );
}

const palettes = [
  ["#ff2e88", "#d4ff00", "#0a0014"],
  ["#00d9ff", "#ff6b1a", "#0a0014"],
  ["#7c3aed", "#ffd84d", "#fff7ed"],
  ["#d4ff00", "#2b3fff", "#0a0014"],
  ["#ff6b1a", "#00d9ff", "#fef3c7"],
  ["#ffd84d", "#ff2e88", "#0a0014"],
  ["#2b3fff", "#d4ff00", "#fff7ed"],
  ["#0a0014", "#ff2e88", "#ffd84d"],
];

const videoPalettes = [
  { name: "neon", label: "Neon", colors: ["#ff2e88", "#d4ff00", "#0a0014"] },
  { name: "ocean", label: "Ocean", colors: ["#00d9ff", "#ff6b1a", "#0a0014"] },
  { name: "sunset", label: "Sunset", colors: ["#7c3aed", "#ffd84d", "#fff7ed"] },
  { name: "cyber", label: "Cyber", colors: ["#d4ff00", "#2b3fff", "#0a0014"] },
  { name: "ember", label: "Ember", colors: ["#ff6b1a", "#00d9ff", "#fef3c7"] },
  { name: "gold", label: "Gold", colors: ["#ffd84d", "#ff2e88", "#0a0014"] },
  { name: "vapor", label: "Vapor", colors: ["#2b3fff", "#d4ff00", "#fff7ed"] },
  { name: "dark", label: "Dark", colors: ["#0a0014", "#ff2e88", "#ffd84d"] },
];

export function CoverArt({ seed = 1, size = 120, title = "" }: { seed?: number; size?: number; title?: string }) {
  const p = palettes[seed % palettes.length];
  const variant = seed % 6;

  return (
    <div style={{ width: size, height: size, position: "relative", border: "var(--b-thick)", borderRadius: "var(--r-md)", overflow: "hidden", flexShrink: 0, background: p[2] }}>
      <svg width={size} height={size} viewBox="0 0 100 100" style={{ display: "block" }}>
        <rect width="100" height="100" fill={p[2]} />
        {variant === 0 && (<><circle cx="30" cy="30" r="28" fill={p[0]} /><circle cx="70" cy="70" r="22" fill={p[1]} /><circle cx="50" cy="50" r="8" fill={p[2]} /></>)}
        {variant === 1 && (<><rect x="0" y="0" width="50" height="100" fill={p[0]} /><rect x="50" y="50" width="50" height="50" fill={p[1]} /><circle cx="70" cy="30" r="14" fill={p[2]} /><circle cx="70" cy="30" r="5" fill={p[1]} /></>)}
        {variant === 2 && (<><polygon points="50,10 90,80 10,80" fill={p[0]} /><circle cx="50" cy="60" r="18" fill={p[1]} stroke={p[2]} strokeWidth="2" /></>)}
        {variant === 3 && (<><rect width="100" height="100" fill={p[1]} />{Array.from({ length: 7 }).map((_, i) => (<rect key={i} x={8 + i * 13} y={50 - (i % 3) * 15 - 10} width="10" height={20 + (i % 3) * 15} fill={p[0]} />))}<circle cx="85" cy="20" r="10" fill={p[2]} /></>)}
        {variant === 4 && (<><rect width="100" height="100" fill={p[0]} /><path d="M 0 60 Q 25 40 50 60 T 100 60 L 100 100 L 0 100 Z" fill={p[1]} /><circle cx="25" cy="30" r="12" fill={p[2]} /><circle cx="75" cy="25" r="8" fill={p[2]} /></>)}
        {variant === 5 && (<><rect width="100" height="100" fill={p[2]} /><circle cx="50" cy="50" r="40" fill="none" stroke={p[0]} strokeWidth="3" /><circle cx="50" cy="50" r="28" fill="none" stroke={p[1]} strokeWidth="3" /><circle cx="50" cy="50" r="16" fill={p[0]} /><circle cx="50" cy="50" r="4" fill={p[2]} /></>)}
      </svg>
      {title && (
        <div style={{
          position: "absolute", bottom: 4, left: 4, right: 4,
          fontFamily: "var(--f-display)", fontSize: Math.max(8, size / 14),
          fontWeight: 900, color: p[2], background: p[1],
          padding: "2px 6px", borderRadius: 2, letterSpacing: "-0.02em",
          textTransform: "uppercase", lineHeight: 1, textAlign: "center",
        }}>{title}</div>
      )}
    </div>
  );
}

const navItems = [
  { id: "home", label: "Studio", icon: "◉" },
  { id: "create", label: "Create", icon: "✦", highlight: true },
  { id: "remix", label: "Remix", icon: "↻" },
  { id: "clone", label: "Voice Clone", icon: "🎙" },
  { id: "bgm", label: "BGM", icon: "♪" },
  { id: "library", label: "My Songs", icon: "♫" },
];

export function Sidebar({ current, onNav }: { current: string; onNav: (id: string) => void }) {
  const Item = ({ it }: { it: { id: string; label: string; icon: string; highlight?: boolean } }) => (
    <button
      onClick={() => onNav(it.id)}
      style={{
        display: "flex", alignItems: "center", gap: 12,
        width: "100%", padding: "10px 12px",
        background: current === it.id ? "var(--ink)" : (it.highlight ? "var(--acid)" : "transparent"),
        color: current === it.id ? "var(--paper)" : "var(--ink)",
        border: it.highlight && current !== it.id ? "var(--b-thick)" : "2px solid transparent",
        borderRadius: "var(--r-md)",
        fontFamily: "var(--f-display)", fontSize: 15, fontWeight: 800,
        textTransform: "uppercase", letterSpacing: "0.02em",
        cursor: "pointer",
        boxShadow: it.highlight && current !== it.id ? "3px 3px 0 var(--ink)" : "none",
        transition: "all 0.12s", textAlign: "left" as const,
      }}
    >
      <span style={{ fontSize: 18, width: 20, display: "inline-block" }}>{it.icon}</span>
      {it.label}
    </button>
  );

  return (
    <aside style={{
      width: 220, flexShrink: 0, background: "var(--rice)",
      borderRight: "var(--b-thick)", display: "flex", flexDirection: "column" as const,
      padding: 16, gap: 4, height: "100%",
    }}>
      <div style={{ padding: "4px 8px 20px" }}><Logo /></div>
      <div style={{ fontFamily: "var(--f-mono)", fontSize: 10, fontWeight: 600, letterSpacing: "0.15em", opacity: 0.6, padding: "0 8px 6px" }}>MAKE</div>
      {navItems.map((it) => <Item key={it.id} it={it} />)}
    </aside>
  );
}

export function TopBar({ title, subtitle, actions, children }: {
  title: string; subtitle?: string; actions?: React.ReactNode; children?: React.ReactNode;
}) {
  return (
    <div style={{
      display: "flex", alignItems: "flex-end", justifyContent: "space-between",
      padding: "20px 32px", borderBottom: "var(--b-thick)",
      background: "var(--paper)", gap: 24,
    }}>
      <div>
        {subtitle && <div className="eyebrow" style={{ marginBottom: 4 }}>{subtitle}</div>}
        <h1 className="display" style={{ margin: 0, fontSize: 44, lineHeight: 0.9 }}>{title}</h1>
      </div>
      {children}
      <div style={{ display: "flex", gap: 8, alignItems: "center" }}>{actions}</div>
    </div>
  );
}

export function Sticker({ children, bg = "var(--acid)", rotate = -4, style = {} }: {
  children: React.ReactNode; bg?: string; rotate?: number; style?: React.CSSProperties;
}) {
  return (
    <div style={{
      display: "inline-block", padding: "6px 12px", background: bg,
      border: "var(--b-thick)", borderRadius: "var(--r-pill)",
      fontFamily: "var(--f-display)", fontWeight: 900, fontSize: 13,
      textTransform: "uppercase" as const, letterSpacing: "0.02em",
      transform: `rotate(${rotate}deg)`, boxShadow: "var(--shadow-sm)", ...style,
    }}>{children}</div>
  );
}

export function SongRow({ seed, title, artist, duration, plays, onPlay, mood, compact = false }: {
  seed: number; title: string; artist: string; duration: string; plays: string; mood?: string;
  onPlay: () => void; compact?: boolean;
}) {
  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: compact ? "52px 1fr auto auto" : "24px 64px 1fr 120px 80px 80px 40px",
        alignItems: "center", gap: 16, padding: "8px 12px",
        borderBottom: "1px solid var(--smudge)", cursor: "pointer",
        transition: "background 0.12s",
      }}
      onMouseEnter={(e) => (e.currentTarget.style.background = "var(--cream)")}
      onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
    >
      {!compact && <div style={{ fontFamily: "var(--f-mono)", fontSize: 12, opacity: 0.5 }}>{String(seed).padStart(2, "0")}</div>}
      <CoverArt seed={seed} size={52} />
      <div style={{ minWidth: 0 }}>
        <div style={{ fontFamily: "var(--f-display)", fontSize: 16, fontWeight: 800, textTransform: "uppercase" as const, letterSpacing: "-0.01em" }}>{title}</div>
        <div style={{ fontFamily: "var(--f-mono)", fontSize: 11, opacity: 0.6 }}>@{artist}</div>
      </div>
      {!compact && mood && <span className="tag">{mood}</span>}
      {!compact && <span style={{ fontFamily: "var(--f-mono)", fontSize: 12, opacity: 0.7 }}>{plays}</span>}
      {!compact && <span style={{ fontFamily: "var(--f-mono)", fontSize: 12, opacity: 0.7 }}>{duration}</span>}
      <button onClick={onPlay} style={{
        width: 36, height: 36, borderRadius: "50%",
        background: "var(--ink)", color: "var(--paper)",
        border: "none", cursor: "pointer", fontSize: 14,
      }}>▶</button>
    </div>
  );
}

export function PlayerBar({ playing = true, track, onToggle }: {
  playing?: boolean; track?: { title: string; artist: string; seed: number }; onToggle?: () => void;
}) {
  const t = track || { title: "No Track", artist: "you", seed: 5 };
  const [progress, setProgress] = useState(0.42);
  useEffect(() => {
    if (!playing) return;
    const timer = setInterval(() => setProgress((p) => (p + 0.003) % 1), 200);
    return () => clearInterval(timer);
  }, [playing]);

  return (
    <div style={{
      position: "sticky" as const, bottom: 0, left: 0, right: 0,
      background: "var(--ink)", color: "var(--paper)",
      borderTop: "var(--b-thick)", padding: "10px 20px",
      display: "grid", gridTemplateColumns: "280px 1fr 280px",
      alignItems: "center", gap: 20, zIndex: 50,
    }}>
      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
        <CoverArt seed={t.seed} size={52} />
        <div style={{ minWidth: 0 }}>
          <div style={{ fontFamily: "var(--f-display)", fontSize: 16, fontWeight: 800, lineHeight: 1.1, textTransform: "uppercase" as const }}>{t.title}</div>
          <div style={{ fontFamily: "var(--f-mono)", fontSize: 11, opacity: 0.7 }}>@{t.artist}</div>
        </div>
      </div>
      <div style={{ display: "flex", flexDirection: "column" as const, alignItems: "center", gap: 6 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <button onClick={onToggle} style={{
            width: 40, height: 40, borderRadius: "50%", background: "var(--acid)", color: "var(--ink)",
            border: "2px solid var(--paper)", cursor: "pointer", fontSize: 16, fontWeight: 900,
            display: "flex", alignItems: "center", justifyContent: "center",
          }}>{playing ? "❚❚" : "▶"}</button>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 10, width: "100%" }}>
          <span style={{ fontFamily: "var(--f-mono)", fontSize: 10, opacity: 0.7, width: 32 }}>0:00</span>
          <div style={{ flex: 1, height: 24, position: "relative" as const }}>
            <Waveform width={600} height={24} seed={t.seed} color="rgba(255,247,237,0.3)" accent="var(--acid)" progress={progress} bars={100} />
          </div>
          <span style={{ fontFamily: "var(--f-mono)", fontSize: 10, opacity: 0.7, width: 32 }}>3:00</span>
        </div>
      </div>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "flex-end" as const, gap: 10 }}>
        <span style={{ fontFamily: "var(--f-mono)", fontSize: 10, opacity: 0.6 }}>VOL</span>
        <div style={{ width: 80, height: 4, background: "rgba(255,255,255,0.2)", borderRadius: 2 }}>
          <div style={{ width: "62%", height: "100%", background: "var(--acid)" }} />
        </div>
      </div>
    </div>
  );
}

export function ProgressPage({ jobId, onBack }: { jobId: string; onBack: () => void }) {
  const [job, setJob] = React.useState<any>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [showPalette, setShowPalette] = React.useState(false);

  React.useEffect(() => {
    const poll = async () => {
      try {
        const { fetchJob } = await import("@/lib/api");
        const result = await fetchJob(jobId);
        setJob(result);
        if (result.status === "completed" || result.status === "failed") return true;
      } catch (e) { setError(e instanceof Error ? e.message : "Failed"); return true; }
      return false;
    };
    poll();
    const interval = setInterval(async () => { if (await poll()) clearInterval(interval); }, 3000);
    return () => clearInterval(interval);
  }, [jobId]);

  if (error) return (
    <section style={{ maxWidth: 800, margin: "0 auto", padding: 48, textAlign: "center" as const }}>
      <p style={{ color: "var(--hot)", marginBottom: 16 }}>{error}</p>
      <button className="btn" onClick={onBack}>Go Back</button>
    </section>
  );

  if (!job) return (
    <section style={{ maxWidth: 800, margin: "0 auto", padding: 48, textAlign: "center" as const }}>
      <LiveWaveform height={60} bars={32} color="var(--acid)" />
      <p style={{ fontFamily: "var(--f-mono)", fontSize: 14, marginTop: 16, opacity: 0.6 }}>Loading job...</p>
    </section>
  );

  const isComplete = job.status === "completed";
  const isFailed = job.status === "failed";
  const stages = [
    { label: "Writing lyrics", key: "generating_lyrics" },
    { label: "Composing music", key: "generating_music" },
    { label: "Mastering audio", key: "mastering" },
    { label: "Separating stems", key: "stems" },
    { label: "Rendering YouTube MP4", key: "youtube" },
    { label: "Converting format", key: "converting" },
    { label: "Remixing", key: "remixing" },
    { label: "Voice cloning", key: "cloning" },
  ];
  const statusIdx = stages.findIndex(s => s.key === job.status);

  return (
    <>
      <TopBar subtitle={isFailed ? "Failed" : isComplete ? "Complete" : "Generating"} title={isComplete ? "YOUR SONG IS READY!" : isFailed ? "GENERATION FAILED" : "FACTORY RUNNING."} />
      <div style={{ padding: 32, display: "grid", gridTemplateColumns: "1.4fr 1fr", gap: 24 }}>
        <div>
          <div style={{
            background: "var(--ink)", color: "var(--paper)",
            border: "var(--b-thick)", borderRadius: "var(--r-lg)",
            padding: 36, boxShadow: "var(--shadow-lg)", position: "relative", overflow: "hidden",
          }}>
            {!isComplete && !isFailed && (
              <div style={{ position: "absolute", top: 20, right: 20, display: "flex", gap: 6 }}>
                <div style={{ width: 8, height: 8, borderRadius: "50%", background: "var(--hot)", animation: "pulse-beat 1s infinite" }} />
                <span style={{ fontFamily: "var(--f-mono)", fontSize: 10, letterSpacing: "0.15em", color: "var(--hot)" }}>REC</span>
              </div>
            )}
            <Sticker bg="var(--acid)" rotate={-3} style={{ marginBottom: 16 }}>
              {isComplete ? "DONE" : isFailed ? "FAILED" : "NOW PRINTING"}
            </Sticker>
            <h2 className="display" style={{ fontSize: 42, margin: "0 0 10px", color: "var(--paper)", lineHeight: 0.9 }}>
              {job.result?.title?.toUpperCase() || "YOUR SONG"}
            </h2>
            <div style={{ fontFamily: "var(--f-mono)", fontSize: 12, opacity: 0.6, marginBottom: 28 }}>
              {job.progress}
            </div>

            {!isComplete && !isFailed && (
              <>
                <div style={{ margin: "20px 0 24px" }}>
                  <LiveWaveform height={80} bars={40} color="var(--acid)" />
                </div>
                <div style={{ height: 8, background: "rgba(255,247,237,0.15)", borderRadius: 4, overflow: "hidden" }}>
                  <div style={{
                    width: `${Math.max(10, ((statusIdx + 1) / stages.length) * 100)}%`, height: "100%",
                    background: "linear-gradient(90deg, var(--hot), var(--acid))", transition: "width 0.5s",
                  }} />
                </div>
              </>
            )}

            {isComplete && job.result && (
              <div style={{ marginTop: 16 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 16 }}>
                  <CoverArt seed={jobId.charCodeAt(0)} size={80} title={job.result.title} />
                  <div style={{ fontFamily: "var(--f-mono)", fontSize: 12, opacity: 0.7 }}>
                    {job.result.voice?.toUpperCase() || "ORIGINAL"} {job.result.bpm} BPM {job.result.key} {Math.floor(job.result.duration / 60)}:{(job.result.duration % 60).toString().padStart(2, "0")}
                  </div>
                </div>
                <audio controls src={getDownloadUrl(jobId, `final.${job.result.format}`)} style={{ width: "100%" }} />
              </div>
            )}

            {isFailed && (
              <div style={{ marginTop: 16, padding: 16, background: "rgba(255,46,136,0.2)", border: "1px solid var(--hot)", borderRadius: "var(--r-md)", fontFamily: "var(--f-mono)", fontSize: 13 }}>
                {job.error || "Unknown error occurred"}
              </div>
            )}

            <div style={{ marginTop: 28, display: "flex", flexDirection: "column", gap: 10 }}>
              {stages.map((st, i) => {
                const isActive = st.key === job.status;
                const isDone = statusIdx > i || isComplete;
                return (
                  <div key={i} style={{
                    display: "flex", alignItems: "center", gap: 12,
                    padding: "8px 12px",
                    background: isActive ? "rgba(212,255,0,0.1)" : "transparent",
                    border: isActive ? "1px solid var(--acid)" : "1px solid transparent",
                    borderRadius: 6,
                  }}>
                    <div style={{
                      width: 22, height: 22, borderRadius: "50%",
                      background: isDone ? "var(--acid)" : isActive ? "var(--hot)" : "rgba(255,247,237,0.2)",
                      color: isActive ? "var(--paper)" : "var(--ink)",
                      display: "flex", alignItems: "center", justifyContent: "center",
                      fontFamily: "var(--f-display)", fontSize: 12, fontWeight: 900,
                      animation: isActive ? "spin 2s linear infinite" : "none",
                    }}>{isDone ? "OK" : isActive ? ".." : ""}</div>
                    <div style={{ flex: 1, fontFamily: "var(--f-display)", fontSize: 14, fontWeight: 700, textTransform: "uppercase" as const, opacity: (!isDone && !isActive) ? 0.4 : 1 }}>
                      {st.label}
                    </div>
                    {isActive && <span style={{ fontFamily: "var(--f-mono)", fontSize: 10, color: "var(--acid)" }}>ACTIVE</span>}
                  </div>
                );
              })}
            </div>
          </div>

          <div style={{ display: "flex", gap: 12, marginTop: 20, justifyContent: "space-between" }}>
            <button className="btn ghost" onClick={onBack}>BACK TO STUDIO</button>
            <div style={{ display: "flex", gap: 12 }}>
              {isComplete && job.result && (
                <>
                  <button className="btn hot" onClick={() => setShowPalette(true)} style={{ position: "relative" }}>
                    🎬 Generate Lyrical Video
                  </button>
                  <a href={getDownloadUrl(jobId, `final.${job.result.format}`)} download className="btn primary">DOWNLOAD</a>
                  {job.result.youtube_file && (
                    <a href={getDownloadUrl(jobId, "youtube.mp4")} download className="btn">YOUTUBE MP4</a>
                  )}
                </>
              )}
            </div>
          </div>
        </div>

        {showPalette && job.result && (
          <PaletteSelector
            onSelect={(palette) => {
              setShowPalette(false);
              onBack();
              window.dispatchEvent(new CustomEvent("generate-video", { detail: { jobId, palette } }));
            }}
            onCancel={() => setShowPalette(false)}
          />
        )}

        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <div className="card" style={{ padding: 20, background: "var(--acid)" }}>
            <div style={{ fontFamily: "var(--f-mono)", fontSize: 10, letterSpacing: "0.15em", marginBottom: 6 }}>STATUS</div>
            <div style={{ fontFamily: "var(--f-serif)", fontSize: 20, lineHeight: 1.3, fontStyle: "italic" }}>
              {isComplete ? "Your song is ready to download." : isFailed ? "Something went wrong." : "The factory is working. Hang tight!"}
            </div>
          </div>
          <div className="card" style={{ padding: 20 }}>
            <div style={{ fontFamily: "var(--f-mono)", fontSize: 10, opacity: 0.6, letterSpacing: "0.15em", marginBottom: 12 }}>WHILE YOU WAIT</div>
            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              <button className="chip" onClick={onBack}>Create another song</button>
              <button className="chip">Browse your library</button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

// ── Palette Selector Modal ──────────────────────────────────────

export function PaletteSelector({ onSelect, onCancel }: { onSelect: (name: string) => void; onCancel: () => void }) {
  return (
    <div style={{
      position: "fixed", inset: 0, zIndex: 200,
      background: "rgba(10,0,20,0.85)",
      display: "flex", alignItems: "center", justifyContent: "center",
      animation: "fadeIn 0.2s ease-out",
    }} onClick={onCancel}>
      <div style={{
        background: "var(--paper)", border: "var(--b-thick)", borderRadius: "var(--r-lg)",
        padding: 32, maxWidth: 560, width: "90%", boxShadow: "var(--shadow-lg)",
        animation: "slideUp 0.25s ease-out",
      }} onClick={e => e.stopPropagation()}>
        <div style={{ fontFamily: "var(--f-display)", fontSize: 24, fontWeight: 900, marginBottom: 4, textTransform: "uppercase" }}>
          Choose a Visual Style
        </div>
        <div style={{ fontFamily: "var(--f-mono)", fontSize: 12, opacity: 0.6, marginBottom: 24 }}>
          Each palette changes the lyrics video color scheme
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 12 }}>
          {videoPalettes.map((p) => (
            <button
              key={p.name}
              onClick={() => onSelect(p.name)}
              style={{
                height: 80, borderRadius: 10, border: "3px solid var(--ink)",
                background: `linear-gradient(135deg, ${p.colors[0]}, ${p.colors[1]}, ${p.colors[2]})`,
                cursor: "pointer", position: "relative", overflow: "hidden",
                boxShadow: "var(--shadow-sm)", transition: "transform 0.12s",
              }}
              onMouseEnter={e => e.currentTarget.style.transform = "scale(1.08)"}
              onMouseLeave={e => e.currentTarget.style.transform = "scale(1)"}
            >
              <div style={{
                position: "absolute", bottom: 0, left: 0, right: 0,
                background: "rgba(0,0,0,0.6)", padding: "2px 0",
                fontFamily: "var(--f-mono)", fontSize: 9, fontWeight: 700,
                color: "#fff", textAlign: "center", letterSpacing: "0.1em",
                textTransform: "uppercase",
              }}>{p.label}</div>
            </button>
          ))}
        </div>
        <button
          onClick={onCancel}
          style={{
            marginTop: 20, width: "100%", padding: "10px 0",
            background: "transparent", border: "2px solid var(--ink)", borderRadius: 8,
            fontFamily: "var(--f-display)", fontSize: 14, fontWeight: 800,
            cursor: "pointer", textTransform: "uppercase", letterSpacing: "0.05em",
          }}
        >
          Cancel
        </button>
      </div>
    </div>
  );
}

// ── Video Generation Progress Page ──────────────────────────────

export function VideoProgressPage({ jobId, onBack }: { jobId: string; onBack: () => void }) {
  const [job, setJob] = React.useState<any>(null);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    const poll = async () => {
      try {
        const { fetchJob } = await import("@/lib/api");
        const result = await fetchJob(jobId);
        setJob(result);
        if (result.status === "completed" || result.status === "failed") return true;
      } catch (e) { setError(e instanceof Error ? e.message : "Failed"); return true; }
      return false;
    };
    poll();
    const interval = setInterval(async () => { if (await poll()) clearInterval(interval); }, 3000);
    return () => clearInterval(interval);
  }, [jobId]);

  if (error) return (
    <section style={{ maxWidth: 800, margin: "0 auto", padding: 48, textAlign: "center" }}>
      <p style={{ color: "var(--hot)", marginBottom: 16 }}>{error}</p>
      <button className="btn" onClick={onBack}>Go Back</button>
    </section>
  );

  if (!job) return (
    <section style={{ maxWidth: 800, margin: "0 auto", padding: 48, textAlign: "center" }}>
      <LiveWaveform height={60} bars={32} color="var(--acid)" />
      <p style={{ fontFamily: "var(--f-mono)", fontSize: 14, marginTop: 16, opacity: 0.6 }}>Loading...</p>
    </section>
  );

  const isComplete = job.status === "completed";
  const isFailed = job.status === "failed";

  const videoSteps = [
    { label: "Parsing lyrics", key: "queued" },
    { label: "Generating animated visuals", key: "generating_video" },
    { label: "Rendering 16:9 video", key: "rendering_landscape" },
    { label: "Rendering 9:16 video", key: "rendering_portrait" },
    { label: "Finalizing", key: "finalizing" },
  ];
  const statusIdx = videoSteps.findIndex(s => s.key === job.status);

  return (
    <>
      <TopBar
        subtitle={isFailed ? "Failed" : isComplete ? "Complete" : "Generating"}
        title={isComplete ? "VIDEO READY!" : isFailed ? "VIDEO GENERATION FAILED" : "VIDEO RENDERING"}
      />
      <div style={{ padding: 32, display: "grid", gridTemplateColumns: "1.4fr 1fr", gap: 24 }}>
        <div>
          <div style={{
            background: "var(--ink)", color: "var(--paper)",
            border: "var(--b-thick)", borderRadius: "var(--r-lg)",
            padding: 36, boxShadow: "var(--shadow-lg)", position: "relative", overflow: "hidden",
          }}>
            {!isComplete && !isFailed && (
              <div style={{ position: "absolute", top: 20, right: 20, display: "flex", gap: 6 }}>
                <div style={{ width: 8, height: 8, borderRadius: "50%", background: "var(--hot)", animation: "pulse-beat 1s infinite" }} />
                <span style={{ fontFamily: "var(--f-mono)", fontSize: 10, letterSpacing: "0.15em", color: "var(--hot)" }}>REC</span>
              </div>
            )}
            <Sticker bg="#2b3fff" rotate={-3} style={{ marginBottom: 16 }}>
              {isComplete ? "🎬 DONE" : isFailed ? "FAILED" : "🎬 RENDERING"}
            </Sticker>
            <h2 className="display" style={{ fontSize: 42, margin: "0 0 10px", color: "var(--paper)", lineHeight: 0.9 }}>
              LYRICAL VIDEO
            </h2>
            <div style={{ fontFamily: "var(--f-mono)", fontSize: 12, opacity: 0.6, marginBottom: 28 }}>
              {job.progress}
            </div>

            {!isComplete && !isFailed && (
              <>
                <div style={{ margin: "20px 0 24px" }}>
                  <LiveWaveform height={80} bars={40} color="var(--acid)" />
                </div>
                <div style={{ height: 8, background: "rgba(255,247,237,0.15)", borderRadius: 4, overflow: "hidden" }}>
                  <div style={{
                    width: `${Math.max(10, ((statusIdx + 1) / videoSteps.length) * 100)}%`, height: "100%",
                    background: "linear-gradient(90deg, var(--hot), var(--acid))", transition: "width 0.5s",
                  }} />
                </div>
              </>
            )}

            {isComplete && job.result && (
              <div style={{ marginTop: 16 }}>
                <div style={{ fontFamily: "var(--f-mono)", fontSize: 12, opacity: 0.7, marginBottom: 16 }}>
                  {job.result.palette?.toUpperCase()} PALETTE
                </div>
                {job.result.videos?.landscape && (
                  <div style={{ marginBottom: 16 }}>
                    <div style={{ fontFamily: "var(--f-mono)", fontSize: 10, opacity: 0.5, marginBottom: 6 }}>16:9 PREVIEW</div>
                    <video controls src={getDownloadUrl(jobId, "lyrical_video_16x9.mp4")} style={{ width: "100%", borderRadius: 8 }} />
                  </div>
                )}
                {job.result.videos?.portrait && (
                  <div style={{ marginBottom: 16, maxWidth: 300, margin: "0 auto" }}>
                    <div style={{ fontFamily: "var(--f-mono)", fontSize: 10, opacity: 0.5, marginBottom: 6, textAlign: "center" }}>9:16 PREVIEW</div>
                    <video controls src={getDownloadUrl(jobId, "lyrical_video_9x16.mp4")} style={{ width: "100%", borderRadius: 8 }} />
                  </div>
                )}
                <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginTop: 16 }}>
                  {job.result.videos?.landscape && (
                    <a href={getDownloadUrl(jobId, "lyrical_video_16x9.mp4")} download className="btn primary" style={{ fontSize: 13, padding: "10px 20px" }}>
                      Download 16:9
                    </a>
                  )}
                  {job.result.videos?.portrait && (
                    <a href={getDownloadUrl(jobId, "lyrical_video_9x16.mp4")} download className="btn hot" style={{ fontSize: 13, padding: "10px 20px" }}>
                      Download 9:16
                    </a>
                  )}
                </div>
              </div>
            )}

            {isFailed && (
              <div style={{ marginTop: 16, padding: 16, background: "rgba(255,46,136,0.2)", border: "1px solid var(--hot)", borderRadius: "var(--r-md)", fontFamily: "var(--f-mono)", fontSize: 13 }}>
                {job.error || "Unknown error occurred"}
              </div>
            )}

            <div style={{ marginTop: 28, display: "flex", flexDirection: "column", gap: 10 }}>
              {videoSteps.map((st, i) => {
                const isActive = st.key === job.status;
                const isDone = statusIdx > i || isComplete;
                return (
                  <div key={i} style={{
                    display: "flex", alignItems: "center", gap: 12,
                    padding: "8px 12px",
                    background: isActive ? "rgba(212,255,0,0.1)" : "transparent",
                    border: isActive ? "1px solid var(--acid)" : "1px solid transparent",
                    borderRadius: 6,
                  }}>
                    <div style={{
                      width: 22, height: 22, borderRadius: "50%",
                      background: isDone ? "var(--acid)" : isActive ? "var(--hot)" : "rgba(255,247,237,0.2)",
                      color: isActive ? "var(--paper)" : "var(--ink)",
                      display: "flex", alignItems: "center", justifyContent: "center",
                      fontFamily: "var(--f-display)", fontSize: 12, fontWeight: 900,
                      animation: isActive ? "spin 2s linear infinite" : "none",
                    }}>{isDone ? "OK" : isActive ? ".." : ""}</div>
                    <div style={{ flex: 1, fontFamily: "var(--f-display)", fontSize: 14, fontWeight: 700, textTransform: "uppercase" as const, opacity: (!isDone && !isActive) ? 0.4 : 1 }}>
                      {st.label}
                    </div>
                    {isActive && <span style={{ fontFamily: "var(--f-mono)", fontSize: 10, color: "var(--acid)" }}>ACTIVE</span>}
                  </div>
                );
              })}
            </div>
          </div>

          <div style={{ display: "flex", gap: 12, marginTop: 20, justifyContent: "space-between" }}>
            <button className="btn ghost" onClick={onBack}>BACK TO STUDIO</button>
            <div style={{ display: "flex", gap: 12 }}>
              {isComplete && job.result?.videos?.landscape && (
                <a href={getDownloadUrl(jobId, "lyrical_video_16x9.mp4")} download className="btn hot">DOWNLOAD 16:9</a>
              )}
            </div>
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <div className="card" style={{ padding: 20, background: "var(--acid)" }}>
            <div style={{ fontFamily: "var(--f-mono)", fontSize: 10, letterSpacing: "0.15em", marginBottom: 6 }}>STATUS</div>
            <div style={{ fontFamily: "var(--f-serif)", fontSize: 20, lineHeight: 1.3, fontStyle: "italic" }}>
              {isComplete ? "Your lyrical video is ready to download." : isFailed ? "Something went wrong." : "The video is being rendered."}
            </div>
          </div>
          <div className="card" style={{ padding: 20 }}>
            <div style={{ fontFamily: "var(--f-mono)", fontSize: 10, opacity: 0.6, letterSpacing: "0.15em", marginBottom: 12 }}>VIDEO INFO</div>
            <div style={{ fontFamily: "var(--f-mono)", fontSize: 12, lineHeight: 1.8 }}>
              <div>Format: <strong>MP4</strong></div>
              <div>Resolutions: <strong>1920x1080, 1080x1920</strong></div>
              <div>Codec: <strong>H.264</strong></div>
              <div>Audio: <strong>AAC 192kbps</strong></div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

// ── CSS Animations ──────────────────────────────────────────────

export function VideoAnimations() {
  return (
    <style>{`
      @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
      @keyframes slideUp { from { opacity: 0; transform: translateY(20px); } to { opacity: 1; transform: translateY(0); } }
    `}</style>
  );
}
