// A temple in the jungle at sunset: somebody took what was not theirs, and a boulder is on the way.
import { backdrop, dice, mist, range, stand } from "./backdrop.js";
import { bird, boulder, cart, explorer, palm, seaplane, swinger } from "./shapes.js";

const FAR = "#6b6a37", MID = "#26361f", NEAR = "#040a06", HAZE = "#e0a94f";
const LOOP = 21, LEFT = 880, RIGHT = 1060, BRANCH = [970, 498], ROPE = 143, REACH = 134, RUN = 122, ROLL = 158, LEAP = 6.4, LAND = 7.75;
/** The ground of the chase on both sides of the gorge. */
const ground = x => x >= RIGHT ? 692 - (x - RIGHT) * .1 : 692 + (LEFT - x) * .035 + 5 * Math.sin((LEFT - x) / 70);

/** Hills under trees: every bump is a crown. */
function trees(seed, foot, high, size) {
  const random = dice(seed);
  let d = `M-30 800V${foot}`;
  for (let x = -30; x < 1640;) {
    const w = size * (.6 + .8 * random()), y = foot - high * (.5 + .5 * Math.sin(x / 210 + seed)) - random() * size * .4;
    d += `L${x.toFixed(0)} ${y.toFixed(0)}q${(w * .1).toFixed(0)} ${(-w * .55).toFixed(0)} ${(w * .5).toFixed(0)} ${(-w * .5).toFixed(0)}t${(w * .5).toFixed(0)} ${(w * .5).toFixed(0)}`;
    x += w * .92;
  }
  return `<path d="${d}V800Z"/>`;
}

/** Ten steps of stone with stairs up the middle and a shrine on top. */
function temple(x, foot) {
  const random = dice(8), top = foot - 230;
  let walls = "", seams = "";
  for (let n = 0; n < 10; n++) {
    const y = top + n * 23, half = 62 + n * 20;
    walls += `M${x - half} ${foot + 40}L${x - half + 4} ${y}H${x + half - 4}L${x + half} ${foot + 40}ZM${x - half - 1} ${y}h${2 * half + 2}v5h${-2 * half - 2}Z`;
    for (let k = 0; k < 4 + n; k++) seams += `M${(x - half + 8 + random() * (2 * half - 40)).toFixed(0)} ${y + 8 + (k % 2) * 8}h${(9 + random() * 16).toFixed(0)}`;
  }
  const shrine = `M${x - 46} ${top + 2}V${top - 44}H${x + 46}V${top + 2}ZM${x - 56} ${top - 44}L${x - 50} ${top - 56}H${x + 50}L${x + 56} ${top - 44}ZM${x - 38} ${top - 56}L${x - 32} ${top - 72}H${x + 32}L${x + 38} ${top - 56}ZM${x - 22} ${top - 72}V${top - 92}H${x + 22}V${top - 72}ZM${x - 30} ${top - 88}l6 -14h48l6 14Z`;
  return `<path d="${walls}${shrine}"/><path class="cut" d="${seams}" fill="none" stroke-width="1.6"/>`
    + `<path d="M${x - 26} ${foot + 40}L${x - 17} ${top}H${x + 17}L${x + 26} ${foot + 40}Z" fill="#000" fill-opacity=".28"/><path class="cut" d="${range(28).map(n => `M${x - 17 - n * .3} ${top + n * 9}h${34 + n * .6}`).join("")}" fill="none" stroke-width="2"/>`
    + `<path class="lit" d="M${x - 11} ${top + 1}V${top - 26}Q${x} ${top - 36} ${x + 11} ${top - 26}V${top + 1}Z"/>`;
}

/** A trestle of timber under the rails, between two x. */
function trestle(from, to, y) {
  let d = `M${from} ${y}H${to}v4H${from}Z`, beams = "";
  for (let x = from + 26; x < to; x += 54) beams += `M${x} ${y}L${x - 9} ${y + 130}M${x + 8} ${y}L${x + 17} ${y + 130}M${x - 5} ${y + 34}h18M${x - 7} ${y + 68}h22M${x + 8} ${y + 4}L${x + 47} ${y + 34}M${x + 47} ${y + 4}L${x + 11} ${y + 34}`;
  return `<path d="${d}"/><path d="${beams}" fill="none" stroke="currentColor" stroke-width="3"/>`;
}

