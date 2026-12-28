"""Verify generated page separation, report values, and deployable links."""

from html.parser import HTMLParser
import json
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch
from urllib.parse import urlsplit

from scripts.pages import SITE_DIRECTORY, generate_site, load_groups


class PageElements(HTMLParser):
    def __init__(self, html):
        super().__init__()
        self.elements = []
        self.feed(html)

    def handle_starttag(self, tag, attrs):
        self.elements.append((tag, dict(attrs)))


class PagesTest(unittest.TestCase):
    def setUp(self):
        directory = tempfile.TemporaryDirectory()
        self.addCleanup(directory.cleanup)
        self.output = Path(directory.name) / "site"
        self.totals = {"similar": 44.536, "exact": 7.25, "matched": 1, "functions": 2, "bytes": 5, "total": 69}

    def generate(self):
        data = {
            "saga": {"totals": self.totals, "functions": [[4096, 5, "m", "report_only_function"]]},
            "saga-pc": {"totals": {**self.totals, "exact": 100}, "functions": [[4096, 5, "m", "f"]]},
            "lij1": {"totals": self.totals, "functions": [[4096, 5, "m", "f"]]},
            "lb1": {"totals": {**self.totals, "exact": 100}, "functions": [[4096, 5, "m", "f"]]},
            "lij2": {"totals": self.totals, "functions": [[4096, 5, "m", "f"]]},
            "bionicle": {"totals": self.totals, "functions": [[4096, 5, "m", "f"]]},
            "lsw2": {"totals": self.totals, "functions": [[4096, 5, "m", "f"]]},
        }
        generate_site(self.output, data)
        assets = self.output / "assets"
        (assets / "d3.min.js").write_text("// test fixture")
        return {
            name: (self.output / name).read_text(encoding="utf-8")
            for name in ("index.html", "saga/index.html", "saga-pc/index.html", "lb1/index.html", "lij1/index.html", "lij2/index.html", "lsw2/index.html", "bionicle/index.html", "saga64/index.html",
                         "progress/index.html", "play/index.html", "nudat/index.html", "nusave/index.html", "how/index.html")
        }

    def test_nudat_uses_shared_shell_and_owns_its_worker(self):
        page = self.generate()["nudat/index.html"]
        self.assertIn('src="./app.js"', page)
        self.assertIn('id="archive-file"', page)
        self.assertNotIn("<style", page)
        self.assertTrue((self.output / "nudat/worker.js").is_file())
        self.assertFalse((self.output / "nudat/coi-serviceworker.js").exists())

    def test_nusave_uses_the_shared_shell_and_its_own_worker(self):
        page = self.generate()["nusave/index.html"]
        self.assertIn('id="save-file"', page)
        self.assertIn('id="values-form"', page)
        self.assertNotIn("<style", page)
        self.assertTrue((self.output / "nusave/worker.js").is_file())

    def test_homepage_lists_the_games_with_their_progress(self):
        for percent, expected in ((0, "0.00"), (44.536, "44.54"), (99.999, "99.99"), (100, "100.00")):
            with self.subTest(percent=percent):
                self.totals["similar"] = percent
                home = self.generate()["index.html"]
                self.assertIn(f"<b>{expected}%</b><span>similar</span>", home)
                self.assertEqual(home.count("<b>100.00%</b><span>identical</span>"), 2)
        cards = home[home.index('id="decomp"'):]
        order = [cards.index(text) for text in ('href="./saga-pc/"', 'href="./lb1/"', 'href="./lij1/"', 'href="./lij2/"', 'href="./lsw2/"', 'href="./bionicle/"', 'href="./saga/"',
                                                'href="./saga64/"', 'href="./nudat/"', 'href="./nusave/"',
                                                'href="https://github.com/opensagadev/decomp-tools"')]
        self.assertEqual(order, sorted(order))

    def test_a_project_that_is_only_announced_has_no_link(self):
        groups = load_groups()
        groups[0]["projects"].append({"id": "lsw1", "game": "The Video Game", "about": "In the works", "accent": "#fff"})
        with patch("scripts.pages.load_groups", return_value=groups):
            pages = self.generate()
        self.assertIn("In the works", pages["index.html"])
        for name, page in pages.items():
            self.assertNotIn("lsw1/", page, name)

    def test_each_decompilation_has_its_own_page_and_data(self):
        pages = self.generate()
        for name, repository in (("saga", "opensagadev/saga"), ("saga-pc", "opensagadev/saga-pc"), ("lb1", "opensagadev/lb1"), ("lij1", "opensagadev/lij1"), ("lij2", "opensagadev/lij2"), ("lsw2", "opensagadev/lsw2"), ("bionicle", "opensagadev/bionicle")):
            page = pages[f"{name}/index.html"]
            self.assertIn(f'href="https://github.com/{repository}"', page)
            self.assertIn("LB1 progress site by wasdhjklxyz (GPL-3.0)", page)
            self.assertNotIn("report_only_function", page)
            self.assertNotRegex(page, r"__[A-Z]+__")
        data = json.loads((self.output / "saga/data.json").read_text())
        self.assertEqual(data["functions"][0][3], "report_only_function")

    def test_old_links_reach_the_player_and_the_progress_page(self):
        pages = self.generate()
        self.assertIn('location.replace(`./play/${location.search}`)', pages["index.html"])
        self.assertIn('new URL("../saga/", location.href)', pages["progress/index.html"])
        self.assertIn('new URL("../saga/?play#play", location.href)', pages["play/index.html"])
        self.assertTrue((self.output / ".nojekyll").is_file())

    def test_how_it_works_is_one_page_that_every_other_page_links_to(self):
        for name, page in self.generate().items():
            self.assertEqual('id="demo"' in page, name == "how/index.html", name)
            self.assertIn("how/", page)
        for name in ("how.js", "compilers.js"):
            self.assertTrue((self.output / "how" / name).is_file())

    def test_everyone_who_contributed_is_thanked(self):
        pages = self.generate()
        counted = json.loads((SITE_DIRECTORY / "people.json").read_text(encoding="utf-8"))
        for project in ("saga-pc", "lb1", "lij1", "lij2", "lsw2", "bionicle", "saga"):
            for name in counted[project]:
                self.assertIn(f"<b>{name}</b>", pages["index.html"])
            self.assertNotIn('class="people"', pages[f"{project}/index.html"])  # one list for all of them

    def test_only_sagas_page_has_the_player(self):
        pages = self.generate()
        saga = pages.pop("saga/index.html")
        for name in ("play", "obb-file", "loading-screen", "canvas"):
            self.assertIn(f'id="{name}"', saga)
        self.assertIn('src="./player.js"', saga)
        for name in ("player.js", "coi-serviceworker.js"):
            self.assertTrue((self.output / "saga" / name).is_file())
            self.assertFalse((self.output / name).exists())
        for name, page in pages.items():
            self.assertNotIn("player.js", page, name)
            self.assertNotIn('id="canvas"', page, name)

    def test_internal_links_work_under_a_project_subdirectory(self):
        pages = self.generate()
        for name, html in pages.items():
            with self.subTest(page=name):
                self.assertNotIn("<!--__", html)
                self.assertNotIn("__ROOT__", html)
                elements = PageElements(html).elements
                self.assertEqual(sum(tag == "nav" and attrs.get("aria-label") == "Main navigation"
                                     for tag, attrs in elements), 1)
                self.assertEqual(sum(tag == "footer" and attrs.get("class") == "site-footer"
                                     for tag, attrs in elements), 1)
                stylesheets = [attrs["href"] for tag, attrs in elements
                               if tag == "link" and attrs.get("rel") == "stylesheet"]
                styles = "decomp.css" if name in ("index.html", "saga/index.html", "saga-pc/index.html", "lb1/index.html", "lij1/index.html", "lij2/index.html", "lsw2/index.html", "bionicle/index.html", "saga64/index.html", "how/index.html") else "site.css"
                self.assertEqual(stylesheets, [("./" if name == "index.html" else "../") + styles])
                icons = [attrs["href"] for tag, attrs in elements
                         if tag == "link" and attrs.get("rel") == "icon"]
                root = "./" if name == "index.html" else "../"
                self.assertEqual(icons, [root + "favicon.png", root + "favicon.svg"])
                self.assertNotIn("@tailwindcss/browser", html)
                active = [attrs["href"] for tag, attrs in elements
                          if tag == "a" and attrs.get("aria-current") == "page"]
                route = name.split("/")[0]
                expected_active = [] if name in ("index.html", "how/index.html") else [f"../{'saga' if route in ('progress', 'play') else route}/"]
                self.assertEqual(active, expected_active)
                for tag, attrs in elements:
                    for attr in ("href", "src"):
                        if attr not in attrs:
                            continue
                        url = urlsplit(attrs[attr])
                        if url.scheme or url.netloc:
                            continue
                        self.assertFalse(url.path.startswith("/"), attrs[attr])
                        target = self.output / name
                        if url.path:
                            target = target.parent / url.path
                        if target.is_dir():
                            target /= "index.html"
                        self.assertTrue(target.is_file(), f"{name}: {attrs[attr]}")
                        if url.fragment:
                            self.assertIn(f'id="{url.fragment}"', target.read_text(encoding="utf-8"))


if __name__ == "__main__":
    unittest.main()
