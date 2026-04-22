"""
Hit Song Factory — Genre & Style Engine
Presets for Bollywood, Hip-Hop, Devotional, Pop, Country, etc.
Each preset maps to ACE-Step's 178K genre vocabulary.
"""
from dataclasses import dataclass, field
from typing import Optional


@dataclass
class GenrePreset:
    name: str
    display_name: str
    description: str
    caption_template: str  # Text prompt template for ACE-Step
    default_bpm: int
    default_key: str
    default_time_signature: str
    default_duration: int  # seconds
    vocal_language: str
    tags: list[str] = field(default_factory=list)
    instruments: list[str] = field(default_factory=list)
    mood_keywords: list[str] = field(default_factory=list)


GENRE_PRESETS: dict[str, GenrePreset] = {
    "bollywood_romantic": GenrePreset(
        name="bollywood_romantic",
        display_name="Bollywood Romantic",
        description="Melodic, emotional Bollywood ballad with Indian classical influences",
        caption_template=(
            "A {mood} Bollywood romantic song with {language} vocals, "
            "featuring {instruments}. Smooth melody with Indian classical "
            "ornamentation, {bpm} BPM in {key}. "
            "Style tags: bollywood, indian pop, romantic ballad, melismatic vocals, "
            "tabla, harmonium, string section, lush production"
        ),
        default_bpm=90,
        default_key="C major",
        default_time_signature="4/4",
        default_duration=240,
        vocal_language="hi",
        tags=["bollywood", "indian pop", "romantic ballad", "melismatic vocals"],
        instruments=["tabla", "harmonium", "strings", "flute", "acoustic guitar"],
        mood_keywords=["romantic", "emotional", "dreamy", "passionate", "heartfelt"],
    ),
    "bollywood_dance": GenrePreset(
        name="bollywood_dance",
        display_name="Bollywood Dance / Item",
        description="High-energy Bollywood dance number with catchy hooks",
        caption_template=(
            "An energetic {mood} Bollywood dance song with {language} vocals, "
            "featuring {instruments}. Catchy hooks and dance beats, "
            "{bpm} BPM in {key}. "
            "Style tags: bollywood dance, item song, indian EDM fusion, "
            "dholak, synth bass, heavy percussion, party anthem"
        ),
        default_bpm=130,
        default_key="G minor",
        default_time_signature="4/4",
        default_duration=210,
        vocal_language="hi",
        tags=["bollywood dance", "item song", "indian EDM", "party anthem"],
        instruments=["dholak", "synth", "bass", "percussion", "brass"],
        mood_keywords=["energetic", "party", "upbeat", "fun", "celebratory"],
    ),
    "bollywood_devotional": GenrePreset(
        name="bollywood_devotional",
        display_name="Bhajan / Devotional",
        description="Soulful devotional song with classical Indian instruments",
        caption_template=(
            "A {mood} devotional {language} bhajan with soulful vocals, "
            "featuring {instruments}. Peaceful and spiritual atmosphere, "
            "{bpm} BPM in {key}. "
            "Style tags: devotional, bhajan, indian classical, spiritual, "
            "harmonium, tabla, sitar, meditative, choir"
        ),
        default_bpm=75,
        default_key="D major",
        default_time_signature="4/4",
        default_duration=300,
        vocal_language="hi",
        tags=["devotional", "bhajan", "indian classical", "spiritual"],
        instruments=["harmonium", "tabla", "sitar", "flute", "tanpura"],
        mood_keywords=["peaceful", "spiritual", "devotional", "serene", "uplifting"],
    ),
    "hip_hop_western": GenrePreset(
        name="hip_hop_western",
        display_name="Hip-Hop / Rap",
        description="Modern hip-hop with heavy 808s, trap hi-hats, and rap vocals",
        caption_template=(
            "A {mood} hip-hop track with {language} vocals and rap, "
            "featuring {instruments}. Hard-hitting beats with 808 bass, "
            "{bpm} BPM in {key}. "
            "Style tags: hip hop, trap, rap, 808 bass, hi-hats, "
            "modern production, aggressive, street"
        ),
        default_bpm=140,
        default_key="C minor",
        default_time_signature="4/4",
        default_duration=195,
        vocal_language="en",
        tags=["hip hop", "trap", "rap", "808 bass"],
        instruments=["808 bass", "hi-hats", "synth", "piano", "vocal chops"],
        mood_keywords=["aggressive", "confident", "dark", "gritty", "powerful"],
    ),
    "pop_english": GenrePreset(
        name="pop_english",
        display_name="English Pop",
        description="Catchy mainstream pop with polished production",
        caption_template=(
            "A {mood} pop song with {language} vocals, "
            "featuring {instruments}. Catchy melody with polished production, "
            "{bpm} BPM in {key}. "
            "Style tags: pop, mainstream, catchy hooks, radio-friendly, "
            "synth pop, modern production, upbeat"
        ),
        default_bpm=120,
        default_key="C major",
        default_time_signature="4/4",
        default_duration=210,
        vocal_language="en",
        tags=["pop", "mainstream", "synth pop", "radio-friendly"],
        instruments=["synth", "drums", "bass", "electric guitar", "piano"],
        mood_keywords=["catchy", "upbeat", "feel-good", "bright", "fun"],
    ),
    "country": GenrePreset(
        name="country",
        display_name="Country",
        description="Classic country with acoustic guitar and storytelling vocals",
        caption_template=(
            "A {mood} country song with {language} vocals, "
            "featuring {instruments}. Storytelling melody with twang, "
            "{bpm} BPM in {key}. "
            "Style tags: country, americana, acoustic, folk, "
            "steel guitar, fiddle, heartfelt, rural"
        ),
        default_bpm=100,
        default_key="G major",
        default_time_signature="4/4",
        default_duration=225,
        vocal_language="en",
        tags=["country", "americana", "acoustic", "folk"],
        instruments=["acoustic guitar", "steel guitar", "fiddle", "banjo", "bass"],
        mood_keywords=["heartfelt", "nostalgic", "warm", "storytelling", "sincere"],
    ),
    "indie_rock": GenrePreset(
        name="indie_rock",
        display_name="Indie Rock",
        description="Indie rock with jangly guitars and emotional vocals",
        caption_template=(
            "A {mood} indie rock song with {language} vocals, "
            "featuring {instruments}. Jangly guitars with emotional delivery, "
            "{bpm} BPM in {key}. "
            "Style tags: indie rock, alternative, guitar-driven, "
            "lo-fi, reverb, atmospheric"
        ),
        default_bpm=115,
        default_key="E major",
        default_time_signature="4/4",
        default_duration=240,
        vocal_language="en",
        tags=["indie rock", "alternative", "guitar-driven", "atmospheric"],
        instruments=["electric guitar", "bass", "drums", "synth pad"],
        mood_keywords=["emotional", "dreamy", "atmospheric", "introspective"],
    ),
    "lo_fi_chill": GenrePreset(
        name="lo_fi_chill",
        display_name="Lo-Fi Chill",
        description="Relaxed lo-fi beats with warm textures",
        caption_template=(
            "A {mood} lo-fi chill track with {language} vocals, "
            "featuring {instruments}. Warm textures with vinyl crackle, "
            "{bpm} BPM in {key}. "
            "Style tags: lo-fi, chillhop, chill, ambient, "
            "vinyl crackle, mellow, study music"
        ),
        default_bpm=80,
        default_key="F major",
        default_time_signature="4/4",
        default_duration=180,
        vocal_language="en",
        tags=["lo-fi", "chillhop", "chill", "ambient"],
        instruments=["piano", " Rhodes", "drums", "bass", "vinyl samples"],
        mood_keywords=["relaxed", "mellow", "cozy", "nostalgic", "peaceful"],
    ),
    "punjabi_bhangra": GenrePreset(
        name="punjabi_bhangra",
        display_name="Punjabi Bhangra",
        description="High-energy Punjabi Bhangra with dhol beats",
        caption_template=(
            "A {mood} Punjabi Bhangra song with {language} vocals, "
            "featuring {instruments}. Energetic dhol beats with catchy hooks, "
            "{bpm} BPM in {key}. "
            "Style tags: punjabi, bhangra, dhol, tumbi, "
            "party, energetic, folk fusion"
        ),
        default_bpm=135,
        default_key="A minor",
        default_time_signature="4/4",
        default_duration=210,
        vocal_language="hi",
        tags=["punjabi", "bhangra", "folk fusion", "party"],
        instruments=["dhol", "tumbi", "synth", "bass", "drums"],
        mood_keywords=["energetic", "celebratory", "fun", "party", "upbeat"],
    ),
    "carnatic_fusion": GenrePreset(
        name="carnatic_fusion",
        display_name="Carnatic Fusion",
        description="South Indian classical fusion with modern production",
        caption_template=(
            "A {mood} Carnatic fusion song with {language} vocals, "
            "featuring {instruments}. Classical ragas with modern production, "
            "{bpm} BPM in {key}. "
            "Style tags: carnatic, indian classical fusion, veena, "
            "mridangam, south indian, raga"
        ),
        default_bpm=95,
        default_key="Shankarabharanam",
        default_time_signature="4/4",
        default_duration=270,
        vocal_language="hi",
        tags=["carnatic", "indian classical fusion", "south indian"],
        instruments=["veena", "mridangam", "flute", "violin", "synth"],
        mood_keywords=["soulful", "intricate", "spiritual", "beautiful"],
    ),
}


