import assert from 'node:assert/strict';
import test from 'node:test';
import { catMotion } from '../src/scene/motion.js';
import { DEFAULT_OPTIONS, DURATION, sceneFrame, Timeline } from '../src/player/timeline.js';
import { CUES } from '../src/scene/cues.js';
import { synthesizeScore } from '../src/scene/score.js';
import { renderWakeVoice, WAKE_VOICE_START } from '../src/scene/wake-voice.js';

test('timeline follows elapsed time and speed, pauses, and wraps at the end', () => {
  const timeline = new Timeline();
  timeline.seek(DURATION - .5);
  timeline.speed = 2;
  assert.equal(timeline.advance(.5), .5);
  timeline.playing = false;
  assert.equal(timeline.advance(2), .5);
  timeline.seek(200);
  assert.equal(timeline.time, DURATION);
  timeline.replay();
  assert.equal(timeline.time, 0);
  assert.equal(timeline.playing, true);
});

test('paw contact precedes the damped swing and respects the tree layer', () => {
  const frame = time => sceneFrame(time, DEFAULT_OPTIONS);
  assert.equal(frame(CUES.tap).uReach, 1);
  assert.equal(frame(CUES.tap).uSwing, 0);
  assert.ok(frame(CUES.tap + .24).uSwing > .7);
  assert.ok(Math.abs(frame(CUES.tap + 4).uSwing) < .1);
  assert.equal(sceneFrame(CUES.tap, { ...DEFAULT_OPTIONS, tree: false }).uReach, 0);
});

test('snow lands, triggers the sneeze, and gives way to sleep and stardust', () => {
  const frame = time => sceneFrame(time, DEFAULT_OPTIONS);
  assert.equal(frame(CUES.landing).uFall, 1);
  const peak = CUES.sneeze + .055;
  assert.equal(frame(peak).uBlink, 1);
  assert.ok(frame(peak).uMouth > .7);
  assert.equal(sceneFrame(peak, { ...DEFAULT_OPTIONS, snow: false }).uMouth, 0);
  assert.equal(frame(33).uSleep, 1);
  assert.equal(frame(33).uBlink, 1);
  assert.equal(frame(CUES.dissolve).uDissolve, 0);
  assert.deepEqual(frame(CUES.greeting).uGreeting, [1, 1]);
  assert.deepEqual(frame(DURATION).uGreeting, [1, 0]);
  assert.equal(frame(DURATION).uDissolve, 1);
});

test('scene reveal is staggered and honors independent layer toggles', () => {
  assert.equal(sceneFrame(0, DEFAULT_OPTIONS).uCat, 0);
  assert.equal(sceneFrame(7, DEFAULT_OPTIONS).uRoom, 0);
  const middle = sceneFrame(12, DEFAULT_OPTIONS);
  assert.ok(middle.uRoom > 0 && middle.uRoom < 1);
  const settled = sceneFrame(18, { ...DEFAULT_OPTIONS, tree: false, snow: false });
  assert.equal(settled.uRoom, 1);
  assert.equal(settled.uTree, 0);
  assert.equal(settled.uSnow, 0);
  assert.equal(settled.uWindow, 1);
});

test('a blink closes and reopens with eased eyelid motion', () => {
  assert.equal(catMotion(16.45).uBlink, 1);
  assert.equal(catMotion(16.3).uBlink, 0);
  assert.ok(catMotion(16.4).uBlink > 0 && catMotion(16.4).uBlink < 1);
  assert.equal(catMotion(16.62).uBlink, 0);
});

test('the outline starts when the meteor lands and finishes before the first wake-up', () => {
  assert.ok(sceneFrame(.9, DEFAULT_OPTIONS).uTrace < 0);
  assert.ok(sceneFrame(2.5, DEFAULT_OPTIONS).uTrace > .5);
  assert.ok(sceneFrame(3.4, DEFAULT_OPTIONS).uTrace > 1);
  assert.equal(catMotion(5.5).uBlink, 1);
  assert.ok(catMotion(6.2).uBlink > 0 && catMotion(6.2).uBlink < 1);
  assert.equal(catMotion(7.3).uBlink, 0);
  assert.equal(catMotion(7.64).uBlink, 1);
  assert.equal(catMotion(7.82).uBlink, 0);
});

