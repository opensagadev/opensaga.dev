// A hidden base on a world of ice. A patrol comes home through the snow, and small craft look for whoever is still out there.
import { backdrop, dice, mist, range, stand } from "./backdrop.js";
import { craft, dish, mount, sentry, turret } from "./shapes.js";

const FAR = "#5d86a3", MID = "#1f4258", NEAR = "#050d16", HAZE = "#a9d3e2", SNOW = "#d8f2fa";
const LOOP = 60;
/** The ridge in front, on which everybody walks. */
const ridge = x => 742 - 46 * Math.exp(-(((x - 1140) / 230) ** 2)) + 7 * Math.sin(x / 120);

/** Peaks with a side in the light, between two heights. */
function peaks(seed, foot, high, wide) {
  const random = dice(seed);
  let land = `M-30 800V${foot}`, light = "";
  for (let x = -60; x < 1640;) {
    const w = wide * (.6 + .8 * random()), h = high * (.35 + .65 * random()), top = x + w * (.4 + .2 * random()), y = foot - h, notch = h * (.3 + .2 * random());
    land += `L${x.toFixed(0)} ${foot}L${(top - w * .16).toFixed(0)} ${(y + notch).toFixed(0)}L${(top - w * .1).toFixed(0)} ${(y + notch * .8).toFixed(0)}L${top.toFixed(0)} ${y.toFixed(0)}L${(top + w * .13).toFixed(0)} ${(y + notch * .7).toFixed(0)}L${(top + w * .2).toFixed(0)} ${(y + notch * .8).toFixed(0)}L${(x + w).toFixed(0)} ${foot}`;
    light += `M${top.toFixed(0)} ${y.toFixed(0)}L${(top + w * .13).toFixed(0)} ${(y + notch * .7).toFixed(0)}L${(top + w * .2).toFixed(0)} ${(y + notch * .8).toFixed(0)}L${(top + w * .34).toFixed(0)} ${(y + h * .8).toFixed(0)}L${(top + w * .12).toFixed(0)} ${(y + h * .5).toFixed(0)}L${(top + w * .04).toFixed(0)} ${(y + h * .55).toFixed(0)}Z`;
    x += w * .8;
  }
  return `<path d="${land}V800Z"/><path d="${light}" fill="${SNOW}" fill-opacity=".2"/>`;
}

/** The cliff with the gate of the base, lit from inside. */
const gate = `<path d="M1180 800L1206 640L1240 600L1262 548L1310 526L1352 480L1420 462L1476 486L1530 470L1620 440V800Z"/>
  <path d="M1262 548L1310 526L1352 480L1420 462L1476 486L1440 520L1380 540L1330 580ZM1530 470L1620 440V520L1560 540Z" fill="${SNOW}" fill-opacity=".14"/>
  <path d="M1318 694L1330 630Q1392 594 1456 630L1470 694Z" fill="#04101a"/><path d="M1334 694L1343 638Q1392 610 1444 638L1454 694Z" fill="url(#hall)"/>
  <path d="M1334 662H1454M1366 694L1370 622M1392 694V618M1420 694L1416 622" stroke="${MID}" stroke-width="3" fill="none"/>`;

/** Flakes for one square that is laid over the scene and moved by its own height, so its end is its start. */
function flakes(seed, many, size, side) {
  const random = dice(seed);
  const dots = range(many).map(() => `<circle cx='${(random() * side).toFixed(0)}' cy='${(random() * side).toFixed(0)}' r='${(size * (.6 + .6 * random())).toFixed(1)}' fill-opacity='${(.35 + .5 * random()).toFixed(2)}'/>`).join("");
  return `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='${side}' height='${side}' fill='#eefaff'>${dots}</svg>`)}")`;
}

