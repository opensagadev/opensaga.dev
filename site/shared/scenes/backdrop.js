// Scenes of silhouettes: rows of land that never repaint, and shapes that only move by transform and opacity, which the
// browser does on its own thread. Nothing here runs for every picture.
export const range = n => Array.from({ length: n }, (_, i) => i);
const mix = (a, b, share) => a + (b - a) * share;
const still = matchMedia("(prefers-reduced-motion: reduce)").matches, asked = new URLSearchParams(location.search).get("scene");

/** A shape as part of a row: its foot stands on (x, y), and it looks the other way with flip -1. */
export const stand = (shape, x, y, size, flip = 1) => `<g transform="translate(${x} ${y}) scale(${size * flip} ${size}) translate(${-shape.w / 2} ${-shape.h})">${shape.svg.replace(/^<svg[^>]*>|<\/svg>$/g, "")}</g>`;
/** Haze that thickens from y down to the foot of the picture. */
export function mist(color, y, strength) {
  const id = `mist-${color.slice(1)}-${y}`;
  return `<defs><linearGradient id="${id}" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="${color}" stop-opacity="0"/><stop offset="1" stop-color="${color}" stop-opacity="${strength}"/></linearGradient></defs><rect y="${y}" width="1600" height="${800 - y}" fill="url(#${id})"/>`;
}

