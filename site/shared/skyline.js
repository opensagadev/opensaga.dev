// The front page's sky line: a temple, a city at night and a battle station in one picture, and a short story that
// repeats. Everything is drawn here. The scene is 2400 x 800 units with its middle in the middle of the page and its
// foot at the foot of the picture; what does not move is painted once into layers.
const WIDTH = 2400, HEIGHT = 800, LOOP = 27, TAU = Math.PI * 2;
const NIGHT = "#05070d"; // the page's own background: the nearest roofs melt into it
const BRICKS = ["#e5322d", "#f2b40c", "#2f7de0", "#43c47a", "#eef0f4", "#e8883a", "#b9a1ff"];

const canvas = document.querySelector(".skyline canvas"), context = canvas.getContext("2d");
const clamp = (value, low = 0, high = 1) => Math.min(high, Math.max(low, value));
const mix = (a, b, t) => a + (b - a) * t;
const ease = t => (t = clamp(t), t * t * (3 - 2 * t));
/** 0 before `from`, 1 after `to`, smooth in between */
const during = (t, from, to) => ease((t - from) / (to - from));

function dice(seed) {
  return () => {
    seed = seed + 0x6d2b79f5 | 0;
    let n = Math.imul(seed ^ seed >>> 15, 1 | seed);
    n = n + Math.imul(n ^ n >>> 7, 61 | n) ^ n;
    return ((n ^ n >>> 14) >>> 0) / 4294967296;
  };
}

// --- the ground of the chase: [left, right, height of the ground], from the temple's door to the last roof ---------

const STEPS = 6, TOP = 556, FOOT = 706;
const ground = [[560, 672, TOP]];
for (let n = 1; n < STEPS; n++) ground.push([672 + (n - 1) * 25, 672 + n * 25, TOP + n * 25]);
ground.push([797, 884, FOOT], [884, 1014, FOOT, "bridge"], [1014, 1104, 700], [1122, 1204, 716], [1226, 1322, 706], [1342, 1452, 722], [1474, 1600, 712]);
const LAST = 1580, HIT = 1392;

function sag(x) {
  return 13 * Math.sin(Math.PI * clamp((x - 884) / 130));
}

/** Where something that runs or rolls is: on the ground, or in the air between two pieces of it. */
function along(x, lift) {
  for (let n = 0; n < ground.length; n++) {
    const [left, right, y, kind] = ground[n], next = ground[n + 1];
    const wide = right - left, edge = next && next[2] !== y ? Math.min(9, wide / 3) : next && next[0] > right ? 8 : 0;
    const land = next ? next[0] + (next[2] !== y || next[0] > right ? 7 : 0) : 0;
    if (x <= right - edge || !next) return { y: y + (kind ? sag(x) : 0), air: 0 };
    if (x < land) {
      const t = (x - right + edge) / (land - right + edge), high = lift * clamp((land - right + edge) / 30, .35, 1);
      return { y: mix(y, next[2], t) - 4 * high * t * (1 - t), air: t };
    }
  }
}

// --- painting the layers -------------------------------------------------------------------------------------------

let scale = 1, dpr = 1, wide = 0, high = 0, layers = {};

function layer(paint) {
  const made = document.createElement("canvas"), sharp = Math.min(scale * dpr, 1.5);
  made.width = WIDTH * sharp;
  made.height = HEIGHT * sharp;
  const c = made.getContext("2d");
  c.scale(sharp, sharp);
  paint(c);
  return made;
}

function across(c, ...colors) { // from the jungle over the city to the station
  const fill = c.createLinearGradient(500, 0, 1900, 0);
  colors.forEach((color, n) => fill.addColorStop(n / (colors.length - 1), color));
  return fill;
}

function towers(c, random, from, to, low, high, lit) {
  const windows = [];
  for (let x = from; x < to;) {
    const w = 42 + random() * 58, h = low + random() * (high - low), top = HEIGHT - h, m = x + w / 2;
    c.rect(x, top, w, h);
    const roof = Math.floor(random() * 7);
    if (roof === 0) { // set back twice, with a needle
      c.rect(x + w * .14, top - 24, w * .72, 25);
      c.rect(x + w * .3, top - 46, w * .4, 23);
      c.moveTo(m - 2.5, top - 45), c.lineTo(m, top - 96), c.lineTo(m + 2.5, top - 45);
    } else if (roof === 1) { // an onion dome
      c.moveTo(x, top + 1);
      c.bezierCurveTo(x, top - w * .7, m, top - w * .55, m, top - w);
      c.bezierCurveTo(m, top - w * .55, x + w, top - w * .7, x + w, top + 1);
    } else if (roof === 2) { // a steep gable between two pinnacles
      c.moveTo(x + 5, top + 1), c.lineTo(m, top - w * .95), c.lineTo(x + w - 5, top + 1);
      for (const at of [x + 3, x + w - 3]) c.moveTo(at - 4, top + 1), c.lineTo(at, top - 30), c.lineTo(at + 4, top + 1);
    } else if (roof === 3) { // a water tank
      c.rect(m - 11, top - 27, 22, 18);
      c.moveTo(m - 14, top - 26), c.lineTo(m, top - 39), c.lineTo(m + 14, top - 26);
      for (const at of [-9, -1, 7]) c.rect(m + at, top - 10, 2, 11);
    } else if (roof === 4) { // battlements
      for (let n = 0; n < 4; n++) c.rect(x + n * w / 3.6, top - 9, w / 7, 10);
    } else if (roof === 5) {
      c.rect(x + w * .2, top - 14, w * .3, 15);
      c.rect(x + w * .7, top - 38, 1.6, 39);
    }
    if (lit) for (let y = top + 13; y < HEIGHT - 8; y += 16) for (let at = x + 8; at < x + w - 9; at += 11)
      if (random() < lit) windows.push([at, y, random()]);
    x += w + [-3, 0, 5, 12][Math.floor(random() * 4)];
  }
  return windows;
}

function glass(c, windows) {
  for (const [x, y, tone] of windows) {
    c.globalAlpha = .35 + .6 * tone;
    c.fillStyle = tone > .9 ? "#bfe0ff" : "#f0c766";
    c.fillRect(x, y, 4.5, 7);
  }
  c.globalAlpha = 1;
}

function palm(c, x, y, tall, size, lean = 1) {
  const topX = x + 20 * size * lean, topY = y - tall;
  c.beginPath();
  c.moveTo(x - 5 * size, y), c.quadraticCurveTo(x + 4 * size * lean, y - tall * .5, topX - 2 * size, topY);
  c.lineTo(topX + 2.5 * size, topY), c.quadraticCurveTo(x + 12 * size * lean, y - tall * .5, x + 5 * size, y);
  c.fill();
  for (const angle of [-172, -150, -122, -96, -66, -38, -14, 6]) {
    const a = angle * Math.PI / 180, reach = 60 * size, endX = topX + reach * Math.cos(a), endY = topY + reach * Math.sin(a) * .55 + 27 * size;
    const midX = topX + reach * .6 * Math.cos(a), midY = topY + reach * .72 * Math.sin(a) - 7 * size;
    c.beginPath(), c.moveTo(topX, topY), c.quadraticCurveTo(midX, midY - 6 * size, endX, endY);
    for (let n = 1; n <= 7; n++) { // the leaflets, back to the stem
      const t = 1 - n / 7, u = 1 - t, px = 2 * u * t * midX + u * u * topX + t * t * endX, py = 2 * u * t * midY + u * u * topY + t * t * endY;
      c.lineTo(px + 2 * size * Math.sign(Math.cos(a)), py + (3 + 9 * Math.sin(Math.PI * t)) * size), c.lineTo(px, py + 2 * size);
    }
    c.fill();
  }
}

