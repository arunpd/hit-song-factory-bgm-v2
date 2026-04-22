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
  name: string;
  display_name: string;
  description: string;
  gender: string;
  language: string;
  style: string;
  lora_path: string | null;
  is_custom: boolean;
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
    genre: string;
    voice: string;
    bpm: number;
    key: string;
    duration: number;
    language: string;
    format: string;
    job_dir: string;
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

export async function fetchGenres(): Promise<Genre[]> {
  const data = await apiFetch("/genres");
  return data.genres;
}

export async function fetchVoices(style?: string): Promise<Voice[]> {
  const params = style ? `?style=${style}` : "";
  const data = await apiFetch(`/voices${params}`);
  return data.voices;
}

export async function previewLyrics(payload: {
  concept: string;
  genre: string;
  mood?: string;
  language?: string;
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

export function getDownloadUrl(jobId: string, filename: string): string {
  return `${API_BASE}/api/download/${jobId}/${filename}`;
}

export async function remixSong(formData: FormData): Promise<{ job_id: string }> {
  const res = await fetch(`${API_BASE}/api/remix`, { method: "POST", body: formData });
  if (!res.ok) { const err = await res.json().catch(() => ({ detail: res.statusText })); throw new Error(err.detail || "Remix failed"); }
  return res.json();
}

export async function voiceCloneSong(formData: FormData): Promise<{ job_id: string }> {
  const res = await fetch(`${API_BASE}/api/voice-clone`, { method: "POST", body: formData });
  if (!res.ok) { const err = await res.json().catch(() => ({ detail: res.statusText })); throw new Error(err.detail || "Voice clone failed"); }
  return res.json();
}

export async function checkHealth(): Promise<{ status: string; acestep_connected: boolean }> {
  return apiFetch("/health");
}
