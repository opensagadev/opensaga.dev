"""Renders the brick-built worlds of the site: python worlds.py [name…] [--draft] [--still] [--out DIRECTORY]

Needs `pip install bpy pillow` (Blender as a Python module). The pictures are committed in site/shared/worlds/,
so the site itself builds without Blender.
"""

from __future__ import annotations

import argparse
import json
import sys
from math import atan2, ceil, cos, degrees, hypot, pi, radians, sin
from pathlib import Path

import bpy
import numpy as np
from mathutils import Euler, Matrix, Vector
from PIL import Image, ImageFilter

sys.path.insert(0, str(Path(__file__).parent))
from bricks import Build, Camera, stage

STONE = ("sand", "sand", "sand", "darksand", "clay")
JUNGLE = ("green", "green", "darkgreen", "lime")


def base(build, size, color, edge="dark"):
    """A plate with a smooth dark rim."""
    build.layer({(x, y): edge for x in range(-1, size + 1) for y in range(-1, size + 1)}, -4, 3, studs=False)
    rim = {(x, y): edge for x in range(-1, size + 1) for y in range(-1, size + 1) if not (0 <= x < size and 0 <= y < size)}
    build.layer(rim, -1, 1, studs=False)
    build.box(0, 0, size, size, -1, color, 1)


def palm(build, x, y, z, high):
    rng = build.rng
    for n in range(high):
        build.add(("round", .34, .46, 3, False), "brown", (x + .5 + n * .06, y + .5, z + n * 3))
    build.cover(x, y, z)
    for n in range(8):
        build.add(("leaf", 2.7 if n % 2 else 2.2), JUNGLE, (x + .5 + high * .06, y + .5, z + high * 3 - .1 + n % 2 * .3),
                  (0, -10 if n % 2 else 12, n * 45 + rng.uniform(-9, 9)))


def temple():
    """A stepped pyramid in the jungle."""
    build = Build(3)
    rng, size = build.rng, 22
    base(build, size, "green")
    pond = {(x, y) for x in range(size) for y in range(size) if hypot(x - 3.5, y - 1) < 3.4 and y < 4}
    for x, y in pond:
        build.add(("round", .49, .49, 1, False), "water", (x + .5, y + .5, 0))
        build.cover(x, y, 0)
    first, levels, middle = 4, 6, 11
    for level in range(levels):
        low, wide = first + level, 14 - 2 * level
        for course in range(2):
            build.box(low, low, wide, wide, level * 6 + course * 3, STONE)
    # the stairs up both sides that show, with a wall left and right
    for level in range(levels):
        z, out = level * 6, first - 1 + level
        for third in range(3):
            deep = 2 - third / 3
            build.add(("brick", 2, deep, 2, ()), "sand", (middle - 1, out + third / 3, z + third * 2))
            build.add(("brick", deep, 2, 2, ()), "sand", (out + third / 3, middle - 1, z + third * 2))
        for wall in (middle - 2, middle + 1):
            build.brick(wall, out, z, 1, 2, "clay", 6)
            build.brick(out, wall, z, 2, 1, "clay", 6)
    # the shrine on top
    top, a = levels * 6, first + levels
    for course in range(2):
        cells = {(a - 1 + x, a - 1 + y): STONE for x in range(4) for y in range(4)}
        for door in ((1, 0), (2, 0), (1, 1), (2, 1), (0, 1), (0, 2)):  # open towards both stairs
            del cells[a - 1 + door[0], a - 1 + door[1]]
        build.layer(cells, top + course * 3)
    build.box(a - 1, a - 1, 4, 4, top + 6, "clay", 1)
    build.box(a, a, 2, 2, top + 7, "clay", 3, studs=False)
    build.add(("round", .75, .5, 2, False), "gold", (a + 1, a + 1, top + 10))
    build.add(("ball", .62), "gold", (a + 1, a + 1, top + 13.2))
    # what the jungle took back
    for _ in range(95):
        level = rng.choice((0, 0, 1, 1, 2, 3, 4))
        along, low = rng.randrange(first + level, 18 - level), first + level
        x, y = (along, low) if rng.random() < .5 else (low, along)
        if (x, y, level * 6 + 6) in build.taken or abs(along - middle + .5) < 2.6:
            continue
        build.add(("round", .47, .47, 1, True), JUNGLE, (x + .5, y + .5, level * 6 + 6))
        build.cover(x, y, level * 6 + 6)
        if rng.random() < .6:  # hanging down the front
            for n in range(rng.randint(1, 5)):
                spot = (x + .5, y - .12) if y == low else (x - .12, y + .5)
                build.add(("round", .3, .36, 1, False), JUNGLE, (*spot, level * 6 + 5 - n))
    for x, y, high in ((1, 8, 5), (18, 3, 6), (20, 7, 4), (2, 16, 6), (21, 1, 3), (19, 18, 7), (1, 20, 5)):
        palm(build, x, y, 0, high)
    for _ in range(150):
        x, y = rng.randrange(size), rng.randrange(size)
        if (x, y, 0) in build.taken or abs(x - middle + .5) < 2 or abs(y - middle + .5) < 2:
            continue
        build.add(("round", .47, .47, 1, True), JUNGLE, (x + .5, y + .5, 0))
        build.cover(x, y, 0)
    build.finish()
    return build


