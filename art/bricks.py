"""Plain toy bricks for Blender: parts, colors, a builder that lays bricks on a grid, light and camera.

One unit is one stud (8 mm). Heights count in plates; a brick is three plates high. The parts are modelled here
from their measurements. They carry no logo, and there are no figures.
"""

from __future__ import annotations

import random
from math import cos, pi, radians, sin

import bmesh
import bpy
from mathutils import Matrix, Vector

PLATE = .4
GAP = .012  # between neighbours, on each side
BEVEL = .035

COLORS = {
    "white": "#e9ebee", "light": "#a3a9b1", "pale": "#b4bac1", "silver": "#8a9199", "grey": "#666d76", "dark": "#3b414a", "black": "#101216",
    "red": "#b3130f", "darkred": "#5e1512", "orange": "#d8661a", "yellow": "#f2b40c", "gold": "#d09a2c",
    "sand": "#dcc08a", "darksand": "#a88a5c", "clay": "#c48a52", "brown": "#51301c",
    "green": "#2c9a45", "lime": "#74ad2a", "darkgreen": "#1b6238",
    "blue": "#1553b0", "navy": "#263d73", "steel": "#526a88", "violet": "#7f63c4",
}
GLASS = {"window": "#ff9d14", "laser": "#7dff8a", "night": "#1b2f52", "water": "#2f9fe0", "canopy": "#1f7fd6", "engine": "#48c8ff", "lamp": "#ffd98a"}
GLOW = {"window": 1.5, "engine": 9, "laser": 3, "lamp": 12}


def _linear(color):
    def channel(value):
        return value / 12.92 if value <= .04045 else ((value + .055) / 1.055) ** 2.4
    return tuple(channel(int(color[n:n + 2], 16) / 255) for n in (1, 3, 5)) + (1,)


def material(name):
    if name in bpy.data.materials:
        return bpy.data.materials[name]
    made = bpy.data.materials.new(name)
    made.use_nodes = True
    nodes, links = made.node_tree.nodes, made.node_tree.links
    surface = nodes["Principled BSDF"]
    color = _linear(COLORS.get(name) or GLASS[name])
    surface.inputs["Roughness"].default_value = .28
    surface.inputs["IOR"].default_value = 1.53
    if name in GLASS:
        surface.inputs["Base Color"].default_value = color
        surface.inputs["Roughness"].default_value = .08
        if name in GLOW:
            surface.inputs["Emission Color"].default_value = color
            surface.inputs["Emission Strength"].default_value = GLOW[name]
        else:
            surface.inputs["Transmission Weight"].default_value = .55
        return made
    # Two bricks of one color are never quite the same
    info, vary = nodes.new("ShaderNodeObjectInfo"), nodes.new("ShaderNodeHueSaturation")
    spread = nodes.new("ShaderNodeMapRange")
    spread.inputs["To Min"].default_value, spread.inputs["To Max"].default_value = .86, 1.1
    vary.inputs["Color"].default_value = color
    links.new(info.outputs["Random"], spread.inputs["Value"])
    links.new(spread.outputs["Result"], vary.inputs["Value"])
    links.new(vary.outputs["Color"], surface.inputs["Base Color"])
    surface.inputs["Subsurface Weight"].default_value = .06
    surface.inputs["Subsurface Radius"].default_value = (.12, .1, .1)
    if name == "gold":
        surface.inputs["Metallic"].default_value = .85
        surface.inputs["Roughness"].default_value = .3
    return made


def _finish(shape, name):
    mesh = bpy.data.meshes.new(name)
    bmesh.ops.recalc_face_normals(shape, faces=shape.faces)
    shape.to_mesh(mesh)
    shape.free()
    mesh.shade_smooth()
    mesh.set_sharp_from_angle(angle=radians(50))
    mesh.materials.append(None)
    return mesh


