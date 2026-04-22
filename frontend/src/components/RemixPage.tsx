"use client";
import React, { useState, useEffect } from "react";
import { TopBar, Sticker, ProgressPage } from "@/components/shared";
import { fetchGenres, remixSong } from "@/lib/api";

export function RemixPage() {
  const [file, setFile] = useState<File | null>(null);
  const [genre, setGenre] = useState("pop_english");
  const [concept, setConcept] = useState("");
  const [strength, setStrength] = useState(0.7);
  const [bpm, setBpm] = useState(120);
  const [duration, setDuration] = useState(180);
  const [genres, setGenres] = useState<any[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [jobId, setJobId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => { fetchGenres().then(setGenres).catch(() => {}); }, []);

  const handleSubmit = async () => {
    if (!file) { setError("Please upload an audio file"); return; }
    setSubmitting(true);
    setError(null);
    try {
      const fd = new FormData();
      fd.append("audio", file);
      fd.append("genre", genre);
      fd.append("concept", concept);
      fd.append("cover_strength", String(strength));
      fd.append("bpm", String(bpm));
      fd.append("duration", String(duration));
      const { job_id } = await remixSong(fd);
      setJobId(job_id);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Remix failed");
    }
    setSubmitting(false);
  };

  if (jobId) return <ProgressPage jobId={jobId} onBack={() => { setJobId(null); setFile(null); }} />;

  return (
    <>
      <TopBar subtitle="Remix" title="REMIX MODE." />
      <div style={{ padding: 32, display: "grid", gridTemplateColumns: "1fr 380px", gap: 32 }}>
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 8 }}>
            <Sticker bg="var(--hot)" rotate={-3} style={{ color: "var(--paper)" }}>REMIX</Sticker>
            <span className="eyebrow">transform any song</span>
          </div>
          <h2 className="display" style={{ fontSize: 48, margin: "0 0 16px" }}>DROP A <span style={{ color: "var(--hot)" }}>TRACK.</span></h2>
          <p style={{ maxWidth: 600, fontSize: 15, opacity: 0.75, margin: "0 0 24px" }}>
            Upload any song and ACE-Step will transform it into a completely new style. Like a DJ remix but AI-powered.
          </p>

          {/* Upload */}
          <div style={{
            padding: 24, border: "3px dashed var(--ink)", borderRadius: "var(--r-lg)",
            background: file ? "var(--acid)" : "var(--cream)", marginBottom: 24,
            display: "flex", alignItems: "center", gap: 20, cursor: "pointer",
          }} onClick={() => document.getElementById("remix-upload")?.click()}>
            <div style={{
              width: 56, height: 56, background: "var(--ink)", borderRadius: "var(--r-md)",
              display: "flex", alignItems: "center", justifyContent: "center",
              color: "var(--paper)", fontSize: 24, fontWeight: 900,
            }}>UP</div>
            <div style={{ flex: 1 }}>
              <div style={{ fontFamily: "var(--f-display)", fontSize: 18, fontWeight: 800, textTransform: "uppercase" as const }}>
                {file ? file.name : "DROP YOUR SONG HERE"}
              </div>
              <div style={{ fontSize: 13, opacity: 0.7 }}>MP3, WAV, FLAC, OGG</div>
            </div>
            <button className="btn sm">CHOOSE FILE</button>
            <input id="remix-upload" type="file" accept="audio/*" style={{ display: "none" }}
              onChange={(e) => { const f = e.target.files?.[0]; if (f) setFile(f); }} />
          </div>

          {error && <div style={{ padding: 12, background: "var(--hot)", color: "var(--paper)", border: "var(--b-thick)", borderRadius: "var(--r-md)", marginBottom: 16, fontFamily: "var(--f-mono)", fontSize: 13 }}>{error}</div>}

          <h4 className="display" style={{ fontSize: 20, margin: "0 0 12px" }}>TARGET GENRE</h4>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 24 }}>
            {genres.map((g: any) => (
              <button key={g.name} onClick={() => setGenre(g.name)}
                className={`chip ${genre === g.name ? "on" : ""}`}
                style={{ fontSize: 14, padding: "8px 14px" }}>
                {g.display_name}
              </button>
            ))}
          </div>

          <h4 className="display" style={{ fontSize: 20, margin: "0 0 12px" }}>REMIX STRENGTH</h4>
          <div style={{ display: "flex", alignItems: "center", gap: 16, marginBottom: 24 }}>
            <span style={{ fontFamily: "var(--f-mono)", fontSize: 11 }}>Subtle</span>
            <input type="range" min="0.1" max="1.0" step="0.05" value={strength}
              onChange={(e) => setStrength(Number(e.target.value))} style={{ flex: 1 }} />
            <span style={{ fontFamily: "var(--f-mono)", fontSize: 11 }}>Full</span>
            <div className="display" style={{ fontSize: 24 }}>{Math.round(strength * 100)}%</div>
          </div>

          <h4 className="display" style={{ fontSize: 20, margin: "0 0 12px" }}>TARGET BPM</h4>
          <div style={{ display: "flex", alignItems: "center", gap: 16, marginBottom: 24 }}>
            <input type="range" min="60" max="200" value={bpm}
              onChange={(e) => setBpm(Number(e.target.value))} style={{ flex: 1 }} />
            <div className="display" style={{ fontSize: 36 }}>{bpm}</div>
          </div>

          <h4 className="display" style={{ fontSize: 20, margin: "0 0 12px" }}>LENGTH</h4>
          <div style={{ display: "flex", alignItems: "center", gap: 16, marginBottom: 24 }}>
            <input type="range" min="30" max="600" value={duration}
              onChange={(e) => setDuration(Number(e.target.value))} style={{ flex: 1 }} />
            <div className="display" style={{ fontSize: 28 }}>{Math.floor(duration / 60)}:{(duration % 60).toString().padStart(2, "0")}</div>
          </div>

          <h4 className="display" style={{ fontSize: 20, margin: "0 0 12px" }}>STYLE DIRECTION (OPTIONAL)</h4>
          <input className="input" value={concept} onChange={(e) => setConcept(e.target.value)}
            placeholder="e.g. Make it dark and cinematic, or upbeat summer vibes..." />

          <div style={{ marginTop: 32 }}>
            <button className="btn hot lg" onClick={handleSubmit} disabled={submitting || !file}>
              {submitting ? "REMIXING..." : "REMIX THIS TRACK"}
            </button>
          </div>
        </div>

        <aside>
          <div style={{
            position: "sticky", top: 20, background: "var(--ink)", color: "var(--paper)",
            border: "var(--b-thick)", borderRadius: "var(--r-lg)", padding: 20, boxShadow: "var(--shadow-md)",
          }}>
            <div className="eyebrow" style={{ color: "var(--hot)", opacity: 1 }}>REMIX PREVIEW</div>
            <h3 className="display" style={{ fontSize: 24, margin: "6px 0 16px", color: "var(--paper)" }}>RECIPE</h3>
            <div style={{ marginBottom: 14 }}>
              <div style={{ fontFamily: "var(--f-mono)", fontSize: 10, letterSpacing: "0.15em", opacity: 0.6, marginBottom: 6 }}>SOURCE</div>
              <div style={{ fontFamily: "var(--f-display)", fontSize: 16, fontWeight: 800 }}>{file ? file.name : "No file"}</div>
            </div>
            <div style={{ marginBottom: 14 }}>
              <div style={{ fontFamily: "var(--f-mono)", fontSize: 10, letterSpacing: "0.15em", opacity: 0.6, marginBottom: 6 }}>TARGET</div>
              <span className="tag hot">{genre.replace(/_/g, " ")}</span>
            </div>
            <div style={{ marginBottom: 14 }}>
              <div style={{ fontFamily: "var(--f-mono)", fontSize: 10, letterSpacing: "0.15em", opacity: 0.6, marginBottom: 6 }}>STRENGTH</div>
              <div style={{ fontFamily: "var(--f-display)", fontSize: 20, fontWeight: 800 }}>{Math.round(strength * 100)}%</div>
            </div>
          </div>
        </aside>
      </div>
    </>
  );
}
