"""The artwork behind the headings. All of it is generated here, the same in every build."""

from __future__ import annotations

import random
from math import hypot

# Half a stud's width and depth on screen, and the height of one brick
WIDE, DEEP, HIGH = 10, 5, 13


def _shade(color, factor):
    """Lighter for a factor above 1, darker below."""
    channels = [int(color[n:n + 2], 16) for n in (1, 3, 5)]
    if factor > 1:
        channels = [value + (255 - value) * (factor - 1) for value in channels]
    else:
        channels = [value * factor for value in channels]
    return "#" + "".join(f"{round(value):02x}" for value in channels)


def _build(model, rng):
    """Draw bricks seen from above a corner. `model` maps (x, y, z) to a color."""
    def point(x, y, z):
        return f"{(x - y) * WIDE:g} {(x + y) * DEEP - z * HIGH:g}"

    def run(cell, step):
        """The bricks of a wall: cells of one color, joined to at most three studs, each course offset."""
        x, y, z = cell
        along = x if step[0] else y
        color, length = model[cell], 1
        while (along + length + 2 * z) % 3 and model.get((x + step[0] * length, y + step[1] * length, z)) == color \
                and (x + step[0] * length + step[1], y + step[1] * length + step[0], z) not in model:
            length += 1
        return length

    shapes, done = [], set()
    for x, y, z in sorted(model, key=lambda c: (c[2], c[0] + c[1], c[0])):
        color = model[x, y, z]
        for side, step, factor in (("y", (1, 0), .8), ("x", (0, 1), .52)):
            front = (x + step[1], y + step[0], z)
            if front in model or (side, x, y, z) in done:
                continue
            length = run((x, y, z), step)
            done.update((side, x + step[0] * n, y + step[1] * n, z) for n in range(length))
            a, b = (x + step[1], y + step[0]), (x + step[1] + step[0] * length, y + step[0] + step[1] * length)
            shapes.append(f'<path d="M{point(*a, z)}L{point(*b, z)} {point(*b, z + 1)} {point(*a, z + 1)}z" fill="{_shade(color, factor * rng.uniform(.93, 1.05))}"/>')
        if (x, y, z + 1) not in model:
            shapes.append(f'<path d="M{point(x, y, z + 1)}L{point(x + 1, y, z + 1)} {point(x + 1, y + 1, z + 1)} {point(x, y + 1, z + 1)}z" fill="{_shade(color, 1.12)}" stroke="none"/>')
            left, top = point(x + .5, y + .5, z + 1).split()
            shapes.append(f'<use href="#stud" x="{left}" y="{top}" fill="{_shade(color, 1.22)}"/>')
    return "".join(shapes)


