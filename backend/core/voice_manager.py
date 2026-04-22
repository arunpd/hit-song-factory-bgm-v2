"""
Hit Song Factory — Voice Profile Manager
Manages voice profiles for different singing styles.
Supports LoRA-based voice cloning and preset voice styles.
"""
import json
import logging
from pathlib import Path
from dataclasses import dataclass, asdict
from core.config import settings

logger = logging.getLogger(__name__)


@dataclass
class VoiceProfile:
    name: str
    display_name: str
    description: str
    gender: str  # male, female, neutral
    language: str
    style: str  # bollywood, hip-hop, devotional, pop, etc.
    lora_path: str | None = None  # Path to trained LoRA
    lora_scale: float = 0.8
    reference_audio: str | None = None
    is_custom: bool = False


# Pre-built voice profiles (no LoRA needed — these use ACE-Step's built-in vocals)
BUILTIN_VOICES: dict[str, VoiceProfile] = {
    "bollywood_male": VoiceProfile(
        name="bollywood_male",
        display_name="Bollywood Male",
        description="Smooth male voice suited for Bollywood romantic and emotional songs",
        gender="male",
        language="hi",
        style="bollywood",
    ),
    "bollywood_female": VoiceProfile(
        name="bollywood_female",
        display_name="Bollywood Female",
        description="Melodious female voice with Indian classical training feel",
        gender="female",
        language="hi",
        style="bollywood",
    ),
    "bollywood_duet": VoiceProfile(
        name="bollywood_duet",
        display_name="Bollywood Duet",
        description="Male-female duet style for romantic Bollywood songs",
        gender="neutral",
        language="hi",
        style="bollywood",
    ),
    "devotional_male": VoiceProfile(
        name="devotional_male",
        display_name="Devotional Male (Bhajan)",
        description="Soulful male voice for bhajans and devotional songs",
        gender="male",
        language="hi",
        style="devotional",
    ),
    "devotional_female": VoiceProfile(
        name="devotional_female",
        display_name="Devotional Female",
        description="Gentle female voice for devotional and spiritual songs",
        gender="female",
        language="hi",
        style="devotional",
    ),
    "hiphop_male": VoiceProfile(
        name="hiphop_male",
        display_name="Hip-Hop Male",
        description="Raspy, confident male voice for rap and hip-hop",
        gender="male",
        language="en",
        style="hip-hop",
    ),
    "hiphop_female": VoiceProfile(
        name="hiphop_female",
        display_name="Hip-Hop Female",
        description="Bold female voice for hip-hop and R&B",
        gender="female",
        language="en",
        style="hip-hop",
    ),
    "pop_male": VoiceProfile(
        name="pop_male",
        display_name="Pop Male",
        description="Clean male voice for pop and mainstream music",
        gender="male",
        language="en",
        style="pop",
    ),
    "pop_female": VoiceProfile(
        name="pop_female",
        display_name="Pop Female",
        description="Bright female voice for pop music",
        gender="female",
        language="en",
        style="pop",
    ),
    "punjabi_male": VoiceProfile(
        name="punjabi_male",
        display_name="Punjabi Male",
        description="Energetic male voice for Bhangra and Punjabi songs",
        gender="male",
        language="hi",
        style="punjabi",
    ),
    "country_male": VoiceProfile(
        name="country_male",
        display_name="Country Male",
        description="Warm male voice with country twang",
        gender="male",
        language="en",
        style="country",
    ),
    "country_female": VoiceProfile(
        name="country_female",
        display_name="Country Female",
        description="Sweet female voice for country ballads",
        gender="female",
        language="en",
        style="country",
    ),
}


def _load_custom_voices() -> dict[str, VoiceProfile]:
    """Load custom voice profiles from the voices directory."""
    voices_file = settings.voices_dir / "profiles.json"
    if not voices_file.exists():
        return {}

    try:
        data = json.loads(voices_file.read_text())
        return {
            name: VoiceProfile(**profile, is_custom=True)
            for name, profile in data.items()
        }
    except Exception as e:
        logger.error(f"Failed to load custom voices: {e}")
        return {}


def _save_custom_voices(voices: dict[str, VoiceProfile]):
    """Save custom voice profiles."""
    voices_file = settings.voices_dir / "profiles.json"
    custom = {name: asdict(v) for name, v in voices.items() if v.is_custom}
    voices_file.write_text(json.dumps(custom, indent=2))


def list_voices(
    style: str | None = None,
    gender: str | None = None,
    language: str | None = None,
) -> list[dict]:
    """List available voice profiles with optional filters."""
    all_voices = {**BUILTIN_VOICES, **_load_custom_voices()}

    results = []
    for voice in all_voices.values():
        if style and voice.style != style:
            continue
        if gender and voice.gender != gender:
            continue
        if language and voice.language != language:
            continue
        results.append(asdict(voice))

    return results


def get_voice(name: str) -> VoiceProfile:
    """Get a voice profile by name."""
    all_voices = {**BUILTIN_VOICES, **_load_custom_voices()}
    if name not in all_voices:
        available = ", ".join(all_voices.keys())
        raise ValueError(f"Unknown voice '{name}'. Available: {available}")
    return all_voices[name]


def register_custom_voice(
    name: str,
    display_name: str,
    description: str,
    gender: str,
    language: str,
    style: str,
    lora_path: str | None = None,
    reference_audio: str | None = None,
) -> VoiceProfile:
    """Register a custom voice profile (e.g., after LoRA training)."""
    voice = VoiceProfile(
        name=name,
        display_name=display_name,
        description=description,
        gender=gender,
        language=language,
        style=style,
        lora_path=lora_path,
        reference_audio=reference_audio,
        is_custom=True,
    )

    custom = _load_custom_voices()
    custom[name] = voice
    _save_custom_voices(custom)

    logger.info(f"Registered custom voice: {name}")
    return voice
