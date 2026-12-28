// Silhouettes for the scenes, as SVG. Whatever flies faces right, whatever walks faces left, and stands on the foot of its box.
const box = (w, h, body, cls = "") => ({ w, h, svg: `<svg class="${cls}" viewBox="0 0 ${w} ${h}">${body}</svg>` });
const path = (d, more = "") => `<path d="${d}" ${more}/>`;
const line = (d, wide, more = "") => `<path d="${d}" fill="none" stroke="currentColor" stroke-width="${wide}" ${more}/>`;
const disc = (x, y, r, more = "") => `<circle cx="${x}" cy="${y}" r="${r}" ${more}/>`;
const rect = (x, y, w, h, more = "") => `<rect x="${x}" y="${y}" width="${w}" height="${h}" ${more}/>`;

export const freighter = () => box(190, 54, path("M6 32C12 21 44 13 84 13C112 13 132 17 144 23L180 26L186 32L150 33V35L186 36L180 42L144 41C130 46 112 49 84 49C44 49 12 43 6 32Z") // a flat disc with a fork in front
  + path("M58 14L66 8H98L106 15Z") + disc(82, 6, 5) + `<path class="cut" d="M14 32H146M50 17L56 46M110 16L104 47" fill="none" stroke-width="1.4"/>` + path("M118 20L132 22L138 26H122Z", 'class="eye"') + rect(4, 29, 5, 6, 'class="lit"'));

export const crawler = () => box(300, 128, path("M6 12L22 6L220 18L286 34L292 44V96L34 98Z") + path("M60 6L66 0H108L112 10Z") // a rolling fortress
  + [44, 108, 172, 236].map(x => path(`M${x} 94h48l6 12v12l-7 8h-46l-7-8v-12Z`)).join("")
  + `<path class="cut" d="M18 34L290 52M26 62L292 72M80 10L92 96M150 14L156 96M220 20L222 96" fill="none" stroke-width="1.8"/>`
  + [[26, 20], [38, 20.6], [50, 21.2], [62, 21.8], [30, 44], [42, 44.6], [118, 40], [196, 60], [206, 60], [250, 58]].map(([x, y]) => rect(x, y, 6, 3.4, 'class="lit"')).join(""));

export const skimmer = () => box(150, 48, path("M8 30Q14 24 40 24L58 24L66 26H78L84 24Q122 24 144 34Q132 41 96 42H24Q10 40 8 30Z") // hovers a little above the ground
  + path("M4 14h34l5 4l-5 4H4Z") + path("M18 20h8v8h-8Z") + path("M2 30h26l4 4l-4 4H2Z") + line("M82 25L92 14", 2)
  + disc(66, 14, 4.6) + path("M59 28Q59 19 66 19Q73 19 73 28Z") + disc(53, 15, 4.2) + path("M47 28Q47 20 53 20Q59 20 59 28Z"));

export const vaporator = () => box(40, 150, rect(18, 20, 4, 130) + rect(19.2, 0, 1.6, 24) + path("M13 150V112L16 106H24L27 112V150Z") + rect(12, 92, 16, 9, 'rx="2"') + rect(13, 78, 14, 9, 'rx="2"')
  + rect(14, 64, 12, 9, 'rx="2"') + rect(8, 46, 24, 3) + rect(6, 40, 3, 15) + rect(31, 40, 3, 15) + rect(12, 30, 16, 2.4));

export const pilgrim = () => box(30, 56, path("M15 2C20 2 22 7 21 12L25 22L26 54H5L7 22L9 13C8 7 10 2 15 2Z") + line("M26 14V56", 1.4) + line("M22 24L27 28", 3)); // a robe and a staff
export const butler = () => box(20, 54, disc(10, 6, 4.4) + path("M5 12H15L14 28H6Z") + line("M7 28L6.5 53M13 28L13.5 53", 3.4) + line("M4.5 13L2.5 23L8 27M15.500 13L17.5 23L13 27", 2.2));
export const barrel = () => box(26, 34, path("M5 14A8 9 0 0 1 21 14V27H5Z") + path("M1.500 13H5V29L6 34H0L1 29ZM21 13H24.500V29L26 34H20L21 29Z") + disc(15, 10, 1.6, 'class="eye"'));

export const dish = () => box(70, 60, path("M22 60L28 38H40L46 60Z") + path("M12 10Q14 40 44 42L50 36Z") + line("M30 26L48 10", 2) + disc(48, 10, 2.6));

/** One arm or leg of the explorer: the lower half hangs in the upper one. */
const limb = (name, x, y, upper, lower, wide, end) => `<g class="${name}" style="transform-origin: ${x}px ${y}px">${line(`M${x} ${y}V${y + upper}`, wide, 'stroke-linecap="round"')}`
  + `<g class="low" style="transform-origin: ${x}px ${y + upper}px">${line(`M${x} ${y + upper}V${y + upper + lower}`, wide * .84, 'stroke-linecap="round"')}${end}</g></g>`;