def get_genre(name: str) -> GenrePreset:
    """Get a genre preset by name."""
    if name not in GENRE_PRESETS:
        available = ", ".join(GENRE_PRESETS.keys())
        raise ValueError(f"Unknown genre '{name}'. Available: {available}")
    return GENRE_PRESETS[name]


def list_genres() -> list[dict]:
    """List all available genre presets."""
    return [
        {
            "name": g.name,
            "display_name": g.display_name,
            "description": g.description,
            "default_bpm": g.default_bpm,
            "default_duration": g.default_duration,
            "vocal_language": g.vocal_language,
            "instruments": g.instruments,
            "mood_keywords": g.mood_keywords,
        }
        for g in GENRE_PRESETS.values()
    ]


def build_caption(
    genre: GenrePreset,
    mood: str | None = None,
    bpm: int | None = None,
    key: str | None = None,
    extra_instruments: list[str] | None = None,
    custom_tags: list[str] | None = None,
    voice_gender: str | None = None,
    voice_style: str | None = None,
    voice_description: str | None = None,
) -> str:
    """Build an ACE-Step caption from a genre preset + voice + overrides."""
    instruments = genre.instruments.copy()
    if extra_instruments:
        instruments.extend(extra_instruments)

    all_tags = genre.tags.copy()
    if custom_tags:
        all_tags.extend(custom_tags)

    # Build voice descriptor string
    voice_desc = ""
    if voice_gender == "female":
        voice_desc = "female vocals, woman singing"
    elif voice_gender == "male":
        voice_desc = "male vocals, man singing"
    elif voice_gender == "neutral":
        voice_desc = "male and female duet vocals, two singers"

    if voice_description:
        voice_desc += f", {voice_description}"

    return genre.caption_template.format(
        mood=mood or genre.mood_keywords[0],
        language=genre.vocal_language,
        instruments=", ".join(instruments),
        bpm=bpm or genre.default_bpm,
        key=key or genre.default_key,
    ) + (f". {voice_desc}." if voice_desc else "")
