from datetime import datetime, timezone
from typing import Any

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel

from app.db import get_database
from app.security import get_current_user
from app.services.analytics_service import (
    compute_journey_summary,
    get_or_create_journey,
    log_activity,
    sync_journey_auto_milestones,
)

router = APIRouter(prefix="/api/journey", tags=["Preparation Journey"])


class ToggleTaskRequest(BaseModel):
    completed: bool


@router.get("")
async def get_journey(current_user: dict[str, Any] = Depends(get_current_user)) -> dict[str, Any]:
    db = await get_database()
    await sync_journey_auto_milestones(db, current_user["id"])
    journey_doc = await get_or_create_journey(db, current_user["id"])
    summary = compute_journey_summary(journey_doc.get("stages", []))
    return {"journey": summary}


@router.patch("/stages/{stage_id}/tasks/{task_id}")
async def toggle_journey_task(
    stage_id: str,
    task_id: str,
    payload: ToggleTaskRequest,
    current_user: dict[str, Any] = Depends(get_current_user),
) -> dict[str, Any]:
    db = await get_database()
    journey_doc = await get_or_create_journey(db, current_user["id"])
    stages = journey_doc.get("stages", [])

    found_title = None
    for stage in stages:
        if stage.get("id") == stage_id:
            for task in stage.get("tasks", []):
                if task.get("id") == task_id:
                    task["completed"] = payload.completed
                    found_title = task.get("title")
                    break

    if found_title is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Journey milestone task not found.")

    now = datetime.now(timezone.utc).isoformat()
    await db["journey_progress"].update_one(
        {"user_id": current_user["id"]},
        {"$set": {"stages": stages, "updated_at": now}},
    )

    if payload.completed:
        await log_activity(db, current_user["id"], "journey", f"Completed milestone: {found_title}", 15)

    summary = compute_journey_summary(stages)
    return {"journey": summary, "message": "Milestone updated."}
