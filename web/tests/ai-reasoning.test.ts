// A reasoning model behind llama.cpp streams its thinking as delta.reasoning_content and, with the
// eight tokens of the connection check, stops with finish_reason "length" before any answer text.
// The check said «the provider answered with empty text» (learner report of 29.12.2026). The stream
// below is the one the learner captured, byte for byte in its data lines.

import { describe, expect, it } from 'vitest';
import { chunkOf, streamChat, testEndpoint, type Fetch, type StreamMeta } from '../src/engine/ai/client';
import { AiEngine } from '../src/engine/ai/engine';
import { MemoryKv } from '../src/engine/ai/keystore';

const LLAMA_STREAM = "data: {\"choices\":[{\"finish_reason\":null,\"index\":0,\"delta\":{\"role\":\"assistant\",\"content\":null}}],\"created\":1798362485,\"id\":\"chatcmpl-kpYVNaX8WGT3FGUiB7BDkxvl7Hnb0crB\",\"model\":\"unsloth/gemma-4-26B-A4B-it-qat\",\"system_fingerprint\":\"b13368-7b923e60a\",\"object\":\"chat.completion.chunk\"}\n\ndata: {\"choices\":[{\"finish_reason\":null,\"index\":0,\"delta\":{\"reasoning_content\":\"The\"}}],\"created\":1798362485,\"id\":\"chatcmpl-kpYVNaX8WGT3FGUiB7BDkxvl7Hnb0crB\",\"model\":\"unsloth/gemma-4-26B-A4B-it-qat\",\"system_fingerprint\":\"b13368-7b923e60a\",\"object\":\"chat.completion.chunk\"}\n\ndata: {\"choices\":[{\"finish_reason\":null,\"index\":0,\"delta\":{\"reasoning_content\":\" user\"}}],\"created\":1798362485,\"id\":\"chatcmpl-kpYVNaX8WGT3FGUiB7BDkxvl7Hnb0crB\",\"model\":\"unsloth/gemma-4-26B-A4B-it-qat\",\"system_fingerprint\":\"b13368-7b923e60a\",\"object\":\"chat.completion.chunk\"}\n\ndata: {\"choices\":[{\"finish_reason\":null,\"index\":0,\"delta\":{\"reasoning_content\":\" wants\"}}],\"created\":1798362485,\"id\":\"chatcmpl-kpYVNaX8WGT3FGUiB7BDkxvl7Hnb0crB\",\"model\":\"unsloth/gemma-4-26B-A4B-it-qat\",\"system_fingerprint\":\"b13368-7b923e60a\",\"object\":\"chat.completion.chunk\"}\n\ndata: {\"choices\":[{\"finish_reason\":null,\"index\":0,\"delta\":{\"reasoning_content\":\" a\"}}],\"created\":1798362485,\"id\":\"chatcmpl-kpYVNaX8WGT3FGUiB7BDkxvl7Hnb0crB\",\"model\":\"unsloth/gemma-4-26B-A4B-it-qat\",\"system_fingerprint\":\"b13368-7b923e60a\",\"object\":\"chat.completion.chunk\"}\n\ndata: {\"choices\":[{\"finish_reason\":null,\"index\":0,\"delta\":{\"reasoning_content\":\" one\"}}],\"created\":1798362485,\"id\":\"chatcmpl-kpYVNaX8WGT3FGUiB7BDkxvl7Hnb0crB\",\"model\":\"unsloth/gemma-4-26B-A4B-it-qat\",\"system_fingerprint\":\"b13368-7b923e60a\",\"object\":\"chat.completion.chunk\"}\n\ndata: {\"choices\":[{\"finish_reason\":\"length\",\"index\":0,\"delta\":{}}],\"created\":1798362485,\"id\":\"chatcmpl-kpYVNaX8WGT3FGUiB7BDkxvl7Hnb0crB\",\"model\":\"unsloth/gemma-4-26B-A4B-it-qat\",\"system_fingerprint\":\"b13368-7b923e60a\",\"object\":\"chat.completion.chunk\",\"timings\":{\"cache_n\":17,\"prompt_n\":5,\"prompt_ms\":111.772,\"prompt_per_token_ms\":22.354400000000002,\"prompt_per_second\":44.73392262820742,\"predicted_n\":8,\"predicted_ms\":192.906,\"predicted_per_token_ms\":27.558,\"predicted_per_second\":36.28710356339357}}\n\ndata: [DONE]\n\n";

const answer = (content: string) => `data: ${JSON.stringify({ choices: [{ finish_reason: null, index: 0, delta: { content } }] })}\n\n`;
const thinking = (reasoning_content: string) => `data: ${JSON.stringify({ choices: [{ finish_reason: null, index: 0, delta: { reasoning_content } }] })}\n\n`;