def tower(build, x, y, w, d, courses, color, trim, z=0, lit=.55, pier=None):
    """A building with windows in every other course."""
    rng = build.rng
    for n in range(courses):
        cells = {}
        for i in range(w):
            for j in range(d):
                edge = i in (0, w - 1) or j in (0, d - 1)
                corner = i in (0, w - 1) and j in (0, d - 1)
                along = i if j in (0, d - 1) else j
                cells[x + i, y + j] = trim if corner or n == courses - 1 else pier if pier and edge and along % 2 == 0 else color
                if edge and not corner and n % 2 == 1 and n < courses - 1 and along % 2 == 1:
                    cells[x + i, y + j] = "window" if rng.random() < lit else "night"
        build.layer(cells, z + n * 3)
    return z + courses * 3


def metropolis():
    """A city at night."""
    build = Build(8)
    size = 22
    base(build, size, "grey")
    for x in range(size):  # smooth streets
        for y in range(size):
            if x in (0, 1, 10, 11, 20, 21) or y in (0, 1, 10, 11, 20, 21):
                build.taken.add((x, y, 0))
    roads = {(x, y): "dark" for x in range(size) for y in range(size) if x in (0, 1, 10, 11, 20, 21) or y in (0, 1, 10, 11, 20, 21)}
    build.layer(roads, 0, 1, studs=False)
    # the tall one, set back twice, with a pinnacle on every corner
    z = tower(build, 12, 12, 8, 8, 11, "navy", "steel", pier="steel")
    for x, y in ((12, 12), (19, 12), (12, 19), (19, 19)):
        build.add(("round", .45, .45, 3, False), "steel", (x + .5, y + .5, z))
        build.add(("round", .45, .08, 5, False), "steel", (x + .5, y + .5, z + 3))
        build.cover(x, y, z)
    z = tower(build, 13, 13, 6, 6, 5, "navy", "steel", z, pier="steel")
    z = tower(build, 14, 14, 4, 4, 3, "navy", "steel", z, lit=.8)
    for towards, x, y in ((0, 14, 14), (180, 14, 17)):
        build.slope(x, y, z, 4, 1, towards, "steel", 4)
    build.box(14, 15, 4, 2, z, "steel", 3)
    build.add(("round", .8, .5, 4, False), "steel", (16, 16, z + 3))
    build.add(("round", .3, .05, 14, False), "light", (16, 16, z + 7))
    build.cover(15, 15, z + 3, 2, 2)
    # a broad one with a stepped crown
    z = tower(build, 2, 12, 8, 7, 8, "light", "steel")
    z = tower(build, 3, 13, 6, 5, 3, "light", "steel", z)
    build.box(4, 14, 4, 3, z, "steel", 3)
    build.add(("round", .12, .06, 12, False), "light", (5.5, 15.5, z + 3))
    # brick houses in front
    z = tower(build, 13, 3, 6, 6, 6, "darkred", "brown", lit=.5)
    build.box(12, 2, 8, 8, 0, "grey", 1)
    build.add(("round", .12, .12, 3, False), "brown", (15.2, 5.2, z)), build.add(("round", .12, .12, 3, False), "brown", (16.8, 5.2, z))
    build.add(("round", .12, .12, 3, False), "brown", (15.2, 6.8, z)), build.add(("round", .12, .12, 3, False), "brown", (16.8, 6.8, z))
    build.add(("round", 1.2, 1.2, 6, False), "clay", (16, 6, z + 3))
    build.add(("round", 1.3, .1, 4, False), "dark", (16, 6, z + 9))
    z = tower(build, 2, 2, 5, 7, 4, "clay", "brown", lit=.8)
    build.slope(2, 2, z, 7, 2, 270, "dark", 3)
    build.slope(5, 2, z, 7, 2, 90, "dark", 3)
    build.box(4, 2, 1, 7, z, "dark", 3)
    z = tower(build, 7, 4, 3, 4, 3, "darksand", "brown", lit=.8)
    for x, y, along, color in ((10.1, 6, 1, "yellow"), (11.05, 15, 1, "red"), (.1, 14, 1, "white"), (1.05, 17.5, 1, "yellow")):
        w, d = (.84, 2) if along else (2, .84)
        build.add(("brick", w, d, 1.2, ()), color, (x, y, 1.35))
        build.add(("brick", *((.7, 1) if along else (1, .7)), 1, ()), "night", (x + (.07 if along else .55), y + (.55 if along else .07), 2.5))
        for end in (0, 1):
            build.add(("round", .13, .13, .5, False), "lamp" if end == 0 else "red",
                      (x + .42, y + .05 + end * 1.9, 1.9) if along else (x + .05 + end * 1.9, y + .42, 1.9), (90, 0, 0) if along else (0, 90, 0))
    for x, y in ((9.6, 2.3), (2.3, 9.5), (12.3, 2.3), (12.3, 9.4), (19.6, 9.4), (.4, 12.6)):
        build.add(("round", .1, .07, 8, False), "black", (x, y, 1))
        build.add(("ball", .22), "lamp", (x, y, 9.4))
    build.finish()
    return build


