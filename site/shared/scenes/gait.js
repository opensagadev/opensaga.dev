// How the walker sets its feet: each stays where it stands while the hull moves on, then swings forward.
const THIGH = 50, SHIN = 52, STEP = 20, STAND = .68, PHASE = { a: 0, b: .5, c: .75, d: .25 };
export const ROUND = 4.4; // seconds for four steps
export const PACE = 2 * STEP / (STAND * ROUND); // units a second, for a walker as large as drawn

function joints(u) {
  const swing = (u - STAND) / (1 - STAND), down = swing < 0, ease = down ? 0 : swing * swing * (3 - 2 * swing);
  const x = down ? -STEP + 2 * STEP * u / STAND : STEP - 2 * STEP * ease, y = 99 - (down ? 0 : 13 * Math.sin(Math.PI * swing));
  const far = Math.min(THIGH + SHIN - .01, Math.hypot(x, y)), thigh = Math.atan2(x, y) - Math.acos((THIGH ** 2 + far ** 2 - SHIN ** 2) / (2 * THIGH * far));
  const shin = Math.atan2(x - THIGH * Math.sin(thigh), y - THIGH * Math.cos(thigh));
  return { thigh: -thigh, shin: thigh - shin, foot: shin };
}

export function stride(el, play, late = 0) {
  for (const [name, phase] of Object.entries(PHASE)) for (const joint of ["thigh", "shin", "foot"]) {
    const frames = Array.from({ length: 25 }, (_, n) => ({ transform: `rotate(${joints((n / 24 + phase + late) % 1)[joint].toFixed(4)}rad)` }));
    play(el.querySelector(`.leg.${name} .${joint}`), frames, ROUND);
  }
}
