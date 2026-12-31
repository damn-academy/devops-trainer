// Sources of modules 5–7 and of the boxes and action models. The fold test
// and the model pages collect every record exported by blocks/origami/**/sources.ts,
// so the lesson source maps are re-exported here next to the model sources.

import type { SourceLink } from '../../../core/types';

export { S3 } from './shared';
export { S6 } from '../m06/shared-extra';
export { S7 } from '../m07/shared-extra';

const pphp = (title: string, page: string): SourceLink => ({
  title: `David Mitchell, Public Paperfolding History Project: ${title}`,
  url: `https://www.origamiheaven.com/${page}.htm`,
});
const gilad = (query: string, title: string): SourceLink => ({
  title: `Gilad Aharoni, Gilad's Origami Database: ${title}`,
  url: `https://www.giladorigami.com/oridb.php?dbq=${query}`,
});

/** Sources the boxes and action models name in origin.sources. */
export const P3_MODEL_SOURCES: Record<string, SourceLink> = {
  'pphp-flapping-bird': pphp('The Flapping Bird', 'historyoftheflappingbird'),
  'pphp-windmill': pphp('The Windmill', 'historyofthewindmill'),
  'pphp-salt-cellar': pphp('The Salt Cellar/Pepperpot', 'historyofthesaltcellar'),
  'pphp-banger': pphp('The Paper Banger', 'historyofthepaperbanger'),
  'pphp-jumping-frog': pphp('The Jumping Frog', 'historyofthejumpingfrog'),
  'gilad-masu': gilad('Masu+Traditional', 'Masu box, Traditional'),
  'gilad-masu-lid': gilad('Masu+lid+Traditional', 'Masu box with divider and lid, Traditional'),
  'gilad-sanbo': gilad('Sanbo+Traditional', 'Sanbo, Traditional'),
  'gilad-star-box': gilad('Star+box+Traditional', 'Star box, Traditional'),
  'gilad-tato': gilad('Tato+Traditional', 'Pinwheel tato, Traditional'),
  'gilad-envelope': gilad('Envelope+Traditional', 'Envelope, Traditional'),
  'gilad-talking-crow': gilad('Talking+crow', 'Talking crow, Makoto Yamaguchi'),
};