def station():
    """The moon that is no moon: a hollow ball of plates with a trench and a dish."""
    build = Build(12)
    radius, layers = 15, 38
    dish, deep = Vector((-.36, -.74, .62)).normalized() * radius * 1.13, radius * .42
    patches = [(build.rng.uniform(-1, 1), build.rng.uniform(-1, 1), build.rng.uniform(-1, 1), build.rng.uniform(.1, .22)) for _ in range(60)]
    for n in range(-layers, layers):
        cells, high = {}, (n + .5) * .4
        outer = radius - 1.2 if n in (-1, 0) else radius
        for x in range(-16, 16):
            for y in range(-16, 16):
                spot = Vector((x + .5, y + .5, high))
                if not outer - 4 < spot.length <= outer and not (dish - spot).length < deep + 4 or spot.length > outer:
                    continue
                if (dish - spot).length < deep:
                    continue
                color = ("light", "light", "light", "pale")
                if (dish - spot).length < deep + 1.1:
                    color = "dark" if spot.length > radius - 1.3 else "silver"
                elif n in (-1, 0):
                    color = "dark"
                elif any((spot / radius - Vector(patch[:3])).length < patch[3] for patch in patches):
                    color = "silver"
                elif build.rng.random() < .008:
                    color = "window"
                cells[x, y] = color
        build.layer(cells, n, 1)
    eye = dish.normalized() * (dish.length - deep)
    build.add(("ball", 1), "laser", (eye.x, eye.y, eye.z / .4))
    build.finish()
    return build


