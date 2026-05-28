"""Hit Song Factory — Style Engine (Simplified)

No genre presets. Everything is inferred from the user's concept,
with voice (Male/Female/Duet) and song length as the only explicit controls.
"""

import re


def infer_language(concept: str) -> str:
    """Infer language from the user's concept text."""
    concept_lower = concept.lower()
    lang_map = {
        "hindi": "hi", "marathi": "mr", "punjabi": "pa",
        "bengali": "bn", "tamil": "ta", "telugu": "te",
        "gujarati": "gu", "kannada": "kn", "malayalam": "ml",
        "urdu": "ur", "spanish": "es", "french": "fr",
        "german": "de", "japanese": "ja", "korean": "ko",
        "chinese": "zh", "portuguese": "pt", "russian": "ru",
        "arabic": "ar", "italian": "it", "dutch": "nl",
    }
    for lang, code in lang_map.items():
        if lang in concept_lower:
            return code
    return "en"  # default to English


def infer_mood(concept: str) -> str:
    """Infer mood keywords from the user's concept."""
    concept_lower = concept.lower()
    mood_map = {
        "romantic": "romantic, emotional, tender",
        "love": "romantic, emotional, tender",
        "sad": "melancholic, emotional, heartfelt",
        "happy": "upbeat, joyful, energetic",
        "energetic": "energetic, powerful, bold",
        "party": "energetic, festive, celebratory",
        "dance": "energetic, danceable, upbeat",
        "chill": "relaxing, chill, mellow",
        "calm": "calm, peaceful, serene",
        "spiritual": "spiritual, devotional, reverent",
        "devotional": "spiritual, devotional, reverent",
        "epic": "epic, dramatic, powerful",
        "cinematic": "cinematic, dramatic, emotional",
        "funny": "playful, lighthearted, humorous",
        "motivational": "motivational, uplifting, empowering",
        "night": "atmospheric, moody, nocturnal",
        "rain": "melancholic, atmospheric, gentle",
        "monsoon": "romantic, atmospheric, gentle",
        "festival": "festive, energetic, celebratory",
        "bhangra": "energetic, festive, celebratory",
        "hip hop": "energetic, confident, bold",
        "hiphop": "energetic, confident, bold",
        "rap": "energetic, confident, bold",
        "pop": "upbeat, catchy, modern",
        "rock": "powerful, energetic, rebellious",
        "jazz": "smooth, sophisticated, improvisational",
        "lofi": "relaxing, nostalgic, chill",
        "edm": "energetic, danceable, euphoric",
        "country": "warm, storytelling, heartfelt",
        "r&b": "sensual, smooth, groovy",
        "rnb": "sensual, smooth, groovy",
        "ambient": "ethereal, calm, expansive",
        "folk": "rustic, warm, storytelling",
        "gospel": "uplifting, powerful, spiritual",
    }
    for keyword, mood in mood_map.items():
        if keyword in concept_lower:
            return mood
    return "emotional, expressive, dynamic"


def infer_instruments(concept: str) -> str:
    """Infer instrument hints from the user's concept."""
    instrument_map = {
        "sitar": "sitar, tabla, flute, harmonium",
        "tabla": "tabla, sitar, flute, harmonium",
        "flute": "flute, sitar, tabla, harmonium",
        "guitar": "electric guitar, bass, drums",
        "piano": "piano, strings, light percussion",
        "synth": "synth, electronic drums, bass",
        "dhol": "dhol, tumbi, synth, trumpet",
        "drum": "drums, bass, percussion",
        "orchestra": "strings, brass, choir, percussion",
        "strings": "strings, piano, light percussion",
        "acoustic": "acoustic guitar, bass, light percussion",
        "808": "808 bass, snare, hi-hat, synth",
        "trap": "808 bass, trap hi-hat, synth, sub bass",
        "edm": "synth lead, kick drum, bass drop, FX",
        "jazz": "saxophone, double bass, piano, brushes",
        "classical": "tabla, sarod, tanpura, bansuri",
    }
    found = []
    for keyword, instruments in instrument_map.items():
        if keyword in concept.lower():
            found.append(instruments)
    if found:
        return ", ".join(found)
    return "modern production, rich instrumentation"


