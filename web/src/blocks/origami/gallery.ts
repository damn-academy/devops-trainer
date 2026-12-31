// Character gallery of the origami course (package P11): twenty original characters, each in two or three versions.
// Generated from the character files by arts/origami/build/p11-sim/gen-gallery.py; edit the character files, not this list.
import { bi, type Bi } from '../../core/i18n';
import type { ModelDef } from '../../engine/fold/types';
import { eclipseKnight, eclipseKnightGallery } from './models/characters/eclipse-knight';
import { fatherFrost, fatherFrostGallery } from './models/characters/father-frost';
import { santa, santaGallery } from './models/characters/santa';
import { snowman, snowmanGallery } from './models/characters/snowman';
import { ghost, ghostGallery } from './models/characters/ghost';
import { bandagedAnkhet, bandagedAnkhetGallery } from './models/characters/bandaged-ankhet';
import { bastionTitan, bastionTitanGallery } from './models/characters/bastion-titan';
import { captainSoot, captainSootGallery } from './models/characters/captain-soot';
import { christmasElf, christmasElfGallery } from './models/characters/christmas-elf';
import { cinderDragon, cinderDragonGallery } from './models/characters/cinder-dragon';
import { duskCatNinja, duskCatNinjaGallery } from './models/characters/dusk-cat-ninja';
import { jarlTorvind, jarlTorvindGallery } from './models/characters/jarl-torvind';
import { lyraAstronaut, lyraAstronautGallery } from './models/characters/lyra-astronaut';
import { moonglintUnicorn, moonglintUnicornGallery } from './models/characters/moonglint-unicorn';
import { pebbleDinosaur, pebbleDinosaurGallery } from './models/characters/pebble-dinosaur';
import { pipDroid, pipDroidGallery } from './models/characters/pip-droid';
import { princessIrlana, princessIrlanaGallery } from './models/characters/princess-irlana';
import { stargazerFalko, stargazerFalkoGallery } from './models/characters/stargazer-falko';
import { tetsuSamurai, tetsuSamuraiGallery } from './models/characters/tetsu-samurai';
import { violetComet, violetCometGallery } from './models/characters/violet-comet';

/** One character: its name, the archetype it plays on, what makes it recognisable and why it is not a protected character. */
export type GalleryCard = { slug: string; name: Bi; archetype: Bi; recognisedBy: Bi; rightsCheck: Bi; models: string[] };

export const galleryTitle = bi('Галерея персонажей', 'Character gallery');

export const galleryIntro = bi(
  'Здесь собраны двадцать персонажей, придуманных для курса: рыцарь, дроид, дракон, Дед Мороз и другие узнаваемые образы с собственными именами. У каждого две или три версии разной сложности: простую можно сложить за несколько минут сразу после первых уроков, а старшая потребует обратных складок и аккуратной работы с цветом бумаги. Каждая версия прошла проверку складываемости, так что любая схема из галереи действительно складывается в то, что нарисовано.',
  'This gallery collects twenty characters designed for the course: a knight, a droid, a dragon, Father Frost and other recognisable figures, each with a name of its own. Every character comes in two or three versions of different difficulty: the simple one takes a few minutes right after the first lessons, while the advanced one needs reverse folds and careful work with the colours of the paper. Every version passed the folding test, so each diagram in the gallery really folds into what it shows.',
);

export const galleryCards: GalleryCard[] = [
  eclipseKnightGallery,
  fatherFrostGallery,
  santaGallery,
  snowmanGallery,
  ghostGallery,
  bandagedAnkhetGallery,
  bastionTitanGallery,
  captainSootGallery,
  christmasElfGallery,
  cinderDragonGallery,
  duskCatNinjaGallery,
  jarlTorvindGallery,
  lyraAstronautGallery,
  moonglintUnicornGallery,
  pebbleDinosaurGallery,
  pipDroidGallery,
  princessIrlanaGallery,
  stargazerFalkoGallery,
  tetsuSamuraiGallery,
  violetCometGallery,
];

/** Main models of the characters; their other versions are in `alternatives`. */
export const characterModels: ModelDef[] = [
  eclipseKnight,
  fatherFrost,
  santa,
  snowman,
  ghost,
  bandagedAnkhet,
  bastionTitan,
  captainSoot,
  christmasElf,
  cinderDragon,
  duskCatNinja,
  jarlTorvind,
  lyraAstronaut,
  moonglintUnicorn,
  pebbleDinosaur,
  pipDroid,
  princessIrlana,
  stargazerFalko,
  tetsuSamurai,
  violetComet,
];
