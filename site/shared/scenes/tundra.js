// A hangar cut into the ice: the way out is bright with snow, and now and then somebody flies off into it.
import { backdrop, dice, range, stand } from "./backdrop.js";
import { barrel, crates, hauler, leaving, parka } from "./shapes.js";

const NEAR = "#03090f", MOUTH = { x: 1185, y: 655 };
/** The cave as rings from the mouth to behind the viewer: half as wide, as high, where its floor is, how much light it gets. */
const RINGS = [[262, 430, 655, 1], [306, 476, 664, .62], [372, 540, 680, .4], [476, 640, 706, .25], [660, 800, 742, .15], [960, 1040, 800, .08], [1700, 1500, 900, .04]];
const AROUND = 19;

/** The corners of every ring, chiselled a little out of the round. */
function corners() {
  const random = dice(41);
  return RINGS.map(([half, high, foot], ring) => range(AROUND + 1).map(n => {
    const turn = Math.PI * (1 - (n + (ring % 2 ? .5 : 0) * (n > 0 && n < AROUND)) / AROUND), rough = n % AROUND ? .93 + .14 * random() : 1;
    return [MOUTH.x + half * rough * Math.sign(Math.cos(turn)) * Math.abs(Math.cos(turn)) ** .72, foot - high * rough * Math.max(0, Math.sin(turn)) ** .8];
  }));
}

/** Ice in flat facets, brighter towards the mouth. */
function cave() {
  const random = dice(7), rings = corners(), at = points => "M" + points.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L") + "Z";
  const ice = (light, points) => {
    const l = light * (.62 + .7 * random()), color = [4 + 92 * l ** 1.25, 13 + 176 * l, 23 + 206 * l ** .9].map(Math.round);
    return `<path d="${at(points)}" fill="rgb(${color})" stroke="rgb(${color})"/>`; // the stroke closes the hairlines between them
  };
  let walls = "";
  for (let r = RINGS.length - 2; r >= 0; r--)
    for (const n of range(AROUND)) {
      const [a, b, c, d] = [rings[r][n], rings[r][n + 1], rings[r + 1][n + 1], rings[r + 1][n]], light = (RINGS[r][3] + RINGS[r + 1][3]) / 2 * .8;
      walls += r % 2 ? ice(light, [a, b, c]) + ice(light * .82, [a, c, d]) : ice(light, [a, b, d]) + ice(light * .82, [b, c, d]);
    }
  const edge = rings[0].map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L");
  // icicles along the upper edge
  const ends = range(34).map(n => {
    const at = 4 + 10 * n / 33, i = Math.floor(at), [p, q] = [rings[0][i], rings[0][i + 1]], x = p[0] + (q[0] - p[0]) * (at - i), y = p[1] + (q[1] - p[1]) * (at - i), long = 8 + 40 * random() ** 2, w = 2 + long * .09;
    return `M${(x - w).toFixed(1)} ${(y - 9).toFixed(1)}L${x.toFixed(1)} ${(y + long).toFixed(1)}L${(x + w).toFixed(1)} ${(y - 9).toFixed(1)}Z`;
  }).join("");
  return `<path d="${ends}" fill="#4f93b3"/><g stroke-width=".8">${walls}</g><path d="M${edge}" fill="none" stroke="#e8faff" stroke-opacity=".4" stroke-width="1.4"/>`;
}

/** Drifts of snow, soft and one behind the other. */
const drift = (y, high, long, late) => `M860 800V${range(33).map(n => { const x = 860 + n * 20; return `${n ? "L" : ""}${x} ${(y - high * (Math.sin(x / long + late) + .4 * Math.sin(x / long * 2.3 + late * 3))).toFixed(1)}`; }).join(" ")}V800Z`;

/** Flakes for one square that is laid over the way out and moved by its own size, so its end is its start. */
function flakes(seed, many, size, side) {
  const random = dice(seed);
  const dots = range(many).map(() => `<ellipse cx='${(random() * side).toFixed(0)}' cy='${(random() * side).toFixed(0)}' rx='${(size * (1 + 1.6 * random())).toFixed(1)}' ry='${(size * .7).toFixed(1)}' fill-opacity='${(.4 + .6 * random()).toFixed(2)}'/>`).join("");
  return `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='${side}' height='${side}' fill='#fff'>${dots}</svg>`)}")`;
}

/** Somebody or something in front of the light, with a shadow that comes towards the viewer. */
function against(shape, x, y, size, flip = 1) {
  const half = shape.w * size * .4, lean = (x - MOUTH.x) * .5, long = 40 + shape.h * size * .9;
  return `<path d="M${x - half} ${y - 2}H${x + half}L${x + half * 1.5 + lean} ${y + long}H${x - half * 1.5 + lean}Z" fill="url(#shade)"/>${stand(shape, x, y, size, flip)}`;
}

