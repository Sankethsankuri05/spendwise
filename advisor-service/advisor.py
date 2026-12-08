"""Spending advice for Spendwise.

With an Anthropic API key, Claude writes the overview and tips. Without one (or if the call
fails for any reason) a deterministic rule-based advisor answers, so the app always works.
The numbers (how much to cut and from where) are decided by the Java backend, never by the model.
"""
from __future__ import annotations

import json
import logging
import os
from typing import Callable

log = logging.getLogger("advisor")

API_URL = "https://api.anthropic.com/v1/messages"
DEFAULT_MODEL = "claude-sonnet-5-5"

HINTS = {
    "EATING_OUT": "Cook at home a few more nights and set a weekly dining-out limit.",
    "SHOPPING": "Add a 48-hour wait before any non-essential purchase.",
    "ENTERTAINMENT": "Pick one or two paid activities a month and look for free options for the rest.",
    "SUBSCRIPTIONS": "Cancel anything you haven't used in the last month.",
    "TRAVEL": "Look at off-peak dates or a closer destination.",
    "OTHER": "Review these transactions for one-off items you could skip.",
}

Post = Callable[[str, dict, dict], dict]


def money(cents: int) -> str:
    dollars = cents / 100
    return f"${dollars:,.0f}" if cents % 100 == 0 else f"${dollars:,.2f}"


def rule_based(data: dict) -> dict:
    cats = data["categories"]
    income, spent = data["incomeCents"], data["spentCents"]

    if cats:
        top = max(cats, key=lambda c: c["spentCents"])
        overview = (
            f"Your biggest spending area this month is {top['label']} at "
            f"{top['sharePct']:.0f}% of your spending ({money(top['spentCents'])})."
        )
    else:
        overview = "No spending is logged yet, so there is nothing to analyze."
    if income > 0 and cats:
        if spent > income:
            overview += " You have spent more than your pay this month."
        else:
            overview += f" You are keeping {(income - spent) / income * 100:.0f}% of your pay."

    scenarios = []
    for s in data["scenarios"]:
        tips: list[str] = []
        if s["alreadyMet"]:
            tips.append(
                f"You are already saving at least {s['savePct']}%. Move {money(s['targetSavingsCents'])} "
                "into savings right after payday so it stays that way."
            )
        else:
            for cut in s["cuts"]:
                hint = HINTS.get(cut["key"], "")
                tips.append(
                    f"{cut['label']}: spend about {money(cut['cutCents'])} less "
                    f"({cut['pctOfCategory']:.0f}% of what you spent there). {hint}".strip()
                )
            if s["uncoveredCents"] > 0:
                tips.append(
                    f"Flexible categories can't cover the last {money(s['uncoveredCents'])}. "
                    "Look at rent, bills or other fixed costs, or at raising your income."
                )
        scenarios.append({"savePct": s["savePct"], "tips": tips})
    return {"source": "rules", "overview": overview, "scenarios": scenarios}


def _dollars(cents: int) -> float:
    return round(cents / 100, 2)


def build_prompt(data: dict) -> str:
    facts = {
        "month": data["month"],
        "pay": _dollars(data["incomeCents"]),
        "spent": _dollars(data["spentCents"]),
        "categories": [
            {"name": c["label"], "essential": c["essential"], "spent": _dollars(c["spentCents"]),
             "sharePct": c["sharePct"]}
            for c in data["categories"]
        ],
        "scenarios": [
            {
                "savePct": s["savePct"],
                "alreadyMet": s["alreadyMet"],
                "shortfall": _dollars(s["shortfallCents"]),
                "suggestedCuts": [{"category": c["label"], "cut": _dollars(c["cutCents"])} for c in s["cuts"]],
                "notCoveredByFlexibleCategories": _dollars(s["uncoveredCents"]),
            }
            for s in data["scenarios"]
        ],
    }
    return (
        "You are a practical, friendly personal-finance coach. Below is one person's spending for a month "
        "(amounts in US dollars) and, for each savings goal, the cuts that have already been calculated.\n\n"
        f"{json.dumps(facts)}\n\n"
        "Write advice that explains those cuts. Rules: use only the numbers and categories given, never "
        "invent new ones; give 2 or 3 specific, realistic tips per scenario, each under 30 words, naming the "
        "category and the dollar amount; if a scenario is already met, say how to protect it; if some amount "
        "is not covered by flexible categories, say fixed costs or income need attention. Add a 1-2 sentence "
        "overview of the month.\n\n"
        'Reply with JSON only, in exactly this shape: {"overview": "...", "scenarios": '
        '[{"savePct": 10, "tips": ["...", "..."]}]}'
    )


def parse_json(text: str) -> dict:
    start, end = text.find("{"), text.rfind("}")
    if start == -1 or end <= start:
        raise ValueError("no JSON object in model reply")
    return json.loads(text[start : end + 1])


def _default_post(url: str, headers: dict, body: dict) -> dict:
    import httpx

    response = httpx.post(url, headers=headers, json=body, timeout=30.0)
    response.raise_for_status()
    return response.json()


def ai_advice(data: dict, api_key: str, model: str, post: Post | None = None) -> dict:
    post = post or _default_post
    reply = post(
        API_URL,
        {"x-api-key": api_key, "anthropic-version": "2023-06-01", "content-type": "application/json"},
        {"model": model, "max_tokens": 1200, "messages": [{"role": "user", "content": build_prompt(data)}]},
    )
    text = "".join(block.get("text", "") for block in reply.get("content", []) if block.get("type") == "text")
    parsed = parse_json(text)

    result = rule_based(data)  # fills any scenario the model skips or garbles
    used = False
    overview = parsed.get("overview")
    if isinstance(overview, str) and overview.strip():
        result["overview"] = overview.strip()[:500]
        used = True
    by_pct = {s["savePct"]: s for s in result["scenarios"]}
    for item in parsed.get("scenarios", []):
        tips = item.get("tips") if isinstance(item, dict) else None
        pct = item.get("savePct") if isinstance(item, dict) else None
        if pct in by_pct and isinstance(tips, list):
            clean = [t.strip()[:300] for t in tips if isinstance(t, str) and t.strip()][:4]
            if clean:
                by_pct[pct]["tips"] = clean
                used = True
    if not used:
        raise ValueError("model reply had no usable advice")
    result["source"] = "ai"
    return result


def advise(data: dict, api_key: str | None = None, model: str | None = None, post: Post | None = None) -> dict:
    key = api_key if api_key is not None else os.environ.get("ANTHROPIC_API_KEY", "")
    if not key:
        return rule_based(data)
    try:
        return ai_advice(data, key, model or os.environ.get("ANTHROPIC_MODEL", DEFAULT_MODEL), post)
    except Exception as error:  # network, auth, bad JSON: never fail the request
        log.warning("AI advice failed (%s); using rule-based advice", error)
        return rule_based(data)
