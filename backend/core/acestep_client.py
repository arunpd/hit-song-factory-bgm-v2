"""
Hit Song Factory — ACE-Step API Client
Wraps the ACE-Step REST API for music generation.
Supports: text2music, cover (remix), reference audio (voice clone), file upload.
"""
import asyncio
import json
import logging
from pathlib import Path
import httpx
from core.config import settings

logger = logging.getLogger(__name__)

STATUS_MAP = {0: "running", 1: "completed", 2: "failed"}


class ACEStepClient:
    """Client for ACE-Step REST API."""

    def __init__(self):
        self.base_url = settings.acestep_api_url.rstrip("/")
        self.headers = {}
        if settings.acestep_api_key:
            self.headers["Authorization"] = f"Bearer {settings.acestep_api_key}"

    async def _request(self, method: str, path: str, **kwargs) -> dict:
        async with httpx.AsyncClient(timeout=600.0) as client:
            resp = await client.request(
                method, f"{self.base_url}{path}",
                headers=self.headers, **kwargs,
            )
            resp.raise_for_status()
            raw = resp.json()
            if isinstance(raw, dict) and "data" in raw and "code" in raw:
                return raw["data"]
            return raw

    async def _multipart_request(self, path: str, fields: dict, files: dict) -> dict:
        """Send multipart form data request (for file uploads)."""
        async with httpx.AsyncClient(timeout=600.0) as client:
            resp = await client.post(
                f"{self.base_url}{path}",
                headers={k: v for k, v in self.headers.items() if k != "Content-Type"},
                data=fields,
                files=files,
            )
            resp.raise_for_status()
            raw = resp.json()
            if isinstance(raw, dict) and "data" in raw and "code" in raw:
                return raw["data"]
            return raw

    async def health_check(self) -> bool:
        try:
            async with httpx.AsyncClient(timeout=10.0) as client:
                resp = await client.get(f"{self.base_url}/health")
                return resp.status_code == 200
        except Exception:
            return False

    async def list_models(self) -> dict:
        return await self._request("GET", "/v1/models")

    async def generate_song(
        self,
        caption: str,
        lyrics: str,
        bpm: int = 120,
        key_scale: str = "C major",
        time_signature: str = "4/4",
        duration: int = 240,
        vocal_language: str = "en",
        audio_format: str = "mp3",
        guidance_scale: float = 15.0,
        inference_steps: int = 8,
        seed: int = -1,
        task_type: str = "text2music",
        reference_audio_path: str | None = None,
        src_audio_path: str | None = None,
        cover_strength: float = 1.0,
        lora_name: str | None = None,
        lora_scale: float = 0.8,
    ) -> dict:
        """Submit a generation task (text2music, cover, etc)."""
        payload = {
            "prompt": caption,
            "lyrics": lyrics,
            "bpm": bpm,
            "key_scale": key_scale,
            "time_signature": time_signature,
            "audio_duration": duration,
            "vocal_language": vocal_language,
            "audio_format": audio_format,
            "step_scale": guidance_scale,
            "inference_steps": inference_steps,
            "manual_seeds": seed,
            "scheduler_type": "euler",
            "cfg_type": "apg",
            "omega_scale": 10.0,
            "guidance_interval": 0.5,
            "use_erg_tag": True,
            "use_erg_lyric": False,
            "use_erg_diffusion": True,
            "base_model_name": "acestep-v15-turbo",
            "scheduler_name": "euler",
            "thinking": False,
            "task_type": task_type,
        }

        if reference_audio_path:
            payload["reference_audio_path"] = reference_audio_path
        if src_audio_path:
            payload["src_audio_path"] = src_audio_path
        if task_type == "cover":
            payload["audio_cover_strength"] = cover_strength
        if lora_name:
            payload["lora_name_or_path"] = lora_name
            payload["lora_weight"] = lora_scale

        logger.info(f"Submitting [{task_type}]: {caption[:60]}... duration={duration}s")
        return await self._request("POST", "/release_task", json=payload)

    async def generate_with_file_upload(
        self,
        caption: str,
        lyrics: str,
        audio_file: Path,
        file_field: str = "src_audio",
        task_type: str = "cover",
        bpm: int = 120,
        key_scale: str = "C major",
        time_signature: str = "4/4",
        duration: int = 240,
        vocal_language: str = "en",
        audio_format: str = "mp3",
        guidance_scale: float = 15.0,
        inference_steps: int = 8,
        seed: int = -1,
        cover_strength: float = 1.0,
    ) -> dict:
        """
        Submit a task with audio file upload via multipart form.
        file_field: "src_audio" for remix/cover, "reference_audio" for voice clone
        """
        fields = {
            "prompt": caption,
            "lyrics": lyrics,
            "bpm": str(bpm),
            "key_scale": key_scale,
            "time_signature": time_signature,
            "audio_duration": str(duration),
            "vocal_language": vocal_language,
            "audio_format": audio_format,
            "step_scale": str(guidance_scale),
            "inference_steps": str(inference_steps),
            "manual_seeds": str(seed),
            "scheduler_type": "euler",
            "cfg_type": "apg",
            "omega_scale": "10.0",
            "guidance_interval": "0.5",
            "use_erg_tag": "true",
            "use_erg_lyric": "false",
            "use_erg_diffusion": "true",
            "base_model_name": "acestep-v15-turbo",
            "scheduler_name": "euler",
            "thinking": "false",
            "task_type": task_type,
            "audio_cover_strength": str(cover_strength),
        }

        suffix = audio_file.suffix.lower()
        mime = {".mp3": "audio/mpeg", ".wav": "audio/wav", ".flac": "audio/flac", ".ogg": "audio/ogg"}.get(suffix, "audio/mpeg")

        with open(audio_file, "rb") as f:
            files = {file_field: (audio_file.name, f, mime)}
            logger.info(f"Uploading {audio_file.name} as {file_field} [{task_type}]")
            return await self._multipart_request("/release_task", fields, files)

    async def query_result(self, task_id: str, timeout: int = 600) -> dict:
        elapsed = 0
        interval = 5
        while elapsed < timeout:
            data = await self._request("POST", "/query_result", json={"task_id_list": [task_id]})
            tasks = data if isinstance(data, list) else [data]
            for task in tasks:
                if task.get("task_id") != task_id:
                    continue
                status = task.get("status", 0)
                status_name = STATUS_MAP.get(status, f"unknown({status})")
                if status == 1:
                    logger.info(f"Task {task_id} completed!")
                    return task
                elif status == 2:
                    error = task.get("error", task.get("result", "unknown error"))
                    raise RuntimeError(f"Generation failed: {error}")
                logger.info(f"Task {task_id}: {status_name} ({elapsed}s)")
                break
            await asyncio.sleep(interval)
            elapsed += interval
        raise TimeoutError(f"Task {task_id} timed out after {timeout}s")

    async def generate_and_wait(self, **kwargs) -> dict:
        result = await self.generate_song(**kwargs)
        task_id = result.get("task_id")
        if not task_id:
            raise RuntimeError(f"No task_id in response: {result}")
        logger.info(f"Task submitted: {task_id}")
        return await self.query_result(task_id)

    async def upload_and_wait(self, audio_file: Path, **kwargs) -> dict:
        result = await self.generate_with_file_upload(audio_file=audio_file, **kwargs)
        task_id = result.get("task_id")
        if not task_id:
            raise RuntimeError(f"No task_id in response: {result}")
        logger.info(f"Task submitted: {task_id}")
        return await self.query_result(task_id)

    async def download_audio(self, path: str, dest: Path) -> Path:
        """Download audio from ACE-Step. path is already like /v1/audio?path=..."""
        url = f"{self.base_url}{path}"
        async with httpx.AsyncClient(timeout=300.0) as client:
            resp = await client.get(url, headers=self.headers)
            resp.raise_for_status()
            dest.write_bytes(resp.content)
        return dest


acestep = ACEStepClient()