def build_caption(concept: str, voice_gender: str = "neutral", duration: int = 180) -> str:
    """Build ACE-Step caption from concept + voice + duration.

    Voice (Male/Female/Duet) and duration are the only explicit controls.
    Everything else (mood, instruments, BPM, language) is inferred from concept.
    """
    # Voice descriptor
    voice_map = {
        "male": "male vocals, man singing, deep resonant voice",
        "female": "female vocals, woman singing, melodious voice",
        "duet": "male and female duet vocals, two singers, interweaving melodies",
        "neutral": "clear vocals, expressive singing",
    }
    voice_desc = voice_map.get(voice_gender, voice_map["neutral"])

    # Inferred components
    mood = infer_mood(concept)
    instruments = infer_instruments(concept)
    bpm_hint = _infer_bpm(concept)

    # Build caption — concept is the primary driver (~80%)
    parts = [concept]
    if mood:
        parts.append(f"{mood}")
    parts.append(f"{voice_desc}")
    if instruments:
        parts.append(f"featuring {instruments}")
    parts.append(f"{bpm_hint} BPM")

    return ". ".join(parts)


def _infer_bpm(concept: str) -> int:
    """Infer BPM from concept keywords."""
    concept_lower = concept.lower()
    if any(w in concept_lower for w in ["dance", "party", "bhangra", "festival", "energetic", "edm", "pop"]):
        return 120
    if any(w in concept_lower for w in ["hip hop", "hiphop", "rap", "trap"]):
        return 90
    if any(w in concept_lower for w in ["chill", "calm", "ambient", "lofi", "meditation"]):
        return 70
    if any(w in concept_lower for w in ["rock", "metal", "epic", "cinematic"]):
        return 130
    if any(w in concept_lower for w in ["romantic", "love", "sad", "ballad"]):
        return 85
    if any(w in concept_lower for w in ["devotional", "spiritual", "prayer"]):
        return 75
    return 100  # default


# Legacy compatibility — these still exist but are no longer used by the main flow
def get_genre(name: str) -> dict:
    """Legacy: return default values. Everything now comes from concept."""
    return {
        "name": name,
        "default_bpm": 100,
        "default_key": "C",
        "default_time_signature": "4/4",
        "default_duration": 180,
    }


def list_genres() -> list[dict]:
    """Legacy: return empty list — no genre presets."""
    return []


# ── BGM (Background Music) Engine ──────────────────────────────────
# For YouTube video background music — instrumental, loop-friendly,
# sits under voiceover without competing for attention.

ENERGY_LEVELS = {
    "ambient": {
        "desc": "ambient, atmospheric, textural, spacious, meditative",
        "bpm_range": (50, 70),
        "instrument_weight": "very light",
        "dynamics": "minimal dynamics, static texture",
        "note_density": "sparse, long sustained notes",
    },
    "chill": {
        "desc": "relaxed, laid-back, groovy, warm, comfortable",
        "bpm_range": (70, 90),
        "instrument_weight": "light",
        "dynamics": "gentle movement, no sudden changes",
        "note_density": "moderate, flowing patterns",
    },
    "upbeat": {
        "desc": "energetic, bright, driving, optimistic, forward-moving",
        "bpm_range": (90, 120),
        "instrument_weight": "medium",
        "dynamics": "clear build and release, engaging",
        "note_density": "active but not busy",
    },
    "intense": {
        "desc": "driving, powerful, dramatic, high-energy, cinematic",
        "bpm_range": (120, 150),
        "instrument_weight": "heavy",
        "dynamics": "strong progression, impactful moments",
        "note_density": "dense, driving rhythm",
    },
}

