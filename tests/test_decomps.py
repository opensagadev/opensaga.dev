"""Check what the progress pages take from a game's matching.json."""
import unittest

from scripts.decomps import read_windows


def function(address, unit, status, percent, size=16, symbol="_name"):
    return {"name": "name", "symbol": symbol, "address": f"{address:#010x}", "units": [unit] if unit else [], "target_size": size,
            "exact_match": status == "exact", "status": status, "objdiff_percent": percent}


class WindowsReportTest(unittest.TestCase):
    def test_libraries_are_drawn_but_not_counted(self):
        rows, totals = read_windows({"functions": [
            function(0x1000, "src/a.cpp", "exact", 100, symbol="?Run@Game@@QAEXXZ"),
            function(0x1010, "src/a.cpp", "different", 50),
            function(0x1020, None, "unwritten", 0),
            function(0x1030, "libcmt.lib:new.obj", "exact", 100),
            function(0x1040, "lib/ogg-vorbis/a.c", "exact", 100),
            function(0x1050, None, "exact", 100),
            {**function(0x1060, None, "unwritten", 0), "library": True},
            function(0x1070, None, "unknown size", 0, size=None),
        ]})
        self.assertEqual([row[2] for row in rows], ["m", "s", "n", "l", "l", "l", "l"])
        self.assertEqual(rows[0][3:5], ["Game::Run", "src/a.cpp"])
        self.assertEqual((totals["matched"], totals["functions"]), (1, 3))
        self.assertAlmostEqual(totals["similar"], 50)
        self.assertAlmostEqual(totals["exact"], 100 / 3)


if __name__ == "__main__":
    unittest.main()
