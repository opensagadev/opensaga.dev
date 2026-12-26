// Silhouettes for the scenes, as SVG. Whatever flies faces right, whatever walks faces left, and stands on the foot of its box.
const box = (w, h, body, cls = "") => ({ w, h, svg: `<svg class="${cls}" viewBox="0 0 ${w} ${h}">${body}</svg>` });
const path = (d, more = "") => `<path d="${d}" ${more}/>`;
const line = (d, wide, more = "") => `<path d="${d}" fill="none" stroke="currentColor" stroke-width="${wide}" ${more}/>`;
const disc = (x, y, r, more = "") => `<circle cx="${x}" cy="${y}" r="${r}" ${more}/>`;
const rect = (x, y, w, h, more = "") => `<rect x="${x}" y="${y}" width="${w}" height="${h}" ${more}/>`;

/** One leg of the walker: thigh, shin and foot hang in one another, so that each can turn about its joint. */
const leg = (x, name) => `<g class="leg ${name}"><g class="thigh" style="transform-origin: ${x}px 118px">${path(`M${x - 11} 112h22l-3 54h-16Z`)}${disc(x, 118, 13)}`
  + `<g class="shin" style="transform-origin: ${x}px 168px">${disc(x, 168, 11)}${path(`M${x - 7} 168h14l1 50h-16Z`)}${rect(x - 10, 182, 20, 7)}`
  + `<g class="foot" style="transform-origin: ${x}px 220px">${disc(x, 220, 9)}${path(`M${x - 13} 222h26l7 14v6h-40v-6Z`)}</g></g></g></g>`;

export const walker = () => box(300, 244, `<g class="behind">${leg(136, "b")}${leg(226, "d")}</g>`
  + path("M100 60L112 42L122 38H232L252 48L262 66V98L250 112H232L222 124H142L132 112H112L100 100Z") // the hull
  + path("M150 38v-5h54v5Z") + rect(262, 70, 5, 22)
  + path("M104 66L84 68V88L104 94Z") + line("M90 66v24M96 65v27", 2.2) // the neck
  + path("M84 58L70 50L40 53L24 66L18 82L24 92L42 98H70L84 94Z") // the head
  + path("M34 97h26v7h-22Z") + rect(4, 97, 34, 3.4) + rect(8, 103, 32, 3) + rect(44, 72, 16, 9, 'class="cut"') + rect(8, 78, 26, 3)
  + path("M27 68L39 58L41 62L30 71Z", 'class="eye"')
  + `<path class="cut" d="M118 62H246M118 84H252M150 42V108M186 42V108M220 46V108" fill="none" stroke-width="1.6"/>`
  + leg(118, "a") + leg(208, "c"), "walker");

export const speeder = () => box(128, 40, path("M6 22L14 13L40 11L50 5L66 5L78 12L110 21L118 26L112 29L70 32L14 32L6 28Z")
  + line("M74 29.5H126M74 26H116", 1.8) + rect(0, 16, 12, 4) + rect(2, 25, 10, 5) + path("M54 7.5h11l8 5h-21Z", 'class="eye"'));

export const fighter = () => box(170, 84, path("M168 45L150 40L104 35L94 28L76 27L68 33L26 33L22 38V50L28 54H70L108 52L150 49Z") // four wings, drawn open
  + path("M26 34L20 8L52 8L66 34Z") + line("M18 8H88", 3) + line("M84 8H104", 1.4)
  + path("M26 53L20 76H50L66 53Z") + line("M18 76H88", 3) + line("M84 76H104", 1.4)
  + rect(10, 26, 34, 9, 'rx="3"') + rect(10, 51, 34, 9, 'rx="3"') + disc(66, 29, 5) + path("M80 30h12l8 6h-22Z", 'class="eye"'));

export const hunter = () => box(96, 100, path("M8 30L20 4L34 4V96L20 96L8 70Z") + path("M66 6L78 6L88 32V68L78 94H66Z") // two panels and a ball
  + path("M30 44H70V56H30Z") + disc(50, 50, 16)
  + `<path class="cut" d="M10 50H33M20 5V95M67 50H87M77 7V93" fill="none" stroke-width="1.8"/>` + `<circle class="cut" cx="53" cy="50" r="8" fill="none" stroke-width="1.6"/>`);

export const freighter = () => box(190, 62, path("M8 34C12 22 44 14 84 14C112 14 132 18 142 24L178 26L184 33L148 34.5V36.500L184 38L178 44L142 44C130 49 112 52 84 52C44 52 12 46 8 34Z")
  + path("M62 14L70 9H98L106 15Z") + disc(84, 7, 5) + rect(80, 6, 8, 5) + path("M64 52L72 56H96L104 51Z")
  + path("M96 45L132 50L146 48L150 53L142 58L128 57L92 50Z") + `<path class="cut" d="M18 34H144M50 18L56 48M110 17L104 50" fill="none" stroke-width="1.4"/>`);

export const cruiser = () => box(420, 140, path("M416 88L196 60V53L172 51V42L148 39V26H136V14H78V26H66V41L46 44V60L12 66L4 76V104L14 116L150 122Z") // a wedge with a bridge
  + disc(86, 9, 7) + disc(128, 9, 7) + path("M50 116H140L128 130H62Z")
  + `<path class="cut" d="M6 92L416 89M196 64L20 72M172 55L46 58" fill="none" stroke-width="2"/>`
  + Array.from({ length: 34 }, (_, n) => rect(24 + n * 7.7 + n % 3, 76 + (n * 7) % 12 + n * .2, 2, 1.5, 'class="lit"')).join(""));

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

export const trooper = (way = 1) => box(26, 30, `<g transform="${way < 0 ? "translate(26 0) scale(-1 1)" : ""}">${disc(9, 4.4, 3.4)}${path("M5 8H12L12 19H5Z")}${line("M7 18L4 30M10 18L14 23L13 30", 2.8)}${line("M8 11L17 12", 2.4)}${line("M12 11.5H26", 1.5)}</g>`);
export const cannon = () => box(110, 100, path("M24 100L30 62H62L68 100Z") + path("M20 62Q20 36 46 36Q72 36 72 62Z") + rect(66, 46, 40, 4) + rect(66, 53, 34, 3) + rect(38, 28, 3, 10) + rect(32, 74, 6, 4, 'class="lit"') + rect(42, 74, 6, 4, 'class="lit"'));
export const dish = () => box(70, 60, path("M22 60L28 38H40L46 60Z") + path("M12 10Q14 40 44 42L50 36Z") + line("M30 26L48 10", 2) + disc(48, 10, 2.6));
export const globe = () => box(150, 130, path("M20 130L34 92H116L130 130Z") + disc(75, 62, 50) + path("M96 26L128 6L138 20L112 44Z") + `<path class="cut" d="M27 54H123M27 72H123M75 12V112" fill="none" stroke-width="1.8"/>` + [48, 62, 88, 102].map(x => rect(x, 108, 6, 5, 'class="lit"')).join(""));
