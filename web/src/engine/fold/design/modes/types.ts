// What a mode of fold.design receives and returns.

import type { DesignFact, DesignProps, DesignTask } from '../types';

export interface ModeCtx {
  host: HTMLElement;
  props: DesignProps;
  task?: DesignTask;
  /** The mode reports the state of its goal whenever it changes. */
  report(r: DesignFact): void;
}

export interface ModeApi {
  dispose(): void;
  describe(): string;
}
