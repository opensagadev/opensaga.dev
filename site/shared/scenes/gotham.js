// Gotham at night: a chase over the roofs and two police helicopters.
// Taken from the LB1 progress site by wasdhjklxyz (GPL-3.0): https://github.com/wasdhjklxyz/lb1
// Changed in December 2026: a module of its own, without D3.
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const css = v => getComputedStyle($(".scene")).getPropertyValue(v).trim();
const range = n => Array.from({ length: n }, (_, i) => i);
const shuffled = (list, rnd) => { for (let m = list.length; m;) { const i = Math.floor(rnd() * m--); [list[m], list[i]] = [list[i], list[m]]; } return list; };

// the hero's sky, city, rooftop figures and helicopters
function scene() {
  let seed = 2008;
  const rnd = () => ((seed = Math.imul(seed ^ (seed >>> 15), seed | 1), seed ^= seed + Math.imul(seed ^ (seed >>> 7), seed | 61), ((seed ^ (seed >>> 14)) >>> 0) / 4294967296));
  const ri = (lo, hi) => Math.round(lo + rnd() * (hi - lo));

  // the night: more stars the higher you look, a few of them twinkling
  let sky = "";
  for (let i = 0; i < 420; i++) {
    const y = Math.pow(rnd(), 1.5) * 580, big = rnd() < .07;
    sky += `<circle cx="${(rnd() * 1600).toFixed(1)}" cy="${y.toFixed(1)}" r="${(big ? 1.2 + rnd() * .6 : .35 + rnd() * .65).toFixed(2)}" fill-opacity="${((.35 + rnd() * .65) * (1 - y / 660)).toFixed(2)}"/>`;
  }
  $("#sky").innerHTML = sky;
  // the stars that twinkle are elements of their own: fading one then repaints nothing else
  $("#twinkles").innerHTML = range(28).map(() =>
    `<i style="left:${(rnd() * 100).toFixed(1)}%;top:${(Math.pow(rnd(), 1.5) * 62).toFixed(1)}%;animation-delay:${(rnd() * -6).toFixed(1)}s"></i>`).join("");

  // the city, three rows deep, standing on y = 360. A third of its windows are lit.
  const rect = (x, y, w, h) => `<rect x="${x}" y="${y}" width="${w}" height="${h}"/>`;
  const path = d => `<path d="${d}"/>`;
  function tower(x, w, h, kind) {
    const y = 360 - h, cx = x + w / 2;
    let s = rect(x, y, w, h);
    if (kind === "step") { // setbacks, then a mast
      let iw = w, iy = y;
      for (let i = 0; i < 3; i++) { iw = Math.round(iw * .68); const ih = ri(10, 26); iy -= ih; s += rect(cx - iw / 2, iy, iw, ih); }
      s += rect(cx - 1, iy - 30, 2, 30);
    } else if (kind === "spire") { // a steep roof between two pinnacles
      const bw = Math.min(w, 26 + ri(0, 14)), rh = Math.round(bw * (1.3 + rnd() * .8)), l = Math.round(cx - bw / 2);
      s += path(`M${l} ${y}L${cx} ${y - rh}L${l + bw} ${y}Z`) + path(`M${x} ${y}v-14l3 -8l3 8v14Z`) + path(`M${x + w} ${y}v-14l-3 -8l-3 8v14Z`) + rect(cx - 1, y - rh - 14, 2, 16);
    } else if (kind === "crown") { // arches narrowing to a needle
      let rr = w / 2, cy = y;
      for (let i = 0; i < 3; i++) { s += path(`M${cx - rr} ${cy}A${rr} ${(rr * 1.3).toFixed(1)} 0 0 1 ${cx + rr} ${cy}Z`); cy = Math.round(cy - rr * .85); rr = Math.round(rr * .62); }
      s += path(`M${cx - 2} ${cy}L${cx} ${cy - 48}L${cx + 2} ${cy}Z`);
    } else if (kind === "tank") { // a water tower on the roof
      const tx = x + ri(5, Math.max(5, w - 24));
      s += rect(x - 2, y - 3, w + 4, 3) + rect(tx, y - 22, 16, 12) + path(`M${tx - 1} ${y - 22}l9 -7l9 7Z`) + rect(tx + 1, y - 10, 2, 8) + rect(tx + 13, y - 10, 2, 8);
    } else { // a parapet, sometimes an aerial
      s += rect(x - 2, y - 3, w + 4, 3);
      if (rnd() < .45) s += rect(x + ri(5, w - 6), y - ri(14, 30), 1.5, 30);
    }
    return s;
  }
  const wins = [], roofs = [];
  function row(kinds, w0, w1, h0, h1, gap, win, tops) {
    let s = "";
    for (let x = -30; x < 1630;) {
      const w = ri(w0, w1), h = ri(h0, h1), kind = kinds[Math.floor(rnd() * kinds.length)], y = 360 - h;
      if (kind !== "lot") { // an empty lot: the row behind shows through
        s += tower(x, w, h, kind);
        if (tops) tops.push([x, x + w, y]);
        if (win) for (let wy = y + 10; wy + win[1] < 354; wy += win[1] + 6)
          for (let wx = x + 7; wx + win[0] <= x + w - 6; wx += win[0] + 5) wins.push([wx, wy, win[0], win[1], win[2]]);
      }
      x += w + (rnd() < gap ? ri(6, 26) : 0);
    }
    return s;
  }
  const far = row(["step", "spire", "crown", "flat", "step"], 34, 74, 150, 300, .5, null);
  const mid = row(["flat", "step", "spire", "tank", "crown", "flat"], 44, 96, 100, 215, .35, [3, 5, " b"]);
  const near = row(["flat", "tank", "flat", "step", "lot", "tank", "spire"], 64, 132, 46, 150, .3, [5, 7, ""], roofs);
  const order = shuffled(range(wins.length), rnd), lit = new Set(order.slice(0, Math.round(wins.length / 3)));
  // one path for a row's lit windows and one for its dark ones
  const pane = k => ["", " lit"].map((on, l) => `<path class="win${k}${on}" d="${wins.map((p, i) =>
    p[4] === k && +lit.has(i) === l ? `M${p[0]} ${p[1]}h${p[2]}v${p[3]}h${-p[2]}z` : "").join("")}"/>`).join("");
  // each figure is drawn over a copy of itself set a touch higher, which shows as the light on its upper edges
  const FIG = i => `<g class="fig" style="display:none"><line class="rope"/><g><use class="rim" href="#pose${i}" y="-1.3"/><g class="ink"><g class="pose" id="pose${i}"><path class="cape"/><path class="leg"/><path class="arm"/><path class="torso"/><circle/></g></g></g></g>`;
  // a layer for each row and one for the figures: moving them does not repaint the city
  const layer = (cls, body) => `<svg class="${cls}" viewBox="0 0 1600 360" preserveAspectRatio="xMidYMax slice">${body}</svg>`;
  $("#skyline").innerHTML =
    layer("far", '<defs><linearGradient id="mist" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-opacity="0"/><stop offset="1" stop-opacity=".6"/></linearGradient></defs>' +
      `${far}<rect x="-30" y="150" width="1660" height="210" fill="url(#mist)"/>`) +
    '<div id="patrol"></div>' + // the far helicopter's beat: behind the middle row, in front of the last
    layer("mid", `${mid}${pane(" b")}<rect x="-30" y="230" width="1660" height="130" fill="url(#mist)" opacity=".55"/>`) +
    layer("near", near + pane("")) +
    '<canvas class="spot"></canvas>' + // the searchlight's pool on the front row
    layer("actors", [0, 1, 2].map(FIG).join(""));

  let heroSeen = true, crook = () => null; // the man the police are after, while there is one about
  const cops = police(roofs, () => crook());

  // A man is chased over the front row's roofs by two caped figures, now one way, now the other, and they are
  // gone a while in between. Each plans its own way over, afresh every time: he runs, jumps and climbs; they also
  // glide or fire a line and reel in, and the smaller one likes a somersault. A plan is a list of legs in time;
  // a pose is a list of joint angles, so one move eases into the next.
  if (!calm && roofs.length > 1) {
    const rad = Math.PI / 180, n = v => v.toFixed(1), sm = v => (v = Math.max(0, Math.min(1, v)), v * v * (3 - 2 * v)), bump = u => sm(Math.min(u, 1 - u) / .2);
    const mix = (a, b, w) => a.map((v, i) => v + (b[i] - v) * w);
    const GRAV = 280; // px/s² in the city's drawing: what pulls every leap and fall down
    // a leap that ends dy lower: it rises at least `peak` over the higher end and takes at least `least` seconds.
    // `up` is how long it climbs, `d` how long it is in the air
    const arc = (dy, peak, least) => {
      const half = least ? least / 2 - dy / (GRAV * least) : 0;
      // (with `half` past `least` there is no such arc: it is a short hop upwards, and the height sets the time)
      const h = Math.max(Math.max(0, -dy) + peak, half > 0 && half < least ? GRAV * half * half / 2 : 0), up = Math.sqrt(2 * h / GRAV);
      return { up, d: up + Math.sqrt(2 * (h + dy) / GRAV) };
    };
    const pick = o => { let r = Math.random() * o.reduce((s, [w]) => s + w, 0); return (o.find(([w]) => (r -= w) < 0) || o[0])[1]; };
    const plan = (dir, f) => {
      const R = dir > 0 ? roofs : roofs.map(([a, b, y]) => [b, a, y]).reverse(), legs = [], arrive = [], hang = 25 * f.s;
      const man = f.who === 2, acrobat = f.who === 1; // neither caped nor wired, he only has his legs and arms
      let t = 0, px = R[0][0] - dir * (f.who ? 70 : 110), py = R[0][2] - (f.who ? 22 : 60);
      const leg = (k, d, x, y, o) => { legs.push({ k, t, d, x0: px, y0: py, x, y, ...o }); t += d; px = x; py = y; };
      // the smaller one turns most jumps into a somersault, forwards or back, and jumps higher for it. A runner
      // keeps his speed through the air, so from a height he carries on, up to `most`, and lands in a crouch
      const jump = (x, y, sure, most) => {
        const dy = y - py, flip = acrobat && (sure || Math.random() < .6) ? Math.random() < .3 ? -1 : 1 : 0, peak = flip ? 14 : 6;
        const carried = px + dir * f.v * .85 * arc(dy, peak, 0).d;
        if (most != null && dir * (carried - x) > 0 && dir * (most - x) > 0) x = dir * (carried - most) > 0 ? most : carried;
        const { up, d } = arc(dy, peak, Math.max(flip ? .62 : 0, Math.abs(x - px) / (1.25 * f.v)));
        leg("jump", d, x, y, { up, flip });
        if (dy > 18) land(dy, most);
      };
      const land = (dy, most) => { // the knees take it, and he is still going
        const d = .14 + Math.min(.18, dy / 500), room = most == null ? 1e3 : dir * (most - px) + 18;
        leg("land", d, px + dir * Math.max(0, Math.min(f.v * .55 * d, room)), py);
      };
      const line = (ax, ay, x, y, sag) => { leg("aim", .28, px, py, { ax, ay }); leg("reel", .2 + Math.hypot(x - px, y - py) / 260, x, y, { ax, ay, sag }); };
      R.forEach(([a, b, y], i) => {
        const dy = y - py, ex = a + dir * (5 + Math.max(0, Math.min(18, dy * .3))), gap = Math.abs(ex - px), o = []; // a drop carries further out
        const most = b - dir * 22;
        if (!i) f.who ? jump(ex, y) : leg("glide", 1.1, ex, y);
        else {
          if (gap <= 90 && dy >= -24 && dy <= (f.who ? 110 : 75)) o.push([f.who ? 5 : 3, "jump"]);
          if (gap <= 55 && dy < -24 && dy >= -95) o.push([3, "climb"]);
          if (!f.who && (dy >= 26 || gap > 80 && dy >= -5)) o.push([4, "glide"]);
          // a line only goes across and up: nobody is winched down
          if (!man && dy < 26 && (!o.length || gap > 40 || dy < -24)) o.push([2, "line"]);
          if (!o.length) o.push([1, dy < -24 ? "climb" : "jump"]);
          const m = pick(o);
          if (m === "jump") jump(ex, y, false, most);
          else if (m === "glide") { leg("glide", .35 + gap / 170 + Math.abs(dy) / 240, ex, y); if (dy > 18) land(dy / 3, most); }
          else if (m === "climb") { // leap at the wall, scramble up it, pull up over the edge
            const wx = a - dir * 3, top = y + hang, grab = Math.max(top, py - 12), { up, d } = arc(grab - py, 2, Math.abs(wx - px) / (1.25 * f.v));
            leg("leap", d, wx, grab, { up });
            if (grab > top + 1) leg("scale", (grab - top) / 55, wx, top);
            leg("mantle", .5, ex, y);
          } else line(a, y, ex, y, dy > -12 ? Math.min(16, gap * .14) : 0);
        }
        const end = b - dir * 4, far = Math.abs(end - px);
        if (acrobat && far > 90 && Math.random() < .35) { // and sometimes one in the middle of a roof, for the fun of it
          const go = px + dir * far * (.2 + Math.random() * .4);
          leg("run", Math.abs(go - px) / f.v, go, y); jump(go + dir * 30, y, 1);
        }
        leg("run", Math.abs(end - px) / f.v, end, y);
        arrive.push(t);
      });
      // and away, off the edge of the picture
      if (man) jump(px + dir * 150, py + 40); else line(px + dir * 150, py - 90, px + dir * 150, py - 90, 0);
      return { legs, arrive, T: t };
    };
    const at = (L, u) => {
      const k = L.k, e = sm(u), dx = L.x - L.x0, dy = L.y - L.y0, sec = u * L.d;
      return k === "jump" || k === "leap" ? [L.x0 + dx * u, L.y0 + GRAV * sec * (sec / 2 - L.up)]
        : k === "glide" ? [L.x0 + dx * u, L.y0 + dy * e - 9 * Math.sin(Math.PI * Math.min(1, u / .4))] // off the edge with a hop
        : k === "reel" ? [L.x0 + dx * e, L.y0 + dy * e + L.sag * Math.sin(Math.PI * e)]
        : k === "mantle" ? [L.x0 + dx * sm((u - .35) / .65), L.y0 + dy * sm(u / .75)]
        : [L.x0 + dx * u, L.y0 + dy * u];
    };
    // A pose, in degrees: lean; thigh and knee of each leg; shoulder and elbow of each arm; a turn of the whole
    // body; how far it is off the ground (0 to 1); how far the cape is spread (0 to 1).
    const TUCK = [35, 100, 125, 92, 125, 55, 110, 45, 110, 0, 1, 0];
    const pose = (L, u, f, x, y, dir, t) => {
      const k = L.k, w = bump(u);
      if (k === "run") {
        const p = dir * x * 6.283 / (34 * f.s), s = Math.sin(p), c = Math.cos(p - .5);
        return [13, 8 + 40 * s, 14 + 85 * Math.max(0, c), 8 - 40 * s, 14 + 85 * Math.max(0, -c), -5 - 40 * s, 80, 40 * s - 5, 80, 0, 0, 0];
      }
      if (k === "jump") { // knees up and an arm thrown forward going up; legs reaching and arms out coming down
        const j = mix([16, 70, 80, -25, 45, 115, 25, -55, 45, 0, w, 0], [5, 34, 38, 2, 20, 140, 20, 110, 35, 0, w, 0], sm((u * L.d - L.up) / .24 + .5));
        if (!L.flip) return j;
        const q = mix(j, TUCK, sm(Math.min(u, 1 - u) / .18));
        q[9] = L.flip * 360 * sm((u - .1) / .8) % 360; q[10] = w;
        return q;
      }
      if (k === "land") return mix([8, 34, 38, 2, 22, 40, 40, 10, 40, 0, 0, 0], [34, 82, 125, 30, 120, 30, 55, -25, 45, 0, 0, 0], Math.sin(Math.PI * Math.pow(u, .7)));
      if (k === "glide") return [0, -6, 8, 6, 18, 160, 0, 140, 10, 68 * w, w, w];
      if (k === "leap") return [18 - 12 * u, 55 - 10 * u, 60 + 30 * u, 60 * u - 30, 30 + 60 * u, 70 + 95 * u, 30 - 25 * u, 190 * u - 40, 30, 0, sm(u / .2), 0];
      if (k === "scale") { const s = Math.sin(y * .55); return [6, 55 + 25 * s, 100 + 25 * s, 55 - 25 * s, 100 - 25 * s, 165 + 12 * s, 12 - 10 * s, 165 - 12 * s, 12 + 10 * s, 0, 1, 0]; }
      if (k === "mantle") { const m = Math.sin(Math.PI * u); return [6 + 30 * m, 55 - 45 * u + 45 * m, 100 - 90 * u + 30 * m, 55 - 63 * u, 100 - 92 * u, 165 - 150 * u, 12 + 60 * m, 165 - 165 * u, 12 + 60 * m, 0, 1 - sm(u), 0]; }
      // aim and reel: one arm along the line, the body turned towards it
      const reel = k === "reel", up = Math.max(-30, Math.min(120, Math.atan2(dir * (L.ax - x), y - 17 * f.s - L.ay) / rad));
      const turn = reel ? Math.max(-10, Math.min(55, up * .5)) * w : 0, sw = reel ? 8 * Math.sin(t * 6) : 0;
      return [reel ? 0 : 2, 14 + sw, reel ? 30 : 10, -14 - sw, reel ? 22 : 4, 180 - up + turn, 0, -15, 25, turn, reel ? w : 0, 0];
    };
    // two bones of length m from (ox, oy): the first at angle a from straight down, the second bent by c; the foot adds a toe
    const limb = (ox, oy, a, c, m, toe) => {
      const jx = ox + m * Math.sin(a * rad), jy = oy + m * Math.cos(a * rad), q = (a + c) * rad, ex = jx + m * Math.sin(q), ey = jy + m * Math.cos(q);
      return [jx, jy, ex, ey, ex + toe * Math.cos(q), ey - toe * Math.sin(q)];
    };
    const draw = (f, t, dir, dt) => {
      const P = f.plan, on = t >= 0 && t < P.T;
      f.g.style.display = on ? "" : "none";
      if (!on) { f.px = null; return; }
      while (f.i < P.legs.length - 1 && P.legs[f.i + 1].t <= t) f.i++;
      const L = P.legs[f.i], u = Math.min(1, (t - L.t) / L.d), [x, y] = at(L, u), s = f.s, K = P.legs[f.i - 1];
      let p = pose(L, u, f, x, y, dir, t);
      if (K && t - L.t < .14) p = mix(pose(K, 1, f, K.x, K.y, dir, t), p, sm((t - L.t) / .14));
      const [lean, t1, k1, t2, k2, s1, e1, s2, e2, rot, air, wide] = p;
      // the hip is the origin; the lower foot stands on the roof unless the figure is in the air
      const l1 = limb(0, 0, t1, -k1, 5.5, 2), l2 = limb(0, 0, t2, -k2, 5.5, 2), low = Math.max(l1[3], l1[5], l2[3], l2[5]), hip = -(low + (10.5 - low) * air);
      const nx = 8.5 * Math.sin(lean * rad), ny = -8.5 * Math.cos(lean * rad), a1 = limb(nx * .9, ny * .9, s1, e1, 4.1, 0), a2 = limb(nx * .9, ny * .9, s2, e2, 4.1, 0);
      f.leg.setAttribute("d", "M0 0L" + l1.map(n).join(" ") + "M0 0L" + l2.map(n).join(" "));
      f.arm.setAttribute("d", `M${n(nx * .9)} ${n(ny * .9)}L${a1.slice(0, 4).map(n).join(" ")}M${n(nx * .9)} ${n(ny * .9)}L${a2.slice(0, 4).map(n).join(" ")}`);
      f.torso.setAttribute("d", `M0 0L${n(nx)} ${n(ny)}`);
      f.head.setAttribute("cx", n(nx + 2.9 * Math.sin(lean * .5 * rad))); f.head.setAttribute("cy", n(ny - 2.9 * Math.cos(lean * .5 * rad)));
      f.body.setAttribute("transform", `translate(${n(x)} ${n(y)}) scale(${dir * s} ${s}) translate(0 ${n(hip)}) rotate(${n(rot)} 0 -4)`);
      // the cape trails behind the way the figure is moving, a little late, and flutters with speed
      const vx = f.px == null || !dt ? 0 : (x - f.px) / dt, vy = f.px == null || !dt ? 0 : (y - f.py) / dt, late = 1 - Math.exp(-dt * 8);
      f.px = x; f.py = y; f.cx += (-vx / 110 - f.cx) * late; f.cy += (.55 - vy / 110 - f.cy) * late;
      if (f.who === 2) return; // no cape, no line
      const fl = (Math.sin(t * 11 + f.who * 2) * (3 + Math.min(6, Math.hypot(vx, vy) / 16)) - rot) * rad, cl = Math.hypot(f.cx, f.cy) || 1;
      const wx = dir * f.cx / cl, wy = f.cy / cl, cx = wx * Math.cos(fl) - wy * Math.sin(fl), cy = wx * Math.sin(fl) + wy * Math.cos(fl);
      const len = f.who ? 9.5 : 14 - 2 * wide, wid = f.who ? 2.8 : 3.4 + 8 * wide, pt = (a, b) => `${n(nx + cx * a - cy * b)} ${n(ny + cy * a + cx * b)}`;
      f.cape.setAttribute("d", f.who
        ? `M${pt(0, 1.3)}Q${pt(len * .5, wid)} ${pt(len, wid)}Q${pt(len + 1.6, 0)} ${pt(len, -wid)}Q${pt(len * .5, -wid)} ${pt(0, -1.3)}Z`
        : `M${pt(0, 1.4)}Q${pt(len * .5, wid * .95)} ${pt(len, wid)}L${pt(len * .78, wid * .45)} ${pt(len * 1.06, 0)} ${pt(len * .78, -wid * .45)} ${pt(len, -wid)}Q${pt(len * .5, -wid * .95)} ${pt(0, -1.4)}Z`);
      const line = L.k === "aim" || L.k === "reel" && u < .92;
      f.rope.style.display = line ? "" : "none";
      if (line) { // from the hand, which the body's turn has moved, to the anchor
        const r = rot * rad, qy = a1[3] + 4, hx = x + dir * s * (a1[2] * Math.cos(r) - qy * Math.sin(r)), hy = y + s * (a1[2] * Math.sin(r) + qy * Math.cos(r) - 4 + hip), far = L.k === "aim" ? u : 1;
        [["x1", hx], ["y1", hy], ["x2", hx + (L.ax - hx) * far], ["y2", hy + (L.ay - hy) * far]].forEach(([k, v]) => f.rope.setAttribute(k, n(v)));
      }
    };
    const cast = $$("#skyline .fig").map((g, who) => { // Batman, Robin, the man they are after
      const [rope, body] = g.children, [rim, ink] = body.children, [cape, leg, arm, torso, head] = ink.firstElementChild.children;
      head.setAttribute("r", [2.4, 2.6, 2.5][who]);
      if (who === 2) rope.style.display = "none";
      return { g, rope, body, rim, ink, cape, leg, arm, torso, head, who, s: [1, .8, .92][who], v: [100, 96, 104][who], lag: 0 };
    });
    const man = cast[2], lead = 2.5; // the helicopter is after him this many seconds before he shows
    let t0 = 0, last = 0, seen = true, dir = 1, run = 0, ins = 0, end = 0;
    const where = (f, t) => {
      const legs = f.plan.legs;
      let i = 0;
      while (i < legs.length - 1 && legs[i + 1].t <= t) i++;
      return at(legs[i], Math.max(0, Math.min(1, (t - legs[i].t) / legs[i].d)));
    };
    // when a figure is between the picture's two edges: first and last second of the pass
    const showing = (f, [lo, hi]) => {
      let a = null, b = 0;
      for (let t = f.lag; t < f.plan.T / f.rate + f.lag; t += .1) {
        const [x] = where(f, (t - f.lag) * f.rate);
        if (x > lo - 10 && x < hi + 10) { a ??= t; b = t; }
      }
      return [a ?? 0, b];
    };
    // all three plan the crossing, the capes setting off late enough never to close on him;
    // `wait` seconds from now he comes into the picture
    const start = (now, wait, view) => {
      dir = Math.random() < .5 ? -1 : 1; run++;
      cast.forEach(f => { f.plan = plan(dir, f); f.i = 0; f.px = null; f.cx = 0; f.cy = .55; f.rate = 1; });
      [[cast[0], 2.4], [cast[1], 3.7]].forEach(([f, behind]) => {
        f.rate = Math.max(.9, Math.min(1.15, f.plan.T / man.plan.T));
        f.lag = Math.max(behind, ...man.plan.arrive.map((t, i) => t + behind - f.plan.arrive[i] / f.rate));
      });
      const spans = cast.map(f => showing(f, view));
      ins = spans[man.who][0];
      end = Math.max(...spans.map(s => s[1]));
      t0 = now + (wait - ins) * 1000;
    };
    crook = () => {
      const t = (last - t0) / 1000;
      if (!run || t < ins - lead || t > man.plan.T) return null;
      const [x, y] = where(man, t);
      return { run, dir, v: man.v, p: [x, y - 14] };
    };
    // caught in the near helicopter's light, a figure is lit as the roofs are: a wash, its upper edges bright
    const tone = k => `color-mix(in srgb, rgb(var(--beam)) ${Math.round(100 * k)}%, var(--near))`;
    const lit = f => {
      const k = f.px == null ? 0 : cops.lit(f.px, f.py - 12);
      f.ink.style.color = k > .03 ? tone(.24 * k) : "";
      f.rim.style.color = tone(.6 * k);
      f.rim.style.display = k > .03 ? "" : "none";
    };
    new IntersectionObserver(es => { seen = es[0].isIntersecting; }).observe($("#skyline"));
    const tick = now => {
      requestAnimationFrame(tick);
      const dt = Math.min(.05, (now - last) / 1000), view = cops.view();
      last = now;
      if (!view) return; // the city has not been measured yet
      if (!run) start(now, 1, view); // the chase is on as the page opens
      if (heroSeen) cops.step(dt);
      if (!seen) return;
      const t = (now - t0) / 1000;
      cast.forEach(f => { draw(f, (t - f.lag) * f.rate, dir, dt); lit(f); });
      if (t > end) start(now, 8 + Math.random() * 14, view);
    };
    requestAnimationFrame(tick);
  }
  const hero = $(".hero");
  // nothing in the hero animates while it is scrolled off the screen
  new IntersectionObserver(es => { heroSeen = es[0].isIntersecting; hero.classList.toggle("away", !heroSeen); }).observe(hero);
  if (!calm) { // parallax: the further back, the slower it leaves
    const back = [[$("#skyline .far"), 70], [$("#skyline .mid"), 30], [$("#sky"), 120]];
    let queued = false;
    const drift = () => {
      queued = false;
      const p = Math.max(0, Math.min(1, (scrollY - hero.offsetTop) / hero.offsetHeight));
      back.forEach(([el, by]) => el.style.transform = `translateY(${p * by}px)`);
    };
    addEventListener("scroll", () => { if (!queued) queued = true, requestAnimationFrame(drift); }, { passive: true });
  }
}

