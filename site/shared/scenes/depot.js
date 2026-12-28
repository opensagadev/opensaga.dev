// A storehouse without an end: crates up to the ceiling, one of them with a glow inside, and somebody who should not be there.
import { backdrop, dice, range } from "./backdrop.js";
import { explorer, loader } from "./shapes.js";

const NEAR = "#050703", EYE = 5.2, FAR = 86, AISLE = 4.6, DEEP = 3.2, FIRST = 7.5, LAMPS = [17, 28, 39, 50, 61, 72];
const CROSSING = 24.5, LOOP = 44;
const SECRET = 3; // the row of the crate that glows
/** Where a point of the hall, in metres from the middle of the aisle, is in the picture. */
const at = (x, y, z) => [1130 + 760 * x / z, 372 + 760 * (EYE - y) / z];
const line = points => "M" + points.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L");
const blend = (a, b, share) => a.map((v, i) => v + (b[i] - v) * share);

/** What a surface looks like: `lit` is how much of the lamps it gets, and the air swallows what is far away. */
function paint(z, lit) {
  const lamp = Math.max(...LAMPS.map(each => Math.exp(-(((z - each) / 4.2) ** 2)))), near = Math.min(1, Math.max(0, (z - 6) / 16));
  const wood = blend([7, 10, 6], [176, 156, 84], lit * (.16 + .84 * lamp) * (.16 + .84 * near));
  return `rgb(${blend(wood, [206, 214, 128], .8 * Math.min(1, Math.max(0, z - 14) / (FAR - 14)) ** 1.25).map(Math.round)})`;
}

/** One side of a crate: boards in a frame, and on some a brace from corner to corner. */
function side(corners, z, lit, brace) {
  const [a, b, c, d] = corners, point = (u, v) => [0, 1].map(i => (a[i] * (1 - u) + b[i] * u) * (1 - v) + (d[i] * (1 - u) + c[i] * u) * v), color = paint(z, lit);
  let face = `<path d="${line(corners)}Z" fill="${color}" stroke="${color}" stroke-width=".6"/>`;
  if (z > 58) return face;
  const e = .1, inner = [point(e, e), point(1 - e, e), point(1 - e, 1 - e), point(e, 1 - e)];
  face += `<path d="${line(inner)}Z" fill="${paint(z, lit * .72)}"/><path d="${[.3, .5, .7].map(v => line([point(e, v), point(1 - e, v)])).join("")}" fill="none" stroke="${paint(z, lit * .4)}" stroke-width="${(26 / z).toFixed(2)}"/>`;
  if (brace) face += `<path d="${line(brace > 0 ? [point(e, .8), point(.8, e), point(1 - e, e), point(1 - e, .2), point(.2, 1 - e), point(e, 1 - e)] : [point(e, e), point(.2, e), point(1 - e, .8), point(1 - e, 1 - e), point(.8, 1 - e), point(e, .2)])}Z" fill="${color}"/>`;
  return `${face}<path d="${line(corners)}Z" fill="none" stroke="${paint(z, lit * .25)}" stroke-width="${(30 / z).toFixed(2)}"/>`;
}

/** The hall from its far end to the viewer. */
function hall() {
  const random = dice(1957), rows = range(Math.floor((FAR - FIRST) / DEEP)), COLUMNS = 9;
  const high = [-1, 1].map(() => rows.map(r => range(COLUMNS).map(c => r === 5 || r === 13 ? 0 : 2 + Math.floor(random() * 2.4) + Math.min(2, Math.floor(c * .7))))); // two ways across are left free
  high[1][SECRET][0] = 2;
  let body = "";
  for (const r of rows.toReversed()) {
    const z = FIRST + r * DEEP, gap = r < 3 ? 0 : 1, back = z + DEEP * (1 - .05 * gap); // no light between the nearest ones, where the text is
    for (const lamp of LAMPS) if (lamp >= z && lamp < z + DEEP) body += shaft(lamp);
    for (const [s, way] of [-1, 1].entries())
      for (const c of range(COLUMNS).reverse()) {
        const left = way * (AISLE + c * 3.3), right = way * (AISLE + c * 3.3 + 3.3 - .1 * gap);
        for (const n of range(high[s][r][c])) {
          const low = n * 2.7, top = low + 2.7 - .06 * gap, brace = [0, 0, 1, -1][Math.floor(random() * 4)], tone = .75 + .35 * random();
          if (!r || high[s][r - 1][c] <= n) body += side([at(left, top, z), at(right, top, z), at(right, low, z), at(left, low, z)], z, .42 * tone, brace);
          if (!c || high[s][r][c - 1] <= n) body += side([at(left, top, z), at(left, top, back), at(left, low, back), at(left, low, z)], z + 1.5, tone * (1 - n * .1), brace);
          if (top < EYE && n === high[s][r][c] - 1) body += side([at(left, top, back), at(right, top, back), at(right, top, z), at(left, top, z)], z + 1.5, 1.1 * tone, 0);
        }
      }
  }
  return body;
}

