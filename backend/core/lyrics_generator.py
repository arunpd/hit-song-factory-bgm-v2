"""
Hit Song Factory — Lyrics Generator
Uses OpenAI GPT-4 as primary, local LLM as fallback.
Generates structured lyrics with verse/chorus/bridge sections.
Everything is inferred from the user's concept — no genre presets.
"""
import json
import logging
from dataclasses import dataclass
from openai import AsyncOpenAI
from core.config import settings

logger = logging.getLogger(__name__)


@dataclass
class SongStructure:
    title: str
    language: str
    sections: list[dict]  # [{type, label, lyrics}]
    metadata: dict  # {theme, mood, bpm, key, time_signature}

    def to_lyrics_text(self) -> str:
        """Format lyrics for ACE-Step input."""
        parts = []
        for section in self.sections:
            label = section.get("label", section["type"].upper())
            parts.append(f"[{label}]")
            parts.append(section["lyrics"].strip())
            parts.append("")
        return "\n".join(parts).strip()

    def to_dict(self) -> dict:
        return {
            "title": self.title,
            "language": self.language,
            "sections": self.sections,
            "metadata": self.metadata,
            "lyrics_text": self.to_lyrics_text(),
        }


LYRICS_SYSTEM_PROMPT = """You are a world-class songwriter.
You write lyrics for commercial-grade songs that can become hits.

Your task: Generate lyrics for a song based on the user's concept.

IMPORTANT RULES:
1. Write in the natural language for the concept (Hindi for Bollywood, English for Western, etc.)
2. Structure the song properly with [Verse], [Chorus], [Bridge], [Pre-Chorus], [Outro] sections.
3. Each verse should be 4-8 lines. Chorus should be catchy and repeatable (4-6 lines).
4. Include a hook — one memorable line the chorus repeats.
5. Match the mood and setting described in the concept.
6. Consider singability — avoid tongue-twisters, use natural phrasing.
7. Use poetic imagery, metaphors, and emotional depth.

Return ONLY valid JSON (no markdown, no code fences):
{{
  "title": "Song Title",
  "language": "language code (hi, en, pa, ta, te, mr, bn, ur, etc.)",
  "sections": [
    {{"type": "intro", "label": "Intro", "lyrics": "lyrics here..."}},
    {{"type": "verse", "label": "Verse 1", "lyrics": "lyrics here..."}},
    {{"type": "pre_chorus", "label": "Pre-Chorus", "lyrics": "lyrics here..."}},
    {{"type": "chorus", "label": "Chorus", "lyrics": "lyrics here..."}},
    {{"type": "verse", "label": "Verse 2", "lyrics": "lyrics here..."}},
    {{"type": "chorus", "label": "Chorus", "lyrics": "lyrics here..."}},
    {{"type": "bridge", "label": "Bridge", "lyrics": "lyrics here..."}},
    {{"type": "chorus", "label": "Final Chorus", "lyrics": "lyrics here..."}},
    {{"type": "outro", "label": "Outro", "lyrics": "lyrics here..."}}
  ]
}}"""


def _get_client(use_local: bool = False) -> AsyncOpenAI:
    """Get OpenAI client — remote or local fallback."""
    if use_local:
        return AsyncOpenAI(
            base_url=settings.local_llm_url,
            api_key="not-needed",
        )
    return AsyncOpenAI(api_key=settings.openai_api_key)


async def generate_lyrics(
    concept: str,
    language: str = "hi",
    mood: str = "emotional",
    bpm: int = 100,
    use_local: bool = False,
    custom_instructions: str = "",
) -> SongStructure:
    """Generate structured song lyrics using LLM.
    
    Everything is inferred from the concept — no genre presets.
    """
    system_msg = LYRICS_SYSTEM_PROMPT

    if custom_instructions:
        system_msg += f"\n\nAdditional instructions: {custom_instructions}"

    user_msg = f"Song concept: {concept}"

    model = settings.openai_model if not use_local else settings.local_llm_model

    try:
        client = _get_client(use_local=use_local)
        logger.info(f"Generating lyrics with {'local' if use_local else 'OpenAI'} model: {model}")

        response = await client.chat.completions.create(
            model=model,
            messages=[
                {"role": "system", "content": system_msg},
                {"role": "user", "content": user_msg},
            ],
            temperature=0.9,
            max_tokens=2000,
        )

        content = response.choices[0].message.content.strip()

        # Clean up potential markdown code fences
        if content.startswith("```"):
            lines = content.split("\n")
            content = "\n".join(lines[1:-1] if lines[-1].strip() == "```" else lines[1:])

        data = json.loads(content)

        return SongStructure(
            title=data.get("title", "Untitled"),
            language=data.get("language", language),
            sections=data.get("sections", []),
            metadata={
                "theme": concept,
                "mood": mood,
                "bpm": bpm,
                "model_used": model,
                "local": use_local,
            },
        )

    except json.JSONDecodeError as e:
        logger.error(f"Failed to parse lyrics JSON: {e}")
        logger.error(f"Raw content: {content[:500]}")
        if not use_local:
            logger.info("Retrying with local LLM...")
            return await generate_lyrics(
                concept, language, mood, bpm,
                use_local=True, custom_instructions=custom_instructions,
            )
        raise

    except Exception as e:
        logger.error(f"Lyrics generation failed: {e}")
        if not use_local:
            logger.info("OpenAI failed, falling back to local LLM...")
            return await generate_lyrics(
                concept, language, mood, bpm,
                use_local=True, custom_instructions=custom_instructions,
            )
        raise
