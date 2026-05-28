const API_BASE = process.env.NEXT_PUBLIC_API_URL || "";

export interface Genre {
  name: string;
  display_name: string;
  description: string;
  default_bpm: number;
  default_duration: number;
  vocal_language: string;
  instruments: string[];
  mood_keywords: string[];
}

export interface Voice {
  id: string;
  display_name: string;
  description: string;
  gender: string;  // male, female, neutral
}

export interface SongJob {
  job_id: string;
  status: string;
  progress: string;
  created_at: string;
  completed_at: string | null;
  error: string | null;
  result: {
    title: string;
    audio_file: string;
    youtube_file: string | null;
    lyrics_file: string | null;
    voice: string;
    bpm: number;
    key: string;
    duration: number;
    format: string;
    job_dir: string;
    concept?: string;
  } | null;
  request?: Record<string, unknown>;
}

export interface LyricsResult {
  title: string;
  language: string;
  sections: { type: string; label: string; lyrics: string }[];
  metadata: Record<string, unknown>;
  lyrics_text: string;
}

async function apiFetch(path: string, options?: RequestInit) {
  const res = await fetch(`${API_BASE}/api${path}`, {
    ...options,
    headers: { "Content-Type": "application/json", ...options?.headers },
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }));
    throw new Error(err.detail || "API error");
  }
  return res.json();
}

export async function fetchVoices(): Promise<Voice[]> {
  const data = await apiFetch("/voices");
  return data.voices;
}

export async function fetchGenres(): Promise<Genre[]> {
  const data = await apiFetch("/genres");
  return data.genres;
}

export async function previewLyrics(payload: {
  concept: string;
  mood?: string;
  custom_instructions?: string;
}): Promise<LyricsResult> {
  const data = await apiFetch("/lyrics/preview", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  return data.song;
}

export async function generateSong(payload: Record<string, unknown>): Promise<{ job_id: string }> {
  return apiFetch("/generate", { method: "POST", body: JSON.stringify(payload) });
}

export async function fetchJob(jobId: string): Promise<SongJob> {
  return apiFetch(`/jobs/${jobId}`);
}

export async function fetchJobs(): Promise<SongJob[]> {
  const data = await apiFetch("/jobs");
  return data.jobs;
}

export async function deleteJob(jobId: string): Promise<void> {
  await apiFetch(`/jobs/${jobId}`, { method: "DELETE" });
}

export async function deleteFailedJobs(): Promise<{ deleted_count: number; job_ids: string[] }> {
  return apiFetch("/jobs/bulk", { method: "DELETE" });
}

export function getDownloadUrl(jobId: string, filename: string): string {
  return `${API_BASE}/api/download/${jobId}/${filename}`;
}

export async function checkHealth(): Promise<{ status: string; acestep_connected: boolean }> {
  return apiFetch("/health");
}

export interface VideoJob {
  job_id: string;
  status: string;
  progress: string;
  created_at: string;
  completed_at: string | null;
  error: string | null;
  result: {
    title: string;
    videos: Record<string, string>;
    source_job: string;
    palette: string;
  } | null;
}

export async function generateLyricalVideo(payload: {
  job_id: string;
  palette?: string;
  title?: string;
  artist?: string;
  custom_lyrics?: string;
}): Promise<{ job_id: string }> {
  return apiFetch("/generate-lyrical-video", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function voiceCloneSong(formData: FormData): Promise<{ job_id: string }> {
  const res = await fetch(`${API_BASE}/api/voice-clone`, {
    method: "POST",
    body: formData,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }));
    throw new Error(err.detail || "Voice clone failed");
  }
  return res.json();
}

export async function remixSong(formData: FormData): Promise<{ job_id: string }> {
  const res = await fetch(`${API_BASE}/api/remix`, {
    method: "POST",
    body: formData,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }));
    throw new Error(err.detail || "Remix failed");
  }
  return res.json();
}

// ── BGM (Background Music) ────────────────────────────────────────

export interface BgmJob {
  job_id: string;
  status: string;
  progress: string;
  created_at: string;
  completed_at: string | null;
  error: string | null;
  result: {
    title: string;
    audio_file: string;
    caption: string;
    vibe: string;
    energy: string;
    instruments: string[];
    bpm: number;
    duration: number;
    loopable: boolean;
    format: string;
    job_dir: string;
  } | null;
  request?: Record<string, unknown>;
}

export interface GenerateBgmPayload {
  vibe: string;
  energy: "ambient" | "chill" | "upbeat" | "intense";
  instruments?: string[];
  duration: number;
  loopable: boolean;
  do_mastering?: boolean;
}

export async function generateBGM(payload: GenerateBgmPayload): Promise<{ job_id: string }> {
  return apiFetch("/generate-bgm", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function fetchBgmJob(jobId: string): Promise<BgmJob> {
  return apiFetch(`/jobs/${jobId}`);
}
