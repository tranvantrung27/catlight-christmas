import { Renderer } from '../engine/renderer.js';
import { DEFAULT_OPTIONS, DURATION, sceneFrame, Timeline } from './timeline.js';
import { recordScene, saveVideo } from './export.js';
import { SceneAudio } from './audio.js';

const byId = id => document.getElementById(id);
const canvas = byId('art');
const screen = byId('screen');
const inspector = byId('inspector');
const dialog = byId('export-dialog');
const timeline = new Timeline();
const sceneAudio = new SceneAudio();
const options = { ...DEFAULT_OPTIONS };
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
let engine;
let exporting;
let previous;
let dirty = true;
let sampleStart;
let samples = 0;
let cinematic = false;
let soundEnabled = false;
let soundRequest = 0;
const audioUnlock = new AbortController();

if (reducedMotion.matches) {
  timeline.playing = false;
  timeline.seek(15);
}

function showError(error) {
  byId('error').textContent = error.message;
  byId('error').hidden = false;
}

function initialize() {
  try {
    engine = new Renderer(canvas);
    byId('error').hidden = true;
    dirty = true;
  } catch (error) {
    showError(error);
  }
}

initialize();
canvas.addEventListener('webglcontextlost', event => {
  event.preventDefault();
  engine = undefined;
  showError(new Error('Ngữ cảnh WebGL bị gián đoạn. Đang chờ trình duyệt khôi phục.'));
});
canvas.addEventListener('webglcontextrestored', initialize);

function resize() {
  const ratio = Math.min(devicePixelRatio, 1.5);
  const bounds = canvas.getBoundingClientRect();
  const width = Math.max(1, Math.round(bounds.width * ratio));
  const height = Math.max(1, Math.round(bounds.height * ratio));
  if (canvas.width === width && canvas.height === height) return;
  canvas.width = width;
  canvas.height = height;
  dirty = true;
}
new ResizeObserver(resize).observe(canvas);

function setPlayback(playing) {
  timeline.playing = playing;
  byId('play').textContent = playing ? 'Ⅱ' : '▶';
  byId('play').setAttribute('aria-label', playing ? 'Tạm dừng' : 'Phát');
  syncSound();
}

function syncSound() {
  sceneAudio.sync(soundEnabled && timeline.playing && !exporting, timeline.time, timeline.speed);
}

async function enableSound() {
  const request = ++soundRequest;
  try {
    await sceneAudio.enable();
    if (request !== soundRequest) return;
    audioUnlock.abort();
    soundEnabled = true;
    previous = undefined;
    byId('sound').setAttribute('aria-pressed', 'true');
    syncSound();
  } catch (error) {
    if (request !== soundRequest) return;
    soundEnabled = false;
    byId('sound').setAttribute('aria-pressed', 'false');
    byId('sound').title = error.message;
  }
}

function toggleSound() {
  if (!soundEnabled) return enableSound();
  soundEnabled = false;
  byId('sound').setAttribute('aria-pressed', 'false');
  syncSound();
}

function unlockSound(event) {
  if (event.target.closest?.('#sound') || event.key?.toLowerCase() === 'm') return;
  enableSound();
}

const stamp = seconds => '00:' + Math.floor(seconds).toString().padStart(2, '0');

function updateClock() {
  byId('seek').value = timeline.time;
  byId('seek').setAttribute('aria-valuetext', stamp(timeline.time));
  byId('clock').value = stamp(timeline.time) + ' / ' + stamp(DURATION);
}

function replay() {
  timeline.replay();
  setPlayback(true);
  dirty = true;
}

function toggleDeveloper() {
  inspector.hidden = !inspector.hidden;
  byId('developer').setAttribute('aria-expanded', String(!inspector.hidden));
  dirty = true;
  sampleStart = undefined;
  samples = 0;
}

function toggleCinema() {
  cinematic = !cinematic;
  screen.classList.toggle('cinematic', cinematic);
  document.querySelector('.masthead').inert = cinematic;
  inspector.inert = cinematic;
  if (cinematic) {
    screen.tabIndex = -1;
    screen.focus({ preventScroll: true });
  } else {
    screen.removeAttribute('tabindex');
    byId('cinema').focus({ preventScroll: true });
  }
}

async function toggleFullscreen() {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await screen.requestFullscreen();
  } catch (error) {
    showError(error);
  }
}

