import { CUES } from './cues.js';
import { renderWakeVoice, WAKE_VOICE_START, WAKE_VOICE_DURATION } from './wake-voice.js';

const TAU = Math.PI * 2;
const pitch = note => 440 * 2 ** ((note - 69) / 12);
const unit = value => Math.min(1, Math.max(0, value));
const smooth = value => { const x = unit(value); return x * x * (3 - 2 * x); };

const CAROL_BEAT = .48;
// Each bar pairs a bass/chord voicing with [MIDI pitch, beats] for the melody.
const JINGLE_BELLS = [
  [[48, 60, 64, 67], [[76, 1], [76, 1], [76, 2]]],
  [[48, 60, 64, 67], [[76, 1], [76, 1], [76, 2]]],
  [[48, 60, 64, 67], [[76, 1], [79, 1], [72, 1], [74, 1]]],
  [[48, 60, 64, 67], [[76, 4]]],
  [[53, 60, 65, 69], [[77, 1], [77, 1], [77, 1], [77, 1]]],
  [[48, 60, 64, 67], [[77, 1], [76, 1], [76, 1], [76, 1]]],
  [[43, 59, 62, 67], [[76, .5], [79, .5], [79, 1], [77, 1], [74, 1]]],
  [[48, 60, 64, 67], [[72, 4]]],
];

