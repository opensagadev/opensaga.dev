#!/usr/bin/env python3
"""Render the front page, the decompilations' progress pages, and the tools."""

from __future__ import annotations

import json
import random
import shutil
from html import escape
from pathlib import Path


SITE_DIRECTORY = Path(__file__).resolve().parents[1] / "site"
SHARED_DIRECTORY = SITE_DIRECTORY / "shared"
DECOMP_DIRECTORY = SITE_DIRECTORY / "decomp"


COI_SERVICE_WORKER = r"""if (typeof window === "undefined") {
  self.addEventListener("install", () => self.skipWaiting());
  self.addEventListener("activate", event => event.waitUntil(self.clients.claim()));
  self.addEventListener("fetch", event => {
    // Only browsing contexts and workers need synthetic isolation headers.
    // Leave downloads to the browser so long OBB streams do not depend on
    // the service worker lifetime. Returning without respondWith bypasses it.
    if (!["document", "worker", "sharedworker"].includes(event.request.destination)) return;
    if (event.request.cache === "only-if-cached" && event.request.mode !== "same-origin") return;
    event.respondWith(fetch(event.request).then(response => {
      if (response.status === 0) return response;
      const headers = new Headers(response.headers);
      headers.set("Cross-Origin-Embedder-Policy", "require-corp");
      headers.set("Cross-Origin-Opener-Policy", "same-origin");
      headers.set("Cross-Origin-Resource-Policy", "same-origin");
      return new Response(response.body, {
        status: response.status,
        statusText: response.statusText,
        headers,
      });
    }));
  });
} else {
  window.sagaIsolationReady = new Promise((resolve, reject) => {
    const reloadKey = "saga-isolation-reload";
    if (window.crossOriginIsolated) {
      sessionStorage.removeItem(reloadKey);
      resolve();
      return;
    }
    if (!window.isSecureContext || !("serviceWorker" in navigator)) {
      reject(new Error("This build needs service workers and a secure browser window. Open the HTTPS site in a normal window; private browsing may disable service workers."));
      return;
    }
    let reloading = false;
    function reloadWhenControlled() {
      if (!navigator.serviceWorker.controller || reloading) return;
      try {
        if (sessionStorage.getItem(reloadKey)) {
          reject(new Error("Browser isolation setup failed after reloading. Allow service workers/site storage for this site, then reload in a normal browser window."));
          return;
        }
        reloading = true;
        sessionStorage.setItem(reloadKey, "1");
        location.reload();
      } catch (error) {
        reject(error);
      }
    }
    navigator.serviceWorker.addEventListener("controllerchange", reloadWhenControlled);
    navigator.serviceWorker.register("./coi-serviceworker.js").then(reloadWhenControlled, error => {
      reject(new Error(`Browser isolation setup failed: ${error.message}. Allow service workers/site storage for this site and reload.`));
    });
  });
  window.sagaIsolationReady.catch(() => {});
}
"""



def percent(value):
    """Two decimals; 100.00 only when nothing is left."""
    return f"{value if value >= 100 else min(value, 99.99):.2f}"


def render_scene():
    """The heroes' sky: stars, a planet and a few studs, the same in every build."""
    rng = random.Random(1977)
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
    return (
        '<div class="scene" aria-hidden="true"><svg viewBox="0 0 1600 800" preserveAspectRatio="xMidYMid slice">'
        f'{stars}</svg><div class="planet"></div>{studs}</div>'
    )


def load_decomps():
    return json.loads((SITE_DIRECTORY / "decomps.json").read_text(encoding="utf-8"))


def render_game_card(decomp, totals):
    """One game on the front page: a page of ours, a page elsewhere, or neither yet."""
    text = {key: escape(value) for key, value in decomp.items() if isinstance(value, str)}
    name = " · ".join(filter(None, (text.get("name"), text["series"], text.get("platform"))))
    game = text["game"]
    if totals:
        href, label = f"./{decomp['id']}/", "similar" if decomp["headline"] == "similar" else "identical"
        value = percent(totals[decomp["headline"]])
        detail = f"{totals['matched']:,} of {totals['functions']:,} functions identical"
    elif "url" in decomp:
        href, label, value, detail = text["url"], "identical", percent(decomp["exact"]), "On its own site"
    else:
        return (f'          <article class="card" style="--accent: {decomp["accent"]}"><h3><small>{name}</small>{game}</h3>'
                f'<p class="soon">{text["about"]}</p></article>')
    return f"""          <article class="card" style="--accent: {decomp['accent']}">
            <h3><small>{name}</small><a href="{href}">{game}</a></h3>
            <p>{text['about']}</p>
            <div class="big"><span>of the game's code is {label}</span><b>{value}%</b></div>
            <progress max="100" value="{value}" aria-label="{text['id']}: {label}">{value}%</progress>
            <div class="foot"><span>{detail}</span><a href="https://github.com/{text['repo']}">{text['repo']} ↗</a></div>
          </article>"""


def render_decomp(decomp, totals):
    page = (DECOMP_DIRECTORY / "index.html").read_text(encoding="utf-8")
    fragments = DECOMP_DIRECTORY / decomp["id"]
    for name in ("start", "faq"):
        page = page.replace(f"<!--__{name.upper()}__-->", (fragments / f"{name}.html").read_text(encoding="utf-8"))
    for name, value in (
        ("NAME", decomp["id"]), ("GAME", decomp["game"]), ("SERIES", decomp["series"]),
        ("PLATFORM", decomp["platform"]), ("REPO", decomp["repo"]), ("ACCENT", decomp["accent"]),
        ("HEADLINE", percent(totals[decomp["headline"]])),
    ):
        page = page.replace(f"__{name}__", escape(value))
    return render_page(page, "../", decomp["id"], "decomp")


