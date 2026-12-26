// For a scene that is painted anew for every picture: a canvas that fills the head of the page, a clock, and light.
export const TAU = Math.PI * 2;
const clamp = (value, low = 0, high = 1) => Math.min(high, Math.max(low, value));
export const mix = (a, b, t) => a + (b - a) * t;
const ease = t => (t = clamp(t), t * t * (3 - 2 * t));
/** 0 before `from`, 1 after `to`, smooth in between */
export const during = (t, from, to) => ease((t - from) / (to - from));

const LIGHTS = new Map();
/** A round light. Each color is painted once and then only drawn larger or smaller, because painting it anew is slow. */
export function glowing(c, x, y, r, rgb, strength) {
  if (strength <= 0) return;
  let light = LIGHTS.get(rgb);
  if (!light) {
    LIGHTS.set(rgb, light = document.createElement("canvas")), light.width = light.height = 256;
    const paint = light.getContext("2d"), fill = paint.createRadialGradient(128, 128, 0, 128, 128, 128);
    fill.addColorStop(0, `rgb(${rgb})`), fill.addColorStop(.3, `rgba(${rgb}, .45)`), fill.addColorStop(1, `rgba(${rgb}, 0)`);
    paint.fillStyle = fill, paint.fillRect(0, 0, 256, 256);
  }
  const before = c.globalCompositeOperation, alpha = c.globalAlpha;
  c.globalCompositeOperation = "lighter", c.globalAlpha = Math.min(1, strength), c.drawImage(light, x - r, y - r, 2 * r, 2 * r), c.globalCompositeOperation = before, c.globalAlpha = alpha;
}

/** Runs a scene. It is `width` x `height` units, stands on the foot of the picture, and `focus` is the x that stays in
 *  sight on a narrow screen. `draw(c, time)` paints the picture
 *  at a second. `calm` is the second that is shown to whoever wants no motion. `?scene=9.8` holds any scene at that second. */
export function play({ width, height, focus, calm, draw }) {
  const canvas = document.querySelector(".scene > canvas"), context = canvas.getContext("2d");
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches, asked = new URLSearchParams(location.search).get("scene");
  let scale = 0, dpr = 1, wide = 0, high = 0, shown = true, last = null, clock = Number(asked) || (still ? calm : 0);

  function show() {
    const room = wide / scale, middle = room >= width ? width / 2 : clamp(mix(focus, width / 2, clamp((room - 600) / (width - 600))), room / 2, width - room / 2);
    context.setTransform(1, 0, 0, 1, 0, 0), context.clearRect(0, 0, canvas.width, canvas.height);
    context.setTransform(scale * dpr, 0, 0, scale * dpr, (wide / 2 - middle * scale) * dpr, (high - height * scale) * dpr);
    draw(context, clock);
  }
  function fit() {
    const box = canvas.getBoundingClientRect();
    if (box.width === wide && box.height === high) return;
    [wide, high] = [box.width, box.height];
    dpr = Math.min(devicePixelRatio || 1, 1.5), scale = Math.max(.56, wide / width, high / height);
    canvas.width = Math.round(wide * dpr), canvas.height = Math.round(high * dpr);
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
