// A night on an ice planet: walkers cross the snow, and a speeder ties one of them up.
import { TAU, bolt, brick, burst, clamp, dice, during, flight, glowing, limb, loose, mix, play, stars } from "./stage.js";

const WIDTH = 1600, HEIGHT = 800, LOOP = 30, SNOW = 716;

function ridge(c, seed, base, tall, steps, top, foot) {
  const random = dice(seed), points = [[-20, HEIGHT]];
  for (let n = 0; n <= steps; n++) points.push([(n + (random() - .5) * .7) * WIDTH / steps, base - tall * (n % 2 ? .35 + .65 * random() : .3 * random())]);
  const fill = c.createLinearGradient(0, base - tall, 0, base + 60);
  fill.addColorStop(0, top), fill.addColorStop(1, foot);
  c.fillStyle = fill, c.beginPath();
  for (const [x, y] of points) c.lineTo(x, y);
  c.lineTo(WIDTH + 20, HEIGHT), c.fill();
  c.fillStyle = "rgba(214, 240, 255, .1)"; // the moonlit sides
  for (let n = 2; n < points.length - 1; n++) {
    const [x, y] = points[n], [nextX, nextY] = points[n + 1];
    if (nextY > y + 14) c.beginPath(), c.moveTo(x, y), c.lineTo(nextX, nextY), c.lineTo(mix(x, nextX, .45), nextY + 12), c.lineTo(x + 5, y + (nextY - y) * .55), c.fill();
  }
}

function paintSky(c) {
  const night = c.createLinearGradient(0, 0, 0, HEIGHT);
  night.addColorStop(0, "#02060d"), night.addColorStop(.55, "#07202b"), night.addColorStop(1, "#1b5560");
  c.fillStyle = night, c.fillRect(0, 0, WIDTH, HEIGHT);
  stars(c, 80, WIDTH, 560);
  const moon = c.createRadialGradient(1385, 130, 4, 1398, 142, 46);
  moon.addColorStop(0, "#e9fbff"), moon.addColorStop(.7, "#9cc9d3"), moon.addColorStop(1, "#4c7f8c");
  glowing(c, 1400, 145, 170, "150, 220, 235", .3), c.fillStyle = moon, c.beginPath(), c.arc(1400, 145, 42, 0, TAU), c.fill();
}

function paintLand(c) {
  ridge(c, 4, 620, 190, 15, "#16434f", "#1f5a66");
  ridge(c, 12, 668, 120, 11, "#1d5360", "#3a7f8b");
  const plain = c.createLinearGradient(0, 640, 0, HEIGHT);
  plain.addColorStop(0, "#5b9fa9"), plain.addColorStop(.35, "#3c7a87"), plain.addColorStop(1, "#0a1c28");
  c.fillStyle = plain, c.beginPath(), c.moveTo(0, 668), c.bezierCurveTo(420, 640, 800, 684, 1100, 664), c.bezierCurveTo(1300, 652, 1480, 662, WIDTH, 654), c.lineTo(WIDTH, HEIGHT), c.lineTo(0, HEIGHT), c.fill();
}

function paintFront(c) {
  const random = dice(9), drift = c.createLinearGradient(0, 730, 0, HEIGHT);
  drift.addColorStop(0, "#2d6470"), drift.addColorStop(1, "#05070d");
  c.fillStyle = drift, c.beginPath(), c.moveTo(0, 752), c.bezierCurveTo(300, 716, 560, 770, 860, 746), c.bezierCurveTo(1120, 728, 1300, 764, WIDTH, 738), c.lineTo(WIDTH, HEIGHT), c.lineTo(0, HEIGHT), c.fill();
  c.strokeStyle = "rgba(205, 240, 245, .16)", c.lineWidth = 1.4;
  for (let n = 0; n < 26; n++) { const x = random() * WIDTH, y = 762 + random() * 26; c.beginPath(), c.moveTo(x, y), c.quadraticCurveTo(x + 30, y - 5, x + 50 + random() * 60, y), c.stroke(); }
}

