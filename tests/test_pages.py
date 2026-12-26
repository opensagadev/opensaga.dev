"""Verify generated page separation, report values, and deployable links."""

from html.parser import HTMLParser
import json
from pathlib import Path
import tempfile
import unittest
from urllib.parse import urlsplit

from scripts.pages import generate_site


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
            "saga-pc": {"totals": {**self.totals, "exact": 100}, "functions": []},
        }
        generate_site(self.output, data)
        assets = self.output / "assets"
        (assets / "d3.min.js").write_text("// test fixture")
        return {
            name: (self.output / name).read_text(encoding="utf-8")
            for name in ("index.html", "saga/index.html", "saga-pc/index.html", "progress/index.html",
                         "play/index.html", "nudat/index.html", "nusave/index.html")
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
                bars = [attrs for tag, attrs in PageElements(home).elements if tag == "progress"]
                self.assertEqual([bar["value"] for bar in bars], [expected, "100.00", "100.00"])
                self.assertIn(f"{expected}%", home)
        order = [home.index(text) for text in ('href="./saga/"', 'href="./saga-pc/"', 'href="https://lb1.dev/"', "Indiana Jones</h3>")]
        self.assertEqual(order, sorted(order))

    def test_each_decompilation_has_its_own_page_and_data(self):
        pages = self.generate()
        for name, repository in (("saga", "opensagadev/saga"), ("saga-pc", "opensagadev/saga-pc")):
            page = pages[f"{name}/index.html"]
            self.assertIn(f'href="https://github.com/{repository}"', page)
            self.assertIn("wasdhjklxyz/lb1", page)
            self.assertNotIn("report_only_function", page)
            self.assertNotRegex(page, r"__[A-Z]+__")
        data = json.loads((self.output / "saga/data.json").read_text())
        self.assertEqual(data["functions"][0][3], "report_only_function")

    def test_old_links_reach_the_player_and_the_progress_page(self):
        pages = self.generate()
        home, moved, player = (pages[name] for name in ("index.html", "progress/index.html", "play/index.html"))
        self.assertIn('new URL("./play/", location.href)', home)
        self.assertIn("player.search = location.search", home)
        self.assertIn('has("obb") ? "../play/" : "../saga/"', moved)
        self.assertIn("next.search = location.search", moved)
        self.assertIn('id="obb-file"', player)
        self.assertIn('id="loading-screen"', player)
        self.assertIn('src="./coi-serviceworker.js"', player)
        self.assertIn('runtimeScript.src = "./saga.js"', player)
        self.assertTrue((self.output / "play/coi-serviceworker.js").is_file())
        self.assertTrue((self.output / ".nojekyll").is_file())
        self.assertFalse((self.output / "coi-serviceworker.js").exists())
        for name, page in pages.items():
            if name != "play/index.html":
                self.assertNotIn("coi-serviceworker.js", page)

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
                styles = "decomp.css" if name in ("index.html", "saga/index.html", "saga-pc/index.html") else "site.css"
                self.assertEqual(stylesheets, [("./" if name == "index.html" else "../") + styles])
                icons = [attrs["href"] for tag, attrs in elements
                         if tag == "link" and attrs.get("rel") == "icon"]
                root = "./" if name == "index.html" else "../"
                self.assertEqual(icons, [root + "favicon.png", root + "favicon.svg"])
                self.assertNotIn("@tailwindcss/browser", html)
                active = [attrs["href"] for tag, attrs in elements
                          if tag == "a" and attrs.get("aria-current") == "page"]
                expected_active = ["./"] if name == "index.html" else ["../" + name.split("/")[0].replace("progress", "saga") + "/"]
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
