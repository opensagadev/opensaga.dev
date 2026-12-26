// A night in the snow: a small base, vehicles on tracks that come and go, and raiders in the sky. Shapes of our own.
import { TAU, bolt, burst, craft, dice, flight, glowing, mix, play, stars } from "./stage.js";

const WIDTH = 1600, HEIGHT = 800, LOOP = 30;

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
  ridge(c, 4, 620, 190, 15, "#0e3340", "#17505c");
  ridge(c, 12, 668, 120, 11, "#0b2a35", "#174853");
  const plain = c.createLinearGradient(0, 640, 0, HEIGHT);
  plain.addColorStop(0, "#2c6872"), plain.addColorStop(.35, "#143d48"), plain.addColorStop(1, "#0a1c28");
  c.fillStyle = plain, c.beginPath(), c.moveTo(0, 668), c.bezierCurveTo(420, 640, 800, 684, 1100, 664), c.bezierCurveTo(1300, 652, 1480, 662, WIDTH, 654), c.lineTo(WIDTH, HEIGHT), c.lineTo(0, HEIGHT), c.fill();
  base(c);
}

function paintFront(c) {
  const random = dice(9), drift = c.createLinearGradient(0, 706, 0, 780);
  drift.addColorStop(0, "#08181f"), drift.addColorStop(1, "#05070d");
  c.fillStyle = drift, c.beginPath(), c.moveTo(0, 728), c.bezierCurveTo(300, 700, 620, 742, 860, 722), c.bezierCurveTo(1100, 704, 1300, 738, WIDTH, 712), c.lineTo(WIDTH, HEIGHT), c.lineTo(0, HEIGHT), c.fill();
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

/** A long vehicle on tracks that heads right, with lit windows and a lamp in front. */
function crawler(c, x, foot, size, time, color, rim, light) {
  c.save(), c.translate(x, foot + .8 * Math.sin(time * 6 + x) * size), c.scale(size, size);
  for (let n = 0; n < 6; n++) { // snow behind it
    const age = (n / 6 + time * .7) % 1;
    c.fillStyle = `rgba(170, 215, 222, ${.16 * light * (1 - age)})`, c.beginPath(), c.arc(-70 - 60 * age, -6 - 9 * age, 5 + 13 * age, 0, TAU), c.fill();
  }
  const beam = c.createLinearGradient(74, 0, 250, 0);
  beam.addColorStop(0, `rgba(255, 236, 190, ${.34 * light})`), beam.addColorStop(1, "rgba(255, 236, 190, 0)");
  c.fillStyle = beam, c.beginPath(), c.moveTo(74, -27), c.lineTo(250, -34), c.lineTo(250, 4), c.lineTo(74, -23), c.fill();
  c.fillStyle = color, c.strokeStyle = rim, c.lineWidth = 1.2;
  for (const at of [-66, 6]) c.beginPath(), c.roundRect(at, -17, 60, 17, 8), c.fill();
  c.beginPath(), c.moveTo(-68, -15), c.lineTo(-68, -44), c.lineTo(-4, -44), c.lineTo(0, -52), c.lineTo(46, -52), c.lineTo(62, -33), c.lineTo(76, -30), c.lineTo(76, -15), c.fill();
  c.beginPath(), c.moveTo(-68, -44), c.lineTo(-4, -44), c.lineTo(0, -52), c.lineTo(46, -52), c.lineTo(62, -33), c.lineTo(76, -30), c.stroke();
  c.fillRect(-54, -66, 1.8, 24), c.fillRect(-28, -50, 14, 8);
  c.fillStyle = `rgba(255, 214, 130, ${light})`;
  for (let n = 0; n < 4; n++) c.fillRect(-60 + n * 13, -36, 7, 5);
  c.beginPath(), c.moveTo(30, -47), c.lineTo(44, -47), c.lineTo(55, -34), c.lineTo(30, -34), c.fill();
  c.restore(), glowing(c, x + 75 * size, foot - 25 * size, 22 * size, "255, 236, 190", light);
}

/** The base: half round halls, a mast, a dish. */
function base(c) {
  const lamp = "rgba(255, 214, 130, .9)";
  for (const [x, y, w, h, color] of [[1015, 668, 70, 40, "#174450"], [1330, 666, 90, 46, "#174450"], [1110, 674, 120, 62, "#0e303b"], [1250, 676, 78, 38, "#0e303b"], [1420, 674, 60, 30, "#0e303b"]]) {
    c.fillStyle = color, c.beginPath(), c.ellipse(x + w / 2, y, w / 2, h, 0, Math.PI, 0), c.fill(), c.fillRect(x, y - 1, w, 14);
    c.strokeStyle = "rgba(170, 230, 235, .28)", c.lineWidth = 1.2, c.beginPath(), c.ellipse(x + w / 2, y, w / 2, h, 0, Math.PI, 0), c.stroke();
    c.fillStyle = lamp;
    for (let n = 1; n < w / 17 - 1; n++) c.fillRect(x + n * 17, y - 13, 5, 6);
  }
  const door = c.createLinearGradient(0, 640, 0, 690);
  door.addColorStop(0, "#ffe7ae"), door.addColorStop(1, "#e79a4a"), c.fillStyle = door, c.beginPath(), c.ellipse(1170, 674, 25, 33, 0, Math.PI, 0), c.fill(), c.fillRect(1145, 673, 50, 14);
  glowing(c, 1170, 664, 100, "255, 190, 110", .5);
  c.fillStyle = c.strokeStyle = "#0e303b", c.lineWidth = 2.4;
  c.fillRect(1240, 540, 3, 140), c.beginPath(), c.moveTo(1241, 580), c.lineTo(1222, 680), c.moveTo(1242, 580), c.lineTo(1261, 680), c.moveTo(1230, 636), c.lineTo(1253, 636), c.stroke();
  c.fillRect(1382, 610, 4, 66), c.save(), c.translate(1384, 608), c.rotate(-.7), c.beginPath(), c.ellipse(0, 0, 25, 25, 0, 0, Math.PI), c.fill(), c.fillRect(-1, -17, 2, 18), c.restore();
}

/** A gun on the ridge that follows (toX, toY). */
function turret(c, x, y, toX, toY) {
  const turn = Math.atan2(toY - y + 16, toX - x);
  c.fillStyle = "#04090d", c.strokeStyle = "rgba(150, 220, 225, .5)", c.lineWidth = 1;
  c.save(), c.translate(x, y - 16), c.rotate(turn), c.fillRect(6, -4.5, 30, 2.6), c.fillRect(6, 1.5, 30, 2.6), c.restore();
  c.beginPath(), c.moveTo(x - 17, y + 8), c.lineTo(x - 11, y - 12), c.quadraticCurveTo(x, y - 30, x + 11, y - 12), c.lineTo(x + 17, y + 8), c.closePath(), c.fill(), c.stroke();
  return turn;
}

function puff(c, x, y, since, size) { // snow, thrown up
  if (since < 0 || since > 2.2) return;
  glowing(c, x, y, size * 60, "255, 190, 120", .8 * Math.exp(-since * 7));
  const wide = Math.sqrt(since);
  for (let n = 0; n < 9; n++) {
    const side = (n - 4) / 4;
    c.fillStyle = `rgba(170, 215, 222, ${.15 * (1 - since / 2.2) ** 1.5})`, c.beginPath();
    c.arc(x + side * size * (8 + 30 * wide), y - size * 44 * wide * (1.15 - Math.abs(side)) * (.75 + .25 * Math.sin(n * 5)), size * (6 + 15 * wide), 0, TAU), c.fill();
  }
}

const CONVOY = [[260, 672, .42, "#1a4753", "rgba(170, 230, 235, .2)", .5], [90, 672, .42, "#1a4753", "rgba(170, 230, 235, .2)", .5], [820, 706, .8, "#0b252e", "rgba(170, 230, 235, .45)", .95], [560, 706, .8, "#0b252e", "rgba(170, 230, 235, .45)", .95]];
const GUNS = [[905, 716], [1330, 714]];
const RAID = [[1, 1690, 300, .22], [3, 1400, 400, .4], [4.8, 1090, 500, .52], [6.4, 820, 420, .46], [8, 900, 300, .36], [10, 1240, 290, .34], [12.4, 1690, 220, .28]];
const AGAIN = [[16, 640, 120, .16], [18, 860, 270, .34], [19.8, 1120, 470, .5], [21.6, 1400, 430, .46], [23, 1450, 300, .36], [25, 1180, 200, .28], [27.4, 820, 90, .16]];
const later = (points, delay, dy) => points.map(([t, x, y, size]) => [t + delay, x, y + dy, size]);
const SHIPS = [[RAID, 1], [later(RAID, .5, -34), 1], [later(RAID, 1.7, 8), 0], [later(AGAIN, 0, 0), 1], [later(AGAIN, 1.2, -12), 0], [later(AGAIN, 1.7, 26), 0]];
const LOST = 23.4; // one of them does not get away

function draw(c, time, layers) {
  const t = time % LOOP, wide = 2000;
  c.drawImage(layers.sky, 0, 0, WIDTH, HEIGHT), aurora(c, time), c.drawImage(layers.land, 0, 0, WIDTH, HEIGHT);
  for (const [n, y] of [[0, 540], [1.6, 608]]) glowing(c, n ? 1384 : 1241.5, y, 15, "255, 90, 80", .9 * Math.max(0, Math.sin(time * 1.8 + n)) ** 8);
  const convoy = ([at, foot, size, color, rim, light]) => crawler(c, (at + 24 * size * time + 200) % wide - 200, foot, size, time, color, rim, light);
  CONVOY.slice(0, 2).forEach(convoy);
  for (const [when, x, y, size] of [[4.7, 990, 694, .8], [5.4, 880, 700, 1], [6, 770, 696, .8], [19.7, 1090, 698, .9], [20.6, 1290, 700, 1]]) puff(c, x, y, t - when, size);
  SHIPS.forEach(([points, kind], n) => {
    const over = n === 3 && t >= LOST, ship = flight(points, over ? LOST : t);
    if (!ship) return;
    if (over) return burst(c, ship.x, ship.y, .5, t - LOST);
    const { x, y, size, turn } = ship;
    if (!kind && !(n > 3 && t > LOST)) for (let shot = 0; shot < 2; shot++) {
      const beat = t * 1.6 + shot / 2 + n * .3, far = (50 + 360 * (beat % 1)) * size;
      if (Math.floor(beat) % 3) bolt(c, x + Math.cos(turn) * far, y + Math.sin(turn) * far, turn, 32 * size, "#7ee8ff");
    }
    craft(c, x, y, size, turn, Math.sin(t * 1.4 + n) * .8, kind);
  });
  CONVOY.slice(2).forEach(convoy);
  c.drawImage(layers.front, 0, 0, WIDTH, HEIGHT);
  const goal = (t < LOST && flight(AGAIN, t)) || flight(RAID, t);
  GUNS.forEach(([x, y], n) => { // they turn to the raiders, and rest when there are none
    const near = goal || { x: x - 200, y: y - 150 + 20 * Math.sin(time * .4 + n) }, turn = turret(c, x, y, near.x, near.y), beat = time * 1.5 + n * .5, since = beat % 1;
    if (goal && goal.size > .3 && Math.floor(beat) % 4 < 2) bolt(c, x + Math.cos(turn) * (40 + 620 * since), y - 16 + Math.sin(turn) * (40 + 620 * since), turn, 22, "#7ee8ff");
  });
  c.fillStyle = "#e8fbff"; // it snows a little
  for (let n = 0; n < 130; n++) {
    const deep = .4 + (n * 7 % 10) / 14, fallen = (n * 97.3 + time * 34 * deep) % 820, side = ((n * 211.7 - time * 46 * deep + 14 * Math.sin(time * .8 + n)) % 1640 + 1640) % 1640;
    c.globalAlpha = .5 * deep, c.fillRect(side - 20, fallen - 10, 2.3 * deep, 2.3 * deep);
  }
  c.globalAlpha = 1;
}

play({ width: WIDTH, height: HEIGHT, focus: 1130, calm: 4.4, layers: { sky: paintSky, land: paintLand, front: paintFront }, draw });
