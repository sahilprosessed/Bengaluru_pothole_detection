"""Damage reports CRUD."""
from typing import List, Optional
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from ..database import get_db
from ..models import DamageReport
from ..schemas import DamageReportResponse

router = APIRouter(prefix="/api/reports", tags=["Damage Reports"])


@router.get("/", response_model=List[DamageReportResponse])
def get_reports(
    ward_id: Optional[int] = Query(None),
    severity: Optional[str] = Query(None),
    repair_status: Optional[str] = Query(None),
    skip: int = 0,
    limit: int = 50,
    db: Session = Depends(get_db),
):
    q = db.query(DamageReport)
    if ward_id:
        q = q.filter(DamageReport.ward_id == ward_id)
    if severity:
        q = q.filter(DamageReport.severity == severity)
    if repair_status:
        q = q.filter(DamageReport.repair_status == repair_status)
    q = q.order_by(DamageReport.priority_score.desc())
    return q.offset(skip).limit(limit).all()


@router.get("/{report_id}", response_model=DamageReportResponse)
def get_report(report_id: int, db: Session = Depends(get_db)):
    report = db.query(DamageReport).filter(DamageReport.id == report_id).first()
    if not report:
        from fastapi import HTTPException
        raise HTTPException(404, "Report not found")
    return report