/** Curtains of green light over the mountains. */
function aurora(c, time) {
  c.save(), c.globalCompositeOperation = "lighter";
  for (const [seed, y, tall, rgb] of [[0, 330, 190, "50, 230, 160"], [2.4, 250, 150, "60, 170, 230"]]) {
    for (let x = 0; x < WIDTH; x += 10) {
      const low = y + 54 * Math.sin(x * .0042 + seed + time * .05) + 22 * Math.sin(x * .011 - time * .09 + seed), bright = .1 + .1 * Math.sin(x * .023 + time * .35 + seed) + .06 * Math.sin(x * .071 - time * .5);
      if (bright <= 0) continue;
      const light = c.createLinearGradient(0, low - tall, 0, low + 16);
      light.addColorStop(0, `rgba(${rgb}, 0)`), light.addColorStop(.85, `rgba(${rgb}, ${bright})`), light.addColorStop(1, `rgba(${rgb}, 0)`);
      c.fillStyle = light, c.fillRect(x, low - tall, 10, tall + 16);
    }
  }
  c.restore();
}

/** A walker that heads left. `stride` is the phase of its step, `fall` how far it is down on the snow. */
function walker(c, x, y, size, stride, fall, shade) {
  const [body, dark, edge] = shade;
  c.save(), c.translate(x, y), c.scale(size, size), collapse(c, fall);
  c.lineJoin = "round";
  const leg = (at, phase, color) => {
    const swing = mix(-Math.sin(stride + phase) * .26, at < 0 ? -1.15 : 1.25, fall), [footX, footY] = limb(c, at, -58, swing, mix(.3 * Math.max(0, Math.cos(stride + phase)), at < 0 ? -.35 : .3, fall), 29, 29, c.strokeStyle = color, c.lineWidth = 7);
    c.fillStyle = color, c.beginPath(), c.arc(at, -58, 7, 0, TAU), c.fill(), c.fillRect(footX - 9, footY - 3, 18, 6);
  };
  leg(-24, Math.PI, dark), leg(34, Math.PI / 2, dark);
  c.fillStyle = body, c.beginPath(), c.moveTo(46, -62), c.lineTo(42, -96), c.lineTo(30, -106), c.lineTo(-32, -106), c.lineTo(-44, -94), c.lineTo(-46, -62), c.lineTo(-30, -54), c.lineTo(34, -54), c.fill();
  c.fillStyle = edge, c.fillRect(-32, -106, 62, 2), c.fillStyle = dark, c.fillRect(-45, -80, 90, 2);
  for (let n = -3; n < 4; n++) c.fillRect(n * 12, -78, 1.4, 15);
  c.fillRect(-62, -90, 19, 11);
  const nod = 1.5 * Math.sin(stride * 2) * (1 - fall);
  c.translate(0, nod), c.fillStyle = body, c.beginPath(), c.moveTo(-58, -99), c.lineTo(-78, -97), c.lineTo(-93, -85), c.lineTo(-90, -72), c.lineTo(-62, -72), c.fill();
  c.fillStyle = edge, c.fillRect(-78, -98.6, 20, 1.6), c.fillStyle = dark, c.fillRect(-104, -73, 22, 2.8), c.fillRect(-74, -72, 7, 5);
  c.fillStyle = "#ff8f7a", c.fillRect(-90, -88, 9, 2.2), c.translate(0, -nod);
  leg(-32, 0, body), leg(27, Math.PI * 1.5, body);
  c.restore();
}

/** Its front knees give way first, then all of it sinks down. */
function collapse(c, fall) {
  c.translate(-46 * during(fall, .2, 1), 50 * fall), c.translate(0, -58), c.rotate(-.42 * Math.sin(Math.PI * Math.min(1, fall * .93)) - .06 * fall), c.translate(0, 58);
}

