"""Voice profile management — simplified to Male/Female/Duet only."""

import json
import os
from pathlib import Path
from dataclasses import dataclass, field, asdict
from typing import Optional

VOICES_DIR = Path(__file__).parent.parent / "voices"
PROFILES_FILE = VOICES_DIR / "profiles.json"

@dataclass
class VoiceProfile:
    id: str
    display_name: str
    gender: str  # male, female, neutral
    description: str = ""
    lora_path: Optional[str] = None
    lora_scale: float = 0.8

    def to_dict(self):
        return asdict(self)

    @classmethod
    def from_dict(cls, data):
        return cls(**data)


def get_builtin_voices() -> list[VoiceProfile]:
    """Return the 3 built-in voice profiles: Male, Female, Duet."""
    return [
        VoiceProfile(
            id="male",
            display_name="Male Voice",
            gender="male",
            description="Male vocal profile — suitable for any genre",
        ),
        VoiceProfile(
            id="female",
            display_name="Female Voice",
            gender="female",
            description="Female vocal profile — suitable for any genre",
        ),
        VoiceProfile(
            id="duet",
            display_name="Duet (Male + Female)",
            gender="neutral",
            description="Duet vocal profile — male and female voices",
        ),
    ]


def load_custom_voices() -> list[VoiceProfile]:
    """Load custom voices from profiles.json."""
    if not PROFILES_FILE.exists():
        return []
    with open(PROFILES_FILE) as f:
        data = json.load(f)
    return [VoiceProfile.from_dict(v) for v in data.get("voices", [])]


def save_custom_voices(voices: list[VoiceProfile]):
    """Save custom voices to profiles.json."""
    VOICES_DIR.mkdir(parents=True, exist_ok=True)
    with open(PROFILES_FILE, "w") as f:
        json.dump({"voices": [v.to_dict() for v in voices]}, f, indent=2)


def list_voices() -> list[dict]:
    """List all available voices (built-in + custom)."""
    voices = get_builtin_voices()
    custom = load_custom_voices()
    all_voices = voices + custom
    return [v.to_dict() for v in all_voices]


def get_voice_profile(voice_id: str) -> Optional[VoiceProfile]:
    """Get a specific voice profile by ID."""
    all_voices = get_builtin_voices() + load_custom_voices()
    for v in all_voices:
        if v.id == voice_id:
            return v
    return None


def get_voice_gender(voice_id: str) -> str:
    """Get the gender descriptor for a voice ID."""
    voice = get_voice_profile(voice_id)
    if voice:
        return voice.gender
    return "male"  # default
