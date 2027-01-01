// Sources of module 21, each opened by the package that built the module
// (foundations/intro/build/log-w4-b.md).

import type { SourceLink } from '../../../core/types';

const s = (title: string, url: string): SourceLink => ({ title, url });

export const R = {
  turing1950: s('A. M. Turing. Computing Machinery and Intelligence. Mind LIX(236), 1950, pp. 433–460', 'https://academic.oup.com/mind/article/LIX/236/433/986238'),
  dartmouth: s('J. McCarthy, M. L. Minsky, N. Rochester, C. E. Shannon. A Proposal for the Dartmouth Summer Research Project on Artificial Intelligence, August 31, 1955', 'https://www-formal.stanford.edu/jmc/history/dartmouth/dartmouth.html'),
  chmMcCarthy: s('Computer History Museum. John McCarthy, 1999 Fellow', 'https://www.computerhistory.org/fellowawards/hall/john-mccarthy/'),
  samuel1959: s('A. L. Samuel. Some Studies in Machine Learning Using the Game of Checkers. IBM Journal of Research and Development 3(3), 1959, pp. 210–229', 'https://www.cs.virginia.edu/~evans/greatworks/samuel1959.pdf'),
  rosenblatt1958: s('F. Rosenblatt. The perceptron: A probabilistic model for information storage and organization in the brain. Psychological Review 65(6), 1958, pp. 386–408', 'https://doi.org/10.1037/h0042519'),
  cornell: s('Cornell University. Professor’s perceptron paved the way for AI – 60 years too soon', 'https://psychology.cornell.edu/news/professors-perceptron-paved-way-ai-60-years-too-soon'),
  minskyPapert: s('M. Minsky, S. Papert. Perceptrons: An Introduction to Computational Geometry. MIT Press, 1969 (excerpt on the parity theorem)', 'https://dailypapert.com/?p=3813'),
  shannon1948: s('C. E. Shannon. A Mathematical Theory of Communication. Bell System Technical Journal 27, 1948', 'https://people.math.harvard.edu/~ctm/home/text/others/shannon/entropy/entropy.pdf'),
  so2025: s('Stack Overflow Developer Survey 2025: AI', 'https://survey.stackoverflow.co/2025/ai'),
  aima: s('S. Russell, P. Norvig. Artificial Intelligence: A Modern Approach, 4th ed., 2020', 'https://aima.cs.berkeley.edu/'),
  pyRandom: s('Python documentation: random.choices', 'https://docs.python.org/3/library/random.html#random.choices'),
};
