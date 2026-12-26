// The progress page of one decompilation, drawn from data.json (scripts/decomps.py).
// D3 lays out and zooms the two maps and the chart. Adapted from the LB1 progress
// site by wasdhjklxyz (GPL-3.0): https://github.com/wasdhjklxyz/lb1/tree/main/site
(async function () {
  "use strict";
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const num = d3.format(",");
  const hex = a => "0x" + a.toString(16).padStart(8, "0");
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const css = v => getComputedStyle(document.documentElement).getPropertyValue(v).trim();
  const kb = b => b >= 1048576 ? (b / 1048576).toFixed(2) + " MB" : b >= 10240 ? Math.round(b / 1024) + " KB" : num(b) + " B";
  // rounded down, so 100 means nothing is left
  const down = (x, d = 0) => (Math.floor(x * 10 ** d) / 10 ** d).toFixed(d);
  const move = (el, keys, opt) => { if (!calm) el.animate(keys, opt); };
  const EASE = "cubic-bezier(.16, 1, .3, 1)";
  // counts el up from 0 to `to`, slowing down as it gets there
  const count = (el, to, ms, fmt, delay = 0) => {
    if (calm) return;
    let t0;
    const step = now => {
      t0 ??= now + delay;
      const u = Math.min(1, Math.max(0, (now - t0) / ms));
      el.textContent = fmt(to * (1 - (1 - u) ** 4));
      if (u < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };

  let D;
  try {
    D = await (await window.dataReq).json(); // index.html asked for it
  } catch (e) {
    $("main").innerHTML = '<p class="err">The progress data could not be loaded. Reload the page to try again.</p>';
    return;
  }

  // --- the data ----------------------------------------------------------------
  const GH = "https://github.com/" + D.repo;
  const F = D.functions.map(r => ({ a: r[0], s: r[1], st: r[2], name: r[3], file: r[4] == null ? null : D.units[r[4]], p: r[2] === "m" ? 100 : r[5] || 0 }));
  const byAddr = new Map(F.map(f => [f.a, f]));
  const fnHash = /^#0x[0-9a-f]{4,8}$/i; // a link to one function
  const short = f => f.name.split("(")[0].trim();
  const STATE = { m: "matched", s: "written, not identical", n: "to do", l: "library code" };

  // every game function belongs to a unit: its file, or none that is known. Library code is in none.
  const units = [], unitBy = new Map(), libs = [], libBy = new Map();
  for (const f of F) {
    if (f.st === "l") continue;
    let key = (f.file || "other/several or no file").replace(/^src\//, "");
    if (!key.includes("/")) key = "src/" + key;
    let u = unitBy.get(key);
    if (!u) {
      const lib = key.split("/")[0];
      let l = libBy.get(lib);
      if (!l) libBy.set(lib, l = { name: lib, units: [], bytes: 0, mb: 0, sb: 0, nf: 0, nm: 0 }), libs.push(l);
      u = { key, lib: l, label: key.slice(lib.length + 1), fns: [], bytes: 0, mb: 0, sb: 0, on: true };
      unitBy.set(key, u); units.push(u); l.units.push(u);
    }
    f.u = u; u.fns.push(f);
    for (const x of [u, u.lib]) {
      x.bytes += f.s;
      if (f.st === "m") x.mb += f.s; else x.sb += f.s * f.p / 100;
    }
    u.lib.nf++; if (f.st === "m") u.lib.nm++;
  }
  const last = l => l.name === "other" ? 1 : 0;
  libs.sort((a, b) => last(a) - last(b) || b.bytes - a.bytes);
  for (const l of libs) l.units.sort((a, b) => a.label.localeCompare(b.label));
  const tint = d3.scaleOrdinal(["#4cb2ff", "#ffd500", "#ff7ab6", "#7be0a0", "#c77dff", "#ff9f43", "#8fa3c7"]).domain(libs.map(l => l.name));

  new IntersectionObserver(([e]) => $(".hero").classList.toggle("away", !e.isIntersecting)).observe($(".hero")); // its animations rest while it is out of sight

  // --- hero ----------------------------------------------------------------------
  const N = D.totals, done = N.matched === N.functions;
  (function hero() {
    count($("#pct"), N[D.headline], 1800, v => v.toFixed(2));
    $("#what").innerHTML = done ? `of the game's code is identical to the original: <b>${num(N.bytes)}</b> bytes.`
      : `of the game's code lines up with the original. <b>${N.exact.toFixed(2)}%</b> is in functions that are completely identical.`;
    $("#bar").innerHTML = `<u data-w="${N.exact.toFixed(2)}"></u><u data-w="${(N.similar - N.exact).toFixed(2)}"></u>`;
    $("#key").innerHTML = (done ? "" : '<span><i class="k-m"></i>identical</span><span><i class="k-s"></i>similar</span><span><i></i>to do</span>') +
      `<span id="gen">updated ${esc(D.generated)} at <a href="${GH}/commit/${esc(D.sha)}">${esc(D.sha.slice(0, 7))}</a></span>`;
    const partial = F.filter(f => f.st === "s"), files = new Set(F.filter(f => f.file).map(f => f.file)).size;
    const stats = [
      ["m", N.matched, "functions identical", done ? "all of them" : "of " + num(N.functions)],
      ...(done ? [["m", N.bytes, "bytes of game code", "none left to match"]]
        : [["s", partial.length, "written, not identical", num(partial.filter(f => f.p >= 95).length) + " of them at 95% or more"],
          ["u", F.filter(f => f.st === "n").length, "to do", "not started, or nothing lines up yet"]]),
      ["", files, "source files", kb(N.total) + " of game code"],
    ];
    $("#stats").innerHTML = stats.map(s => `<div class="${s[0]}"><dt data-n="${s[1]}">${num(s[1])}</dt><dd><b>${s[2]}</b>${s[3]}</dd></div>`).join("");
    $$("#stats dt").forEach((el, i) => count(el, +el.dataset.n, 1400, v => num(Math.round(v)), 120 * i));
  })();

  // the hero's numbers get a frame on screen before the maps and panels are built
  await new Promise(r => requestAnimationFrame(() => setTimeout(r)));

  // --- the map ---------------------------------------------------------------------
  const cv = $("#cv"), ctx = cv.getContext("2d"), stage = $("#stage"), tip = $("#tip");
  // game code is not one run of .text: D.text is its [lo, hi) regions, laid end to end on the address map
  const REG = D.text, BASE = [], KMAX = 220;
  let SPAN = 0;
  for (const [lo, hi] of REG) { BASE.push(SPAN); SPAN += hi - lo; }
  const offOf = a => { let i = REG.length - 1; while (i && a < REG[i][0]) i--; return BASE[i] + a - REG[i][0]; };
  const addrOf = o => { let i = REG.length - 1; while (i && o < BASE[i]) i--; return REG[i][0] + o - BASE[i]; };
  const RAMP = d3.range(101).map(i => d3.interpolateRdYlGn(i / 100));
  const S = { view: "addr", labels: true, hits: null, hover: null, pin: null };
  const T = { addr: d3.zoomIdentity, tree: d3.zoomIdentity };
  let W = 0, H = 0, GUT = 78, rows = 0, BPR = 0, RH = 0, bands = [], leaves = [], groups = [], mapped = false, pal = {};
  const ink = new Map();
  const inkOn = c => { let v = ink.get(c); if (!v) ink.set(c, v = d3.lab(c).l > 62 ? "#101010" : "#ffffff"); return v; };
  const lit = f => f.st !== "l" && f.u.on && (!S.hits || S.hits.has(f));

  function palette() {
    pal = { l: css("--lib"), accent: getComputedStyle(document.body).getPropertyValue("--accent"), bg: css("--map-bg"), dim: css("--dim") };
  }
  function fill(f) {
    if (f.st === "l") return pal.l;
    return RAMP[Math.floor(f.p)];
  }
  const textOn = f => inkOn(fill(f));

  function layout() {
    const r = stage.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
    W = Math.round(r.width); H = Math.round(r.height);
    GUT = W < 560 ? 68 : 78; // the address map's gutter of library names
    cv.width = W * dpr; cv.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    // address map: rows of BPR bytes, all the game code on screen at 1x
    rows = Math.max(40, Math.floor(H / 5.2));
    BPR = Math.ceil(SPAN / rows / 256) * 256;
    rows = Math.ceil(SPAN / BPR); RH = H / rows;
    const tally = d3.range(rows).map(() => new Map());
    for (const f of F) if (f.u) { const m = tally[Math.floor(offOf(f.a) / BPR)]; m.set(f.u.lib, (m.get(f.u.lib) || 0) + f.s); }
    bands = [];
    tally.forEach((m, i) => {
      const top = d3.greatest(m, d => d[1]), lib = top ? top[0] : null, b = bands[bands.length - 1];
      if (b && (b.lib === lib || !lib)) b.r1 = i; else if (lib) bands.push({ lib, r0: i, r1: i });
    });
    mapped = false;
    if (S.view === "tree") treemap();
  }

  // function sizes: library > file > function, area = bytes. Built when that view is first shown.
  function treemap() {
    if (mapped) return;
    mapped = true;
    const root = d3.hierarchy({ kids: libs.map(l => ({ lib: l, kids: l.units.map(u => ({ unit: u, kids: u.fns })) })) }, d => d.kids)
      .sum(d => d.kids ? 0 : d.s).sort((a, b) => b.value - a.value);
    d3.treemap().size([W, H]).tile(d3.treemapSquarify.ratio(1.25)).round(false)
      .paddingOuter(d => d.depth === 0 ? 3 : d.depth === 1 ? 2.5 : 0)
      .paddingTop(d => d.depth === 1 ? 17 : 0).paddingInner(d => d.depth === 0 ? 5 : d.depth === 1 ? 1.6 : 0)(root);
    leaves = root.leaves().map(n => ({ f: n.data, x0: n.x0, y0: n.y0, x1: n.x1, y1: n.y1 }));
    for (const n of leaves) n.f.box = n;
    groups = root.descendants().filter(n => n.depth === 1 || n.depth === 2).map(n => ({ lib: n.data.lib, unit: n.data.unit, x0: n.x0, y0: n.y0, x1: n.x1, y1: n.y1 }));
    for (const g of groups) (g.unit || g.lib).box = g;
  }

  // one zoom for both views; each keeps its own transform
  const zoom = d3.zoom().scaleExtent([1, KMAX])
    .constrain(t => {
      const left = S.view === "addr" ? GUT : 0, k = t.k;
      return d3.zoomIdentity.translate(Math.min(left * (1 - k), Math.max(W * (1 - k), t.x)), Math.min(0, Math.max(H * (1 - k), t.y))).scale(k);
    })
    // touch: one finger scrolls the page past an unzoomed map; two fingers, or any once zoomed in, are the map's
    .filter(e => (!e.ctrlKey || e.type === "wheel") && !e.button &&
      (e.type !== "wheel" || ((e.deltaY < 0 || T[S.view].k > 1) && performance.now() - scrolled > 350)) &&
      (!e.touches || e.touches.length > 1 || T[S.view].k > 1))
    .on("start", () => stage.classList.add("grab")).on("end", () => stage.classList.remove("grab"))
    .on("zoom", e => { T[S.view] = e.transform; stage.classList.toggle("zoomed", e.transform.k > 1); draw(); });
  let scrolled = 0;
  addEventListener("scroll", () => { scrolled = performance.now(); tip.style.display = "none"; }, { passive: true });
  const sel = d3.select(cv).call(zoom);

  let queued = false;
  function draw() {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => { queued = false; paint(); });
  }
  function paint() {
    const t = T[S.view];
    ctx.globalAlpha = 1; ctx.fillStyle = pal.bg; ctx.fillRect(0, 0, W, H);
    if (S.view === "addr") paintAddr(t); else paintTree(t);
    hint(t);
  }
  const clip = (s, w, cw) => { const n = Math.floor(w / cw); return n >= s.length ? s : n < 4 ? "" : s.slice(0, n - 1) + "…"; };

  // the screen rectangles of one function on the address map (it may wrap rows)
  function spans(f, t, fn) {
    const k = t.k, rh = RH * k, ppb = (W - GUT) / BPR * k, x0 = GUT * k + t.x;
    let off = offOf(f.a), left = f.s;
    while (left > 0) {
      const r = Math.floor(off / BPR), c = off - r * BPR, n = Math.min(left, BPR - c);
      fn(x0 + c * ppb, t.y + r * rh, n * ppb, rh);
      off += n; left -= n;
    }
  }
  function paintAddr(t) {
    const k = t.k, rh = RH * k, gap = rh > 4 ? Math.min(1.5, rh * .14) : 0;
    const r0 = Math.max(0, Math.floor(-t.y / rh)), r1 = Math.min(rows - 1, Math.floor((H - t.y) / rh));
    const a0 = addrOf(r0 * BPR), a1 = addrOf((r1 + 1) * BPR);
    let i = d3.bisector(f => f.a).left(F, a0);
    if (i > 0 && F[i - 1].a + F[i - 1].s > a0) i--;
    const start = i, names = S.labels && rh >= 13;
    for (; i < F.length && F[i].a < a1; i++) {
      const f = F[i];
      ctx.globalAlpha = lit(f) ? 1 : f.st === "l" ? .5 : .12;
      ctx.fillStyle = fill(f);
      spans(f, t, (x, y, w, h) => { if (x < W && x + w > GUT && y < H && y + h > 0) ctx.fillRect(x, y, Math.max(.7, w - (w > 3 ? 1 : 0)), h - gap); });
    }
    ctx.globalAlpha = 1;
    if (rh >= 7) { // where one file ends and the next begins
      ctx.fillStyle = "#ffffff";
      for (let j = Math.max(1, start); j < i; j++) {
        const f = F[j], p = F[j - 1];
        if (f.u && p.u !== f.u) { let once = true; spans(f, t, (x, y, w, h) => { if (once) ctx.fillRect(x - 1.5, y - 1, 2, h - gap + 2); once = false; }); }
      }
    }
    if (names) {
      ctx.textBaseline = "middle"; ctx.textAlign = "left";
      const two = rh >= 30;
      for (let j = start; j < i; j++) {
        const f = F[j];
        if (!lit(f)) continue;
        let once = true;
        spans(f, t, (x, y, w, h) => {
          if (!once || w < 40 || x > W || x + w < GUT) return;
          once = false;
          const xx = Math.max(x, GUT) + 5, ww = x + w - xx - 6;
          ctx.fillStyle = textOn(f);
          ctx.font = "600 11px " + MONO;
          ctx.fillText(clip(short(f), ww, 6.7), xx, y + (h - gap) / 2 - (two ? 7 : 0));
          if (two) {
            ctx.globalAlpha = .72; ctx.font = "10px " + MONO;
            const where = (j === 0 || F[j - 1].u !== f.u) && f.u ? "▸ " + f.u.key.split("/").pop() + ", " : "";
            ctx.fillText(clip(where + f.s + " B" + (f.st === "s" ? ", " + down(f.p) + "%" : ""), ww, 6.1), xx, y + (h - gap) / 2 + 8);
            ctx.globalAlpha = 1;
          }
        });
      }
    }
    for (const [f, c, lw] of [[S.pin, pal.accent, 3], [S.hover, "#ffffff", 2]]) {
      if (!f) continue;
      ctx.strokeStyle = c; ctx.lineWidth = lw;
      spans(f, t, (x, y, w, h) => ctx.strokeRect(x - .5, y - .5, Math.max(2, w), Math.max(2, h - gap + 1)));
    }
    // gutter: which library each stretch of rows belongs to
    ctx.fillStyle = pal.bg; ctx.fillRect(0, 0, GUT - 2, H);
    ctx.textAlign = "right"; ctx.textBaseline = "middle"; ctx.font = "700 11px " + MONO;
    for (const b of bands) {
      const y0 = Math.max(0, t.y + b.r0 * rh), y1 = Math.min(H, t.y + (b.r1 + 1) * rh);
      if (y1 <= y0) continue;
      ctx.fillStyle = tint(b.lib.name); ctx.fillRect(GUT - 8, y0 + 1, 3, Math.max(1, y1 - y0 - 2));
      if (y1 - y0 >= 13) ctx.fillText(clip(b.lib.name, GUT - 16, 6.7), GUT - 13, (y0 + y1) / 2);
    }
  }

  const MONO = css("--mono") || "monospace";
  function paintTree(t) {
    const k = t.k, X = x => x * k + t.x, Y = y => y * k + t.y;
    for (const n of leaves) {
      const x = X(n.x0), y = Y(n.y0), w = (n.x1 - n.x0) * k, h = (n.y1 - n.y0) * k;
      if (x > W || y > H || x + w < 0 || y + h < 0) continue;
      ctx.globalAlpha = lit(n.f) ? 1 : .12;
      ctx.fillStyle = fill(n.f);
      const g = w > 4 && h > 4 ? .8 : 0;
      ctx.fillRect(x, y, Math.max(.6, w - g), Math.max(.6, h - g));
    }
    ctx.globalAlpha = 1;
    if (S.labels) {
      ctx.textBaseline = "middle"; ctx.textAlign = "left";
      for (const n of leaves) {
        const w = (n.x1 - n.x0) * k, h = (n.y1 - n.y0) * k;
        if (w < 52 || h < 13 || !lit(n.f)) continue;
        const x = X(n.x0), y = Y(n.y0);
        if (x > W || y > H || x + w < 0 || y + h < 0) continue;
        ctx.fillStyle = textOn(n.f); ctx.font = "600 11px " + MONO;
        ctx.fillText(clip(short(n.f), w - 9, 6.7), x + 4, y + h / 2 - (h >= 30 ? 6 : 0));
        if (h >= 30) {
          ctx.globalAlpha = .72; ctx.font = "10px " + MONO;
          ctx.fillText(clip(n.f.s + " B" + (n.f.st === "s" ? ", " + down(n.f.p) + "%" : ""), w - 9, 6.1), x + 4, y + h / 2 + 8);
          ctx.globalAlpha = 1;
        }
      }
    }
    // file outlines and names, then the libraries' headers
    for (const g of groups) {
      const x = X(g.x0), y = Y(g.y0), w = (g.x1 - g.x0) * k, h = (g.y1 - g.y0) * k;
      if (x > W || y > H || x + w < 0 || y + h < 0) continue;
      if (g.unit) {
        if (w < 5 || h < 5) continue;
        ctx.strokeStyle = "rgba(0,0,0,.75)"; ctx.lineWidth = Math.min(2.5, 1 + k * .15);
        ctx.strokeRect(x, y, w, h);
        if (S.labels && w >= 74 && h >= 22 && w < W * 1.4) {
          const s = clip(g.unit.label.split("/").pop(), w - 14, 6.2), tw = s.length * 6.2 + 9;
          ctx.fillStyle = "rgba(4,6,12,.82)"; ctx.fillRect(x + 1, y + 1, tw, 15);
          ctx.fillStyle = g.unit.on ? "#fff" : "#fff8"; ctx.font = "10px " + MONO; ctx.textBaseline = "middle"; ctx.textAlign = "left";
          ctx.fillText(s, x + 5, y + 9);
        }
      } else {
        const l = g.lib, head = 17 * k;
        ctx.strokeStyle = tint(l.name); ctx.lineWidth = 1.5; ctx.strokeRect(x, y, w, h);
        ctx.fillStyle = tint(l.name); ctx.font = "700 12px " + MONO; ctx.textBaseline = "middle"; ctx.textAlign = "left";
        const s = l.name + "  " + down(100 * (l.mb + l.sb) / l.bytes) + "%";
        ctx.fillText(clip(s, w - 10, 7.3), Math.max(x, 0) + 6, Math.max(y, 0) + Math.min(head, 17) / 2 + 1);
      }
    }
    for (const [f, c, lw] of [[S.pin, pal.accent, 3], [S.hover, "#ffffff", 2]]) {
      if (!f || !f.box) continue;
      ctx.strokeStyle = c; ctx.lineWidth = lw;
      ctx.strokeRect(X(f.box.x0), Y(f.box.y0), Math.max(2, (f.box.x1 - f.box.x0) * k), Math.max(2, (f.box.y1 - f.box.y0) * k));
    }
  }
  function hint(t) {
    const z = t.k < 10 ? t.k.toFixed(1) : Math.round(t.k);
    if (S.view === "addr") {
      const r = Math.max(0, Math.floor(-t.y / (RH * t.k)));
      $("#hint").textContent = hex(addrOf(r * BPR)) + " at the top, " + (BPR / 1024) + " KiB a row, " + z + "×";
    } else $("#hint").textContent = "area = bytes, by folder and file, " + z + "×";
  }

  function at(ev) {
    const r = cv.getBoundingClientRect(), t = T[S.view];
    const px = ev.clientX - r.left, py = ev.clientY - r.top;
    if (S.view === "tree") {
      const x = (px - t.x) / t.k, y = (py - t.y) / t.k;
      for (const n of leaves) if (x >= n.x0 && x < n.x1 && y >= n.y0 && y < n.y1) return n.f;
      return null;
    }
    if (px < GUT) return null;
    const row = Math.floor((py - t.y) / (RH * t.k)), col = (px - t.x - GUT * t.k) / ((W - GUT) / BPR * t.k);
    if (row < 0 || row >= rows || col < 0 || col >= BPR) return null;
    const a = addrOf(row * BPR + col), i = d3.bisector(f => f.a).right(F, a) - 1;
    return i >= 0 && a < F[i].a + F[i].s ? F[i] : null;
  }
  const describe = f => STATE[f.st] + (f.st === "s" ? ", " + down(f.p, 1) + "% similar" : "");
  cv.addEventListener("pointermove", ev => {
    const f = ev.pointerType === "touch" ? null : at(ev);
    if (f !== S.hover) { S.hover = f; draw(); }
    if (!f) { tip.style.display = "none"; return; }
    tip.innerHTML = `<b>${esc(f.name)}</b><span><em>${hex(f.a)}</em>, ${num(f.s)} bytes, <em>${describe(f)}</em></span>` +
      (f.file ? `<span>${esc(f.file.replace(/^src\//, ""))}</span>` : "");
    tip.style.display = "block";
    tip.style.borderLeftColor = f.st === "l" ? pal.dim : fill(f);
    const tw = tip.offsetWidth, th = tip.offsetHeight;
    tip.style.left = Math.max(8, Math.min(innerWidth - tw - 8, ev.clientX + 16)) + "px";
    tip.style.top = (ev.clientY + 20 + th > innerHeight ? ev.clientY - th - 12 : ev.clientY + 20) + "px";
  });
  cv.addEventListener("pointerleave", () => { S.hover = null; tip.style.display = "none"; draw(); });
  cv.addEventListener("click", ev => { const f = at(ev); pin(f && f.st !== "l" ? f : null); });

  function pin(f) {
    S.pin = f;
    const el = $("#detail");
    el.classList.toggle("on", !!f);
    draw();
    if (!f) {
      if (fnHash.test(location.hash)) history.replaceState(null, "", location.pathname + location.search);
      return;
    }
    const addr = hex(f.a);
    history.replaceState(null, "", "#" + addr); // the address bar is the link to what is pinned
    const bits = [
      `<span class="tag ${f.st}">${STATE[f.st]}</span>`, `<code>${addr}</code>`, num(f.s) + " bytes",
      f.st === "s" ? down(f.p, 1) + "% similar" : "",
      f.file ? `<a href="${esc(`${GH}/blob/${D.sha}/${f.file}`)}">${esc(f.file)}</a>` : "",
    ].filter(Boolean);
    el.innerHTML = `<button class="x" type="button" aria-label="Close">×</button><h4>${esc(f.name)}</h4>` +
      `<div class="meta">${bits.map(b => `<span>${b}</span>`).join("")}</div>` +
      `<div class="meta"><button class="copy" type="button" data-c="${esc(location.origin + location.pathname)}#${addr}">copy link</button></div>`;
    $(".x", el).onclick = () => pin(null);
    move(el, { opacity: [0, 1], transform: ["translateY(10px)", "none"] }, { duration: 300, easing: "ease-out" });
    if (f.file) source(f, el);
  }
  // a pinned function's code, fetched from the repository at the commit this page was built from
  const texts = new Map(); // file -> the promise of its text
  async function source(f, el) {
    let text = texts.get(f.file);
    if (!text) texts.set(f.file, text = fetch(`https://raw.githubusercontent.com/${D.repo}/${D.sha}/${f.file}`)
      .then(r => r.ok ? r.text() : Promise.reject(new Error(r.status))));
    let lines;
    try { lines = (await text).split("\n"); } catch (e) { texts.delete(f.file); return; } // the link to the file is above
    const found = S.pin === f && definition(lines, short(f));
    if (!found) return;
    const [from, to] = found;
    $(".src", el)?.remove();
    el.insertAdjacentHTML("beforeend", `<div class="src"><pre tabindex="0"><code>${esc(lines.slice(from, to).join("\n"))}</code></pre>` +
      `<a href="${esc(`${GH}/blob/${D.sha}/${f.file}#L${from + 1}-L${to}`)}">these lines on GitHub ↗</a></div>`);
  }
  // the lines [from, to) of a function's definition. Nothing marks it in the source, so this goes by the
  // name: at the start of a line's code, and with a brace before the next semicolon
  function definition(lines, name) {
    const code = lines.map(l => l.replace(/"(\\.|[^"\\])*"|'(\\.|[^'\\])*'|\/\/.*/g, ""));
    for (const n of new Set([name, name.split("::").pop()])) {
      const at = new RegExp("^[\\w~].*(^|[^\\w.>])" + n.replace(/[^\w:]/g, "\\$&") + "\\s*\\(|^" + n.replace(/[^\w:]/g, "\\$&") + "\\s*\\(");
      for (let from = 0; from < code.length; from++) {
        if (!at.test(code[from])) continue;
        let to = from, depth = 0, opened = false;
        for (; to < code.length && !(opened && !depth); to++) {
          if (!opened && /^[^{]*;/.test(code[to])) break;
          for (const c of code[to]) if (c === "{") { depth++; opened = true; } else if (c === "}") depth--;
        }
        if (opened && !depth) return [from, to];
      }
    }
    return null;
  }
  document.addEventListener("click", ev => {
    const b = ev.target.closest(".copy");
    if (!b || !navigator.clipboard) return;
    navigator.clipboard.writeText(b.dataset.c).then(() => { b.classList.add("ok"); setTimeout(() => b.classList.remove("ok"), 900); });
  });

  // fly to a rectangle of the current view's unzoomed layout
  function fly(x0, y0, x1, y1, most) {
    const left = S.view === "addr" ? GUT : 0;
    const k = Math.max(1, Math.min(most || KMAX, .88 * Math.min((W - left) / Math.max(1e-6, x1 - x0), H / Math.max(1e-6, y1 - y0))));
    const t = d3.zoomIdentity.translate(left / 2 + W / 2 - k * (x0 + x1) / 2, H / 2 - k * (y0 + y1) / 2).scale(k);
    sel.transition().duration(calm ? 0 : 850).ease(d3.easeCubicInOut).call(zoom.transform, t);
  }
  function flyTo(thing) { // a function, a unit or a library
    if (S.view === "tree") { const b = thing.box; if (b) fly(b.x0, b.y0, b.x1, b.y1, thing.a ? 60 : KMAX); return; }
    const fns = thing.a ? [thing] : thing.fns || thing.units.flatMap(u => u.fns);
    if (!fns.length) return;
    const lo = offOf(d3.min(fns, f => f.a)), hi = d3.max(fns, f => offOf(f.a) + f.s);
    const r0 = Math.floor(lo / BPR), r1 = Math.floor((hi - 1) / BPR), px = (W - GUT) / BPR;
    if (thing.a && r0 === r1) { const w = Math.max(thing.s * px, 4); fly(GUT + (lo % BPR) * px - w, r0 * RH - RH * 2, GUT + (lo % BPR) * px + 2 * w, (r1 + 1) * RH + RH * 2, 90); } else fly(GUT, r0 * RH, W, (r1 + 1) * RH, 40);
  }

  // --- controls ----------------------------------------------------------------------
  function seg(id, set) {
    const el = $(id), pill = $(".pill", el);
    const place = (animate) => {
      const b = $("button.on", el);
      const from = { left: pill.style.left, width: pill.style.width };
      const to = { left: b.offsetLeft + "px", width: b.offsetWidth + "px" };
      Object.assign(pill.style, to);
      if (animate) move(pill, [from, to], { duration: 350, easing: "cubic-bezier(.3, 1.35, .5, 1)" });
    };
    el.addEventListener("click", ev => {
      const b = ev.target.closest("button");
      if (!b || b.classList.contains("on")) return;
      $$("button", el).forEach(x => { x.classList.toggle("on", x === b); x.setAttribute("aria-pressed", x === b); });
      place(true); set(b.dataset.v);
    });
    place(false);
    return place;
  }
  const placePill = seg("#view", v => {
    S.view = v; S.hover = null; if (v === "tree") treemap();
    sel.call(zoom.transform, T[v]); draw(); move(cv, { opacity: [.2, 1] }, { duration: 350 });
  });
  $("#labels").onchange = e => { S.labels = e.target.checked; draw(); };
  $("#zi").onclick = () => sel.transition().duration(250).call(zoom.scaleBy, 1.8);
  $("#zo").onclick = () => sel.transition().duration(250).call(zoom.scaleBy, 1 / 1.8);
  $("#zr").onclick = () => sel.transition().duration(500).call(zoom.transform, d3.zoomIdentity);

  $("#legend").innerHTML = `<span>0%<span class="ramp" style="background:linear-gradient(90deg,${d3.range(0, 101, 10).map(i => RAMP[i]).join(",")})"></span>100% identical</span>` +
    (F.some(f => f.st === "l") ? `<span><i style="background:${css("--lib")}"></i>library code, not counted</span>` : "");

  // search: a name, a file or an address
  const q = $("#q");
  function search() {
    const s = q.value.trim().toLowerCase();
    if (!s) { S.hits = null; $("#qn").textContent = ""; draw(); return []; }
    const h = /^(0x)?[0-9a-f]{4,8}$/.test(s) ? s.replace(/^0x/, "").replace(/^0+/, "") : null;
    const hits = F.filter(f => f.st !== "l" && (f.name.toLowerCase().includes(s) || (f.u && f.u.key.toLowerCase().includes(s)) ||
      (h && f.a.toString(16).startsWith(h))));
    S.hits = new Set(hits);
    $("#qn").textContent = num(hits.length) + " found";
    draw();
    return hits;
  }
  q.addEventListener("input", search);
  q.addEventListener("keydown", e => {
    if (e.key !== "Enter") return;
    const hits = search().filter(f => f.u.on);
    if (hits.length) { flyTo(hits[0]); pin(hits[0]); }
  });

  // the file tree
  const files = $("#files");
  const pc = x => down(100 * (x.mb + x.sb) / x.bytes) + "%";
  const bar = x => `<span class="bar"><u style="width:${(100 * x.mb / x.bytes).toFixed(1)}%"></u><u style="width:${(100 * x.sb / x.bytes).toFixed(1)}%"></u></span>`;
  files.innerHTML = libs.map((l, i) => `<details open><summary><input type="checkbox" checked data-l="${i}" aria-label="${esc(l.name)}"><span class="n" data-l="${i}" style="color:${tint(l.name)}">${esc(l.name)}</span><span class="p">${pc(l)}</span>${bar(l)}</summary>` +
    l.units.map(u => `<label class="f" title="${esc(u.key)}"><input type="checkbox" checked data-u="${units.indexOf(u)}"><span class="n" data-u="${units.indexOf(u)}">${esc(u.label)}</span><span class="p">${pc(u)}</span>${bar(u)}</label>`).join("") + "</details>").join("");
  function sync() {
    $$("input[data-u]", files).forEach(c => c.checked = units[c.dataset.u].on);
    $$("input[data-l]", files).forEach(c => { const us = libs[c.dataset.l].units, n = us.filter(u => u.on).length; c.checked = n > 0; c.indeterminate = n > 0 && n < us.length; });
    draw();
  }
  files.addEventListener("change", e => {
    const c = e.target;
    if (c.dataset.u) units[c.dataset.u].on = c.checked;
    if (c.dataset.l) libs[c.dataset.l].units.forEach(u => u.on = c.checked);
    sync();
  });
  files.addEventListener("click", e => {
    const n = e.target.closest("span.n");
    if (!n) return;
    e.preventDefault();
    const thing = n.dataset.u ? units[n.dataset.u] : libs[n.dataset.l];
    (thing.units || [thing]).forEach(u => u.on = true);
    sync(); flyTo(thing);
  });
  $("#all").onclick = () => { units.forEach(u => u.on = true); sync(); };
  $("#none").onclick = () => { units.forEach(u => u.on = false); sync(); };
  $("#fq").addEventListener("input", e => {
    const s = e.target.value.trim().toLowerCase();
    $$(".f", files).forEach(el => el.classList.toggle("hide", !!s && !el.title.toLowerCase().includes(s)));
  });
  function only(l) { units.forEach(u => u.on = u.lib === l); sync(); }

  // --- the climb: history, folders, recently matched -------------------------------------
  const when = t => new Date(t * 1000).toLocaleDateString("en", { month: "short", day: "numeric" });
  function chart() {
    const svg = d3.select("#chart"), w = $("#chart").clientWidth, h = 320, m = { t: 16, r: 18, b: 28, l: 44 };
    const hist = D.history.map(([t, similar, exact, n]) => ({ t, similar, exact, n }));
    svg.selectAll("*").remove();
    if (hist.length < 2) { svg.append("text").attr("x", 12).attr("y", 30).attr("fill", pal.dim).text("There is no history in this build."); return null; }
    const x = d3.scaleTime().domain(d3.extent(hist, d => d.t * 1000)).range([m.l, w - m.r]);
    const y = d3.scaleLinear().domain([0, 100]).range([h - m.b, m.t]);
    svg.attr("viewBox", `0 0 ${w} ${h}`);
    svg.append("defs").html(`<linearGradient id="fade" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="${pal.accent}" stop-opacity=".45"/><stop offset="1" stop-color="${pal.accent}" stop-opacity="0"/></linearGradient>`);
    svg.append("g").attr("class", "grid").selectAll("line").data(y.ticks(5)).join("line").attr("x1", m.l).attr("x2", w - m.r).attr("y1", y).attr("y2", y);
    svg.append("g").attr("class", "axis").attr("transform", `translate(0,${h - m.b})`).call(d3.axisBottom(x).ticks(Math.min(8, w / 90)).tickFormat(d3.timeFormat("%b %-d")).tickSizeOuter(0));
    svg.append("g").attr("class", "axis").attr("transform", `translate(${m.l},0)`).call(d3.axisLeft(y).ticks(5).tickFormat(d => d + "%").tickSize(0).tickPadding(8)).select(".domain").remove();
    const X = d => x(d.t * 1000), curve = d3.curveMonotoneX;
    svg.append("path").attr("class", "area").attr("d", d3.area().x(X).y0(y(0)).y1(d => y(d.exact)).curve(curve)(hist));
    const both = hist.some(d => d.similar != null); // lb1 records identical code only
    if (both) svg.append("path").attr("class", "line soft").attr("d", d3.line().x(X).y(d => y(d.similar)).curve(curve)(hist));
    svg.append("path").attr("class", "line").attr("d", d3.line().x(X).y(d => y(d.exact)).curve(curve)(hist));
    const dot = svg.append("g").attr("class", "at").style("display", "none");
    dot.append("line").attr("y1", m.t).attr("y2", h - m.b);
    if (both) dot.append("circle").attr("class", "soft").attr("r", 4);
    dot.append("circle").attr("r", 4);
    svg.on("pointermove", e => {
      const at = d3.least(hist, d => Math.abs(X(d) - d3.pointer(e)[0]));
      dot.style("display", null).attr("transform", `translate(${X(at)},0)`);
      dot.selectAll("circle").data(both ? [at.similar, at.exact] : [at.exact]).attr("cy", y);
      key(at);
    }).on("pointerleave", () => { dot.style("display", "none"); key(hist[hist.length - 1]); });
    const key = d => { $("#chartkey").innerHTML = `<span><i class="k-m"></i>identical <b>${down(d.exact, 1)}%</b></span>${both ? `<span><i class="k-s"></i>similar <b>${down(d.similar, 1)}%</b></span>` : ""}<span id="chartday">${when(d.t)}: ${num(d.n)} functions identical</span>`; };
    key(hist[hist.length - 1]);
    return $("#chart .line:not(.soft)");
  }
  const stack = x => `<div class="stack"><u data-w="${(100 * x.mb / x.bytes).toFixed(2)}"></u><u data-w="${(100 * x.sb / x.bytes).toFixed(2)}"></u></div>`;
  $("#libs").innerHTML = libs.map((l, i) => `<button type="button" class="lib" data-l="${i}"><b style="color:${tint(l.name)}">${esc(l.name)}<small>${num(l.nm)} of ${num(l.nf)}</small></b>${stack(l)}<span class="pc">${pc(l)}</span></button>`).join("");
  $("#libs").addEventListener("click", e => {
    const el = e.target.closest(".lib");
    if (!el) return;
    const l = libs[el.dataset.l];
    units.forEach(u => u.on = u.lib === l); sync();
    $("#map").scrollIntoView();
    setTimeout(() => flyTo(l), 500);
  });
  $("#recent").innerHTML = D.recent.map(([t, sha, n, b, addrs]) => {
    const fns = addrs.map(a => `<a class="fn" href="#${hex(a)}">${esc(short(byAddr.get(a)))}</a>`).join(", ");
    return `<div class="rec"><b>${num(n)} function${n === 1 ? "" : "s"}<small>${kb(b)}</small></b>` +
      `<div><a href="${GH}/commit/${esc(sha)}">${when(t)}</a><small>${fns}${n > addrs.length ? ", …" : ""}</small></div></div>`;
  }).join("") || '<p class="sub">There is no history in this build.</p>';
  if ($("#near")) $("#near").innerHTML = D.near.map(a => byAddr.get(a)).map(f =>
    `<div class="next"><span class="tag s">${down(f.p, 1)}%</span><div><b title="${esc(f.name)}"><a href="#${hex(f.a)}">${esc(short(f))}</a></b><small>${num(f.s)} bytes in ${esc(f.file)}</small></div></div>`).join("");

  // --- reveals, resize ----------------------------------------------------------------------------------
  const grow = el => $$("u[data-w]", el).forEach((u, i) => {
    u.style.width = u.dataset.w + "%";
    move(u, { width: ["0%", u.style.width] }, { duration: 900, delay: 40 * i, easing: EASE, fill: "backwards" });
  });
  let drawn = false;
  const seen = el => {
    el.classList.add("in");
    grow(el);
    if (el.contains($("#chart")) && !drawn) {
      drawn = true;
      const p = chart(); // the line of identical code, or none without a history
      if (p && !calm) { const n = p.getTotalLength(); p.style.strokeDasharray = n; move(p, { strokeDashoffset: [n, 0] }, { duration: 1800, easing: "ease-in-out" }); }
    }
  };
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { io.unobserve(e.target); seen(e.target); } }), { rootMargin: "0px 0px -8% 0px" });
  $$(".reveal").forEach(el => io.observe(el));
  const nav = $(".opensaga-header .sections"); // a strip that scrolls sideways on a phone: keep the current section's link in it
  const spy = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    if (e.target.id === "top") nav.scrollTo({ left: 0 });
    $$("a", nav).forEach(a => {
      const on = a.getAttribute("href") === "#" + e.target.id;
      a.classList.toggle("on", on);
      if (on) nav.scrollTo({ left: a.offsetLeft - nav.offsetLeft - 24, behavior: calm ? "auto" : "smooth" });
    });
  }), { rootMargin: "-45% 0px -50% 0px" });
  $$(".hero, main section").forEach(s => spy.observe(s));

  function resize() {
    layout();
    T.addr = T.tree = d3.zoomIdentity;
    sel.call(zoom.transform, d3.zoomIdentity);
    if (drawn) chart();
    placePill(false);
    paint();
  }
  palette(); resize();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => placePill(false));
  let timer;
  new ResizeObserver(() => { clearTimeout(timer); timer = setTimeout(() => { if (stage.clientWidth && (Math.round(stage.clientWidth) !== W || Math.round(stage.clientHeight) !== H)) resize(); }, 120); }).observe(stage);
  // #0x006dc300 is one function, pinned on the map
  function fromHash() {
    if (!fnHash.test(location.hash)) return;
    const a = parseInt(location.hash.slice(1), 16), f = F.find(f => a >= f.a && a < f.a + f.s);
    if (!f || f.st === "l") return;
    f.u.on = true; sync();
    flyTo(f); pin(f);
    $("#detail").scrollIntoView({ block: "center" }); // the code arrives under it, the map stays above
  }
  addEventListener("hashchange", fromHash); fromHash();
  // a section link jumped before the lists above it were filled: jump again
  if (/^#[a-z]+$/.test(location.hash)) $(location.hash)?.scrollIntoView({ behavior: "instant" });
  // a link to the function already in the address bar changes no hash
  document.addEventListener("click", e => {
    const a = e.target.closest('a[href^="#0x"]');
    if (a && a.hash === location.hash) { e.preventDefault(); fromHash(); }
  });
})();