def _lathe(shape, profile, at=(0, 0, 0), sides=28):
    """Turn a list of (radius, height) around the z axis."""
    rings = [[shape.verts.new((at[0] + r * cos(2 * pi * n / sides), at[1] + r * sin(2 * pi * n / sides), at[2] + h))
              for n in range(sides)] for r, h in profile]
    for low, high in zip(rings, rings[1:]):
        for n in range(sides):
            shape.faces.new((low[n], low[(n + 1) % sides], high[(n + 1) % sides], high[n]))
    shape.faces.new(rings[0][::-1])
    shape.faces.new(rings[-1])


def _stud(shape, x, y, z):
    _lathe(shape, ((.3, z - .02), (.3, z + .17), (.29, z + .195), (.268, z + .21)), (x, y, 0), 20)


def _prism(shape, corners):
    """A box, or a box with moved corners: eight points, the lower four first."""
    points = [shape.verts.new(point) for point in corners]
    faces = [shape.faces.new([points[n] for n in face]) for face in
             ((3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7))]
    edges = {edge for face in faces for edge in face.edges}
    bmesh.ops.bevel(shape, geom=list(edges), offset=BEVEL, segments=2, affect="EDGES", profile=.6)


def _part(key):
    """The mesh of a part; every part of one kind shares it."""
    name = repr(key)
    if name in bpy.data.meshes:
        return bpy.data.meshes[name]
    kind, *sizes = key
    shape = bmesh.new()
    if kind == "brick":
        w, d, h, studs = sizes
        a, b, c, top = GAP, w - GAP, d - GAP, h * PLATE - .006
        _prism(shape, [(a, a, 0), (b, a, 0), (b, c, 0), (a, c, 0), (a, a, top), (b, a, top), (b, c, top), (a, c, top)])
        for x, y in studs:
            _stud(shape, x + .5, y + .5, top)
    elif kind == "slope":  # falls towards -y; `flat` studs of the depth stay level
        w, d, h, flat = sizes
        a, b, c, top, lip = GAP, w - GAP, d - GAP, h * PLATE - .006, .12
        _prism(shape, [(a, a, 0), (b, a, 0), (b, c, 0), (a, c, 0),
                       (a, a, lip), (b, a, lip), (b, c, top), (a, c, top)] if not flat else
               [(a, a, 0), (b, a, 0), (b, d - flat, 0), (a, d - flat, 0),
                (a, a, lip), (b, a, lip), (b, d - flat, top), (a, d - flat, top)])
        if flat:
            _prism(shape, [(a, d - flat, 0), (b, d - flat, 0), (b, c, 0), (a, c, 0),
                           (a, d - flat, top), (b, d - flat, top), (b, c, top), (a, c, top)])
            for x in range(int(w)):
                _stud(shape, x + .5, d - .5, top)
    elif kind == "round":  # radius below, radius above, height in plates, with a stud
        low, high, h, stud = sizes
        top = h * PLATE - .006
        _lathe(shape, ((low - GAP - .03, 0), (low - GAP, .03), (high - GAP, top - .03), (high - GAP - .03, top)), sides=40)
        if stud:
            _stud(shape, 0, 0, top)
    elif kind == "dome":
        radius, = sizes
        _lathe(shape, [(radius, 0), (radius, .12)] + [(radius * cos(radians(n)), .12 + radius * .92 * sin(radians(n))) for n in range(6, 85, 6)], sides=64)
        _stud(shape, 0, 0, .1 + radius * .92)
    elif kind == "ball":
        radius, = sizes
        bmesh.ops.create_uvsphere(shape, u_segments=48, v_segments=24, radius=radius)
    elif kind == "leaf":  # a palm leaf that starts at the origin and hangs over towards +x
        length, = sizes
        steps, rows = 9, []
        for n in range(steps + 1):
            t = n / steps
            width = length * .2 * (sin(pi * min(1, t * .93 + .07)) ** .7) * (1 if n % 2 else .72)
            x, z = length * t, length * (.42 * t - .8 * t * t)
            rows.append([shape.verts.new((x, side * width, z - abs(side) * width * .35 + lift)) for side, lift in ((-1, 0), (0, 0), (1, 0), (1, .09), (0, .11), (-1, .09))])
        for low, high in zip(rows, rows[1:]):
            for n in range(6):
                shape.faces.new((low[n], low[(n + 1) % 6], high[(n + 1) % 6], high[n]))
        shape.faces.new(rows[0])
        shape.faces.new(rows[-1][::-1])
    return _finish(shape, name)


