"""What breakeven.py reads from the two sample files, for the website's parser to match.

Run `python3 tests/hands/expected.py` after changing the parser, the stats or
the samples. test_breakeven.py checks expected.json against breakeven.py, and
hands.test.mjs checks site/review/hands.mjs against expected.json.
"""
import json
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent.parent
sys.path.insert(0, str(ROOT))
SAMPLES = {"history": HERE / "history.txt", "example": ROOT / "site" / "review" / "example.txt"}


def read(path):
    from breakeven import parse_hand_histories, player_stats, player_style
    hands = parse_hand_histories(path.read_text("utf-8"))
    return {
        "hands": [{
            "id": h.hand_id, "hero": h.hero, "hole": h.hole, "blinds": [h.small_blind, h.big_blind],
            "currency": h.currency, "net": h.net,
            "decisions": [[d.street, d.board, d.pot, d.to_call, d.opponents, d.action] for d in h.decisions],
            "players": [[n, p.vpip, p.pfr, p.aggressive, p.calls] for n, p in h.players.items()],
        } for h in hands],
        "stats": [[s.name, s.hands, s.vpip, s.pfr, player_style(s)[0]] for s in player_stats(hands)],
    }


def expected():
    """The JSON text, one hand to a line so a diff is readable."""
    def lines(rows):
        return "[\n" + ",\n".join(json.dumps(r) for r in rows) + "\n]"
    return "{\n" + ",\n".join(f'"{name}": {{"hands": {lines(d["hands"])},\n"stats": {lines(d["stats"])}}}'
                              for name, d in ((n, read(p)) for n, p in SAMPLES.items())) + "\n}\n"


if __name__ == "__main__":
    (HERE / "expected.json").write_text(expected(), "utf-8")