function vines(c, random, x, y, w) {
  c.beginPath();
  for (let at = x + 2; at < x + w; at += 5 + random() * 9) {
    const long = 10 + random() * 44, bend = random() * 8 - 4;
    c.moveTo(at - 1.6, y), c.quadraticCurveTo(at + bend, y + long * .6, at + bend * .4, y + long), c.quadraticCurveTo(at + bend + 3, y + long * .5, at + 2.2, y);
    for (let n = 1; n < long / 9; n++) c.moveTo(at + bend * .5 + 3, y + n * 9), c.arc(at + bend * .5, y + n * 9, 2.8, 0, TAU);
  }
  c.fill();
}

const STATION = { x: 1650, y: 392, r: 306 }, DISH = { x: 1650 - 106, y: 392 - 122 };

function paintSky(c) {
  const random = dice(1977);
  let glow = c.createRadialGradient(560, 760, 20, 560, 760, 620);
  glow.addColorStop(0, "rgba(226, 108, 52, .62)"), glow.addColorStop(.35, "rgba(160, 58, 82, .36)"), glow.addColorStop(1, "rgba(80, 30, 110, 0)");
  c.fillStyle = glow, c.fillRect(0, 0, WIDTH, HEIGHT);
  glow = c.createRadialGradient(1650, 640, 60, 1650, 640, 760);
  glow.addColorStop(0, "rgba(58, 128, 176, .5)"), glow.addColorStop(.5, "rgba(38, 66, 140, .26)"), glow.addColorStop(1, "rgba(20, 30, 90, 0)");
  c.fillStyle = glow, c.fillRect(0, 0, WIDTH, HEIGHT);
  c.fillStyle = "#fff";
  for (let n = 0; n < 420; n++) {
    c.globalAlpha = .2 + .75 * random();
    c.beginPath(), c.arc(random() * WIDTH, random() ** 1.4 * 640, [.5, .7, .9, 1.4][Math.floor(random() * 4)], 0, TAU), c.fill();
  }
  c.globalAlpha = 1;

  const { x, y, r } = STATION;
  c.save();
  const halo = c.createRadialGradient(x, y, r * .95, x, y, r * 1.35);
  halo.addColorStop(0, "rgba(130, 175, 230, .2)"), halo.addColorStop(1, "rgba(130, 175, 230, 0)");
  c.fillStyle = halo, c.fillRect(x - r * 1.4, y - r * 1.4, r * 2.8, r * 2.8);
  c.beginPath(), c.arc(x, y, r, 0, TAU), c.clip();
  const body = c.createRadialGradient(x - r * .45, y - r * .55, r * .05, x - r * .1, y - r * .1, r * 1.15);
  body.addColorStop(0, "#8c9bbb"), body.addColorStop(.42, "#5a6890"), body.addColorStop(.75, "#2a3560"), body.addColorStop(1, "#121939");
  c.fillStyle = body, c.fillRect(x - r, y - r, 2 * r, 2 * r);
  for (let n = 0; n < 900; n++) { // plates, bent with the ball
    const up = random() * 2 - 1, side = random() * 2 - 1, half = Math.sqrt(1 - up * up);
    const w = (6 + random() * 44) * Math.cos(side * 1.4), h = (2 + random() * 9) * Math.sqrt(1 - up * up * .85);
    c.fillStyle = random() < .55 ? `rgba(8, 12, 36, ${.05 + random() * .16})` : `rgba(210, 225, 255, ${.02 + random() * .06})`;
    c.fillRect(x + Math.sin(side * Math.PI / 2) * half * r, y + up * r, w, h);
  }
  c.lineWidth = 1;
  for (const up of [-.86, -.68, -.44, -.2, .24, .46, .7, .88]) { // rings
    const half = Math.sqrt(1 - up * up) * r;
    c.strokeStyle = "rgba(6, 10, 30, .32)";
    c.beginPath(), c.ellipse(x, y + up * r, half, half * .06, 0, 0, Math.PI), c.stroke();
  }
  c.strokeStyle = "#0a0f26", c.lineWidth = 9; // the trench
  c.beginPath(), c.ellipse(x, y + 4, r, r * .06, 0, 0, Math.PI), c.stroke();
  c.strokeStyle = "rgba(190, 210, 255, .28)", c.lineWidth = 1.2;
  c.beginPath(), c.ellipse(x, y + 9.5, r, r * .06, 0, 0, Math.PI), c.stroke();
  c.save(); // the dish
  c.translate(DISH.x, DISH.y), c.rotate(-.7);
  const bowl = c.createLinearGradient(0, -80, 0, 80);
  bowl.addColorStop(0, "#111834"), bowl.addColorStop(.6, "#3c4970"), bowl.addColorStop(1, "#8492b4");
  c.fillStyle = bowl, c.beginPath(), c.ellipse(0, 0, 76, 68, 0, 0, TAU), c.fill();
  c.strokeStyle = "rgba(200, 215, 250, .3)", c.lineWidth = 2.5, c.stroke();
  c.strokeStyle = "rgba(8, 12, 34, .5)", c.lineWidth = 1.2;
  for (const size of [.72, .44]) c.beginPath(), c.ellipse(0, 0, 76 * size, 68 * size, 0, 0, TAU), c.stroke();
  for (let n = 0; n < 8; n++) c.beginPath(), c.moveTo(12 * Math.cos(n * TAU / 8), 11 * Math.sin(n * TAU / 8)), c.lineTo(75 * Math.cos(n * TAU / 8), 67 * Math.sin(n * TAU / 8)), c.stroke();
  c.restore();
  for (let n = 0; n < 240; n++) { // lights, more of them in the shade
    const a = random() * TAU, d = Math.sqrt(random()) * r * .97, px = x + d * Math.cos(a), py = y + d * Math.sin(a);
    if (px + py < x + y - 40 && random() < .8 || Math.hypot(px - DISH.x, py - DISH.y) < 84) continue;
    c.fillStyle = random() < .7 ? "rgba(255, 226, 160, .8)" : "rgba(170, 220, 255, .8)";
    c.fillRect(px, py, random() < .2 ? 3 : 1.5, 1.3);
  }
  const haze = c.createLinearGradient(0, y, 0, y + r);
  haze.addColorStop(0, "rgba(36, 62, 120, 0)"), haze.addColorStop(1, "rgba(38, 72, 130, .85)");
  c.fillStyle = haze, c.fillRect(x - r, y, 2 * r, r);
  c.restore();
}

function paintFar(c) {
  const random = dice(12);
  c.fillStyle = across(c, "#55294f", "#2c2458", "#23356c");
  c.beginPath(), c.moveTo(0, HEIGHT);
  for (let x = 0; x <= 960; x += 60) c.lineTo(x, 590 + x * .06 + random() * 70 - 60 * Math.exp(-(((x - 300) / 170) ** 2)));
  c.lineTo(1100, HEIGHT), c.fill();
  c.beginPath(), towers(c, random, 850, WIDTH, 120, 262, 0), c.fill();
  c.beginPath(); // a temple far away
  for (let n = 0; n < 7; n++) c.rect(300 + n * 13, 700 - n * 20, 200 - n * 26, 140);
  c.fill();
  haze(c, "rgba(74, 48, 112, .55)", 610);
}

function haze(c, color, top) {
  c.globalCompositeOperation = "source-atop";
  const fill = c.createLinearGradient(0, top, 0, HEIGHT);
  fill.addColorStop(0, "rgba(60, 50, 120, 0)"), fill.addColorStop(1, color);
  c.fillStyle = fill, c.fillRect(0, 0, WIDTH, HEIGHT);
  c.globalCompositeOperation = "source-over";
}

