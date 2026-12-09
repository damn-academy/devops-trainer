// audio: playback and recording for language lessons. It registers the lesson
// widget `audio.player` (props: `{ course, clip, transcript?, speakers? }`,
// a clip rendered by web/scripts/tts/render.py). The player, the recorder
// and the signal processing load only when a widget mounts; the trainers of
// engine/lang import them directly.

import { defineModule } from '../../core/define';
import type { Mounted, WidgetCtx } from '../../core/types';
import { lazyWidget } from '../v86/lazy';
import type { PlayerOptions } from './player';

export default defineModule({
  widgets: [
    lazyWidget('audio.player', async () => {
      const { mountPlayer } = await import('./player');
      return (el: HTMLElement, props: unknown, ctx: WidgetCtx): Mounted => mountPlayer(el, { ...(props as PlayerOptions), onEnded: () => ctx.complete() });
    }),
  ],
});
