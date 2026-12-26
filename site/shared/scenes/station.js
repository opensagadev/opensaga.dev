// A battle station in space, a fighter with two hunters behind it, and a rock that is in the wrong place.
import { TAU, bolt, brick, burst, clamp, dice, during, flight, glowing, loose, play, stars } from "./stage.js";

const WIDTH = 1600, HEIGHT = 800, LOOP = 26;
const STATION = { x: 1170, y: 372, r: 300 }, DISH = { x: 1170 - 104, y: 372 - 118 };

function paintSky(c) {
  const random = dice(1977);
  for (const [x, y, r, color] of [[1170, 420, 760, "58, 110, 190, .42"], [300, 760, 700, "96, 60, 170, .3"]]) {
    const glow = c.createRadialGradient(x, y, 40, x, y, r);
    glow.addColorStop(0, `rgba(${color})`), glow.addColorStop(1, "rgba(30, 30, 100, 0)");
    c.fillStyle = glow, c.fillRect(0, 0, WIDTH, HEIGHT);
  }
  stars(c, 77, WIDTH, HEIGHT, 460);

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

const CHASED = [[1, 1230, 330, .12], [2.4, 1010, 250, .3], [3.8, 760, 330, .62], [5, 880, 500, .9], [6.2, 1180, 450, 1], [7.4, 1460, 280, .85], [8.8, 1820, 120, .7]];
const SECOND = [[16.4, 560, 120, .3], [18, 800, 210, .6], [19.4, 1040, 380, .9], [20.8, 1330, 260, .6], [22.4, 1290, 210, .22], [23.6, 1230, 260, .05]];
const later = (points, delay, dy, share) => points.map(([t, x, y, size]) => [t + delay, x, y + dy, size * share]);
const FIRST_HUNTER = later(CHASED, .62, -16, .85), OTHER_HUNTER = later(CHASED, 1.05, 26, .75);
const PREY = later(SECOND, -.75, 12, .85), SHOT = 19.9;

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
    if (t > 18 && t < SHOT) for (let shot = 0; shot < 3; shot++) {
      const since = (t * 1.9 + shot / 3) % 1;
      bolt(c, second.x + Math.cos(second.turn) * (60 + 330 * since) * second.size, second.y + Math.sin(second.turn) * (60 + 330 * since) * second.size + (shot % 2 ? 12 : -12) * second.size, second.turn, 36 * second.size, "#ff5a4a");
    }
  }
  if (t >= SHOT && hunted) burst(c, hunted.x, hunted.y, 1, t - SHOT);
}

const FIRE = 12.6, HIT = { x: 760, y: 560 }, PIECES = loose(8, 90);
const ROCKS = (() => {
  const random = dice(5);
  return Array.from({ length: 9 }, () => ({ x: random() * 1900, y: 60 + random() * 640, r: 5 + random() * 15, slow: 1 + Math.floor(random() * 2), seed: Math.floor(random() * 99) }));
})();

function rock(c, x, y, r, turn, seed) {
  const random = dice(seed), edge = Array.from({ length: 11 }, (_, n) => [n * TAU / 11, r * (.78 + .3 * random())]);
  c.save(), c.translate(x, y), c.rotate(turn), c.beginPath();
  for (const [a, d] of edge) c.lineTo(d * Math.cos(a), d * Math.sin(a));
  c.closePath(), c.rotate(-turn);
  const light = c.createLinearGradient(-r, -r, r, r);
  light.addColorStop(0, "#7885a8"), light.addColorStop(.5, "#3a4569"), light.addColorStop(1, "#131a36");
  c.fillStyle = light, c.fill(), c.restore();
}

function draw(c, time, layers) {
  const t = time % LOOP;
  c.drawImage(layers.sky, 0, 0, WIDTH, HEIGHT);
  for (const { x, y, r, slow, seed } of ROCKS) rock(c, (x - 1900 * slow * time / (LOOP * 4) % 1900 + 1900) % 1900 - 150, y, r, time * .12 * slow + seed, seed);
  const charge = during(t, FIRE - 1.7, FIRE) * (t < FIRE + .55 ? 1 : Math.exp(-(t - FIRE - .55) * 3)), since = t - FIRE - .08;
  if (since < 0) rock(c, HIT.x + (FIRE - t) * 34, HIT.y + (FIRE - t) * 5, 40, t * .2, 3); // drifting in from the right
  dogfight(c, t);
  if (charge > .001) {
    glowing(c, DISH.x, DISH.y, 60 + 60 * charge, "110, 255, 150", charge);
    c.save(), c.globalCompositeOperation = "lighter", c.lineWidth = 1.8;
    for (let n = 0; n < 8; n++) {
      const a = n * TAU / 8 - .7, reach = charge * (.75 + .25 * Math.sin(time * 40 + n));
      c.strokeStyle = `rgba(120, 255, 160, ${.8 * reach})`;
      c.beginPath(), c.moveTo(DISH.x + 66 * Math.cos(a), DISH.y + 60 * Math.sin(a)), c.lineTo(DISH.x - 10, DISH.y + 14), c.stroke();
    }
    if (t > FIRE - .06 && t < FIRE + .5) {
      const power = Math.sin(Math.PI * clamp((t - FIRE + .06) / .56)) ** .5;
      c.lineCap = "round";
      for (const [width, color, alpha] of [[34, "#22c55e", .16], [18, "#4ade80", .35], [8, "#a7ffc0", .8], [3, "#fff", 1]])
        c.strokeStyle = color, c.globalAlpha = alpha * power, c.lineWidth = width * (.9 + .1 * Math.sin(time * 70)), c.beginPath(), c.moveTo(DISH.x - 10, DISH.y + 14), c.lineTo(HIT.x, HIT.y), c.stroke();
    }
    c.restore();
  }
  if (since > 0 && since < 8) { // nothing falls in space: the bricks fly on
    const flash = Math.exp(-since * 2.6);
    glowing(c, HIT.x, HIT.y, 220, "150, 255, 180", flash);
    if (since < 1.6) c.strokeStyle = `rgba(190, 255, 210, ${.8 * (1 - since / 1.6)})`, c.lineWidth = 3, c.beginPath(), c.ellipse(HIT.x, HIT.y, 170 * Math.sqrt(since), 44 * Math.sqrt(since), -.25, 0, TAU), c.stroke();
    c.globalAlpha = 1 - during(since, 5, 8);
    for (const piece of PIECES) {
      const far = piece.speed * (150 * (1 - Math.exp(-since * 2.2)) + 16 * since);
      brick(c, HIT.x + far * Math.cos(piece.way), HIT.y + far * Math.sin(piece.way) * .8, piece.turn + piece.spin * (1 - Math.exp(-since * .8)), piece, 1.25);
    }
    c.globalAlpha = 1;
  }
}

play({ width: WIDTH, height: HEIGHT, focus: 1120, calm: 6, layers: { sky: paintSky }, draw });