INSTRUMENT_CATEGORIES = {
    "electronic": ["synth pads", "sub bass", "electronic drums", "arpeggiated synth", "ambient textures"],
    "acoustic": ["acoustic guitar", "piano", "soft percussion", "bass guitar", "strings"],
    "cinematic": ["orchestral strings", "brass swells", "timpani", "ambient pads", "choral textures"],
    "lofi": ["rhodes piano", "vinyl crackle", "boom bap drums", "warm bass", "guitar samples"],
    "ambient": ["drone pads", "field recordings", "granular textures", "wind chimes", "reverb-drenched piano"],
    "hip-hop": ["808 bass", "trap hi-hats", "soul samples", "snap percussion", "warm synth"],
    "retro": ["analog synth leads", "TR-808 drums", "palm mute bass", "FM bell tones", "tape delay"],
    "indie": ["jangle guitar", "live drums", "bass lines", "organ", "percussion shakers"],
    "corporate": ["bright guitar plucks", "piano motifs", "light percussion", "warm bass", "string ostinato"],
    "hybrid": ["synth bass", "live strings", "electronic drums", "ambient pads", "piano"],
}


def build_bgm_caption(
    vibe: str,
    energy: str = "chill",
    instruments: list | None = None,
    duration: int = 120,
    loopable: bool = True,
) -> str:
    """Build an ACE-Step caption specifically for YouTube background music.

    Key differences from regular song captions:
    - NO vocals (instrumental only)
    - Loop-friendly structure (no dramatic endings)
    - Sits under voiceover (not competing for attention)
    - Consistent energy throughout

    Args:
        vibe: Freeform description of the video mood/theme.
        energy: One of "ambient", "chill", "upbeat", "intense".
        instruments: List of specific instruments to feature.
        duration: Desired length in seconds.
        loopable: Whether the track should loop seamlessly.
    """
    energy_cfg = ENERGY_LEVELS.get(energy, ENERGY_LEVELS["chill"])

    # Build instrument list
    if instruments:
        featured_instruments = instruments
    else:
        # Auto-select based on vibe keywords
        featured_instruments = _auto_select_instruments(vibe)

    instrument_str = ", ".join(featured_instruments)

    # BPM from energy range
    low, high = energy_cfg["bpm_range"]
    mid_bpm = (low + high) // 2

    # Build the caption — structured for ACE-Step
    parts = []

    # 1. Core vibe description (primary driver)
    parts.append(vibe)

    # 2. Instrumentation — featured instruments first
    parts.append(f"featuring {instrument_str}")

    # 3. Energy & mood
    parts.append(energy_cfg["desc"])

    # 4. Arrangement notes for BGM
    parts.append(energy_cfg["dynamics"])

    # 5. Loop-friendly instruction
    if loopable:
        parts.append("seamless loop structure, no dramatic ending, consistent energy throughout")

    # 6. Voiceover-friendly
    parts.append("instrumental only, no vocals, music sits behind spoken narration")

    # 7. BPM
    parts.append(f"{mid_bpm} BPM")

    return ". ".join(parts)


def _auto_select_instruments(vibe: str) -> list[str]:
    """Auto-select instrument category based on vibe keywords."""
    vibe_lower = vibe.lower()

    if any(w in vibe_lower for w in ["tech", "review", "unboxing", "gadget", "phone", "laptop", "computer"]):
        return INSTRUMENT_CATEGORIES["corporate"]
    if any(w in vibe_lower for w in ["vlog", "daily", "life", "travel", "adventure", "day in my"]):
        return INSTRUMENT_CATEGORIES["indie"]
    if any(w in vibe_lower for w in ["tutorial", "how to", "learn", "education", "teach"]):
        return INSTRUMENT_CATEGORIES["lofi"]
    if any(w in vibe_lower for w in ["motivational", "inspiring", "success", "hustle", "grind"]):
        return INSTRUMENT_CATEGORIES["cinematic"]
    if any(w in vibe_lower for w in ["gaming", "esports", "stream", "play"]):
        return INSTRUMENT_CATEGORIES["retro"]
    if any(w in vibe_lower for w in ["meditation", "relax", "calm", "sleep", "mindfulness"]):
        return INSTRUMENT_CATEGORIES["ambient"]
    if any(w in vibe_lower for w in ["music", "concert", "performance", "band"]):
        return INSTRUMENT_CATEGORIES["hybrid"]

    # Default: safe corporate/tech
    return INSTRUMENT_CATEGORIES["corporate"]
