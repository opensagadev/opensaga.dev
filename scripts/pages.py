#!/usr/bin/env python3
"""Render the front page, one page per project, and the redirects from old addresses."""

from __future__ import annotations

import json
import random
import shutil
from html import escape
from pathlib import Path

SITE_DIRECTORY = Path(__file__).resolve().parents[1] / "site"
SHARED_DIRECTORY = SITE_DIRECTORY / "shared"
DECOMP_DIRECTORY = SITE_DIRECTORY / "decomp"
# Addresses from before every project had its own page
MOVED = {"progress": "../saga/", "play": "../saga/?play#play"}


def load_groups():
    return json.loads((SITE_DIRECTORY / "projects.json").read_text(encoding="utf-8"))


def load_decomps():
    """The decompilations with a page here, that is with a report to show."""
    return [project for group in load_groups() for project in group["projects"] if "headline" in project]


def percent(value):
    """Two decimals; 100.00 only when nothing is left."""
    return f"{value if value >= 100 else min(value, 99.99):.2f}"


def _space(rng):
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


def _city(rng):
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


def _bricks(rng):
    """The front page: a wall being built, one brick for each thing already decompiled."""
    colors = [project["accent"] for group in load_groups() for project in group["projects"]] + ["#c9d0da"]
    code = ("55", "8b ec", "83 ec 10", "8b 44 24 04", "c3", "d9 45 08", "33 c0", "e8", "0f b6", "5d", "f3 0f 10", "85 c0", "74 0c", "50")
    unit, height = 34, 52
    parts, previous = [], None
    for level in range(9):
        x = rng.randint(0, 2) + level * 2 + rng.randint(0, 1)
        while x < 26:
            studs = rng.choice((2, 2, 3, 4))
            color = rng.choice([c for c in colors if c != previous])
            previous = color
            falling = level == 8
            missing = not falling and rng.random() < .1
            left, top, width = x * unit, 520 - (level + 1) * height, studs * unit
            x += studs
            if left + width > 26 * unit:
                continue
            shape = "".join(f'<rect x="{left + n * unit + 7}" y="{top - 8}" width="{unit - 14}" height="9" rx="2"/>' for n in range(studs))
            shape += f'<rect x="{left + 1}" y="{top}" width="{width - 2}" height="{height - 2}" rx="3"/>'
            if missing:
                parts.append(f'<g class="missing">{shape}</g>')
                continue
            text = rng.choice([c for c in code if len(c) * 9 < width - 14])
            parts.append(
                f'<g class="brick{" falling" if falling else ""}" style="--c:{color};--wait:{level * .16 + rng.random() * .5:.2f}s">{shape}'
                f'<text x="{left + width / 2:.0f}" y="{top + height / 2 + 4:.0f}">{text}</text></g>'
            )
    return f'<svg class="wall" viewBox="0 -60 884 580" preserveAspectRatio="xMaxYMax meet">{"".join(parts)}</svg>'


SCENES = {"space": _space, "city": _city, "bricks": _bricks}


def render_scene(name):
    """A page's artwork, drawn by us and the same in every build."""
    return f'<div class="scene {name}" aria-hidden="true">{SCENES[name](random.Random(1977))}</div>'


def icon(name):
    """An icon from shared/assets; the platforms' ones carry their name as title."""
    return (SHARED_DIRECTORY / "assets" / f"{name}.svg").read_text(encoding="utf-8").strip()


def _picture(project):
    name = project.get("platform") or project.get("icon")
    return icon(name) if name else ""


def _exists(project):
    return "headline" in project or "page" in project


def render_header(root, current_page):
    header = (SHARED_DIRECTORY / "header.html").read_text(encoding="utf-8")
    for name in ("logo", "discord", "github"):
        header = header.replace(f"<!--__{name.upper()}__-->", icon(name))
    groups = []
    for group in load_groups():
        links = []
        for project in group["projects"]:
            text = f'<b>{project["id"]}</b><small>{escape(project["game"])}</small>'
            text += _picture(project)
            style = f'style="--c: {project["accent"]}"'
            if _exists(project):
                current = ' aria-current="page"' if project["id"] == current_page else ""
                links.append(f'<a href="{root}{project["id"]}/" {style}{current}>{text}</a>')
            else:
                links.append(f'<span {style}>{text}</span>')
        here = ' class="here"' if any(project["id"] == current_page for project in group["projects"]) else ""
        groups.append(f'<details name="projects"{here}><summary>{group["name"]}</summary><div class="menu">{"".join(links)}</div></details>')
    return header.replace("<!--__NAVIGATION__-->", "\n".join(groups))


def render_page(html, root, current_page, styles="site"):
    html = html.replace("<!--__HEADER__-->", render_header(root, current_page))
    for name in ("head", "footer"):
        html = html.replace(f"<!--__{name.upper()}__-->", (SHARED_DIRECTORY / f"{name}.html").read_text(encoding="utf-8"))
    return html.replace("__ROOT__", root).replace("__STYLES__", styles)


def render_strip(payload, columns=64, rows=8):
    """A small map of a game's code in address order, brighter where it is closer to the original."""
    if not payload:
        payload = {"functions": [[0, 1, "n"]]}
    game = [(row[1], 100 if row[2] == "m" else row[5] if len(row) > 5 else 0) for row in payload["functions"] if row[2] != "l"]
    step = sum(size for size, _ in game) / (columns * rows)
    cells, filled, score = [], 0, 0
    for size, similar in game:
        while size > 0:
            part = min(size, step - filled)
            filled, score, size = filled + part, score + part * similar, size - part
            if step - filled < 1e-6:
                cells.append(score / step)
                filled = score = 0
    squares = "".join(
        f'<rect x="{n % columns * 10}" y="{n // columns * 10}" width="8.6" height="8.6" rx="1.4" fill-opacity="{max(.08, (cell / 100) ** 3):.2f}"/>'
        for n, cell in enumerate(cells[:columns * rows])
    )
    return f'<svg class="strip" viewBox="0 0 {columns * 10} {rows * 10}" aria-hidden="true">{squares}</svg>'


