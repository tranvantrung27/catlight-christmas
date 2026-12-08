import { Renderer } from '../engine/renderer.js';
import { DEFAULT_OPTIONS, sceneFrame, Timeline } from './timeline.js';
import { SceneAudio } from './audio.js';

const canvas = document.querySelector('canvas');
const error = document.querySelector('output');
const timeline = new Timeline();
const audio = new SceneAudio();
let muted = new URLSearchParams(location.search).get('muted') === '1';
let renderer;
let lastFrame;
let dirty = true;

if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
  timeline.seek(15);
  timeline.playing = false;
}

function syncAudio() {
  audio.sync(!muted && timeline.playing && Boolean(renderer), timeline.time, timeline.speed);
}

async function unlock() {
  if (muted || audio.context?.state === 'running') return;
  try {
    await audio.enable();
    lastFrame = undefined;
    syncAudio();
  } catch (cause) {
    console.warn(cause.message);
  }
}

function initialize() {
  try {
    renderer = new Renderer(canvas);
    error.textContent = '';
    dirty = true;
    syncAudio();
  } catch (cause) {
    error.textContent = cause.message;
  }
}

function draw(now) {
  requestAnimationFrame(draw);
  const delta = lastFrame === undefined ? 0 : (now - lastFrame) / 1000;
  lastFrame = now;
  if (!renderer || (!timeline.playing && !dirty)) return;
  renderer.draw(sceneFrame(timeline.advance(delta), DEFAULT_OPTIONS), DEFAULT_OPTIONS);
  dirty = false;
}

canvas.addEventListener('webglcontextlost', event => {
  event.preventDefault();
  renderer = undefined;
  audio.stop();
});
canvas.addEventListener('webglcontextrestored', initialize);
canvas.addEventListener('click', () => {
  if (!timeline.playing) {
    timeline.playing = true;
    syncAudio();
  }
  unlock();
});
window.addEventListener('keydown', event => {
  if (event.repeat || event.altKey || event.ctrlKey || event.metaKey) return;
  if (event.key === ' ') {
    event.preventDefault();
    timeline.playing = !timeline.playing;
  } else if (event.key.toLowerCase() === 'm') muted = !muted;
  else return;
  syncAudio();
  unlock();
});
new ResizeObserver(() => {
  const scale = Math.min(devicePixelRatio, 1.5);
  canvas.width = Math.max(1, Math.round(canvas.clientWidth * scale));
  canvas.height = Math.max(1, Math.round(canvas.clientHeight * scale));
  dirty = true;
}).observe(canvas);
initialize();
unlock();
requestAnimationFrame(draw);