function speeder(c, x, y, size, turn, facing, roll) {
  c.save(), c.translate(x, y), c.rotate(turn), c.scale(size * facing, size);
  c.fillStyle = "#5d6f7c", c.beginPath(), c.moveTo(-26, -2), c.lineTo(-6, -9 * roll - 2), c.lineTo(14, -2), c.fill();
  c.fillStyle = "#c4d3d8", c.beginPath(), c.moveTo(36, 3), c.lineTo(14, -5), c.lineTo(2, -8), c.lineTo(-24, -5), c.lineTo(-28, 5), c.lineTo(20, 7), c.fill();
  c.fillStyle = "#1a2c36", c.beginPath(), c.moveTo(15, -5), c.lineTo(3, -8), c.lineTo(-8, -7), c.lineTo(-6, -3), c.lineTo(14, -2), c.fill();
  c.fillStyle = "#e07a3c", c.fillRect(-20, -1, 26, 2.6);
  c.fillStyle = "#93a7b0", c.beginPath(), c.moveTo(-26, 4), c.lineTo(-10, 6 + 11 * roll), c.lineTo(6, 6 + 11 * roll), c.lineTo(16, 5), c.fill();
  glowing(c, -30, 0, 13, "255, 170, 90", 1);
  c.restore();
}

// the big walker comes from the right; the speeder shoots past, turns, winds a cable around its legs and is off
const PACE = 34, SIZE = 1.95, START = 1500, HALT = 11.6, FALL = 12.4, DOWN = 14.2;
const bigAt = t => START - PACE * Math.min(t, HALT);
const PASS = [[1.2, 260, 420, .5], [2.6, 700, 380, .8], [4, 1120, 330, .95], [5.2, 1420, 420, .85], [6.2, 1520, 520, .7], [7.2, bigAt(7.2) + 150, 640, 1]];
const OFF = [[11.6, bigAt(11.6) + 120, 640, 1], [12.8, 1370, 520, .9], [14.4, 1030, 330, .7], [16.4, 560, 250, .5], [18.6, 60, 170, .3], [19.6, -160, 130, .2]];
const ROUNDS = 2.5, CABLE = loose(3, 70);

function rounds(t) { // on a ring around the legs, seen flat
  const u = (t - 7.2) / (11.6 - 7.2), a = -u * ROUNDS * TAU * 1;
  return { x: bigAt(t) + 150 * Math.cos(a) * (1 - .2 * u), y: 640 + 26 * Math.sin(-a) * -1, near: Math.sin(-a) <= 0, facing: Math.sin(a) >= 0 ? -1 : 1, u, a };
}

