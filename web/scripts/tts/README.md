# Lesson audio pipeline

English · [Русский](README.ru.md)

`render.py` voices the clips of a language course with Kokoro-82M and writes Ogg Opus files with JSON sidecars (waveform peaks, line and word timings) into `web/public/media/<course>/audio/`. The audio player of `web/src/engine/audio` reads them. The rendered files are committed with the course, like lesson images, so the site build does not run the model.

The main narrators of the school are `bf_emma` and `bm_george`, British voices of Kokoro-82M, whose weights are Apache-2.0 ([hexgrad/Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M)). Kokoro's English front end, misaki (Apache-2.0), falls back to espeak-ng for words outside its dictionary. espeak-ng is GPL-3.0 and runs here only as a build tool; it is not shipped with the site.

## Running it

The pipeline runs in the workshop cluster, never on a laptop. In a pod with Python 3.12:

```sh
apt-get install -y ffmpeg espeak-ng
pip install --index-url https://download.pytorch.org/whl/cpu torch
pip install "kokoro>=0.9.4" soundfile numpy
python render.py web/src/blocks/en-b1/audio.json web/public/media/en-b1/audio
```

The first run downloads the model (about 330 MB) from Hugging Face. A clip whose sidecar already carries the hash of its current voices and texts is skipped, so a rerun renders only what changed; `--only <ids>` renders chosen clips and `--force` renders everything.

## The sidecar

```json
{ "id": "dict-1", "hash": "<sha256 of voice|speed|text per line>", "engine": "kokoro-82M", "synthetic": true,
  "duration": 4.3, "peaksPerSecond": 50, "peaks": [0, 12, 180, …],
  "lines": [{ "speaker": "george", "voice": "bm_george", "text": "…", "s": 0.15, "e": 4.15 }],
  "words": [{ "w": "I", "s": 0.375, "e": 0.5, "line": 0 }, …] }
```

A manifest line may carry `chunks`: the phrase groups of a shadowing model. The script voices them one by one, trims Kokoro's padding and puts 350 ms of silence between them, so the model phrase has the pauses the lesson teaches; the chunks are part of the hash.

Word timings come from Kokoro's duration predictions (`start_ts` and `end_ts` of every token). `web/tests/english-school.test.ts` fails when a clip in the manifest has no file or when its text changed after rendering.
