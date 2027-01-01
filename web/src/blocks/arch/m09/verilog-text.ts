// The Verilog text of the vote circuit the learner builds in lesson
// arch.hdl-intro. It lives apart from logic-specs.ts so that the lesson can
// show it without pulling the logic engine into the course chunk.

/** A vote of three sensors, 1 when at least two of them say 1. */
export const VOTE_VERILOG = [
  'module vote (',
  '  input  a,',
  '  input  b,',
  '  input  c,',
  '  output y',
  ');',
  '  wire ab, bc, ac, t;',
  '  and g1 (ab, a, b);',
  '  and g2 (bc, b, c);',
  '  and g3 (ac, a, c);',
  '  or  g4 (t, ab, bc);',
  '  or  g5 (y, t, ac);',
  'endmodule',
].join('\n');
