// The texts of the course page (plan §1–§3): the course's entry in the
// platform catalogue (core/products.ts takes it from here) and the block's
// summary, levels and hours for blocks/origami/index.ts (request R-P14-5).

import { bi, type Bi } from '../../../core/i18n';
import type { Level } from '../../../core/types';

export const ORIGAMI_TITLE = bi('Оригами: от первой складки до собственных моделей', 'Origami: from the first fold to your own models');

export const ORIGAMI_CARD = bi(
  'Журавль, звёзды и шары из модулей, тесселяции, математика складок и свои модели. Каждую модель можно смотреть в 3D по шагам, а в каталоге больше трёхсот моделей.',
  'Cranes, stars and modular balls, tessellations, the mathematics of creases and models of your own. Every model can be watched folding step by step in 3D, and the catalogue holds over three hundred models.',
);

export const ORIGAMI_SUMMARY = bi(
  'Курс ведёт от первой складки долиной до моделей, которые вы придумаете и начертите сами. Вы научитесь читать схемы в стандартной нотации, складывать базовые формы и все основные приёмы, собирать модульные звёзды и шары, складывать тесселяции и криволинейные складки, а затем поймёте, почему одни узоры складываются, а другие нет, научитесь строить складыванием точки и углы и проектировать модели по дереву. Каждая модель курса показана в трёх видах: схема, пошаговая сборка в 3D с кнопкой «Дальше» и самопроверка после шага.',
  'The course leads from the first valley fold to models you design and draw yourself. You learn to read diagrams in the standard notation, fold the bases and all the main techniques, assemble modular stars and balls, fold tessellations and curved creases, and then understand why some patterns fold and others do not, construct points and angles by folding and design models from a tree. Every model of the course comes in three views: the diagram, the step-by-step fold in 3D with a «Next» button, and a self-check after each step.',
);

export const ORIGAMI_SUBTITLE = bi(
  'Для взрослых, которые ни разу не складывали ничего сложнее самолётика, и для тех, кто складывает по схемам и хочет понять, как придумывают модели. Понадобятся лист бумаги и школьная геометрия. Курс можно проходить по порядку, а можно открыть [каталог моделей](/ru/origami/models) и сложить любую модель сразу: её страница покажет, какие уроки для неё нужны. Курс проходят для удовольствия, без экзаменов и оценок, поэтому если вы уже складываете по схемам, начните с любого модуля, который вам интересен. Курс разбит на шесть частей, и в конце вы проектируете и складываете собственную модель.',
  'For adults who have never folded anything harder than a paper plane, and for those who fold from diagrams and want to understand how models are designed. You need a sheet of paper and school geometry. Take the course in order, or open the [model catalogue](/en/origami/models) and fold any model straight away: its page shows which lessons it needs. The course is taken for pleasure, with no exams and no grades, so if you already fold from diagrams, start with any module that interests you. The course has six parts, and at the end you design and fold a model of your own.',
);

export const ORIGAMI_LEVELS: Record<Level, Bi> = {
  beginner: bi('Никогда не складывали по схемам', 'You have never folded from diagrams'),
  intermediate: bi('Складываете журавля и простые модели по схемам', 'You fold a crane and simple models from diagrams'),
  experienced: bi('Складываете сложные модели и знаете утапливание', 'You fold complex models and know sink folds'),
};

/** Hours by level (plan §1 and §5: 121 hours with the final project for a beginner). */
export const ORIGAMI_HOURS: Record<Level, number> = { beginner: 121, intermediate: 70, experienced: 40 };

export const ORIGAMI_BLOCK_TEXT = { title: ORIGAMI_TITLE, summary: ORIGAMI_SUMMARY, levels: ORIGAMI_LEVELS, hours: ORIGAMI_HOURS };
