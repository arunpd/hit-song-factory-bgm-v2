"use client";
import { useState, useCallback } from "react";
import { Genre, Voice, fetchGenres, fetchVoices, previewLyrics, generateSong, fetchJob, fetchJobs, SongJob } from "@/lib/api";

export type Step = "create" | "progress";

export function useSongCreator() {
  const [step, setStep] = useState<Step>("create");
  const [activeTab, setActiveTab] = useState<"create" | "remix" | "clone" | "library">("create");
  const [genres, setGenres] = useState<Genre[]>([]);
  const [voices, setVoices] = useState<Voice[]>([]);
  const [loadingGenres, setLoadingGenres] = useState(true);
  const [loadingVoices, setLoadingVoices] = useState(true);
  const [selectedGenre, setSelectedGenre] = useState("bollywood_romantic");
  const [selectedVoice, setSelectedVoice] = useState("bollywood_male");
  const [concept, setConcept] = useState("");
  const [lyrics, setLyrics] = useState("");
  const [lyricsInstructions, setLyricsInstructions] = useState("");
  const [showLyricsEditor, setShowLyricsEditor] = useState(false);
  const [bpm, setBpm] = useState(90);
  const [duration, setDuration] = useState(240);
  const [audioFormat, setAudioFormat] = useState("mp3");
  const [doMastering, setDoMastering] = useState(true);
  const [renderYoutube, setRenderYoutube] = useState(false);
  const [youtubeTitle, setYoutubeTitle] = useState("");
  const [isGeneratingLyrics, setIsGeneratingLyrics] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [currentJobId, setCurrentJobId] = useState<string | null>(null);
  const [jobs, setJobs] = useState<SongJob[]>([]);
  const [selectedMood, setSelectedMood] = useState("");
  const [lyricsStep, setLyricsStep] = useState(0); // 0=prompt, 1=style, 2=voice, 3=generate

  const loadGenres = useCallback(async () => {
    setLoadingGenres(true);
    try {
      const g = await fetchGenres();
      setGenres(g);
      if (g.length > 0) { setSelectedGenre(g[0].name); setBpm(g[0].default_bpm); setDuration(g[0].default_duration); }
    } catch { /* */ }
    setLoadingGenres(false);
  }, []);

  const loadVoices = useCallback(async (style?: string) => {
    setLoadingVoices(true);
    try {
      const v = await fetchVoices(style);
      setVoices(v);
      if (v.length > 0) setSelectedVoice(v[0].name);
    } catch { /* */ }
    setLoadingVoices(false);
  }, []);

  const loadJobs = useCallback(async () => {
    try { setJobs(await fetchJobs()); } catch { /* */ }
  }, []);

  const handleGenreSelect = useCallback((name: string) => {
    setSelectedGenre(name);
    const genre = genres.find((g) => g.name === name);
    if (genre) {
      setBpm(genre.default_bpm);
      setDuration(genre.default_duration);
      if (genre.mood_keywords.length > 0) setSelectedMood(genre.mood_keywords[0]);
      const styleMap: Record<string, string> = {
        bollywood_romantic: "bollywood", bollywood_dance: "bollywood", bollywood_devotional: "devotional",
        hip_hop_western: "hip-hop", pop_english: "pop", country: "country", punjabi_bhangra: "punjabi",
      };
      loadVoices(styleMap[name]);
    }
  }, [genres, loadVoices]);

  const handleGenerateLyrics = useCallback(async () => {
    if (!concept.trim()) return;
    setIsGeneratingLyrics(true);
    try {
      const genre = genres.find((g) => g.name === selectedGenre);
      const result = await previewLyrics({
        concept, genre: selectedGenre,
        custom_instructions: lyricsInstructions || undefined,
        mood: selectedMood || undefined,
        language: genre?.vocal_language,
      });
      setLyrics(result.lyrics_text);
      setShowLyricsEditor(true);
    } catch (e) { alert(`Lyrics failed: ${e instanceof Error ? e.message : "Unknown error"}`); }
    setIsGeneratingLyrics(false);
  }, [concept, selectedGenre, lyricsInstructions, selectedMood, genres]);

  const handleGenerate = useCallback(async () => {
    setIsGenerating(true);
    try {
      const { job_id } = await generateSong({
        concept, genre: selectedGenre, voice: selectedVoice,
        custom_lyrics: lyrics || undefined,
        custom_lyrics_instructions: !lyrics ? (lyricsInstructions || concept) : undefined,
        bpm, duration, audio_format: audioFormat,
        do_mastering: doMastering, render_youtube: renderYoutube,
        youtube_title: youtubeTitle || undefined,
      });
      setCurrentJobId(job_id);
      setStep("progress");
    } catch (e) { alert(`Generation failed: ${e instanceof Error ? e.message : "Unknown error"}`); }
    setIsGenerating(false);
  }, [concept, selectedGenre, selectedVoice, lyrics, lyricsInstructions, bpm, duration, audioFormat, doMastering, renderYoutube, youtubeTitle]);

  return {
    step, setStep, activeTab, setActiveTab,
    genres, voices, loadingGenres, loadingVoices,
    selectedGenre, selectedVoice, concept, lyrics, lyricsInstructions,
    showLyricsEditor, bpm, duration, audioFormat, doMastering,
    renderYoutube, youtubeTitle, isGeneratingLyrics, isGenerating,
    currentJobId, jobs, selectedMood, lyricsStep, setLyricsStep,
    loadGenres, loadVoices, loadJobs, handleGenreSelect,
    handleGenerateLyrics, handleGenerate,
    setConcept, setLyrics, setLyricsInstructions, setShowLyricsEditor,
    setBpm, setDuration, setAudioFormat, setDoMastering,
    setRenderYoutube, setYoutubeTitle, setSelectedVoice, setSelectedMood,
    handleBack: () => { setStep("create"); setCurrentJobId(null); setActiveTab("library"); },
    setCurrentJobId,
  };
}
