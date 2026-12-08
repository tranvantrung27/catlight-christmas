import { createGlyphAtlas } from './glyph-atlas.js';
import { greetingVertex, greetingCount } from '../scene/greeting.js';
import { quad, material, glyphVertex, glyphFragment, bloom, composite } from './shaders.js';

function program(gl, vertexSource, fragmentSource) {
  function compile(type, source) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      throw new Error(gl.getShaderInfoLog(shader));
    }
    return shader;
  }
  const vertex = compile(gl.VERTEX_SHADER, vertexSource);
  const fragment = compile(gl.FRAGMENT_SHADER, fragmentSource);
  const handle = gl.createProgram();
  gl.attachShader(handle, vertex);
  gl.attachShader(handle, fragment);
  gl.linkProgram(handle);
  gl.deleteShader(vertex);
  gl.deleteShader(fragment);
  if (!gl.getProgramParameter(handle, gl.LINK_STATUS)) {
    throw new Error(gl.getProgramInfoLog(handle));
  }

  const locations = new Map();
  return {
    handle,
    use() { gl.useProgram(handle); },
    uniform(name, value) {
      if (!locations.has(name)) locations.set(name, gl.getUniformLocation(handle, name));
      const location = locations.get(name);
      if (Array.isArray(value)) gl.uniform2fv(location, value);
      else if (name === 'uMaterial' || name === 'uAtlas' || name === 'uBloomTexture') gl.uniform1i(location, value);
      else gl.uniform1f(location, value);
    },
  };
}

function target(gl) {
  return { texture: gl.createTexture(), buffer: gl.createFramebuffer(), width: 0, height: 0 };
}

function resizeTarget(gl, surface, width, height) {
  if (surface.width === width && surface.height === height) return;
  surface.width = width;
  surface.height = height;
  gl.bindTexture(gl.TEXTURE_2D, surface.texture);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.bindFramebuffer(gl.FRAMEBUFFER, surface.buffer);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, surface.texture, 0);
  if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) {
    throw new Error('Không thể cấp phát framebuffer WebGL.');
  }
}

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false });
    if (!gl) throw new Error('Trình duyệt cần hỗ trợ WebGL2 để phát hoạt cảnh.');
    this.gl = gl;
    this.atlas = createGlyphAtlas(gl);
    this.materialProgram = program(gl, quad, material);
    this.glyphProgram = program(gl, glyphVertex, glyphFragment);
    this.greetingProgram = program(gl, greetingVertex, glyphFragment);
    this.bloomProgram = program(gl, quad, bloom);
    this.compositeProgram = program(gl, quad, composite);
    this.material = target(gl);
    this.bloom = target(gl);
    this.vao = gl.createVertexArray();
    gl.bindVertexArray(this.vao);
    gl.blendFunc(gl.ONE, gl.ONE);
  }

  draw(uniforms, options) {
    const gl = this.gl;
    const { width, height } = this.canvas;
    const aspect = width / height;
    const view = [Math.max(1.94, 1.94 * aspect), Math.max(1.94, 1.94 / aspect)];
    const columns = Math.round(options.density * view[0] / 1.94);
    const rows = Math.round(options.density * .64 * view[1] / 1.94);
    const grid = [columns, rows];

    gl.activeTexture(gl.TEXTURE0);
    resizeTarget(gl, this.material, columns, rows);
    resizeTarget(gl, this.bloom, columns, rows);

    gl.bindFramebuffer(gl.FRAMEBUFFER, this.material.buffer);
    gl.viewport(0, 0, columns, rows);
    this.materialProgram.use();
    for (const [name, value] of Object.entries(uniforms)) this.materialProgram.uniform(name, value);
    this.materialProgram.uniform('uView', view);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    gl.bindFramebuffer(gl.FRAMEBUFFER, this.bloom.buffer);
    this.bloomProgram.use();
    this.bloomProgram.uniform('uGrid', grid);
    this.bloomProgram.uniform('uBloom', options.bloom * (1 - uniforms.uDissolve));
    this.bindTexture(this.bloomProgram, 'uMaterial', this.material.texture, 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, width, height);
    this.compositeProgram.use();
    this.bindTexture(this.compositeProgram, 'uBloomTexture', this.bloom.texture, 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    gl.enable(gl.BLEND);
    this.glyphProgram.use();
    this.glyphProgram.uniform('uGrid', grid);
    this.glyphProgram.uniform('uDissolve', uniforms.uDissolve);
    this.bindTexture(this.glyphProgram, 'uMaterial', this.material.texture, 0);
    this.bindTexture(this.glyphProgram, 'uAtlas', this.atlas, 1);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, columns * rows);
    if (uniforms.uGreeting[1] > 0) {
      this.greetingProgram.use();
      this.greetingProgram.uniform('uView', view);
      this.greetingProgram.uniform('uGreeting', uniforms.uGreeting);
      this.bindTexture(this.greetingProgram, 'uAtlas', this.atlas, 1);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, greetingCount);
    }
    gl.disable(gl.BLEND);
    this.grid = grid;
  }

  bindTexture(shader, name, texture, unit) {
    const gl = this.gl;
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    shader.uniform(name, unit);
  }

  countVisibleGlyphs() {
    const gl = this.gl;
    const [width, height] = this.grid;
    const size = width * height * 4;
    if (this.samples?.length !== size) this.samples = new Uint8Array(size);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.material.buffer);
    gl.readPixels(0, 0, width, height, gl.RGBA, gl.UNSIGNED_BYTE, this.samples);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    let visible = 0;
    for (let i = 0; i < size; i += 4) {
      if (Math.max(this.samples[i], this.samples[i+1], this.samples[i+2]) >= 16) visible++;
    }
    return visible;
  }

  dispose() {
    const gl = this.gl;
    for (const surface of [this.material, this.bloom]) {
      gl.deleteTexture(surface.texture);
      gl.deleteFramebuffer(surface.buffer);
    }
    for (const shader of [this.materialProgram, this.glyphProgram, this.greetingProgram, this.bloomProgram, this.compositeProgram]) gl.deleteProgram(shader.handle);
    gl.deleteTexture(this.atlas);
    gl.deleteVertexArray(this.vao);
  }
}