/** A lamp on its cable, and the light that falls from it. */
function shaft(z) {
  const [x, y] = at(0, z < 20 ? 16 : 12, z), k = 760 / z, foot = at(0, 0, z)[1], strength = Math.min(1, (z - 8) / 20);
  return `<path d="M${x - .9 * k} ${y}L${x - 5.4 * k} ${foot}A${5.4 * k} ${1.5 * k * 12 / z} 0 0 0 ${x + 5.4 * k} ${foot}L${x + .9 * k} ${y}Z" fill="url(#shaft)" fill-opacity="${(.3 * strength).toFixed(2)}"/>`
    + `<path d="M${x - .05 * k} ${y - .6 * k}V${y - 6 * k}H${x + .05 * k}V${y - .6 * k}L${x + 1.05 * k} ${y}H${x - 1.05 * k}Z" fill="${NEAR}"/><ellipse cx="${x}" cy="${y}" rx="${.85 * k}" ry="${.16 * k}" fill="#fbffd9"/>`;
}

function build({ row, put, play, add, px }) {
  const stage = document.querySelector(".backdrop"), end = at(0, 0, FAR);
  row(`<defs><radialGradient id="end"><stop offset="0" stop-color="#eef4b4"/><stop offset=".3" stop-color="#c3cc78" stop-opacity=".75"/><stop offset="1" stop-color="#4b5426" stop-opacity="0"/></radialGradient>
    <linearGradient id="shaft" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#f4ffb8"/><stop offset="1" stop-color="#e6ee9c" stop-opacity=".25"/></linearGradient>
    <linearGradient id="floor" x1="0" x2="0" y1="${end[1]}" y2="800" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#c3ca7e"/><stop offset=".12" stop-color="#6d7238"/><stop offset=".45" stop-color="#23270f"/><stop offset="1" stop-color="${NEAR}"/></linearGradient>
    <radialGradient id="pool"><stop offset="0" stop-color="#f1f7b4" stop-opacity=".75"/><stop offset="1" stop-color="#d8e08a" stop-opacity="0"/></radialGradient></defs>
    <ellipse cx="1130" cy="372" rx="420" ry="250" fill="url(#end)"/><rect y="${end[1]}" width="1600" height="400" fill="url(#floor)"/>`
    + LAMPS.map(z => { const [x, y] = at(0, 0, z); return `<ellipse cx="${x}" cy="${y}" rx="${5600 / z}" ry="${26000 / z / z}" fill="url(#pool)" fill-opacity="${Math.min(1, z / 30)}"/>`; }).join("")
    + range(9).reverse().map(n => { const z = 12 + n * 8, [x, y] = at(-60, 15.5, z), [right] = at(60, 0, z), k = 760 / z; return `<path d="M${x} ${y}H${right}V${y + .7 * k}H${x}Z" fill="${paint(z + 8, .1)}"/>`; }).join("") + hall(), NEAR);

  // the light in the crate that nobody was meant to open
  const z = FIRST + SECRET * DEEP, back = z + DEEP * .95, slit = (from, to, y) => line([at(AISLE, y + .05, z + from), at(AISLE, y + .05, z + to), at(AISLE, y - .05, z + to), at(AISLE, y - .05, z + from)]) + "Z";
  const inside = row(`<defs><radialGradient id="gold"><stop offset="0" stop-color="#ffd76a" stop-opacity=".7"/><stop offset="1" stop-color="#ffb52e" stop-opacity="0"/></radialGradient></defs>
    <ellipse cx="${at(AISLE, 1.3, z + 1.5)[0]}" cy="${at(AISLE, 1.3, z + 1.5)[1]}" rx="150" ry="120" fill="url(#gold)"/><path d="${[.4, .92, 1.45, 1.97, 2.3].map((y, n) => slit(.3 + n % 2 * .3, 2.8 - n % 3 * .3, y)).join("")}${line([at(AISLE, 2.64, z), at(AISLE, 2.64, back), at(AISLE, 2.58, back), at(AISLE, 2.58, z)])}Z" fill="#fff0b0"/>`, NEAR, 300);
  play(inside, [{ opacity: .35 }, { opacity: .95 }, { opacity: .55 }, { opacity: 1 }, { opacity: .35 }], 7);

  // somebody with a hat, from one side to the other as soon as the aisle is free
  const [from, ground] = at(-AISLE, 0, CROSSING), [to] = at(AISLE, 0, CROSSING), size = 760 / CROSSING * 1.95 / 64;
  const view = add(stage, "outside", `left: ${px(from)}; top: ${px(ground - 130)}; width: ${px(to - from)}; height: ${px(140)}`), man = put(explorer(), size, NEAR, true, view);
  const pose = (second, x) => ({ offset: second / LOOP, transform: `translate(${px(x)}, ${px(130)})` }), wide = to - from;
  play(man, [{ ...pose(0, -60) }, pose(3, -60), pose(3.5, 26), pose(5.5, 26), pose(8, wide + 60), { ...pose(LOOP, wide + 60) }], LOOP);
  const swing = (part, a, b, low, late) => {
    const share = n => Math.sin((n / 12 + late) * 2 * Math.PI);
    play(man.querySelector(part), range(13).map(n => ({ transform: `rotate(${((a + b) / 2 + (b - a) / 2 * share(n)).toFixed(1)}deg)` })), .56);
    play(man.querySelector(`${part} .low`), range(13).map(n => ({ transform: `rotate(${(low[0] + low[1] * Math.max(0, share(n + 3.4))).toFixed(1)}deg)` })), .56);
  };
  swing(".leg.a", -52, 30, [12, 78], 0), swing(".leg.b", -52, 30, [12, 78], .5), swing(".arm.a", -55, 42, [-78, -14], .5), swing(".arm.b", -55, 42, [-78, -14], 0);

  // the night shift takes one more crate to the back
  const cart = put(loader(), 1, "#0b0e06", true), way = [];
  for (const n of range(41)) {
    const share = n / 40, far = 2.3 + 75 * share ** 1.6, [x, y] = at(1.1 - .6 * share, 0, far);
    way.push({ offset: (13 + 22 * share) / LOOP, opacity: Math.min(1, (1 - share) * 8), transform: `translate(${px(x)}, ${px(y)}) scale(${(760 / far * 3.1 / 120).toFixed(3)})` });
  }
  play(cart, [{ ...way[0], offset: 0, opacity: 0 }, { ...way[0], opacity: 0 }, ...way, { ...way.at(-1), offset: 1, opacity: 0 }], LOOP);

  const random = dice(5);
  for (const n of range(16)) { // dust in the light
    const lamp = LAMPS[n % 3], [x, y] = at(-4 + 8 * random(), 2 + 8 * random(), lamp), mote = add(stage, "mote");
    play(mote, [0, .25, .5, .75, 1].map(share => ({ opacity: [0, .8, .5, .8, 0][share * 4], transform: `translate(${px(x + 26 * Math.sin(share * 5 + n))}, ${px(y + 60 * share)})` })), 11 + 5 * random(), { delay: -16000 * random() });
  }
}

backdrop({ focus: 1130, calm: 5, build });