const boot = path("M20 60h5.500l4 2.600v1.900h-9.500Z");
const coat = path("M17 17Q22 13.500 27 17L28.500 38Q29 43 31 46L14 47Q16.500 40 16 34Z") + path("M12 33h7v8h-7Z") + line("M26 18L15 34", 1.4) // a jacket and a bag
  + path("M19.500 9Q19.500 4.500 23.500 4.500Q28 4.500 28 9L28.500 11.500L27.500 14.500H23V18H20Z") + path("M13 8.600Q18 6.400 19 6.200L20 1.400Q24 -.6 27.500 1.600L28.500 6Q32 6.800 34.500 9.400Q24 6.600 13 8.600Z"); // a face under a wide hat
export const explorer = () => box(46, 64, limb("leg b", 22, 41, 11, 10, 5, boot) + limb("arm b", 22, 19, 9, 9, 3.6, "") + coat + limb("leg a", 22, 41, 11, 10, 5, boot) + limb("arm a", 22, 19, 9, 9, 3.6, ""));
/** The same, hanging by one hand at the top of the box. */
export const swinger = () => box(46, 78, `<g transform="translate(0 14)">${line("M22 19L25 6L23 -12", 3.6, 'stroke-linecap="round" stroke-linejoin="round"')}${coat}${line("M22 19L15 27L20 33", 3.4, 'stroke-linecap="round" stroke-linejoin="round"')}`
  + `${line("M22 41L30 48L24 57", 5, 'stroke-linecap="round" stroke-linejoin="round"')}${line("M21 41L18 52L9 58", 4.8, 'stroke-linecap="round" stroke-linejoin="round"')}</g>`);
export const boulder = () => box(80, 80, path("M40 1L55 4L68 13L77 28L79 42L74 58L63 71L48 78L33 79L18 72L7 60L1 44L3 27L12 13L25 4Z")
  + `<path class="cut" d="M16 24L31 17L44 24M52 14L60 26L55 38M12 48L26 44L34 54L28 66M46 50L62 54L64 64M38 34L48 40" fill="none" stroke-width="2.4"/>`);
export const seaplane = () => box(150, 58, path("M4 12L16 11L24 22L86 17Q104 17 118 24L124 27V33L116 36Q80 40 44 34L12 27Z") + rect(58, 9, 44, 4.600, 'rx="2"') + path("M10 12L2 2H12L22 14Z") // high wings and two floats
  + line("M66 13L74 30M94 13L88 30M70 36L62 50M98 35L104 50", 1.8) + path("M34 49H118Q128 49 134 45Q130 56 118 56H46Q38 55 34 49Z") + path("M92 19h12l8 6h-20Z", 'class="eye"') + rect(124, 28, 4, 4) + `<g class="prop">${rect(127, 12, 1.8, 36, 'rx=".9"')}</g>`);
export const cart = () => box(58, 40, path("M3 8H55L50 31H9Z") + rect(1, 5, 56, 4) + disc(17, 34, 6) + disc(41, 34, 6) + path("M10 6Q14 -1 20 3Q26 -3 32 2Q40 -2 46 6Z") + rect(54, 13, 4, 6, 'class="lit"'));
export const bird = () => box(24, 12, path("M0 3Q7 0 12 7Q17 0 24 3Q17 4 12 10Q7 4 0 3Z"));
export const palm = (lean = 1) => box(120, 170, `<g transform="${lean < 0 ? "translate(120 0) scale(-1 1)" : ""}">${path("M54 170Q52 100 68 50L73 52Q60 104 63 170Z")}`
  + [[-58, 22, -30], [-50, -6, -34], [-22, -34, -30], [20, -36, -30], [46, -8, -32], [50, 26, -26], [14, 40, 4], [-24, 42, 2]].map(([x, y, up]) => path(`M70 52Q${70 + x * .5} ${52 + y * .3 + up} ${70 + x} ${52 + y}Q${70 + x * .46} ${52 + y * .55 + up * .3} 70 57Z`)).join("") + disc(67, 57, 3.400) + disc(73, 58, 3.200) + "</g>");

export const bike = () => box(150, 50, path("M10 28L22 22H62L74 25L142 28.500L148 31L142 33L78 34L60 38H26L12 34Z") + path("M132 22L146 20V40L134 38Z") + path("M2 24h22v4H2ZM2 32h22v4H2Z") + line("M74 26L86 15M78 34L88 42H100", 2) // hovers, with somebody on it
  + path("M40 24Q42 11 56 9L64 15L82 17V20L62 21L58 27L66 33L62 36L50 30Z") + path("M55 9Q55 0 64 0Q72 1 72 8L74 11L64 13Q56 13 55 9Z") + path("M66 6h6v2h-6Z", 'class="eye"'));
