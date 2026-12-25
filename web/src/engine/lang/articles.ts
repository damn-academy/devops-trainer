// Article slips (module 9 of English B1, "Articles in depth"), the ones
// Russian speakers make most often, since Russian has no articles:
//   a singular countable noun with no article at all ("I have question",
//     "near station", "he is very friendly person", "Kitchen is on the
//     left"): one thing the listener does not know yet takes a or an, one
//     the listener knows takes the;
//   a or an before an uncountable noun ("an advice", "a good news", "an
//     information"): uncountable nouns take no a;
//   the with something in general ("The life is strange", "I love the
//     nature", "play the football"): things in general take no article;
//   the in the set phrases of places, transport and meals ("go to the bed",
//     "I go to the work", "by the bus", "have the breakfast"): these phrases
//     have no article when you use the place for what it is for.
// Every false alarm costs a learner a right answer (a slip zeroes a written
// task), so each pattern names its nouns and the words that may follow them,
// and skips the frames where the same words are correct English: a noun used
// as a modifier ("near station road" is not read, "bike park" is not "bike"),
// a relative clause after a meal ("the lunch that we had"), a place followed
// by of ("at the home of a friend"), American "in the hospital".

import { normalise, replyText } from './grade';

export interface ArticleSlip { kind: 'articleMissing' | 'articleUncount' | 'articleGeneral' | 'articleFixed'; phrase: string }

/** Singular countable nouns a B1 text about work and home uses often, which never stand alone. Nouns of set phrases (school, work, home, bed, hospital, town, lunch) are not here. */
const COUNT: string[] = ['station', 'building', 'kitchen', 'desk', 'laptop', 'phone', 'question', 'problem', 'idea', 'meeting', 'email', 'message', 'ticket', 'umbrella', 'bag', 'key', 'printer', 'computer', 'window', 'door', 'table', 'chair', 'sandwich', 'dog', 'cat', 'flat', 'house', 'job', 'friend', 'colleague', 'shop', 'café', 'cafe', 'restaurant', 'hotel', 'airport', 'office', 'report', 'list', 'mistake', 'appointment', 'person', 'man', 'woman', 'child', 'photo', 'letter', 'parcel', 'box', 'bottle', 'apple', 'film', 'book', 'song', 'lamp', 'projector', 'coat', 'jacket', 'camera', 'supermarket', 'cinema', 'museum', 'bank', 'library', 'gym', 'pharmacy', 'teacher', 'engineer', 'doctor', 'nurse', 'designer', 'developer', 'student', 'lawyer', 'accountant', 'waiter', 'journalist', 'architect', 'pilot', 'driver', 'manager', 'receptionist', 'cook', 'neighbour', 'neighbor', 'flatmate', 'brother', 'sister', 'party', 'car', 'bike', 'taxi', 'park', 'lift', 'garden', 'playground', 'comic', 'accident', 'suggestion', 'answer', 'plan', 'reason', 'decision', 'choice'];
/** Nouns that are also verbs after to: "to book", "to plan", "to park". After to only places are read. */
/** Things and places that "in", "on" and "at" put something in: "in fridge", "on desk", "in park". Office, table and set-phrase nouns are left out (in office, at table, in town). */
const IN_PLACES = ['fridge', 'kitchen', 'park', 'bus', 'train', 'plane', 'building', 'station', 'bag', 'box', 'drawer', 'cupboard', 'garden', 'car', 'desk', 'shop', 'café', 'cafe', 'restaurant', 'hotel', 'airport', 'supermarket', 'library', 'gym', 'meeting', 'bathroom', 'playground'];
const PLACES: string[] = ['station', 'building', 'room', 'kitchen', 'shop', 'café', 'cafe', 'restaurant', 'hotel', 'airport', 'office', 'supermarket', 'cinema', 'museum', 'bank', 'library', 'gym', 'pharmacy', 'flat', 'house', 'garden', 'playground'];
/** Uncountable nouns that a or an never goes before. */
const UNCOUNT: string[] = ['advice', 'information', 'news', 'furniture', 'luggage', 'baggage', 'homework', 'equipment', 'weather', 'progress', 'knowledge', 'accommodation', 'software', 'feedback', 'research', 'traffic', 'bread', 'music', 'money', 'luck', 'rubbish', 'scenery'];
/** Adjectives and adverbs that may stand between the missing article and its noun: "a very friendly person". */
const MOD = String.raw`(?:(?:very|really|quite|so|too|rather|pretty|good|new|old|big|small|great|nice|bad|quick|short|long|little|huge|tiny|strange|important|interesting|beautiful|red|blue|black|white|green|grey|yellow|friendly|useful|serious|terrible|wonderful|lovely|busy|cheap|expensive|empty|full|large|young|kind|funny|clever|easy|difficult|hard|simple|real|perfect|excellent|awful|brilliant|famous|local|modern|nearby|second|first|third|different|special|quiet|noisy|warm|cold|hot|wet|dry|broken|own|fantastic|amazing|horrible|tidy|messy|comfortable|small|bright|dark|light|heavy)\s+){0,2}`;
/** What may follow a noun that stands on its own, so that a noun used as a modifier ("bike park", "station road") is not read. */
const FOLLOW = String.raw`(?=\s*(?:[.,!?;:)]|$)|\s+(?:and|but|or|so|because|with|for|in|on|at|near|behind|next|from|to|that|which|who|when|where|if|today|tomorrow|yesterday|now|here|there|again|too|please|this|every|last|i|you|he|she|we|they|it|is|was|are|were|has|had|have|will|would|can|could|should|must|might|isn't|wasn't|about|by|like|than|as|before|after|until|since|then|yet|already|tonight|soon|later|first|instead|nearby|downstairs|upstairs|outside|inside|opposite)\b)`;
/** Words after which a singular countable noun needs its article: verbs of having, seeing and being, and prepositions of place. */
const TRIGGER = String.raw`(?:is|was|am|it's|that's|there's|he's|she's|what's|here's|have|has|had|got|need|needs|needed|want|wants|wanted|buy|bought|saw|see|found|find|lost|ordered|booked|met|rent|rented|bring|brought|take|took|carry|with|near|behind|into|opposite|outside|inside|under|next to|in front of)`;
const words = (list: string[]) => list.join('|');

