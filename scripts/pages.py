#!/usr/bin/env python3
"""Render the front page, one page per project, and the redirects from old addresses."""

from __future__ import annotations

import json
import shutil
from html import escape
from pathlib import Path

try:
    from scenes import render_scene
except ImportError:  # the tests import this as scripts.pages
    from scripts.scenes import render_scene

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


def icon(name):
    """An icon from shared/assets; the platforms' ones carry their name as title."""
    return (SHARED_DIRECTORY / "assets" / f"{name}.svg").read_text(encoding="utf-8").strip()


def _icons(project):
    """The platforms a project is for, or what a tool works on."""
    icons = "".join(icon(name) for name in project.get("icons", ()))
    return f'<i class="icons">{icons}</i>' if icons else ""


def _exists(project):
    return "headline" in project or "page" in project


def render_header(root, current_page, sections=()):
    """`sections` are the anchors and labels of a long page."""
    header = (SHARED_DIRECTORY / "header.html").read_text(encoding="utf-8")
    for name in ("logo", "discord", "github"):
        header = header.replace(f"<!--__{name.upper()}__-->", icon(name))
    menu, github = [], "opensagadev"
    for group in load_groups():
        entries = []
        for project in group["projects"]:
            text = f'<b>{project["id"]}</b><small>{escape(project["game"])}</small>'
            style = f'style="--c: {project["accent"]}"'
            if project["id"] == current_page:
                github = project["repo"]
            if _exists(project):
                current = ' aria-current="page"' if project["id"] == current_page else ""
                entries.append(f'<a href="{root}{project["id"]}/" {style}{current}>{text}</a>')
            else:
                entries.append(f'<span {style}>{text}</span>')
        menu.append(f'<div><h2>{group["name"]}</h2>{"".join(entries)}</div>')
    links = "".join(f'<a href="#{anchor}">{label}</a>' for anchor, label in sections)
    links += f'<a href="{root}how/"{current_page == "how" and ' aria-current="page"' or ""}>How it works</a>'
    header = header.replace("<!--__NAVIGATION__-->", "".join(menu)).replace("<!--__SECTIONS__-->", links)
    return header.replace("<!--__CURRENT__-->", "Projects" if current_page in ("home", "how") else current_page).replace("__GITHUB__", github)


def render_page(html, root, current_page, styles="site", sections=()):
    html = html.replace("<!--__HEADER__-->", render_header(root, current_page, sections))
    for name in ("head", "footer"):
        html = html.replace(f"<!--__{name.upper()}__-->", (SHARED_DIRECTORY / f"{name}.html").read_text(encoding="utf-8"))
    return html.replace("__ROOT__", root).replace("__STYLES__", styles)


def _split(blocks, x, y, width, height):
    """Divide a rectangle among (size, value) blocks, largest first, keeping the pieces close to square."""
    if len(blocks) == 1:
        yield blocks[0][1], x, y, width, height
        return
    total, first, cut = sum(size for size, _ in blocks), 0, 0
    while cut < len(blocks) - 1 and (not cut or first + blocks[cut][0] / 2 < total / 2):
        first += blocks[cut][0]
        cut += 1
    share = first / total
    if width >= height:
        yield from _split(blocks[:cut], x, y, width * share, height)
        yield from _split(blocks[cut:], x + width * share, y, width * (1 - share), height)
    else:
        yield from _split(blocks[:cut], x, y, width, height * share)
        yield from _split(blocks[cut:], x, y + height * share, width, height * (1 - share))


def render_map(payload, width=640, height=130):
    """A block for every source file, by size, filled from below: identical code bright, similar code dim, the rest empty."""
    folders = {}
    for _, size, state, _, *rest in payload["functions"]:
        if state == "l":
            continue
        unit = payload["units"][rest[0]].removeprefix("src/") if rest and rest[0] is not None else "other/none"
        file = folders.setdefault(unit.split("/")[0] if "/" in unit else "src", {}).setdefault(unit, [0, 0, 0])
        file[0] += size
        file[1] += size if state == "m" else 0
        file[2] += size * (1 if state == "m" else rest[1] / 100 if len(rest) > 1 else 0)
    ranked = sorted(((sum(file[0] for file in files.values()), name) for name, files in folders.items()), reverse=True)
    paths = {"empty": [], "similar": [], "a": [], "b": [], "c": []}
    for name, *place in _split(ranked, 0, 0, width, height):
        files = sorted(((size, (unit, exact / size, similar / size)) for unit, (size, exact, similar) in folders[name].items()), reverse=True)
        for (unit, exact, similar), x, y, wide, high in _split(files, *place):
            wide, high = max(wide - 1.4, .4), max(high - 1.4, .4)
            # three close tones keep neighbouring files apart
            for part, share in (("empty", 1), ("similar", similar), ("abc"[sum(unit.encode()) % 3], exact)):
                if share and (share < 1 or part != "empty" or exact < 1) and (part != "similar" or similar > exact):
                    paths[part].append(f"M{x:.1f} {y + high:.1f}h{wide:.1f}v{-high * share:.1f}h{-wide:.1f}z")
    layers = "".join(f'<path class="{part}" d="{"".join(path)}"/>' for part, path in paths.items() if path)
    return f'<svg class="map" viewBox="0 0 {width} {height}" aria-hidden="true">{layers}</svg>'


def _title(project):
    series = project.get("series", "")
    return escape(f'{series}{" " if series.endswith("®") else ": "}{project["game"]}' if series else project["game"])


