#!/usr/bin/env python3
"""Render the front page, one page per project, and the redirects from old addresses."""

from __future__ import annotations

import json
import shutil
from collections import Counter
from html import escape
from pathlib import Path

try:
    from people import TOOLS
    from scenes import render_front, render_scene
except ImportError:  # the tests import this as scripts.pages
    from scripts.people import TOOLS
    from scripts.scenes import render_front, render_scene

SITE_DIRECTORY = Path(__file__).resolve().parents[1] / "site"
SHARED_DIRECTORY = SITE_DIRECTORY / "shared"
DECOMP_DIRECTORY = SITE_DIRECTORY / "decomp"
AIS = {name for name, _ in TOOLS}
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
    header = header.replace("<!--__NAVIGATION__-->", "".join(menu)).replace("<!--__SECTIONS__-->", links)
    return header.replace("<!--__CURRENT__-->", "Projects" if current_page in ("home", "how") else current_page).replace("__GITHUB__", github)


def render_page(html, root, current_page, styles="site", sections=()):
    html = html.replace("<!--__HEADER__-->", render_header(root, current_page, sections))
    for name in ("head", "footer"):
        html = html.replace(f"<!--__{name.upper()}__-->", (SHARED_DIRECTORY / f"{name}.html").read_text(encoding="utf-8"))
    for name in ("logo", "discord", "github", "how", "questions"):
        html = html.replace(f"<!--__{name.upper()}__-->", icon(name))
    return html.replace("__ROOT__", root).replace("__STYLES__", styles)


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
        bar = (f'<div class="bar"><u style="width: {totals["exact"]:.2f}%"></u>'
               f'<u style="width: {totals["similar"] - totals["exact"]:.2f}%"></u></div>')
        body = (f'{bar}<div class="big"><b>{value}%</b><span>{label}</span>'
                f'<span class="count">{totals["matched"]:,} of {totals["functions"]:,} functions</span></div>')
    else:
        body = f'<p>{text["about"]}</p>'
    return f'<article class="card{"" if _exists(project) else " soon"}" style="--accent: {text["accent"]}">{head}{body}</article>'


def render_people(projects):
    """The AIs with the lines they changed, then the people in the same order but without a number (scripts/people.py counts)."""
    counted = json.loads((SITE_DIRECTORY / "people.json").read_text(encoding="utf-8"))
    lines = Counter()
    for project in projects:
        lines.update(counted.get(project["id"], {}))
    accounts = {"GLM": "zai-org", "Mistral Vibe": "mistralai", "Qwen": "QwenLM", "pasdalover": None}  # None: no page on GitHub
    tools, people = [], []
    for name, count in sorted(lines.items(), key=lambda entry: (-entry[1], entry[0].lower())):
        account, tool = accounts.get(name, name), name in AIS
        link, picture = f"https://github.com/{account}", f"https://github.com/{account}.png?size=88"
        if name == "Copilot":  # its picture belongs to its app, not to an account
            link, picture = "https://github.com/features/copilot", "https://avatars.githubusercontent.com/in/1143301?s=88"
        text = f'<span><b>{escape(name)}</b>{f"<small>{count:,} lines</small>" if tool else ""}</span>'
        (tools if tool else people).append(
            f'<a href="{escape(link)}"><img src="{escape(picture)}" width="44" height="44" alt="" loading="lazy">{text}</a>'
            if account else f"<div>{text}</div>")
    return "\n".join(f'<div class="people">{"".join(group)}</div>' for group in (tools, people) if group)


def render_home(data):
    sections = []
    for group in load_groups():
        cards = "\n".join(render_card(project, data.get(project["id"])) for project in group["projects"])
        sections.append(f'<section class="block wrap" id="{group["id"]}"><h2>{group["title"]}</h2>'
                        f'<p class="sub">{escape(group["about"])}</p><div class="cards {group["id"]}">{cards}</div></section>')
    home = (SITE_DIRECTORY / "home.html").read_text(encoding="utf-8")
    home = home.replace("<!--__PROJECTS__-->", "\n".join(sections)).replace("<!--__SCENE__-->", render_front("./"))
    home = home.replace("<!--__PEOPLE__-->", render_people([project for group in load_groups() for project in group["projects"]]))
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
    page = page.replace("<!--__SCENE__-->", render_scene(project["scene"], "../")).replace("<!--__PLATFORM__-->", _icons(project)).replace("<!--__TITLE__-->", _title(project)).replace("<!--__PEOPLE__-->", render_people([project]))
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
            page = page.replace("<!--__SCENE__-->", render_scene(project["scene"], "../")).replace("<!--__PLATFORM__-->", _icons(project)).replace("<body", f'<body style="--accent: {project["accent"]}"', 1)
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
    shutil.copyfile(SHARED_DIRECTORY / "licenses.txt", output / "licenses.txt")
    for name in ("favicon.svg", "favicon.png"):
        shutil.copyfile(SHARED_DIRECTORY / "assets" / name, output / name)
    shutil.copytree(SHARED_DIRECTORY / "worlds", output / "worlds", ignore=shutil.ignore_patterns("*.json"), dirs_exist_ok=True)
    shutil.copytree(SHARED_DIRECTORY / "scenes", output / "scenes", ignore=shutil.ignore_patterns("*.css"), dirs_exist_ok=True)
    shutil.copyfile(SHARED_DIRECTORY / "worlds.js", output / "worlds.js")
    (output / ".nojekyll").touch()