def render_card(project, payload):
    """One project on the front page; without a page of its own it is only announced."""
    text = {key: escape(value) for key, value in project.items() if isinstance(value, str)}
    name = text["game"]
    if _exists(project):
        name = f'<a href="./{text["id"]}/">{name}</a>'
    head = f'<h3><small>{" · ".join(filter(None, (text["id"], text.get("series"))))}</small>{name}</h3>{_picture(project)}'
    if payload:
        totals = payload["totals"]
        value = percent(totals[project["headline"]])
        label = "similar" if project["headline"] == "similar" else "identical"
        body = (f'{render_strip(payload)}<div class="big"><b>{value}%</b><span>{label}</span>'
                f'<span class="count">{totals["matched"]:,} / {totals["functions"]:,} functions</span></div>')
    else:
        body = f'<p>{text["about"]}</p>' + ("" if _exists(project) else render_strip(None))
    kind = "card" if payload else "card small"
    return f'<article class="{kind}" style="--accent: {text["accent"]}">{head}{body}</article>'


def render_home(data):
    sections = []
    for group in load_groups():
        cards = "\n".join(render_card(project, data.get(project["id"])) for project in group["projects"])
        sections.append(f'<section class="block wrap" id="{group["id"]}"><h2>{group["title"]}</h2>'
                        f'<p class="sub">{escape(group["about"])}</p><div class="cards {group["id"]}">{cards}</div></section>')
    home = (SITE_DIRECTORY / "home.html").read_text(encoding="utf-8")
    home = home.replace("<!--__PROJECTS__-->", "\n".join(sections)).replace("<!--__SCENE__-->", render_scene("bricks"))
    return render_page(home, "./", "home", "decomp")


def render_decomp(project, totals):
    page = (DECOMP_DIRECTORY / "index.html").read_text(encoding="utf-8")
    for name in ("play", "start", "faq", "credits"):
        fragment = DECOMP_DIRECTORY / project["id"] / f"{name}.html"
        page = page.replace(f"<!--__{name.upper()}__-->", fragment.read_text(encoding="utf-8") if fragment.exists() else "")
    if 'id="play"' in page:
        page = page.replace("<!--__PLAY_LINK__-->", '<a href="#play">Play</a>')
        page = page.replace("<!--__PLAY_BUTTON__-->", '<div class="actions"><a class="btn" href="#play">Play in the browser</a></div>')
    page = page.replace("<!--__PLAY_LINK__-->", "").replace("<!--__PLAY_BUTTON__-->", "")
    page = page.replace("<!--__SCENE__-->", render_scene(project["scene"])).replace("<!--__PLATFORM__-->", icon(project["platform"]))
    for name, value in (
        ("NAME", project["id"]), ("GAME", project["game"]), ("SERIES", project["series"]),
        ("PLATFORM", project["platform"].title()), ("REPO", project["repo"]), ("ACCENT", project["accent"]),
        ("HEADLINE", percent(totals[project["headline"]])),
    ):
        page = page.replace(f"__{name}__", escape(value))
    return render_page(page, "../", project["id"], "decomp")


def generate_site(output, data):
    """Write every page; `data` maps a decompilation's id to its progress data."""
    output.mkdir(parents=True, exist_ok=True)
    (output / "index.html").write_text(render_home(data), encoding="utf-8")
    for project in load_decomps():
        directory = output / project["id"]
        directory.mkdir(exist_ok=True)
        payload = data[project["id"]]
        (directory / "index.html").write_text(render_decomp(project, payload["totals"]), encoding="utf-8")
        (directory / "data.json").write_text(json.dumps(payload, separators=(",", ":")), encoding="utf-8")
        for script in (DECOMP_DIRECTORY / project["id"]).glob("*.js"):
            shutil.copyfile(script, directory / script.name)
    assets = output / "assets/decomp"
    assets.mkdir(parents=True, exist_ok=True)
    for asset in (*DECOMP_DIRECTORY.glob("*.js"), *(DECOMP_DIRECTORY / "vendor").iterdir()):
        shutil.copyfile(asset, assets / asset.name)

    layout = (SHARED_DIRECTORY / "layout.html").read_text(encoding="utf-8")
    for project in (project for group in load_groups() for project in group["projects"] if "page" in project):
        source, directory = SITE_DIRECTORY / "apps" / project["id"], output / project["id"]
        directory.mkdir(exist_ok=True)
        page = layout.replace("__TITLE__", project["page"])
        page = page.replace("<!--__CONTENT__-->", (source / "index.html").read_text(encoding="utf-8"))
        (directory / "index.html").write_text(render_page(page, "../", project["id"]), encoding="utf-8")
        for asset in source.iterdir():
            if asset.name != "index.html":
                shutil.copyfile(asset, directory / asset.name)

    moved = (SITE_DIRECTORY / "moved.html").read_text(encoding="utf-8")
    for old, new in MOVED.items():
        (output / old).mkdir(exist_ok=True)
        (output / old / "index.html").write_text(render_page(moved.replace("__TARGET__", new), "../", "saga"), encoding="utf-8")
    for name in ("site.css", "decomp.css"):
        shutil.copyfile(SITE_DIRECTORY.parent / "build" / name, output / name)
    for name in ("favicon.svg", "favicon.png"):
        shutil.copyfile(SHARED_DIRECTORY / "assets" / name, output / name)
    (output / ".nojekyll").touch()