// Two police helicopters over Gotham, all black. One walks a slow beat behind the city. The other is after the
// man on the roofs: it comes on with him, holds its light on him and follows him off the picture. Both fly by
// tilting, so they lean to set off, flare to stop and rock as they settle, and their lamps
// are heavy things that swing round late. `crook` says where the man is in the city's drawing and which way he
// is going. Returns `step`, to move them on by dt seconds; `view`, the drawing's left and right edges on screen;
// and `lit`, how strongly the near light falls on a point of the drawing.
function police(roofs, crook) {
  const HELI = '<svg viewBox="0 0 92 40"><ellipse class="blur" cx="60" cy="6.5" rx="47" ry="2.2"/><circle class="disc" cx="9" cy="15" r="8"/><path d="M5 9h8l3 9 28 1v6L11 20H8Z"/><path d="M40 21Q42 12 60 12Q84 13 88 24Q86 32 72 32H52Q40 31 40 21Z"/>' +
    '<path class="rail" d="M54 31l-3 6M72 31l3 6M46 37h34q5 0 6-4M62 12V7"/></svg>';
  const scene = $(".scene"), beam = css("--beam");
  for (const id of ["#air", "#patrol"])
    $(id).innerHTML = `<i class="search"></i><div class="heli"><div class="craft">${HELI}<i class="rotor"></i><i class="tail"></i><i class="lamp"></i></div></div>`;
  const rand = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  // the hero in px (W x H), the skyline at its foot (SH) and where its 1600 x 360 drawing lands (s, ox, oy)
  let W = 0, H = 0, SH = 0, s = 1, ox = 0, oy = 0, small = 1, now = 0, frame = 0;
  const sx = vx => ox + vx * s, sy = vy => H - SH + oy + vy * s;
  const roofAt = x => { const vx = (x - ox) / s, r = roofs.find(([a, b]) => vx >= a && vx <= b); return sy(r ? r[2] : 345); };
  // the two keep to their own heights: the far one high up, the near one down over the roofs
  const top = () => H * .42, low = () => Math.max(top() + 40, H - SH * .72);

  // the front row lit up: its shapes in the searchlight's colour, the roof edges brightest
  const lightmap = document.createElement("canvas"), pool = $("#skyline .spot");
  function paint() {
    const solid = document.createElement("canvas"), rim = document.createElement("canvas");
    for (const c of [solid, rim, lightmap]) { c.width = W; c.height = SH; }
    const g = solid.getContext("2d");
    g.setTransform(s, 0, 0, s, ox, oy);
    g.fillStyle = `rgb(${beam})`;
    for (const e of $$("#skyline .near > rect, #skyline .near > path:not([class])"))
      if (e.tagName === "rect") g.fillRect(...["x", "y", "width", "height"].map(a => +e.getAttribute(a)));
      else g.fill(new Path2D(e.getAttribute("d")));
    const r = rim.getContext("2d");
    r.drawImage(solid, 0, 0);
    r.globalCompositeOperation = "destination-out";
    r.drawImage(solid, 0, 2);
    const m = lightmap.getContext("2d");
    m.globalAlpha = .19; m.drawImage(solid, 0, 0);
    m.globalAlpha = .55; m.drawImage(rim, 0, 0);
  }

  const copter = (id, o) => ({
    el: $(".heli", $(id)), craft: $(".craft", $(id)), beam: $(".search", $(id)),
    x: 0, y: 0, vx: 0, vy: 0, tilt: 0, spin: 0, yaw: 0, yawing: 0, goal: 0, turned: -9, tx: 0, ty: 0, next: 0,
    ax: 0, ay: 0, avx: 0, avy: 0, len: 1, ...o,
  });
  const cop = copter("#air", { size: 1.15, vmax: 160, amax: 55, run: 0, dir: -1 });
  const beat = copter("#patrol", { size: .55, vmax: 40, amax: 12, look: 0, lx: 0, ly: 0 });

  // it flies as a helicopter does: the rotor tilts, late and a little past the mark, and the tilt is what moves
  // it. `heading` holds it facing one way, `pace` is how fast what it is after is moving.
  function fly(c, dt, heading = 0, pace = 0) {
    const G = 230, air = .3, vmax = c.vmax * small, amax = c.amax * small;
    // never quite holding station
    const tx = c.tx + (Math.sin(now * .31 + c.size * 9) * 16 + Math.sin(now * .83) * 6) * small, ty = c.ty + Math.sin(now * .53 + c.size * 5) * 9;
    // it comes round only for a long leg, not often, and takes its time about it
    const way = heading || (now - c.turned > 7 && Math.abs(c.tx - c.x) > 180 * small ? Math.sign(c.tx - c.x) : 0);
    if (way && c.goal !== (way > 0 ? 0 : Math.PI)) { c.goal = way > 0 ? 0 : Math.PI; c.turned = now; }
    c.yawing += (2.9 * (c.goal - c.yaw) - 3.4 * c.yawing) * dt;
    c.yaw += c.yawing * dt;
    // nose first: it may drift back a touch, never fly off backwards
    let want = clamp((tx - c.x) * .45 + pace, -vmax, vmax);
    want = c.goal ? Math.min(want, 12) : Math.max(want, -12);
    const push = clamp((want - c.vx) * .9, -amax, amax);
    c.spin += (5.8 * (clamp((push + air * c.vx) / G, -.3, .3) - c.tilt) - 1.7 * c.spin) * dt;
    c.tilt += c.spin * dt;
    c.vx += (G * c.tilt - air * c.vx) * dt;
    c.vy += (clamp((ty - c.y) * .5, -26, 26) - c.vy * 1.05) * dt;
    c.x += c.vx * dt; c.y += c.vy * dt;
  }

  // swings the lamp towards (x, y): it has weight, so it is slow to get going and runs a little past
  function swing(c, dt, x, y, w, most, pace = 0) {
    c.avx += clamp(w * w * (x - c.ax) + 1.7 * w * (pace - c.avx), -most, most) * dt;
    c.avy += clamp(w * w * (y - c.ay) - 1.7 * w * c.avy, -most, most) * dt;
    c.ax += c.avx * dt; c.ay += c.avy * dt;
  }

  function hunt(dt) {
    const c = cop, f = crook();
    if (!f) { // he is out of the picture: after him, light and all
      c.tx = c.dir > 0 ? W + 420 : -420;
      fly(c, dt, c.dir);
      swing(c, dt, c.dir > 0 ? W + 300 : -300, c.ay, 1.1, 180);
      return;
    }
    const px = sx(f.p[0]), py = sy(f.p[1]), pace = f.dir * f.v * s;
    c.tx = px - f.dir * 150 * small; c.ty = clamp(py - 230 * small, top(), low());
    if (f.run !== c.run) { // a new one to chase: come on after him from the side he does
      c.run = f.run; c.dir = f.dir;
      if (c.x < -60 || c.x > W + 60) {
        const yaw = f.dir > 0 ? 0 : Math.PI;
        Object.assign(c, { x: c.tx - f.dir * 80, y: c.ty, vx: pace, vy: 0, tilt: 0, spin: 0, yaw, goal: yaw, yawing: 0, ax: px, ay: py, avx: pace, avy: 0 });
      }
    }
    fly(c, dt, f.dir, pace);
    swing(c, dt, px, py, 2.4, 300, pace);
  }

  function patrol(dt) {
    const c = beat;
    if ((c.next -= dt) <= 0) { // always to the other half of the sky from the other one
      const right = cop.x < W / 2, off = Math.random() < .2;
      const tx = off ? right ? W + 120 : -120 : (right ? rand(.58, .94) : rand(.06, .42)) * W;
      Object.assign(c, { tx, ty: rand(H * .32, H * .42), next: !off && Math.random() < .3 ? rand(45, 70) : rand(18, 32) });
    }
    fly(c, dt);
    if ((c.look -= dt) <= 0) Object.assign(c, { look: rand(2.5, 6), lx: rand(-200, 200) * small, ly: H - SH * rand(.35, .6) });
    swing(c, dt, c.x + c.lx, c.ly, 1, 90);
  }

  // full strength close to, about a third of it from high up
  const strength = len => clamp(1.45 - len / 380, .35, 1);
  function draw(c) {
    const far = c === beat, base = far ? H - SH : 0; // the far one is placed within the skyline
    // coming round, it swings out towards us: a circle seen from the side
    const turn = Math.sin(c.yaw), size = c.size * small * (1 + .14 * turn), x = c.x, y = c.y + 14 * turn * small;
    const cs = Math.cos(c.yaw), face = (cs < 0 ? -1 : 1) * Math.max(.38, Math.abs(cs));
    c.el.style.transform = `translate(${x}px,${y - base}px) scale(${size})`;
    c.craft.style.transform = `rotate(${c.tilt}rad) scaleX(${face})`;
    // the lamp hangs under the nose, at (28, 13) from the middle
    const cos = Math.cos(c.tilt), sin = Math.sin(c.tilt), lx = x + size * (28 * face * cos - 13 * sin), ly = y + size * (28 * face * sin + 13 * cos);
    const dx = c.ax - lx, dy = c.ay - ly, len = c.len = Math.hypot(dx, dy);
    // it runs a little past where it is aimed and dies away there, fainter the further it has to reach
    c.beam.style.transform = `translate(${lx}px,${ly - base}px) rotate(${-Math.atan2(dx, dy)}rad) scale(${clamp(len / 320, .4, 1) * small * (far ? .6 : 1)},${len * 1.18 / 400})`;
    c.beam.style.opacity = strength(len) * (far ? .55 : 1);
  }

  // the near light's pool on the front row: wider and weaker the further off the helicopter is
  const spread = () => pool.width / 2 * clamp(.45 + cop.len / 600, .55, 1);
  function shine() {
    const g = pool.getContext("2d"), cw = pool.width, ch = pool.height;
    // whole pixels only: off the grid, the lit edges crawl against the buildings'
    const left = Math.round(cop.ax - cw / 2), up = Math.round(cop.ay - (H - SH) - ch / 2);
    pool.style.transform = `translate(${left}px,${up}px)`;
    pool.style.opacity = strength(cop.len);
    if (left > W || left < -cw) return; // away with the helicopter
    const round = (radius, stops) => { // a flattened round of light in the middle of the canvas
      const p = g.createRadialGradient(cw / 2, cw / 2, 0, cw / 2, cw / 2, radius);
      stops.forEach(([at, a]) => p.addColorStop(at, `rgba(${beam},${a})`));
      g.fillStyle = p;
      g.setTransform(1, 0, 0, ch / cw, 0, 0); g.fillRect(0, 0, cw, cw); g.setTransform(1, 0, 0, 1, 0, 0);
    };
    g.globalCompositeOperation = "source-over";
    g.clearRect(0, 0, cw, ch);
    g.drawImage(lightmap, left, up, cw, ch, 0, 0, cw, ch);
    g.globalCompositeOperation = "destination-in";
    round(spread(), [[0, 1], [.45, .75], [1, 0]]);
    g.globalCompositeOperation = "destination-over"; // and the haze it makes in the air there
    round(spread(), [[0, .09], [.5, .05], [1, 0]]);
  }
  // the same round of light, for what is not painted into it
  function lit(vx, vy) {
    const r = spread(), e = Math.hypot((sx(vx) - cop.ax) / r, (sy(vy) - cop.ay) / (r * pool.height / pool.width));
    return strength(cop.len) * clamp(e < .45 ? 1 - .55 * e : .75 * (1 - e) / .55, 0, 1);
  }

  function step(dt) {
    if (!W) return;
    now += dt;
    hunt(dt); patrol(dt);
    draw(cop); draw(beat);
    // the pool is the one thing repainted: soft light, so one pixel per px will do
    shine();
  }

  new ResizeObserver(() => {
    const first = !W, was = W;
    W = scene.clientWidth; H = scene.clientHeight; SH = $("#skyline").clientHeight;
    s = Math.max(W / 1600, SH / 360); ox = (W - 1600 * s) / 2; oy = SH - 360 * s;
    small = W <= 640 ? .7 : 1;
    paint();
    pool.width = 260 * small; pool.height = 170 * small;
    if (first) {
      // the near one waits off the picture for a chase; held still, it hangs in it
      const x = calm ? W * .7 : -500;
      Object.assign(cop, { x, y: H * .5, tx: x, ty: H * .5, yaw: Math.PI, goal: Math.PI, ax: calm ? W * .62 : -300 });
      cop.ay = roofAt(cop.ax);
      Object.assign(beat, { x: W * .18, y: H * .36, tx: W * .8, ty: H * .38, next: 25, ax: W * .24, ay: H - SH * .5 });
    } else for (const c of [cop, beat]) Object.assign(c, { x: c.x * W / was, tx: c.tx * W / was, ax: c.ax * W / was });
    draw(cop); draw(beat); shine();
  }).observe(scene);
  return { step, lit, view: () => W ? [-ox / s, (W - ox) / s] : null };
}

scene();
