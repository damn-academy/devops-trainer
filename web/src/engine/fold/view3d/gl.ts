// WebGL2 renderer of the fold stage: paper triangles with a colour per side
// and soft lighting from screen-space normals, edge lines, and the glowing
// crease ribbons of the current step.

import type { SceneBuffers } from './scene';
import type { Mat4 } from './math';

const VS = `#version 300 es
in vec3 aPos; in vec3 aFront; in vec3 aBack;
uniform mat4 uMvp;
out vec3 vPos; out vec3 vFront; out vec3 vBack;
void main(){ vPos=aPos; vFront=aFront; vBack=aBack; gl_Position=uMvp*vec4(aPos,1.0); }`;

const FS = `#version 300 es
precision mediump float;
in vec3 vPos; in vec3 vFront; in vec3 vBack;
uniform float uAlpha; uniform float uLit; uniform vec3 uLight;
out vec4 o;
void main(){
  vec3 c = gl_FrontFacing ? vFront : vBack;
  vec3 n = normalize(cross(dFdx(vPos), dFdy(vPos)));
  float k = mix(1.0, 0.72 + 0.28*abs(dot(n, uLight)), uLit);
  o = vec4(c*k, uAlpha);
}`;

const LVS = `#version 300 es
in vec3 aPos; in vec3 aCol; uniform mat4 uMvp; out vec3 vCol;
void main(){ vCol=aCol; gl_Position=uMvp*vec4(aPos,1.0); gl_Position.z-=0.0004*gl_Position.w; }`;

const LFS = `#version 300 es
precision mediump float; in vec3 vCol; uniform float uAlpha; out vec4 o;
void main(){ o=vec4(vCol,uAlpha); }`;

function compile(gl: WebGL2RenderingContext, vs: string, fs: string): WebGLProgram {
  const p = gl.createProgram()!;
  for (const [type, src] of [
    [gl.VERTEX_SHADER, vs],
    [gl.FRAGMENT_SHADER, fs],
  ] as const) {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? 'shader');
    gl.attachShader(p, s);
  }
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) ?? 'link');
  return p;
}

export interface DrawOptions {
  mvp: Mat4;
  /** Translucent paper: every layer shows through. */
  xray: boolean;
  background: [number, number, number, number];
}

export class GlRenderer {
  private gl: WebGL2RenderingContext;
  private tri: WebGLProgram;
  private line: WebGLProgram;
  private vao: WebGLVertexArrayObject;
  private bufs: WebGLBuffer[];

  static create(canvas: HTMLCanvasElement): GlRenderer | null {
    try {
      const gl = canvas.getContext('webgl2', { antialias: true, alpha: true, premultipliedAlpha: false });
      return gl ? new GlRenderer(gl) : null;
    } catch {
      return null;
    }
  }

  private constructor(gl: WebGL2RenderingContext) {
    this.gl = gl;
    this.tri = compile(gl, VS, FS);
    this.line = compile(gl, LVS, LFS);
    this.vao = gl.createVertexArray()!;
    this.bufs = [gl.createBuffer()!, gl.createBuffer()!, gl.createBuffer()!];
  }

  private attr(prog: WebGLProgram, name: string, i: number, data: Float32Array): void {
    const gl = this.gl;
    const loc = gl.getAttribLocation(prog, name);
    if (loc < 0) return;
    gl.bindBuffer(gl.ARRAY_BUFFER, this.bufs[i]);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 3, gl.FLOAT, false, 0, 0);
  }

  draw(b: SceneBuffers, o: DrawOptions): void {
    const gl = this.gl;
    const w = gl.canvas.width;
    const h = gl.canvas.height;
    gl.viewport(0, 0, w, h);
    gl.clearColor(...o.background);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.bindVertexArray(this.vao);
    gl.useProgram(this.tri);
    gl.uniformMatrix4fv(gl.getUniformLocation(this.tri, 'uMvp'), false, o.mvp);
    gl.uniform3f(gl.getUniformLocation(this.tri, 'uLight'), 0.35, 0.45, 0.82);
    gl.uniform1f(gl.getUniformLocation(this.tri, 'uLit'), 1);
    gl.enable(gl.POLYGON_OFFSET_FILL);
    gl.polygonOffset(1, 1);
    // Opaque layers first; translucent ones (cross-fades, x-ray) after, without writing depth.
    const sorted = [...b.meshes].sort((x, y) => y.alpha - x.alpha);
    for (const m of sorted) {
      const alpha = o.xray ? Math.min(m.alpha, 0.42) : m.alpha;
      gl.depthMask(alpha >= 0.999);
      this.attr(this.tri, 'aPos', 0, m.pos);
      this.attr(this.tri, 'aFront', 1, m.front);
      this.attr(this.tri, 'aBack', 2, m.back);
      gl.uniform1f(gl.getUniformLocation(this.tri, 'uAlpha'), alpha);
      gl.drawArrays(gl.TRIANGLES, 0, m.pos.length / 3);
    }
    gl.depthMask(true);
    gl.disable(gl.POLYGON_OFFSET_FILL);
    if (b.glow.pos.length) {
      gl.uniform1f(gl.getUniformLocation(this.tri, 'uLit'), 0);
      gl.uniform1f(gl.getUniformLocation(this.tri, 'uAlpha'), 1);
      this.attr(this.tri, 'aPos', 0, b.glow.pos);
      this.attr(this.tri, 'aFront', 1, b.glow.front);
      this.attr(this.tri, 'aBack', 2, b.glow.back);
      gl.drawArrays(gl.TRIANGLES, 0, b.glow.pos.length / 3);
    }
    if (b.lines.pos.length) {
      for (let i = 0; i < 4; i++) gl.disableVertexAttribArray(i);
      gl.useProgram(this.line);
      gl.uniformMatrix4fv(gl.getUniformLocation(this.line, 'uMvp'), false, o.mvp);
      gl.uniform1f(gl.getUniformLocation(this.line, 'uAlpha'), o.xray ? 0.7 : 0.9);
      if (o.xray) gl.disable(gl.DEPTH_TEST);
      this.attr(this.line, 'aPos', 0, b.lines.pos);
      this.attr(this.line, 'aCol', 1, b.lines.col);
      gl.drawArrays(gl.LINES, 0, b.lines.pos.length / 3);
    }
    for (let i = 0; i < 4; i++) gl.disableVertexAttribArray(i);
  }

  dispose(): void {
    const gl = this.gl;
    this.bufs.forEach((b) => gl.deleteBuffer(b));
    gl.deleteProgram(this.tri);
    gl.deleteProgram(this.line);
    gl.deleteVertexArray(this.vao);
    gl.getExtension('WEBGL_lose_context')?.loseContext();
  }
}
