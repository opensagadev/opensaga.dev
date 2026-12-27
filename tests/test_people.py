import unittest

from scripts.people import count


class CountTests(unittest.TestCase):
    def test_lines_go_to_the_ai_that_helped_and_nobody_is_left_out(self):
        lines = count("\n".join((
            "@1\tuiop\tuiop@example.org\t", "", "3\t2\ta.c", "-\t-\tb.png",
            "@2\tAnn\t12+ann@users.noreply.github.com\tClaude Opus <noreply@anthropic.com>", "", "10\t0\ta.c",
            "@2\tAnn\t12+ann@users.noreply.github.com\tClaude <noreply@anthropic.com>\tCodex <codex@openai.com>", "", "4\t4\ta.c",
            "@3\tdependabot[bot]\tbot@example.org\t", "", "9\t9\ta.c",
            "@b85b42da\tAnn\t12+ann@users.noreply.github.com\tClaude <noreply@anthropic.com>", "", "7\t0\ta.c",
        )))
        self.assertEqual(lines, {"wasdhjklxyz": 5, "Claude": 14, "Codex": 4, "ann": 0, "ChristopherJMiller": 7})
