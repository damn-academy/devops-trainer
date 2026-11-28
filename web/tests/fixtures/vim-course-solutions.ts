// Solutions of the Vim course's lab goals, right and wrong, as keys typed in
// the real editors. scripts/vim-course-traces.mjs runs each one in Vim or
// Neovim of the lab-editors image (after the lab's own setup), records the
// trainer agent's DtState() and writes vim-course-goals.json; the test then
// judges every goal on those recorded facts. A right solution must pass and
// a wrong one must not.

export interface GoalSolution {
  lesson: string;
  section?: string;
  task: string;
  name: string;
  editor: 'vim' | 'nvim';
  /** The file the editor opens; empty for none. */
  file: string;
  keys: string;
  pass: boolean;
}

const D = '/srv/train/vim';
const S = (lesson: string, task: string, editor: 'vim' | 'nvim', file: string, rows: [string, string, boolean][]): GoalSolution[] =>
  rows.map(([name, keys, pass]) => ({ lesson, task, name, editor, file, keys, pass }));

export const GOAL_SOLUTIONS: GoalSolution[] = [
  ...S('vim.which', 'clipboard', 'vim', `${D}/why.txt`, [['Vim: B marked', 'jlrx', true], ['Vim: C marked', 'jjlrx', false], ['Vim: two marked', 'jlrxjrx', false]]),
  ...S('vim.which', 'clipboard', 'nvim', `${D}/why.txt`, [['Neovim: C marked', 'jjlrx', true], ['Neovim: B marked', 'jlrx', false]]),
  ...S('vim.help', 'tag', 'vim', '', [[':help i_CTRL-W', ':help i_CTRL-W<CR>', true], [':help CTRL-W (Normal mode)', ':help CTRL-W<CR>', false], [':help insert.txt', ':help insert.txt<CR>', false]]),
  ...S('vim.help', 'tag', 'nvim', '', [['Neovim: :help i_CTRL-W', ':help i_CTRL-W<CR>', true], ['Neovim: :help CTRL-W', ':help CTRL-W<CR>', false]]),
  ...S('vim.help', 'helpgrep', 'nvim', '', [['Neovim: :helpgrep and :copen', ':helpgrep upper case<CR>:copen<CR>', true], ['Neovim: :helpgrep without :copen', ':helpgrep upper case<CR>', false]]),
  ...S('vim.help', 'helpgrep', 'vim', '', [[':helpgrep and :copen', ':helpgrep upper case<CR>:copen<CR>', true], [':helpgrep without :copen', ':helpgrep upper case<CR>', false]]),
  ...S('vim.help', 'docfind', 'vim', '', [['ignorecase and smartcase', ':set ignorecase smartcase<CR>', true], ['smartcase only', ':set smartcase<CR>', false], ['ignorecase only', ':set ignorecase<CR>', false]]),
  ...S('vim.help', 'docfind', 'nvim', '', [['Neovim: ignorecase and smartcase', ':set ic scs<CR>', true], ['Neovim: smartcase only', ':set scs<CR>', false]]),
  ...S('vim.grammar', 'image', 'vim', `${D}/grammar.conf`, [['cW', 'jwwcWnginx:1.29<Esc>', true], ['cw leaves a tail', 'jwwcwnginx:1.29<Esc>', false]]),
  ...S('vim.grammar', 'image', 'nvim', `${D}/grammar.conf`, [['Neovim: cW', 'jwwcWnginx:1.29<Esc>', true]]),
  ...S('vim.grammar', 'restart', 'vim', `${D}/grammar.conf`, [['d2W', 'jjWd2W', true], ['d2w leaves -failure', 'jjWd2w', false]]),
  ...S('vim.grammar', 'upper', 'vim', `${D}/grammar.conf`, [['gUw', '3jgUw', true], ['gU$ takes the value', '3jgU$', false]]),
  ...S('vim.line-motions', 'quote', 'vim', `${D}/timeouts.json`, [['3f"', '2j03f":DtDone<CR>', true], ['f" twice (second quote)', '2j0f";:DtDone<CR>', false], ['3t" (before the quote)', '2j03t":DtDone<CR>', false]]),
  ...S('vim.line-motions', 'quote', 'nvim', `${D}/timeouts.json`, [['Neovim: f" ;;', '2j0f";;:DtDone<CR>', true]]),
  ...S('vim.line-motions', 'backoff', 'vim', `${D}/timeouts.json`, [['dt]', '3jf,dt]', true], ['df] takes the bracket', '3jf,df]', false]]),
  ...S('vim.line-motions', 'brace', 'vim', `${D}/timeouts.json`, [['%', 'gg%:DtDone<CR>', true], ['G only reaches line 5 too', 'G0:DtDone<CR>', true], ['stays on line 1', 'gg:DtDone<CR>', false]]),
  ...S('vim.text-objects', 'cells', 'vim', `${D}/report.html`, [['cit five times', 'jf>f>cit1<Esc>f>f>f>cit2<Esc>f>f>f>cit3<Esc>f>f>f>cit4<Esc>f>f>f>cit5<Esc>', true], ['cat breaks the tags', 'jf>f>cat1<Esc>', false]]),
  ...S('vim.text-objects', 'class', 'vim', `${D}/report.html`, [['ci"', 'ci"report<Esc>', true], ['ca" drops the quotes', 'ca"report<Esc>', false]]),
  ...S('vim.text-objects', 'args', 'vim', `${D}/report.html`, [['ci( from inside the braces', '3jf{lci(rows<Esc>', true], ['ci{ changes the braces only', '3jf{lci{rows<Esc>', false]]),
  ...S('vim.text-objects', 'args', 'nvim', `${D}/report.html`, [['Neovim: ci(', '3jf{lci(rows<Esc>', true]]),
  ...S('vim.dot', 'returns', 'vim', `${D}/handlers.js`, [['/return A; n.', `/return<CR>A;<Esc>${'n.'.repeat(19)}`, true], ['j. hits the load lines', `jA;<Esc>${'j.'.repeat(38)}`, false], ['half done', `/return<CR>A;<Esc>${'n.'.repeat(9)}`, false]]),
  ...S('vim.dot', 'cgn', 'vim', `${D}/rotate.sh`, [['* cgn .', '*cgnwork<Esc>.....', true], [':%s without word bounds', ':%s/tmp/work/g<CR>', false], ['five of six', '*cgnwork<Esc>....', false]]),
  ...S('vim.dot', 'cgn', 'nvim', `${D}/rotate.sh`, [['Neovim: * cgn .', '*cgnwork<Esc>.....', true]]),
  ...S('vim.visual', 'column', 'vim', `${D}/ports.txt`, [['block change', 'jf8<C-v>3j3lc9090<Esc>', true], ['three rows only', 'jf8<C-v>2j3lc9090<Esc>', false]]),
  ...S('vim.visual', 'append', 'vim', `${D}/hosts.txt`, [['block $A', '<C-v>3j$A.lab<Esc>', true], ['block A without $', '<C-v>3jA.lab<Esc>', false]]),
  ...S('vim.visual', 'append', 'nvim', `${D}/hosts.txt`, [['Neovim: block $A', '<C-v>3j$A.lab<Esc>', true]]),
  ...S('vim.visual', 'comment', 'vim', `${D}/old.conf`, [['block I', 'j<C-v>3jI# <Esc>', true], ['header too', '<C-v>4jI# <Esc>', false]]),
  ...S('vim.undo', 'branch', 'vim', `${D}/draft.txt`, [['dap u fix g-', '2jdapu/tpyo<CR>ciwtypo<Esc>g-', true], ['deleted again', '2jdapu/tpyo<CR>ciwtypo<Esc>uggjjdap', false], ['only dap', '2jdap', false]]),
  ...S('vim.undo', 'branch', 'nvim', `${D}/draft.txt`, [['Neovim: dap u fix g-', '2jdapu/tpyo<CR>ciwtypo<Esc>g-', true]]),
  ...S('vim.undo', 'earlier', 'vim', `${D}/report.txt`, [[':earlier 2f', ':earlier 2f<CR>', true], [':earlier 1f stops early', ':earlier 1f<CR>', false], ['retyped', 'ggdGiQuarterly report.<CR>Revenue grew by 12 percent.<CR>Costs stayed flat.<Esc>', false]]),
  ...S('vim.undo', 'earlier', 'nvim', `${D}/report.txt`, [['Neovim: :earlier 2f', ':earlier 2f<CR>', true], ['Neovim: u u', 'uu', true]]),
];
