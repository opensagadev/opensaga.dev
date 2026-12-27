// An island with a restless mountain, seen from the beach at night. Somebody sails home, and old stones still glow.
import { backdrop, dice, mist, range, stand } from "./backdrop.js";
import { bird, palm, pillar, sail } from "./shapes.js";

const FAR = "#4a1a26", MID = "#1c1220", NEAR = "#070509", HAZE = "#d5512f";
const LOOP = 24, TOP = [1130, 330], SEA = 640;
/** The beach in front. */
const beach = x => 742 - 30 * Math.exp(-(((x - 1420) / 260) ** 2)) - 14 * Math.exp(-(((x - 120) / 240) ** 2)) + 4 * Math.sin(x / 90);

/** The mountain with its open top, and the lava that found a way down. */
function mountain() {
  const [x, y] = TOP, random = dice(6);
  const side = (dir, wide) => range(9).map(n => { const s = (n + 1) / 9; return `L${(x + dir * (46 + wide * s ** 1.5 + (n < 8 ? 14 * random() : 0))).toFixed(0)} ${(y + (SEA + 10 - y) * s ** .82).toFixed(0)}`; });
  const left = side(-1, 520), right = side(1, 480);
  const flows = [[-22, "l-16 44l12 34l-30 52l6 38l-34 46l4 40"], [6, "l10 60l-14 40l22 58l-8 44l18 60"], [30, "l22 40l-4 36l34 48l2 42"]];
  return `<path d="M${x - 46} ${y}${left.join("")}H${x + 526}${right.reverse().join("")}L${x + 46} ${y}l-14 10l-12 -6l-18 9l-16 -8l-14 5Z"/>
    <path d="M${x + 46} ${y}${side(1, 480).join("")}L${x + 210} ${SEA + 10}L${x + 120} ${y + 150}Z" fill="#000" fill-opacity=".2"/>
    ${flows.map(([at, way]) => `<path d="M${x + at} ${y + 4}${way}" fill="none" stroke="#ff7a35" stroke-width="7" stroke-linejoin="round" stroke-opacity=".35"/><path d="M${x + at} ${y + 4}${way}" fill="none" stroke="#ffc56b" stroke-width="2.6" stroke-linejoin="round"/>`).join("")}
    <path d="M${x - 44} ${y + 1}l14 5l16 -8l18 9l12 -6l14 10l16 -11q-45 -12 -90 1Z" fill="#ffb04f"/>`;
}

/** Forest along the shore: every bump is a crown. */
function shore(seed, from, to, high) {
  const random = dice(seed);
  let d = `M${from} ${SEA + 26}`;
  for (let x = from; x < to;) {
    const w = 16 + 22 * random(), y = SEA + 14 - high * Math.sin((x - from) / (to - from) * Math.PI) * (.6 + .4 * random());
    d += `L${x.toFixed(0)} ${y.toFixed(0)}q${(w / 2).toFixed(0)} ${(-w * .8).toFixed(0)} ${w.toFixed(0)} 0`, x += w;
  }
  return `<path d="${d}L${to} ${SEA + 26}Z"/>`;
}

