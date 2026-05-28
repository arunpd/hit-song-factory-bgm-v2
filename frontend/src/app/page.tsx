"use client";
import React, { useEffect } from "react";
import { useSongCreator } from "@/hooks/useSongCreator";
import { Sidebar, TopBar, Sticker, Waveform, CoverArt, SongRow, PlayerBar, LiveWaveform, Logo, ProgressPage } from "@/components/shared";
import { getDownloadUrl } from "@/lib/api";
import { RemixPage } from "@/components/RemixPage";
import { ClonePage } from "@/components/ClonePage";
import { BgmPage } from "@/components/BgmPage";

export default function HomePage() {
  const s = useSongCreator();

  useEffect(() => { s.loadGenres(); s.loadVoices(); s.loadJobs(); }, []);

  return (
    <div style={{ display: "flex", height: "100vh", overflow: "hidden" }}>
      <Sidebar current={s.activeTab} onNav={(id) => s.setActiveTab(id as any)} />
      <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "auto" }}>
        {s.activeTab === "create" && s.step === "create" && <CreateFlow s={s} />}
        {s.activeTab === "create" && s.step === "progress" && s.currentJobId && (
          <ProgressPage jobId={s.currentJobId} onBack={s.handleBack} />
        )}
        {s.activeTab === "home" && <StudioDashboard s={s} />}
        {s.activeTab === "remix" && <RemixPage />}
        {s.activeTab === "clone" && <ClonePage />}
        {s.activeTab === "bgm" && <BgmPage onNavigate={s.setActiveTab} />}
        {s.activeTab === "library" && <LibraryPage s={s} />}
        <PlayerBar />
      </div>
    </div>
  );
}

