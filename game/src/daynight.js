// The day-night rhythm: the clock that changes what is safe.
// Dawn breaks, the day is for gathering, dusk warns, and the night belongs
// to the shades. Survive the fifth night and the sixth dawn is the win.

import { DAY } from './config.js';

export const PHASE_DAWN = 'dawn';
export const PHASE_DAY = 'day';
export const PHASE_DUSK = 'dusk';
export const PHASE_NIGHT = 'night';

/** Which part of the day `time` (seconds into the day) is in. */
export function phaseAt(time) {
  if (time < DAY.dawn) return PHASE_DAWN;
  if (time < DAY.dawn + DAY.day) return PHASE_DAY;
  if (time < DAY.dawn + DAY.day + DAY.dusk) return PHASE_DUSK;
  return PHASE_NIGHT;
}

/** True while shades are out: dusk's last breath and the whole night. */
export function isNight(time) {
  return phaseAt(time) === PHASE_NIGHT;
}

/**
 * How dark the world is, 0 (full day) to 1 (deep night). Dusk and dawn
 * ramp it smoothly so the light change reads on screen.
 */
export function darknessAt(time) {
  const phase = phaseAt(time);
  if (phase === PHASE_DAY) return 0;
  if (phase === PHASE_NIGHT) return 1;
  if (phase === PHASE_DUSK) {
    const t = (time - DAY.dawn - DAY.day) / DAY.dusk;
    return t * t;
  }
  const t = time / DAY.dawn;
  return 1 - t * t;
}

/** The sky's tint at this moment: warm day, ember dusk, cold night. */
export function skyAt(time) {
  const d = darknessAt(time);
  const phase = phaseAt(time);
  if (phase === PHASE_DUSK) {
    return { r: 226, g: 122, b: 62, a: 0.24 + d * 0.1 };
  }
  if (phase === PHASE_DAWN) {
    return { r: 255, g: 196, b: 120, a: 0.16 + (1 - d) * 0.08 };
  }
  return { r: 12, g: 22, b: 52, a: d * 0.42 };
}

/** A short label for the HUD's day dial, e.g. "DAY 2" or "NIGHT 3". */
export function dayLabel(day, time) {
  const phase = phaseAt(time);
  if (phase === PHASE_NIGHT) return `NIGHT ${day}`;
  if (phase === PHASE_DUSK) return `DUSK · DAY ${day}`;
  if (phase === PHASE_DAWN) return `DAWN · DAY ${day}`;
  return `DAY ${day}`;
}

/** Where the sun/moon sits on its arc, 0 (risen) to 1 (set). */
export function sunArc(time) {
  const span = DAY.dawn + DAY.day + DAY.dusk;
  if (time < span) return time / span;
  return (time - span) / DAY.night;
}
