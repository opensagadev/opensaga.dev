// The examples and the matching puzzle. The puzzle is adapted from the LB1 progress site by wasdhjklxyz (GPL-3.0):
// https://github.com/wasdhjklxyz/lb1/tree/main/site. Every listing of the puzzle is what VC8 (Visual C++ 2005 SP1) made of
// the source above it with the project's flags (/O2 /Oy /GS /EHsc /MT /Gd /Gy).
// The functions were written for this page: none is from the game. ?? is an
// address the linker fills in.
(function () {
  "use strict";
  const $ = (s, el = document) => el.querySelector(s);
  const esc = s => s.replace(/[&<>]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]));

  const RET = ["c3", "ret"];
  const ARG = ["8b 44 24 04", "mov eax, dword ptr [esp+4]"];
  const FLD = ["d9 44 24 04", "fld dword ptr [esp+4]"];
  const FSTP = ["d9 5c 24 04", "fstp dword ptr [esp+4]"];

  const LEVELS = [
    {
      tab: "The type",
      slots: { type: ["type of x", ["unsigned int", "int"]], expr: ["how to divide by 8", ["x >> 3", "x / 8"]] },
      start: { type: "int", expr: "x >> 3" },
      target: { type: "int", expr: "x / 8" },
      src: "int Eighth({type} x)\n{\n    return {expr};\n}",
      asm: p => p.type !== "int" ? [ARG, ["c1 e8 03", "shr eax, 3"], RET]
        : p.expr === "x >> 3" ? [ARG, ["c1 f8 03", "sar eax, 3"], RET]
        : [ARG, ["99", "cdq"], ["83 e2 07", "and edx, 7"], ["03 c2", "add eax, edx"], ["c1 f8 03", "sar eax, 3"], RET],
      hint: "The target does something to eax before it shifts.",
      lesson: "Signed division has to round towards zero, so the compiler fixes negative numbers up (cdq, and, add) before it shifts. The target has that fix-up: x is signed, and the source divides. Make x unsigned and both spellings give the same three instructions, so there either one would be a match.",
    },
    {
      tab: "One letter",
      slots: { expr: ["value returned", ["v / 10.0f", "v * 0.1", "v * 0.1f"]] },
      start: { expr: "v / 10.0f" },
      target: { expr: "v * 0.1f" },
      src: "float Shrink(float v)\n{\n    return {expr};\n}",
      asm: p => [FLD,
        p.expr === "v / 10.0f" ? ["dc 35 ?? ?? ?? ??", "fdiv qword ptr [10.0]"]
          : ["dc 0d ?? ?? ?? ??", "fmul qword ptr [" + (p.expr === "v * 0.1" ? "0.1" : "0.100000001490116") + "]"],
        FSTP, FLD, RET],
      hint: "Two of these differ only in the number they load.",
      lesson: "0.1 and 0.1f are different numbers: the nearest float to a tenth is not the nearest double. The instructions and their bytes are identical, only the constant they point at differs, which is why the checker compares constants too.",
    },
    {
      tab: "The order",
      slots: { type: ["type of stunned", ["int", "unsigned char"]], test: ["order of the two tests", ["!h->stunned && h->hp > 0", "h->hp > 0 && !h->stunned"]] },
      start: { type: "int", test: "!h->stunned && h->hp > 0" },
      target: { type: "unsigned char", test: "h->hp > 0 && !h->stunned" },
      src: "struct Hero\n{\n    int hp;\n    {type} stunned;\n};\n\nint CanSwing(Hero *h)\n{\n    return {test};\n}",
      asm: p => {
        const hp = ["83 38 00", "cmp dword ptr [eax], 0"];
        const stunned = p.type === "int" ? ["83 78 04 00", "cmp dword ptr [eax+4], 0"] : ["80 78 04 00", "cmp byte ptr [eax+4], 0"];
        const tests = p.test.startsWith("h->hp") ? [hp, ["7e 0c", "jle 0x15"], stunned, ["75 06", "jne 0x15"]]
          : [stunned, ["75 0b", "jne 0x15"], hp, ["7e 06", "jle 0x15"]];
        return [ARG, ...tests, ["b8 01 00 00 00", "mov eax, 1"], RET, ["33 c0", "xor eax, eax"], RET];
      },
      hint: "Which field is compared first, and how wide is the other one?",
      lesson: "A player could never tell the two orders apart, but the compiler tests them in the order they were written. And cmp byte ptr says the second field is one byte wide: matching a function also recovers what its data looks like.",
    },
    {
      tab: "The loop",
      slots: { loop: ["when the loop ends", ["i < n", "i != n"]], test: ["what counts as alive", ["hp[i] != 0", "hp[i] > 0"]] },
      start: { loop: "i < n", test: "hp[i] != 0" },
      target: { loop: "i != n", test: "hp[i] > 0" },
      src: "int Alive(const int *hp, int n)\n{\n    int alive = 0;\n    for (int i = 0; {loop}; i++)\n        if ({test})\n            alive++;\n    return alive;\n}",
      asm: p => {
        const less = p.loop === "i < n";
        return [["8b 54 24 08", "mov edx, dword ptr [esp+8]"], ["33 c0", "xor eax, eax"], ["33 c9", "xor ecx, ecx"], ["85 d2", "test edx, edx"],
          less ? ["7e 16", "jle 0x22"] : ["74 16", "je 0x22"], ["56", "push esi"], ["8b 74 24 08", "mov esi, dword ptr [esp+8]"],
          ["83 3c 8e 00", "cmp dword ptr [esi+ecx*4], 0"], p.test === "hp[i] > 0" ? ["7e 03", "jle 0x1a"] : ["74 03", "je 0x1a"],
          ["83 c0 01", "add eax, 1"], ["83 c1 01", "add ecx, 1"], ["3b ca", "cmp ecx, edx"],
          less ? ["7c f0", "jl 0x11"] : ["75 f0", "jne 0x11"], ["5e", "pop esi"], RET];
      },
      hint: "Look at the jumps: jl means less, jne means not equal.",
      lesson: "Every comparison leaves its own kind of jump behind. For a sensible list both loops do the same thing, but only one of them is what was written.",
    },
    {
      tab: "The extra variable",
      slots: { form: ["how the new value is kept", ["h->hp += amount", "int hp = h->hp + amount"]], test: ["the comparison", [">", ">="]] },
      start: { form: "h->hp += amount", test: ">" },
      target: { form: "int hp = h->hp + amount", test: ">" },
      src: p => "struct Hero\n{\n    int hp;\n    int max;\n};\n\nvoid Heal(Hero *h, int amount)\n{\n    {form};\n" + (p.form.startsWith("int")
        ? "    if (hp {test} h->max)\n        hp = h->max;\n    h->hp = hp;\n}" : "    if (h->hp {test} h->max)\n        h->hp = h->max;\n}"),
      asm: p => p.form.startsWith("int")
        ? [["8b 4c 24 04", "mov ecx, dword ptr [esp+4]"], ["8b 01", "mov eax, dword ptr [ecx]"], ["03 44 24 08", "add eax, dword ptr [esp+8]"],
          ["8b 51 04", "mov edx, dword ptr [ecx+4]"], ["3b c2", "cmp eax, edx"], p.test === ">" ? ["7e 03", "jle 0x14"] : ["7c 03", "jl 0x14"],
          ["89 11", "mov dword ptr [ecx], edx"], RET, ["89 01", "mov dword ptr [ecx], eax"], RET]
        : [["8b 44 24 04", "mov eax, dword ptr [esp+4]"], ["8b 4c 24 08", "mov ecx, dword ptr [esp+8]"], ["01 08", "add dword ptr [eax], ecx"],
          ["8b 10", "mov edx, dword ptr [eax]"], ["8b 48 04", "mov ecx, dword ptr [eax+4]"], ["3b d1", "cmp edx, ecx"],
          p.test === ">" ? ["7e 02", "jle 0x15"] : ["7c 02", "jl 0x15"], ["89 08", "mov dword ptr [eax], ecx"], RET],
      hint: "Does the target write to memory before or after it compares?",
      lesson: "With a variable of its own the value stays in a register until it is final, so memory is written once, at the end. Names of variables are gone from the machine code, but whether there was one often still shows.",
    },
  ];

  const same = (a, b) => a[0] === b[0] && a[1] === b[1];
  // which rows of each listing are part of their longest common subsequence
  function common(a, b) {
    const len = Array.from({ length: a.length + 1 }, () => new Array(b.length + 1).fill(0));
    for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--)
      len[i][j] = same(a[i], b[j]) ? len[i + 1][j + 1] + 1 : Math.max(len[i + 1][j], len[i][j + 1]);
    const inA = new Set(), inB = new Set();
    for (let i = 0, j = 0; i < a.length && j < b.length;) {
      if (same(a[i], b[j])) { inA.add(i++); inB.add(j++); }
      else if (len[i + 1][j] >= len[i][j + 1]) i++;
      else j++;
    }
    return [inA, inB];
  }
  // a row every choice gives, at the same place from the top or from the bottom
  const fixed = (rows, i, all) => {
    const is = r => r && same(r, rows[i]);
    return all.every(v => is(v[i])) || all.every(v => is(v.at(i - rows.length)));
  };
  // matched: the rows that are also in the other listing
  const listing = (rows, matched, all) => rows.map(([bytes, text], i) => {
    const [cls, tick, label] = fixed(rows, i, all) ? ["", "", ""]
      : matched.has(i) ? ["same", "✓", "same: "] : ["differs", "✗", "different: "];
    return `<li class="${cls}"><span class="tick" aria-hidden="true">${tick}</span><span class="sr">${label}</span>` +
      `<code class="bytes">${bytes}</code><code>${esc(text)}</code></li>`;
  }).join("");

  // what every combination of a level's words compiles to
  for (const l of LEVELS) l.all = Object.entries(l.slots)
    .reduce((picked, [key, [, options]]) => picked.flatMap(p => options.map(v => ({ ...p, [key]: v }))), [{}])
    .map(l.asm);

  const picks = LEVELS.map(l => ({ ...l.start }));
  const solved = new Set();
  let level = 0;

  function draw() {
    const L = LEVELS[level], target = L.asm(L.target), yours = L.asm(picks[level]);
    const [inT, inY] = common(target, yours);
    const lines = Math.max(target.length, yours.length), match = inT.size === lines;
    if (match) solved.add(level);
    $("#levels").querySelectorAll("button").forEach((b, i) => {
      b.setAttribute("aria-pressed", i === level);
      b.classList.toggle("done", solved.has(i));
    });
    $("#target").innerHTML = listing(target, inT, L.all);
    $("#yours").innerHTML = listing(yours, inY, L.all);
    $("#verdict").className = match ? "matched" : "";
    $("#verdict").innerHTML = !match
      ? `<p class="state">✗ ${inT.size} of ${lines} lines match</p><p>${esc(L.hint)}</p>`
      : `<p class="state">✓ Matched</p><p>${esc(L.lesson)}</p>` + (solved.size < LEVELS.length
        ? '<button type="button" class="btn" id="next-level">Next puzzle →</button>'
        : '<p><b>All solved.</b> That is the whole job, one function at a time.</p>');
  }

  // the source, with a select where each word can be changed
  function open(i) {
    level = i;
    const L = LEVELS[i];
    $("#src").innerHTML = esc(typeof L.src === "function" ? L.src(picks[i]) : L.src).replace(/\{(\w+)\}/g, (_, key) => {
      const [label, options] = L.slots[key];
      return `<select data-k="${key}" aria-label="${label}">` +
        options.map(v => `<option${v === picks[i][key] ? " selected" : ""}>${esc(v)}</option>`).join("") + "</select>";
    });
    draw();
  }

  $("#levels").innerHTML = LEVELS.map((l, i) => `<button type="button" data-i="${i}">${i + 1}. ${l.tab}</button>`).join("");
  $("#src").addEventListener("change", e => {
    const { k } = e.target.dataset;
    picks[level][k] = e.target.value;
    open(level); // the choice can change the lines around it
    $(`#src [data-k="${k}"]`).focus({ preventScroll: true });
  });
  $("#demo").addEventListener("click", e => {
    const b = e.target.closest("button");
    if (!b) return;
    if (b.dataset.i) open(+b.dataset.i);
    else if (b.id === "next-level") { // the first one still unsolved, after this one if there is one
      const order = LEVELS.map((_, i) => (level + 1 + i) % LEVELS.length);
      open(order.find(i => !solved.has(i)));
      $("#src select").focus({ preventScroll: true });
    }
  });
  open(0);

  // --- from the game to our source -----------------------------------------------------
  const rows = name => COMPILERS[name].trim().split("\n").map(row => row.split("|"));
  const pieces = ["int total = 0", "int i = 0", "i < count", "i++", "total += studs[i]", "return total"];
  const madeFrom = [2, 0, 1, 2, 2, 4, 4, 4, 3, 2, 2, 4, 5]; // the piece behind every instruction
  const windows = rows("Visual C++ 2005");
  const cell = column => windows.map((row, i) => `<li data-p="${madeFrom[i]}"><code>${row[column]}</code></li>`).join("");
  $("#bytes").innerHTML = cell(0);
  $("#readable").innerHTML = cell(1);
  $("#written").innerHTML = pieces.reduce((html, piece, i) => html.replace(esc(piece), `<span data-p="${i}" tabindex="0">${esc(piece)}</span>`), esc(SOURCE));
  const point = event => {
    const piece = event.target.closest("[data-p]")?.dataset.p;
    $("#pipeline").classList.toggle("pointed", piece !== undefined);
    $("#pipeline").querySelectorAll("[data-p]").forEach(el => el.classList.toggle("on", el.dataset.p === piece));
  };
  for (const type of ["pointerover", "focusin", "click"]) $("#pipeline").addEventListener(type, point);
  $("#pipeline").addEventListener("pointerleave", point);

  // --- one function, several compilers -------------------------------------------------
  const names = Object.keys(COMPILERS), size = name => rows(name).reduce((sum, [bytes]) => sum + bytes.split(" ").length, 0);
  const largest = Math.max(...names.map(size));
  const windowsIcon = document.querySelector('.menu a[href$="saga-pc/"] .icons').innerHTML, androidIcon = document.querySelector('.menu a[href$="/saga/"] .icons').innerHTML;
  $("#shared").textContent = SOURCE;
  $("#choices").innerHTML = names.map(name => `<button type="button" data-name="${name}">${name.startsWith("GCC") ? androidIcon : windowsIcon}<b>${name}</b>` +
    `<span class="size"><u style="width: ${100 * size(name) / largest}%"></u></span><small>${size(name)} bytes</small></button>`).join("");
  const choose = name => {
    $("#choices").querySelectorAll("button").forEach(button => button.setAttribute("aria-pressed", button.dataset.name === name));
    $("#result").innerHTML = rows(name).map(([bytes, text]) => `<li><code class="bytes">${bytes}</code><code>${esc(text)}</code></li>`).join("");
    $("#result").scrollTop = 0;
  };
  $("#choices").addEventListener("click", event => {
    const button = event.target.closest("button");
    if (button) choose(button.dataset.name);
  });
  choose(names[0]);
})();
