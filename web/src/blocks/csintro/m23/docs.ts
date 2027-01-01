// The offline documentation page for the beyond task of the module 23 exam:
// the announcement of WebAssembly 3.0. The paragraphs are quoted from
// https://webassembly.org/news/2025-09-17-wasm-3.0/ (opened on 31.12.2026)
// with the author and the source, without the hyperlink markup; the rest of
// the post is left out.

import type { DocPage } from '../../../core/types';

export const WASM3_DOC: DocPage = {
  id: 'web/webassembly.org/news/2025-09-17-wasm-3.0',
  source: 'webassembly.org',
  title: 'Wasm 3.0 Completed — WebAssembly (Andreas Rossberg, 17 September 2025)',
  url: 'https://webassembly.org/news/2025-09-17-wasm-3.0/',
  version: '3.0',
  license: 'Quoted with attribution from the WebAssembly website; © the WebAssembly Community Group and its contributors',
  sections: [
    {
      id: 'INTRODUCTION',
      title: 'Introduction',
      body: 'Three years ago, version 2.0 of the Wasm standard was (essentially) finished, which brought a number of new features, such as vector instructions, bulk memory operations, multiple return values, and simple reference types.\n\nIn the meantime, the Wasm W3C Community Group and Working Group have not been lazy. Today, we are happy to announce the release of Wasm 3.0 as the new “live” standard.',
    },
    {
      id: 'ADDRESS-SPACE',
      title: '64-bit address space',
      body: 'Memories and tables can now be declared to use i64 as their address type instead of just i32. That expands the available address space of Wasm applications from 4 gigabytes to (theoretically) 16 exabytes, to the extent that physical hardware allows. While the web will necessarily keep enforcing certain limits — on the web, a 64-bit memory is limited to 16 gigabytes — the new flexibility is especially interesting for non-web ecosystems using Wasm, as they can support much, much larger applications and data sets now.',
    },
    {
      id: 'TAIL-CALLS',
      title: 'Tail calls',
      body: 'Tail calls are a variant of function calls that immediately exit the current function, and thereby avoid taking up additional stack space. Tail calls are an important mechanism that is used in various language implementations both in user-visible ways (e.g., in functional languages) and for internal techniques (e.g., to implement stubs). Wasm tail calls are fully general and work for callees both selected statically (by function index) and dynamically (by reference or table).',
    },
    {
      id: 'EXCEPTIONS',
      title: 'Exception handling',
      body: 'Exceptions provide a way to locally abort execution, and are a common feature in modern programming languages. Previously, there was no efficient way to compile exception handling to Wasm, and existing compilers typically resorted to convoluted ways of implementing them by escaping to the host language, e.g., JavaScript. This was neither portable nor efficient. Wasm 3.0 hence provides native exception handling within Wasm.',
    },
  ],
};
