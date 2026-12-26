// A small ship among the stars, then the jump: the stars turn into lines, and a tunnel of light opens.
import { TAU, dice, during, glowing, mix, play } from "./stage.js";

const WIDTH = 1600, HEIGHT = 800, LOOP = 22, MIDDLE = { x: 1130, y: 380 };
const JUMP = 7, ARRIVE = 17.5;

const STARS = (() => {
  const random = dice(64);
  return Array.from({ length: 620 }, () => ({ way: random() * TAU, off: 26 + 1150 * random() ** .8, deep: random(), size: .6 + random() * 1.1, blue: random() }));
})();

function paintSky(c) {
  c.fillStyle = "#03040b", c.fillRect(0, 0, WIDTH, HEIGHT);
  for (const [x, y, r, color] of [[1240, 300, 620, "190, 70, 130, .26"], [860, 640, 560, "80, 60, 190, .24"], [1500, 700, 420, "230, 110, 110, .16"]]) {
    const glow = c.createRadialGradient(x, y, 10, x, y, r);
    glow.addColorStop(0, `rgba(${color})`), glow.addColorStop(1, "rgba(60, 30, 100, 0)");
    c.fillStyle = glow, c.fillRect(0, 0, WIDTH, HEIGHT);
  }
}

/** How far the ship has come at second t, in depths of the star field, and how fast it is. */
const speed = t => mix(.05, 1.7, during(t, JUMP - .5, JUMP + .5) * (1 - during(t, ARRIVE - .3, ARRIVE + .3)));
const WAY = (() => { const way = [0]; for (let n = 1; n <= LOOP * 60; n++) way.push(way[n - 1] + speed(n / 60) / 60); return way; })();
const TOTAL = Math.ceil(WAY.at(-1)); // whole depths, so that the end meets the start
const gone = t => { const at = Math.min(t, LOOP - .001) * 60, n = Math.floor(at); return mix(WAY[n], WAY[n + 1], at - n) * TOTAL / WAY.at(-1); };

/** The ship from behind, a design of our own: a round hull, wings that hang like a gull's, a fin on each, three engines. */
function ship(c, x, y, size, roll, thrust, time) {
  c.save(), c.translate(x, y), c.rotate(roll), c.scale(size, size), c.lineJoin = "round";
  for (const side of [-1, 1]) {
    c.save(), c.scale(side, 1);
    c.fillStyle = "#8d88a6", c.beginPath(), c.moveTo(12, -8), c.quadraticCurveTo(48, -20, 74, 4), c.lineTo(92, 22), c.lineTo(88, 25), c.quadraticCurveTo(52, 2, 14, 9), c.fill();
    c.fillStyle = "#b9b4cc", c.beginPath(), c.moveTo(12, -8), c.quadraticCurveTo(48, -20, 74, 4), c.lineTo(92, 22), c.quadraticCurveTo(50, -11, 13, -3), c.fill();
    c.fillStyle = "#e2607f", c.beginPath(), c.moveTo(66, 0), c.lineTo(78, -30), c.lineTo(83, -31), c.lineTo(80, 10), c.fill();
    c.restore();
  }
  c.fillStyle = "#d8d5e4", c.beginPath(), c.ellipse(0, -1, 25, 19, 0, 0, TAU), c.fill();
  c.fillStyle = "#6f9fe6", c.beginPath(), c.ellipse(0, -15, 11, 8, 0, Math.PI, 0), c.fill();
  c.fillStyle = "#e2607f", c.fillRect(-24, -6, 48, 2.6), c.fillStyle = "#3b3754", c.beginPath(), c.ellipse(0, 4, 21, 11, 0, 0, TAU), c.fill();
  for (const [at, r] of [[-31, 6.5], [31, 6.5], [0, 8.5]]) {
    c.fillStyle = "#4d4967", c.beginPath(), c.arc(at, 4, r + 3.4, 0, TAU), c.fill();
    c.fillStyle = "#ffd3dc", c.beginPath(), c.arc(at, 4, r, 0, TAU), c.fill();
    glowing(c, at, 4, 3.4 * r + 22 * thrust + 2 * Math.sin(time * 31 + at), "255, 110, 150", .9);
  }
  c.restore();
}

function draw(c, time, layers) {
  const t = time % LOOP, inside = during(t, JUMP, JUMP + .7) * (1 - during(t, ARRIVE - .3, ARRIVE + .15)), pull = during(t, JUMP - 1.3, JUMP + .3) * (1 - during(t, ARRIVE - .1, ARRIVE + .35));
  const { x, y } = MIDDLE, way = gone(t);
  c.drawImage(layers.sky, 0, 0, WIDTH, HEIGHT);
  if (inside > 0) {
    glowing(c, x, y, 900, "70, 90, 255", .38 * inside), glowing(c, x, y, 420, "255, 130, 190", .5 * inside), glowing(c, x, y, 150, "255, 240, 250", .9 * inside);
    c.save(), c.globalCompositeOperation = "lighter", c.lineCap = "round"; // the walls of the tunnel wind around
    for (let n = 0; n < 34; n++) {
      const deep = (n / 34 + time * .5) % 1, r = 1150 * deep ** 2.4 + 24, a = n * 2.4 + time * .5;
      c.strokeStyle = n % 3 ? `rgba(110, 130, 255, ${.34 * inside * Math.sin(Math.PI * deep)})` : `rgba(255, 130, 180, ${.4 * inside * Math.sin(Math.PI * deep)})`;
      c.lineWidth = 3 + 46 * deep ** 2, c.beginPath(), c.arc(x, y, r, a, a + 1.1), c.stroke();
    }
    c.restore();
  }
  c.lineCap = "round";
  for (const star of STARS) {
    const deep = 1 - (star.deep + way) % 1, tail = Math.min(1.6, deep + .008 + .5 * pull * (1 - .6 * deep)), near = star.off / (deep * 3 + .06) * .5, far = star.off / (tail * 3 + .06) * .5;
    if (far > 1500) continue;
    const cos = Math.cos(star.way), sin = Math.sin(star.way), light = Math.min(1, (1 - deep) * 3) * (.45 + .55 * star.size / 1.7);
    c.strokeStyle = pull > .05 && star.blue < .75 ? star.blue < .3 ? "#ffb3cd" : "#b9c8ff" : "#fff", c.globalAlpha = light, c.lineWidth = star.size * (1 + 1.5 * (1 - deep));
    c.beginPath(), c.moveTo(x + cos * near, y + sin * near), c.lineTo(x + cos * far, y + sin * far + .01), c.stroke();
  }
  c.globalAlpha = 1;
  const flash = Math.max(Math.exp(-(((t - JUMP - .25) * 4) ** 2)), .7 * Math.exp(-(((t - ARRIVE) * 5) ** 2)));
  if (flash > .01) glowing(c, x, y, 1000, "225, 215, 255", .85 * flash);
  const steady = 1 - pull * .75, push = during(t, JUMP - .3, JUMP + .2) * (1 - during(t, JUMP + .4, JUMP + 2.2));
  const drift = Math.sin(t / LOOP * TAU * 2), shake = 2.5 * inside * Math.sin(time * 47);
  ship(c, x + 70 * drift * steady + shake, y + 96 + 26 * Math.sin(t / LOOP * TAU * 3) * steady - 40 * push, 1.5 * (1 - .4 * push), -.24 * Math.cos(t / LOOP * TAU * 2) * steady, pull, time);
}

play({ width: WIDTH, height: HEIGHT, focus: MIDDLE.x, calm: 11, layers: { sky: paintSky }, draw });
