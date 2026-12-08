import { synthesizeScore } from '../scene/score.js';
import { DURATION } from './timeline.js';

let score;
let scoreRate;
const buffers = new WeakMap();

function createAudioContext() {
  const Context = globalThis.AudioContext ?? globalThis.webkitAudioContext;
  if (!Context) throw new Error('Trình duyệt chưa hỗ trợ âm thanh Web Audio.');
  return new Context();
}

function scoreBuffer(context) {
  if (buffers.has(context)) return buffers.get(context);
  if (scoreRate !== context.sampleRate) {
    score = synthesizeScore(context.sampleRate, DURATION);
    scoreRate = context.sampleRate;
  }
  const buffer = context.createBuffer(2, score[0].length, scoreRate);
  score.forEach((channel, index) => buffer.copyToChannel(channel, index));
  buffers.set(context, buffer);
  return buffer;
}

export class SceneAudio {
  async enable() {
    this.context ??= createAudioContext();
    await this.context.resume();
    scoreBuffer(this.context);
  }

  sync(playing, time, speed) {
    this.stop();
    if (!playing || this.context?.state !== 'running') return;
    this.source = this.context.createBufferSource();
    this.source.buffer = scoreBuffer(this.context);
    this.source.loop = true;
    this.source.connect(this.context.destination);
    this.source.playbackRate.value = speed;
    this.source.start(0, time % DURATION);
  }

  stop() {
    if (!this.source) return;
    this.source.stop();
    this.source.disconnect();
    this.source = undefined;
  }
}
