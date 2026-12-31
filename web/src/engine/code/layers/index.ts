// Course layers of the runner (extensions.ts). Each layer is one module
// that calls registerLayer; a course appends one import line here:
//
//   import '../../../blocks/algo/algolab/layer';      // algolab.counter, algolab.memsim
//   import '../../../blocks/compilers/complab/layer'; // complab.passes
//   import '../../../blocks/cryptosec/bench/layer';   // cryptobench.taint
//   import '../../../blocks/aiml/pylab/layer';        // pylab.notebook
//
// The core ships no layer.
export {};