class Build:
    """Lays parts on the stud grid and leaves out the studs that something covers."""

    SIZES = ((2, 4), (4, 2), (2, 3), (3, 2), (2, 2), (1, 4), (4, 1), (1, 3), (3, 1), (1, 2), (2, 1), (1, 1))

    def __init__(self, seed):
        self.rng = random.Random(seed)
        self.root = bpy.data.objects.new("root", None)
        bpy.context.scene.collection.objects.link(self.root)
        self.bricks, self.taken = [], set()

    def add(self, key, color, at, turn=(0, 0, 0)):
        """Any part at a free position; heights here are in plates too."""
        thing = bpy.data.objects.new(key[0], _part(key))
        thing.material_slots[0].link = "OBJECT"
        thing.material_slots[0].material = material(color if isinstance(color, str) else self.rng.choice(color))
        thing.location = (at[0], at[1], at[2] * PLATE)
        thing.rotation_euler = [radians(angle) for angle in turn]
        thing.parent = self.root
        bpy.context.scene.collection.objects.link(thing)
        return thing

    def brick(self, x, y, z, w, d, color, h=3, studs=True):
        self.bricks.append((x, y, z, w, d, h, color, studs))
        self.taken.update((x + i, y + j, z + k) for i in range(w) for j in range(d) for k in range(h))

    def cover(self, x, y, z, w=1, d=1):
        """Say that a part that `add` placed sits on these studs."""
        self.taken.update((x + i, y + j, z) for i in range(w) for j in range(d))

    def layer(self, cells, z, h=3, studs=True, longest=4):
        """Tile the cells {(x, y): color} with the bricks that fit, the joints moving from layer to layer."""
        left = dict(cells)
        across = (z // h) % 2
        while left:
            x, y = min(left, key=lambda c: (c[1], c[0]) if across else c)
            color = left[x, y]
            sizes = [size for size in self.SIZES if max(size) <= longest]
            self.rng.shuffle(sizes)
            sizes.sort(key=lambda size: -size[0] * size[1] + self.rng.random() * 5)
            for w, d in (*sizes, (1, 1)):
                if all(left.get((x + i, y + j)) == color for i in range(w) for j in range(d)):
                    break
            for i in range(w):
                for j in range(d):
                    del left[x + i, y + j]
            self.brick(x, y, z, w, d, color, h, studs)

    def box(self, x, y, w, d, z, color, h=3, **options):
        self.layer({(x + i, y + j): color for i in range(w) for j in range(d)}, z, h, **options)

    def slope(self, x, y, z, w, d, towards, color, h=3, flat=0):
        """`towards` is the side it falls to: 0 is -y, 90 is +x, 180 is +y, 270 is -x. w and d as seen from there."""
        wide, deep = (w, d) if towards % 180 == 0 else (d, w)
        turn = Matrix.Rotation(radians(towards), 3, "Z") @ Vector((w / 2, d / 2, 0))
        self.add(("slope", w, d, h, flat), color, (x + wide / 2 - turn.x, y + deep / 2 - turn.y, z), (0, 0, towards))
        self.taken.update((x + i, y + j, z + k) for i in range(wide) for j in range(deep) for k in range(h))

    def finish(self):
        for x, y, z, w, d, h, color, studs in self.bricks:
            bare = tuple((i, j) for i in range(w) for j in range(d) if studs and (x + i, y + j, z + h) not in self.taken)
            thing = self.add(("brick", w, d, h, bare), color, (x, y, z))
            thing.rotation_euler.z = radians(self.rng.uniform(-.12, .12))


def stage(samples, key=1.0, fill=1.0):
    """The light and the settings of the renderer."""
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.samples, scene.cycles.use_denoising, scene.cycles.max_bounces = samples, True, 8
    scene.cycles.seed = 1977
    scene.render.use_persistent_data = True
    scene.render.film_transparent = True
    scene.render.image_settings.file_format, scene.render.image_settings.color_mode = "PNG", "RGBA"
    scene.view_settings.view_transform = "AgX"
    scene.view_settings.look = "AgX - Punchy"
    scene.view_settings.exposure = .4
    world = bpy.data.worlds.new("world")
    scene.world = world
    world.use_nodes = True
    world.node_tree.nodes["Background"].inputs["Color"].default_value = (.16, .22, .42, 1)
    world.node_tree.nodes["Background"].inputs["Strength"].default_value = .75 * fill

    look = Vector((0, 0, 7))
    for position, size, power, color in (
        ((-26, -20, 34), 9, 26000 * key, (1, .9, .78)),    # the sun, from the left
        ((30, -16, 12), 18, 5200 * fill, (.55, .68, 1)),   # cool fill on the right side
        ((10, 34, 22), 16, 11000 * fill, (.6, .62, 1)),    # an edge of light from behind
    ):
        data = bpy.data.lights.new("lamp", "AREA")
        data.shape, data.size, data.energy, data.color = "DISK", size, power, color
        thing = bpy.data.objects.new("lamp", data)
        thing.location = Vector(position) + look
        thing.rotation_euler = (-Vector(position)).to_track_quat("-Z", "Y").to_euler()
        scene.collection.objects.link(thing)


class Camera:
    """Orthographic and always from the same height, so that every world has the same scale and the same angle."""

    TILT = radians(30)
    RIGHT, UP = Vector((1, 0, 0)), Vector((0, sin(TILT), cos(TILT)))

    def __init__(self, boxes, scale):
        """`boxes` are the (left, bottom, right, top) to show, from `extent`; `scale` is pixels for one stud."""
        self.scale = scale
        self.left, self.top = min(box[0] for box in boxes) - .5, max(box[3] for box in boxes) + .5
        right, bottom = max(box[2] for box in boxes) + .5, min(box[1] for box in boxes) - .5
        self.width, self.height = round((right - self.left) * scale), round((self.top - bottom) * scale)
        data = bpy.data.cameras.new("camera")
        data.type, data.sensor_fit, data.ortho_scale = "ORTHO", "HORIZONTAL", self.width / scale
        data.clip_end = 400
        camera = bpy.data.objects.new("camera", data)
        away = Vector((0, -cos(self.TILT), sin(self.TILT)))
        camera.location = away * 150 + self.RIGHT * (self.left + right) / 2 + self.UP * (self.top + bottom) / 2
        camera.rotation_euler = away.to_track_quat("Z", "Y").to_euler()
        scene = bpy.context.scene
        scene.collection.objects.link(camera)
        scene.camera = camera
        scene.render.resolution_x, scene.render.resolution_y = self.width, self.height

    @classmethod
    def extent(cls, build):
        """The box around a build in the plane of the picture, in studs."""
        bpy.context.view_layer.update()
        points = [thing.matrix_world @ Vector(corner) for thing in build.root.children for corner in thing.bound_box]
        across, up = [point.dot(cls.RIGHT) for point in points], [point.dot(cls.UP) for point in points]
        return min(across), min(up), max(across), max(up)

    def pixels(self, box, margin):
        """The same box in pixels from the top left, with a margin in studs, inside the picture."""
        left, bottom, right, top = box
        return (max(0, int((left - margin - self.left) * self.scale)), max(0, int((self.top - top - margin) * self.scale)),
                min(self.width, int((right + margin - self.left) * self.scale)), min(self.height, int((self.top - bottom + margin) * self.scale)))

    def render(self, picture, crop=None):
        render = bpy.context.scene.render
        render.use_border = render.use_crop_to_border = crop is not None
        if crop:
            # a little over the edge of the pixel, because Blender rounds down
            render.border_min_x, render.border_max_x = ((x + .1) / self.width for x in (crop[0], crop[2]))
            render.border_min_y, render.border_max_y = ((self.height - y + .1) / self.height for y in (crop[3], crop[1]))
        render.filepath = str(picture)
        bpy.ops.render.render(write_still=True)