def render_header(root, current_page):
    header = (SHARED_DIRECTORY / "header.html").read_text(encoding="utf-8")
    for name in ("logo", "discord", "github"):
        icon = (SHARED_DIRECTORY / "assets" / f"{name}.svg").read_text(encoding="utf-8")
        if name != "logo":
            icon = icon.replace("<svg ", '<svg aria-hidden="true" ')
        header = header.replace(f"<!--__{name.upper()}__-->", icon)
    header = header.replace("__ROOT__", root)
    apps = json.loads((SITE_DIRECTORY / "apps.json").read_text())
    links = []
    for app in apps:
        current = ' aria-current="page"' if current_page == app["id"] else ""
        links.append(f'<a href="{root}{app["route"]}"{current}>{app["label"]}</a>')
    header = header.replace("<!--__NAVIGATION__-->", "\n".join(links))
    return header


def render_page(html, root, current_page, styles="site"):
    html = html.replace("<!--__HEADER__-->", render_header(root, current_page))
    for name, path in (
        ("HEAD", "head.html"),
        ("FOOTER", "footer.html"),
        ("LOGO", "assets/logo.svg"),
    ):
        html = html.replace(
            f"<!--__{name}__-->",
            (SHARED_DIRECTORY / path).read_text(encoding="utf-8"),
        )
    html = html.replace("<!--__SCENE__-->", render_scene())
    return html.replace("__ROOT__", root).replace("__STYLES__", styles)


def generate_site(output, data):
    """Write every page; `data` maps a decompilation's id to its progress data."""
    output.mkdir(parents=True, exist_ok=True)
    decomps = load_decomps()
    cards = [render_game_card(decomp, data[decomp["id"]]["totals"] if decomp["id"] in data else None) for decomp in decomps]
    home = (SITE_DIRECTORY / "home.html").read_text(encoding="utf-8")
    home = home.replace("<!--__GAMES__-->", "\n".join(cards))
    (output / "index.html").write_text(render_page(home, "./", "home", "decomp"), encoding="utf-8")
    for decomp in decomps:
        if decomp["id"] not in data:
            continue
        directory = output / decomp["id"]
        directory.mkdir(exist_ok=True)
        payload = data[decomp["id"]]
        (directory / "index.html").write_text(render_decomp(decomp, payload["totals"]), encoding="utf-8")
        (directory / "data.json").write_text(json.dumps(payload, separators=(",", ":")), encoding="utf-8")
    assets = output / "assets/decomp"
    assets.mkdir(parents=True, exist_ok=True)
    for asset in (*DECOMP_DIRECTORY.glob("*.js"), *(DECOMP_DIRECTORY / "vendor").iterdir()):
        shutil.copyfile(asset, assets / asset.name)
    # The progress explorer's address before every decompilation had its own page
    (output / "progress").mkdir(exist_ok=True)
    moved = (SITE_DIRECTORY / "moved.html").read_text(encoding="utf-8")
    (output / "progress/index.html").write_text(render_page(moved, "../", "saga"), encoding="utf-8")
    for name in ("site.css", "decomp.css"):
        shutil.copyfile(SITE_DIRECTORY.parent / "build" / name, output / name)
    for name in ("favicon.svg", "favicon.png"):
        shutil.copyfile(SHARED_DIRECTORY / "assets" / name, output / name)
    player_directory = output / "play"
    player_directory.mkdir(exist_ok=True)
    player = (SITE_DIRECTORY / "apps/play/index.html").read_text(encoding="utf-8")
    player = render_page(player, "../", "play")
    (player_directory / "index.html").write_text(player, encoding="utf-8")
    with (player_directory / "coi-serviceworker.js").open(
        "w", encoding="utf-8"
    ) as service_worker_file:
        service_worker_file.write(COI_SERVICE_WORKER)
    apps = json.loads((SITE_DIRECTORY / "apps.json").read_text())
    for app in apps:
        if "title" not in app or app["id"] in {"home", "play"}:
            continue
        directory = output / app["route"]
        directory.mkdir(parents=True, exist_ok=True)
        content = (SITE_DIRECTORY / "apps" / app["id"] / "index.html").read_text()
        layout = (SHARED_DIRECTORY / "layout.html").read_text()
        content_class = "" if app.get("sectioned") else "site-container"
        if app.get("wide") and not app.get("sectioned"):
            content_class += " site-container-wide"
        layout = layout.replace("__CONTENT_CLASS__", content_class)
        layout = layout.replace("__TITLE__", app["title"]).replace("<!--__CONTENT__-->", content)
        (directory / "index.html").write_text(render_page(layout, "../" * len(Path(app["route"]).parts), app["id"]), encoding="utf-8")
        for asset in (SITE_DIRECTORY / "apps" / app["id"]).glob("*.js"):
            shutil.copyfile(asset, directory / asset.name)
    (output / ".nojekyll").touch()
    shutil.copyfile(SITE_DIRECTORY / "apps/nudat/example.dat", output / "nudat/example.dat")
