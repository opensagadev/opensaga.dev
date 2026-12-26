// Night on a forest moon: a village hangs between the great trees, and riders race past underneath.
import { backdrop, dice, mist, range, stand } from "./backdrop.js";
import { bike, bunker, critter, dish } from "./shapes.js";

const FAR = "#1f5f49", MID = "#0f3329", NEAR = "#020a08", HAZE = "#69b184";
const TREES = [[560, 250, 17], [872, 96, 25], [1106, 170, 21], [1392, 60, 27], [1560, 200, 20]], HOME = [[872, 470, 1.1], [1106, 452, .86], [1392, 484, 1.2]];

/** Firs up to the edge of the sky. */
function firs(seed, foot, high, wide) {
  const random = dice(seed);
  let d = "";
  for (let x = -20; x < 1640; x += wide * (.5 + .5 * random())) {
    const h = high * (.55 + .45 * random()) * (.8 + .2 * Math.sin(x / 190)), w = wide * (.8 + .4 * random()), y = foot - h;
    for (const n of range(4)) { // four layers of branches, the lowest the widest
      const low = y + h * (n + 1.25) / 4.25, half = w * (n + 1.3) / 9;
      d += `M${x.toFixed(0)} ${(y + h * n / 6).toFixed(0)}L${(x + half).toFixed(0)} ${low.toFixed(0)}L${x.toFixed(0)} ${(low - 4).toFixed(0)}L${(x - half).toFixed(0)} ${low.toFixed(0)}Z`;
    }
    d += `M${(x - 2).toFixed(0)} ${(y + h * .5).toFixed(0)}h4V${foot}h-4Z`;
  }
  return `<path d="${d}M-20 ${foot - 8}H1640V800H-20Z"/>`;
}

/** One of the great trees: bare for a long way up, then branches that hang. */
function giant(x, top, half, seed) {
  const random = dice(seed), crown = 230;
  const d = ["", ""]; // the left and the right side apart, or they would cut holes where they cross
  const trunk = `M${x - half * 1.9} 800Q${x - half} 740 ${x - half} 640L${x - half * .35} ${top}H${x + half * .35}L${x + half} 640Q${x + half} 740 ${x + half * 1.9} 800Z`;
  for (let y = top - 20, n = 0; y < top + crown; y += 15, n++) {
    const long = (22 + (y - top + 20) * .34) * (.7 + .5 * random()), side = n % 2 ? 1 : -1;
    for (const way of [side, -side * .7]) d[+(way > 0)] += `M${x} ${y - 9}Q${(x + way * long * .6).toFixed(0)} ${y - 6} ${(x + way * long).toFixed(0)} ${(y + 13 + long * .16).toFixed(0)}Q${(x + way * long * .5).toFixed(0)} ${y + 12} ${x} ${y + 13}Z`;
  }
  return `${[trunk, ...d].map(each => `<path d="${each}"/>`).join("")}`;
}

/** A round hut under a roof of thatch, on a deck around the trunk. */
const hut = (x, y, size) => `<g transform="translate(${x} ${y}) scale(${size})"><path d="M-54 0H54V6H-54ZM-44 6L-14 40H-8L-30 6ZM44 6L14 40H8L30 6ZM-32 0V-34H32V0ZM-46 -30Q-18 -44 -6 -76H6Q18 -44 46 -30ZM-52 0V-13H-50V0ZM52 0V-13H50V0ZM-54 -14H-32V-12H-54ZM54 -14H32V-12H54Z"/>`
  + `<path class="lit" d="M-22 -10V-22Q-17 -28 -12 -22V-10ZM10 0V-20Q17 -28 24 -20V0Z"/></g>`;
const sag = (from, to, share) => [from[0] + (to[0] - from[0]) * share, from[1] + (to[1] - from[1]) * share + 4 * 26 * share * (1 - share)];
const ENDS = [[[930, 472], [1060, 454]], [[1152, 454], [1328, 486]]];
/** A bridge of ropes from one deck to the next. */
function bridge([from, to]) {
  const points = range(17).map(n => sag(from, to, n / 16)), line = up => "M" + points.map(([x, y]) => `${x.toFixed(1)} ${(y - up).toFixed(1)}`).join("L");
  return `<path d="${line(0)}" fill="none" stroke="currentColor" stroke-width="3.4"/><path d="${line(15)}${points.map(([x, y]) => `M${x.toFixed(1)} ${y.toFixed(1)}v-15`).join("")}" fill="none" stroke="currentColor" stroke-width="1.1"/>`;
}

const fern = (x, y, size) => `<path d="${range(7).map(n => { const a = -2.75 + n * .39, far = size * (1 - Math.abs(n - 3) * .06), px = x + far * Math.cos(a), py = y + far * Math.sin(a) * .8; return `M${x - 2} ${y}Q${(x + (px - x) * .4 - 2).toFixed(0)} ${(py - 5).toFixed(0)} ${px.toFixed(0)} ${(py + size * .16).toFixed(0)}Q${(x + (px - x) * .5).toFixed(0)} ${(py + 5).toFixed(0)} ${x + 3} ${y}Z`; }).join("")}"/>`;

