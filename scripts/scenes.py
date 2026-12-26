"""The artwork behind the headings: stars, and the brick-built worlds that art/worlds.py renders."""

from __future__ import annotations

import json
import random
from html import escape
from pathlib import Path

WORLDS = Path(__file__).parents[1] / "site/shared/worlds"
# Each scene lists its worlds with the seconds that one drift up or down takes; decomp.css places them.
SCENES = {
    "station": {"station": 9},
    "city": {"city": 10},
    "fighter": {"fighter": 6},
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
    """`root` is the way from the page to the root of the site."""
    if name == "skyline":  # drawn by its script, with the story in it
        return ('<div class="scene skyline" aria-hidden="true"><canvas></canvas></div>'
                f'<script type="module" src="{root}skyline.js"></script>')
    rng = random.Random(1977)
    stars = "".join(
        f'<circle cx="{rng.random() * 1600:.0f}" cy="{rng.random() * 800:.0f}"'
        f' r="{rng.choice((.6, .8, 1, 1.6))}" fill-opacity="{rng.uniform(.25, .95):.2f}"/>'
        for _ in range(240)
    )
    worlds = "".join(_world(world, seconds, root) for world, seconds in SCENES[name].items())
    return (f'<div class="scene {name}" aria-hidden="true"><svg viewBox="0 0 1600 800" preserveAspectRatio="xMidYMid slice">'
            f'<g fill="#fff">{stars}</g></svg><div class="worlds">{worlds}</div></div><script type="module" src="{root}worlds.js"></script>')