def render_card(project, payload):
    """One project on the front page; without a page of its own it is only announced."""
    text = {key: escape(value) for key, value in project.items() if isinstance(value, str)}
    name = text["id"]
    if _exists(project):
        name = f'<a href="./{name}/">{name}</a>'
    head = f'<h3>{name}<small>{_title(project)}</small></h3>{_icons(project)}'
    if payload:
        totals = payload["totals"]
        value = percent(totals[project["headline"]])
        label = "similar" if project["headline"] == "similar" else "identical"
        body = (f'{render_map(payload)}<div class="big"><b>{value}%</b><span>{label}</span>'
                f'<span class="count">{totals["matched"]:,} of {totals["functions"]:,} functions</span></div>')
    else:
        body = f'<p>{text["about"]}</p>'
    return f'<article class="card{"" if _exists(project) else " soon"}" style="--accent: {text["accent"]}">{head}{body}</article>'


def render_home(data):
    sections = []
    for group in load_groups():
        cards = "\n".join(render_card(project, data.get(project["id"])) for project in group["projects"])
        sections.append(f'<section class="block wrap" id="{group["id"]}"><h2>{group["title"]}</h2>'
                        f'<p class="sub">{escape(group["about"])}</p><div class="cards {group["id"]}">{cards}</div></section>')
    home = (SITE_DIRECTORY / "home.html").read_text(encoding="utf-8")
    home = home.replace("<!--__PROJECTS__-->", "\n".join(sections)).replace("<!--__SCENE__-->", render_scene("worlds"))
    home = home.replace("__REPOS__", " ".join(project["repo"] for group in load_groups() for project in group["projects"] if "repo" in project))
    sections = [(group["id"], group["name"]) for group in load_groups()] + [("faq", "Questions")]
    return render_page(home, "./", "home", "decomp", sections)


def render_decomp(project, totals):
    page = (DECOMP_DIRECTORY / "index.html").read_text(encoding="utf-8")
    for name in ("play", "credits"):
        fragment = DECOMP_DIRECTORY / project["id"] / f"{name}.html"
        page = page.replace(f"<!--__{name.upper()}__-->", fragment.read_text(encoding="utf-8") if fragment.exists() else "")
    sections = [("map", "Map"), ("progress", "Progress"), ("credits", "Credits")]
    faq = DECOMP_DIRECTORY / project["id"] / "faq.html"
    questions = ""
    if faq.exists():  # what only concerns this game; the rest is answered on the front page
        sections.insert(2, ("faq", "Questions"))
        questions = (f'<section class="block wrap" id="faq">\n  <h2 class="reveal">About <i>{project["id"]}</i></h2>\n'
                     f'  <div class="panel faq reveal">\n{faq.read_text(encoding="utf-8")}  </div>\n</section>\n')
    page = page.replace("<!--__FAQ__-->", questions)
    button = ""
    if 'id="play"' in page:
        sections.insert(0, ("play", "Play"))
        button = '<div class="actions"><a class="btn" href="#play">Play in the browser</a></div>'
    page = page.replace("<!--__PLAY_BUTTON__-->", button)
    page = page.replace("<!--__SCENE__-->", render_scene(project["scene"])).replace("<!--__PLATFORM__-->", _icons(project)).replace("<!--__TITLE__-->", _title(project))
    for name, value in (
        ("NAME", project["id"]), ("GAME", project["game"]), ("SERIES", project["series"]), ("LABEL", "similar" if project["headline"] == "similar" else "identical"),
        ("PLATFORM", project["icons"][0].title()), ("REPO", project["repo"]), ("ACCENT", project["accent"]),
        ("HEADLINE", percent(totals[project["headline"]])),
    ):
        page = page.replace(f"__{name}__", escape(value))
    return render_page(page, "../", project["id"], "decomp", sections)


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
        styles = "site"
        if "scene" in project:
            styles = "decomp"
            page = page.replace("<!--__SCENE__-->", render_scene(project["scene"])).replace("<!--__PLATFORM__-->", _icons(project)).replace("<body", f'<body style="--accent: {project["accent"]}"', 1)
        (directory / "index.html").write_text(render_page(page, "../", project["id"], styles), encoding="utf-8")
        for asset in source.iterdir():
            if asset.name != "index.html":
                shutil.copyfile(asset, directory / asset.name)

    how = output / "how"
    how.mkdir(exist_ok=True)
    page = (SITE_DIRECTORY / "how/index.html").read_text(encoding="utf-8")
    for name in ("windows", "android"):
        page = page.replace(f"<!--__{name.upper()}__-->", icon(name))
    (how / "index.html").write_text(render_page(page, "../", "how", "decomp"), encoding="utf-8")
    for script in (SITE_DIRECTORY / "how").glob("*.js"):
        shutil.copyfile(script, how / script.name)

    moved = (SITE_DIRECTORY / "moved.html").read_text(encoding="utf-8")
    for old, new in MOVED.items():
        (output / old).mkdir(exist_ok=True)
        (output / old / "index.html").write_text(render_page(moved.replace("__TARGET__", new), "../", "saga"), encoding="utf-8")
    for name in ("site.css", "decomp.css"):
        shutil.copyfile(SITE_DIRECTORY.parent / "build" / name, output / name)
    for name in ("favicon.svg", "favicon.png"):
        shutil.copyfile(SHARED_DIRECTORY / "assets" / name, output / name)
    (output / ".nojekyll").touch()