export const critter = () => box(36, 46, disc(8, 7, 4.200) + disc(24, 7, 4.200) + disc(16, 14, 10.500) + path("M5 17Q16 30 27 17L30 30Q29 42 24 44H8Q3 42 2 30Z") + path("M5 42h9v4H3ZM18 42h9l2 4H18Z") // small, round and full of fur
  + line("M26 27L33 25", 4, 'stroke-linecap="round"') + line("M33 8V46", 1.6) + path("M33 0L36 9H30Z") + disc(12.500, 13, 1.3, 'class="lit"') + disc(19.500, 13, 1.3, 'class="lit"'));
export const bunker = () => box(260, 92, path("M0 92L26 40H92L104 26H176L190 40H236L260 92Z") + path("M84 40V30H196V40Z") + rect(120, 14, 40, 14) + line("M132 16V0M148 16V5", 1.8) // half in the hill
  + path("M100 92V56L110 48H170L180 56V92Z", 'fill="#000" fill-opacity=".45"') + `<path class="cut" d="M140 50V92M112 62H168M36 44L22 88M224 44L240 88" fill="none" stroke-width="2"/>` + [104, 176].map(x => rect(x - 2, 58, 3, 18, 'class="lit"')).join("") + rect(126, 19, 28, 2.600, 'class="lit"'));

/** A small, broad craft from behind, with its two engines lit. */
export const leaving = () => box(200, 60, path("M2 36L60 27L78 14Q100 6 122 14L140 27L198 36L196 41L142 43L128 50H72L58 43L4 41Z") + path("M84 13L90 5H110L116 13Z") + line("M40 30V18M160 30V18", 3)
  + [70, 130].map(x => disc(x, 36, 9.5, 'fill="#7fe3ff" fill-opacity=".55"') + disc(x, 36, 6, 'fill="#eafcff"')).join(""));
/** A cargo craft on its skids with the ramp down, nose to the left. */
export const hauler = () => box(240, 104, path("M4 58L26 42L62 24L92 18H176L204 26L236 30V66L214 76H64L18 70Z") + path("M150 20L172 2H190L186 28Z") + path("M206 34H240V44H206ZM206 52H240V62H206Z") + line("M74 74L62 100M50 101H78M186 74L196 100M182 101H212", 5)
  + path("M112 74H146L128 103H88Z") + `<path class="cut" d="M96 18V76M160 18V76M20 56H234M108 34H148V74" fill="none" stroke-width="2"/>` + path("M34 41L62 27H78L74 42Z", 'class="lit" fill-opacity=".85"') + rect(116, 60, 24, 14, 'class="lit" fill-opacity=".5"'));
export const crates = () => box(110, 70, rect(4, 34, 44, 36) + rect(52, 40, 34, 30) + rect(16, 6, 34, 26) + path("M90 70V46Q90 42 99 42Q108 42 108 46V70Z") + `<path class="cut" d="M4 46H48M26 34V70M52 52H86M16 18H50M90 54H108" fill="none" stroke-width="2"/>`);
/** Somebody in a thick coat with the hood up. */
export const parka = () => box(32, 62, path("M16 1Q24 1 25 9Q25 14 23 16Q28 19 28.500 27L29 38L25 39L25.500 45H6.500L7 39L3 38L3.500 27Q4 19 9 16Q7 14 7 9Q8 1 16 1Z") + path("M8 44H15L14.500 58L16 62H7L8 57ZM17 44H24L24 57L25 62H16.500L17.500 58Z"));

/** A small truck with a crate on it, from behind. */
export const loader = () => box(120, 150, rect(18, 24, 84, 78) + `<g fill="#4c4726">${rect(22, 28, 76, 70)}</g><path d="M22 28H98V98H22ZM30 90L90 36M22 45H98M22 63H98M22 80H98" fill="none" stroke="#25230f" stroke-width="3.4"/>` + path("M8 102H112V128H8Z")
  + rect(14, 122, 22, 28, 'rx="4"') + rect(84, 122, 22, 28, 'rx="4"') + [18, 94].map(x => rect(x, 108, 9, 7, 'fill="#ff6a4a"')).join(""));

export const sail = () => box(96, 92, path("M6 74Q48 84 90 72L82 86Q48 92 16 86Z") + line("M44 78V6", 2.4) + path("M48 8Q82 34 86 66Q66 62 48 66Z") + path("M40 18Q22 42 12 66Q28 62 40 65Z") // a small boat with an outrigger
  + line("M20 80L12 90M74 80L82 90M4 90H92", 2) + disc(30, 66, 4) + path("M25 71h10l1 10H24Z"));
export const pillar = () => box(44, 92, path("M6 92L10 14L18 4L31 2L37 12L40 92Z") + `<path class="cut" d="M10 20L36 16M9 48L38 50M8 72L39 70M30 4L27 16" fill="none" stroke-width="1.6"/>` // an old stone with a sign on it
  + `<g fill="none" stroke="#ff8a4a" stroke-width="2.2"><circle cx="23" cy="33" r="8"/><path d="M23 25V41M15 33H31M23 54V68M18 60L23 54L28 60"/></g>`);
