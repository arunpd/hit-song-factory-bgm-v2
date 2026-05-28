"""Hit Song Factory — Genre definitions and management."""

from dataclasses import dataclass, asdict
from typing import Optional


@dataclass
class Genre:
    name: str
    display_name: str
    description: str
    default_bpm: int
    default_duration: int
    vocal_language: str
    instruments: list[str]
    mood_keywords: list[str]

    def to_dict(self):
        return asdict(self)


# ── Built-in genre definitions ──────────────────────────────────────
BUILTIN_GENRES: list[Genre] = [
    Genre(
        name="bollywood_romantic",
        display_name="Bollywood Romantic",
        description="Emotional Bollywood melody with Hindi lyrics, orchestral strings, and romantic vocals",
        default_bpm=90,
        default_duration=240,
        vocal_language="hi",
        instruments=["harmonium", "flute", "strings", "tabla", "sitar"],
        mood_keywords=["Romantic", "Melancholic", "Dreamy", "Emotional", "Soulful", "Poetic"],
    ),
    Genre(
        name="bollywood_dance",
        display_name="Bollywood Dance",
        description="High-energy Bollywood dance track with dhol beats and festive vibes",
        default_bpm=120,
        default_duration=210,
        vocal_language="hi",
        instruments=["dhol", "synth", "tabla", "trumpet", "bass"],
        mood_keywords=["Energetic", "Festive", "Upbeat", "Celebratory", "Party", "Dance"],
    ),
    Genre(
        name="bollywood_devotional",
        display_name="Bollywood Devotional",
        description="Soulful devotional bhajan with spiritual atmosphere and peaceful instrumentation",
        default_bpm=72,
        default_duration=300,
        vocal_language="hi",
        instruments=["harmonium", "flute", "mridangam", "bells", "choir"],
        mood_keywords=["Peaceful", "Spiritual", "Soulful", "Meditative", "Reverent", "Divine"],
    ),
    Genre(
        name="hip_hop_western",
        display_name="Hip-Hop",
        description="Hard-hitting hip-hop with 808s, trap beats, and confident rap vocals",
        default_bpm=95,
        default_duration=180,
        vocal_language="en",
        instruments=["808 bass", "trap drums", "synth", "piano", "sampler"],
        mood_keywords=["Confident", "Aggressive", "Gritty", "Bold", "Street", "Hype"],
    ),
    Genre(
        name="pop_english",
        display_name="English Pop",
        description="Catchy English pop with modern production, bright synths, and radio-ready hooks",
        default_bpm=118,
        default_duration=210,
        vocal_language="en",
        instruments=["synth", "drum machine", "bass", "piano", "electric guitar"],
        mood_keywords=["Catchy", "Bright", "Feel-Good", "Anthemic", "Uplifting", "Modern"],
    ),
    Genre(
        name="country",
        display_name="Country",
        description="Classic country with acoustic guitar, storytelling lyrics, and warm vocals",
        default_bpm=100,
        default_duration=240,
        vocal_language="en",
        instruments=["acoustic guitar", "pedal steel", "fiddle", "banjo", "drums"],
        mood_keywords=["Nostalgic", "Warm", "Storytelling", "Rustic", "Heartfelt", "Laid-back"],
    ),
    Genre(
        name="punjabi_bhangra",
        display_name="Punjabi Bhangra",
        description="High-energy Punjabi Bhangra with dhol beats, brass, and celebration vibes",
        default_bpm=128,
        default_duration=210,
        vocal_language="pa",
        instruments=["dhol", "tumbi", "synth", "trumpet", "tabla"],
        mood_keywords=["Energetic", "Celebratory", "Festive", "Dance", "Upbeat", "Punjabi"],
    ),
    Genre(
        name="lofi_chill",
        display_name="Lo-Fi Chill",
        description="Relaxed Lo-Fi beats with jazz chords, vinyl crackle, and ambient textures",
        default_bpm=80,
        default_duration=300,
        vocal_language="en",
        instruments=["piano", "vinyl crackle", "soft drums", "bass", "ambient pads"],
        mood_keywords=["Chill", "Relaxed", "Dreamy", "Lo-Fi", "Ambient", "Mellow"],
    ),
    Genre(
        name="electronic_edm",
        display_name="Electronic EDM",
        description="Electronic dance music with drops, synth leads, and club-ready energy",
        default_bpm=128,
        default_duration=240,
        vocal_language="en",
        instruments=["synth lead", "sub bass", "kick drum", "hi-hats", "FX"],
        mood_keywords=["Energetic", "Euphoric", "Driving", "Festival", "Intense", "Pulsing"],
    ),
    Genre(
        name="rnb_soul",
        display_name="R&B / Soul",
        description="Smooth R&B with soulful vocals, groovy basslines, and warm production",
        default_bpm=92,
        default_duration=240,
        vocal_language="en",
        instruments=["bass", "rhodes piano", "snare", "strings", "electric guitar"],
        mood_keywords=["Smooth", "Sensual", "Groovy", "Warm", "Soulful", "Late-Night"],
    ),
]


def list_genres() -> list[dict]:
    """Return all available genres as dicts."""
    return [g.to_dict() for g in BUILTIN_GENRES]


def get_genre(name: str) -> Optional[Genre]:
    """Get a genre by name."""
    for g in BUILTIN_GENRES:
        if g.name == name:
            return g
    return None


def get_genre_by_voice_style(style: str) -> list[Genre]:
    """Filter genres by voice style hint."""
    style_map = {
        "bollywood": ["bollywood_romantic", "bollywood_dance", "bollywood_devotional"],
        "hip-hop": ["hip_hop_western"],
        "pop": ["pop_english"],
        "country": ["country"],
        "punjabi": ["punjabi_bhangra"],
        "lo-fi": ["lofi_chill"],
        "edm": ["electronic_edm"],
        "rnb": ["rnb_soul"],
    }
    names = style_map.get(style, [g.name for g in BUILTIN_GENRES])
    return [g for g in BUILTIN_GENRES if g.name in names]