def fighter():
    """A snub fighter with its wings open; the nose points to -y."""
    build = Build(5)
    white = ("white", "white", "light")
    def bar(x, y, z, w, d, h, color, studs=()):
        build.add(("brick", w, d, h, studs), color, (x, y, z / .4))
    bar(-.8, -.6, -.6, 1.6, 4.6, 3, white, ((.3, 2.2), (.3, 3.2)))
    bar(-.6, -5, -.45, 1.2, 4.5, 2, white)
    build.add(("slope", 1.1, 1.6, 1.8, 0), "white", (-.55, -6.5, -1.05))
    build.add(("slope", 1.1, 1.7, 2, 0), "canopy", (-.55, -2.2, .85))
    bar(-.55, -.5, .35, 1.1, 1.2, 2, "canopy")
    build.add(("round", .42, .42, 1, False), "light", (0, 1.4, 1.5))
    build.add(("dome", .4), "blue", (0, 1.4, 2.3))
    bar(-.62, -3.6, -.42, 1.24, .7, 2, "red")
    for side in (-1, 1):
        for up in (-1, 1):
            angle = radians(15 * up)
            way = Vector((side * cos(angle), 0, sin(angle)))
            root = Vector((side * .75, 1.2, up * .3))
            turn = (0, -15 * up * side, 0)
            def part(along, w, d, h, color, back=0, lift=0, studs=()):
                spot = root + way * (along if side > 0 else along + w)
                build.add(("brick", w, d, h, studs), color, (spot.x, spot.y + back, (spot.z + lift) / .4), turn)
            part(0, 3, 2.6, 1, white, studs=((1.4, .3), (1.4, 1.3)))
            part(3, 1, 2.4, 1, "red", studs=((0, .2), (0, 1.2)))
            part(4, 1.2, 2.2, 1, white, studs=((.1, .6),))
            for low, high, h, color, at, back in ((.5, .5, 5, "light", 0, 0), (.38, .3, 2, "dark", 5, 0), (.42, .42, .5, "engine", -.4, 0)):
                spot = root + way * 1.1
                build.add(("round", low, high, h, False), color, (spot.x, spot.y + 2.7 - at * .4, (spot.z + up * .52) / .4), (90, 0, 0))
            tip = root + way * 5.2
            build.add(("round", .2, .2, 6, False), "light", (tip.x, tip.y + 2, tip.z / .4), (90, 0, 0))
            build.add(("round", .1, .1, 9, False), "dark", (tip.x, tip.y - .3, tip.z / .4), (90, 0, 0))
    return build


def car():
    """A long black car with fins and a jet; the nose points to -y."""
    build = Build(6)
    def bar(x, y, z, w, d, h, color):
        build.add(("brick", w, d, h, ()), color, (x, y, z / .4))
    bar(-.8, -2.2, .2, 1.6, 4.4, 1, "black")
    build.add(("slope", 1.4, 2, 1.1, 0), "black", (-.7, -2.3, 1.4))
    bar(-.7, -.35, .56, 1.4, 2.3, 1.2, "black")
    build.add(("slope", 1, .8, 1, 0), "canopy", (-.5, -.4, 2.5))
    bar(-.5, .4, 1, 1, .8, 1, "black")
    for side in (-1, 1):
        build.add(("slope", .22, 1.7, 2.6, 0), "black", (side * .72 - .11, .8, 1.6))
        for y in (-1.4, 1.4):
            build.add(("round", .42, .42, .9, False), "dark", (side * .95 - .18, y, 1), (0, 90, 0))
        build.add(("round", .16, .16, .3, False), "lamp", (side * .5, -2.2, 1.15), (90, 0, 0))
        build.add(("round", .1, .1, .3, False), "red", (side * .6, 2.3, 1.5), (90, 0, 0))
    build.add(("round", .4, .4, 1.5, False), "steel", (0, 2.3, 2), (90, 0, 0))
    build.add(("round", .3, .05, 2.4, False), "window", (0, 2.2, 2), (-90, 0, 0))
    return build


def boulder():
    """A round rock of bricks with a few loose ends."""
    build = Build(9)
    build.add(("ball", .98), "grey", (0, 0, 0))
    for _ in range(16):
        way = Vector([build.rng.gauss(0, 1) for _ in range(3)]).normalized()
        turn = way.to_track_quat("Z", "Y").to_euler()
        build.add(("round", .3, .26, .5, False), ("grey", "light", "dark"), (way.x * .9, way.y * .9, way.z * .9 / .4), [degrees(angle) for angle in turn])
    return build


