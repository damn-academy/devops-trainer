# Audio engine

English · [Русский](README.ru.md)

The audio engine gives language lessons sound: a player for lesson audio rendered at build time, a microphone recorder that keeps recordings on the learner's device, and the rule layer of speech feedback, which compares a recording with the model phrase without any model or network. It has no dependencies beyond `idb`, which the platform already uses, and the browser's own audio APIs.

## What it can do

- **Player** (`player.ts`, widget `audio.player`). The waveform is drawn from peaks precomputed by the TTS pipeline, so the page does not decode the file to draw it. The transcript is built from the word timings of the clip's sidecar and highlights the word being spoken; it stays hidden until the learner opens it, and a click on a word jumps to it. An A–B loop is set with the A and B buttons, the keys A and B, or a Shift-drag on the waveform. Speed goes from 0.5× to 1.25× with the pitch preserved (`preservesPitch`). Everything works from the keyboard: Space plays or pauses, ← and → move two seconds, L toggles the loop, Esc clears it, − and = change the speed, T shows the transcript. A compact form (play button and time) serves word cards and dialogue lines, and `maxPlays` limits playback for a dictation.
- **Recorder** (`recorder.ts`, `recorder-ui.ts`). `getUserMedia` with echo cancellation, noise suppression and automatic gain turned off, because they distort what the analysis measures. An `AudioWorklet`, loaded from a Blob URL so it needs no extra build entry, downmixes the input and resamples it to 16 kHz mono in the audio thread, and posts 100 ms blocks with their level for the meter. Each refused or failed start has its own message: permission denied, no microphone, microphone busy, unsupported browser. A trainer receives `onUnavailable` and offers its own fallback, such as "I repeated the phrase aloud".
- **Recordings** (`recordings.ts`). Takes are kept in a separate IndexedDB database, `dt-recordings`, three per item, so the progress log stays small and a progress export never carries audio. There is no network code in the engine: recordings are never uploaded.
- **Rule layer of feedback** (`feedback.ts`). `compareReadAloud(model, words, learner)` finds the speech in both recordings with an energy-based voice activity detector, aligns the learner's recording to the model clip by dynamic time warping over log-mel features, and carries the model's word timings through the alignment. The result is the pace ratio and words per minute, the duration of every word relative to the learner's own pace, and every pause with its kind: at a phrase boundary of the model, inside a phrase, or inside a word. Comments are structured (`tempo`, `pause-inside`, `pause-in-word`, `pause-missed`, `stretched`, `rushed`, `chunking-ok`, `silent`, `too-short`); the trainer turns them into sentences in the classroom language of the level.
- **Signal processing** (`dsp.ts`): downmix, resampling, RMS, a WAV encoder for playing takes back, the energy envelope and voice activity, 24-band log-mel features with mean normalisation, and DTW with a Sakoe–Chiba band.

Phoneme scores (which sound was replaced) are not part of the rule layer: they need the phoneme recogniser of the speech service, planned for phase 1 (`english/RESEARCH.md`, section 6.3).

## Lesson audio: the manifest and the sidecar

A course lists its clips in `src/blocks/<course>/audio.json`: a table of voices and, for every clip, its lines with a voice and a text. `web/scripts/tts/render.py` renders each clip into `public/media/<course>/audio/<clip>.opus` and a sidecar `<clip>.json` with the duration, the peaks (50 per second, 0–255), the lines with their times and every word with its start and end. The sidecar carries a hash of the voices and texts (`clipHash` in `clip.ts`, computed the same way in Python), and `tests/english-school.test.ts` fails when a clip's text changed after its audio was rendered.

## Using it on its own

A lesson section plays a clip with:

```ts
{ id: 'listen', kind: 'widget', widget: 'audio.player', props: { course: 'en-b1', clip: 'story-porto', transcript: 'hidden' } }
```

Trainers import the pieces directly:

```ts
import { mountPlayer } from '../audio/player';
import { mountRecorderUi } from '../audio/recorder-ui';
import { compareReadAloud } from '../audio/feedback';
import { decodeTo16k } from '../audio/recorder';
```

## Tests

`web/tests/audio-engine.test.ts` checks resampling, the WAV header, voice activity, the monotone DTW map on a stretched copy, the boundary finder, the feedback on synthetic utterances (rhythm kept, a slow reading with a pause inside a phrase and a missed boundary, silence), the player's word lookup, loop and speed steps, and the recorder's error names. `web/e2e/english.spec.ts` plays the story in Chromium, checks the karaoke word, the speed with preserved pitch and the keyboard loop, and records a phrase from Chromium's fake microphone.
