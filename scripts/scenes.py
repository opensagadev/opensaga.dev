"""The artwork behind the headings: stars, and the brick-built worlds that art/worlds.py renders."""

from __future__ import annotations

import random

# Each scene lists its worlds with the seconds that one drift up or down takes; decomp.css places them.
SCENES = {
    "worlds": {"desert": 9, "ship": 6, "city": 11, "temple": 10, "loose": 7},
    "desert": {"desert": 9, "ship": 6},
    "city": {"city": 10},
    "ship": {"ship": 6},
}


def render_scene(name, root):
    """`root` is the way from the page to the root of the site."""
    rng = random.Random(1977)
    stars = "".join(
        f'<circle cx="{rng.random() * 1600:.0f}" cy="{rng.random() * 800:.0f}"'
        f' r="{rng.choice((.6, .8, 1, 1.6))}" fill-opacity="{rng.uniform(.25, .95):.2f}"/>'
        for _ in range(240)
    )
    worlds = "".join(f'<img class="{world}" src="{root}worlds/{world}.webp" alt="" style="--time: {time}s">'
                     for world, time in SCENES[name].items())
    return (f'<div class="scene {name}" aria-hidden="true"><svg viewBox="0 0 1600 800" preserveAspectRatio="xMidYMid slice">'
            f'<g fill="#fff">{stars}</g></svg><div class="worlds">{worlds}</div></div>')
