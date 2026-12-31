// The worker side of the csintro module 16 layer `csintro.noself`: the test
// kind `layer:csintro.noself` for goal 3 of lab 16.L «Арифметика Чёрча». The
// factorial must be built with the Z combinator, as in the lambda calculus,
// where a function has no name to call itself by. The check reads the
// learner's syntax tree: the name (`fact`) is defined by an assignment, not
// by `def`; no top-level name appears in its own definition; no function
// mentions its own name; and the definition calls `Z`. The values are
// checked by an ordinary values test next to it.

import { bi } from '../../../core/i18n';
import { registerLayer, type LayerApi } from '../../../engine/code/extensions';
import type { LayerTest, TestReport, Val } from '../../../engine/code/types';
import { fromPlain, toJS } from '../../../engine/code/values';

export interface NoSelfTest extends LayerTest {
  kind: 'layer:csintro.noself';
  /** The name that must be built without referring to itself. */
  name: string;
}

const NOSELF_PY = `
import ast as __ast

def __noself(src, name):
    try:
        tree = __ast.parse(src)
    except SyntaxError as e:
        return [False, 'syntax', e.lineno or 0, '']
    defs = []
    for n in tree.body:
        if isinstance(n, (__ast.FunctionDef, __ast.AsyncFunctionDef)) and n.name == name:
            return [False, 'def', n.lineno, name]
        if isinstance(n, __ast.Assign):
            targets = [t.id for t in n.targets if isinstance(t, __ast.Name)]
            for m in __ast.walk(n.value):
                if isinstance(m, __ast.Name) and m.id in targets:
                    return [False, 'self', m.lineno, m.id]
            if name in targets:
                defs.append(n)
    if not defs:
        return [False, 'missing', 0, name]
    for f in __ast.walk(tree):
        if isinstance(f, (__ast.FunctionDef, __ast.AsyncFunctionDef)):
            for m in __ast.walk(f):
                if isinstance(m, __ast.Name) and m.id in (f.name, name):
                    return [False, 'helper', m.lineno, f.name]
    if not any(isinstance(m, __ast.Call) and isinstance(m.func, __ast.Name) and m.func.id == 'Z' for d in defs for m in __ast.walk(d.value)):
        return [False, 'noz', defs[0].lineno, name]
    return [True, '', 0, name]
`;

async function noself(test: LayerTest, api: LayerApi): Promise<TestReport> {
  const t = test as NoSelfTest;
  const title = bi(`\`${t.name}\` не обращается к своему имени`, `\`${t.name}\` does not refer to its own name`);
  const h = await api.define({ lang: 'python', src: NOSELF_PY });
  const r = await api.call(h, '__noself', [fromPlain(api.src), fromPlain(t.name)]);
  if (!r.ok) return { id: t.id, kind: t.kind, title, pass: false, total: 1, passed: 0, cases: [{ pass: false, ...(r.error ? { error: r.error } : {}) }], ms: 0 };
  const [pass, why, line, who] = toJS(r.value as Val) as [boolean, string, number, string];
  const msg =
    why === 'syntax' ? bi(`В строке ${line} синтаксическая ошибка.`, `Line ${line} has a syntax error.`)
    : why === 'def' ? bi(`В строке ${line} функция \`${who}\` определена через \`def\`. Здесь функцию нужно получить из комбинатора: \`${who} = Z(lambda f: …)\`.`, `In line ${line} \`${who}\` is defined with \`def\`. Here the function must come from the combinator: \`${who} = Z(lambda f: …)\`.`)
    : why === 'self' ? bi(`В строке ${line} имя \`${who}\` встречается в собственном определении. В лямбда-исчислении у функции нет имени, и функция вызывает саму себя через параметр, который передаёт Z.`, `In line ${line} the name \`${who}\` appears in its own definition. In the lambda calculus a function has no name, and the function calls itself through the parameter that Z passes in.`)
    : why === 'helper' ? bi(`В строке ${line} функция \`${who}\` обращается к своему имени или к \`${t.name}\`: так рекурсия снова держится на имени.`, `In line ${line} the function \`${who}\` refers to its own name or to \`${t.name}\`: recursion again rests on a name.`)
    : why === 'missing' ? bi(`В программе нет определения \`${t.name} = …\`.`, `The program has no definition \`${t.name} = …\`.`)
    : why === 'noz' ? bi(`Определение \`${t.name}\` в строке ${line} не вызывает \`Z\`.`, `The definition of \`${t.name}\` in line ${line} does not call \`Z\`.`)
    : undefined;
  return { id: t.id, kind: t.kind, title, pass, total: 1, passed: pass ? 1 : 0, cases: [{ pass, ...(msg ? { say: msg } : {}) }], ms: 0 };
}

registerLayer({ id: 'csintro.noself', langs: ['python'], checks: { 'layer:csintro.noself': noself } });
