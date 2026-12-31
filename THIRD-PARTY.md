# Third-party code

The repository is licensed under Apache-2.0 (see [LICENSE](LICENSE)). The components below come from other projects under their own licences. Each ported directory keeps the original licence text next to the code, and every ported file names its source in its header.

| Component | Author | Licence | Source | Where it lives here |
|---|---|---|---|---|
| Origami Simulator (bar-and-hinge solver: bars, hinges and face-angle forces, dihedral-angle tracking, time step) | Amanda Ghassaei | MIT | https://github.com/amandaghassaei/OrigamiSimulator, commit 903ef27afcec7113390659935ae884798ed27188 | `web/src/engine/fold/solver/` (licence: `solver/LICENSE.txt`) |
| Flat-Folder (layer-order solver: crease-pattern overlay, taco-taco, taco-tortilla, tortilla-tortilla and transitivity constraints, search) | Jason S. Ku | MIT | https://github.com/origamimagiro/flat-folder, commit d50004815fb738d009e5b87b2307fbaefa717ef0 | `web/src/engine/fold/flatfolder/` (licence: `flatfolder/LICENSE.txt`) |
| FOLD file format (the subset `vertices_coords`, `edges_vertices`, `edges_assignment`, `faces_vertices`, `faceOrders` used by the fold engine's state) | Erik Demaine, Jason Ku, Robert Lang and contributors | MIT | https://github.com/edemaine/fold | `web/src/engine/fold/state.ts`, `web/src/engine/fold/types.ts` (format only; no code copied) |

## Changes made in the ports

Origami Simulator: the GPU shaders became a CPU TypeScript loop over typed arrays; the sign of the dihedral angle follows the engine's convention (valley negative); a velocity damping, a convergence test, a minimum bar length for the time step and given starting angles were added. The three.js scene, the importers and the user interface were not ported.

Flat-Folder: the JavaScript modules were kept as they are behind a typed boundary (`flatfolder/index.ts`); a reassignment of a constant in `propagate` was fixed, a quadratic debug check in `guess_vars` was removed, and a preference per face pair, tried first during the search, was added.

## MIT licence text

Both ports are covered by the MIT licence, reproduced in full in their `LICENSE.txt` files:

> Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:
>
> The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.
>
> THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.

## Libraries of the math engine

The math engine (`web/src/engine/mathcheck/`) uses three libraries from npm without changes. They load only on lessons that need them. The licence texts are in `web/src/engine/mathcheck/licenses/`, and a short notice stays in the built files.

| Library | Version | Author | Licence | What it does here |
|---|---|---|---|---|
| KaTeX | 0.19.6 | Khan Academy and other contributors | MIT | Draws formulas as HTML with MathML for screen readers |
| MathLive | 0.112.1 | Arno Gourdol | MIT | The formula field and the phone keyboard |
| Algebrite | 1.4.0 | Algebrite contributors | MIT | Tells whether a polynomial is factored to the end |
| big-integer | 1.6.52 | Peter Olson | The Unlicense | A dependency of Algebrite |
