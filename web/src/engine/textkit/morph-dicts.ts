// URLs of the Az.js dictionary files, emitted by Vite as hashed assets. This
// module is imported only by loadMorph(), so the files stay out of the app
// shell until a trainer needs a dictionary.

import grammemes from 'az/dicts/grammemes.json?url';
import gramtabExt from 'az/dicts/gramtab-opencorpora-ext.json?url';
import gramtabInt from 'az/dicts/gramtab-opencorpora-int.json?url';
import probs from 'az/dicts/p_t_given_w.intdawg?url';
import paradigms from 'az/dicts/paradigms.array?url';
import pred0 from 'az/dicts/prediction-suffixes-0.dawg?url';
import pred1 from 'az/dicts/prediction-suffixes-1.dawg?url';
import pred2 from 'az/dicts/prediction-suffixes-2.dawg?url';
import suffixes from 'az/dicts/suffixes.json?url';
import words from 'az/dicts/words.dawg?url';

export const DICT_URLS: Record<string, string> = {
  'grammemes.json': grammemes,
  'gramtab-opencorpora-ext.json': gramtabExt,
  'gramtab-opencorpora-int.json': gramtabInt,
  'p_t_given_w.intdawg': probs,
  'paradigms.array': paradigms,
  'prediction-suffixes-0.dawg': pred0,
  'prediction-suffixes-1.dawg': pred1,
  'prediction-suffixes-2.dawg': pred2,
  'suffixes.json': suffixes,
  'words.dawg': words,
};