function paintMiddle(c) {
  const random = dice(39);
  c.fillStyle = across(c, "#2a1636", "#151442", "#101c44");
  c.beginPath(), c.moveTo(0, HEIGHT);
  for (let x = 0; x <= 1010; x += 24) c.lineTo(x, 690 + random() * 26 - 40 * Math.exp(-(((x - 380) / 110) ** 2)));
  c.lineTo(1010, HEIGHT), c.fill();
  for (const [x, tall, size, lean] of [[380, 74, .8, 1], [452, 60, .7, -1], [880, 74, .75, 1], [956, 92, .8, -1], [180, 90, 1, 1], [60, 70, .9, 1]]) palm(c, x, 700, tall, size, lean);
  c.beginPath();
  const windows = towers(c, random, 1000, WIDTH, 96, 196, .26);
  c.fill();
  haze(c, "rgba(60, 44, 130, .4)", 640);
  glass(c, windows);
}

/** The nearest row. `lit` paints it as a light shows it, to be laid over where one falls. */
function paintNear(c, lit) {
  const random = dice(5), stone = lit ? "#8c93bd" : "#0a0a16", roof = lit ? "#6d76a6" : NIGHT, edge = lit ? "#dfe7ff" : "#1d2146";
  const block = (x, y, w, color = stone) => { c.fillStyle = color, c.fillRect(x, y, w, HEIGHT - y), c.fillStyle = edge, c.fillRect(x, y, w, 1.5); };
  // the hill and the temple
  c.fillStyle = roof;
  c.beginPath(), c.moveTo(0, HEIGHT), c.lineTo(0, 742);
  for (let x = 0; x <= 380; x += 20) c.lineTo(x, 742 - x * .09 - random() * 7);
  c.lineTo(400, FOOT), c.lineTo(884, FOOT), c.bezierCurveTo(888, 740, 872, 760, 880, HEIGHT), c.fill();
  for (let n = STEPS; n >= 0; n--) block(547 - n * 25, TOP + n * 25, 125 + n * 50, n ? stone : stone);
  if (!lit) {
    c.fillStyle = "rgba(150, 110, 190, .05)";
    for (let n = 0; n < 130; n++) {
      const row = Math.floor(random() * 12), y = TOP + row * 12.5, half = 62 + Math.floor(row / 2) * 25;
      c.fillRect(610 - half + random() * (2 * half - 26), y + 1.5, 14 + random() * 12, 10.5);
    }
  }
  c.fillStyle = stone; // the shrine and its roof
  c.fillRect(566, TOP - 42, 28, 43), c.fillRect(626, TOP - 42, 28, 43);
  c.fillRect(556, TOP - 54, 108, 14), c.fillRect(572, TOP - 64, 76, 11), c.fillRect(590, TOP - 78, 40, 15);
  c.fillStyle = edge, c.fillRect(556, TOP - 54, 108, 1.5), c.fillRect(590, TOP - 78, 40, 1.5);
  c.fillStyle = roof;
  vines(c, random, 556, TOP - 41, 30), vines(c, random, 436, FOOT - 50, 24), vines(c, random, 748, FOOT - 50, 22);
  for (const [x, tall, size, lean] of [[418, 104, 1.05, -1], [372, 70, .85, 1], [300, 120, 1.15, 1], [846, 96, .95, 1], [120, 90, 1.1, 1]]) palm(c, x, FOOT + 6, tall, size, lean);
  // the roofs of the chase
  const windows = [];
  for (const [left, right, y, kind] of ground.slice(STEPS + 1)) {
    if (kind) continue;
    block(left, y, right - left, roof);
    c.fillStyle = roof, c.fillRect(left - 3, y, right - left + 6, 5);
    c.fillStyle = edge, c.fillRect(left - 3, y, right - left + 6, 1.4);
    for (let row = y + 17; row < HEIGHT - 6; row += 16) for (let x = left + 9; x < right - 9; x += 11) if (random() < .3) windows.push([x, row, random()]);
  }
  c.fillStyle = roof;
  vines(c, random, 1012, 703, 60), vines(c, random, 1124, 719, 26); // the jungle does not stop at the city
  palm(c, 1036, 703, 44, .5, -1);
  // what stands left and right of it
  c.beginPath(), windows.push(...towers(c, random, 1612, 1760, 74, 104, .3)), windows.push(...towers(c, random, 1960, WIDTH, 90, 170, .3)), c.fill();
  if (!lit) {
    const fade = windows.filter(([, y]) => y < HEIGHT - 10);
    glass(c, fade);
    const dark = c.createLinearGradient(0, 730, 0, HEIGHT);
    dark.addColorStop(0, "rgba(5, 7, 13, 0)"), dark.addColorStop(1, NIGHT);
    c.fillStyle = dark, c.fillRect(0, 730, WIDTH, 70);
  }
  if (lit) { // the light does not reach the street
    c.globalCompositeOperation = "destination-out";
    const dark = c.createLinearGradient(0, 715, 0, 785);
    dark.addColorStop(0, "rgba(0, 0, 0, 0)"), dark.addColorStop(1, "#000");
    c.fillStyle = dark, c.fillRect(0, 715, WIDTH, 85), c.globalCompositeOperation = "source-over";
  }
  // the tower on the right, with a beast of stone looking out
  c.fillStyle = roof;
  c.beginPath(), c.moveTo(1776, HEIGHT), c.lineTo(1776, 636), c.lineTo(1766, 628), c.lineTo(1766, 618), c.lineTo(1986, 618), c.lineTo(1986, 628), c.lineTo(1976, 636), c.lineTo(1976, HEIGHT), c.fill();
  c.beginPath(), c.moveTo(1770, 634), c.bezierCurveTo(1748, 640, 1736, 628, 1722, 630), c.lineTo(1712, 636), c.lineTo(1714, 627), c.bezierCurveTo(1716, 616, 1724, 611, 1733, 612);
  c.lineTo(1731, 601), c.lineTo(1739, 610), c.lineTo(1745, 599), c.lineTo(1748, 613), c.bezierCurveTo(1760, 608, 1772, 612, 1790, 618), c.fill();
  c.beginPath(), c.moveTo(1890, 619), c.lineTo(1896, 540), c.lineTo(1931, 430), c.lineTo(1966, 540), c.lineTo(1972, 619), c.fill();
  c.fillRect(1930, 396, 2, 40);
  c.fillStyle = edge, c.fillRect(1766, 618, 122, 1.5);
  if (!lit) {
    c.fillStyle = "#f0c766", c.globalAlpha = .75;
    for (const x of [1796, 1830, 1864]) c.beginPath(), c.moveTo(x, 700), c.lineTo(x, 664), c.quadraticCurveTo(x + 1, 655, x + 6, 650), c.quadraticCurveTo(x + 11, 655, x + 12, 664), c.lineTo(x + 12, 700), c.fill();
    c.globalAlpha = 1;
  }
}

// --- the cast ------------------------------------------------------------------------------------------------------

function limb(c, x, y, angle, bend, a, b) { // two bones from (x, y); an angle of 0 hangs down
  const kneeX = x + a * Math.sin(angle), kneeY = y + a * Math.cos(angle);
  const endX = kneeX + b * Math.sin(angle + bend), endY = kneeY + b * Math.cos(angle + bend);
  c.beginPath(), c.moveTo(x, y), c.lineTo(kneeX, kneeY), c.lineTo(endX, endY), c.stroke();
  return [endX, endY];
}