function build({ row, put, walk, fly, stars, play, add, px }) {
  const stage = document.querySelector(".backdrop"), [x, y] = TOP;
  row(`${stars(190, 400, 2006)}<defs><radialGradient id="fire"><stop offset="0" stop-color="#ffb45e" stop-opacity=".85"/><stop offset=".3" stop-color="#f0552c" stop-opacity=".45"/><stop offset="1" stop-color="#8f1d2c" stop-opacity="0"/></radialGradient></defs>
    <ellipse cx="${x}" cy="${y + 40}" rx="560" ry="330" fill="url(#fire)"/>`, "#fff");
  // smoke that drifts off with the wind
  for (const n of range(5)) {
    const puff = add(stage, "smoke", `left: ${px(x)}; top: ${px(y)}; width: ${px(190)}; height: ${px(120)}; margin: ${px(-80)} 0 0 ${px(-95)}`);
    play(puff, [{ opacity: 0, transform: "scale(.3)" }, { offset: .2, opacity: .8, transform: `translate(${px(40)}, ${px(-46)}) scale(.75)` }, { opacity: 0, transform: `translate(${px(330)}, ${px(-190)}) scale(2.1)` }], 20, { delay: -n * 4000 });
  }
  row(mountain() + mist(HAZE, 520, .3), FAR, 300, SEA + 12);
  play(add(stage, "crater", `left: ${px(x)}; top: ${px(y - 6)}; width: ${px(300)}; height: ${px(170)}; margin: ${px(-85)} 0 0 ${px(-150)}`), [{ opacity: .45 }, { opacity: 1 }, { opacity: .6 }, { opacity: .95 }, { opacity: .45 }], 5.5);
  const random = dice(31);
  for (const n of range(9)) { // sparks
    const far = -60 + 170 * random(), high = 90 + 110 * random();
    play(add(stage, "spark", `left: ${px(x - 26 + 52 * random())}; top: ${px(y)}`), [{ opacity: 0, transform: "none" }, { offset: .1, opacity: 1 }, { offset: .5, opacity: .9, transform: `translate(${px(far * .6)}, ${px(-high)})`, easing: "ease-in" }, { opacity: 0, transform: `translate(${px(far)}, ${px(-high * .3)})` }], 3.4 + 2 * random(), { delay: -5000 * random() });
  }
  // the sea with the fire in it
  const glints = range(34).map(() => { const s = random(), w = 14 + 70 * random() * (.4 + s); return `M${(x + (random() - .5) * (160 + 420 * s) - w / 2).toFixed(0)} ${(SEA + 14 + 110 * s).toFixed(0)}h${w.toFixed(0)}`; }).join("");
  row(`<defs><linearGradient id="sea" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#5e2431"/><stop offset="1" stop-color="#120b17"/></linearGradient></defs><rect y="${SEA + 8}" width="1600" height="170" fill="url(#sea)"/>`, MID, SEA);
  play(row(`<path d="${glints}" stroke="#ff9a55" stroke-opacity=".5" stroke-width="2" stroke-linecap="round"/>`, MID, SEA), [{ opacity: .5, transform: "translateX(0)" }, { opacity: 1, transform: `translateX(${px(9)})` }, { opacity: .5, transform: "translateX(0)" }], 5);
  row(shore(4, 640, 960, 26) + shore(9, 1290, 1640, 40) + shore(2, -40, 210, 18), MID, SEA - 60);
  walk(put(sail(), .8, "#0d0810", true), -80, 1700, SEA + 62, 13, .3);
  for (const n of range(5)) {
    const el = put(bird(), .6 + (n % 3) * .14, "#1a0d14"), late = 3 + n * .5;
    fly(el, [[late, 1480 + n * 20, 560 - n * 8, .8], [late + 5, 1180 - n * 16, 470 - n * 12, .9], [late + 11, 640 - n * 20, 520 - n * 16, 1], [late + 17, -60, 430 - n * 14, 1.1]], LOOP, .2);
    play(el.firstElementChild, [{ transform: "scaleY(1)" }, { transform: "scaleY(-.5)" }, { transform: "scaleY(1)" }], .5 + n * .04);
  }
  const at = [[1320, 1.25], [1396, 1.6], [1478, 1.15]];
  row(`<path d="M-10 800V${range(82).map(n => `${n ? "L" + n * 20 + " " : ""}${beach(n * 20).toFixed(1)}`).join("")}V800Z"/>` + at.map(([x, size]) => stand(pillar(), x, beach(x) + 5, size)).join("")
    + [[1560, 1.7, 1], [1240, 1, -1], [70, 1.6, 1], [168, 1.15, -1], [560, .8, 1]].map(([x, size, lean]) => stand(palm(lean), x, beach(x) + 5, size)).join("")
    + `<path d="M${range(82).map(n => `${n * 20} ${beach(n * 20).toFixed(1)}`).join("L")}" fill="none" stroke="#ff9a62" stroke-opacity=".4" stroke-width="1.5"/>`, NEAR, 440);
  for (const [n, [x, size]] of at.entries()) // the signs on the stones, one after the other
    play(add(stage, "sign", `left: ${px(x)}; top: ${px(beach(x) + 5 - 62 * size)}; width: ${px(64 * size)}; height: ${px(64 * size)}; margin: ${px(-32 * size)} 0 0 ${px(-32 * size)}`), [{ opacity: .15 }, { opacity: .9 }, { opacity: .15 }], 6, { delay: -n * 2000 });
}

backdrop({ focus: 1170, calm: 9, build });