// ============================================
// HOME / STUDIO DASHBOARD
// ============================================
function StudioDashboard({ s }: { s: ReturnType<typeof useSongCreator> }) {
  return (
    <>
      <TopBar
        subtitle="◉ Studio · Dashboard"
        title="THE STUDIO."
        actions={<>
          <button className="btn primary lg" onClick={() => s.setActiveTab("create")}>✦ NEW SONG</button>
        </>}
      />
      <div style={{ padding: 32, maxWidth: 1000, margin: "0 auto" }}>
        {/* Welcome hero */}
        <div style={{
          background: "var(--ink)", color: "var(--paper)",
          border: "var(--b-thick)", borderRadius: "var(--r-lg)",
          padding: "48px 40px", marginBottom: 32,
          boxShadow: "var(--shadow-lg)", position: "relative", overflow: "hidden",
        }}>
          <div style={{ position: "absolute", top: 0, right: 0, width: 200, height: 200, opacity: 0.1 }}>
            <Waveform width={200} height={200} seed={42} color="var(--acid)" accent="var(--hot)" bars={40} />
          </div>
          <Sticker bg="var(--acid)" rotate={-3} style={{ marginBottom: 20 }}>WELCOME BACK</Sticker>
          <h2 className="display" style={{ fontSize: 48, margin: "0 0 12px", lineHeight: 0.9 }}>
            MAKE YOUR NEXT HIT.
          </h2>
          <p style={{ fontFamily: "var(--f-body)", fontSize: 18, opacity: 0.8, maxWidth: 500, lineHeight: 1.6 }}>
            Describe any song idea — a feeling, a scene, a story. Our AI will compose, arrange, and master it for you.
          </p>
          <button className="btn xl hot" style={{ marginTop: 24 }} onClick={() => s.setActiveTab("create")}>
            ✦ START CREATING
          </button>
        </div>

        {/* Quick actions */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 16, marginBottom: 32 }}>
          {[
            { icon: "✦", title: "New Song", desc: "AI-composed from your concept", color: "var(--acid)", tab: "create" },
            { icon: "♪", title: "Background Music", desc: "Instrumental tracks for your videos", color: "var(--cyan)", tab: "bgm" },
            { icon: "↻", title: "Remix", desc: "Transform existing audio", color: "var(--violet)", tab: "remix" },
            { icon: "🎙", title: "Voice Clone", desc: "Sing in any voice", color: "var(--hot)", tab: "clone" },
          ].map((item, i) => (
            <div key={i} className="card" style={{
              padding: 24, cursor: "pointer",
              background: item.color,
              transform: `rotate(${(i - 1) * 1.5}deg)`,
              transition: "transform 0.15s",
            }}
              onMouseEnter={(e) => (e.currentTarget.style.transform = `rotate(0deg) scale(1.03)`)}
              onMouseLeave={(e) => (e.currentTarget.style.transform = `rotate(${(i - 1) * 1.5}deg)`)}
              onClick={() => s.setActiveTab(item.tab as any)}
            >
              <div style={{ fontSize: 32, marginBottom: 12 }}>{item.icon}</div>
              <div style={{ fontFamily: "var(--f-display)", fontSize: 20, fontWeight: 900, textTransform: "uppercase" }}>{item.title}</div>
              <div style={{ fontFamily: "var(--f-mono)", fontSize: 12, opacity: 0.7, marginTop: 4 }}>{item.desc}</div>
            </div>
          ))}
        </div>

        {/* Recent songs */}
        {s.jobs.length > 0 && (
          <div>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16 }}>
              <h3 className="display" style={{ fontSize: 24, margin: 0 }}>RECENT PROJECTS</h3>
              <button className="btn sm ghost" onClick={() => s.setActiveTab("library")}>VIEW ALL →</button>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 12 }}>
              {s.jobs.slice(0, 4).map((j, i) => (
                <div key={j.job_id} className="card" style={{
                  padding: 12, cursor: "pointer",
                  transform: `rotate(${(i % 2) * 1.5 - 0.75}deg)`,
                }}
                  onClick={() => { s.setCurrentJobId(j.job_id); s.setStep("progress"); }}
                >
                  <CoverArt seed={j.job_id.charCodeAt(0) + i} size={80} title={j.result?.title || "..." } />
                  <div style={{ marginTop: 8, fontFamily: "var(--f-display)", fontSize: 12, fontWeight: 800, textTransform: "uppercase" }}>
                    {j.result?.title || "Untitled"}
                  </div>
                  <div style={{ fontFamily: "var(--f-mono)", fontSize: 10, opacity: 0.5, marginTop: 2 }}>
                    {j.status === "completed" ? "✓ Ready" : j.status === "failed" ? "✗ Failed" : "⏳ Processing"}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Features grid */}
        <div style={{ marginTop: 48 }}>
          <h3 className="display" style={{ fontSize: 24, marginBottom: 16 }}>WHAT YOU CAN DO</h3>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 12 }}>
            {[
              { title: "AI Song Generation", desc: "Text-to-song in any genre or mood", icon: "🎵" },
              { title: "Background Music", desc: "Instrumental tracks for YouTube videos", icon: "♪" },
              { title: "Lyric Writing", desc: "AI-composed lyrics in any language", icon: "✍️" },
              { title: "Voice Cloning", desc: "Generate songs in any voice", icon: "🎙️" },
              { title: "Lyrical Videos", desc: "Animated music videos with synced lyrics", icon: "🎬" },
              { title: "Remix", desc: "Transform existing audio with AI", icon: "↻" },
            ].map((f, i) => (
              <div key={i} style={{
                display: "flex", gap: 14, padding: 16,
                border: "var(--b-hairline)", borderRadius: "var(--r-md)",
                background: i % 2 === 0 ? "var(--paper)" : "var(--cream)",
              }}>
                <div style={{ fontSize: 28 }}>{f.icon}</div>
                <div>
                  <div style={{ fontFamily: "var(--f-display)", fontSize: 15, fontWeight: 800, textTransform: "uppercase" }}>{f.title}</div>
                  <div style={{ fontFamily: "var(--f-body)", fontSize: 13, opacity: 0.7, marginTop: 2 }}>{f.desc}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}

// ============================================
// CREATE FLOW (4-step wizard)
// ============================================
function CreateFlow({ s }: { s: ReturnType<typeof useSongCreator> }) {
  const steps = ["PROMPT", "STYLE", "VOICE & LYRICS", "GENERATE"];
  const step = s.lyricsStep;

  return (
    <>
      <TopBar
        subtitle="✦ Create · New Song"
        title="FACTORY FLOOR"
        actions={<><button className="btn sm ghost">⎘ Save Draft</button></>}
      />
      {/* Step rail */}
      <div style={{
        padding: "16px 32px", borderBottom: "var(--b-thick)",
        display: "flex", alignItems: "center", gap: 4, background: "var(--cream)",
      }}>
        {steps.map((st, i) => (
          <React.Fragment key={i}>
            <button onClick={() => s.setLyricsStep(i)} style={{
              display: "flex", alignItems: "center", gap: 8,
              padding: "6px 14px",
              background: i === step ? "var(--ink)" : (i < step ? "var(--acid)" : "var(--paper)"),
              color: i === step ? "var(--paper)" : "var(--ink)",
              border: "var(--b-thick)", borderRadius: "var(--r-pill)",
              fontFamily: "var(--f-display)", fontSize: 13, fontWeight: 800,
              textTransform: "uppercase", letterSpacing: "0.02em",
              cursor: "pointer", boxShadow: i === step ? "var(--shadow-sm)" : "none",
            }}>
              <span style={{
                width: 20, height: 20, borderRadius: "50%",
                background: i === step ? "var(--acid)" : "var(--ink)",
                color: i === step ? "var(--ink)" : "var(--paper)",
                display: "inline-flex", alignItems: "center", justifyContent: "center",
                fontSize: 11, fontWeight: 900,
              }}>{i < step ? "✓" : i + 1}</span>
              {st}
            </button>
            {i < steps.length - 1 && <div style={{ flex: "0 0 20px", height: 2, background: "var(--ink)" }} />}
          </React.Fragment>
        ))}
        <div style={{ flex: 1 }} />
      </div>

      <div style={{ padding: 32, display: "grid", gridTemplateColumns: "1fr 380px", gap: 32 }}>
        <div>
          {step === 0 && <StepPrompt s={s} />}
          {step === 1 && <StepStyle s={s} />}
          {step === 2 && <StepVoice s={s} />}
          {step === 3 && <StepGenerate s={s} />}
          <div style={{ display: "flex", justifyContent: "space-between", marginTop: 32 }}>
            <button className="btn ghost" onClick={() => s.setLyricsStep(Math.max(0, step - 1))} disabled={step === 0}>← BACK</button>
            {step < 3 ? (
              <button className="btn primary lg" onClick={() => s.setLyricsStep(step + 1)}>NEXT STEP →</button>
            ) : (
              <button className="btn hot lg" onClick={s.handleGenerate} disabled={s.isGenerating}>
                {s.isGenerating ? "GENERATING..." : "⚡ GENERATE SONG"}
              </button>
            )}
          </div>
        </div>
        {/* Preview sidebar */}
        <aside>
          <div style={{
            position: "sticky", top: 20,
            background: "var(--ink)", color: "var(--paper)",
            border: "var(--b-thick)", borderRadius: "var(--r-lg)",
            padding: 20, boxShadow: "var(--shadow-md)",
          }}>
            <div className="eyebrow" style={{ color: "var(--acid)", opacity: 1 }}>◉ LIVE PREVIEW</div>
            <h3 className="display" style={{ fontSize: 24, margin: "6px 0 16px", color: "var(--paper)" }}>YOUR RECIPE</h3>
            <div style={{ marginBottom: 14 }}>
              <div style={{ fontFamily: "var(--f-mono)", fontSize: 10, letterSpacing: "0.15em", opacity: 0.6, marginBottom: 6 }}>PROMPT</div>
              <div style={{ fontFamily: "var(--f-serif)", fontSize: 14, lineHeight: 1.4, fontStyle: "italic" }}>&ldquo;{s.concept.slice(0, 100) || "Describe your song..."}&rdquo;</div>
            </div>
            <div style={{ marginBottom: 14 }}>
              <div style={{ fontFamily: "var(--f-mono)", fontSize: 10, letterSpacing: "0.15em", opacity: 0.6, marginBottom: 6 }}>GENRE</div>
              <span className="tag acid">{s.selectedGenre.replace(/_/g, " ")}</span>
            </div>
            <div style={{ marginBottom: 14 }}>
              <div style={{ fontFamily: "var(--f-mono)", fontSize: 10, letterSpacing: "0.15em", opacity: 0.6, marginBottom: 6 }}>VOICE</div>
              <div style={{ fontFamily: "var(--f-display)", fontSize: 16, fontWeight: 800 }}>{s.selectedVoice.replace(/_/g, " ").toUpperCase()}</div>
            </div>
            <div style={{ marginBottom: 14 }}>
              <div style={{ fontFamily: "var(--f-mono)", fontSize: 10, letterSpacing: "0.15em", opacity: 0.6, marginBottom: 6 }}>BPM · LENGTH</div>
              <div style={{ fontFamily: "var(--f-display)", fontSize: 16, fontWeight: 800 }}>{s.bpm} BPM · {Math.floor(s.duration / 60)}:{(s.duration % 60).toString().padStart(2, "0")}</div>
            </div>
            <div style={{ opacity: 0.4, marginBottom: 8 }}>
              <Waveform width={320} height={60} seed={s.concept.length || 1} color="var(--paper)" accent="var(--acid)" progress={0} bars={60} />
            </div>
            <div style={{ fontFamily: "var(--f-mono)", fontSize: 10, opacity: 0.5, textAlign: "center" }}>PREVIEW APPEARS AFTER GENERATION</div>
          </div>
        </aside>
      </div>
    </>
  );
}

function StepPrompt({ s }: { s: ReturnType<typeof useSongCreator> }) {
  return (
    <div>
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 8 }}>
        <Sticker bg="var(--hot)" rotate={-4} style={{ color: "var(--paper)" }}>STEP 01</Sticker>
        <span className="eyebrow">describe the vibe</span>
      </div>
      <h2 className="display" style={{ fontSize: 48, margin: "0 0 16px" }}>WHAT&apos;S THE <span style={{ color: "var(--hot)" }}>STORY?</span></h2>
      <p style={{ maxWidth: 600, fontSize: 15, opacity: 0.75, margin: "0 0 24px" }}>
        Paint us a scene. Be specific — vibe, setting, feeling, characters. The more detail, the better the song.
      </p>
      <textarea
        className="textarea"
        value={s.concept}
        onChange={(e) => s.setConcept(e.target.value)}
        rows={6}
        placeholder="A Bollywood romantic song about meeting someone special during monsoon rain in Mumbai..."
      />
      <div style={{ display: "flex", gap: 16, marginTop: 16, flexWrap: "wrap" }}>
        {["✦ Make it more cinematic", "◆ Add a story arc", "♪ Bollywood romantic", "♪ Punjabi party", "♪ Hip-Hop street", "♪ Devotional bhajan"].map((t) => (
          <button key={t} className="chip" onClick={() => {
            if (t.includes("Bollywood romantic")) s.setConcept("A romantic Bollywood song about finding love unexpectedly, with emotional melody and poetic Hindi lyrics");
            if (t.includes("Punjabi party")) s.setConcept("A high-energy Punjabi Bhangra song for celebration, with dhol beats and catchy hooks");
            if (t.includes("Hip-Hop")) s.setConcept("A confident hip-hop track about rising from the streets, with hard-hitting 808s and wordplay");
            if (t.includes("Devotional")) s.setConcept("A soulful devotional bhajan praising divine love, with harmonium and peaceful atmosphere");
          }}>{t}</button>
        ))}
      </div>
    </div>
  );
}

