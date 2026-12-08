import { CUES } from './cues.js';

const TAU = 2 * Math.PI;
const PURR_LEAD = .33;

function pulse(time, start, end) {
  if (time <= start || time >= end) return 0;
  return Math.sin(Math.PI * (time - start) / (end - start)) ** 1.48;
}

export function trillEnvelope(age) {
  return Math.max(.65 * pulse(age, 0, .36), pulse(age, .30, CUES.trillDuration));
}

export function renderWakeVoice(sampleRate) {
  let phase = 0;
  let seed = 59411;
  let breath = 0;
  return elapsed => {
    const age = elapsed - PURR_LEAD;
    const purr = pulse(age, -PURR_LEAD, CUES.trillDuration + .26);
    const buzz = .42 + .58 * (.5 + .5 * Math.sin(TAU * (24.9 * elapsed + .31 * elapsed * elapsed))) ** 2;
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    breath += .046 * (seed / 2147483648 - 1 - breath);
    const rumble = .077 * purr * buzz * (
      Math.sin(TAU * 91 * elapsed) + .41 * Math.sin(TAU * 158 * elapsed) + 1.2 * breath
    );
    const first = pulse(age, 0, .36);
    const second = pulse(age, .30, CUES.trillDuration);
    const pitch = 248 + first * 148 + second * 251 - 37 * Math.max(0, age)
      + 12 * Math.sin(TAU * 14.1 * elapsed);
    phase += TAU * pitch / sampleRate;
    const trill = .244 * trillEnvelope(age) * (.72 + .28 * buzz) * (
      .75 * Math.sin(phase) + .45 * Math.sin(2 * phase + .21)
      + .26 * Math.sin(3 * phase + .34) + .088 * Math.sin(5 * phase) + .25 * breath
    );
    return rumble + trill;
  };
}

export const WAKE_VOICE_START = CUES.trill - PURR_LEAD;
export const WAKE_VOICE_DURATION = PURR_LEAD + CUES.trillDuration + .26;
