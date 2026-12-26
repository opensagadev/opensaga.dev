// A fighter among the stars, then the jump: the stars turn into lines, and a tunnel of light opens.
import { dice } from "./backdrop.js";
import { TAU, during, glowing, mix, play } from "./stage.js";

const WIDTH = 1600, HEIGHT = 800, LOOP = 22, MIDDLE = { x: 1130, y: 380 };
const JUMP = 7, ARRIVE = 17.5;

const STARS = (() => {
  const random = dice(64);
  return Array.from({ length: 620 }, () => ({ way: random() * TAU, off: 26 + 1150 * random() ** .8, deep: random(), size: .6 + random() * 1.1, blue: random() }));
})();

/** How far the ship has come at second t, in depths of the star field, and how fast it is. */
const speed = t => mix(.05, 1.7, during(t, JUMP - .5, JUMP + .5) * (1 - during(t, ARRIVE - .3, ARRIVE + .3)));
const WAY = (() => { const way = [0]; for (let n = 1; n <= LOOP * 60; n++) way.push(way[n - 1] + speed(n / 60) / 60); return way; })();
const TOTAL = Math.ceil(WAY.at(-1)); // whole depths, so that the end meets the start
const gone = t => { const at = Math.min(t, LOOP - .001) * 60, n = Math.floor(at); return mix(WAY[n], WAY[n + 1], at - n) * TOTAL / WAY.at(-1); };

/** The fighter from behind, a dark shape with light on its edges: four open wings, a gun on each tip, four engines. */
function fighter(c, x, y, size, roll, thrust, time) {
  c.save(), c.translate(x, y), c.rotate(roll), c.scale(size, size), c.lineJoin = c.lineCap = "round";
  c.fillStyle = "#07060f", c.strokeStyle = "rgba(255, 170, 200, .55)", c.lineWidth = .9;
  for (const side of [-1, 1]) for (const up of [-1, 1]) {
    c.save(), c.scale(side, up);
    c.beginPath(), c.moveTo(8, 1), c.lineTo(100, 33), c.lineTo(100, 37), c.lineTo(60, 28), c.lineTo(8, 17), c.closePath(), c.fill(), c.stroke();
    c.beginPath(), c.ellipse(101, 35, 4.6, 4.6, 0, 0, TAU), c.fill(), c.stroke();
    c.beginPath(), c.arc(27, 14.5, 10, 0, TAU), c.fill(), c.stroke(), c.restore();
  }
  c.beginPath(), c.moveTo(-17, -8), c.lineTo(-11, -20), c.lineTo(11, -20), c.lineTo(17, -8), c.lineTo(17, 10), c.lineTo(10, 18), c.lineTo(-10, 18), c.lineTo(-17, 10), c.closePath(), c.fill(), c.stroke();
  c.beginPath(), c.arc(0, -20, 6, Math.PI, 0), c.fill(), c.stroke();
  for (const side of [-1, 1]) for (const up of [-1, 1]) {
    c.fillStyle = "#ffd3dc", c.beginPath(), c.arc(27 * side, 14.5 * up, 5.6, 0, TAU), c.fill();
    glowing(c, 27 * side, 14.5 * up, 19 + 22 * thrust + 1.5 * Math.sin(time * 31 + side + up), "255, 110, 150", .85);
  }
  c.restore();
}

// The large lights are elements of their own: fading those costs the browser next to nothing
const canvas = document.querySelector(".scene > canvas");
const light = name => { const el = document.createElement("div"); el.className = `light ${name}`, canvas.before(el); return el; };
const tunnel = light("tunnel"), blast = light("blast");
let placed = 0;
function place(c) {
  const { a, e, f } = c.getTransform(), dots = canvas.width / canvas.clientWidth;
  for (const [el, r] of [[tunnel, 900], [blast, 1000]]) el.style.cssText = `left: ${(e + a * MIDDLE.x) / dots}px; top: ${canvas.offsetTop + (f + a * MIDDLE.y) / dots}px; width: ${2 * r * a / dots}px`;
  placed = canvas.width;
}

function draw(c, time) {
  const t = time % LOOP, inside = during(t, JUMP, JUMP + .7) * (1 - during(t, ARRIVE - .3, ARRIVE + .15)), pull = during(t, JUMP - 1.3, JUMP + .3) * (1 - during(t, ARRIVE - .1, ARRIVE + .35));
  if (placed !== canvas.width) place(c);
  const { x, y } = MIDDLE, way = gone(t);
  if (inside > 0) {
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
  tunnel.style.opacity = inside, blast.style.opacity = .85 * flash;
  const steady = 1 - pull * .75, push = during(t, JUMP - .3, JUMP + .2) * (1 - during(t, JUMP + .4, JUMP + 2.2));
  const drift = Math.sin(t / LOOP * TAU * 2), shake = 2.5 * inside * Math.sin(time * 47);
  fighter(c, x + 70 * drift * steady + shake, y + 96 + 26 * Math.sin(t / LOOP * TAU * 3) * steady - 40 * push, 1.35 * (1 - .4 * push), -.24 * Math.cos(t / LOOP * TAU * 2) * steady, pull, time);
}

play({ width: WIDTH, height: HEIGHT, focus: MIDDLE.x, calm: 11, draw });