def _planet(rng):
    bands = ("#2f6fd0", "#62b4ff", "#3f86e0", "#d9e6f7", "#62b4ff", "#2f6fd0", "#8cc8ff")
    model = {}
    for x in range(-12, 13):
        for y in range(-12, 13):
            if 9.4 < hypot(x, y) < 12.4:
                model[x, y, 0] = "#e8b42b" if hypot(x, y) < 11 else "#c9d0da"
            for z in range(-6, 7):
                if hypot(x, y, z * 1.12) < 6.9:
                    model[x, y, z] = bands[(z + 6) // 2]
    return _build(model, rng)


def _towers(rng):
    model = {(x, y, 0): "#39425a" for x in range(13) for y in range(13)}
    for x0, y0, wide, deep, high, color in ((0, 0, 5, 5, 17, "#2b3350"), (6, 0, 6, 4, 11, "#46527a"), (0, 6, 4, 6, 12, "#3a4568"),
                                            (5, 5, 3, 3, 7, "#5a678f"), (9, 5, 3, 4, 7, "#2b3350"), (5, 9, 3, 3, 4, "#46527a"), (9, 10, 3, 2, 2, "#5a678f")):
        for x in range(x0, x0 + wide):
            for y in range(y0, y0 + deep):
                for z in range(1, high + 1):
                    window = z % 2 == 0 and z < high and (x + y - x0 - y0) % 2 and rng.random() < .62
                    model[x, y, z] = "#ffd21f" if window else color
    for z in range(18, 22):
        inset = 1 if z < 20 else 2
        for x in range(inset, 5 - inset):
            for y in range(inset, 5 - inset):
                model[x, y, z] = "#46527a"
    return _build(model, rng)


def _temple(rng):
    model = {}
    for x in range(17):
        for y in range(17):
            model[x, y, 0] = "#2f8f56" if rng.random() < .8 else "#3fae6a"
    for level in range(5):
        for z in (1 + level * 2, 2 + level * 2):
            for x in range(2 + level, 14 - level):
                for y in range(2 + level, 14 - level):
                    model[x, y, z] = "#e0a45c" if z % 2 else "#c98545"
    for step in range(10):  # the stairs up both visible sides
        for across in (7, 8):
            for z in range(1, 11 - step):
                along = 9 + step // 2 + step % 2 if step else 9
                model.setdefault((along, across, z), "#f3d3a0")
                model.setdefault((across, along, z), "#f3d3a0")
    for x in range(7, 9):
        for y in range(7, 9):
            model[x, y, 11] = model[x, y, 12] = "#ffcf33"
    for x, y, high in ((15, 1, 4), (1, 15, 5), (15, 15, 3), (16, 11, 2), (11, 16, 2)):
        for z in range(1, high):
            model[x, y, z] = "#7a4a28"
        for dx, dy, dz in ((0, 0, 1), (0, 0, 0), (1, 0, 0), (-1, 0, 0), (0, 1, 0), (0, -1, 0)):
            model.setdefault((x + dx, y + dy, high + dz), "#43c47a")
    return _build(model, rng)


def _loose(color, wide, deep, rng):
    return _build({(x, y, 0): color for x in range(wide) for y in range(deep)}, rng)


def worlds(rng):
    """The front page: a small brick-built world for each game, with a few bricks still in the air."""
    parts = [
        f'<g transform="translate({x} {y}) scale({scale})"><g class="float" style="--time:{time}s">{drawing}</g></g>'
        for x, y, scale, time, drawing in (
            (560, 190, 1, 9, _planet(rng)), (780, 420, 1, 11, _towers(rng)), (330, 400, 1, 10, _temple(rng)),
            (300, 210, 1.1, 7, _loose("#e5322d", 4, 2, rng)), (820, 90, 1, 8, _loose("#ffd21f", 2, 3, rng)),
            (560, 505, 1.1, 6, _loose("#b9a1ff", 2, 4, rng)),
            (905, 250, .8, 7, _loose("#e8883a", 1, 3, rng)),
        )
    ]
    stud = ('<symbol id="stud" overflow="visible"><path d="M-4.2 0v-2.6h8.4v2.6a4.2 2.1 0 0 1-8.4 0z"/>'
            '<path d="M-4.2 0v-2.6h8.4v2.6a4.2 2.1 0 0 1-8.4 0z" fill="#0004"/><ellipse cy="-2.6" rx="4.2" ry="2.1"/></symbol>')
    return f'<svg class="worlds" viewBox="150 20 800 590" stroke="#0003" stroke-width=".6" stroke-linejoin="round">{stud}{"".join(parts)}</svg>'


def space(rng):
    """Stars, a planet and a few studs."""
    stars = "".join(
        f'<circle cx="{rng.random() * 1600:.0f}" cy="{rng.random() * 800:.0f}"'
        f' r="{rng.choice((.6, .8, 1, 1.6))}" fill-opacity="{rng.uniform(.25, .95):.2f}"/>'
        for _ in range(240)
    )
    studs = "".join(
        f'<i class="stud" style="left:{left}%;top:{top}%;--size:{size}px;--c:{color};--time:{time}s"></i>'
        for left, top, size, color, time in (
            (62, 16, 30, "#c9d0da", 9), (76, 34, 46, "#f0b929", 12),
            (91, 12, 26, "#4c8dff", 10), (55, 62, 20, "#f0b929", 8), (95, 52, 34, "#c9d0da", 14),
        )
    )
    return f'<svg viewBox="0 0 1600 800" preserveAspectRatio="xMidYMid slice"><g fill="#fff">{stars}</g></svg><div class="planet"></div>{studs}'


def city(rng):
    """Rooftops at night in two rows, a third of the windows lit."""
    def row(color, low, high, windows):
        towers, lit = [], []
        x = -20
        while x < 1620:
            width, height = rng.randint(54, 120), rng.randint(low, high)
            top = 800 - height
            roof = rng.choice((f"M{x} {top}h{width}v{height}h-{width}z",
                               f"M{x} {top}l{width // 2} -{width // 2}l{width - width // 2} {width // 2}v{height}h-{width}z",
                               f"M{x} {top}h{width // 3}v-26h{width // 3}v26h{width - 2 * (width // 3)}v{height}h-{width}z"))
            towers.append(roof)
            if windows:
                lit += [f"M{wx} {wy}h5v8h-5z" for wx in range(x + 10, x + width - 12, 13)
                        for wy in range(top + 14, 790, 18) if rng.random() < .3]
            x += width + rng.choice((0, 0, 14))
        return f'<path fill="{color}" d="{"".join(towers)}"/>' + (f'<path class="lit" d="{"".join(lit)}"/>' if lit else "")

    stars = "".join(f'<circle cx="{rng.random() * 1600:.0f}" cy="{rng.random() ** 1.4 * 520:.0f}" r=".9" fill-opacity="{rng.uniform(.2, .8):.2f}"/>'
                    for _ in range(120))
    return ('<svg viewBox="0 0 1600 800" preserveAspectRatio="xMidYMax slice">'
            f'<g fill="#fff">{stars}</g><circle class="moon" cx="1330" cy="300" r="74"/>'
            f'{row("#131b40", 250, 430, False)}{row("#080d22", 110, 270, True)}</svg>')


SCENES = {"space": space, "city": city, "worlds": worlds}


def render_scene(name):
    return f'<div class="scene {name}" aria-hidden="true">{SCENES[name](random.Random(1977))}</div>'