function StepStyle({ s }: { s: ReturnType<typeof useSongCreator> }) {
  return (
    <div>
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 8 }}>
        <Sticker bg="var(--cyan)" rotate={2}>STEP 02</Sticker>
        <span className="eyebrow">dial in the sound</span>
      </div>
      <h2 className="display" style={{ fontSize: 48, margin: "0 0 24px" }}>PICK YOUR <span style={{ color: "var(--cyan)" }}>POISON.</span></h2>

      <section style={{ marginBottom: 28 }}>
        <h4 className="display" style={{ fontSize: 20, margin: "0 0 12px" }}>GENRE</h4>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
          {s.genres.map((g) => (
            <button key={g.name} onClick={() => s.handleGenreSelect(g.name)}
              className={`chip ${s.selectedGenre === g.name ? "on" : ""}`}
              style={{ fontSize: 14, padding: "8px 14px" }}>
              {g.display_name}
            </button>
          ))}
        </div>
      </section>

      <section style={{ marginBottom: 28 }}>
        <h4 className="display" style={{ fontSize: 20, margin: "0 0 12px" }}>MOOD</h4>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
          {(s.genres.find((g) => g.name === s.selectedGenre)?.mood_keywords || []).map((m) => (
            <button key={m} onClick={() => s.setSelectedMood(m)}
              className={`chip ${s.selectedMood === m ? "on" : ""}`}
              style={{ fontSize: 14, padding: "8px 14px" }}>
              {m}
            </button>
          ))}
        </div>
      </section>

      <section style={{ marginBottom: 28 }}>
        <h4 className="display" style={{ fontSize: 20, margin: "0 0 12px" }}>BPM</h4>
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <input type="range" min="60" max="200" value={s.bpm} onChange={(e) => s.setBpm(Number(e.target.value))} style={{ flex: 1 }} />
          <div className="display" style={{ fontSize: 36 }}>{s.bpm}</div>
        </div>
      </section>

      <section>
        <h4 className="display" style={{ fontSize: 20, margin: "0 0 12px" }}>LENGTH</h4>
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <input type="range" min="60" max="600" value={s.duration} onChange={(e) => s.setDuration(Number(e.target.value))} style={{ flex: 1 }} />
          <div className="display" style={{ fontSize: 28 }}>{Math.floor(s.duration / 60)}:{(s.duration % 60).toString().padStart(2, "0")}</div>
        </div>
      </section>
    </div>
  );
}

