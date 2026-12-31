// Sources of the traditional models (package P1). `origin.sources` of each
// model names ids from this list; they go into blocks/origami/sources.ts
// when P0's shared list lands. The Gilad Aharoni database marks every one of
// these models "Designer: Traditional"; the Public Paperfolding History
// Project (David Mitchell) gives the earliest known publication.

export interface ModelSource {
  title: string;
  url: string;
}

const pphp = (slug: string, title: string): ModelSource => ({ title: `${title} — Public Paperfolding History Project`, url: `https://www.origamiheaven.com/${slug}.htm` });

export const P1_MODEL_SOURCES: Record<string, ModelSource> = {
  'gilad-traditional': { title: 'Designer: Traditional — Gilad’s Origami Page (origami database)', url: 'https://www.giladorigami.com/origami-database-designer/Traditional' },
  'pphp-cup': pphp('historyofthepapercup', 'The History of the Paper Cup'),
  'pphp-boat-hat': pphp('historyofthepaperboathat', 'The History of the Paper Boat and Hat'),
  'pphp-hat-shirt': pphp('historyofthehatshirt', 'The History of the Hat / Shirt'),
  'pphp-fox-face': pphp('historyofthefoxface', 'The History of the Fox Face'),
  'pphp-house': pphp('historyofthehouse', 'The History of the House'),
  'pphp-sofa': pphp('historyofthesofa', 'The History of the Sofa and Piano'),
  'pphp-cicada': pphp('historyofthekabutobasecicada', 'The History of the Kabuto Base Cicada'),
  'pphp-noshi': pphp('historyofnoshi', 'The History of Noshi'),
  'pphp-kabuto': pphp('historyofthekabuto', 'The History of the Kabuto'),
  'pphp-swan': pphp('historyofthesimpleswan', 'The History of the Simple Swan'),
  'pphp-whale': pphp('historyofthesimplewhale', 'The History of the Simple Whale'),
  'pphp-salt-cellar': pphp('historyofthesaltcellar', 'The History of the Salt Cellar'),
  'pphp-windmill': pphp('historyofthewindmill', 'The History of the Windmill'),
  'pphp-waterbomb': pphp('historyofthewaterbomb', 'The History of the Waterbomb'),
  'pphp-blow-up-bunny': pphp('historyoftheblowupbunny', 'The History of the Blow-up Bunny'),
  'pphp-crane': pphp('historyofthepapercrane', 'The History of the Paper Crane'),
  'pphp-flapping-bird': pphp('historyoftheflappingbird', 'The History of the Flapping Bird'),
  'pphp-pajarita-japan': pphp('historyofthecocottepajaritainjapan', 'The History of the Cocotte / Pajarita in Japan'),
  'es-wiki-pajarita': { title: 'Pajarita (papiroflexia) — Wikipedia, la enciclopedia libre', url: 'https://es.wikipedia.org/wiki/Pajarita_(papiroflexia)' },
  'pphp-yakko-san': pphp('historyofyakkosan', 'The History of Yakko-san'),
  'pphp-suit-of-clothes': pphp('historyofthesuitofclothes', 'The History of the Suit of Clothes'),
  'pphp-double-boat': pphp('historyofthedoubleboat', 'The History of the Double Boat'),
  'pphp-steamship': pphp('historyofthesteamship', 'The History of the Steamship'),
  'pphp-trick-boat': pphp('historyboatwithsail', 'The History of the Boat with a Sail (trick boat)'),
  'pphp-blow-up-goldfish': pphp('historyoftheblowupgoldfish', 'The History of the Blow-up Goldfish'),
  'pphp-lotus': pphp('historyofthelotus', 'The History of the Lotus'),
  'pphp-lily': pphp('historyofthelily', 'The History of the Lily and Iris'),
  'origami-me-frog': { title: 'Traditional Origami Frog — origami.me (step-by-step diagram)', url: 'https://origami.me/traditional-frog' },
  'pphp-connected-cranes': pphp('historyofconnectedcranedesigns', 'Connected Crane Designs'),
  'kuwana-challenge': { title: 'Hanamiguruma, step by step — Kuwana no Senbazuru preservation society', url: 'https://kuwananosenbazuru.com/challenge/index.html' },
  'met-senbazuru-1797': { title: 'A Thousand Cranes and How to Fold Them (Senbazuru orikata), Kyoto, 1797 — The Metropolitan Museum of Art, 2013.824', url: 'https://www.metmuseum.org/art/collection/search/78714' },
  'kuwana-gallery': { title: 'Gallery of the 49 models — Kuwana no Senbazuru preservation society', url: 'http://kuwananosenbazuru.com/gallery/index.html' },
  'kuwana-city': { title: 'Kuwana no Senbazuru — Kuwana City', url: 'https://www.city.kuwana.lg.jp/brand/bunka/rekishibunkazai/24-11179-234-642.html' },
  'wiki-noshi': { title: 'Noshi — Wikipedia', url: 'https://en.wikipedia.org/wiki/Noshi' },
  'wiki-orizuru': { title: 'Orizuru — Wikipedia', url: 'https://en.wikipedia.org/wiki/Orizuru' },
  'pphp-paper-boats': pphp('historyofpaperboats', 'The History of Paper Boats'),
  'weaver-1893': { title: 'Emily A. Weaver, Paper and Scissors in the Schoolroom, Milton Bradley, 1893, ch. I, p. 8 — Internet Archive', url: 'https://archive.org/details/paperscissorsins00weav/page/8/' },
};