/** The sentences of a reply, each with its final mark kept, lower case, curly quotes straight. */
function sentences(reply: string): string[] {
  return (reply.match(/[^.!?;:]+[.!?;:]*/g) ?? []).map((s) => ` ${normalise(s)} `);
}

const clean = (s: string) => replyText(s).replace(/\s+/g, ' ').trim();

export function articleSlip(reply: string): ArticleSlip | null {
  // Words in quotes are someone else's (or the word being discussed): only the learner's own sentence is checked.
  // A dash typed for "no article" in a gap is nothing at all.
  const own = reply.replace(/["“«][^"”»]*["”»]/g, ' ').replace(/(^|\s)[–—-](?=\s|$)/g, ' ');
  for (const st of sentences(own)) {
    // "an advice", "a good news", "an information": uncountable nouns take no a or an. "A piece of advice" has piece as its noun.
    // "In bed with cold", "I have cold": the illness is a countable noun, a cold. "Cold water", "it is cold" are other words.
    const cold = st.match(/\b(?:with|have|has|had|got)\s+(?:bad\s+|heavy\s+|terrible\s+)?cold(?=\s*(?:[.,!?;:]|$)|\s+(?:and|but|so|because|today|now|again|this|last)\b)/);
    if (cold) return { kind: 'articleMissing', phrase: clean(cold[0]) };
    const un = st.match(new RegExp(String.raw`\b(?:a|an)\s+${MOD}(?:${words(UNCOUNT)})${FOLLOW}`));
    if (un) return { kind: 'articleUncount', phrase: clean(un[0]) };
    // "Go to the bed", "I go to the work", "by the bus", "have the breakfast": the set phrases of places, transport and meals.
    // Every such phrase of the sentence is named, so "by the bus" does not hide "by the car" after it.
    const fixed = [
      /\b(?:go|goes|went|going|gone|come|comes|came|coming|get|gets|got|getting)(?:\s+back)?\s+to\s+the\s+(?:bed|work|home)(?=\s*(?:[.,!?;:]|$)|\s+(?:but|at|by|on|in|early|late|now|today|tonight|after|before|until|so|because|again|for|with|every|last|next|this|tomorrow|yesterday|then)\b)/g,
      /\b(?:at|from)\s+the\s+(?:work|home)(?=\s*(?:[.,!?;:]|$)|\s+(?:and|but|today|every|on|in|at|until|so|because|now|yet|all|late|early|again|tonight)\b)/g,
      /(?<=\b(?:go|goes|went|going|come|comes|came|travel|travels|travelled|traveled|get|gets|got)\s+(?:\w+\s+){0,2}?)by\s+the\s+(?:bus|train|car|bike|taxi|plane|tram|underground|metro)(?=\s*(?:[.,!?;:]|$)|\s+(?:and|but|because|to|every|in|on|at|from|so|today|now)\b)/g,
      /\b(?:have|has|had|having|eat|eats|ate|eating)\s+the\s+(?:breakfast|lunch|dinner|supper)(?=\s*(?:[.,!?;:]|$)|\s+(?:together|every|early|late|today|now|so|because)\b|\s+at\s+(?:one|two|twelve|noon|\d))/g,
      /\b(?:play|plays|played|playing)\s+the\s+(?:football|tennis|chess|basketball|volleyball|golf|hockey|cricket|rugby)\b/g,
    ].flatMap((re) => [...st.matchAll(re)]).sort((a, b) => (a.index ?? 0) - (b.index ?? 0)).map((m) => clean(m[0]));
    if (fixed.length) return { kind: 'articleFixed', phrase: [...new Set(fixed)].join(' … ') };
    // "The life is strange", "I love the nature": things in general take no article. "The nature of the job" is specific.
    const general = st.match(/^\s*the\s+(?:life|nature|society|happiness|love)\s+(?:is|are|was|can|has|makes|gives|changes|goes)\b/)
      ?? st.match(/\bthe\s+nature(?=\s*(?:[.,!?;:]|$)|\s+(?:and|but|is|was|are|so|because|very|too|more|a\s+lot)\b)/);
    if (general) return { kind: 'articleGeneral', phrase: clean(general[0]) };
    // "Kitchen is on the left": a sentence that starts with a singular countable noun and its verb.
    const start = st.match(new RegExp(String.raw`^\s*(?:${words(COUNT.filter((w) => !['man', 'woman', 'child', 'park', 'email', 'choice'].includes(w)))})\s+(?:is|was|has|will|can|isn't|wasn't|doesn't|didn't|needs|looks|works|opens|closes|starts|gave|said|told|asked|sent|called|came|went|broke)\b`));
    if (start) return { kind: 'articleMissing', phrase: clean(start[0]) };
    // "I have question", "near station", "he is very friendly person": one countable thing with no article.
    const missing = st.match(new RegExp(String.raw`\b${TRIGGER}\s+(?!not\b|no\b|never\b)${MOD}(?:${words(COUNT)})${FOLLOW}`));
    if (missing && !/\b(?:to)\s*$/.test(missing[0])) return { kind: 'articleMissing', phrase: clean(missing[0]) };
    // "Close window", "open door": a thing you open or close, with no article. "An open door" and "a close friend" are adjectives.
    const openClose = st.match(new RegExp(String.raw`(?<!\b(?:a|an|the|very|so|too|my|our|your|his|her|their|its)\s+)\b(?:close|shut|open)\s+(?:window|door|box|laptop|bag|file|drawer|cupboard|fridge)${FOLLOW}`));
    if (openClose) return { kind: 'articleMissing', phrase: clean(openClose[0]) };
    const inPlace = st.match(new RegExp(String.raw`\b(?:in|on|at)\s+${MOD}(?:${words(IN_PLACES)})${FOLLOW}`));
    if (inPlace) return { kind: 'articleMissing', phrase: clean(inPlace[0]) };
    const toPlace = st.match(new RegExp(String.raw`\b(?:go|goes|went|going|come|comes|came|walk|walked|drive|drove|run|ran|get|got|move|moved|way)\s+to\s+${MOD}(?:${words(PLACES)})${FOLLOW}`));
    if (toPlace) return { kind: 'articleMissing', phrase: clean(toPlace[0]) };
  }
  return null;
}