/** The man with the hat. `stride` is the phase of his run; `hang` lets him dangle from one arm. */
function explorer(c, x, y, stride, { lean = .32, run = 1, hang = false, color = "#020308", rim = null } = {}) {
  c.save(), c.translate(x, y), c.scale(1.28, 1.28);
  c.lineCap = c.lineJoin = "round";
  for (const [offset, tint] of rim ? [[-1.3, rim], [0, color]] : [[0, color]]) {
    c.save(), c.translate(0, offset);
    c.strokeStyle = c.fillStyle = tint;
    const hipY = -20.5 - Math.abs(Math.cos(stride)) * 1.6 * run, neckX = 14 * Math.sin(lean), neckY = hipY - 14 * Math.cos(lean);
    c.lineWidth = 4;
    for (const side of [0, Math.PI]) {
      const swing = Math.sin(stride + side) * run, back = Math.max(0, Math.cos(stride + side)) * run;
      const [footX, footY] = limb(c, 0, hipY, hang ? .25 + side * .1 : .12 * run + swing * .95, hang ? -.6 : -.18 - 1.45 * back, 10, 10.5);
      c.beginPath(), c.moveTo(footX, footY), c.lineTo(footX + 3.4, footY + (back > .5 ? 1.8 : 0)), c.stroke();
    }
    c.lineWidth = 7.5; // the jacket and its tail
    c.beginPath(), c.moveTo(0, hipY - 1), c.lineTo(neckX, neckY + 3), c.stroke();
    c.beginPath(), c.moveTo(-3.5, hipY - 7), c.lineTo(-8 - 3 * run, hipY + 2 + Math.sin(stride * 2) * run), c.lineTo(3, hipY + 1), c.fill();
    c.beginPath(), c.ellipse(-2.5, hipY + 1.5, 3.6, 3, 0, 0, TAU), c.fill(); // the bag
    c.lineWidth = 3.4;
    if (hang) limb(c, neckX, neckY + 2, Math.PI - .1, 0, 8, 9), limb(c, neckX, neckY + 2, .3, .5, 8, 7);
    else for (const side of [0, Math.PI]) limb(c, neckX, neckY + 2.5, -Math.sin(stride + side) * 1.05 * run, .25 + 1.25 * run, 8, 7.5);
    c.beginPath(), c.arc(neckX + 1.5, neckY - 5, 4.2, 0, TAU), c.fill();
    c.save(), c.translate(neckX + 1.5, neckY - 8), c.rotate(lean * .35);
    c.beginPath(), c.ellipse(0, 0, 8.8, 1.7, 0, 0, TAU), c.fill();
    c.beginPath(), c.moveTo(-5, 0), c.lineTo(-4.4, -5.6), c.quadraticCurveTo(-1, -7.4, 0, -5.6), c.quadraticCurveTo(2, -7.2, 4.4, -5), c.lineTo(5, 0), c.fill();
    c.restore(), c.restore();
  }
  c.restore();
}

function rock(c, x, y, r, turn, rim) {
  c.save(), c.translate(x, y - r);
  const body = c.createRadialGradient(-r * .4, -r * .6, r * .1, 0, 0, r);
  body.addColorStop(0, rim || "#4a3b5c"), body.addColorStop(.55, "#1d1628"), body.addColorStop(1, "#08070e");
  c.fillStyle = body, c.beginPath(), c.arc(0, 0, r, 0, TAU), c.fill();
  c.rotate(turn), c.strokeStyle = "rgba(0, 0, 0, .55)", c.lineWidth = 1.6;
  c.beginPath(), c.moveTo(-r * .8, -r * .2), c.lineTo(-r * .3, 0), c.lineTo(-r * .1, r * .5), c.lineTo(r * .3, r * .7);
  c.moveTo(r * .1, -r * .8), c.lineTo(r * .3, -r * .35), c.lineTo(r * .75, -r * .2), c.stroke();
  c.fillStyle = "rgba(0, 0, 0, .35)";
  for (const [px, py, size] of [[-.4, -.5, .13], [.45, .25, .17], [-.25, .4, .1]]) c.beginPath(), c.arc(px * r, py * r, size * r, 0, TAU), c.fill();
  c.restore();
}

/** On his ledge, the wind in his cape. */
function knight(c, x, y, size, time, wind) {
  c.save(), c.translate(x, y), c.scale(size, size);
  const wave = n => (3 + 7 * wind) * Math.sin(time * (2.1 + wind) - n * .9) * (n / 5);
  const hem = [0, 1, 2, 3, 4, 5].map(n => [-23 + n * 11.5 + wind * 7 * n + wave(n) * .7, -3 - wind * 3.2 * n + wave(n)]);
  const shape = () => {
    c.beginPath(), c.moveTo(-6.4, -92), c.lineTo(-5.8, -107), c.lineTo(-3, -98.5), c.lineTo(3, -98.5), c.lineTo(5.8, -107), c.lineTo(6.4, -92);
    c.quadraticCurveTo(6.4, -86, 4.5, -83.5), c.bezierCurveTo(12, -83, 19, -80, 21, -71);
    c.bezierCurveTo(25 + 5 * wind, -50, 27 + 20 * wind + wave(3), -28, ...hem[5]);
    for (let n = 4; n >= 0; n--) c.quadraticCurveTo((hem[n][0] + hem[n + 1][0]) / 2, (hem[n][1] + hem[n + 1][1]) / 2 - 7, ...hem[n]);
    c.bezierCurveTo(-24, -30, -24, -52, -20, -71), c.bezierCurveTo(-18, -80, -12, -83, -4.5, -83.5), c.quadraticCurveTo(-6.4, -86, -6.4, -92), c.closePath();
  };
  shape(), c.strokeStyle = "rgba(150, 180, 235, .75)", c.lineWidth = 2, c.stroke();
  c.fillStyle = "#04050b", c.fill();
  c.fillRect(-11, -12, 8, 12.5), c.fillRect(3, -12, 8, 12.5);
  c.fillStyle = "#e8f1ff";
  c.beginPath(), c.moveTo(-4.4, -92), c.lineTo(-1.2, -90.6), c.lineTo(-4, -90.2), c.moveTo(2.4, -92), c.lineTo(-.2, -90.6), c.lineTo(2.2, -90.2), c.fill();
  c.restore();
}

/** The same man in the air, the cape spread out. */
function glider(c, x, y, size, turn, flap) {
  c.save(), c.translate(x, y), c.rotate(turn), c.scale(size, size);
  c.beginPath(), c.moveTo(-6, -9), c.lineTo(-5, -20), c.lineTo(-2, -12), c.lineTo(2, -12), c.lineTo(5, -20), c.lineTo(6, -9);
  for (const side of [1, -1]) {
    const tip = [side * 62, -10 - flap * 14], hem = [[side * 45, 12], [side * 27, 17], [side * 10, 25], [0, 40]];
    if (side > 0) {
      c.quadraticCurveTo(30, -14 - flap * 10, ...tip), c.quadraticCurveTo(48, -1, ...hem[0]), c.quadraticCurveTo(34, 5, ...hem[1]), c.quadraticCurveTo(16, 9, ...hem[2]), c.lineTo(...hem[3]);
    } else {
      c.lineTo(...hem[2]), c.quadraticCurveTo(-16, 9, ...hem[1]), c.quadraticCurveTo(-34, 5, ...hem[0]), c.quadraticCurveTo(-48, -1, ...tip), c.quadraticCurveTo(-30, -14 - flap * 10, -6, -9);
    }
  }
  c.closePath(), c.strokeStyle = "rgba(150, 180, 235, .7)", c.lineWidth = 1.6, c.stroke(), c.fillStyle = "#04050b", c.fill();
  c.restore();
}

