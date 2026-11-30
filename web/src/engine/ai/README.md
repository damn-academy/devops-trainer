# AI mentor

English · [Русский](README.ru.md)

This engine is the course's AI mentor on a bring-your-own-key basis. The learner connects their own AI provider in **Settings → Your AI**, and the tutor then answers questions in lessons and labs, leading the learner to the next step with questions instead of handing out the solution. Requests go straight from the browser to the chosen provider, so the course server sees neither the key nor the questions. For learners who do not want to connect a key, the same engine packs the context of a task into a prompt that can be copied or downloaded and pasted into any public chat. The design source is [design/09-runtime-ai-architecture.md](../../../../design/09-runtime-ai-architecture.md) §4 together with [design/01-andragogy.md](../../../../design/01-andragogy.md) §16.

## What it can do

- It connects to DeepSeek, OpenRouter, OpenAI, Google Gemini, Anthropic, a local Ollama, or any server with an OpenAI-style API (`providers.ts`), loads the provider's model list and checks the connection with a short question.
- It keeps the API key encrypted in IndexedDB, or only in memory until the tab closes when the learner switches off **Remember the key on this device**, and deletes the key and settings on request.
- It answers in the side panel opened by the **Ask the tutor** button on lesson, lab and explainer pages, in the platform's "Ask" box, and from an `ai.tutor` widget placed in a lesson.
- It works in the modes `explain`, `practice` (the hint ladder), `docs`, `free` and `review`, and builds the prompt from the learner's vocabulary: only concepts introduced so far, so the answer does not run ahead of the course.
- It keeps the reference solution out of the prompt and holds back any part of an answer that names a solution token; if the model slips, it asks once to rephrase and folds the answer if the second one slips too.
- It shows the learner in Settings what their AI sees: the real layers of a request built from the current state.
- It offers **Ask the AI** on exercise cards and quiz answers: a packed, masked prompt that can be copied, downloaded as a `.txt` file, or opened in DeepSeek, ChatGPT, Claude, Gemini, GigaChat, YandexGPT/Alice or Perplexity.

The limits are these. During an exam attempt or a placement check the tutor is locked: the launcher is hidden, the engine refuses every chat request and aborts running ones. Answers come from the learner's model, so their quality and cost depend on the chosen provider; the cost estimates shown in Settings are written in `providers.ts`. Ollama must be told to accept requests from the course's address (`OLLAMA_ORIGINS`), and Settings shows the commands for macOS, Linux and Windows.

## How it works

| File | What it does |
|---|---|
| `module.ts` | The `defineModule` entry: the mentor, the **Your AI** settings section, the `ai.tutor` widget and the floating launcher. |
| `providers.ts` | Provider presets: base URL, default model, whether a key is needed, extra headers, notes and cost estimates. |
| `client.ts` | `streamChat`, `chat`, `listModels` and `testEndpoint` over `fetch`: OpenAI-compatible Chat Completions or Anthropic Messages, Server-Sent Events parsed by hand, errors as `AiErrorCode` codes. |
| `keystore.ts` | `KeyStore`: the key sealed with AES-GCM under a non-extractable WebCrypto key in the IndexedDB database `dt-ai`, separate from progress. |
| `engine.ts` | `AiEngine`: settings, the key, the requests and the exam lock. |
| `ai.worker.ts`, `protocol.ts` | The dedicated worker that runs `AiEngine`, and the message types between the page and the worker. |
| `service.ts` | `AiService` and `ai()`: the page's side of the worker, and the error texts in both languages. |
| `prompt.ts` | `buildPrompt` with the layered prompt, `maskSecrets`, and the solution-leak check. |
| `tutor.ts` | `turn()`: one tutor turn independent of the interface, with `safePrefix` and the rephrase guard. |
| `context.ts` | What the tutor knows about the screen: the current lesson and task, the terminal tail, drafts, the vocabulary. |
| `mentor.ts` | `byoMentor`, the `Mentor` that answers the platform's "Ask" box through the same turn. |
| `panel.ts`, `settings-section.ts` | The tutor side panel and the **Your AI** settings section. |
| `external-prompt.ts`, `external-panel.ts` | The packed prompt for public chats and the **Ask the AI** panel. |

