#!/usr/bin/env python3
"""Render the lesson audio of a language course with Kokoro-82M.

Reads a course audio manifest (web/src/blocks/<course>/audio.json) and writes,
for every clip, an Ogg Opus file and a JSON sidecar with the waveform peaks,
word timings and line timings that the course's audio player reads:

    web/public/media/<course>/audio/<clip>.opus
    web/public/media/<course>/audio/<clip>.json

A clip whose sidecar already carries the same content hash is skipped, so a
rerun renders only what changed. The hash is computed the same way in
web/src/engine/audio/clip.ts (clipHash), and a vitest fails when a clip of the
manifest has no file or a stale one.

The script runs at build time in the workshop cluster, never in the browser:
see web/scripts/tts/README.md. Kokoro's weights are Apache-2.0. Its English
front end (misaki) falls back to espeak-ng for words outside its lexicon;
espeak-ng is GPL-3.0 and runs here only as a build tool, so its licence does
not reach the rendered audio or the site's code.
"""

from __future__ import annotations

import argparse
import hashlib
import json
import os
import subprocess
import sys
import tempfile

import numpy as np
import soundfile as sf

RATE = 24000
PEAKS_PER_SECOND = 50
LINE_GAP = 0.45  # seconds of silence between the lines of one clip
CHUNK_GAP = 0.35  # seconds of silence between the phrase groups of a chunked line
EDGE = 0.15  # seconds of silence before the first and after the last line


def clip_hash(voices: dict, clip: dict) -> str:
    rows = [
        f"{voices[line['voice']]}|{line.get('speed', 1)}|{line['text']}" + (f"|{' / '.join(line['chunks'])}" if line.get("chunks") else "")
        for line in clip["lines"]
    ]
    return hashlib.sha256("\n".join(rows).encode("utf-8")).hexdigest()


def peaks(samples: np.ndarray) -> list[int]:
    step = RATE // PEAKS_PER_SECOND
    n = int(np.ceil(len(samples) / step))
    padded = np.zeros(n * step, dtype=np.float32)
    padded[: len(samples)] = np.abs(samples)
    top = padded.reshape(n, step).max(axis=1)
    scale = float(top.max()) or 1.0
    return [int(round(v / scale * 255)) for v in top]


def trim(audio: np.ndarray, margin: float = 0.04) -> tuple[np.ndarray, float]:
    """Cut leading and trailing silence (below 2% of the peak), keeping a short margin; returns the audio and the seconds cut at the start."""
    level = np.abs(audio)
    on = np.nonzero(level > 0.02 * (float(level.max()) or 1.0))[0]
    if not len(on):
        return audio, 0.0
    pad = int(margin * RATE)
    start = max(0, int(on[0]) - pad)
    end = min(len(audio), int(on[-1]) + pad)
    return audio[start:end], start / RATE


def words_of(result, offset: float, line_index: int) -> list[dict]:
    """Word timings of one Kokoro chunk; punctuation sticks to the word before it."""
    out: list[dict] = []
    for tok in result.tokens or []:
        text = tok.text
        if not any(ch.isalnum() for ch in text):
            if out:
                out[-1]["w"] += text
            continue
        s = tok.start_ts
        e = tok.end_ts
        out.append({"w": text, "s": None if s is None else round(offset + s, 3), "e": None if e is None else round(offset + e, 3), "line": line_index})
    return out


def fill_gaps(words: list[dict]) -> None:
    """A token without timestamps takes the end of the previous word and the start of the next one."""
    for i, w in enumerate(words):
        if w["s"] is None:
            w["s"] = words[i - 1]["e"] if i and words[i - 1]["e"] is not None else 0.0
        if w["e"] is None:
            nxt = next((x["s"] for x in words[i + 1 :] if x["s"] is not None), None)
            w["e"] = nxt if nxt is not None else w["s"] + 0.3
        if w["e"] < w["s"]:
            w["e"] = w["s"]


