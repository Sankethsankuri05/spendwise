import json
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

import advisor  # noqa: E402

DATA = {
    "month": "2026-12",
    "incomeCents": 400000,
    "spentCents": 300000,
    "categories": [
        {"key": "RENT", "label": "Rent", "essential": True, "spentCents": 150000, "sharePct": 50.0},
        {"key": "EATING_OUT", "label": "Eating out", "essential": False, "spentCents": 90000, "sharePct": 30.0},
        {"key": "SHOPPING", "label": "Shopping", "essential": False, "spentCents": 60000, "sharePct": 20.0},
    ],
    "scenarios": [
        {"savePct": 10, "targetSavingsCents": 40000, "currentSavingsCents": 100000, "shortfallCents": 0,
         "alreadyMet": True, "uncoveredCents": 0, "cuts": []},
        {"savePct": 30, "targetSavingsCents": 120000, "currentSavingsCents": 100000, "shortfallCents": 20000,
         "alreadyMet": False, "uncoveredCents": 0,
         "cuts": [
             {"key": "EATING_OUT", "label": "Eating out", "cutCents": 12000, "pctOfCategory": 13.3},
             {"key": "SHOPPING", "label": "Shopping", "cutCents": 8000, "pctOfCategory": 13.3},
         ]},
        {"savePct": 60, "targetSavingsCents": 240000, "currentSavingsCents": 100000, "shortfallCents": 140000,
         "alreadyMet": False, "uncoveredCents": 20000,
         "cuts": [{"key": "EATING_OUT", "label": "Eating out", "cutCents": 45000, "pctOfCategory": 50.0}]},
    ],
}


def fake_reply(payload):
    return lambda url, headers, body: {"content": [{"type": "text", "text": payload}]}


class AdvisorTests(unittest.TestCase):
    def test_money_formatting(self):
        self.assertEqual(advisor.money(12000), "$120")
        self.assertEqual(advisor.money(12050), "$120.50")

    def test_rules_name_the_top_category_and_the_cuts(self):
        out = advisor.rule_based(DATA)
        self.assertEqual(out["source"], "rules")
        self.assertIn("Rent", out["overview"])
        met, mid, big = out["scenarios"]
        self.assertIn("already saving", met["tips"][0])
        self.assertIn("Eating out: spend about $120 less", mid["tips"][0])
        self.assertTrue(any("can't cover the last $200" in t for t in big["tips"]))

    def test_no_api_key_uses_rules(self):
        self.assertEqual(advisor.advise(DATA, api_key="")["source"], "rules")

    def test_ai_reply_is_used_and_fenced_json_is_parsed(self):
        reply = "```json\n" + json.dumps({
            "overview": "Dining out is your main lever.",
            "scenarios": [{"savePct": 30, "tips": ["Cut Eating out by $120.", "Trim Shopping by $80."]}],
        }) + "\n```"
        out = advisor.advise(DATA, api_key="k", post=fake_reply(reply))
        self.assertEqual(out["source"], "ai")
        self.assertEqual(out["overview"], "Dining out is your main lever.")
        self.assertEqual(out["scenarios"][1]["tips"][0], "Cut Eating out by $120.")
        # a scenario the model skipped keeps the rule-based tips
        self.assertIn("already saving", out["scenarios"][0]["tips"][0])

    def test_bad_model_reply_falls_back_to_rules(self):
        for bad in ["not json at all", json.dumps({"foo": 1}), json.dumps({"overview": "", "scenarios": []})]:
            self.assertEqual(advisor.advise(DATA, api_key="k", post=fake_reply(bad))["source"], "rules")

    def test_network_failure_falls_back_to_rules(self):
        def boom(url, headers, body):
            raise RuntimeError("network down")
        self.assertEqual(advisor.advise(DATA, api_key="k", post=boom)["source"], "rules")

    def test_prompt_uses_dollars_and_only_given_categories(self):
        prompt = advisor.build_prompt(DATA)
        self.assertIn("Eating out", prompt)
        self.assertIn("120.0", prompt)
        self.assertNotIn("12000", prompt)


if __name__ == "__main__":
    unittest.main()
