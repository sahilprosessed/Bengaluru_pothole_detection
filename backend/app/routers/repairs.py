"""Repair status tracking."""
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from ..database import get_db
from ..models import DamageReport, RepairStatusEnum
from ..schemas import RepairStatusUpdate, DamageReportResponse

router = APIRouter(prefix="/api/repairs", tags=["Repairs"])


@router.patch("/{report_id}", response_model=DamageReportResponse)
def update_repair_status(
    report_id: int,
    update: RepairStatusUpdate,
    db: Session = Depends(get_db),
):
    report = db.query(DamageReport).filter(DamageReport.id == report_id).first()
    if not report:
        raise HTTPException(404, "Report not found")

    try:
        report.repair_status = RepairStatusEnum(update.repair_status)
    except ValueError:
        raise HTTPException(400, f"Invalid status: {update.repair_status}")

    if update.notes:
        report.notes = update.notes
    if update.repair_status == "Completed":
        report.repaired_at = datetime.utcnow()

    db.commit()
    db.refresh(report)
    return report


@router.get("/queue", response_model=list)
def get_repair_queue(db: Session = Depends(get_db)):
    """Get priority-ordered repair queue grouped by status."""
    pending = db.query(DamageReport).filter(
        DamageReport.repair_status == RepairStatusEnum.PENDING
    ).order_by(DamageReport.priority_score.desc()).all()

    in_progress = db.query(DamageReport).filter(
        DamageReport.repair_status == RepairStatusEnum.IN_PROGRESS
    ).order_by(DamageReport.priority_score.desc()).all()

    completed = db.query(DamageReport).filter(
        DamageReport.repair_status == RepairStatusEnum.COMPLETED
    ).order_by(DamageReport.repaired_at.desc()).limit(20).all()

    return [
        {"status": "Pending", "count": len(pending), "reports": [_to_dict(r) for r in pending[:20]]},
        {"status": "In Progress", "count": len(in_progress), "reports": [_to_dict(r) for r in in_progress]},
        {"status": "Completed", "count": len(completed), "reports": [_to_dict(r) for r in completed]},
    ]


def _to_dict(r):
    return {
        "id": r.id, "damage_type": r.damage_type.value if r.damage_type else "",
        "severity": r.severity.value if r.severity else "",
        "priority_score": r.priority_score, "ward_id": r.ward_id,
        "repair_status": r.repair_status.value if r.repair_status else "",
        "detected_at": r.detected_at.isoformat() if r.detected_at else None,
        "original_image_path": r.original_image_path,
        "annotated_image_path": r.annotated_image_path,
    }
