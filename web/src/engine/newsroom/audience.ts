// A stylised audience for comparing two headlines of one story (an A/B test
// of the kind newsrooms run). A thousand people see the headline in a feed;
// the model splits them into three groups that react differently and counts,
// for each headline, who opened the story, who learned the news from the
// headline alone, who took away a false claim and who opened the story and
// felt cheated. Like the traffic model of the simulator, it is a teaching
// model: the shares show the direction of each effect (a vague or baited
// headline buys clicks, leaves most readers uninformed and costs trust; a
// headline with a false claim misleads everyone who does not open the story),
// not measured rates. The model is deterministic, so the same two headlines
// always give the same result.

import { checkHeadline, type HeadlineCheck, type HeadlineItem } from './drills';

/** Who sees the headline: share of the thousand, and how likely each group opens a story. */
export const GROUPS = {
  /** People the news concerns (bus passengers for a fare rise): they open a clear headline about them. */
  concerned: { share: 0.3, clear: 0.55, vague: 0.45, bait: 0.5 },
  /** People scrolling past: they rarely open anything, bait and questions tempt them a little. */
  scrolling: { share: 0.6, clear: 0.04, vague: 0.06, bait: 0.14 },
  /** Careful readers: they open a clear headline and skip bait. */
  careful: { share: 0.1, clear: 0.2, vague: 0.08, bait: 0.02 },
} as const;
export const SEEN = 1000;

export interface AudienceResult {
  check: HeadlineCheck;
  /** The headline states the main point. */
  clear: boolean;
  /** The headline baits: a bait word, a question or a vague promise without the news. */
  baited: boolean;
  /** Readers who opened the story. */
  opened: number;
  /** Readers who know the main point afterwards: everyone who opened, plus those who read a clear headline and scrolled on. */
  informed: number;
  /** Readers who did not open the story and took away a false claim from the headline. */
  misled: number;
  /** Readers who opened the story and found less than the headline promised. */
  cheated: number;
  /** Change of trust in the site, in points per thousand readers (negative is a loss). */
  trust: number;
}

/** How a thousand people react to one headline of the story. */
export function audience(item: HeadlineItem, headline: string): AudienceResult {
  const check = checkHeadline(item, headline);
  const clear = !check.missing.length && !check.wrong.length && !check.bait.length && !check.question;
  const baited = check.bait.length > 0 || check.question || check.missing.length > 0;
  const kind = (g: (typeof GROUPS)[keyof typeof GROUPS]) => (check.bait.length || check.question ? g.bait : clear ? g.clear : g.vague);
  let opened = 0;
  let informed = 0;
  let misled = 0;
  for (const g of Object.values(GROUPS)) {
    const seen = SEEN * g.share;
    const open = Math.round(seen * kind(g));
    opened += open;
    informed += open;
    if (clear) informed += Math.round(seen) - open;
    if (check.wrong.length) misled += Math.round(seen) - open;
  }
  const cheated = baited ? Math.round(opened * (check.bait.length || check.question ? 0.6 : 0.3)) : 0;
  // Trust: every cheated reader costs a little, every misled reader more; a clear, true headline earns a little.
  const trust = Math.round((clear && !baited ? 2 : 0) - cheated * 0.05 - misled * 0.03);
  return { check, clear, baited, opened, informed, misled, cheated, trust };
}
