"use client";
import React, { useState, useEffect } from "react";
import { TopBar, Sticker, ProgressPage } from "@/components/shared";
import { fetchGenres, voiceCloneSong } from "@/lib/api";

export function ClonePage() {
  const [file, setFile] = useState<File | null>(null);
  const [genre, setGenre] = useState("bollywood_romantic");
  const [concept, setConcept] = useState("");
  const [bpm, setBpm] = useState(90);
  const [duration, setDuration] = useState(180);
  const [genres, setGenres] = useState<any[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [jobId, setJobId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => { fetchGenres().then(setGenres).catch(() => {}); }, []);

  const handleSubmit = async () => {
    if (!file) { setError("Please upload a voice sample"); return; }
    if (!concept.trim()) { setError("Please describe the song you want"); return; }
    setSubmitting(true);
    setError(null);
    try {
      const fd = new FormData();
      fd.append("audio", file);
      fd.append("genre", genre);
      fd.append("concept", concept);
      fd.append("bpm", String(bpm));
      fd.append("duration", String(duration));
      const { job_id } = await voiceCloneSong(fd);
      setJobId(job_id);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Voice clone failed");
    }
    setSubmitting(false);
  };

  if (jobId) return <ProgressPage jobId={jobId} onBack={() => { setJobId(null); setFile(null); }} />;

  return (
    <>
      <TopBar subtitle="Voice Clone" title="CLONE YOUR VOICE." />
      <div style={{ padding: 32, display: "grid", gridTemplateColumns: "1fr 380px", gap: 32 }}>
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 8 }}>
            <Sticker bg="var(--violet)" rotate={-2} style={{ color: "var(--paper)" }}>CLONE</Sticker>
            <span className="eyebrow">sing in any voice</span>
          </div>
          <h2 className="display" style={{ fontSize: 48, margin: "0 0 16px" }}>WHO DO YOU <span style={{ color: "var(--violet)" }}>WANT</span> TO SING?</h2>
          <p style={{ maxWidth: 600, fontSize: 15, opacity: 0.75, margin: "0 0 24px" }}>
            Upload a voice sample (10-30 seconds). ACE-Step will generate a brand new song sung in that voice. No training needed.
          </p>

          {/* Upload */}
          <div style={{
            padding: 24, border: "3px dashed var(--ink)", borderRadius: "var(--r-lg)",
            background: file ? "var(--violet)" : "var(--cream)", marginBottom: 24,
            display: "flex", alignItems: "center", gap: 20, cursor: "pointer",
            color: file ? "var(--paper)" : "var(--ink)",
          }} onClick={() => document.getElementById("clone-upload")?.click()}>
            <div style={{
              width: 56, height: 56, background: file ? "var(--paper)" : "var(--ink)",
              borderRadius: "var(--r-md)", display: "flex", alignItems: "center", justifyContent: "center",
              color: file ? "var(--violet)" : "var(--paper)", fontSize: 24, fontWeight: 900,
            }}>MIC</div>
            <div style={{ flex: 1 }}>
              <div style={{ fontFamily: "var(--f-display)", fontSize: 18, fontWeight: 800, textTransform: "uppercase" as const }}>
                {file ? file.name : "DROP VOICE SAMPLE HERE"}
              </div>
              <div style={{ fontSize: 13, opacity: 0.7 }}>MP3, WAV - 10-30 seconds of the voice you want</div>
            </div>
            <button className="btn sm">CHOOSE FILE</button>
            <input id="clone-upload" type="file" accept="audio/*" style={{ display: "none" }}
              onChange={(e) => { const f = e.target.files?.[0]; if (f) setFile(f); }} />
          </div>

          {error && <div style={{ padding: 12, background: "var(--hot)", color: "var(--paper)", border: "var(--b-thick)", borderRadius: "var(--r-md)", marginBottom: 16, fontFamily: "var(--f-mono)", fontSize: 13 }}>{error}</div>}

          <h4 className="display" style={{ fontSize: 20, margin: "0 0 12px" }}>GENRE</h4>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 24 }}>
            {genres.map((g: any) => (
              <button key={g.name} onClick={() => { setGenre(g.name); setBpm(g.default_bpm); setDuration(g.default_duration); }}
                className={`chip ${genre === g.name ? "on" : ""}`}
                style={{ fontSize: 14, padding: "8px 14px" }}>
                {g.display_name}
              </button>
            ))}
          </div>

          <h4 className="display" style={{ fontSize: 20, margin: "0 0 12px" }}>WHAT SONG DO YOU WANT?</h4>
          <textarea className="textarea" value={concept} onChange={(e) => setConcept(e.target.value)}
            rows={4} placeholder="A romantic Bollywood song about monsoon rain in Mumbai..." />

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 24, marginTop: 24 }}>
            <div>
              <h4 className="display" style={{ fontSize: 20, margin: "0 0 12px" }}>BPM</h4>
              <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                <input type="range" min="60" max="200" value={bpm} onChange={(e) => setBpm(Number(e.target.value))} style={{ flex: 1 }} />
                <div className="display" style={{ fontSize: 36 }}>{bpm}</div>
              </div>
            </div>
            <div>
              <h4 className="display" style={{ fontSize: 20, margin: "0 0 12px" }}>LENGTH</h4>
              <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                <input type="range" min="30" max="600" value={duration} onChange={(e) => setDuration(Number(e.target.value))} style={{ flex: 1 }} />
                <div className="display" style={{ fontSize: 28 }}>{Math.floor(duration / 60)}:{(duration % 60).toString().padStart(2, "0")}</div>
              </div>
            </div>
          </div>

          <div style={{ marginTop: 32 }}>
            <button className="btn violet lg" onClick={handleSubmit} disabled={submitting || !file || !concept.trim()}>
              {submitting ? "GENERATING..." : "GENERATE IN THIS VOICE"}
            </button>
          </div>
        </div>

        <aside>
          <div style={{
            position: "sticky", top: 20, background: "var(--ink)", color: "var(--paper)",
            border: "var(--b-thick)", borderRadius: "var(--r-lg)", padding: 20, boxShadow: "var(--shadow-md)",
          }}>
            <div className="eyebrow" style={{ color: "var(--violet)", opacity: 1 }}>CLONE PREVIEW</div>
            <h3 className="display" style={{ fontSize: 24, margin: "6px 0 16px", color: "var(--paper)" }}>VOICE SOURCE</h3>
            <div style={{ marginBottom: 14 }}>
              <div style={{ fontFamily: "var(--f-mono)", fontSize: 10, letterSpacing: "0.15em", opacity: 0.6, marginBottom: 6 }}>REFERENCE</div>
              <div style={{ fontFamily: "var(--f-display)", fontSize: 16, fontWeight: 800 }}>{file ? file.name : "No file"}</div>
            </div>
            <div style={{ marginBottom: 14 }}>
              <div style={{ fontFamily: "var(--f-mono)", fontSize: 10, letterSpacing: "0.15em", opacity: 0.6, marginBottom: 6 }}>TARGET GENRE</div>
              <span className="tag violet">{genre.replace(/_/g, " ")}</span>
            </div>
            <div style={{ marginBottom: 14 }}>
              <div style={{ fontFamily: "var(--f-mono)", fontSize: 10, letterSpacing: "0.15em", opacity: 0.6, marginBottom: 6 }}>CONCEPT</div>
              <div style={{ fontFamily: "var(--f-serif)", fontSize: 14, lineHeight: 1.4, fontStyle: "italic" }}>{concept || "..."}</div>
            </div>
          </div>
        </aside>
      </div>
    </>
  );
}
