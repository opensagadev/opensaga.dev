// Two suns set behind a desert town. A freighter runs from its hunters, and a rolling fortress crosses the dunes.
import { backdrop, dice, mist, range, stand } from "./backdrop.js";
import { barrel, butler, crawler, fighter, freighter, hunter, pilgrim, skimmer, vaporator } from "./shapes.js";

const FAR = "#4a3157", MID = "#1f1838", NEAR = "#05060f", HAZE = "#d9774f";

/** Table mountains: flat on top, steep at the sides, and low where the suns go down. */
function mesas(seed, foot) {
  const random = dice(seed);
  let d = `M-20 800V${foot}`;
  for (let x = -20; x < 1620;) {
    const w = 60 + 170 * random(), h = (x > 900 && x < 1290 ? .3 : 1) * (26 + 104 * random() ** 1.6), lean = 8 + 16 * random(), step = h * (.35 + .3 * random());
    d += `L${x.toFixed(0)} ${foot}l${lean.toFixed(0)} ${(-step).toFixed(0)}h${(w * .08).toFixed(0)}l${(lean * .7).toFixed(0)} ${(step - h).toFixed(0)}h${(w * .62).toFixed(0)}l${(lean * .6).toFixed(0)} ${(h * .4).toFixed(0)}h${(w * .1).toFixed(0)}l${(lean * 1.3).toFixed(0)} ${(h * .6).toFixed(0)}`;
    x += w + lean * 2.6 + 90 * random() ** 2;
  }
  return `<path d="${d}V800Z"/>`;
}

/** A town of domes and round towers between two x, standing on `foot`. */
function town(seed, from, to, foot, tall) {
  const random = dice(seed);
  let walls = "", lit = "";
  const round = (x, y, r, flat = 1) => `M${x - r} ${y}A${r} ${r * flat} 0 0 1 ${x + r} ${y}Z`;
  for (let x = from; x < to;) {
    const middle = 1 - Math.abs((x - from) / (to - from) * 2 - 1), h = 20 + tall * (.25 + .75 * middle) * random(), w = 26 + 44 * random(), y = foot - h, kind = random(), c = x + w / 2;
    if (kind < .3) walls += `M${x} ${foot + 60}L${x + 3} ${y}H${x + w - 3}L${x + w} ${foot + 60}Z` + round(c, y + 1, w * .4, .9) + `M${c - .8} ${y - w * .34 - 18}h1.6v20h-1.6Z`; // a house with a dome
    else if (kind < .5) walls += `M${c - 10} ${foot + 60}L${c - 7} ${y - 30}H${c + 7}L${c + 10} ${foot + 60}ZM${c - 11} ${y - 30}h22v-7h-22Z` + round(c, y - 36, 8, 1.1) + `M${c - .6} ${y - 66}h1.2v24h-1.2Z`; // a tower
    else if (kind < .78) walls += `M${x} ${foot + 60}L${x + 3} ${y + 8}H${x + w - 3}L${x + w} ${foot + 60}ZM${x + 6} ${y + 8}v-9h${(w * .4).toFixed(0)}v9ZM${x + w - 9} ${y + 8}v-22h1.4v22Z`; // a flat roof
    else walls += round(c, foot + 4, w * .8, .82) + `M${c - w * .16} ${foot - w * .6}h${(w * .32).toFixed(1)}v-6h${(-w * .32).toFixed(1)}Z`; // a dome on the ground
    for (let n = 0; n < 5; n++) if (random() < .5) lit += `M${(x + 7 + random() * (w - 18)).toFixed(1)} ${(foot - 6 - random() * Math.max(4, h - 20)).toFixed(1)}h3.4v4.600h-3.4Z`;
    x += w * (.8 + .5 * random());
  }
  return `<path d="${walls}"/><path class="lit" d="${lit}"/>`;
}

