const RAMP = ' .,:;+ox%#M@';
const CELL_WIDTH = 32;
const CELL_HEIGHT = 44;

export function createGlyphAtlas(gl) {
  const canvas = document.createElement('canvas');
  canvas.width = CELL_WIDTH * RAMP.length;
  canvas.height = CELL_HEIGHT;
  const context = canvas.getContext('2d');
  context.fillStyle = '#000';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.fillStyle = '#fff';
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.font = '700 39px Consolas, monospace';
  Array.from(RAMP).forEach((glyph, index) => {
    context.fillText(glyph, (index + .5) * CELL_WIDTH, CELL_HEIGHT * .54, CELL_WIDTH - 3);
  });

  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, canvas);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  return texture;
}