function helicopter(c, x, y, size, side, tilt, time) {
  c.save(), c.translate(x, y), c.rotate(tilt), c.scale(size * side, size); // it looks to +x
  c.fillStyle = "#04050c", c.strokeStyle = "rgba(140, 165, 225, .55)", c.lineWidth = 1.4;
  c.beginPath(), c.moveTo(34, 4), c.bezierCurveTo(36, -9, 20, -15, 2, -14), c.lineTo(-14, -13), c.bezierCurveTo(-22, -9, -28, -5, -62, -6);
  c.lineTo(-66, -20), c.lineTo(-71, -20), c.lineTo(-69, 1), c.lineTo(-24, 4), c.bezierCurveTo(-18, 13, -6, 15, 10, 14), c.bezierCurveTo(24, 13, 32, 11, 34, 4);
  c.stroke(), c.fill();
  c.fillStyle = "rgba(150, 190, 255, .3)", c.beginPath(), c.moveTo(31, 0), c.bezierCurveTo(30, -8, 20, -11, 12, -11), c.lineTo(12, 0), c.fill();
  c.fillStyle = "#04050c", c.fillRect(-18, 20, 48, 2), c.fillRect(-8, 13, 2, 8), c.fillRect(16, 13, 2, 8), c.fillRect(0, -20, 3, 7);
  c.globalAlpha = .75, c.fillRect(-54 * Math.abs(Math.cos(time * 31)) - 3, -21.5, 108 * Math.abs(Math.cos(time * 31)) + 9, 2);
  c.globalAlpha = 1, c.save(), c.translate(-68, -14), c.rotate(time * 40), c.fillRect(-9, -.8, 18, 1.6), c.restore();
  if (time % 1.2 < .14) glowing(c, -68, -22, 14, "255, 60, 50", 1);
  c.restore();
}

function fighter(c, x, y, size, turn, roll) {
  c.save(), c.translate(x, y), c.rotate(turn), c.scale(size, size);
  const open = .62 + .38 * Math.cos(roll); // never quite edge on
  const wing = (side, tone) => {
    const tip = side * 27 * open;
    c.fillStyle = tone, c.beginPath(), c.moveTo(-32, side * 4), c.lineTo(-25, tip), c.lineTo(-10, tip), c.lineTo(-3, side * 4), c.fill();
    c.fillStyle = "#c9493f", c.beginPath(), c.moveTo(-28, tip * .62), c.lineTo(-26, tip * .84), c.lineTo(-8.6, tip * .84), c.lineTo(-7, tip * .62), c.fill();
    c.fillStyle = "#77839f", c.fillRect(-27, tip - 1.3, 54, 2.4);
    c.fillStyle = "#8793b0", c.fillRect(-40, side * 11 * open - 3, 26, 6);
    glowing(c, -42, side * 11 * open, 11, "255, 120, 130", 1);
  };
  wing(-1, "#5d6887"), wing(1, "#8d99b8");
  c.fillStyle = "#a9b4cf", c.beginPath(), c.moveTo(66, 3), c.lineTo(22, -5), c.lineTo(4, -10), c.lineTo(-10, -8), c.lineTo(-34, -6), c.lineTo(-34, 7), c.lineTo(20, 7.5), c.fill();
  c.fillStyle = "#1b2546", c.beginPath(), c.moveTo(19, -5), c.lineTo(5, -9.4), c.lineTo(-3, -8.8), c.lineTo(-2, -4), c.fill();
  c.restore();
}

function hunter(c, x, y, size, turn, roll) {
  c.save(), c.translate(x, y), c.rotate(turn), c.scale(size, size);
  const apart = 20 + 9 * Math.abs(Math.sin(roll));
  for (const side of [-1, 1]) {
    c.fillStyle = side < 0 ? "#39435f" : "#56617f", c.strokeStyle = "#9aa7c6", c.lineWidth = 1.6;
    c.beginPath(), c.moveTo(side * apart - 6, -30), c.lineTo(side * apart + 6, -30), c.lineTo(side * apart + 11, 0), c.lineTo(side * apart + 6, 30), c.lineTo(side * apart - 6, 30), c.lineTo(side * apart - 11, 0), c.closePath(), c.fill(), c.stroke();
  }
  c.fillStyle = "#7683a3", c.fillRect(-apart, -3.5, 2 * apart, 7);
  c.beginPath(), c.arc(0, 0, 12, 0, TAU), c.fill();
  c.fillStyle = "#141b33", c.beginPath(), c.arc(3, 0, 7, 0, TAU), c.fill();
  c.restore();
}

function walker(c, x, y, size, stride) { // far off, between the towers, in no hurry
  c.save(), c.translate(x, y), c.scale(-size, size);
  c.fillStyle = c.strokeStyle = "#25366e", c.lineWidth = 7, c.lineJoin = "round";
  for (const [at, phase] of [[-30, 0], [-22, Math.PI], [26, Math.PI * 1.5], [34, Math.PI / 2]]) {
    const [footX, footY] = limb(c, at, -58, Math.sin(stride + phase) * .26, -.16 * Math.max(0, Math.cos(stride + phase)), 29, 29);
    c.fillRect(footX - 7, footY - 3, 14, 6);
  }
  c.beginPath(), c.moveTo(-46, -62), c.lineTo(-42, -96), c.lineTo(-30, -104), c.lineTo(32, -104), c.lineTo(44, -94), c.lineTo(46, -62), c.lineTo(30, -54), c.lineTo(-34, -54), c.fill();
  c.fillRect(44, -90, 18, 12);
  c.beginPath(), c.moveTo(58, -98), c.lineTo(78, -96), c.lineTo(92, -84), c.lineTo(90, -72), c.lineTo(62, -72), c.fill();
  c.fillRect(82, -72, 20, 2.6);
  c.fillStyle = "#ffb0a0", c.fillRect(82, -88, 6, 2);
  c.restore();
}

// --- light ---------------------------------------------------------------------------------------------------------

function glowing(c, x, y, r, rgb, strength) {
  if (strength <= 0) return;
  const before = c.globalCompositeOperation, fill = c.createRadialGradient(x, y, 0, x, y, r);
  fill.addColorStop(0, `rgba(${rgb}, ${strength})`), fill.addColorStop(.3, `rgba(${rgb}, ${strength * .45})`), fill.addColorStop(1, `rgba(${rgb}, 0)`);
  c.globalCompositeOperation = "lighter", c.fillStyle = fill, c.fillRect(x - r, y - r, 2 * r, 2 * r), c.globalCompositeOperation = before;
}

function beam(c, x, y, toX, toY, spread, strength, tail = 0) {
  const long = Math.hypot(toX - x, toY - y), fill = c.createLinearGradient(0, 0, long, 0);
  fill.addColorStop(0, `rgba(196, 214, 255, ${strength})`), fill.addColorStop(1, `rgba(196, 214, 255, ${tail})`);
  c.save(), c.globalCompositeOperation = "lighter", c.translate(x, y), c.rotate(Math.atan2(toY - y, toX - x)), c.fillStyle = fill;
  for (let share = 1; share > .2; share -= .1) { // cones inside each other make a soft edge
    c.globalAlpha = .15;
    c.beginPath(), c.moveTo(0, -2), c.lineTo(long, -spread * share), c.quadraticCurveTo(long + spread * .3, 0, long, spread * share), c.lineTo(0, 2), c.fill();
  }
  c.restore();
}

