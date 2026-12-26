// A town of domes in the desert at night, under a big planet. Two gliders race over the dunes, and high above small
// ships chase each other. Everything is a dark shape, none of it a design from a film.
import { TAU, bolt, burst, craft, dice, flight, glowing, play, stars } from "./stage.js";

const WIDTH = 1600, HEIGHT = 800, LOOP = 32, NIGHT = "#030509";
const dune = x => 742 + 13 * Math.sin(x * .0061 + 1) + 7 * Math.sin(x * .0143);

function paintSky(c) {
  const night = c.createLinearGradient(0, 0, 0, HEIGHT), random = dice(3);
  night.addColorStop(0, "#02040a"), night.addColorStop(.4, "#061226"), night.addColorStop(.75, "#10315a"), night.addColorStop(1, "#2c5a86");
  c.fillStyle = night, c.fillRect(0, 0, WIDTH, HEIGHT);
  stars(c, 77, WIDTH, 620);
  const x = 1190, y = 430, r = 265; // the planet, half lost in the haze
  c.save(), c.beginPath(), c.arc(x, y, r, 0, TAU), c.clip();
  const ball = c.createRadialGradient(x - r * .5, y - r * .6, r * .05, x - r * .15, y - r * .15, r * 1.15);
  ball.addColorStop(0, "#3f6591"), ball.addColorStop(.45, "#234470"), ball.addColorStop(1, "#0b1c3a");
  c.fillStyle = ball, c.fillRect(x - r, y - r, 2 * r, 2 * r);
  c.translate(x, y), c.rotate(-.25);
  for (let up = -r; up < r; up += 16 + random() * 34) c.fillStyle = `rgba(${random() < .5 ? "150, 195, 240" : "4, 12, 34"}, ${.05 + random() * .07})`, c.beginPath(), c.ellipse(0, up, r * 1.1, 5 + random() * 13, 0, 0, TAU), c.fill();
  c.rotate(.25), c.translate(-x, -y);
  const haze = c.createLinearGradient(0, y - 40, 0, y + r);
  haze.addColorStop(0, "rgba(24, 66, 110, 0)"), haze.addColorStop(1, "rgba(28, 72, 116, 1)");
  c.fillStyle = haze, c.fillRect(x - r, y - r, 2 * r, 2 * r), c.restore();
}

function mesas(c, seed, y, tall, color) {
  const random = dice(seed);
  c.fillStyle = color, c.beginPath(), c.moveTo(-10, HEIGHT), c.lineTo(-10, y);
  for (let x = -10; x < WIDTH;) {
    const wide = 60 + random() * 170, high = random() < .35 ? 8 : tall * (.35 + .65 * random());
    c.lineTo(x + 14, y - high * .7), c.lineTo(x + 24, y - high), c.lineTo(x + wide - 20, y - high * (.92 + .08 * random())), c.lineTo(x + wide - 8, y - high * .55), c.lineTo(x + wide + 14, y - 4);
    x += wide + 14 + random() * 50;
  }
  c.lineTo(WIDTH + 10, HEIGHT), c.fill();
}

/** A row of the town: domes, blocks, thin masts; `lit` windows here and there. */
function town(c, seed, base, size, color, lit, from, to) {
  const random = dice(seed);
  for (let x = from; x < to;) {
    const w = size * (44 + random() * 62), h = size * (24 + random() * 46), y = base - h, kind = random();
    c.fillStyle = color, c.fillRect(x, y, w, h + 90);
    if (kind < .45) c.beginPath(), c.ellipse(x + w / 2, y + 1, w * .46, w * (.3 + random() * .14), 0, Math.PI, 0), c.fill(), c.fillRect(x + w / 2 - 1, y - w * .4 - 14 * size, 2, 18 * size);
    else if (kind < .62) { // a tall drum with a cap
      const cx = x + w * .5, up = size * (50 + random() * 62);
      c.beginPath(), c.moveTo(cx - 13 * size, y), c.lineTo(cx - 9 * size, y - up), c.lineTo(cx + 9 * size, y - up), c.lineTo(cx + 13 * size, y), c.fill();
      c.beginPath(), c.ellipse(cx, y - up, 14 * size, 9 * size, 0, Math.PI, 0), c.fill(), c.fillRect(cx - 14 * size, y - up - 1, 28 * size, 4 * size), c.fillRect(cx - 1, y - up - 34 * size, 1.8, 30 * size);
      c.fillStyle = lit, c.fillRect(cx - 5 * size, y - up + 12 * size, 3 * size, 5 * size), c.fillStyle = color;
    } else if (kind < .8) for (let n = 0; n < 2; n++) c.fillRect(x + w * (.2 + n * .4), y - size * (14 + random() * 30), 2, 50 * size);
    else c.fillRect(x + w * .15, y - 12 * size, w * .5, 14 * size);
    for (let n = 1; n < w / (13 * size) - .6; n++) {
      if (random() < .55) continue;
      c.fillStyle = random() < .85 ? lit : "rgba(150, 205, 255, .8)";
      c.beginPath(), c.roundRect(x + n * 13 * size - 2, y + size * (8 + 14 * Math.floor(random() * 2)), 4 * size, 7 * size, [2 * size, 2 * size, 0, 0]), c.fill();
    }
    x += w + (random() < .35 ? size * (16 + random() * 60) : -4);
  }
}