function tick(now) {
  requestAnimationFrame(tick);
  const elapsed = previous === undefined ? 0 : (now - previous) / 1000;
  previous = now;
  if (!engine || exporting || (!timeline.playing && !dirty)) return;
  try {
    engine.draw(sceneFrame(timeline.advance(elapsed), options), options);
    updateClock();
    dirty = false;
    if (!inspector.hidden) {
      sampleStart ??= now;
      samples++;
      const interval = now - sampleStart;
      if (interval >= 650 || !timeline.playing) {
        const frameTime = interval / Math.max(1, samples - 1);
        byId('fps').textContent = interval > 0 ? Math.round(1000 / frameTime) : '—';
        byId('frame-time').textContent = interval > 0 ? frameTime.toFixed(1) + ' ms' : '—';
        byId('glyphs').textContent = engine.countVisibleGlyphs().toLocaleString('vi');
        const [columns, rows] = engine.grid;
        const scope = Math.max(canvas.width / canvas.height, canvas.height / canvas.width);
        const dust = options.dust && timeline.time > .04 ? 94 * scope : 0;
        const snow = options.snow && options.window && timeline.time > 9.7 ? 106 : 0;
        byId('particles').textContent = Math.round(dust + snow);
        byId('resolution').textContent = canvas.width + ' × ' + canvas.height + ' px · ' + columns + ' × ' + rows + ' ô';
        sampleStart = now;
        samples = 1;
      }
    }
  } catch (error) {
    engine = undefined;
    sceneAudio.stop();
    showError(error);
  }
}

byId('seek').max = DURATION;
setPlayback(timeline.playing);
updateClock();
for (const type of ['click', 'keydown']) {
  document.addEventListener(type, unlockSound, { capture: true, signal: audioUnlock.signal });
}
enableSound();
requestAnimationFrame(tick);
byId('play').addEventListener('click', () => setPlayback(!timeline.playing));
byId('replay').addEventListener('click', replay);
byId('sound').addEventListener('click', toggleSound);
byId('developer').addEventListener('click', toggleDeveloper);
byId('cinema').addEventListener('click', toggleCinema);
byId('fullscreen').addEventListener('click', toggleFullscreen);
byId('seek').addEventListener('input', event => {
  timeline.seek(Number(event.target.value));
  dirty = true;
  updateClock();
  syncSound();
});
byId('speed').addEventListener('change', event => {
  timeline.speed = Number(event.target.value);
  syncSound();
});
for (const setting of ['density', 'bloom']) {
  byId(setting).addEventListener('input', event => {
    const value = Number(event.target.value);
    options[setting] = value;
    byId(setting + '-value').value = setting === 'bloom' ? Math.round(value * 100) + '%' : value;
    dirty = true;
  });
}
for (const input of document.querySelectorAll('[data-layer]')) {
  input.addEventListener('change', () => {
    options[input.dataset.layer] = input.checked;
    dirty = true;
  });
}

document.addEventListener('keydown', event => {
  if (dialog.open || event.altKey || event.ctrlKey || event.metaKey) return;
  if (event.key === 'Escape' && cinematic) toggleCinema();
  if (event.target.matches('input, select') || (event.key === ' ' && event.target.matches('button'))) return;
  switch (event.key.toLowerCase()) {
    case ' ': event.preventDefault(); setPlayback(!timeline.playing); break;
    case 'r': replay(); break;
    case 'c': toggleCinema(); break;
    case 'm': toggleSound(); break;
    case 'd': if (!cinematic) toggleDeveloper(); break;
    case 'f': toggleFullscreen(); break;
  }
});
screen.addEventListener('dblclick', () => { if (cinematic) toggleCinema(); });
byId('export-menu').addEventListener('click', () => {
  byId('export-status').hidden = true;
  dialog.showModal();
});
byId('cancel-export').addEventListener('click', () => {
  if (exporting) exporting.abort();
  else dialog.close();
});
dialog.addEventListener('cancel', event => {
  if (exporting) {
    event.preventDefault();
    exporting.abort();
  }
});
byId('export-form').addEventListener('submit', async event => {
  event.preventDefault();
  if (exporting) return;
  const start = byId('start-export');
  const status = byId('export-status');
  const progress = byId('export-progress');
  const cancel = byId('cancel-export');
  const format = byId('format').value;
  exporting = new AbortController();
  syncSound();
  start.disabled = true;
  byId('format').disabled = true;
  cancel.textContent = 'Hủy';
  progress.value = 0;
  progress.hidden = false;
  status.hidden = false;
  status.textContent = 'Đang ghi hoạt cảnh…';
  try {
    const blob = await recordScene({
      format, options: { ...options }, signal: exporting.signal,
      onProgress: value => { progress.value = value; },
    });
    saveVideo(blob, format);
    status.textContent = 'Video đã được tạo.';
  } catch (error) {
    status.textContent = error.name === 'AbortError' ? 'Đã hủy xuất video.' : error.message;
  } finally {
    exporting = undefined;
    syncSound();
    start.disabled = false;
    byId('format').disabled = false;
    cancel.textContent = 'Đóng';
    progress.hidden = true;
    dirty = true;
  }
});
