#!/usr/bin/env python3
"""Build the word-sprite manifest of a course glossary for render.py.

The tap-a-word card (web/src/engine/lang/gloss.ts) plays a word tapped
outside a recording from the course's word sprites: one clip per first
letter, gloss-a … gloss-z, whose lines are single words. This script reads
web/public/media/<course>/gloss.json and writes
web/src/blocks/<course>/gloss-audio.json with every dictionary form and every
listed word form, then render.py renders it like any other manifest:

    python3 web/scripts/tts/gloss_sprites.py en-b1
    python3 web/scripts/tts/render.py web/src/blocks/en-b1/gloss-audio.json web/public/media/en-b1/audio
"""

from __future__ import annotations

import json
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
WEB = os.path.dirname(os.path.dirname(HERE))


def spoken(key: str, entry: dict) -> str:
    """The word as it is written in a text: names capitalised, I and its contractions upper case."""
    if entry.get("pos") == "name":
        return " ".join(p[:1].upper() + p[1:] for p in key.split(" "))
    if key == "i" or key.startswith("i'"):
        return "I" + key[1:]
    return key


def main() -> int:
    course = sys.argv[1] if len(sys.argv) > 1 else "en-b1"
    with open(os.path.join(WEB, "public", "media", course, "gloss.json"), encoding="utf-8") as f:
        g = json.load(f)
    words: dict[str, str] = {}
    for key, entry in g["entries"].items():
        words[key] = spoken(key, entry)
    for form, lemma in g["forms"].items():
        words.setdefault(form, spoken(form, g["entries"].get(lemma, {})))
    by_letter: dict[str, list[str]] = {}
    for key in sorted(words):
        if key[:1].isalpha():
            by_letter.setdefault(key[0], []).append(words[key])
    manifest = {
        "course": course,
        "engine": "kokoro-82M",
        "voices": {"george": "bm_george"},
        "clips": [
            {"id": f"gloss-{letter}", "lines": [{"voice": "george", "text": w} for w in ws]}
            for letter, ws in sorted(by_letter.items())
        ],
    }
    out = os.path.join(WEB, "src", "blocks", course, "gloss-audio.json")
    with open(out, "w", encoding="utf-8") as f:
        json.dump(manifest, f, ensure_ascii=False, indent=2)
        f.write("\n")
    print(f"{out}: {sum(len(c['lines']) for c in manifest['clips'])} words in {len(manifest['clips'])} clips")
    return 0


if __name__ == "__main__":
    sys.exit(main())