def fly(root, t):
    """Once around the station on a leaning circle."""
    angle = 2 * pi * t
    lean = Euler((radians(14), radians(-16), 0)).to_matrix()
    out, ahead = lean @ Vector((cos(angle), sin(angle), 0)), lean @ Vector((-sin(angle), cos(angle), 0))
    root.location = out * 22
    root.scale = (.8,) * 3
    up = (lean @ Vector((0, 0, 1)) - out * .55).normalized()  # banked into the turn
    side = (-ahead).cross(up).normalized()
    root.rotation_euler = Matrix((side, -ahead, side.cross(-ahead))).transposed().to_euler()


def drive(root, t):
    """Around two blocks, slower in the corners."""
    corners = [(1, 1), (21, 1), (21, 11), (1, 11)]
    bend = 1.4
    legs, total = [], 0
    for n, corner in enumerate(corners):
        after, following = Vector(corners[(n + 1) % 4]), Vector(corners[(n + 2) % 4])
        way = (after - Vector(corner)).normalized()
        start, end = Vector(corner) + way * bend, after - way * bend
        legs.append(("line", start, end, way, (end - start).length))
        legs.append(("bend", end, after + (following - after).normalized() * bend, way, bend * pi / 2 * 1.5))
    total, left = sum(leg[-1] for leg in legs), 0
    left = t * total
    for kind, start, end, way, length in legs:
        if left <= length:
            break
        left -= length
    part = left / length
    heading = atan2(way.y, way.x)
    if kind == "line":
        spot = start.lerp(end, part)
    else:  # all bends turn left
        across = Vector((-way.y, way.x))
        spot = start + way * bend * sin(part * pi / 2) + across * bend * (1 - cos(part * pi / 2))
        heading += part * pi / 2
    turned = Matrix.Rotation(radians(45), 3, "Z") @ Vector((spot.x - 11, spot.y - 11, .02))
    root.location, root.rotation_euler = turned, (0, 0, heading + pi / 2 + radians(45))
    root.scale = (1.05,) * 3


def tumble(root, t):
    """Out of the shrine, down the stairs, over the edge."""
    def ground(y):  # y is the way from the middle of the pyramid, a stair every third of a stud
        return 14.4 if y > -2 else .8 * ceil((y + 8) * 3) if y > -8 else 0 if y > -12 else -99

    y, height, speed, fall, step = .2, 15.4, 2.2, 0, 1 / 400
    for _ in range(int(t * TUMBLE / step)):
        speed += (1.1 if -8 < y < -2 else 0) * step
        y -= speed * step
        fall -= 34 * step
        height += fall * step
        floor = max(ground(y + n / 5) + (1 - (n / 5) ** 2) ** .5 for n in range(-5, 6))
        if height < floor:
            height = floor
            fall = max(0, -fall * .42) if fall < -2.5 else 0
    root.location = Matrix.Rotation(radians(45), 3, "Z") @ Vector((0, y, height))
    root.rotation_euler = (Matrix.Rotation(radians(45), 3, "Z") @ Matrix.Rotation(-y * -1.0, 3, "X")).to_euler()


TUMBLE = 5
FPS = 20
# name: the world, what moves in it, how, for how many seconds, the rest before it starts again
WORLDS = {
    "station": (station, fighter, fly, 9, 0),
    "city": (metropolis, car, drive, 8, 0),
    "temple": (temple, boulder, tumble, TUMBLE, 1.5),
    "fighter": (fighter, None, None, 0, 0),
}
LIGHT = {"city": {"key": 1.5}, "station": {"key": 1.5, "fill": .7}}
SCALE = {"fighter": 62, "station": 20}