function StepVoice({ s }: { s: ReturnType<typeof useSongCreator> }) {
  return (
    <div>
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 8 }}>
        <Sticker bg="var(--acid)" rotate={-3}>STEP 03</Sticker>
        <span className="eyebrow">give it a voice</span>
      </div>
      <h2 className="display" style={{ fontSize: 48, margin: "0 0 16px" }}>WHO <span style={{ color: "var(--violet)" }}>SINGS</span> IT?</h2>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 14, marginBottom: 32 }}>
        {s.voices.map((v) => (
          <button key={v.id} onClick={() => s.setSelectedVoice(v.id)} className="card" style={{
            padding: 16, textAlign: "left" as const, cursor: "pointer",
            background: s.selectedVoice === v.id ? "var(--acid)" : "var(--paper)",
            transform: s.selectedVoice === v.id ? "translate(-2px, -2px)" : "none",
            boxShadow: s.selectedVoice === v.id ? "8px 8px 0 var(--ink)" : "6px 6px 0 var(--ink)",
            transition: "all 0.15s",
          }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 16 }}>
              <div style={{
                width: 44, height: 44, background: "var(--ink)", borderRadius: "50%",
                display: "flex", alignItems: "center", justifyContent: "center",
                color: "var(--acid)", fontSize: 20, fontWeight: 900,
              }}>♪</div>
              <span className={`tag ${v.gender === "female" ? "hot" : v.gender === "neutral" ? "violet" : "acid"}`}>
                {v.gender === "neutral" ? "DUET" : v.gender.toUpperCase()}
              </span>
            </div>
            <div style={{ fontFamily: "var(--f-display)", fontSize: 18, fontWeight: 900, textTransform: "uppercase" as const }}>{v.display_name}</div>
            <div style={{ fontFamily: "var(--f-mono)", fontSize: 11, opacity: 0.8 }}>{v.description.slice(0, 60)}</div>
          </button>
        ))}
      </div>

      <h4 className="display" style={{ fontSize: 22, margin: "0 0 12px" }}>LYRICS</h4>
      <div style={{ display: "flex", gap: 8, marginBottom: 12, flexWrap: "wrap" }}>
        <button className={`chip ${!s.lyrics && !s.showLyricsEditor ? "on" : ""}`} onClick={() => { s.setShowLyricsEditor(false); s.setLyrics(""); }}>
          AUTO-WRITE
        </button>
        <button className={`chip ${s.showLyricsEditor && s.lyrics ? "on" : ""}`} onClick={() => s.handleGenerateLyrics()} disabled={s.isGeneratingLyrics}>
          {s.isGeneratingLyrics ? "GENERATING..." : "✦ GENERATE WITH AI"}
        </button>
        <button className={`chip ${s.showLyricsEditor && !s.lyrics ? "on" : ""}`} onClick={() => { s.setShowLyricsEditor(true); if (!s.lyrics) s.setLyrics("[Verse 1]\n\n\n[Chorus]\n\n\n[Verse 2]\n\n\n[Bridge]\n\n\n[Final Chorus]\n"); }}>
          ✎ WRITE MY OWN
        </button>
      </div>

      {(s.showLyricsEditor || s.lyrics) ? (
        <div>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 8 }}>
            <span style={{ fontFamily: "var(--f-mono)", fontSize: 10, opacity: 0.6, letterSpacing: "0.1em" }}>
              {s.lyrics ? `${s.lyrics.split("\n").filter(l => l.trim()).length} LINES` : "EMPTY"}
            </span>
            {s.lyrics && (
              <button className="chip" onClick={() => s.handleGenerateLyrics()} disabled={s.isGeneratingLyrics} style={{ fontSize: 10 }}>
                {s.isGeneratingLyrics ? "REGENERATING..." : "↻ REGENERATE WITH AI"}
              </button>
            )}
          </div>
          <textarea
            className="textarea"
            value={s.lyrics}
            onChange={(e) => s.setLyrics(e.target.value)}
            rows={14}
            placeholder={"[Verse 1]\nWrite your lyrics here...\n\n[Chorus]\nYour catchy hook...\n\n[Verse 2]\nContinue the story...\n\n[Bridge]\nA change of pace...\n\n[Final Chorus]\nBring it home..."}
            style={{ fontFamily: "var(--f-mono)", fontSize: 13, lineHeight: 1.8, background: "var(--cream)", minHeight: 320 }}
          />
        </div>
      ) : (
        <div className="card" style={{ padding: 24, fontFamily: "var(--f-serif)", fontSize: 15, lineHeight: 1.7, fontStyle: "italic", background: "var(--cream)", textAlign: "center" as const }}>
          <div style={{ fontSize: 32, marginBottom: 8, opacity: 0.5 }}>♪</div>
          <div style={{ marginBottom: 4 }}>Lyrics will be auto-generated when you hit generate.</div>
          <div style={{ opacity: 0.6, fontSize: 13 }}>Or click <strong>GENERATE WITH AI</strong> to preview and edit, or <strong>WRITE MY OWN</strong> to type manually.</div>
        </div>
      )}
    </div>
  );
}

