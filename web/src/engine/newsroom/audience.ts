// A stylised audience for comparing two headlines of one story (an A/B test
// of the kind newsrooms run). A thousand people see the headline in a feed;
// the model splits them into three groups that react differently and counts,
// for each headline, who opened the story, who learned the news from the
// headline alone, who took away a false claim and who opened the story and
// felt cheated. Like the traffic model of the simulator, it is a teaching
// model: the shares show the direction of each effect (a vague or baited
// headline buys clicks, leaves most readers uninformed and costs trust; a
// headline with a false claim misleads everyone who reads it without opening
// the story; a verdict in the headline costs trust even when the news is there),
// not measured rates. The model is deterministic, so the same two headlines
// always give the same result.

import { checkHeadline, type HeadlineCheck, type HeadlineItem } from './drills';
import { OPINION } from './claims';
import { markRe, norm } from './world';

/** Charged words that turn a headline into a verdict: the opinion words of the style check plus the usual accusations. */
export const CHARGED = [
  OPINION,
  'жадн|обира|обдира|граб|нажива|наглост|наглы|бессовестн|ворую|воры|душат|издевательств|беспредел|произвол|кидают|кинули',
  'greed|fleec|rip(?:s|ping)? off|ripoff|robb|robs|gouge|gouging|shameless|crook|scam|swindl|loot|cash grab',
].join('|');

/** Who sees the headline: share of the thousand, and how likely each group opens a story. */
export const GROUPS = {
  /** People the news concerns (bus passengers for a fare rise): they open a clear headline about them. */
  concerned: { share: 0.3, clear: 0.55, vague: 0.45, bait: 0.5 },
  /** People scrolling past: they rarely open anything, bait and questions tempt them a little. */
  scrolling: { share: 0.6, clear: 0.04, vague: 0.06, bait: 0.14 },
  /** Careful readers: they open a clear headline and skip bait. */
  careful: { share: 0.1, clear: 0.2, vague: 0.08, bait: 0.02 },
} as const;
/** Share of each group that reads the headline to the end at all: people scrolling past mostly do not. */
export const READ = { concerned: 1, scrolling: 0.5, careful: 1 } as const;
export const SEEN = 1000;

export interface AudienceResult {
  check: HeadlineCheck;
  /** The headline states the main point. */
  clear: boolean;
  /** The headline baits: a bait word, a question or a vague promise without the news. */
  baited: boolean;
  /** The charged word that turns the headline into a verdict, such as “greedy”, or null. */
  judged: string | null;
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
  // Report the whole charged word, not the stem the pattern matched.
  const flat = norm(headline);
  const hit = markRe(CHARGED).exec(flat);
  const judged = hit ? (/^[\p{L}-]*/u.exec(flat.slice(hit.index + hit[0].search(/\S/)))?.[0] || hit[0].trim()) : null;
  const clear = !check.missing.length && !check.wrong.length && !check.bait.length && !check.question;
  const baited = check.bait.length > 0 || check.question || check.missing.length > 0;
  const kind = (g: (typeof GROUPS)[keyof typeof GROUPS]) => (check.bait.length || check.question ? g.bait : clear ? g.clear : g.vague);
  let opened = 0;
  let informed = 0;
  let misled = 0;
  for (const name of Object.keys(GROUPS) as (keyof typeof GROUPS)[]) {
    const g = GROUPS[name];
    const seen = SEEN * g.share;
    const open = Math.round(seen * kind(g));
    // Only people who read the headline to the end take anything from it without opening the story.
    const readOnly = Math.max(0, Math.round(seen * READ[name]) - open);
    opened += open;
    informed += open;
    if (clear) informed += readOnly;
    if (check.wrong.length) misled += readOnly;
  }
  // Only a bait or a question headline promises something the story does not give; a vague one promises nothing.
  const cheated = check.bait.length || check.question ? Math.round(opened * 0.6) : 0;
  // Trust: every cheated reader costs a little, every misled reader more, and a verdict in the
  // headline puts off careful readers and everyone who disagrees; a clear, true, neutral headline earns a little.
  const trust = Math.round((clear && !baited && !judged ? 2 : 0) - cheated * 0.05 - misled * 0.03 - (judged ? 12 : 0));
  return { check, clear, baited, judged, opened, informed, misled, cheated, trust };
}
