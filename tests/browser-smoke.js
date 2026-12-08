import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtemp, open, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as wait } from 'node:timers/promises';
import { DEFAULT_SPEED, DURATION } from '../src/player/timeline.js';

const browser = process.env.CHROME_PATH ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const output = process.env.FRAME_DIR ?? tmpdir();
const profile = await mkdtemp(join(tmpdir(), 'catlight-chrome-'));
const testPort = process.env.CATLIGHT_TEST_PORT ?? '4183';
const url = 'http://127.0.0.1:' + testPort;
const server = spawn(process.execPath, ['server.js'], {
  env: { ...process.env, PORT: testPort }, stdio: 'ignore', windowsHide: true,
});
const chrome = spawn(browser, [
  '--headless=new', '--no-first-run', '--no-default-browser-check', '--remote-debugging-port=0',
  '--autoplay-policy=' + (process.env.CATLIGHT_BLOCK_AUTOPLAY ? 'document-user-activation-required' : 'no-user-gesture-required'),
  '--user-data-dir=' + profile,
  ...(process.env.CATLIGHT_GPU === '1' ? ['--enable-gpu'] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader']),
  '--disable-background-timer-throttling', '--disable-renderer-backgrounding', 'about:blank',
], { stdio: 'ignore', windowsHide: true });
try {
  let port;
  for (let retries = 0; retries < 100 && !port; retries++) {
    try { port = (await readFile(join(profile, 'DevToolsActivePort'), 'utf8')).split('\n')[0]; }
    catch { await wait(100); }
  }
  assert.ok(port, 'Chrome DevTools did not start');
  const [tab] = (await (await fetch('http://127.0.0.1:' + port + '/json/list')).json()).filter(item => item.type === 'page');
  const client = new WebSocket(tab.webSocketDebuggerUrl);
  await new Promise(resolve => client.addEventListener('open', resolve, { once: true }));

  const requests = new Map();
  const exceptions = [];
  let nextId = 0;
  client.addEventListener('message', ({ data }) => {
    const message = JSON.parse(data);
    if (message.method === 'Runtime.exceptionThrown') {
      const details = message.params.exceptionDetails;
      exceptions.push(details.exception?.description ?? details.text);
    }
    const request = requests.get(message.id);
    if (!request) return;
    requests.delete(message.id);
    if (message.error) request.reject(new Error(message.error.message));
    else request.resolve(message.result);
  });
  function send(method, params = {}) {
    return new Promise((resolve, reject) => {
      const id = ++nextId;
      requests.set(id, { resolve, reject });
      client.send(JSON.stringify({ id, method, params }));
    });
  }
  async function evaluate(expression, awaitPromise = false) {
    const { result, exceptionDetails } = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise, userGesture: true });
    if (exceptionDetails) throw new Error(exceptionDetails.exception?.description ?? exceptionDetails.text);
    return result.value;
  }
  async function capture(name) {
    const { data } = await send('Page.captureScreenshot', { format: 'png' });
    await writeFile(join(output, 'catlight-' + name + '.png'), Buffer.from(data, 'base64'));
  }

  await send('Runtime.enable');
  await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1240, height: 840, deviceScaleFactor: 1, mobile: false });
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  await send('Page.navigate', { url });
  await wait(2300);
  const initialAudio = await send('Runtime.evaluate', {
    expression: "document.querySelector('#sound').getAttribute('aria-pressed')",
  });
  assert.equal(initialAudio.result.value, process.env.CATLIGHT_BLOCK_AUTOPLAY ? 'false' : 'true');
  assert.equal(await evaluate("document.querySelector('#error').textContent"), '');
  assert.equal(await evaluate("document.querySelector('#play').getAttribute('aria-label')"), 'Phát');
  const seek = time => evaluate("document.querySelector('#seek').value=" + time + ";document.querySelector('#seek').dispatchEvent(new Event('input'))");
  assert.equal(await evaluate("Number(document.getElementById('seek').max)"), DURATION);
  for (const time of [7.18, 19.78, 19.96, 26.48, 33.5, 36.6, 38.2, 41, 43.98]) {
    await seek(time);
    await wait(300);
    await capture(time);
  }
  await evaluate(`(() => {
    window.audioStarts = [];
    const start = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (when, offset) {
      window.audioStarts.push([this.context.state, offset, this.buffer.numberOfChannels, this.playbackRate.value]);
      return start.call(this, when, offset);
    };
    if (document.getElementById('sound').getAttribute('aria-pressed') === 'false') {
      document.getElementById('art').click();
    }
  })()`);
  await wait(650);
  assert.equal(await evaluate("document.querySelector('#sound').getAttribute('aria-pressed')"), 'true');
  await seek(6.08);
  await evaluate("document.querySelector('#play').click()");
  await wait(430);
  assert.deepEqual(await evaluate("window.audioStarts.at(-1)"), ['running', 6.08, 2, DEFAULT_SPEED]);
  await evaluate("document.querySelector('#sound').click();document.querySelector('#play').click()");
  assert.equal(await evaluate("document.querySelector('#sound').getAttribute('aria-pressed')"), 'false');
  await evaluate("document.querySelector('#developer').click()");
  await wait(350);
  assert.ok(parseInt(await evaluate("document.querySelector('#glyphs').textContent"), 10) > 0);
  await seek(18);
  await evaluate("document.querySelector('#play').click()");
  await wait(2200);
  const metrics = await evaluate("['fps','frame-time','glyphs','particles','resolution'].map(id=>document.getElementById(id).textContent)");
  const adapter = await evaluate(`(() => {
    const gl = document.getElementById('art').getContext('webgl2');
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    return ext && gl.getParameter(ext.UNMASKED_RENDERER_WEBGL);
  })()`);
  console.log(adapter, metrics);
  await evaluate("document.querySelector('#play').click()");
  await evaluate("document.querySelector('[data-layer=tree]').click();document.querySelector('#density').value=220;document.querySelector('#density').dispatchEvent(new Event('input'))");
  await wait(250);
  assert.equal(await evaluate("document.querySelector('[data-layer=tree]').checked"), false);
  assert.equal(await evaluate("document.querySelector('#density-value').value"), '220');
  await evaluate("document.querySelector('[data-layer=tree]').click();document.querySelector('#cinema').click()");
  assert.equal(await evaluate("getComputedStyle(document.querySelector('.transport')).display"), 'none');
  await send('Input.dispatchKeyEvent', { type:'keyDown', key:'Escape', code:'Escape', windowsVirtualKeyCode:27 });
  assert.equal(await evaluate("document.querySelector('#screen').classList.contains('cinematic')"), false);
  await evaluate("document.activeElement.blur();document.querySelector('#developer').click()");
  await send('Emulation.setDeviceMetricsOverride', { width: 375, height: 812, deviceScaleFactor: 1, mobile: true });
  await wait(300);
  assert.equal(await evaluate("document.documentElement.scrollWidth"), 375);
  await capture('mobile');
  if (process.env.CATLIGHT_VIDEO === '1') {
    await send('Emulation.setDeviceMetricsOverride', { width: 1240, height: 840, deviceScaleFactor: 1, mobile: false });
    const save = process.env.CATLIGHT_SAVE_VIDEO === '1';
    const portrait = await evaluate(`(async()=>{
      const {Renderer} = await import('/src/engine/renderer.js');
      const {sceneFrame,DEFAULT_OPTIONS} = await import('/src/player/timeline.js');
      const canvas = document.createElement('canvas');
      canvas.width=1080; canvas.height=1920;
      const engine=new Renderer(canvas);
      engine.draw(sceneFrame(18,DEFAULT_OPTIONS),DEFAULT_OPTIONS);
      const png=canvas.toDataURL('image/png');
      engine.dispose();
      return png.split(',')[1];
    })()`, true);
    await writeFile(join(output, 'catlight-portrait.png'), Buffer.from(portrait,'base64'));
    const video = await evaluate(`(async()=>{
      const {recordScene} = await import('/src/player/export.js');
      const {DEFAULT_OPTIONS} = await import('/src/player/timeline.js');
      const results = [];
      for (const [format, duration] of [['vertical',${DURATION}],['horizontal',2]]) {
        const blob = await recordScene({format,options:DEFAULT_OPTIONS,duration});
        const element = document.createElement('video');
        const url = URL.createObjectURL(blob);
        element.src = url;
        await new Promise((resolve,reject)=>{element.onloadedmetadata=resolve;element.onerror=reject});
        results.push([blob.size, blob.type, element.videoWidth, element.videoHeight, element.duration]);
        if (${save} && format === 'vertical') window.capturedClip = blob;
        URL.revokeObjectURL(url);
      }
      return results;
    })()`, true);
    assert.ok(video[0][0] > 50_000);
    assert.deepEqual(video[0].slice(2, 4), [1080, 1920]);
    assert.deepEqual(video[1].slice(2, 4), [1920, 1080]);
    assert.ok(Math.abs(video[0][4] - DURATION) < .5);
    console.log('Video export', video);
    if (save) {
      const extension = video[0][1].startsWith('video/mp4') ? 'mp4' : 'webm';
      const path = join(output, 'catlight-christmas-vertical.' + extension);
      const file = await open(path, 'w');
      try {
        const chunkSize = 4 * 1024 * 1024;
        for (let offset = 0; offset < video[0][0]; offset += chunkSize) {
          const base64 = await evaluate(`new Promise((resolve,reject)=>{
            const reader=new FileReader();
            reader.onload=()=>resolve(reader.result.split(',')[1]);
            reader.onerror=reject;
            reader.readAsDataURL(window.capturedClip.slice(${offset},${offset + chunkSize}));
          })`,true);
          await file.write(Buffer.from(base64, 'base64'));
        }
      } finally {
        await file.close();
      }
      console.log('Saved', path);
    }
  }
  if (process.env.CATLIGHT_EMBED_URL) {
    const embedURL = new URL(process.env.CATLIGHT_EMBED_URL);
    assert.notEqual(embedURL.origin, url);
    await send('Emulation.setDeviceMetricsOverride', { width: 1100, height: 700, deviceScaleFactor: 1, mobile: false });
    await evaluate(`new Promise(resolve=>{
      const frame=document.createElement('iframe');
      frame.style='width:92vw;height:90vh;border:0';
      frame.src=${JSON.stringify(embedURL.href)};
      frame.onload=()=>resolve(true);
      document.getElementById('studio').hidden=true;
      document.body.prepend(frame);
    })`, true);
    await wait(800);
    const tree = await send('Page.getFrameTree');
    const frameId = tree.frameTree.childFrames[0].frame.id;
    const world = await send('Page.createIsolatedWorld', { frameId });
    const check = await send('Runtime.evaluate', {
      contextId: world.executionContextId,
      expression: "document.querySelectorAll('canvas').length===1 && !document.querySelector('button,nav,header') && document.querySelector('output').textContent===''",
    });
    assert.equal(check.result.value, true);
    await capture('embed');
  }
  assert.deepEqual(exceptions, []);
  client.close();
} finally {
  chrome.kill();
  server.kill();
}
