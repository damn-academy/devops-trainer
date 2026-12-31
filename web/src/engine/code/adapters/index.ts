// The languages of the runner. A new language (codelab's WASM interpreters)
// appends one registerAdapter line here; its adapter implements
// LangAdapter (adapter.ts) and is loaded lazily on first use.

import { registerAdapter } from '../adapter';
import { jsAdapter } from './javascript';
import { pythonAdapter } from './python';

registerAdapter('python', (env) => pythonAdapter(env));
registerAdapter('javascript', (env) => jsAdapter(env, 'javascript'));
registerAdapter('typescript', (env) => jsAdapter(env, 'typescript'));
