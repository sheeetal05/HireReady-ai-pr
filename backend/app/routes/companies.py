"""Routes for listing companies, selecting or randomly allocating a company, and tracking drives."""

from typing import List
from fastapi import APIRouter, Depends, HTTPException, status

from app.core.security import get_current_user, require_student
from app.db.store import store
from app.models.auth import UserPublic
from app.models.company import (
    CompanyProfile,
    DriveSession,
    StartDriveRequest,
    StartDriveResponse,
)

router = APIRouter(prefix="/api", tags=["Companies & Placement Drives"])


@router.get("/companies", response_model=List[CompanyProfile])
def list_companies(current_user: UserPublic = Depends(get_current_user)):
    """Return all available target companies and their round cutoff requirements."""
    return store.list_companies()


@router.post(
    "/drives/start",
    response_model=StartDriveResponse,
    status_code=status.HTTP_201_CREATED,
)
def start_placement_drive(
    payload: StartDriveRequest,
    student: UserPublic = Depends(require_student),
):
    """
    Start a new placement drive for the logged-in student.
    Supports either manual company selection or random company allocation.
    """
    if payload.mode == "manual":
        if not payload.company_id:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Please select a company_id when mode is 'manual'.",
            )
        company = store.get_company_by_id(payload.company_id)
        if not company:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Selected company was not found.",
            )
    else:
        companies = store.list_companies()
        if not companies:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="No companies are currently available for allocation.",
            )
        company = store.get_random_company()

    drive = store.create_drive(
        student={"id": student.id, "name": student.name},
        company=company,
        allocation_mode=payload.mode,
    )
    store.record_activity(
        student_id=student.id,
        event_type="drive_started",
        title=f"Selected {company['name']}",
        description=f"Started placement preparation for {company['role_title']} ({company['package_lpa']}).",
        drive_id=drive["id"],
        company_name=company["name"],
    )
    return StartDriveResponse(drive=drive, company=company)


@router.get("/drives/my", response_model=List[DriveSession])
def get_my_drives(student: UserPublic = Depends(require_student)):
    """Return all placement drives started by the currently logged-in student."""
    return store.list_student_drives(student.id)


@router.get("/drives/{drive_id}", response_model=DriveSession)
def get_drive_details(
    drive_id: str,
    current_user: UserPublic = Depends(get_current_user),
):
    """Fetch a single placement drive session (accessible to the owner or an admin)."""
    drive = store.get_drive_by_id(drive_id)
    if not drive:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Placement drive not found.",
        )

    if current_user.role != "admin" and drive["student_id"] != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You do not have permission to view this placement drive.",
        )

    return drive