/** The big tree whose branch reaches over the gorge, with what hangs from it. */
function tree() {
  const random = dice(5), [x, y] = BRANCH, hang = range(9).map(n => { const at = 800 + n * 24 + random() * 14, long = 24 + random() * 66; return `M${at.toFixed(0)} ${y - 6 + (970 - at) * -.05}q${(4 - 8 * random()).toFixed(1)} ${(long / 2).toFixed(0)} 0 ${long.toFixed(0)}`; });
  return `<path d="M700 760C742 736 752 690 750 610C748 520 736 470 700 420L716 412C742 440 758 468 766 500C790 476 830 470 868 480C910 490 940 490 ${x + 26} ${y - 14}L${x + 30} ${y - 8}C950 ${y + 6} 900 ${y + 8} 862 ${y - 2}C822 ${y - 10} 796 516 792 560C788 650 800 716 846 750Z"/>`
    + `<path d="${hang.join("")}" fill="none" stroke="currentColor" stroke-width="2.2"/>`
    + [[690, 408, 64], [742, 396, 56], [796, 420, 48], [642, 430, 50], [850, 452, 34], [716, 368, 50], [780, 380, 40], [1000, 480, 17], [900, 468, 24]].map(([cx, cy, r]) => {
      const n = 11; // a crown of leaves
      return `<path d="M${range(n).map(i => { const a = i / n * 6.283, b = (i + .5) / n * 6.283, far = r * (.92 + .22 * random()); return `${(cx + r * .82 * Math.cos(a)).toFixed(0)} ${(cy + r * .6 * Math.sin(a)).toFixed(0)}Q${(cx + far * 1.2 * Math.cos(b)).toFixed(0)} ${(cy + far * .9 * Math.sin(b)).toFixed(0)} `; }).join("")}${(cx + r * .82).toFixed(0)} ${cy}Z"/>`;
    }).join("");
}