The key never stays in the page. After the learner types it in Settings, the page sends it to the worker, and from then on the page only sends questions and receives text. When the key is remembered, it is encrypted with AES-GCM under a key that WebCrypto generates as non-extractable, so IndexedDB stores a `CryptoKey` object whose bytes the browser never hands out, and a copy of the database does not contain a usable API key. The settings (provider, model, address) are stored next to it in the clear. None of this is part of the progress export or sync.

The prompt is built in layers from the unchanging to the changing, so that providers with prefix caching bill the fixed part at a lower price: role and rules, the learner's vocabulary, the lesson, the mode, the environment (what is on screen, the terminal tail, the documentation trail), and the question. The environment layer has a budget of 2500 tokens, estimated as characters divided by 3.5, and the terminal is shortened first. The reference solution, the solution tokens and the hints of other steps are never in the prompt. A turn asks for at most 700 tokens in `explain` and `free` and 400 in the other modes, at temperature 0.3 (`tutor.ts`). While the answer streams, `safePrefix` shows only the part that holds no solution token and cannot grow into one. The packed prompt for public chats is masked before trimming and limited to 6000 characters (`PACK_LIMIT`); a chat link is prefilled through its query parameter only when the URL stays within 2000 characters, and the prompt is copied to the clipboard in any case.

The module plugs in with `defineModule` and is discovered automatically, before block modules, by `src/core/registry.ts`; the contracts of `Mentor`, settings sections and widgets are in [web/CONTRACTS.md](../../../CONTRACTS.md), with the types in `src/core/types.ts`. Heavy parts (`panel.ts`, `settings-section.ts`, `external-panel.ts`) are loaded lazily on first use.

## Using it on its own

### In the course

```sh
cd web
npm ci
npm run dev
```

Open http://localhost:5173, go to **Settings → Your AI**, choose a provider, paste a key (Ollama needs none) and press **Save and check**. The **Ask the tutor** button then appears on lesson and lab pages.

### In a lesson

A lesson places the tutor button with the `ai.tutor` widget. Its props are optional: `label` (`{ ru, en }`), `mode` (`explain`, `practice`, `docs` or `free`) and `question` (`{ ru, en }`) to prefill.

### From code

- `streamChat(endpoint, request, signal?, fetch?)` from `client.ts` streams one answer as text pieces from any supported provider; `chat()` returns it as one string, and `listModels()` and `testEndpoint()` read the model list and check a connection. An `Endpoint` is `{ baseUrl, model, key?, headers?, api? }`, where `api: 'anthropic'` selects the Anthropic Messages format.
- `new AiEngine(new MemoryKv(), fetch)` from `engine.ts` runs the settings, key storage and requests without a worker; this is how the tests drive it.
- `buildPrompt(context, question)` from `prompt.ts` returns the layered prompt with its token estimate, and `turn(streamer, context, question, options)` from `tutor.ts` runs one guarded tutor turn over any object that implements `Streamer`.
- `packExternalPrompt(context)` and `chatLink(chat, prompt)` from `external-prompt.ts` build the prompt and the link for a public chat.

### In the Sandbox

The engine's page in the Sandbox is <https://damn.academy/#/sandbox/ai>.

## Tests

- `web/tests/ai-engine.test.ts` checks the SSE parser, `streamChat` with streamed and non-streamed answers, error codes, the connection check, model lists, the provider presets, `KeyStore` (encrypted, memory-only, forget) and `AiEngine` (configure, stream, the exam lock, a missing provider).
- `web/tests/ai-tutor.test.ts` checks the layered prompt, the hint ladder and the leak guard, and the terminal context.
- `web/src/engine/ai/external.test.ts` checks the external context, the packed prompt and the direct providers.
- `web/tests/v86-editor-mentor.test.ts` checks the editor state the tutor sees on the v86 machine (Vim and Emacs).
- All of them run with `npm test` in `web/`; none needs a network or a real key, because the tests pass a fake `fetch`.

## Contributing

The code lives in `web/src/engine/ai/`. Before sending a change, `npm run typecheck` and `npm test` in `web/` must pass, and Russian strings must follow [web/STYLE-RU.md](../../../STYLE-RU.md). A change to what reaches the model must keep the reference solution and the solution tokens out of the prompt. See [CONTRIBUTING.md](../../../../CONTRIBUTING.md) for the rest of the rules.

## License

[Apache License 2.0](../../../../LICENSE). The project lives in the [damn-academy](https://github.com/damn-academy) GitHub organization, and contributions are welcome.