function draw(c, time, layers) {
  const t = time % LOOP, x = bigAt(t), fall = t < DOWN ? clamp((t - FALL) / (DOWN - FALL)) ** 2.4 : 1, gone = during(t, 21, 25);
  c.drawImage(layers.sky, 0, 0, WIDTH, HEIGHT), aurora(c, time), c.drawImage(layers.land, 0, 0, WIDTH, HEIGHT);
  const far = ["#2b626e", "#22525e", "#3f7d88"];
  for (const [at, y, size] of [[1500, 668, .62], [1990, 664, .5], [900, 667, .56]]) // one step further for every loop, so nothing jumps
    walker(c, ((at - time * 12) % 1900 + 1900) % 1900 - 130, y, size, time * 1.55 + at, 0, far);
  const circling = t >= 7.2 && t < 11.6 ? rounds(t) : null, small = circling && speederAt(circling);
  if (circling && !circling.near) speeder(c, small.x, small.y, .92, 0, circling.facing, .5);

  c.globalAlpha = 1 - gone;
  walker(c, x, SNOW, SIZE, Math.min(t, HALT) * PACE / (.52 * 58 * SIZE) * Math.PI, fall, ["#123039", "#0b2029", "#7fc4cf"]);
  if (t > 7.4 && fall < 1) { // the cable
    const u = clamp((t - 7.2) / 4.4), turns = u * ROUNDS;
    c.save(), c.globalAlpha = 1 - during(fall, .1, .6), c.strokeStyle = "rgba(215, 240, 245, .75)", c.lineWidth = 1.3;
    for (let n = 0; n < turns; n++) c.beginPath(), c.ellipse(0, 650 + n * 13, 82, 8, 0, Math.PI * .06, Math.PI * (n + 1 > turns ? mix(.06, .94, turns - n) : .94)), c.stroke();
    c.restore();
    if (circling) c.strokeStyle = "rgba(215, 240, 245, .75)", c.lineWidth = 1.2, c.beginPath(), c.moveTo(x + 80 * Math.sign(small.x - x), 650 + turns * 9), c.lineTo(small.x, small.y), c.stroke();
  }
  c.globalAlpha = 1;
  if (circling && circling.near) speeder(c, small.x, small.y, 1.08, 0, circling.facing, 1);

  const ship = flight(PASS, t) || flight(OFF, t);
  if (ship) speeder(c, ship.x, ship.y, ship.size, Math.cos(ship.turn) < 0 ? ship.turn - Math.PI : ship.turn, Math.cos(ship.turn) < 0 ? -1 : 1, .75 + .25 * Math.sin(t * 2));
  if (t < 7 && ship) { // the head shoots at it
    const headX = x - 100 * SIZE, headY = SNOW - 72 * SIZE;
    for (let shot = 0; shot < 3; shot++) {
      const since = (t * 1.3 + shot / 3) % 1, a = Math.atan2(ship.y - 70 + shot * 60 - headY, Math.min(ship.x, headX - 200) - headX);
      if (t > 1.6 && Math.floor(t * 1.3 + shot / 3) % 3) bolt(c, headX + Math.cos(a) * 900 * since, headY + Math.sin(a) * 900 * since, a, 40, "#ff5a4a");
    }
  }
  for (const [when, atX] of [[3.1, 520], [4.4, 760], [5.7, 640]]) burst(c, atX, 742, .8, t - when), snow(c, atX, 750, t - when, 1);

  const since = t - DOWN;
  if (since > 0 && since < 12) { // down it comes, and it turns out to be made of bricks
    const middle = x - 90;
    snow(c, middle, SNOW + 18, since, 2.6), snow(c, middle + 90, SNOW + 18, since - .08, 2);
    c.globalAlpha = 1 - during(since, 6.8, 9.5);
    for (const piece of CABLE) {
      const speed = 90 + 210 * piece.speed, up = 120 + 260 * piece.speed * Math.abs(Math.sin(piece.way)), time = Math.min(since, 2 * up / 420), land = time < since;
      brick(c, middle + Math.cos(piece.way) * speed * time * .9, SNOW + 14 - (up * time - 210 * time * time) + 14 * Math.sin(piece.turn) * clamp(time), land ? Math.round(piece.turn) % 2 * .2 : piece.turn + piece.spin * time, piece, 1.3);
    }
    c.globalAlpha = 1;
  }
  c.drawImage(layers.front, 0, 0, WIDTH, HEIGHT);
  c.fillStyle = "#e8fbff"; // it snows a little
  for (let n = 0; n < 130; n++) {
    const deep = .4 + (n * 7 % 10) / 14, fallen = (n * 97.3 + time * 34 * deep) % 820, side = ((n * 211.7 - time * 46 * deep + 14 * Math.sin(time * .8 + n)) % 1640 + 1640) % 1640;
    c.globalAlpha = .5 * deep, c.fillRect(side - 20, fallen - 10, 2.3 * deep, 2.3 * deep);
  }
  c.globalAlpha = 1;
}

const speederAt = ({ x, y, near }) => ({ x, y: y + (near ? 10 : -14) });

function snow(c, x, y, since, size) { // a cloud of it, thrown up
  if (since < 0 || since > 2.6) return;
  const fade = (1 - since / 2.6) ** 1.5;
  for (let n = 0; n < 14; n++) {
    const side = (n - 6.5) / 6.5, r = size * (16 + 26 * Math.sqrt(since)) * (1.15 - Math.abs(side) * .5);
    c.fillStyle = `rgba(200, 236, 242, ${.16 * fade})`;
    c.beginPath(), c.arc(x + side * size * (22 + 60 * Math.sqrt(since)), y - size * (30 * Math.sqrt(since) * (1.2 - Math.abs(side)) * (.7 + .3 * Math.sin(n * 5))), r, 0, TAU), c.fill();
  }
}

play({ width: WIDTH, height: HEIGHT, focus: 1180, calm: 8.3, layers: { sky: paintSky, land: paintLand, front: paintFront }, draw });