function build({ row, put, walk, fly, stars, play, add, px }) {
  const stage = document.querySelector(".backdrop");
  row(`${stars(130, 330, 1981)}<defs><radialGradient id="glow"><stop offset="0" stop-color="#ffe3a0" stop-opacity=".9"/><stop offset=".34" stop-color="#f0a84a" stop-opacity=".4"/><stop offset="1" stop-color="#c86a30" stop-opacity="0"/></radialGradient><linearGradient id="sun" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#fff0c0"/><stop offset="1" stop-color="#ffb552"/></linearGradient></defs>
    <ellipse cx="1180" cy="500" rx="560" ry="340" fill="url(#glow)"/><circle cx="1180" cy="470" r="118" fill="url(#sun)"/>`, "#fff");
  row(trees(3, 640, 120, 34) + `<path d="M1390 800V560L1420 520L1500 508L1640 470V800Z"/>` + mist(HAZE, 500, .6), FAR, 400);
  const falls = add(stage, "falls", `left: ${px(1452)}; top: ${px(516)}; width: ${px(34)}; height: ${px(170)}`);
  play(add(falls, "water"), [{ transform: "translateY(-50%)" }, { transform: "translateY(0)" }], 2.4);
  // a plane comes to fetch somebody
  const plane = put(seaplane(), 1, "#141d10");
  fly(plane, [[8, 1760, 300, .42], [11, 1420, 336, .56], [13.2, 1150, 420, .72], [15.6, 850, 350, .9], [18, 480, 250, 1.05], [20.5, -160, 130, 1.2]], LOOP, .7);
  play(plane.querySelector(".prop"), [{ transform: "scaleY(1)" }, { transform: "scaleY(.12)" }, { transform: "scaleY(1)" }], .16);
  row(temple(1290, 690) + trees(9, 706, 26, 30) + trestle(-20, 690, 612)
    + [[1010, 700, 1], [1080, 706, .8], [1530, 690, 1.1], [1590, 700, .9], [716, 712, .9]].map(([x, y, size], n) => stand(palm(n % 2 ? -1 : 1), x, y, size)).join("") + mist(HAZE, 600, .3), MID, 350);
  for (const [n, x] of [1212, 1368].entries()) {
    const fire = add(stage, "fire", `left: ${px(x)}; top: ${px(464)}; width: ${px(9)}; height: ${px(20)}; margin-left: ${px(-4.5)}`);
    play(fire, [{ transform: "scale(1, 1)" }, { transform: "scale(.8, 1.25)" }, { transform: "scale(1.1, .85)" }, { transform: "scale(.9, 1.15)" }, { transform: "scale(1, 1)" }], .7 + n * .13);
  }
  for (const share of [.22, .27]) walk(put(cart(), .86, "#0d150c", true), -60, 760, 612, 74, share);
  // birds that the noise drives out of the trees
  for (const n of range(7)) {
    const el = put(bird(), .7 + (n % 3) * .16, "#10180d"), late = 2.6 + n * .22, x = 1130 + n * 22, y = 560 + (n * 37) % 46;
    fly(el, [[late, x, y, 1], [late + 1.6, x - 120, y - 110 - n * 9, 1], [late + 4, x - 360, y - 210 - n * 12, .9], [late + 8, x - 900, y - 300 - n * 14, .6]], LOOP, .3);
    play(el.firstElementChild, [{ transform: "scaleY(1)" }, { transform: "scaleY(-.5)" }, { transform: "scaleY(1)" }], .34 + n * .03);
  }

  // the chase; what falls into the gorge falls behind the cliffs
  const stone = put(boulder(), 1.05, "#0b140b"), frames = [], FIRST = 3.05, edge = FIRST + (1720 - RIGHT + 6) / ROLL;
  for (let n = 0; n <= LOOP * 12; n++) {
    const t = n / 12, x = 1720 - Math.max(0, t - FIRST) * ROLL, drop = Math.max(0, t - edge);
    frames.push({ offset: n / (LOOP * 12), transform: `translate(${px(Math.max(x, 940))}, ${px(Math.min(950, (x > RIGHT ? ground(x) : 692) - 41 + 560 * drop * drop))}) rotate(${(-Math.max(0, t - FIRST) * ROLL / 41).toFixed(3)}rad)` });
  }
  play(stone, frames, LOOP);
  const dust = add(stage, "puff", `left: ${px(970)}; top: ${px(770)}; width: ${px(230)}; height: ${px(120)}; margin: ${px(-60)} 0 0 ${px(-115)}`);
  play(dust, [{ offset: 0, opacity: 0, transform: "scale(.3)" }, { offset: (edge + .55) / LOOP, opacity: 0, transform: "scale(.3)" }, { offset: (edge + .8) / LOOP, opacity: .9, transform: "scale(.8)" }, { offset: (edge + 3) / LOOP, opacity: 0, transform: `translateY(${px(-46)}) scale(1.3)` }, { offset: 1, opacity: 0, transform: "scale(.3)" }], LOOP);

  row(`<path d="M-10 800V${ground(0)}${range(45).map(n => `L${n * 20} ${ground(n * 20).toFixed(1)}`).join("")}L${LEFT + 4} 698L${LEFT - 8} 716L${LEFT + 2} 738L${LEFT - 14} 764L${LEFT - 4} 800Z"/><path d="M${RIGHT - 4} 800L${RIGHT + 10} 762L${RIGHT - 2} 734L${RIGHT + 8} 712L${RIGHT - 3} 694L1610 ${ground(1610)}V800Z"/>`
    + tree() + stand(palm(-1), 1500, 654, 1.35) + stand(palm(), 1572, 650, 1.7) + stand(palm(), 60, 730, 1.6) + stand(palm(-1), 150, 734, 1.2) + stand(palm(), 610, 712, .8)
    + `<path d="M${range(45).map(n => `${n * 20} ${ground(n * 20).toFixed(1)}`).join("L")}M${RIGHT - 3} 693L1610 ${ground(1610)}" fill="none" stroke="#ffc87a" stroke-opacity=".42" stroke-width="1.4"/>`, NEAR, 300);

  // who runs, and how: legs and arms swing against each other
  const man = put(explorer(), 1.15, NEAR, true), START = 1700, way = [], hidden = [];
  for (let n = 0; n <= LOOP * 6; n++) {
    const t = n / 6, x = t < LEAP ? BRANCH[0] + REACH + (LEAP - t) * RUN : t < LAND ? (t - LEAP < (LAND - LEAP) / 2 ? BRANCH[0] + REACH : BRANCH[0] - REACH) : BRANCH[0] - REACH - (t - LAND) * RUN;
    way.push({ offset: t / LOOP, transform: `translate(${px(Math.min(START, x))}, ${px(ground(x) + 1.5)}) scaleX(-1)` });
  }
  play(man, way, LOOP);
  for (const [at, opacity] of [[0, 1], [LEAP, 1], [LEAP, 0], [LAND, 0], [LAND, 1], [LOOP, 1]]) hidden.push({ offset: at / LOOP, opacity });
  play(man.firstElementChild, hidden, LOOP);
  const swing = (part, from, to, low, late) => {
    const at = share => Math.sin((share + late) * 2 * Math.PI), pose = make => range(13).map(n => ({ transform: `rotate(${make(n / 12).toFixed(1)}deg)` }));
    play(man.querySelector(part), pose(s => (from + to) / 2 + (to - from) / 2 * at(s)), .56);
    play(man.querySelector(`${part} .low`), pose(s => low[0] + low[1] * Math.max(0, at(s + .28))), .56);
  };
  swing(".leg.a", -58, 34, [12, 84], 0), swing(".leg.b", -58, 34, [12, 84], .5), swing(".arm.a", -62, 48, [-78, -14], .5), swing(".arm.b", -62, 48, [-78, -14], 0);
  // over the gorge on the whip, which hangs from the branch
  const angle = Math.asin((RIGHT - LEFT) / 2 / ROPE), rope = add(stage, "whip", `left: ${px(BRANCH[0])}; top: ${px(BRANCH[1])}; height: ${px(ROPE)}`), turn = [];
  const hanging = put(swinger(), 1.15, NEAR, false, rope);
  hanging.style.transform = `translate(0, ${px(ROPE + 43)}) scaleX(-1)`;
  for (let n = 0; n <= 14; n++) turn.push({ offset: (LEAP + (LAND - LEAP) * n / 14) / LOOP, opacity: 1, transform: `rotate(${(-angle * Math.cos(Math.PI * n / 14)).toFixed(4)}rad)` });
  play(rope, [{ ...turn[0], offset: 0, opacity: 0 }, { ...turn[0], opacity: 0 }, ...turn, { ...turn[14], opacity: 0 }, { ...turn[14], offset: 1, opacity: 0 }], LOOP);
}

backdrop({ focus: 1010, calm: 7, build });
