// What the drawn scenes of the project pages share: a canvas that fills the head of the page, a clock, and light.
export const TAU = Math.PI * 2;
const clamp = (value, low = 0, high = 1) => Math.min(high, Math.max(low, value));
export const mix = (a, b, t) => a + (b - a) * t;
const ease = t => (t = clamp(t), t * t * (3 - 2 * t));
/** 0 before `from`, 1 after `to`, smooth in between */
export const during = (t, from, to) => ease((t - from) / (to - from));

export function dice(seed) {
  return () => {
    seed = seed + 0x6d2b79f5 | 0;
    let n = Math.imul(seed ^ seed >>> 15, 1 | seed);
    n = n + Math.imul(n ^ n >>> 7, 61 | n) ^ n;
    return ((n ^ n >>> 14) >>> 0) / 4294967296;
  };
}

export function glowing(c, x, y, r, rgb, strength) {
  if (strength <= 0) return;
  const before = c.globalCompositeOperation, fill = c.createRadialGradient(x, y, 0, x, y, r);
  fill.addColorStop(0, `rgba(${rgb}, ${strength})`), fill.addColorStop(.3, `rgba(${rgb}, ${strength * .45})`), fill.addColorStop(1, `rgba(${rgb}, 0)`);
  c.globalCompositeOperation = "lighter", c.fillStyle = fill, c.fillRect(x - r, y - r, 2 * r, 2 * r), c.globalCompositeOperation = before;
}

export function bolt(c, x, y, turn, long, color) {
  c.save(), c.translate(x, y), c.rotate(turn), c.globalCompositeOperation = "lighter", c.lineCap = "round";
  for (const [width, alpha] of [[8, .22], [4, .5], [1.8, 1]]) c.strokeStyle = width < 2 ? "#fff" : color, c.globalAlpha = alpha, c.lineWidth = width, c.beginPath(), c.moveTo(0, 0), c.lineTo(long, 0), c.stroke();
  c.restore();
}

/** Where something is that flies through `points`, each [second, x, y, size]. */
/** A flight as points in time; between them a smooth curve. Gives the place, the course and the size. */
export function flight(points, t) {
  if (t <= points[0][0] || t >= points.at(-1)[0]) return null;
  const at = when => {
    let n = points.findIndex(point => point[0] > when) - 1;
    n = clamp(n < 0 ? points.length - 2 : n, 0, points.length - 2);
    const p = [points[Math.max(0, n - 1)], points[n], points[n + 1], points[Math.min(points.length - 1, n + 2)]], u = (when - p[1][0]) / (p[2][0] - p[1][0]);
    return [1, 2, 3].map(k => .5 * (2 * p[1][k] + (p[2][k] - p[0][k]) * u + (2 * p[0][k] - 5 * p[1][k] + 4 * p[2][k] - p[3][k]) * u * u + (3 * p[1][k] - p[0][k] - 3 * p[2][k] + p[3][k]) * u ** 3));
  };
  const [x, y, size] = at(t), [aheadX, aheadY] = at(Math.min(t + .04, points.at(-1)[0] - .001));
  return { x, y, size, turn: Math.atan2(aheadY - y, aheadX - x) };
}

export function burst(c, x, y, size, since) {
  if (since < 0 || since > 1.3) return;
  const fade = 1 - since / 1.3;
  glowing(c, x, y, size * (50 + 90 * since), "255, 170, 80", fade ** 2);
  c.save(), c.globalCompositeOperation = "lighter", c.strokeStyle = `rgba(255, 200, 130, ${fade * .7})`, c.lineWidth = 2.5 * fade + .3;
  c.beginPath(), c.ellipse(x, y, size * 120 * Math.sqrt(since), size * 34 * Math.sqrt(since), -.2, 0, TAU), c.stroke(), c.restore();
  for (let n = 0; n < 12; n++) {
    const a = n * 2.4, far = size * since * (60 + n * 9);
    c.fillStyle = n % 3 ? "#56617f" : "#ffc27a", c.globalAlpha = fade, c.fillRect(x + Math.cos(a) * far, y + Math.sin(a) * far + 60 * since * since, 5 * size, 3 * size);
  }
  c.globalAlpha = 1;
}

/** Stars, more of them high up. */
export function stars(c, seed, width, low, many = 420) {
  const random = dice(seed);
  c.fillStyle = "#fff";
  for (let n = 0; n < many; n++) {
    c.globalAlpha = .2 + .75 * random();
    c.beginPath(), c.arc(random() * width, random() ** 1.4 * low, [.5, .7, .9, 1.4][Math.floor(random() * 4)], 0, TAU), c.fill();
  }
  c.globalAlpha = 1;
}

