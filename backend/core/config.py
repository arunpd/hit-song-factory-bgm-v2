"""
Hit Song Factory — Configuration
"""
import os
from pathlib import Path
from pydantic_settings import BaseSettings
from dotenv import load_dotenv

load_dotenv()


class Settings(BaseSettings):
    # OpenAI
    openai_api_key: str = ""
    openai_model: str = "gpt-4o"

    # Local LLM fallback
    local_llm_url: str = "http://localhost:11434/v1"
    local_llm_model: str = "gemma3:27b"

    # ACE-Step
    acestep_api_url: str = "http://127.0.0.1:8001"
    acestep_api_key: str = ""

    # Paths
    base_dir: Path = Path(__file__).parent.parent
    acestep_dir: Path = Path(
        os.path.expanduser(
            "~/Library/Application Support/acestep-app/downloads/ACE-Step-1.5"
        )
    )
    output_dir: Path = Path("./output")
    voices_dir: Path = Path("./voices")
    genres_dir: Path = Path("./genres")

    # Audio
    output_sample_rate: int = 44100
    target_lufs: float = -14.0
    default_format: str = "mp3"

    # Server
    host: str = "0.0.0.0"
    port: int = 8088

    class Config:
        env_file = ".env"
        env_file_encoding = "utf-8"


settings = Settings()

# Ensure directories exist
settings.output_dir.mkdir(parents=True, exist_ok=True)
settings.voices_dir.mkdir(parents=True, exist_ok=True)
settings.genres_dir.mkdir(parents=True, exist_ok=True)