export function dice(seed) {
  return () => {
    seed = seed + 0x6d2b79f5 | 0;
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

/** The way through [second, x, y, size] as a smooth curve: where it is at second t, or nothing outside of it. */
function along(points, t) {
  const n = points.findIndex(([when], i) => i && when >= t);
  if (n < 1 || t < points[0][0]) return null;
  const [a, b, c, d] = [points[Math.max(0, n - 2)], points[n - 1], points[n], points[Math.min(points.length - 1, n + 1)]];
  const u = (t - b[0]) / (c[0] - b[0]);
  return [1, 2, 3].map(i => {
    const from = (c[i] - a[i]) / (c[0] - a[0]) * (c[0] - b[0]), to = (d[i] - b[i]) / (d[0] - b[0]) * (c[0] - b[0]);
    return (2 * u ** 3 - 3 * u * u + 1) * b[i] + (u ** 3 - 2 * u * u + u) * from + (3 * u * u - 2 * u ** 3) * c[i] + (u ** 3 - u * u) * to;
  });
}

/** Sets a scene of 1600 x 800 units on the foot of the picture. `focus` is the x that stays in sight on a narrow screen,
 *  `calm` the second shown to whoever wants no motion; `?scene=9.8` holds any second. `build` fills it with the tools below. */
export function backdrop({ focus, calm, build }) {
  const scene = document.querySelector(".scene"), stage = scene.querySelector(".backdrop");
  let k = 1, playing = [], wide = 0;

  const play = (el, frames, seconds, more = {}) => playing.push(el.animate(frames, { duration: seconds * 1000, iterations: Infinity, ...more }));
  const add = (parent, cls, style = "") => {
    const el = document.createElement("div");
    el.className = cls, el.style.cssText = style;
    return parent.appendChild(el);
  };
  const tools = {
    play, add,
    px: units => `${(units * k).toFixed(2)}px`,
    /** A row of land, or anything else that stands still, from `top` down: the smaller it is, the less there is to blend. */
    row(body, color, top = 0, low = 800) {
      const el = add(stage, "row", `color: ${color}; top: ${top * k}px; height: ${(low - top) * k}px`);
      el.innerHTML = `<svg viewBox="0 ${top} 1600 ${low - top}">${body}</svg>`;
      return el;
    },
    /** A shape on a layer of its own, `size` as large as drawn, with its middle (or its foot) on the origin. */
    put(shape, size, color, foot = false, parent = stage) {
      const w = shape.w * size * k, h = shape.h * size * k;
      const el = add(parent, "mover", `color: ${color}; width: ${w}px; height: ${h}px; margin: ${foot ? -h : -h / 2}px 0 0 ${-w / 2}px`);
      el.innerHTML = shape.svg;
      return el;
    },
    /** Straight from one x to another at `speed` units a second, over and over; it is `share` of the way there at first. */
    walk(el, from, to, y, speed, share = 0, flip = 1) {
      const seconds = Math.abs(to - from) / speed, at = x => `translate(${x * k}px, ${y * k}px) scaleX(${flip})`;
      play(el, [{ transform: at(from) }, { transform: at(to) }], seconds, { delay: -share * seconds * 1000 });
    },
    /** Along [second, x, y, size] in a round of `loop` seconds, its nose ahead; out of sight before and after. */
    fly(el, points, loop, lean = 1) {
      const frames = [{ offset: 0, opacity: 0, transform: `translate(${points[0][1] * k}px, ${points[0][2] * k}px) scale(${points[0][3]})` }];
      const start = points[0][0], end = points.at(-1)[0], many = Math.ceil((end - start) * 6);
      for (let n = 0; n <= many; n++) {
        const t = mix(start, end, n / many), [x, y, size] = along(points, t), [bx, by] = along(points, Math.max(start, t - .06)), [ax, ay] = along(points, Math.min(end, t + .06));
        const back = ax < bx, turn = Math.atan2((ay - by) * lean, Math.abs(ax - bx) + 1e-6) * (back ? -1 : 1);
        const pose = { offset: t / loop, transform: `translate(${x * k}px, ${y * k}px) rotate(${turn}rad) scale(${back ? -size : size}, ${size})` };
        if (!n) frames.push({ ...pose, opacity: 0 });
        frames.push({ ...pose, opacity: 1 });
        if (n === many) frames.push({ ...pose, opacity: 0 }, { ...pose, offset: 1, opacity: 0 });
      }
      play(el, frames, loop);
    },
    /** Bolts of light from (x, y) by (dx, dy) in the units of `parent`, at each of the seconds in a round of `loop`. */
    shoot(parent, x, y, dx, dy, color, seconds, loop, takes = .55, long = 34) {
      const turn = Math.atan2(dy, dx), at = share => `translate(${(x + dx * share) * k}px, ${(y + dy * share) * k}px) rotate(${turn}rad)`;
      for (const when of seconds) {
        const el = add(parent, "bolt", `--c: ${color}; width: ${long * k}px; height: ${2.6 * k}px`), a = when / loop, b = (when + takes) / loop;
        play(el, [{ offset: 0, opacity: 0, transform: at(0) }, { offset: a, opacity: 0, transform: at(0) }, { offset: a, opacity: 1, transform: at(0) },
          { offset: b, opacity: 1, transform: at(1) }, { offset: b, opacity: 0, transform: at(1) }, { offset: 1, opacity: 0, transform: at(1) }], loop);
      }
    },
    /** A flash that swells and dies, for what a bolt hits. */
    flash(x, y, size, color, seconds, loop, parent = stage) {
      const el = add(parent, "flash", `--c: ${color}; width: ${size * 2 * k}px; height: ${size * 2 * k}px; margin: ${-size * k}px 0 0 ${-size * k}px`);
      const at = grown => `translate(${x * k}px, ${y * k}px) scale(${grown})`, frames = [{ offset: 0, opacity: 0, transform: at(.2) }];
      for (const when of seconds) frames.push({ offset: when / loop, opacity: 0, transform: at(.2) }, { offset: (when + .07) / loop, opacity: 1, transform: at(.7) }, { offset: (when + .9) / loop, opacity: 0, transform: at(1.1) });
      play(el, [...frames, { offset: 1, opacity: 0, transform: at(.2) }], loop);
    },
    /** Stars, more of them high up, for a row. */
    stars(many, low, seed) {
      const random = dice(seed);
      return `<g fill="#fff">${range(many).map(() => `<circle cx="${(random() * 1600).toFixed(1)}" cy="${(random() ** 1.4 * low).toFixed(1)}" r="${[.5, .7, .9, 1.4][Math.floor(random() * 4)]}" fill-opacity="${(.2 + .75 * random()).toFixed(2)}"/>`).join("")}</g>`;
    },
  };

  function fit() {
    const { width, height } = scene.getBoundingClientRect(), high = Math.min(height, parseFloat(getComputedStyle(stage).getPropertyValue("--high")) || height);
    if (width === wide) return;
    const now = playing[0]?.currentTime ?? 0;
    wide = width, k = Math.max(.56, width / 1600, high / 800);
    const room = width / k, middle = room >= 1600 ? 800 : Math.min(1600 - room / 2, Math.max(room / 2, mix(focus, 800, Math.min(1, Math.max(0, (room - 600) / 1000)))));
    stage.style.cssText = `width: ${1600 * k}px; height: ${800 * k}px; left: ${width / 2 - middle * k}px`;
    for (const one of playing) one.cancel();
    playing = [], stage.replaceChildren(), build(tools);
    const hold = asked !== null ? Number(asked) * 1000 : still ? calm * 1000 : null;
    for (const one of playing) hold === null ? one.startTime = document.timeline.currentTime - now : (one.pause(), one.currentTime = hold);
  }
  new ResizeObserver(fit).observe(scene), fit();
  if (still || asked !== null) return;
  new IntersectionObserver(([entry]) => { for (const one of playing) entry.isIntersecting ? one.play() : one.pause(); }).observe(scene);
}
