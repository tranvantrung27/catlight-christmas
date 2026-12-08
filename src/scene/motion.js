import { CUES } from './cues.js';
import { trillEnvelope } from './wake-voice.js';

const TAU = Math.PI * 2;
const blinks = [7.64, 10.91, 13.33, 16.45, 16.85, 20.2, 23.51, 25.9];

export function ease(min, max, value) {
  const t = Math.max(0, Math.min(1, (value - min) / (max - min)));
  return t * t * (3 - 2 * t);
}

function gesture(time, center, attack, release) {
  return ease(center - attack, center, time) * (1 - ease(center, center + release, time));
}

export function catMotion(time) {
  const leadingLid = ease(CUES.wake, 6.35, time);
  const trailingLid = ease(CUES.wake + .19, CUES.eyesOpen, time);
  const wake = (leadingLid + trailingLid) * .5;
  const movement = ease(3.18, 5.55, time);
  const focus = ease(6.03, 6.65, time) * (1 - ease(7.79, 8.22, time));
  const flight = ease(CUES.eyesOpen, CUES.burst, time);
  const flightArc = 4 * flight * (1 - flight);
  const curiosity = gesture(time, 7.19, .93, .90);
  const wakeDip = gesture(time, 5.80, .24, .43);
  const trill = trillEnvelope(time - CUES.trill);
  const yaw = movement * (.65 * Math.sin(time * .56) + .26 * Math.sin(time * .87 + .5)) + .72 * focus;
  const blink = Math.max(...blinks.map((center, index) => gesture(time, center, .095, .112 + (index % 3) * .025)));
  const followTree = ease(8.02, 8.50, time) * (1 - ease(9.6, 10.2, time));
  const followSnow = ease(17.1, 17.58, time) * (1 - ease(18.44, 19.05, time));
  const meow = time - CUES.meow;
  const mouth = ease(-.055, .115, meow) * (1 - ease(.27, CUES.meowDuration, meow));
  const liftHead = gesture(time, CUES.meow + .12, .25, .57);
  return {
    uBreath: movement * (.5 + .5 * Math.sin(time * TAU / 3.5)),
    uYaw: yaw,
    uTilt: movement * (.047 * Math.sin(time * .71) + .018 * Math.sin(time * .29)) - .065 * liftHead
      + .135 * curiosity - .060 * wakeDip,
    uBlink: Math.max(1 - wake, blink, .22 * mouth, .10 * trill),
    uWakeLidBias: .5 * (leadingLid - trailingLid) * (1 - blink),
    uEyeAlert: focus * (.48 + .52 * flightArc),
    uPupilScale: 1 - .25 * focus + .11 * curiosity + .12 * (1 - wake),
    uTrill: trill,
    uTrillAge: time - CUES.trill,
    uMeowAge: meow,
    uMouth: mouth,
    uHeadLift: .029 * liftHead + .041 * curiosity - .019 * wakeDip,
    uGazeX: .86 * followTree - .68 * followSnow + .12 * yaw + focus * (.53 + .42 * flightArc),
    uGazeY: focus * (.87 - .50 * flightArc) + .30 * followTree + .65 * followSnow,
    uEar: .043 * (gesture(time, 8.1, .12, .34) + gesture(time, 17.5, .15, .31) - gesture(time, 22.2, .15, .32))
      + .023 * gesture(time, CUES.meow + .026, .102, .25),
    uEarFocus: .044 * gesture(time, 6.27, .37, .36) - .047 * gesture(time, 6.70, .22, .42) + .031 * curiosity,
    uTail: movement * (.70 * Math.sin(time * 1.47) + .30 * Math.sin(time * .91 + .6)) + .24 * curiosity,
    uWhisker: Math.sin(time * 2.18) * .62 + yaw * .38 + mouth * .43 + .47 * trill,
  };
}