test('the spark lifts after the eyes open, and its branches reach the backdrop before drawing it', () => {
  assert.equal(sceneFrame(CUES.eyesOpen, DEFAULT_OPTIONS).uLift, 0);
  const launch = sceneFrame(CUES.burst, DEFAULT_OPTIONS);
  assert.equal(launch.uLift, 1);
  assert.equal(launch.uWindowInk, 0);
  assert.equal(launch.uTreeInk, 0);
  const arrival = sceneFrame(CUES.window, DEFAULT_OPTIONS);
  assert.equal(arrival.uWindowFlight, 1);
  assert.equal(arrival.uWindowInk, 0);
  assert.ok(arrival.uTreeInk > 0);
  assert.equal(arrival.uGiftInk, 0);
  const room = sceneFrame(CUES.roomReady, DEFAULT_OPTIONS);
  assert.ok(room.uWindowInk > 1 && room.uTreeInk > 1 && room.uGiftInk > 1);
});

test('the synthesized score is stereo and accents the burst at its scene cue', () => {
  const rate = 8000;
  const [left, right] = synthesizeScore(rate, DURATION);
  const energy = (channel, from, to) => {
    const samples = channel.subarray(Math.round(from * rate), Math.round(to * rate));
    return samples.reduce((sum, sample) => sum + sample * sample, 0) / samples.length;
  };
  assert.equal(left.length, rate * DURATION);
  assert.equal(energy(left, 0, CUES.meteor), 0);
  assert.ok(energy(right, .4, .8) > energy(left, .4, .8));
  assert.ok(energy(left, CUES.burst + .04, CUES.burst + .19) > energy(left, 7.3, 7.45) * 2);
  assert.ok(Math.abs(left.at(-1)) < .00001 && Math.abs(right.at(-1)) < .00001);
});

test('the Christmas melody starts on the tree cue with three distinct E notes', () => {
  const rate = 8000;
  const [left] = synthesizeScore(rate, DURATION);
  const tone = (at, frequency) => {
    const start = Math.round(at * rate);
    let sine = 0;
    let cosine = 0;
    for (let i = 0; i < rate * .13; i++) {
      const phase = 2 * Math.PI * frequency * i / rate;
      sine += left[start + i] * Math.sin(phase);
      cosine += left[start + i] * Math.cos(phase);
    }
    return Math.hypot(sine, cosine);
  };
  for (const beat of [0, .48, .96]) {
    const at = CUES.tree + beat + .045;
    assert.ok(tone(at, 659.25) > tone(at, 698.46) * 4);
    assert.ok(tone(at, 659.25) > tone(at - .21, 659.25) * 1.55);
  }
});

test('the meow sound and mouth movement share a cue and close cleanly', () => {
  const { meow, meowDuration } = CUES;
  assert.equal(catMotion(meow - .10).uMouth, 0);
  assert.ok(catMotion(meow + .16).uMouth > .95);
  assert.ok(catMotion(meow + .16).uHeadLift > .020);
  assert.equal(catMotion(meow + meowDuration + .01).uMouth, 0);
  const rate = 8000;
  const [left] = synthesizeScore(rate, DURATION);
  const peak = (start, end) => Math.max(...left.subarray(start * rate, end * rate).map(Math.abs));
  assert.ok(peak(meow + .08, meow + .29) > peak(meow - .15, meow - .04) * 1.55);
});

test('the cat wakes asymmetrically and follows the spark with its eyes before it bursts', () => {
  assert.ok(catMotion(5.90).uWakeLidBias > .12);
  assert.equal(catMotion(CUES.eyesOpen).uWakeLidBias, 0);
  assert.ok(catMotion(7.18).uGazeX > catMotion(6.55).uGazeX + .12);
  assert.ok(catMotion(7.18).uGazeY < catMotion(6.55).uGazeY);
  assert.ok(catMotion(7.18).uHeadLift > .035);
  assert.equal(catMotion(CUES.burst + .02).uTrill, 0);
});

test('the waking trill uses the same two pulses as the cat motion', () => {
  const rate = 8000;
  const sound = renderWakeVoice(rate);
  const signal = Float32Array.from({ length: rate * 2 }, (_, i) => sound(i / rate));
  const peak = (from, to) => Math.max(...signal.subarray(from * rate, to * rate).map(Math.abs));
  const offset = CUES.trill - WAKE_VOICE_START;
  assert.ok(catMotion(CUES.trill - .01).uTrillAge < 0);
  assert.equal(catMotion(CUES.trill).uTrillAge, 0);
  assert.ok(catMotion(CUES.trill + .18).uTrill > .63);
  assert.ok(catMotion(CUES.trill + .63).uTrill > .97);
  assert.ok(peak(offset + .56, offset + .72) > peak(.04, .22) * 2);
  assert.equal(peak(1.63, 1.8), 0);
});
