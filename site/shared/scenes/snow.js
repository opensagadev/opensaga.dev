// A battle in the snow at night: walkers come out of the mist, small ships circle them, and the trench holds on.
import { backdrop, dice, mist, range, stand } from "./backdrop.js";
import { PACE, stride } from "./gait.js";
import { cannon, cruiser, dish, globe, speeder, trooper, vaporator, walker } from "./shapes.js";

const FAR = "#1d5561", MID = "#0d323c", NEAR = "#02080b";

/** A ridge of peaks from the left to the right edge, never lower than `foot`. */
function peaks(seed, foot, low, high, wide) {
  const random = dice(seed);
  let d = `M-20 800V${foot}`, light = "";
  for (let x = -20; x < 1640;) {
    const w = wide * (.6 + .9 * random()), h = low + (high - low) * random() ** 1.3, top = x + w * (.35 + .3 * random());
    const notch = top + w * .16, y = foot - h;
    d += `L${top.toFixed(0)} ${y.toFixed(0)}L${notch.toFixed(0)} ${(y + h * .22).toFixed(0)}L${(notch + w * .05).toFixed(0)} ${(y + h * .2).toFixed(0)}L${(x + w).toFixed(0)} ${(foot - h * .12 * random()).toFixed(0)}`;
    light += `M${top.toFixed(0)} ${y.toFixed(0)}L${(top - w * .2).toFixed(0)} ${(y + h * .55).toFixed(0)}L${(top - w * .06).toFixed(0)} ${(y + h * .42).toFixed(0)}L${(top + w * .01).toFixed(0)} ${(y + h * .7).toFixed(0)}Z`;
    x += w * .82;
  }
  return `<path d="${d}L1640 800Z"/><path d="${light}" fill="#bff0f2" fill-opacity=".09"/>`;
}

function build({ row, put, walk, fly, shoot, flash, stars, play, add, px }) {
  row(`${stars(260, 520, 1980)}<defs><radialGradient id="moon" cx=".4" cy=".35"><stop offset="0" stop-color="#f1fbf8"/><stop offset="1" stop-color="#9fcdd0"/></radialGradient><radialGradient id="halo"><stop offset=".3" stop-color="#8fd0d4" stop-opacity=".4"/><stop offset="1" stop-color="#8fd0d4" stop-opacity="0"/></radialGradient></defs>
    <circle cx="1240" cy="215" r="250" fill="url(#halo)"/><circle cx="1240" cy="215" r="82" fill="url(#moon)"/><g fill="#7fb1b6" fill-opacity=".4"><circle cx="1212" cy="196" r="15"/><circle cx="1262" cy="238" r="22"/><circle cx="1268" cy="180" r="8"/><circle cx="1220" cy="250" r="9"/></g>`, "#fff", 0, 530);
  const flagship = put(cruiser(), .5, "#07202a");
  play(flagship, [{ transform: `translate(${px(1130)}, ${px(228)})` }, { transform: `translate(${px(1360)}, ${px(212)})` }], 150, { direction: "alternate" });
  row(peaks(5, 640, 60, 220, 210) + mist("#4fa3ab", 470, .5), FAR, 380);
  for (const [x, size] of [[.18, .24], [.33, .27], [.62, .25]]) {
    const el = put(walker(), size, "#17454f", true);
    walk(el, 1750, -150, 648, PACE * size, x), stride(el, play, x);
  }
  row(peaks(11, 690, 14, 74, 300) + stand(globe(), 300, 668, .78) + stand(dish(), 470, 672, .8) + stand(vaporator(), 210, 668, .7) + mist("#4fa3ab", 560, .34), MID, 545);
  for (const [share, size, foot] of [[.43, .5, 690], [.1, .56, 694]]) {
    const el = put(walker(), size, "#082329", true);
    walk(el, 1800, -200, foot, PACE * size, share), stride(el, play, share);
    shoot(el, 8 * size, 101 * size, -560, 40, "#ff6a4d", [2.1, 2.45, 7.3], 11, .7, 26);
  }
  const chase = (points, late, dy) => points.map(([t, x, y, size]) => [t + late, x, y + dy, size]);
  const RAID = [[1, 300, 640, .3], [3, 620, 560, .5], [5, 960, 420, .72], [6.6, 1240, 400, .8], [8, 1420, 470, .74], [9.2, 1370, 560, .66], [10.6, 1130, 600, .62], [12.6, 780, 520, .5], [15, 420, 480, .34], [17, 180, 470, .2]];
  const AGAIN = [[19, 1690, 330, .5], [21, 1400, 400, .74], [23, 1040, 440, .84], [24.8, 730, 470, .7], [26, 610, 540, .6], [27.2, 720, 600, .62], [29, 1050, 590, .72], [31.4, 1690, 470, .6]];
  for (const [points, late, dy] of [[RAID, 0, 0], [RAID, .75, 34], [AGAIN, 0, 0], [AGAIN, .9, -30]]) {
    const el = put(speeder(), 1, NEAR);
    fly(el, chase(points, late, dy), 34, .8);
    shoot(el, 118, 28, 420, 0, "#7ee8ff", late ? [points[0][0] + 4.6] : [points[0][0] + 3.4, points[0][0] + 3.75], 34, .4, 30);
  }
  const giant = put(walker(), 1.12, "#04141a", true);
  walk(giant, 1900, -260, 727, PACE * 1.12, .37), stride(giant, play);
  shoot(giant, 6, 111, -760, 96, "#ff6a4d", [1.4, 1.75, 6.2, 6.55, 6.9, 12.8, 13.15], 17, .62, 40);
  flash(-760, 214, 60, "255, 150, 110", [2, 6.85, 13.4], 17, giant);
  // the trench, in front of everything
  const random = dice(3);
  row(`<path d="M-10 800V716C60 706 120 700 210 706C300 712 340 726 430 722L520 716L540 726H820L846 714C960 704 1080 726 1220 722C1380 716 1480 700 1610 712V800Z"/>`
    + stand(cannon(), 130, 708, .95) + stand(cannon(), 486, 722, .8) + stand(cannon(), 880, 716, .72) + stand(dish(), 30, 712, .9)
    + range(9).map(n => stand(trooper(), 560 + n * 29 + random() * 12, 731 + random() * 3, .82)).join("") + stand(trooper(), 270, 712, .9) + stand(trooper(), 330, 718, .9)
    + `<path d="M-10 716C60 706 120 700 210 706C300 712 340 726 430 722M846 714C960 704 1080 726 1220 722C1380 716 1480 700 1610 712" fill="none" stroke="#8fd3d8" stroke-opacity=".28" stroke-width="1.4"/>`, NEAR, 615);
  const guns = add(document.querySelector(".backdrop"), "guns");
  shoot(guns, 545, 678, 620, -120, "#7ee8ff", [.6, 1, 5.1, 9.4, 9.8], 13, .55, 30);
  shoot(guns, 190, 655, 900, -110, "#7ee8ff", [3.2, 3.6, 7.6, 11.5], 13, .75, 34);
  shoot(guns, 930, 681, 330, -110, "#7ee8ff", [2.2, 6.4, 6.8, 12], 13, .35, 26);
  for (const [seconds, drift, cls] of [[26, -260, "flakes"], [15, -400, "flakes close"]]) {
    const el = add(guns, cls);
    play(el, [{ transform: `translate(0, ${px(-400)})` }, { transform: `translate(${px(-400)}, 0)` }], seconds);
  }
}

backdrop({ focus: 1080, calm: 5.4, build });
