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
