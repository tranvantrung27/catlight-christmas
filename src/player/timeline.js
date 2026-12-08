import { catMotion, ease } from '../scene/motion.js';
import { CUES } from '../scene/cues.js';
import { finale } from '../scene/finale.js';

export const DURATION = CUES.duration;
export const DEFAULT_SPEED = 1.5;
export const DEFAULT_OPTIONS = Object.freeze({
  density: 168, bloom: .68, snow: true, window: true, tree: true, gifts: true, lights: true, dust: true,
});

export function sceneFrame(time, options) {
  const pose = catMotion(time);
  return {
    uTime: time,
    uCat: ease(0, 1.5, time),
    uTrace: 1.06 * ease(1.06, CUES.outline, time) - .015,
    uLift: ease(CUES.eyesOpen, CUES.burst, time),
    uBurstAge: time - CUES.burst,
    uRoom: ease(CUES.burst, CUES.roomReady, time),
    uWindowInk: 1.3 * ease(CUES.window, 13.0, time),
    uTreeInk: 1.3 * ease(CUES.tree, 12.8, time),
    uGiftInk: 1.3 * ease(CUES.gifts, 13.65, time),
    uWindowFlight: ease(CUES.burst, CUES.window, time),
    uTreeFlight: ease(CUES.burst, CUES.tree, time),
    uGiftFlight: ease(CUES.burst, CUES.gifts, time),
    uSnow: Number(options.snow),
    uWindow: Number(options.window),
    uTree: Number(options.tree),
    uGifts: Number(options.gifts),
    uLights: Number(options.lights),
    uDust: Number(options.dust),
    ...pose,
    ...finale(time, options, pose),
  };
}

export class Timeline {
  time = 0;
  speed = DEFAULT_SPEED;
  playing = true;

  advance(seconds) {
    if (this.playing) this.time = (this.time + seconds * this.speed) % DURATION;
    return this.time;
  }

  seek(seconds) {
    this.time = Math.max(0, Math.min(DURATION, seconds));
  }

  replay() {
    this.time = 0;
    this.playing = true;
  }
}
