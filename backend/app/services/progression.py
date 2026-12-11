"""
Round progression rules for HireReady AI placement drives.

Controls how a student initializes a drive and automatically advances
(or gets eliminated) after completing each assessment round.
"""

from datetime import datetime, timezone
from typing import Dict, Tuple

ROUND_ORDER = ("aptitude", "technical", "interview")


def build_initial_round_state(company: dict) -> Tuple[Dict[str, str], Dict[str, int], Dict[str, None]]:
    """Return starting statuses, cutoffs, and empty scores for a new placement drive."""
    round_statuses = {
        "aptitude": "unlocked",
        "technical": "locked",
        "interview": "locked",
    }
    cutoffs = {
        "aptitude": company["aptitude_cutoff"],
        "technical": company["technical_cutoff"],
        "interview": company["interview_cutoff"],
    }
    scores = {
        "aptitude": None,
        "technical": None,
        "interview": None,
    }
    return round_statuses, cutoffs, scores


def apply_round_result(drive: dict, round_name: str, score_percent: float) -> dict:
    """
    Evaluate whether the student cleared the cutoff for `round_name` and
    automatically unlock the next round or mark the drive completed/eliminated.
    """
    if round_name not in ROUND_ORDER:
        raise ValueError(f"Unknown round: {round_name}")

    cutoff = drive["cutoffs"][round_name]
    passed = score_percent >= cutoff

    drive["scores"][round_name] = round(score_percent, 1)
    drive["round_statuses"][round_name] = "passed" if passed else "failed"
    drive["updated_at"] = datetime.now(timezone.utc).isoformat()

    if not passed:
        drive["current_round"] = "eliminated"
        drive["status"] = "eliminated"
        return drive

    round_index = ROUND_ORDER.index(round_name)
    if round_index + 1 < len(ROUND_ORDER):
        next_round = ROUND_ORDER[round_index + 1]
        drive["round_statuses"][next_round] = "unlocked"
        drive["current_round"] = next_round
        drive["status"] = "in_progress"
    else:
        drive["current_round"] = "completed"
        drive["status"] = "selected"

    return drive