export function synthesizeScore(sampleRate, duration = CUES.duration) {
  const length = Math.ceil(sampleRate * duration);
  const left = new Float32Array(length);
  const right = new Float32Array(length);

  function layer(start, seconds, pan, render) {
    const from = Math.round(start * sampleRate);
    const count = Math.max(0, Math.min(length - from, Math.ceil(seconds * sampleRate)));
    const angle = (pan + 1) * Math.PI / 4;
    const l = Math.cos(angle);
    const r = Math.sin(angle);
    for (let i = 0; i < count; i++) {
      const voice = render(i / sampleRate);
      left[from + i] += l * voice;
      right[from + i] += r * voice;
    }
  }

  function bell(at, note, volume, pan, decay = .64) {
    const frequency = pitch(note);
    layer(at, decay * 5, pan, time => {
      const phase = TAU * frequency * time;
      const fundamental = Math.sin(phase);
      const shimmer = .32 * Math.sin(phase * 2.008) + .14 * Math.sin(phase * 3.99);
      return volume * smooth(time / .017) * Math.exp(-time / decay)
        * (fundamental + shimmer * Math.exp(-time * 4.5));
    });
  }

  function sweep(at, seconds, volume, from, to, pan, impact = false) {
    let seed = (at * 29731 + 1) >>> 0;
    let haze = 0;
    layer(at, seconds, pan, time => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      const noise = (seed / 4294967296) * 2 - 1;
      haze += (.018 + .13 * smooth(time / seconds)) * (noise - haze);
      const phase = TAU * (from * time + (to - from) * time * time / (2 * seconds));
      const envelope = impact
        ? smooth(time / .025) * Math.exp(-7.4 * time / seconds)
        : Math.sin(Math.PI * unit(time / seconds)) ** 1.45;
      return volume * envelope * (haze * .82 + Math.sin(phase) * .21 + Math.sin(phase * 2.02) * .07);
    });
  }

  function pluck(at, note, volume, pan, length) {
    const frequency = pitch(note);
    layer(at, length + .14, pan, time => {
      const phase = TAU * frequency * time;
      const body = Math.sin(phase) + .36 * Math.sin(phase * 2) * Math.exp(-time * 9);
      const shape = smooth(time / .025) * (1 - smooth((time - length) / .14));
      return volume * body * shape * Math.exp(-time * 3);
    });
  }

  function sleigh(at, accent, pan) {
    const length = .17;
    layer(at, length, pan, time => {
      const ring = Math.sin(TAU * 2171 * time) + .56 * Math.sin(TAU * 3059 * time)
        + .38 * Math.sin(TAU * 3769 * time);
      return accent * smooth(time / .008) * Math.exp(-time * 32) * ring;
    });
  }

  function catCall() {
    const onset = CUES.meow;
    const duration = CUES.meowDuration;
    let phase = 0;
    let breath = 0;
    let seed = 22631;
    const resonance = (harmonic, center, width) => 1 / (1 + ((harmonic - center) / width) ** 2);
    layer(onset, duration, -.18, time => {
      const t = time / duration;
      const opening = smooth(t / .26);
      const rounding = smooth((t - .43) / .54);
      const frequency = 408 + 290 * opening - 327 * rounding
        + (11 + 10 * rounding) * Math.sin(TAU * (7.1 * time + .35 * time * time));
      phase += TAU * frequency / sampleRate;
      const f1 = 334 + 466 * opening - 437 * rounding;
      const f2 = 1470 + 840 * opening - 1110 * rounding;
      let voice = .26 * Math.sin(phase);
      for (let harmonic = 1; harmonic <= 8; harmonic++) {
        const partial = frequency * harmonic;
        if (partial >= sampleRate * .47) break;
        const envelope = .30 * resonance(partial, f1, 220) + .48 * resonance(partial, f2, 380)
          + .15 * resonance(partial, 3180, 530);
        voice += Math.sin(phase * harmonic + harmonic * .22) * envelope / Math.sqrt(harmonic);
      }
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      const noise = (seed / 2147483648) - 1;
      breath += .28 * (noise - breath);
      const shape = smooth(t / .107) * (1 - smooth((t - .49) / .51));
      return .49 * shape * (voice + .067 * (noise - breath) * opening);
    });
  }

  sweep(CUES.meteor, 1.08, .23, 960, 245, .43);
  bell(CUES.contact, 88, .106, .11, .50);
  for (let i = 0; i < 11; i++) {
    const path = i / 10;
    bell(CUES.contact + .21 + path * 2.06, [83, 86, 88, 91, 93][i % 5],
      .027 + .015 * Math.sin(Math.PI * path), Math.cos(path * TAU) * .56, .32);
  }
  bell(CUES.outline, 76, .064, -.19, .84);
  bell(CUES.wake, 79, .035, -.18);
  bell(CUES.eyesOpen, 90, .034, .08, .65);
  layer(WAKE_VOICE_START, WAKE_VOICE_DURATION, -.15, renderWakeVoice(sampleRate));
  sweep(CUES.eyesOpen, CUES.burst - CUES.eyesOpen, .086, 160, 880, .18);
  sweep(CUES.burst, 1.17, .76, 153, 52, .03, true);
  bell(CUES.burst + .036, 91, .069, .20, .44);
  bell(CUES.window, 84, .019, -.57, .43);
  bell(CUES.gifts, 84, .020, .46, .42);
  pluck(3.66, 48, .040, 0, 1.4);
  pluck(5.52, 55, .028, -.15, 1.06);

  for (const [bar, [[bass, ...chord], melody]] of JINGLE_BELLS.entries()) {
    const start = CUES.tree + bar * CAROL_BEAT * 4;
    const finalBar = bar === JINGLE_BELLS.length - 1;
    let beat = 0;
    for (const [note, beats] of melody) {
      const at = start + beat * CAROL_BEAT;
      const decay = beats >= 2 ? .56 : .22;
      bell(at, note, beat === 0 ? .151 : .124, .10, decay);
      pluck(at + .008, note - 12, .029, -.12, beats * CAROL_BEAT * .67);
      bell(at + .102, note, .018, -.47, decay * .9);
      beat += beats;
    }
    pluck(start, bass, .094, -.13, finalBar ? 1.42 : .49);
    if (!finalBar) pluck(start + 2 * CAROL_BEAT, bass + 7, .067, -.16, .43);
    for (const offset of finalBar ? [0] : [1, 3]) {
      const at = start + offset * CAROL_BEAT;
      chord.forEach((note, index) => pluck(at + index * .020, note, .041, (index - 1) * .26, finalBar ? 1.34 : .37));
    }
    for (const tick of finalBar ? [0, .5, 1] : [0, .5, 1, 1.5, 2, 2.5, 3, 3.5]) {
      sleigh(start + tick * CAROL_BEAT, tick % 1 === 0 ? .027 : .018, tick % 1 === 0 ? .41 : -.43);
    }
  }

  const duckStart = Math.max(0, Math.floor((CUES.meow - .1) * sampleRate));
  const duckEnd = Math.min(length, Math.ceil((CUES.meow + CUES.meowDuration + .25) * sampleRate));
  for (let i = duckStart; i < duckEnd; i++) {
    const age = i / sampleRate - CUES.meow;
    const amount = smooth((age + .1) / .18) * (1 - smooth((age - .32) / .57));
    left[i] *= 1 - .59 * amount;
    right[i] *= 1 - .59 * amount;
  }
  bell(CUES.meow - .18, 95, .032, -.21, .22);
  catCall();
  bell(CUES.tap, 88, .092, .39, .40);
  bell(CUES.tap + .033, 95, .059, .34, .28);
  bell(CUES.tap + .54, 91, .036, .22, .32);
  bell(CUES.landing, 95, .044, -.15, .36);
  sweep(CUES.sneeze - .45, .39, .13, 230, 405, -.17);
  for (const [at, note] of [[24, 72], [25.1, 67], [27.1, 64], [28.4, 67], [30, 60], [32, 55]]) {
    pluck(at, note, .071, -.08, 1.1);
    bell(at + .06, note + 12, .031, .14, 1.08);
  }
  const sneezeStart = Math.floor((CUES.sneeze - .10) * sampleRate);
  const sneezeEnd = Math.min(length, Math.ceil((CUES.sneeze + .72) * sampleRate));
  for (let i = sneezeStart; i < sneezeEnd; i++) {
    const age = i / sampleRate - CUES.sneeze;
    const duck = 1 - .60 * smooth((age + .10) / .12) * (1 - smooth((age - .24) / .48));
    left[i] *= duck;
    right[i] *= duck;
  }
  sweep(CUES.sneeze, .62, 1.04, 630, 124, -.15, true);
  sweep(CUES.sneeze + .083, .35, .43, 870, 410, -.09);
  const stars = [72, 76, 79, 83, 84, 88, 91, 95, 96];
  stars.forEach((note, i) => bell(CUES.dissolve + i * .28, note, .038 - i * .003, -.5 + i * .12, .68));
  [72, 76, 79, 84].forEach((note, i) => bell(CUES.greeting - .19 + .085 * i, note, .057, -.4 + .25 * i, .73));

  for (let i = 0; i < length; i++) {
    const time = i / sampleRate;
    const release = 1 - smooth((time - (duration - 2.2)) / 2.2);
    left[i] = Math.tanh(left[i] * 1.25) * release;
    right[i] = Math.tanh(right[i] * 1.25) * release;
  }
  return [left, right];
}
