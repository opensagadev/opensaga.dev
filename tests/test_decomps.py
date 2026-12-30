"""Check what the progress pages take from a game's matching.json."""
import unittest

from scripts.decomps import read_windows


def function(address, unit, status, percent, symbol="_name"):
    return {"name": "name", "symbol": symbol, "address": f"{address:#010x}", "units": [unit] if unit else [], "target_size": 16,
            "exact_match": status == "exact", "status": status, "objdiff_percent": percent}


class WindowsReportTest(unittest.TestCase):
    def setUp(self):
        self.report = {"functions": [
            function(0x1000, "src/a.cpp", "exact", 100, symbol="?Run@Game@@QAEXXZ"),
            function(0x1010, "src/a.cpp", "different", 100),
            function(0x1020, None, "unwritten", 0),
            function(0x1030, "libcmt.lib:new.obj", "exact", 100),
        ], "progress": {"fuzzy_coverage_percent": 61.5, "exact_match_percent": 40.25, "exact_functions": 2, "functions": 4}}

    def test_every_function_is_on_the_map(self):
        rows, _ = read_windows(self.report)
        self.assertEqual([row[2:] for row in rows], [
            ["Game::Run", "src/a.cpp", 100], ["name", "src/a.cpp", 99.99], ["name", None, 0], ["name", None, 100]])

    def test_the_totals_are_the_repository_s_own(self):
        self.assertEqual(read_windows(self.report)[1],
                         {"fuzzy": 61.5, "exact": 40.25, "executable": None, "matched": 2, "functions": 4})
        self.report["progress"]["executable_match_percent"] = 99.5
        self.assertEqual(read_windows(self.report)[1]["executable"], 99.5)


if __name__ == "__main__":
    unittest.main()
