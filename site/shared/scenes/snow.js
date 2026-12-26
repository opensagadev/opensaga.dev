// A night in the snow: machines as tall as towers stalk through the mist with their lamps, and small ships fly at them.
import { TAU, bolt, craft, dice, during, flight, glowing, mix, play, stars } from "./stage.js";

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
}

function paintFront(c) {
  const random = dice(9), drift = c.createLinearGradient(0, 730, 0, HEIGHT);
  drift.addColorStop(0, "#08181f"), drift.addColorStop(1, "#05070d");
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

/** A machine as tall as a tower on four thin legs, with a lamp under its belly. `side` is where it goes. */
function strider(c, x, foot, size, step, side, color, rim) {
  c.save(), c.translate(x, foot), c.scale(size * side, size), c.lineCap = "round", c.lineJoin = "round";
  const sway = 3 * Math.sin(step * 2), leg = (at, phase) => {
    const u = ((step + phase) / TAU % 1 + 1) % 1, down = u < .7, way = down ? 46 - 92 * u / .7 : -46 + 92 * during(u, .7, 1), up = down ? 0 : 30 * Math.sin(Math.PI * (u - .7) / .3);
    const footX = at + way, kneeX = at * 1.35 + way * .42 + 16 * Math.sign(at), kneeY = -126 - up * .6;
    c.strokeStyle = color, c.lineWidth = 7, c.beginPath(), c.moveTo(at * .7, -196 + sway), c.lineTo(kneeX, kneeY), c.stroke();
    c.lineWidth = 4.6, c.beginPath(), c.moveTo(kneeX, kneeY), c.lineTo(footX, -up - 3), c.stroke();
    c.fillStyle = color, c.beginPath(), c.arc(kneeX, kneeY, 6, 0, TAU), c.fill(), c.beginPath(), c.ellipse(footX, -up - 1, 11, 4, 0, 0, TAU), c.fill();
  };
  leg(-38, Math.PI), leg(38, 0);
  c.fillStyle = color, c.beginPath(), c.moveTo(-74, -204 + sway), c.quadraticCurveTo(-52, -250 + sway, 6, -250 + sway), c.quadraticCurveTo(66, -248 + sway, 88, -206 + sway), c.quadraticCurveTo(40, -184 + sway, -20, -186 + sway), c.closePath(), c.fill();
  c.strokeStyle = rim, c.lineWidth = 1.6, c.beginPath(), c.moveTo(-74, -204 + sway), c.quadraticCurveTo(-52, -250 + sway, 6, -250 + sway), c.quadraticCurveTo(66, -248 + sway, 88, -206 + sway), c.stroke();
  c.fillRect(-30, -276 + sway, 2.4, 30), c.fillRect(-18, -264 + sway, 2.4, 18);
  leg(-26, Math.PI * 1.5), leg(46, Math.PI * .5);
  c.restore();
  return [x + 46 * size * side, foot + (-190 + sway) * size];
}

function beam(c, x, y, toX, toY, wide, strength) {
  const turn = Math.atan2(toY - y, toX - x), far = Math.hypot(toX - x, toY - y), light = c.createLinearGradient(0, 0, far, 0);
  light.addColorStop(0, `rgba(205, 255, 235, ${strength})`), light.addColorStop(1, "rgba(205, 255, 235, 0)");
  c.save(), c.globalCompositeOperation = "lighter", c.translate(x, y), c.rotate(turn), c.fillStyle = light;
  for (const part of [1, .62, .3]) c.beginPath(), c.moveTo(0, -2), c.lineTo(far, -wide * part), c.lineTo(far, wide * part), c.lineTo(0, 2), c.fill();
  c.restore(), glowing(c, x, y, 16, "225, 255, 240", strength * 2);
  c.save(), c.translate(toX, toY), c.scale(1, .16), glowing(c, 0, 0, wide * 1.7, "190, 250, 225", strength * .9), c.restore();
}

// each goes over the picture and comes back on the other side; whole crossings per loop, so nothing jumps
const HERD = [[560, 668, .42, -1, "#1c4f5a", "rgba(150, 215, 220, .25)"], [1420, 676, .6, -1, "#133d48", "rgba(150, 215, 220, .35)"], [830, 726, .98, 1, "#061319", "rgba(160, 230, 230, .55)"]];
const RAID = [[2, 1700, 380, .25], [4, 1380, 420, .42], [6, 1060, 560, .55], [7.6, 760, 420, .5], [9.4, 420, 250, .34], [11.4, 40, 120, .2], [12, -60, 90, .2]];
const AGAIN = [[19, -60, 300, .25], [21, 360, 420, .4], [23, 760, 520, .55], [24.6, 1080, 380, .5], [26.4, 1400, 250, .36], [28.4, 1700, 170, .25]];
const later = (points, delay, dy) => points.map(([t, x, y, size]) => [t + delay, x, y + dy, size]);

function draw(c, time, layers) {
  const t = time % LOOP, wide = 2100;
  c.drawImage(layers.sky, 0, 0, WIDTH, HEIGHT), aurora(c, time), c.drawImage(layers.land, 0, 0, WIDTH, HEIGHT);
  HERD.forEach(([at, foot, size, side, color, rim], n) => {
    const pace = 26 * size, x = ((at + side * pace * time + 250) % wide + wide) % wide - 250;
    if (n === 2) for (const [points, shift] of [[RAID, 0], [AGAIN, 0]]) for (const [delay, dy] of [[0, 0], [.7, -34], [1.3, 22]]) {
      const ship = flight(later(points, delay, dy), t + shift);
      if (ship) craft(c, ship.x, ship.y, ship.size, ship.turn, Math.sin(t * 1.4 + delay) * .8, 0);
    }
    const [lampX, lampY] = strider(c, x, foot, size, pace * time / (size * 131) * TAU, side, color, rim), swing = Math.sin(time * .5 + n * 2);
    beam(c, lampX, lampY, lampX + side * size * (90 + 120 * swing), foot + 6, 46 * size, .2 + .1 * size);
    const prey = flight(RAID, t) || flight(AGAIN, t);
    if (n && prey && prey.size > .3) for (let shot = 0; shot < 2; shot++) { // and it fires now and then
      const beat = t * 1.1 + shot / 2 + n * .3, since = beat % 1, turn = Math.atan2(prey.y - 40 - lampY, prey.x - lampX);
      if (Math.floor(beat) % 2) bolt(c, lampX + Math.cos(turn) * 700 * since, lampY + Math.sin(turn) * 700 * since, turn, 26 * size, "#ff7a5c");
    }
    if (n < 2) { const mist = c.createLinearGradient(0, foot - 90, 0, foot + 20); mist.addColorStop(0, "rgba(74, 146, 156, 0)"), mist.addColorStop(1, "rgba(74, 146, 156, .22)"), c.fillStyle = mist, c.fillRect(0, foot - 90, WIDTH, 110); }
  });
  c.drawImage(layers.front, 0, 0, WIDTH, HEIGHT);
  c.fillStyle = "#e8fbff"; // it snows a little
  for (let n = 0; n < 130; n++) {
    const deep = .4 + (n * 7 % 10) / 14, fallen = (n * 97.3 + time * 34 * deep) % 820, side = ((n * 211.7 - time * 46 * deep + 14 * Math.sin(time * .8 + n)) % 1640 + 1640) % 1640;
    c.globalAlpha = .5 * deep, c.fillRect(side - 20, fallen - 10, 2.3 * deep, 2.3 * deep);
  }
  c.globalAlpha = 1;
}

play({ width: WIDTH, height: HEIGHT, focus: 1100, calm: 6, layers: { sky: paintSky, land: paintLand, front: paintFront }, draw });