function build({ row, put, play, add, px }) {
  const stage = document.querySelector(".backdrop");
  row(`<defs><linearGradient id="day" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#2b6f97"/><stop offset=".5" stop-color="#7fc0da"/><stop offset=".85" stop-color="#dff5fb"/><stop offset="1" stop-color="#fff6e6"/></linearGradient>
    <radialGradient id="sun"><stop offset="0" stop-color="#fffdf4"/><stop offset=".16" stop-color="#fff3d6" stop-opacity=".95"/><stop offset=".4" stop-color="#ffeac2" stop-opacity=".4"/><stop offset="1" stop-color="#ffeac2" stop-opacity="0"/></radialGradient></defs>
    <rect x="860" y="180" width="660" height="430" fill="url(#day)"/>
    <path d="M860 610V500L905 452L930 470L978 398L1002 424L1022 408L1066 482L1104 506L1150 528L1210 540L1262 530L1310 498L1340 446L1360 462L1396 404L1428 452L1450 440L1520 520V610Z" fill="#86bcd4"/>
    <path d="M978 398L1002 424L1022 408L1066 482L1104 506L1150 528L1080 520L1040 478L1018 470L1000 446ZM1396 404L1360 462L1340 446L1310 498L1262 530L1330 512L1356 484L1378 476Z" fill="#c4e4ee"/>
    <circle cx="1236" cy="500" r="210" fill="url(#sun)"/>
    <path d="${drift(560, 9, 74, 1)}" fill="#b4dbe9"/><path d="${drift(592, 9, 96, 3)}" fill="#c8e7f1"/><path d="${drift(628, 8, 120, 5)}" fill="#e4f6fb"/>`, NEAR, 160);

  // the pair that leaves: past the viewer, out of the gate and away into the light
  const LOOP = 38, flight = [];
  for (const n of [0, 1]) flight.push([put(leaving(), 1, "#0b2432"), 9 + n * 1.5, n ? 70 : -52]);
  for (const [seed, many, size, side, seconds] of [[3, 60, .9, 260, 9], [8, 26, 1.7, 340, 6]]) {
    const view = add(stage, "outside", `left: ${px(880)}; top: ${px(190)}; width: ${px(620)}; height: ${px(480)}`);
    play(add(view, "snow", `background-image: ${flakes(seed, many, size, side)}; background-size: ${side}px; inset: ${-side}px`), [{ transform: "translate(0, 0)" }, { transform: `translate(${-side}px, ${side}px)` }], seconds);
  }
  const ends = corners();
  row(cave() + `<defs><linearGradient id="floor" x1="0" x2="0" y1="${MOUTH.y}" y2="800" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#b9e2ef"/><stop offset=".12" stop-color="#5e9fbb"/><stop offset=".45" stop-color="#1d4a61"/><stop offset="1" stop-color="${NEAR}"/></linearGradient>
    <radialGradient id="spill" cx="${MOUTH.x}" cy="${MOUTH.y}" r="560" gradientTransform="translate(0 ${MOUTH.y * .76}) scale(1 .24)" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#fff"/><stop offset=".45" stop-color="#fff" stop-opacity=".7"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient><mask id="near"><rect y="600" width="1600" height="200" fill="url(#spill)"/></mask>
    <linearGradient id="shade" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="${NEAR}" stop-opacity=".75"/><stop offset="1" stop-color="${NEAR}" stop-opacity="0"/></linearGradient></defs>
    <path d="M${ends.slice(0, 6).map(ring => ring[0].map(v => v.toFixed(1)).join(" ")).reverse().join("L")}L${ends.slice(0, 6).map(ring => ring[AROUND].map(v => v.toFixed(1)).join(" ")).join("L")}V800H0Z" fill="#061019"/>
    <path d="M${ends.slice(0, 6).map(ring => ring[0].map(v => v.toFixed(1)).join(" ")).reverse().join("L")}L${ends.slice(0, 6).map(ring => ring[AROUND].map(v => v.toFixed(1)).join(" ")).join("L")}V800H0Z" fill="url(#floor)" mask="url(#near)"/>`
    + against(parka(), 1096, 676, .82) + against(parka(), 1126, 680, .86, -1) + against(barrel(), 1158, 682, .8), NEAR);

  for (const [el, start, x] of flight) {
    const pose = (t, sx, sy, size, roll, opacity = 1) => ({ offset: (start + t) / LOOP, opacity, transform: `translate(${px(sx)}, ${px(sy)}) rotate(${roll}deg) scale(${size})`, easing: "linear" });
    const steps = range(25).map(n => { const t = n / 24, far = 1 / (.36 + 6 * t ** 1.5); return pose(t * 8, MOUTH.x + x * far * .8 + 90 * t * t, 505 - 48 * t - 74 * far * (.1 - t), far * .5, (x > 0 ? 1 : -1) * 11 * Math.sin(t * Math.PI * 1.6), t > .9 ? (1 - t) * 10 : 1); });
    play(el, [{ offset: 0, opacity: 0, transform: steps[0].transform }, { ...steps[0], opacity: 0 }, ...steps, { offset: 1, opacity: 0, transform: steps.at(-1).transform }], LOOP);
  }
  row(against(hauler(), 1392, 716, 1.12) + against(crates(), 1000, 712, .9) + against(parka(), 1246, 704, 1.02), NEAR, 480);
}

backdrop({ focus: 1190, calm: 12, build });