function bolt(c, x, y, turn, long, color) {
  c.save(), c.translate(x, y), c.rotate(turn), c.globalCompositeOperation = "lighter", c.lineCap = "round";
  for (const [width, alpha] of [[8, .22], [4, .5], [1.8, 1]]) c.strokeStyle = width < 2 ? "#fff" : color, c.globalAlpha = alpha, c.lineWidth = width, c.beginPath(), c.moveTo(0, 0), c.lineTo(long, 0), c.stroke();
  c.restore();
}

/** Lays the lit picture of the nearest row over a pool of light. */
const pool = document.createElement("canvas");
function shine(c, x, y, r, rgb, strength) {
  if (strength <= .01) return;
  const sharp = layers.lit.width / WIDTH, side = Math.ceil(2 * r * sharp);
  if (pool.width !== side) pool.width = pool.height = side;
  const p = pool.getContext("2d");
  p.globalCompositeOperation = "source-over", p.clearRect(0, 0, side, side);
  const fill = p.createRadialGradient(side / 2, side / 2, 0, side / 2, side / 2, side / 2);
  fill.addColorStop(0, "#000"), fill.addColorStop(.5, "rgba(0, 0, 0, .55)"), fill.addColorStop(1, "rgba(0, 0, 0, 0)");
  p.fillStyle = fill, p.fillRect(0, 0, side, side);
  p.globalCompositeOperation = "source-in", p.drawImage(layers.lit, Math.round((r - x) * sharp), Math.round((r - y) * sharp));
  p.globalCompositeOperation = "multiply", p.fillStyle = `rgb(${rgb})`;
  p.globalCompositeOperation = "source-atop", p.globalAlpha = .55, p.fillRect(0, 0, side, side), p.globalAlpha = 1;
  c.globalAlpha = strength, c.drawImage(pool, x - r, y - r, 2 * r, 2 * r), c.globalAlpha = 1;
}

// --- the story -----------------------------------------------------------------------------------------------------

const RUN = 112, OUT = 2.2, ROLL = 122, AFTER = 3.35, FIRE = AFTER + (HIT - 612) / ROLL;
const DOWN = FIRE + .1, UP = DOWN + 1.5, LEAVE = 14.4, LEAP = 17.2, BACK = 24;

const debris = (() => {
  const random = dice(77);
  return Array.from({ length: 64 }, (_, n) => {
    const angle = -Math.PI * (.06 + .88 * random()), speed = 90 + random() * 330;
    return { vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, turn: random() * 6, spin: random() * 16 - 8, color: BRICKS[n % BRICKS.length], long: 1 + Math.floor(random() * 3), stud: n % 5 === 0, rest: 1.6 + random() * 1.4 };
  });
})();

/** Bricks fly, fall, bounce once or twice on the roofs, and lie there for a while. */
function bricks(c, since) {
  if (since < 0 || since > 5) return;
  for (const piece of debris) {
    let { vx, vy } = piece, x = HIT, y = 690, left = since, spin = 1;
    for (let bounce = 0; bounce < 4; bounce++) {
      const floor = roofAt(x + vx * .5), fall = (-vy + Math.sqrt(Math.max(0, vy * vy + 2 * 520 * (floor - y)))) / 520;
      if (left < fall || !isFinite(fall)) { x += vx * left, y += vy * left + 260 * left * left; left = 0; break; }
      x += vx * fall, y = floor, left -= fall, vy = -(vy + 520 * fall) * .36, vx *= .5, spin *= .6;
      if (Math.abs(vy) < 24) break;
    }
    c.save(), c.translate(x, y - 2.5), c.rotate(piece.turn + piece.spin * Math.min(since, piece.rest) * spin);
    c.globalAlpha = 1 - during(since, 3.6, 5), c.fillStyle = piece.color;
    if (piece.stud) c.fillStyle = "#f7c93a", c.beginPath(), c.ellipse(0, 0, 4.5 * Math.abs(Math.cos(since * 7 + piece.turn)) + .8, 4.5, 0, 0, TAU), c.fill();
    else {
      c.fillRect(-3.4 * piece.long, -2.6, 6.8 * piece.long, 5.6);
      for (let n = 0; n < piece.long; n++) c.fillRect(-3.4 * piece.long + n * 6.8 + 1.5, -4.3, 3.8, 2);
    }
    c.restore();
  }
}

function roofAt(x) {
  const roof = ground.find(([left, right]) => x >= left - 3 && x <= right + 3);
  return roof ? roof[2] : HEIGHT + 30;
}

