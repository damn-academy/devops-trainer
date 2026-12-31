// Sources of modules 1–2 and of the traditional models (package P1), from
// section 14 of the course plan. Every factual claim of a lesson cites one
// of these in the lesson's `sources`.

import type { SourceLink, Sources } from '../../../core/types';

export const S1 = {
  yrSystem: { title: 'Yoshizawa–Randlett system — Wikipedia', url: 'https://en.wikipedia.org/wiki/Yoshizawa%E2%80%93Randlett_system' },
  yoshizawa: { title: 'Akira Yoshizawa — Wikipedia', url: 'https://en.wikipedia.org/wiki/Akira_Yoshizawa' },
  historyOrigami: { title: 'History of origami — Wikipedia', url: 'https://en.wikipedia.org/wiki/History_of_origami' },
  senbazuruMet: { title: 'Hiden senbazuru orikata (The Secret of One Thousand Cranes Origami), 1797 — The Metropolitan Museum of Art', url: 'https://www.metmuseum.org/art/collection/search/78714' },
  senbazuruCommons: { title: 'Category:Hiden Senbazuru Orikata — Wikimedia Commons', url: 'https://commons.wikimedia.org/wiki/Category:Hiden_Senbazuru_Orikata' },
  senbazuruPphp: { title: 'Hiden Senbazuru Orikata — Public Paperfolding History Project (David Lister, John Smith)', url: 'https://origamiheaven.com/historysenbazuruorikata.htm' },
  gilad: { title: 'Gilad’s Origami Page — origami database', url: 'https://www.giladorigami.com' },
  giladTraditional: { title: 'Traditional models — Gilad’s Origami Page', url: 'https://www.giladorigami.com/origami-database-designer/Traditional' },
  mathFolding: { title: 'Mathematics of paper folding — Wikipedia', url: 'https://en.wikipedia.org/wiki/Mathematics_of_paper_folding' },
  huzitaAxioms: { title: 'Huzita–Hatori axioms — Wikipedia', url: 'https://en.wikipedia.org/wiki/Huzita%E2%80%93Hatori_axioms' },
  langAxioms: { title: 'Robert J. Lang, Huzita–Justin axioms', url: 'https://langorigami.com/article/huzita-justin-axioms/' },
  langCopyright: { title: 'Robert J. Lang, Copyright', url: 'https://langorigami.com/copyright/' },
  origamiSim: { title: 'Origami Simulator (Amanda Ghassaei)', url: 'https://origamisimulator.org' },
  maekawa: { title: 'Maekawa’s theorem — Wikipedia', url: 'https://en.wikipedia.org/wiki/Maekawa%27s_theorem' },
  ruOrigami: { title: 'Оригами — Википедия', url: 'https://ru.wikipedia.org/wiki/%D0%9E%D1%80%D0%B8%D0%B3%D0%B0%D0%BC%D0%B8' },
  ruYoshizawa: { title: 'Ёсидзава, Акира — Википедия', url: 'https://ru.wikipedia.org/wiki/%D0%81%D1%81%D0%B8%D0%B4%D0%B7%D0%B0%D0%B2%D0%B0,_%D0%90%D0%BA%D0%B8%D1%80%D0%B0' },
  pphpWaterbomb: { title: 'The History of the Waterbomb — Public Paperfolding History Project', url: 'https://www.origamiheaven.com/historyofthewaterbomb.htm' },
  pphpCrane: { title: 'The History of the Paper Crane — Public Paperfolding History Project', url: 'https://www.origamiheaven.com/historyofthepapercrane.htm' },
  pphpFlappingBird: { title: 'The History of the Flapping Bird — Public Paperfolding History Project', url: 'https://www.origamiheaven.com/historyoftheflappingbird.htm' },
  pphpLily: { title: 'The History of the Lily and Iris — Public Paperfolding History Project', url: 'https://www.origamiheaven.com/historyofthelily.htm' },
  pphpSwan: { title: 'The History of the Simple Swan — Public Paperfolding History Project', url: 'https://www.origamiheaven.com/historyofthesimpleswan.htm' },
  pphpWhale: { title: 'The History of the Simple Whale — Public Paperfolding History Project', url: 'https://www.origamiheaven.com/historyofthesimplewhale.htm' },
  pphpCup: { title: 'The History of the Paper Cup — Public Paperfolding History Project', url: 'https://www.origamiheaven.com/historyofthepapercup.htm' },
  pphpBoatHat: { title: 'The History of the Paper Boat and Hat — Public Paperfolding History Project', url: 'https://www.origamiheaven.com/historyofthepaperboathat.htm' },
  pphpFoxFace: { title: 'The History of the Fox Face — Public Paperfolding History Project', url: 'https://www.origamiheaven.com/historyofthefoxface.htm' },
  pphpConnectedCranes: { title: 'Connected crane designs — Public Paperfolding History Project', url: 'https://www.origamiheaven.com/historyofconnectedcranedesigns.htm' },
  orizuru: { title: 'Orizuru — Wikipedia', url: 'https://en.wikipedia.org/wiki/Orizuru' },
  kuwanaHanami: { title: '桑名の千羽鶴 — 挑戦してみよう（花見車）', url: 'https://kuwananosenbazuru.com/challenge/index.html' },
  kuwanaCity: { title: 'Kuwana no Senbazuru — City of Kuwana', url: 'https://www.city.kuwana.lg.jp/brand/bunka/rekishibunkazai/24-11179-234-642.html' },
} satisfies Record<string, SourceLink>;

export const src = (en: SourceLink[], ru: SourceLink[] = []): Sources => ({ en, ru: ru.length ? ru : en });
