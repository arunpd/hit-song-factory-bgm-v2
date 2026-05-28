/**
 * useSongCreator — Central state management for the song creation flow.
 * Full feature set: genres, moods, voice selection, lyrics editing, video generation.
 */
import { useState, useCallback, useEffect } from "react";
import { Genre, Voice, fetchGenres, fetchVoices, previewLyrics, generateSong, fetchJob, fetchJobs, SongJob, LyricsResult, generateLyricalVideo, deleteFailedJobs } from "@/lib/api";

export type Step = "create" | "progress";

export function useSongCreator() {
  // ── Tab / Navigation ──────────────────────────────────────────────
  const [step, setStep] = useState<Step>("create");
  const [activeTab, setActiveTab] = useState<"home" | "create" | "remix" | "clone" | "bgm" | "library">("home");

  // ── Genre state ───────────────────────────────────────────────────
  const [genres, setGenres] = useState<Genre[]>([]);
  const [selectedGenre, setSelectedGenre] = useState("bollywood_romantic");
  const [loadingGenres, setLoadingGenres] = useState(true);

  // ── Voice state ───────────────────────────────────────────────────
  const [voices, setVoices] = useState<Voice[]>([]);
  const [selectedVoice, setSelectedVoice] = useState<string>("male");
  const [loadingVoices, setLoadingVoices] = useState(true);

  // ── Song state ────────────────────────────────────────────────────
  const [concept, setConcept] = useState("");
  const [bpm, setBpm] = useState(90);
  const [duration, setDuration] = useState(240);
  const [customInstructions, setCustomInstructions] = useState("");
  const [audioFormat, setAudioFormat] = useState("mp3");
  const [doMastering, setDoMastering] = useState(true);
  const [renderYoutube, setRenderYoutube] = useState(false);
  const [youtubeTitle, setYoutubeTitle] = useState("");

  // ── Mood state ────────────────────────────────────────────────────
  const [selectedMood, setSelectedMood] = useState("");

  // ── Lyrics state ──────────────────────────────────────────────────
  const [lyrics, setLyrics] = useState("");
  const [lyricsInstructions, setLyricsInstructions] = useState("");
  const [lyricsPreview, setLyricsPreview] = useState<LyricsResult | null>(null);
  const [showLyricsPreview, setShowLyricsPreview] = useState(false);
  const [showLyricsEditor, setShowLyricsEditor] = useState(false);
  const [lyricsStep, setLyricsStep] = useState(0); // 0=prompt, 1=style, 2=voice, 3=generate

  // ── Generation state ──────────────────────────────────────────────
  const [currentJobId, setCurrentJobId] = useState<string | null>(null);
  const [currentJob, setCurrentJob] = useState<SongJob | null>(null);
  const [isGeneratingLyrics, setIsGeneratingLyrics] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [generationComplete, setGenerationComplete] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // ── Library state ─────────────────────────────────────────────────
  const [songs, setSongs] = useState<SongJob[]>([]);
  const [jobs, setJobs] = useState<SongJob[]>([]);
  const [loadingSongs, setLoadingSongs] = useState(true);

  // ── Video state ───────────────────────────────────────────────────
  const [videoJobId, setVideoJobId] = useState<string | null>(null);
  const [isVideoGenerating, setIsVideoGenerating] = useState(false);
  const [videoJob, setVideoJob] = useState<any>(null);
  const [videoPalette, setVideoPalette] = useState("neon");
  const [videoTitle, setVideoTitle] = useState("");
  const [videoArtist, setVideoArtist] = useState("Hit Song Factory");

  // ── Load genres on mount ──────────────────────────────────────────
  useEffect(() => {
    loadGenres();
  }, []);

  const loadGenres = useCallback(async () => {
    setLoadingGenres(true);
    try {
      const g = await fetchGenres();
      setGenres(g);
      if (g.length > 0) {
        setSelectedGenre(g[0].name);
        setBpm(g[0].default_bpm);
        setDuration(g[0].default_duration);
        if (g[0].mood_keywords.length > 0) setSelectedMood(g[0].mood_keywords[0]);
      }
    } catch { /* */ }
    setLoadingGenres(false);
  }, []);

  // ── Load voices on mount ──────────────────────────────────────────
  useEffect(() => {
    loadVoices();
  }, []);

  const loadVoices = useCallback(async (style?: string) => {
    setLoadingVoices(true);
    try {
      const v = await fetchVoices();
      setVoices(v);
      if (v.length > 0) setSelectedVoice(v[0].id);
    } catch { /* */ }
    setLoadingVoices(false);
  }, []);

  // ── Load songs on mount ───────────────────────────────────────────
  useEffect(() => {
    loadJobs();
  }, []);

  const loadJobs = useCallback(async () => {
    try { setJobs(await fetchJobs()); setSongs(await fetchJobs()); } catch { /* */ }
  }, []);

  // ── Genre selection handler ───────────────────────────────────────
  const handleGenreSelect = useCallback((name: string) => {
    setSelectedGenre(name);
    const genre = genres.find((g) => g.name === name);
    if (genre) {
      setBpm(genre.default_bpm);
      setDuration(genre.default_duration);
      if (genre.mood_keywords.length > 0) setSelectedMood(genre.mood_keywords[0]);
      loadVoices();
    }
  }, [genres, loadVoices]);

  // ── Generate lyrics preview ───────────────────────────────────────
  const handlePreviewLyrics = useCallback(async () => {
    if (!concept.trim()) return;
    setIsGeneratingLyrics(true);
    setShowLyricsPreview(true);
    setShowLyricsEditor(false);
    try {
      const genre = genres.find((g) => g.name === selectedGenre);
      const result = await previewLyrics({
        concept,
        mood: selectedMood || undefined,
        custom_instructions: lyricsInstructions || undefined,
      });
      setLyricsPreview(result);
      setLyrics(result.lyrics_text);
      setVideoTitle(result.title);
      setLyricsStep(3);
    } catch (e: any) {
      setError(e.message);
    }
    setIsGeneratingLyrics(false);
  }, [concept, selectedGenre, lyricsInstructions, selectedMood, genres]);

  // ── Start song generation ─────────────────────────────────────────
  const handleGenerate = useCallback(async () => {
    if (!selectedVoice) return;
    setIsGenerating(true);
    setError(null);
    setGenerationComplete(false);
    setVideoJobId(null);
    try {
      const payload: Record<string, unknown> = {
        concept,
        genre: selectedGenre,
        voice: selectedVoice,
        duration,
        audio_format: audioFormat,
        do_mastering: doMastering,
        render_youtube: renderYoutube,
        youtube_title: youtubeTitle || undefined,
      };

      if (showLyricsEditor && lyrics.trim()) {
        payload.custom_lyrics = lyrics;
      } else if (lyricsInstructions.trim()) {
        payload.custom_lyrics_instructions = lyricsInstructions;
      }

      const res = await generateSong(payload);
      setCurrentJobId(res.job_id);
      setStep("progress");
      setGenerationComplete(false);
    } catch (e: any) {
      setError(e.message);
      setIsGenerating(false);
    }
  }, [concept, selectedGenre, selectedVoice, lyrics, lyricsInstructions, bpm, duration, audioFormat, doMastering, renderYoutube, youtubeTitle]);

  // ── Generate lyrical video ────────────────────────────────────────
  const handleGenerateVideo = useCallback(async () => {
    if (!currentJobId) return;
    setIsVideoGenerating(true);
    setError(null);
    try {
      const res = await generateLyricalVideo({
        job_id: currentJobId,
        palette: videoPalette,
        title: videoTitle,
        artist: videoArtist,
      });
      setVideoJobId(res.job_id);
    } catch (e: any) {
      setError(e.message);
    }
    setIsVideoGenerating(false);
  }, [currentJobId, videoPalette, videoTitle, videoArtist]);

  // ── Polling ───────────────────────────────────────────────────────
  useEffect(() => {
    if (!currentJobId) return;
    const interval = setInterval(async () => {
      try {
        const job = await fetchJob(currentJobId);
        setCurrentJob(job);
        if (job.status === "completed") {
          setIsGenerating(false);
          setGenerationComplete(true);
          clearInterval(interval);
          loadJobs();
        } else if (job.status === "failed") {
          setIsGenerating(false);
          setError(job.error || "Generation failed");
          clearInterval(interval);
        }
      } catch (e: any) {
        console.error("Polling error:", e);
      }
    }, 3000);
    return () => clearInterval(interval);
  }, [currentJobId]);

  // ── Video polling ─────────────────────────────────────────────────
  useEffect(() => {
    if (!videoJobId) return;
    const interval = setInterval(async () => {
      try {
        const job = await fetchJob(videoJobId);
        setVideoJob(job);
        if (job.status === "completed" || job.status === "failed") {
          clearInterval(interval);
          loadJobs();
        }
      } catch (e: any) {
        console.error("Video polling error:", e);
      }
    }, 3000);
    return () => clearInterval(interval);
  }, [videoJobId]);

  const clearError = () => setError(null);

  // ── Clean failed jobs ─────────────────────────────────────────────
  const handleCleanFailed = useCallback(async () => {
    try {
      const res = await deleteFailedJobs();
      loadJobs();
      return res.deleted_count;
    } catch (e: any) {
      setError(e.message);
      return 0;
    }
  }, [loadJobs]);

  const handleGenerateLyrics = useCallback(async () => {
    if (!concept.trim()) return;
    setIsGeneratingLyrics(true);
    try {
      const genre = genres.find((g) => g.name === selectedGenre);
      const result = await previewLyrics({
        concept,
        mood: selectedMood || undefined,
        custom_instructions: lyricsInstructions || undefined,
      });
      setLyricsPreview(result);
      setLyrics(result.lyrics_text);
      setLyricsStep(3);
      setShowLyricsEditor(true);
    } catch (e: any) {
      setError(e.message);
    }
    setIsGeneratingLyrics(false);
  }, [concept, selectedGenre, lyricsInstructions, selectedMood, genres]);

  const reset = () => {
    setConcept("");
    setLyrics("");
    setLyricsInstructions("");
    setLyricsPreview(null);
    setShowLyricsPreview(false);
    setShowLyricsEditor(false);
    setGenerationComplete(false);
    setCurrentJob(null);
    setVideoJobId(null);
    setVideoJob(null);
    setYoutubeTitle("");
    setRenderYoutube(false);
    setError(null);
  };

  return {
    step, setStep, activeTab, setActiveTab,
    genres, voices, loadingGenres, loadingVoices,
    selectedGenre, selectedVoice, setSelectedVoice, concept, lyrics, lyricsInstructions,
    showLyricsEditor, bpm, duration, audioFormat, doMastering,
    renderYoutube, youtubeTitle, isGeneratingLyrics, isGenerating,
    currentJobId, currentJob, jobs, selectedMood, lyricsStep, setLyricsStep,
    loadGenres, loadVoices, loadJobs, handleGenreSelect,
    handleGenerateLyrics,
    handlePreviewLyrics, handleGenerate, handleGenerateVideo,
    setCurrentJobId,
    setConcept, setLyrics, setLyricsInstructions, setShowLyricsEditor,
    setBpm, setDuration, setAudioFormat, setDoMastering,
    setRenderYoutube, setYoutubeTitle, setSelectedMood,
    handleBack: () => { setStep("create"); setCurrentJobId(null); setActiveTab("library"); },
    handleCleanFailed,
  };
}