/** A fetch that answers every chat request with this SSE body and remembers the request bodies. */
function sse(body: string | ((req: { max_tokens: number }) => string), seen: { max_tokens: number }[] = []): Fetch {
  return (async (_url: string, init?: RequestInit) => {
    const req = JSON.parse(String(init?.body ?? '{}')) as { max_tokens: number };
    seen.push(req);
    const text = typeof body === 'string' ? body : body(req);
    return new Response(new TextEncoder().encode(text), { status: 200, headers: { 'content-type': 'text/event-stream', server: 'llama.cpp' } });
  }) as Fetch;
}

const ep = { baseUrl: 'http://localhost:8080', model: 'unsloth/gemma-4-26B-A4B-it-qat', api: 'openai' as const };

describe('reasoning models (llama.cpp)', () => {
  it('reads the reasoning and the finish reason of a chunk apart from the answer text', () => {
    const lines = LLAMA_STREAM.split('\n').filter((l) => l.startsWith('data: ')).map((l) => l.slice(6));
    expect(chunkOf(lines[1])).toEqual({ text: '', reasoning: 'The' });
    expect(chunkOf(lines.at(-2)!)).toEqual({ text: '', reasoning: '', finish: 'length' });
    expect(chunkOf(lines.at(-1)!)).toBeNull();
    expect(chunkOf(JSON.stringify({ choices: [{ delta: { reasoning: 'hm' } }] }))).toEqual({ text: '', reasoning: 'hm' });
  });

  it('the connection check accepts the captured stream: the model answered with its reasoning', async () => {
    const r = await testEndpoint(ep, sse(LLAMA_STREAM));
    expect(r.ok).toBe(true);
    expect(r.thinking).toBe(true);
    expect(r.error).toBeUndefined();
  });

  it('a stream with neither answer nor reasoning is still reported as empty', async () => {
    const r = await testEndpoint(ep, sse('data: {"choices":[{"finish_reason":"stop","index":0,"delta":{}}]}\n\ndata: [DONE]\n\n'));
    expect(r).toMatchObject({ ok: false, error: 'empty' });
  });

  it('a chat yields only the answer text and never the reasoning', async () => {
    const meta: StreamMeta = { reasoningChars: 0 };
    let out = '';
    for await (const d of streamChat(ep, { messages: [{ role: 'user', content: 'Hi' }], maxTokens: 400, temperature: 0 }, undefined, sse(thinking('Let me think') + thinking('.') + answer('Hello') + answer('!') + 'data: [DONE]\n\n'), meta)) out += d;
    expect(out).toBe('Hello!');
    expect(meta.reasoningChars).toBe('Let me think.'.length);
  });

  it('the tutor gets the answer of a reasoning model, with more room after the check, and a clear error when only reasoning came', async () => {
    const seen: { max_tokens: number }[] = [];
    // The model reasons for 1000 tokens: below that room it never gets to the answer.
    const f = sse((req) => (req.max_tokens <= 8 ? LLAMA_STREAM : req.max_tokens < 1000 ? thinking('…') + 'data: {"choices":[{"finish_reason":"length","index":0,"delta":{}}]}\n\ndata: [DONE]\n\n' : thinking('…') + answer('ready') + 'data: [DONE]\n\n'), seen);
    const engine = new AiEngine(new MemoryKv(), f);
    await engine.configure({ provider: 'custom', baseUrl: ep.baseUrl, model: ep.model, remember: false }, 'local');
    // Before the check the model is not known to reason: the answer is all reasoning, and the error says so.
    await expect(engine.chat(1, { messages: [{ role: 'user', content: 'Hi' }], maxTokens: 400, temperature: 0 }, () => {})).rejects.toMatchObject({ code: 'thinking' });
    // Now it is known: the next answer gets enough room.
    expect(await engine.chat(2, { messages: [{ role: 'user', content: 'Hi' }], maxTokens: 400, temperature: 0 }, () => {})).toBe('ready');
    expect(seen.at(-1)!.max_tokens).toBeGreaterThanOrEqual(1600);
    const fresh = new AiEngine(new MemoryKv(), f);
    await fresh.configure({ provider: 'custom', baseUrl: ep.baseUrl, model: ep.model, remember: false }, 'local');
    expect((await fresh.test()).thinking).toBe(true);
    expect(await fresh.chat(3, { messages: [{ role: 'user', content: 'Hi' }], maxTokens: 400, temperature: 0 }, () => {})).toBe('ready');
  });
});
