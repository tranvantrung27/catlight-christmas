import { CUES } from './cues.js';
import { ease } from './motion.js';

export function finale(time, options, pose) {
  const tap = time - CUES.tap;
  const swingTime = Math.max(0, tap);
  const swing = 1.05 * Math.sin(5.8 * swingTime) * Math.exp(-.74 * swingTime);
  const reach = options.tree ? ease(-1.26, 0, tap) * (1 - ease(.06, .82, tap)) : 0;
  const tracking = options.tree ? ease(-1.75, -.52, tap) * (1 - ease(2.3, 3.2, tap)) : 0;
  const fall = ease(CUES.snowStart, CUES.landing, time);
  const age = time - CUES.sneeze;
  const watch = options.snow ? ease(CUES.snowStart, CUES.snowStart + .75, time) * (1 - ease(-.22, .18, age)) : 0;
  const sniff = options.snow ? ease(-.68, -.15, age) * (1 - ease(-.15, .03, age)) : 0;
  const sneeze = options.snow ? ease(-.10, .055, age) * (1 - ease(.055, .43, age)) : 0;
  const sleep = ease(CUES.settle, 33, time);
  const drowsy = ease(29.25, 30.55, time) * (1 - ease(30.55, 31.08, time));
  const gazeX = pose.uGazeX + tracking * (.73 + .55 * swing);
  return {
    uReach: reach,
    uSwing: swing,
    uTapAge: tap,
    uFall: fall,
    uSneezeAge: age,
    uSneeze: sneeze,
    uSleep: sleep,
    uDissolve: ease(CUES.dissolve, 39.1, time),
    uGreeting: [ease(36.75, CUES.greeting, time),
      ease(36.6, 37.6, time) * (1 - ease(42.75, CUES.duration, time))],
    uYaw: (pose.uYaw + .5 * tracking) * (1 - sleep),
    uGazeX: gazeX + watch * (.58 * Math.sin(fall * 8) - .24) * (1 - fall),
    uGazeY: pose.uGazeY - .91 * tracking + watch * (.88 - 1.67 * fall),
    uBlink: Math.max(pose.uBlink, sneeze, .42 * sniff, .78 * drowsy, ease(30.9, 32.4, time)),
    uMouth: Math.max(pose.uMouth, .86 * sneeze),
    uEar: pose.uEar + .063 * sneeze - .033 * sniff + .045 * sleep,
    uWhisker: pose.uWhisker + sneeze * 1.05 - .48 * sleep,
    uHeadLift: pose.uHeadLift - .023 * tracking + .034 * sniff - .075 * sneeze - .063 * sleep,
    uTilt: pose.uTilt * (1 - sleep) + .104 * tracking - .11 * sneeze - .18 * sleep,
    uTail: pose.uTail * (1 - sleep),
  };
}