function StepGenerate({ s }: { s: ReturnType<typeof useSongCreator> }) {
  const genre = s.genres.find((g) => g.name === s.selectedGenre);
  return (
    <div>
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 8 }}>
        <Sticker bg="var(--violet)" rotate={-2} style={{ color: "var(--paper)" }}>STEP 04</Sticker>
        <span className="eyebrow">ready to run it</span>
      </div>
      <h2 className="display" style={{ fontSize: 48, margin: "0 0 16px" }}>HIT THE <span style={{ color: "var(--hot)" }}>BIG RED BUTTON.</span></h2>
      <p style={{ maxWidth: 560, fontSize: 15, opacity: 0.75, margin: "0 0 28px" }}>
        We&apos;ll generate your {genre?.display_name || "song"} with AI vocals, mastering, and all instruments. Usually takes 2-5 minutes.
      </p>
      <div className="card" style={{ padding: 24, background: "var(--ink)", color: "var(--paper)" }}>
        <div className="eyebrow" style={{ color: "var(--acid)", opacity: 1 }}>PRODUCTION ORDER</div>
        <h3 className="display" style={{ fontSize: 28, margin: "6px 0 16px", color: "var(--paper)" }}>
          {(s.concept.slice(0, 40) || "YOUR SONG").toUpperCase()}
        </h3>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20, marginBottom: 20 }}>
          {[["Genre", genre?.display_name || s.selectedGenre], ["Voice", s.selectedVoice.replace(/_/g, " ")],
            ["BPM", String(s.bpm)], ["Length", `${Math.floor(s.duration / 60)}:${(s.duration % 60).toString().padStart(2, "0")}`],
            ["Mastering", s.doMastering ? "Yes" : "No"], ["YouTube MP4", s.renderYoutube ? "Yes" : "No"],
            ["Format", s.audioFormat.toUpperCase()],
          ].map(([k, v]) => (
            <div key={k}>
              <div style={{ fontFamily: "var(--f-mono)", fontSize: 10, opacity: 0.5, letterSpacing: "0.1em" }}>{(k as string).toUpperCase()}</div>
              <div style={{ fontFamily: "var(--f-display)", fontSize: 15, fontWeight: 700 }}>{v}</div>
            </div>
          ))}
        </div>
      </div>

      <div style={{ marginTop: 20, display: "flex", gap: 16, flexWrap: "wrap" }}>
        <label style={{ display: "flex", alignItems: "center", gap: 8, fontFamily: "var(--f-mono)", fontSize: 13 }}>
          <input type="checkbox" checked={s.doMastering} onChange={(e) => s.setDoMastering(e.target.checked)} />
          Professional Mastering
        </label>
        <label style={{ display: "flex", alignItems: "center", gap: 8, fontFamily: "var(--f-mono)", fontSize: 13 }}>
          <input type="checkbox" checked={s.renderYoutube} onChange={(e) => s.setRenderYoutube(e.target.checked)} />
          Render YouTube MP4
        </label>
      </div>

      {s.renderYoutube && (
        <div style={{ marginTop: 12 }}>
          <input className="input" value={s.youtubeTitle} onChange={(e) => s.setYoutubeTitle(e.target.value)} placeholder="YouTube video title..." />
        </div>
      )}

      <div style={{ marginTop: 12 }}>
        <select value={s.audioFormat} onChange={(e) => s.setAudioFormat(e.target.value)}
          style={{ padding: "8px 12px", border: "var(--b-thick)", borderRadius: "var(--r-md)", fontFamily: "var(--f-mono)", fontSize: 13, background: "var(--paper)" }}>
          <option value="mp3">MP3</option>
          <option value="wav">WAV</option>
          <option value="flac">FLAC</option>
        </select>
      </div>
    </div>
  );
}

