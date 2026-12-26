// A quiet night in the snow: walkers cross the mist far away, and now and then a patrol flies past.
import { backdrop, dice, mist, stand } from "./backdrop.js";
import { PACE, stride } from "./gait.js";
import { dish, globe, speeder, vaporator, walker } from "./shapes.js";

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

function build({ row, put, walk, fly, stars, play, add, px }) {
  row(`${stars(260, 520, 1980)}<defs><radialGradient id="moon" cx=".4" cy=".35"><stop offset="0" stop-color="#f1fbf8"/><stop offset="1" stop-color="#9fcdd0"/></radialGradient><radialGradient id="halo"><stop offset=".3" stop-color="#8fd0d4" stop-opacity=".4"/><stop offset="1" stop-color="#8fd0d4" stop-opacity="0"/></radialGradient></defs>
    <circle cx="1240" cy="215" r="250" fill="url(#halo)"/><circle cx="1240" cy="215" r="82" fill="url(#moon)"/><g fill="#7fb1b6" fill-opacity=".4"><circle cx="1212" cy="196" r="15"/><circle cx="1262" cy="238" r="22"/><circle cx="1268" cy="180" r="8"/><circle cx="1220" cy="250" r="9"/></g>`, "#fff", 0, 530);
  row(peaks(5, 640, 60, 220, 210) + mist("#4fa3ab", 470, .5), FAR, 380);
  const far = put(walker(), .25, "#17454f", true);
  walk(far, 1750, -150, 648, PACE * .25, .62), stride(far, play, .62);
  row(peaks(11, 690, 14, 74, 300) + stand(globe(), 300, 668, .78) + stand(dish(), 470, 672, .8) + stand(vaporator(), 210, 668, .7) + mist("#4fa3ab", 560, .34), MID, 545);
  const near = put(walker(), .56, "#082329", true);
  walk(near, 1800, -200, 694, PACE * .56, .3), stride(near, play);
  for (const [late, dy] of [[0, 0], [.8, 30]]) {
    const el = put(speeder(), .8, NEAR);
    fly(el, [[4, -120, 500, .5], [8, 420, 540, .62], [12, 900, 470, .72], [16, 1330, 380, .6], [20, 1720, 330, .46]].map(([t, x, y, size]) => [t + late, x, y + dy, size]), 40, .8);
  }
  // the drifts in front of everything
  row(`<path d="M-10 800V716C60 706 120 700 210 706C300 712 340 726 430 722C560 716 700 730 846 714C960 704 1080 726 1220 722C1380 716 1480 700 1610 712V800Z"/>`
    + stand(dish(), 130, 708, .9) + stand(vaporator(), 1420, 716, .8)
    + `<path d="M-10 716C60 706 120 700 210 706C300 712 340 726 430 722C560 716 700 730 846 714C960 704 1080 726 1220 722C1380 716 1480 700 1610 712" fill="none" stroke="#8fd3d8" stroke-opacity=".28" stroke-width="1.4"/>`, NEAR, 615);
  const sky = add(document.querySelector(".backdrop"), "sky");
  for (const [seconds, cls] of [[26, "flakes"], [15, "flakes close"]]) {
    const el = add(sky, cls);
    play(el, [{ transform: `translate(0, ${px(-400)})` }, { transform: `translate(${px(-400)}, 0)` }], seconds);
  }
}

backdrop({ focus: 1080, calm: 12, build });