def render_clip(pipeline, voices: dict, clip: dict) -> tuple[np.ndarray, list[dict], list[dict]]:
    parts: list[np.ndarray] = [np.zeros(int(EDGE * RATE), dtype=np.float32)]
    t = EDGE
    words: list[dict] = []
    lines: list[dict] = []
    for li, line in enumerate(clip["lines"]):
        if li:
            parts.append(np.zeros(int(LINE_GAP * RATE), dtype=np.float32))
            t += LINE_GAP
        start = t
        # A chunked line is voiced group by group with a pause between them, so
        # the model phrase carries the pauses the lesson teaches.
        for ci, chunk in enumerate(line.get("chunks") or [line["text"]]):
            if ci:
                parts.append(np.zeros(int(CHUNK_GAP * RATE), dtype=np.float32))
                t += CHUNK_GAP
            for result in pipeline(chunk, voice=voices[line["voice"]], speed=line.get("speed", 1)):
                audio = result.audio.numpy().astype(np.float32)
                lead = 0.0
                if line.get("chunks"):
                    # Kokoro pads every chunk with silence; trim it so the pause
                    # between groups is CHUNK_GAP, not CHUNK_GAP plus two paddings.
                    audio, lead = trim(audio)
                got = words_of(result, t - lead, li)
                parts.append(audio)
                t += len(audio) / RATE
                if line.get("chunks"):
                    # A word's end may include the padding that was trimmed; keep it inside the audio.
                    for w in got:
                        if w["e"] is not None and w["e"] > t:
                            w["e"] = round(t, 3)
                        if w["s"] is not None and w["s"] > t:
                            w["s"] = round(t, 3)
                words.extend(got)
        lines.append({"speaker": line["voice"], "voice": voices[line["voice"]], "text": line["text"], "s": round(start, 3), "e": round(t, 3)})
    parts.append(np.zeros(int(EDGE * RATE), dtype=np.float32))
    fill_gaps(words)
    return np.concatenate(parts), words, lines


def encode_opus(samples: np.ndarray, out_path: str) -> None:
    with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as tmp:
        sf.write(tmp.name, samples, RATE, subtype="PCM_16")
        wav = tmp.name
    try:
        subprocess.run(
            ["ffmpeg", "-loglevel", "error", "-y", "-i", wav, "-ac", "1", "-c:a", "libopus", "-b:a", "32k", "-map_metadata", "-1", "-fflags", "+bitexact", out_path],
            check=True,
        )
    finally:
        os.unlink(wav)


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__.split("\n\n")[0])
    ap.add_argument("manifest", help="path to web/src/blocks/<course>/audio.json")
    ap.add_argument("out", help="output folder, web/public/media/<course>/audio")
    ap.add_argument("--only", nargs="*", help="clip ids to render")
    ap.add_argument("--force", action="store_true", help="render even when the hash matches")
    args = ap.parse_args()

    with open(args.manifest, encoding="utf-8") as f:
        manifest = json.load(f)
    voices = manifest["voices"]
    os.makedirs(args.out, exist_ok=True)

    todo = []
    for clip in manifest["clips"]:
        if args.only and clip["id"] not in args.only:
            continue
        h = clip_hash(voices, clip)
        side = os.path.join(args.out, clip["id"] + ".json")
        if not args.force and os.path.exists(side) and os.path.exists(side[:-5] + ".opus"):
            with open(side, encoding="utf-8") as f:
                if json.load(f).get("hash") == h:
                    continue
        todo.append((clip, h))
    if not todo:
        print("all clips are up to date")
        return 0

    from kokoro import KPipeline  # imported late: loading the model takes a while

    pipeline = KPipeline(lang_code="b", repo_id="hexgrad/Kokoro-82M")  # "b": British English
    for clip, h in todo:
        samples, words, lines = render_clip(pipeline, voices, clip)
        encode_opus(samples, os.path.join(args.out, clip["id"] + ".opus"))
        sidecar = {
            "id": clip["id"],
            "hash": h,
            "engine": manifest["engine"],
            "synthetic": True,
            "duration": round(len(samples) / RATE, 3),
            "peaksPerSecond": PEAKS_PER_SECOND,
            "peaks": peaks(samples),
            "lines": lines,
            "words": words,
        }
        with open(os.path.join(args.out, clip["id"] + ".json"), "w", encoding="utf-8") as f:
            json.dump(sidecar, f, ensure_ascii=False, separators=(",", ":"))
            f.write("\n")
        print(f"{clip['id']}: {sidecar['duration']} s, {len(words)} words")
    return 0


if __name__ == "__main__":
    sys.exit(main())