// ============================================
function LibraryPage({ s }: { s: ReturnType<typeof useSongCreator> }) {
  useEffect(() => { s.loadJobs(); }, []);

  const completedSongs = s.jobs.filter(j => j.status === "completed");
  const failedCount = s.jobs.filter(j => j.status === "failed").length;

  const handleCleanFailed = async () => {
    if (failedCount === 0) return;
    const count = await s.handleCleanFailed();
    if (count > 0) {
      alert(`Deleted ${count} failed job(s).`);
    }
  };

  return (
    <>
      <TopBar
        subtitle="♪ My Songs"
        title="THE VAULT."
        actions={
          <div style={{ display: "flex", gap: 8 }}>
            {failedCount > 0 && (
              <button
                className="btn sm"
                onClick={handleCleanFailed}
                style={{ border: "2px solid var(--hot)", color: "var(--hot)" }}
              >
                🗑 Clean Failed ({failedCount})
              </button>
            )}
            <button className="btn sm hot" onClick={() => s.setActiveTab("create")}>+ New Song</button>
          </div>
        }
      />
      <div style={{ padding: 32 }}>
        {completedSongs.length === 0 ? (
          <div style={{ textAlign: "center" as const, padding: 60 }}>
            <div style={{ fontSize: 64, marginBottom: 16 }}>♪</div>
            <h3 className="display" style={{ fontSize: 32, margin: "0 0 8px" }}>NO SONGS YET</h3>
            <p style={{ fontFamily: "var(--f-mono)", fontSize: 14, opacity: 0.6, marginBottom: 24 }}>Hit the factory floor to make your first track.</p>
            <button className="btn primary lg" onClick={() => s.setActiveTab("create")}>✦ CREATE YOUR FIRST SONG</button>
          </div>
        ) : (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 16 }}>
            {completedSongs.map((j, i) => (
              <div key={j.job_id} className="card" style={{
                padding: 16, cursor: "pointer",
                transform: `rotate(${(i % 3 - 1) * 0.8}deg)`,
              }} onClick={() => {
                s.setCurrentJobId(j.job_id); s.setStep("progress");
              }}>
                <CoverArt seed={j.job_id.charCodeAt(0) + i} size={200} title={j.result?.title || "Generating..."} />
                <div style={{ marginTop: 10 }}>
                  <div style={{ fontFamily: "var(--f-display)", fontSize: 16, fontWeight: 800, textTransform: "uppercase" as const }}>
                    {j.result?.title || "Untitled"}
                  </div>
                  <div style={{ display: "flex", gap: 6, marginTop: 6, flexWrap: "wrap" }}>
                    <span className="tag" style={{ background: "var(--acid)" }}>
                      {j.status}
                    </span>
                    {j.result?.bpm && <span className="tag">{j.result.bpm} BPM</span>}
                  </div>
                  {j.result && (
                    <div style={{ marginTop: 8 }}>
                      <audio controls src={getDownloadUrl(j.job_id, `final.${j.result.format}`)} style={{ width: "100%", height: 32 }} />
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  );
}

// ============================================
// REMIX PAGE
// ============================================