function build({ row, put, walk, fly, shoot, stars, play, add, px }) {
  row(`${stars(240, 430, 1977)}<defs><radialGradient id="dusk"><stop offset="0" stop-color="#ffcf8a" stop-opacity=".85"/><stop offset=".3" stop-color="#f08a55" stop-opacity=".42"/><stop offset="1" stop-color="#c2527a" stop-opacity="0"/></radialGradient>
    <linearGradient id="sun" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#fff3cf"/><stop offset="1" stop-color="#ffc06a"/></linearGradient><linearGradient id="red" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#ffc98f"/><stop offset="1" stop-color="#f2703f"/></linearGradient></defs>
    <ellipse cx="1130" cy="560" rx="620" ry="330" fill="url(#dusk)"/><circle cx="1104" cy="566" r="76" fill="url(#sun)"/><circle cx="1246" cy="592" r="44" fill="url(#red)"/>`, "#fff");
  row(mesas(21, 640) + mist(HAZE, 540, .55), FAR, 500);
  // the chase: a freighter, two hunters on its tail, and a friend who comes to help
  const RUN = [[1, -120, 590, .4], [4, 420, 596, .54], [6.5, 840, 430, .78], [8.4, 1130, 250, .95], [10.6, 1500, 190, .8], [12.5, 1760, 120, .66]];
  const after = (late, dy, share) => RUN.map(([t, x, y, size]) => [t + late, x, y + dy, size * share]);
  const BACK = [[17, 1740, 210, .5], [20, 1330, 300, .72], [22.4, 960, 400, .9], [24.4, 690, 500, .8], [26.2, 420, 590, .6], [28.6, -140, 620, .4]];
  fly(put(freighter(), 1, NEAR), RUN, 34, .8);
  for (const [late, dy] of [[1.15, -46], [1.6, 38]]) {
    const el = put(hunter(), .62, NEAR);
    fly(el, after(late, dy, 1), 34, .5);
    shoot(el, 60, 31, 420, dy < 0 ? 34 : -30, "#7dff8a", dy < 0 ? [5, 5.35, 9, 9.35] : [6.6, 6.95, 10.2], 34, .4, 30);
  }
  const friend = put(fighter(), .8, NEAR);
  fly(friend, BACK, 34, .8);
  shoot(friend, 136, 34, 460, 0, "#ff6a4d", [21, 21.3, 23.4, 23.7], 34, .4, 30);
  fly(put(hunter(), .62, NEAR), BACK.map(([t, x, y, size]) => [t - 1.3, x, y - 14, size]), 34, .5);
  row(town(9, 600, 1010, 668, 92) + town(4, 1290, 1640, 672, 74) + town(15, -20, 330, 676, 46)
    + [[1050, .5], [1262, .55], [560, .6], [430, .5], [1180, .42]].map(([x, size]) => stand(vaporator(), x, 680, size)).join("")
    + `<path d="M-10 800V676C180 660 330 690 560 676S980 656 1180 676S1500 684 1610 668V800Z"/>` + mist(HAZE, 600, .2), MID, 480);
  const fortress = put(crawler(), .74, "#130f26", true);
  walk(fortress, 1800, -200, 716, 11, .13);
  play(add(fortress, "dust"), [{ opacity: .5 }, { opacity: .9 }, { opacity: .5 }], 3);
  const racer = put(skimmer(), .72, NEAR);
  add(racer, "wake");
  play(racer, [{ offset: 0, transform: `translate(${px(-160)}, ${px(716)})` }, { offset: .3, transform: `translate(${px(560)}, ${px(706)})` }, { offset: .62, transform: `translate(${px(1220)}, ${px(714)})` }, { offset: .82, transform: `translate(${px(1780)}, ${px(700)})` }, { offset: 1, transform: `translate(${px(1780)}, ${px(700)})` }], 19);
  // the crest in front, where three stop to watch the suns go down
  row(`<path d="M-10 800V742C150 716 300 752 520 748C760 742 930 690 1096 690C1240 690 1360 748 1610 738V800Z"/>`
    + stand(pilgrim(), 1092, 692, 1.05) + stand(butler(), 1130, 693, 1.02) + stand(barrel(), 1062, 692, .95)
    + stand(vaporator(), 1452, 746, 1.15) + stand(vaporator(), 1330, 730, .8) + stand(vaporator(), 214, 736, 1.1) + stand(vaporator(), 90, 734, .75)
    + `<path d="M-10 742C150 716 300 752 520 748C760 742 930 690 1096 690C1240 690 1360 748 1610 738" fill="none" stroke="#ffb27a" stroke-opacity=".4" stroke-width="1.4"/>`, NEAR, 550);
  for (const [n, [x, y]] of [[1452, 575], [214, 573]].entries()) play(add(document.querySelector(".backdrop"), "beacon", `left: ${px(x)}; top: ${px(y)}`), [{ opacity: .1 }, { opacity: 1, offset: .08 }, { opacity: .1, offset: .2 }, { opacity: .1 }], 2.6 + n * .7);
}

backdrop({ focus: 1110, calm: 8.2, build });
