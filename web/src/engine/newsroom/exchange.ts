// One request to the learner's AI, in either mode: streamed through the
// platform's AI service on the learner's own key, or copied into any chat and
// pasted back ("relay mode"). Both modes hand the same text to the engine, so
// grading does not depend on how the answer arrived.

import { copyText, h } from '../../core/dom';
import { ai, type AiService } from '../ai/service';
import { S, tx } from './strings';

export type ExchangeAi = Pick<AiService, 'status' | 'stream'>;

export interface Exchange {
  el: HTMLElement;
  dispose(): void;
}

export function exchange(prompt: string, onAnswer: (text: string) => void, service: ExchangeAi = ai(), maxTokens = 1200): Exchange {
  let request: ReturnType<ExchangeAi['stream']> | undefined;
  const status = h('p.nr-status', { role: 'status', 'aria-live': 'polite' });
  const live = h('pre.nr-live');
  live.hidden = true;
  const askAi = h('button.btn', { type: 'button' }, tx(S.askAi)) as HTMLButtonElement;
  askAi.hidden = !service.status.configured;
  askAi.onclick = () => {
    askAi.disabled = true;
    live.hidden = false;
    live.textContent = '';
    status.textContent = '';
    request = service.stream({ messages: [{ role: 'user', content: prompt }], maxTokens, temperature: 0.7 }, (d) => {
      live.textContent += d;
    });
    request.done.then(
      (text) => {
        request = undefined;
        onAnswer(text);
      },
      () => {
        request = undefined;
        askAi.disabled = false;
        status.textContent = tx(S.aiError);
      },
    );
  };
  const pre = h('pre.nr-prompt', {}, prompt);
  const copy = h('button.btn', { type: 'button' }, tx(S.copy)) as HTMLButtonElement;
  copy.onclick = () => {
    void copyText(prompt).then((ok) => {
      status.textContent = ok ? tx(S.copied) : '';
    });
  };
  const paste = h('textarea.nr-paste', { rows: 6, 'aria-label': tx(S.paste) }) as HTMLTextAreaElement;
  const accept = h('button.btn', { type: 'button' }, tx(S.accept)) as HTMLButtonElement;
  accept.onclick = () => {
    if (paste.value.trim()) onAnswer(paste.value);
  };
  const relay = h('details.nr-relay', { open: !service.status.configured }, h('summary', {}, tx(S.relay)), h('div.nr-row', {}, copy), h('details.nr-request', {}, h('summary', {}, tx(S.showRequest)), pre), h('label', {}, tx(S.paste), paste), accept);
  const el = h('div.nr-exchange', {}, h('p', {}, h('strong', {}, tx(S.pending))), askAi, live, relay, status);
  return {
    el,
    dispose() {
      request?.abort();
      el.remove();
    },
  };
}