function build({ row, put, walk, fly, stars, play, add, px }) {
  const stage = document.querySelector(".backdrop");
  row(`${stars(200, 380, 1980)}<defs><radialGradient id="dawn"><stop offset="0" stop-color="#e9fbff" stop-opacity=".75"/><stop offset=".4" stop-color="#8fd0e6" stop-opacity=".3"/><stop offset="1" stop-color="#4f8fb0" stop-opacity="0"/></radialGradient>
    <radialGradient id="moon" cx=".34" cy=".34" r=".8"><stop offset="0" stop-color="#d9f1f8" stop-opacity=".85"/><stop offset=".55" stop-color="#86b9cf" stop-opacity=".45"/><stop offset="1" stop-color="#2d5d78" stop-opacity=".1"/></radialGradient></defs>
    <ellipse cx="1040" cy="600" rx="640" ry="250" fill="url(#dawn)"/><circle cx="1010" cy="330" r="92" fill="url(#moon)"/><circle cx="1160" cy="236" r="27" fill="url(#moon)"/>`, "#fff");
  row(peaks(12, 660, 190, 210) + mist(HAZE, 520, .6), FAR, 400);
  // two craft on their round, far away and then near
  for (const n of [0, 1]) fly(put(craft(), 1, "#123042"), [[6 + n * .9, 1700, 470 + n * 34, .3], [11 + n * .9, 1300, 500 + n * 26, .34], [15 + n * .9, 900, 470 + n * 30, .42], [20 + n * .9, 300, 520 + n * 24, .56], [24 + n * .9, -180, 470 + n * 30, .7]], LOOP, .5);
  row(`<defs><linearGradient id="hall" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#ffb765"/><stop offset="1" stop-color="#ffe6b0"/></linearGradient></defs>
    <path d="M-10 800V690L120 668L260 684L420 660L560 682L760 672L960 690L1240 676V800Z"/>${gate}` + stand(turret(), 1080, 690, .95) + stand(turret(), 640, 682, .62) + stand(dish(), 1424, 470, .8)
    + mist(HAZE, 610, .35), MID, 420);
  for (const [n, [x, y]] of [[1052, 597], [1435, 430]].entries()) play(add(stage, "beacon", `left: ${px(x)}; top: ${px(y)}`), [{ opacity: .1 }, { opacity: 1, offset: .08 }, { opacity: .1, offset: .2 }, { opacity: .1 }], 2.8 + n * .6);

  row(`<path d="M-10 800V${range(82).map(n => `${n ? "L" + n * 20 + " " : ""}${ridge(n * 20).toFixed(1)}`).join("")}V800Z"/>` + stand(sentry(), 1130, ridge(1130) + 2, 1.05) + stand(sentry(), 1176, ridge(1176) + 2, 1, -1)
    + `<path d="M${range(82).map(n => `${n * 20} ${ridge(n * 20).toFixed(1)}`).join("L")}" fill="none" stroke="${SNOW}" stroke-opacity=".5" stroke-width="1.6"/>`, NEAR, 640);
  // two riders on their way to the gate, up and over the ridge
  for (const n of [0, 1]) {
    const rider = put(mount(), .92 - n * .08, NEAR, true), way = range(61).map(i => { const x = -140 + 1880 * i / 60; return { transform: `translate(${px(x)}, ${px(ridge(x) + 2)}) scaleX(-1)` }; });
    play(rider, way, 95, { delay: -(26 - n * 7) * 1000 });
    for (const [leg, late] of [[".leg.a", 0], [".leg.b", .5]])
      play(rider.querySelector(leg), range(13).map(i => ({ transform: `rotate(${(17 * Math.sin((i / 12 + late) * 2 * Math.PI)).toFixed(1)}deg)` })), 1.5);
  }
  for (const [seed, many, size, side, seconds, drift] of [[3, 26, 1.1, 300, 15, 1], [8, 13, 2, 420, 12, 1]]) {
    const snow = add(stage, "snow", `background-image: ${flakes(seed, many, size, side)}; background-size: ${side}px; inset: ${-side}px`);
    play(snow, [{ transform: "translate(0, 0)" }, { transform: `translate(${-side * drift}px, ${side}px)` }], seconds);
  }
}

backdrop({ focus: 1130, calm: 14, build });