def difference(frame, still):
    """The frame, transparent where it shows the same as the still picture."""
    new, old = (np.asarray(picture).astype(np.int16) for picture in (frame, still))
    changed = (np.abs(new - old).max(axis=2) > 16).astype(np.uint8) * 255
    solid = Image.fromarray(changed).filter(ImageFilter.BoxBlur(4)).point(lambda value: 255 if value > 90 else 0)  # no single specks
    mask = solid.filter(ImageFilter.MaxFilter(7)).filter(ImageFilter.GaussianBlur(1.5))
    cut = np.asarray(frame).copy()
    cut[..., 3] = cut[..., 3] * (np.asarray(mask) / 255)
    return Image.fromarray(cut)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("names", nargs="*", default=list(WORLDS))
    parser.add_argument("--draft", action="store_true", help="small and noisy, every tenth picture of what moves")
    parser.add_argument("--still", action="store_true", help="leave out what moves")
    parser.add_argument("--out", type=Path, default=Path(__file__).parents[1] / "site/shared/worlds")
    options = parser.parse_args()
    options.out.mkdir(parents=True, exist_ok=True)
    scratch = options.out / "scratch.png"
    for name in options.names:
        bpy.ops.wm.read_factory_settings(use_empty=True)
        make, mover, move, seconds, rest = WORLDS[name]
        world = make()
        if name in ("city", "temple"):  # the middle of the base stands on the origin
            for thing in world.root.children:
                thing.location.x -= 11
                thing.location.y -= 11
            world.root.rotation_euler.z = radians(45)
        elif name == "fighter":
            world.root.rotation_euler = [radians(angle) for angle in (12, -14, 48)]
        stage(24 if options.draft else 96, **LIGHT.get(name, {}))
        boxes, times = [Camera.extent(world)], []
        if mover:
            moving = mover()
            count = seconds * FPS
            times = [n / count for n in range(0, count, 10 if options.draft else 1)]
            for t in times:
                move(moving.root, t)
                box = Camera.extent(moving)
                boxes.append(box)
        lowest = boxes[0][1] - 5 if move is tumble else -99  # what falls over the edge fades
        boxes = [box for box in boxes if box[1] > lowest]
        times = times[:len(boxes) - 1]
        camera = Camera(boxes, SCALE.get(name, 26) * (.5 if options.draft else 1))
        if mover:
            for thing in moving.root.children:
                thing.hide_render = True
        camera.render(scratch)
        still = Image.open(scratch).convert("RGBA")
        still.save(options.out / f"{name}.webp", quality=86, method=6)
        about = {"width": camera.width, "height": camera.height}
        if mover and not options.still:
            for thing in moving.root.children:
                thing.hide_render = False
            bpy.context.scene.cycles.samples = 16 if options.draft else 40
            frames = []
            for t, box in zip(times, boxes[1:]):
                move(moving.root, t)
                crop = camera.pixels(box, 1.6)
                camera.render(scratch, crop)
                frame = Image.open(scratch).convert("RGBA")
                frame = difference(frame, still.crop((crop[0], crop[1], crop[0] + frame.width, crop[1] + frame.height)))
                if box[1] < lowest + 4:
                    frame.putalpha(frame.getchannel("A").point(lambda value, part=max(0, (box[1] - lowest) / 4): int(value * part)))
                inner = frame.getbbox() or (0, 0, 1, 1)
                frames.append((crop[0] + inner[0], crop[1] + inner[1], frame.crop(inner)))
            wide, high = max(frame.width for *_, frame in frames), max(frame.height for *_, frame in frames)
            columns = max(1, round((len(frames) * high / wide) ** .5))
            sheet = Image.new("RGBA", (columns * wide, -(-len(frames) // columns) * high))
            for n, (_, _, frame) in enumerate(frames):
                sheet.paste(frame, (n % columns * wide, n // columns * high))
            sheet.save(options.out / f"{name}-moves.webp", quality=74, method=6)
            about["moves"] = {"width": wide, "height": high, "columns": columns, "fps": FPS, "rest": rest, "at": [[x, y] for x, y, _ in frames]}
        (options.out / f"{name}.json").write_text(json.dumps(about, separators=(",", ":")) + "\n", encoding="utf-8")
        scratch.unlink()


if __name__ == "__main__":
    main()