function build({ row, put, fly, stars, play, add, px }) {
  const stage = document.querySelector(".backdrop");
  row(`${stars(230, 470, 1983)}<defs><radialGradient id="moon" cx=".4" cy=".35"><stop offset="0" stop-color="#f3fbef"/><stop offset="1" stop-color="#a5d3b6"/></radialGradient><radialGradient id="halo"><stop offset=".3" stop-color="#93dcb0" stop-opacity=".4"/><stop offset="1" stop-color="#93dcb0" stop-opacity="0"/></radialGradient></defs>
    <circle cx="1240" cy="250" r="250" fill="url(#halo)"/><circle cx="1240" cy="250" r="82" fill="url(#moon)"/><g fill="#86b89a" fill-opacity=".4"><circle cx="1212" cy="231" r="15"/><circle cx="1262" cy="273" r="22"/><circle cx="1268" cy="215" r="8"/><circle cx="1220" cy="285" r="9"/></g>`, "#fff", 0, 560);
  row(firs(4, 660, 190, 62) + mist(HAZE, 500, .55), FAR, 440);
  row(TREES.map(([x, top, half], n) => giant(x, top, half, n + 3)).join("") + HOME.map(home => hut(...home)).join("") + ENDS.map(bridge).join("")
    + firs(17, 716, 54, 40) + stand(bunker(), 640, 714, .8) + stand(dish(), 540, 710, .62) + mist(HAZE, 590, .34), MID, 20);
  // somebody carries the news over the bridges
  const [first, second] = ENDS, walker = put(critter(), .62, "#0a261e", true), WALK = 46, way = [];
  for (let n = 0; n <= 120; n++) {
    const t = n / 120 * 2, there = t <= 1, x = 880 + 500 * (there ? t : 2 - t), on = [first, second].find(([from, to]) => x >= from[0] && x <= to[0]);
    const y = on ? sag(...on, (x - on[0][0]) / (on[1][0] - on[0][0]))[1] : x < 1000 ? 471 : x < 1200 ? 453 : 485;
    way.push({ offset: n / 120, transform: `translate(${px(x)}, ${px(y - 1.5 * Math.abs(Math.sin(n * 1.3)))}) scaleX(${there ? 1 : -1})` });
  }
  play(walker, way, WALK);
  // two riders, one after the other
  for (const [late, dy, size] of [[0, 0, 1], [.9, -34, .84]]) {
    const el = put(bike(), size, "#04140f");
    fly(el, [[5, -140, 640, .8], [6.4, 420, 622, .84], [7.8, 940, 648, .9], [9.2, 1420, 610, .96], [10.4, 1780, 590, 1]].map(([t, x, y, grown]) => [t + late, x, y + dy, grown]), 22, .5);
  }
  // the forest floor, and who hides there
  row(`<path d="M-10 800V724C120 706 260 730 420 726C640 720 760 742 930 730C1080 720 1200 700 1330 704C1450 708 1540 724 1610 716V800Z"/>`
    + `<path d="M1118 718Q1112 690 1130 690L1296 676Q1312 678 1310 706L1300 714ZM1180 688L1172 664L1180 662L1194 686Z"/>` // a fallen trunk
    + [[40, 724, 46], [250, 730, 34], [470, 730, 40], [770, 736, 32], [1010, 730, 44], [1096, 722, 30], [1350, 708, 48], [1500, 718, 38]].map(each => fern(...each)).join("")
    + giant(-6, 330, 30, 41) + giant(1622, 270, 34, 44)
    + `<path d="M-10 724C120 706 260 730 420 726C640 720 760 742 930 730C1010 724 1060 719 1112 714M1312 703C1450 708 1540 724 1610 716" fill="none" stroke="#a8e6bd" stroke-opacity=".3" stroke-width="1.4"/>`, NEAR, 250);
  for (const [n, [x, y, size, flip]] of [[1060, 726, .98, 1], [1222, 684, .9, -1], [1262, 681, .78, -1]].entries()) {
    const el = put(critter(), size, NEAR, true), at = lean => `translate(${px(x)}, ${px(y)}) scaleX(${flip}) rotate(${lean}deg)`;
    el.style.transformOrigin = "50% 100%"; // the feet stay where they are
    play(el, [[0, 0], [.3, 0], [.4, -5], [.6, -5], [.7, 4], [.86, 4], [.94, 0], [1, 0]].map(([offset, lean]) => ({ offset, transform: at(lean), easing: "ease-in-out" })), 6 + n * 1.7);
  }
  const random = dice(6);
  for (const n of range(14)) {
    const x = 60 + 1500 * random(), y = 560 + 150 * random(), el = add(stage, "firefly", `left: ${px(x)}; top: ${px(y)}`), to = () => `translate(${px(60 * random() - 30)}, ${px(40 * random() - 26)})`;
    play(el, [{ opacity: 0, transform: to() }, { opacity: .9, transform: to() }, { opacity: .1, transform: to() }, { opacity: .8, transform: to() }, { opacity: 0, transform: to() }], 7 + 6 * random(), { delay: -9000 * random() });
  }
}

backdrop({ focus: 1100, calm: 8, build });
