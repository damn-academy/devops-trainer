// Course layers of the runner (extensions.ts). Each layer is one module
// that calls registerLayer; a course appends one import line here:
//
//   import '../../../blocks/algo/algolab/layer';      // algolab.counter, algolab.memsim
//   import '../../../blocks/compilers/complab/layer'; // complab.passes
//   import '../../../blocks/cryptosec/bench/layer';   // cryptobench.taint
//   import '../../../blocks/aiml/pylab/layer';        // pylab.notebook
//
import '../../../blocks/csintro/layer'; // csintro: the game against an honest player (layer:csintro.dialog)
import '../../../blocks/csintro/m07/layer'; // csintro.canvas: turtle graphics (layer:csintro.canvas, layer:csintro.way)
import '../../../blocks/csintro/m08/layer'; // csintro.pure: the input stays unchanged (layer:csintro.pure)
import '../../../blocks/csintro/m09/cost-layer'; // csintro: comparisons, looks and operation counts (layer:csintro.cost.*)
import '../../../blocks/csintro/m10/race-layer'; // csintro: the learner's sort logged for the sorting races
import '../../../blocks/csintro/m11/ds-layer'; // csintro: the learner's hash table checked against a dict, with key comparisons counted
import '../../../blocks/csintro/m12/graph-layer'; // csintro: the graph search panel replays the learner's own search from the neighbour reads it logged
import '../../../blocks/csintro/m13/tour-layer'; // csintro: the courier lab's 200-address route, its length against a reference and its time
import '../../../blocks/csintro/m15/layer'; // csintro.halting: the tiny language, halting analysers (layer:csintro.halting.*)
import '../../../blocks/csintro/m16/layer'; // csintro.noself: a function built without its own name (layer:csintro.noself)
import '../../../blocks/csintro/m20/toycpu-layer'; // csintro.toycpu: compiled programs run on the toy computer of module 17 (layer:csintro.toycpu.compile)
import '../../../blocks/csintro/m21/learn-layer'; // csintro.learn: the perceptron's accuracy on hidden points (layer:csintro.learn.accuracy)
import '../../../blocks/csintro/m24/project-layer'; // csintro.project: the goals of the four final projects (layer:csintro.project.*)
export {};