function paintLand(c) {
  mesas(c, 21, 640, 120, "#14375f"), mesas(c, 34, 672, 78, "#0d2646");
  town(c, 5, 690, .75, "#0a1c36", "rgba(255, 205, 120, .55)", 520, 1500);
  const mist = c.createLinearGradient(0, 600, 0, 740);
  mist.addColorStop(0, "rgba(40, 92, 140, 0)"), mist.addColorStop(1, "rgba(34, 82, 128, .4)"), c.fillStyle = mist, c.fillRect(0, 600, WIDTH, 200);
  town(c, 18, 726, 1.1, "#050c1a", "#ffd27a", 640, 1420), town(c, 27, 728, 1, "#050c1a", "#ffd27a", -20, 210);
}

function paintFront(c) {
  c.fillStyle = NIGHT, c.beginPath(), c.moveTo(0, HEIGHT);
  for (let x = 0; x <= WIDTH; x += 10) c.lineTo(x, dune(x));
  c.lineTo(WIDTH, HEIGHT), c.fill();
  c.strokeStyle = "rgba(130, 185, 235, .28)", c.lineWidth = 1.3, c.beginPath();
  for (let x = 0; x <= WIDTH; x += 10) c.lineTo(x, dune(x) + .5);
  c.stroke();
}

/** Someone on a long, low glider, bent over the front of it. */
function glider(c, x, side, time, seed) {
  const y = dune(x) - 15 + 2.5 * Math.sin(time * 5 + seed), tilt = (dune(x + 20) - dune(x - 20)) / 40;
  c.save(), c.translate(x, y), c.rotate(tilt), c.scale(side, 1);
  for (let n = 0; n < 9; n++) { // dust behind it
    const age = (n / 9 + time * 1.4) % 1;
    c.fillStyle = `rgba(120, 165, 205, ${.13 * (1 - age)})`, c.beginPath(), c.arc(-30 - 120 * age, 12 - 13 * age, 5 + 17 * age, 0, TAU), c.fill();
  }
  glowing(c, -30, -1, 20, "120, 190, 255", .9);
  c.fillStyle = "#010204", c.strokeStyle = "rgba(140, 190, 240, .55)", c.lineWidth = 1;
  c.beginPath(), c.moveTo(-31, -4), c.lineTo(4, -4), c.quadraticCurveTo(26, -4, 41, 2), c.quadraticCurveTo(22, 5, -8, 5), c.lineTo(-29, 3), c.closePath(), c.fill(), c.stroke();
  c.beginPath(), c.moveTo(-15, -3), c.lineTo(-9, -13), c.lineTo(3, -18), c.lineTo(9, -14), c.lineTo(3, -11), c.lineTo(14, -6), c.lineTo(12, -3), c.closePath(), c.fill(), c.stroke();
  c.beginPath(), c.arc(8, -20, 4.4, 0, TAU), c.fill(), c.stroke();
  c.restore();
}

const FIRST = [[1, 1660, 150, .3], [3, 1330, 210, .42], [5, 980, 330, .52], [6.6, 830, 250, .5], [8.2, 1010, 150, .42], [10.4, 1390, 190, .36], [12.6, 1720, 90, .3]];
const BACK = [[17, 700, 60, .22], [19, 940, 170, .36], [21, 1240, 300, .5], [22.6, 1430, 230, .46], [24.4, 1240, 110, .32], [26.6, 860, 60, .2], [28, 640, -30, .16]];
const later = (points, delay, dy) => points.map(([t, x, y, size]) => [t + delay, x, y + dy, size]);
const HUNTERS = [later(FIRST, .8, -10), later(FIRST, 1.35, 20)], LONE = later(BACK, 1, 8), HIT = 24.6;

function fly(c, points, t, kind, fires) {
  const ship = flight(points, t);
  if (!ship) return;
  const { x, y, size, turn } = ship;
  if (fires) for (let shot = 0; shot < 3; shot++) {
    const since = (t * 1.5 + shot / 3) % 1, far = (50 + 380 * since) * size;
    if (Math.floor(t * 1.5 + shot / 3) % 3) bolt(c, x + Math.cos(turn) * far, y + Math.sin(turn) * far, turn, 34 * size, fires);
  }
  craft(c, x, y, size, turn, Math.sin(t * 1.6 + kind) * .8, kind);
}

function draw(c, time, layers) {
  const t = time % LOOP;
  c.drawImage(layers.sky, 0, 0, WIDTH, HEIGHT);
  for (const points of HUNTERS) fly(c, points, t, 1, "#ff7a5c");
  fly(c, FIRST, t, 0);
  if (t < HIT) fly(c, LONE, t, 1);
  else { const lost = flight(LONE, HIT); burst(c, lost.x, lost.y, .55, t - HIT); }
  fly(c, BACK, t, 0);
  c.drawImage(layers.land, 0, 0, WIDTH, HEIGHT);
  for (let n = 0; n < 3; n++) { const blink = Math.max(0, Math.sin(time * 1.7 + n * 2.1)) ** 8; glowing(c, [744, 1022, 1306][n], [596, 604, 590][n], 16, "255, 90, 80", .9 * blink); }
  c.drawImage(layers.front, 0, 0, WIDTH, HEIGHT);
  for (const [start, side] of [[3, 1], [18, -1]]) for (const [behind, seed] of [[0, 0], [1.1, 2]]) { // out and back again
    const u = (t - start - behind) / 9;
    if (u > 0 && u < 1) { const way = -160 + 1920 * (u + .02 * Math.sin(u * 9 + seed)); glider(c, side > 0 ? way : WIDTH - way, side, time, seed); }
  }
}

play({ width: WIDTH, height: HEIGHT, focus: 1090, calm: 5.6, layers: { sky: paintSky, land: paintLand, front: paintFront }, draw });
