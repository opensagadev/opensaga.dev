"""The artwork behind the headings: brick-built worlds from art/worlds.py on the front page, a drawn scene for each project."""

from __future__ import annotations

import json
import random
from html import escape
from pathlib import Path

WORLDS = Path(__file__).parents[1] / "site/shared/worlds"
# The front page's worlds with the seconds that one drift up or down takes; decomp.css places them.
FRONT = {"city": 9, "temple": 9, "outpost": 9}
# What a scene from site/shared/scenes needs besides its script. The others draw on a canvas.
MARKUP = {
    **dict.fromkeys(("forest", "dunes", "jungle", "tundra", "island", "depot"), '<div class="backdrop"></div>'),
    "gotham": '<svg id="sky" viewBox="0 0 1600 700" preserveAspectRatio="xMidYMin slice"></svg>'
              '<div id="twinkles"></div><div class="beam"></div><div class="beam b2"></div><div id="skyline"></div><div id="air"></div>',
}


def _world(name, seconds, root):
    about = json.loads((WORLDS / f"{name}.json").read_text(encoding="utf-8"))
    moves = about.get("moves")
    canvas = ""
    if moves:
        data = escape(json.dumps(moves, separators=(",", ":")))
        canvas = (f'<canvas data-sheet="{root}worlds/{name}-moves.webp" data-moves="{data}"'
                  f' style="width: {100 * moves["width"] / about["width"]:.3f}%"></canvas>')
    return (f'<div class="{name}" style="--time: {seconds}s; --width: {about["width"]}">'
            f'<img src="{root}worlds/{name}.webp" width="{about["width"]}" height="{about["height"]}" alt="">{canvas}</div>')


def render_scene(name, root):
    """A project's own scene. `root` is the way from the page to the root of the site."""
    markup = MARKUP.get(name, "<canvas></canvas>")
    return f'<div class="scene drawn {name}" aria-hidden="true">{markup}</div><script type="module" src="{root}scenes/{name}.js"></script>'


def render_front(root):
    """The brick-built worlds on the front page."""
    rng = random.Random(1977)
    stars = "".join(
        f'<circle cx="{rng.random() * 1600:.0f}" cy="{rng.random() * 800:.0f}"'
        f' r="{rng.choice((.6, .8, 1, 1.6))}" fill-opacity="{rng.uniform(.25, .95):.2f}"/>'
        for _ in range(240)
    )
    worlds = "".join(_world(world, seconds, root) for world, seconds in FRONT.items())
    return (f'<div class="scene land" aria-hidden="true"><svg viewBox="0 0 1600 800" preserveAspectRatio="xMidYMid slice">'
            f'<g fill="#fff">{stars}</g></svg><div class="worlds">{worlds}</div></div><script type="module" src="{root}worlds.js"></script>')