/** A flight as points in time; between them a smooth curve. Gives the place, the course and the size. */
function flight(points, t) {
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

const CHASED = [[2.6, 1700, 330, .12], [4, 1430, 250, .3], [5.4, 1120, 330, .62], [6.6, 1290, 470, .85], [7.8, 1620, 420, .95], [9, 1930, 260, .8], [10.4, 2300, 120, .7]];
const SECOND = [[18.4, 340, 300, .4], [20, 860, 220, .62], [21.4, 1240, 330, .8], [22.8, 1560, 200, .55], [24.4, 1660, 260, .2], [25.4, 1690, 300, .06]];
const later = (points, delay, dy, share) => points.map(([t, x, y, size]) => [t + delay, x, y + dy, size * share]);
const FIRST_HUNTER = later(CHASED, .62, -16, .85), OTHER_HUNTER = later(CHASED, 1.05, 26, .75);
const PREY = later(SECOND, -.75, 12, .85), SHOT = 21.9;

function burst(c, x, y, size, since) {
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

function dogfight(c, t) {
  const prey = flight(CHASED, t), hunters = [flight(FIRST_HUNTER, t), flight(OTHER_HUNTER, t)];
  hunters.forEach((ship, n) => {
    if (!ship) return;
    hunter(c, ship.x, ship.y, ship.size, ship.turn * .25, t * 1.5 + n);
    for (let shot = 0; shot < 4; shot++) {
      const since = (t * 1.6 + shot * .25 + n * .4) % 1;
      if (ship.size > .28 && Math.floor(t * 1.6 + shot * .25 + n * .4) % 3 !== 1) bolt(c, ship.x + Math.cos(ship.turn) * (40 + 420 * since) * ship.size, ship.y + Math.sin(ship.turn) * (40 + 420 * since) * ship.size, ship.turn, 38 * ship.size, "#5dff7a");
    }
  });
  if (prey) fighter(c, prey.x, prey.y, prey.size, prey.turn, Math.sin(t * 1.7) * .9);
  const second = flight(SECOND, t), hunted = flight(PREY, Math.min(t, SHOT));
  if (hunted && t < SHOT) hunter(c, hunted.x, hunted.y, hunted.size, Math.sin(t * 5) * .2, t * 2);
  if (second) {
    fighter(c, second.x, second.y, second.size, second.turn, Math.sin(t * 1.3) * .8);
    if (t > 20 && t < SHOT) for (let shot = 0; shot < 3; shot++) {
      const since = (t * 1.9 + shot / 3) % 1;
      bolt(c, second.x + Math.cos(second.turn) * (60 + 330 * since) * second.size, second.y + Math.sin(second.turn) * (60 + 330 * since) * second.size + (shot % 2 ? 12 : -12) * second.size, second.turn, 36 * second.size, "#ff5a4a");
    }
  }
  if (t >= SHOT && hunted) burst(c, hunted.x, hunted.y, 1, t - SHOT);
}

/** Everything about the man with the hat that others need: where he is, and how. */
function heroAt(t) {
  if (t < OUT) return null;
  if (t < DOWN) {
    const x = 612 + (t - OUT) * RUN, { y, air } = along(Math.min(x, LAST), 20);
    return { x, y, air, state: "runs" };
  }
  const from = 612 + (DOWN - OUT) * RUN;
  if (t < DOWN + .7) { // the blast throws him a little further
    const u = (t - DOWN) / .7;
    return { x: from + 44 * u, y: mix(along(from, 0).y, 712, u) - 46 * 4 * u * (1 - u) * .8, state: "flies", u };
  }
  const rest = Math.min(from + 44, LAST - 20);
  if (t < UP) return { x: rest, y: 712, state: "lies" };
  if (t < LEAVE) return { x: rest, y: 712, state: "stands", u: during(t, UP, UP + .5) };
  return { x: rest, y: 712, state: "hangs" };
}

function copterAt(t) {
  const hero = heroAt(clamp(t - .25, OUT, LEAVE - .3)), bob = 5 * Math.sin(t * 1.7);
  const chase = { x: hero.x - 96 + 30 * Math.sin(t * .8), y: 506 + bob };
  const come = during(t, 3.4, 6.4), near = during(t, UP + .3, LEAVE), go = clamp((t - LEAVE) / 6.2);
  let x = mix(1130, chase.x, come), y = mix(250, chase.y, come); // it comes from behind the headline
  if (t < 3.4) x = 1130 - 40 * (3.4 - t), y = 250 - 60 * (3.4 - t);
  x = mix(x, hero.x - 6, near), y = mix(y, 596 + bob * .5, near);
  return { x: x - 900 * go ** 1.8, y: y - 330 * go ** 1.35, tilt: 0, shown: during(t, 1.4, 3.2) * (1 - during(t, 19.6, 20.6)) };
}

function story(c, t, time) {
  const flash = t > FIRE ? Math.exp(-(t - FIRE) * 2.6) : 0, charge = during(t, FIRE - 1.7, FIRE) * (t < FIRE + .55 ? 1 : Math.exp(-(t - FIRE - .55) * 3));
  const hero = heroAt(t), copter = copterAt(t), before = copterAt(Math.max(0, t - .12));
  copter.tilt = clamp((copter.x - before.x) / 100, -.3, .3);
  const hunting = during(t, 5, 6.2) * (1 - during(t, UP + .2, UP + 1));

  // the nearest row, and what lights it
  c.drawImage(layers.near, 0, 0, WIDTH, HEIGHT);
  const fire = .8 + .2 * Math.sin(time * 11) * Math.sin(time * 7.3);
  glowing(c, 610, TOP - 16, 120, "255, 150, 60", .5 * fire);
  c.fillStyle = `rgba(255, ${Math.round(168 + 20 * fire)}, 84, .95)`, c.fillRect(594, TOP - 41, 32, 41);
  for (const x of [545, 675]) glowing(c, x, TOP - 14, 30, "255, 150, 60", fire), c.fillStyle = "#ffd08a", c.beginPath(), c.ellipse(x, TOP - 12, 2, 4.5 * fire, 0, 0, TAU), c.fill(), c.fillStyle = "#0a0a16", c.fillRect(x - 1.5, TOP - 8, 3, 9);
  shine(c, 640, TOP + 30, 150, "255, 170, 90", .3 * fire);
  // the bridge gives under them
  const load = [t - OUT, t - AFTER].map((since, n) => 612 + since * [RUN, ROLL][n]).filter(x => x > 884 && x < 1014).length;
  c.strokeStyle = "#04050b", c.lineWidth = 2.4;
  for (const lift of [0, -22]) {
    c.beginPath();
    for (let x = 884; x <= 1014; x += 5) c.lineTo(x, FOOT + (x - 884) / 130 * -6 + sag(x) + lift + load * 2 * Math.sin(Math.PI * (x - 884) / 130) * (1 + .5 * Math.sin(time * 14)) + 1);
    c.stroke();
  }
  c.lineWidth = 1.1;
  for (let x = 892; x < 1014; x += 11) c.beginPath(), c.moveTo(x, FOOT + sag(x) - (x - 884) / 22 + 2), c.lineTo(x, FOOT + sag(x) - (x - 884) / 22 - 21), c.stroke();
  c.fillStyle = "#04050b", c.fillRect(881, FOOT - 27, 4, 30), c.fillRect(1013, 674, 4, 28);

  if (hero && hunting > 0) shine(c, hero.x, hero.y + 8, 120, "205, 222, 255", hunting * .75);
  shine(c, HIT, 690, 330, "120, 255, 160", flash);

  // the boulder, then the man before it
  const rolled = 612 + (t - AFTER) * ROLL;
  if (t > AFTER && t < FIRE + .03) {
    const { y } = along(rolled, 9), lit = Math.abs(rolled - (hero ? hero.x : 0)) < 110 ? hunting : 0;
    rock(c, rolled, y + 1, 28, rolled / 28, lit > .5 ? "#aab6dc" : rolled < 700 ? "#b0683c" : null);
    for (let n = 0; n < 5; n++) glowing(c, rolled - 20 - n * 9, y - 3 - n * 2 * (1 + Math.sin(time * 9 + n)), 9 + n * 2, "120, 104, 140", .12);
  }
  if (hero) {
    const rim = hunting > .4 ? "#c9d8ff" : hero.x < 760 ? "#e08a4a" : flash > .2 ? "#8dffb0" : "#6474b0";
    if (hero.state === "runs") explorer(c, hero.x, hero.y, hero.air ? 1.2 : hero.x / 8.5, { rim, lean: .36 });
    else if (hero.state === "flies") c.save(), c.translate(hero.x, hero.y - 16), c.rotate(-hero.u * TAU * .82), explorer(c, 0, 16, 1.4, { rim }), c.restore();
    else if (hero.state === "lies") c.save(), c.translate(hero.x + 18, hero.y - 5), c.rotate(-1.45), explorer(c, 0, 0, .3, { rim, run: .3, lean: .05 }), c.restore();
    else if (hero.state === "stands") c.save(), c.translate(hero.x + 18 * (1 - hero.u), hero.y - 5 * (1 - hero.u)), c.rotate(-1.45 * (1 - hero.u)), explorer(c, 0, 0, .35, { rim, run: .12, lean: .04 }), c.restore();
    else {
      // the whip is around the skid: up and away
      const swing = .55 * Math.sin((t - LEAVE) * 1.9) * Math.exp(-(t - LEAVE) * .1) + clamp((t - LEAVE) * .1, 0, .4), start = during(t, LEAVE, LEAVE + .5);
      const topX = copter.x + 6, topY = copter.y + 20, long = 66, handX = mix(hero.x + 3, topX + long * Math.sin(swing), start), handY = mix(hero.y - 64, topY + long * Math.cos(swing), start);
      c.globalAlpha = copter.shown, c.strokeStyle = "#7f8cc0", c.lineWidth = 1.6;
      c.beginPath(), c.moveTo(topX, topY), c.quadraticCurveTo((topX + handX) / 2 + 6, (topY + handY) / 2, handX, handY), c.stroke();
      explorer(c, handX - 2, handY + 63, t * 5, { rim, hang: true, lean: .1 }), c.globalAlpha = 1;
    }
    if (hero.state === "stands" && t > LEAVE - .5) { // out goes the whip
      const u = during(t, LEAVE - .5, LEAVE - .05);
      c.strokeStyle = "#7f8cc0", c.lineWidth = 1.6, c.beginPath(), c.moveTo(hero.x + 9, hero.y - 30);
      c.quadraticCurveTo(hero.x + 40 * (1 - u) + 10, hero.y - 80, mix(hero.x + 12, copter.x + 6, u), mix(hero.y - 34, copter.y + 20, u)), c.stroke();
    }
  }
  bricks(c, t - FIRE);

  // the helicopter and its light
  if (copter.shown > 0) {
    c.globalAlpha = copter.shown;
    const side = t > LEAVE ? -1 : 1, lampX = copter.x + 20 * side, lampY = copter.y + 15;
    if (hero && hunting > 0) beam(c, lampX, lampY, hero.x + 6, hero.y + 6, 46, .5 * hunting, .16 * hunting);
    helicopter(c, copter.x, copter.y, .95, side, copter.tilt, time), c.globalAlpha = 1;
  }

  // the station has seen enough
  if (charge > 0) {
    glowing(c, DISH.x, DISH.y, 60 + 60 * charge, "110, 255, 150", charge);
    c.save(), c.globalCompositeOperation = "lighter";
    for (let n = 0; n < 8; n++) {
      const a = n * TAU / 8 - .7, reach = charge * (.75 + .25 * Math.sin(time * 40 + n));
      c.strokeStyle = `rgba(120, 255, 160, ${.8 * reach})`, c.lineWidth = 1.8;
      c.beginPath(), c.moveTo(DISH.x + 66 * Math.cos(a), DISH.y + 60 * Math.sin(a)), c.lineTo(DISH.x - 10, DISH.y + 14), c.stroke();
    }
    c.restore();
  }
  if (t > FIRE - .06 && t < FIRE + .5) {
    const power = Math.sin(Math.PI * clamp((t - FIRE + .06) / .56)) ** .5, fromX = DISH.x - 10, fromY = DISH.y + 14;
    c.save(), c.globalCompositeOperation = "lighter", c.lineCap = "round";
    for (const [width, color, alpha] of [[34, "#22c55e", .16], [18, "#4ade80", .35], [8, "#a7ffc0", .8], [3, "#fff", 1]])
      c.strokeStyle = color, c.globalAlpha = alpha * power, c.lineWidth = width * (.9 + .1 * Math.sin(time * 70)), c.beginPath(), c.moveTo(fromX, fromY), c.lineTo(HIT, 694), c.stroke();
    c.restore();
  }
  if (flash > .01) {
    glowing(c, HIT, 690, 240, "190, 255, 205", flash);
    const since = t - FIRE;
    c.save(), c.globalCompositeOperation = "lighter", c.strokeStyle = `rgba(170, 255, 195, ${flash})`, c.lineWidth = 5 * flash;
    c.beginPath(), c.ellipse(HIT, 700, 340 * Math.sqrt(since), 60 * Math.sqrt(since), 0, 0, TAU), c.stroke(), c.restore();
  }

  // the man on the ledge has watched all of it
  const wind = .25 + .15 * Math.sin(time * .7) + .9 * flash + .5 * during(t, LEAP - 1, LEAP);
  if (t < LEAP || t > BACK + 1.1) knight(c, 1822, 619, 1.12, time, clamp(wind));
  else if (t < LEAP + 5) {
    const u = (t - LEAP) / 5, x = 1822 - 1240 * u ** 1.25, y = 560 + 150 * Math.sin(Math.PI * Math.min(1, u * 1.7)) * (u < .6 ? 1 : 1) - 330 * u ** 2;
    c.globalAlpha = 1 - during(u, .84, 1), glider(c, x, y, mix(1.15, .7, u), -.22 - .25 * Math.cos(u * 5), .5 * Math.sin(time * 6)), c.globalAlpha = 1;
  } else if (t > BACK) { // and he is back before anyone asks
    const u = during(t, BACK + .25, BACK + 1.1), y = mix(860, 619, u);
    c.strokeStyle = "#7f8cc0", c.lineWidth = 1.5, c.beginPath(), c.moveTo(1836, y - 90), c.lineTo(1931, mix(700, 432, during(t, BACK, BACK + .25))), c.stroke();
    knight(c, 1822, y, 1.12, time, .9);
  }
}

// --- one picture ---------------------------------------------------------------------------------------------------

let view = null;
function draw(time) {
  const t = time % LOOP, c = context, room = wide / scale;
  // a narrow screen follows the story, a wide one shows it all and only drifts
  const hero = heroAt(t), subject = t > LEAP ? 1700 - 500 * during(t, LEAP, LEAP + 4) + 420 * during(t, BACK - 2, BACK) : t > FIRE - 1.4 ? 1480 : hero ? clamp(hero.x + 90, 760, 1480) : 720;
  const goal = mix(subject, 1200, clamp((room - 700) / 700)) + 10 * Math.sin(time * .21);
  view = view === null || still ? goal : view + (goal - view) * .045;
  const middle = clamp(view, room / 2, WIDTH - room / 2), shake = t > FIRE ? 5 * Math.exp(-(t - FIRE) * 5) * Math.sin(t * 90) : 0;
  const move = depth => {
    const shift = (middle - 1200) * depth + 1200 * 1;
    c.setTransform(scale * dpr, 0, 0, scale * dpr, (wide / 2 - shift * scale) * dpr, (high - HEIGHT * scale + shake * depth) * dpr);
  };
  c.setTransform(1, 0, 0, 1, 0, 0), c.clearRect(0, 0, canvas.width, canvas.height);
  const follow = room < 1400 ? 1 : 0, far = follow ? .82 : .3, half = follow ? .92 : .65;
  move(far), c.drawImage(layers.sky, 0, 0, WIDTH, HEIGHT);
  move(far), dogfight(c, t);
  move(mix(far, half, .4)), c.drawImage(layers.far, 0, 0, WIDTH, HEIGHT);
  walker(c, 1700 - (time * 5) % 1000, 676, 1.35, time * 1.3);
  beam(c, 1180, 660, 1180 + 560 * Math.sin(.5 * Math.sin(time * .27) - .12), 660 - 640, 58, .34);
  beam(c, 1880, 650, 1880 + 560 * Math.sin(.45 * Math.sin(time * .22 + 2)), 650 - 640, 58, .26);
  move(half), c.drawImage(layers.middle, 0, 0, WIDTH, HEIGHT);
  move(1), story(c, t, time);
  const foot = c.createLinearGradient(0, 752, 0, 796); // no light reaches below the picture
  foot.addColorStop(0, "rgba(5, 7, 13, 0)"), foot.addColorStop(1, NIGHT);
  c.fillStyle = foot, c.fillRect(0, 752, WIDTH, 60);
}

// --- running it ----------------------------------------------------------------------------------------------------

const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
const asked = new URLSearchParams(location.search).get("scene"); // ?scene=10.5 holds the story there
let shown = true, clock = Number(asked) || 0, last = null;

function fit() {
  const box = canvas.parentElement.getBoundingClientRect();
  if (box.width === wide && box.height === high) return;
  const old = scale * dpr;
  [wide, high] = [box.width, box.height];
  dpr = Math.min(devicePixelRatio || 1, 2);
  scale = clamp(wide / 1600, .56, 1.15);
  canvas.width = Math.round(wide * dpr), canvas.height = Math.round(high * dpr);
  if (!layers.sky || Math.abs(old - scale * dpr) > .02)
    layers = { sky: layer(paintSky), far: layer(paintFar), middle: layer(paintMiddle), near: layer(c => paintNear(c, false)), lit: layer(c => paintNear(c, true)) };
  draw(clock);
}

function tick(now) {
  if (!shown || document.hidden) return last = null;
  if (last !== null) clock += Math.min(.1, (now - last) / 1000);
  last = now;
  draw(clock);
  requestAnimationFrame(tick);
}

if (still) clock = 9.2; // one picture with everybody in it
new ResizeObserver(fit).observe(canvas.parentElement);
fit();
if (!still && !asked) {
  const go = () => { if (shown && !document.hidden && last === null) requestAnimationFrame(tick); };
  new IntersectionObserver(([entry]) => { shown = entry.isIntersecting, go(); }).observe(canvas);
  document.addEventListener("visibilitychange", go);
}