/** A small ship, dark with a little light on its edges: 0 is slender with swept wings, 1 is a broad crescent. */
export function craft(c, x, y, size, turn, roll, kind) {
  const open = .35 + .65 * Math.abs(Math.cos(roll));
  c.save(), c.translate(x, y), c.rotate(turn), c.scale(size, size);
  if (kind) glowing(c, -16, 0, 34, "255, 110, 80", .9);
  else for (const side of [-1, 1]) glowing(c, -44, 9 * side * open, 26, "140, 205, 255", .9);
  c.fillStyle = "#02040a", c.strokeStyle = "rgba(165, 205, 245, .6)", c.lineWidth = 1.4, c.lineJoin = "round", c.beginPath();
  if (kind) c.moveTo(24, 0), c.quadraticCurveTo(14, 30 * open, -30, 44 * open), c.quadraticCurveTo(-8, 20 * open, -14, 0), c.quadraticCurveTo(-8, -20 * open, -30, -44 * open), c.quadraticCurveTo(14, -30 * open, 24, 0);
  else c.moveTo(62, 0), c.quadraticCurveTo(20, 8, 4, 8), c.lineTo(-34, 36 * open), c.lineTo(-46, 36 * open), c.lineTo(-34, 8), c.lineTo(-46, 6), c.lineTo(-46, -6), c.lineTo(-34, -8), c.lineTo(-46, -36 * open), c.lineTo(-34, -36 * open), c.lineTo(4, -8), c.quadraticCurveTo(20, -8, 62, 0);
  c.closePath(), c.fill(), c.stroke(), c.restore();
}

/** Runs a scene. It is `width` x `height` units, stands on the foot of the picture, and `focus` is the x that stays in
 *  sight on a narrow screen. `layers` are painted once; `draw(c, time, layers)` paints the picture at a second.
 *  `calm` is the second that is shown to whoever wants no motion. `?scene=9.8` holds any scene at that second. */
export function play({ width, height, focus, calm, layers: painters, draw }) {
  const canvas = document.querySelector(".scene > canvas"), context = canvas.getContext("2d");
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches, asked = new URLSearchParams(location.search).get("scene");
  let scale = 0, dpr = 1, wide = 0, high = 0, layers = {}, shown = true, last = null, clock = Number(asked) || (still ? calm : 0);

  function layer(paint) {
    const made = document.createElement("canvas"), sharp = Math.min(scale * dpr, 1.5);
    made.width = width * sharp, made.height = height * sharp;
    const c = made.getContext("2d");
    c.scale(sharp, sharp), paint(c);
    return made;
  }
  function show() {
    const room = wide / scale, middle = room >= width ? width / 2 : clamp(mix(focus, width / 2, clamp((room - 600) / (width - 600))), room / 2, width - room / 2);
    context.setTransform(1, 0, 0, 1, 0, 0), context.clearRect(0, 0, canvas.width, canvas.height);
    context.setTransform(scale * dpr, 0, 0, scale * dpr, (wide / 2 - middle * scale) * dpr, (high - height * scale) * dpr);
    draw(context, clock, layers);
  }
  function fit() {
    const box = canvas.getBoundingClientRect();
    if (box.width === wide && box.height === high) return;
    const before = scale * dpr;
    [wide, high] = [box.width, box.height];
    dpr = Math.min(devicePixelRatio || 1, 2), scale = Math.max(.56, wide / width, high / height);
    canvas.width = Math.round(wide * dpr), canvas.height = Math.round(high * dpr);
    if (Math.abs(before - scale * dpr) > .02) layers = Object.fromEntries(Object.entries(painters).map(([name, paint]) => [name, layer(paint)]));
    show();
  }
  function tick(now) {
    if (!shown || document.hidden) return last = null;
    if (last !== null) clock += Math.min(.1, (now - last) / 1000);
    last = now, show(), requestAnimationFrame(tick);
  }
  new ResizeObserver(fit).observe(canvas), fit();
  if (still || asked) return;
  const go = () => { if (shown && !document.hidden && last === null) requestAnimationFrame(tick); };
  new IntersectionObserver(([entry]) => { shown = entry.isIntersecting, go(); }).observe(canvas);
  document.addEventListener("visibilitychange", go);
}
