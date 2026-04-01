"""Ward management and ward-wise analytics."""
from typing import List
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from ..database import get_db
from ..models import Ward, DamageReport, SeverityLevel, RepairStatusEnum
from ..schemas import WardCreate, WardResponse, WardStats

router = APIRouter(prefix="/api/wards", tags=["Wards"])


@router.get("/", response_model=List[WardResponse])
def get_wards(db: Session = Depends(get_db)):
    return db.query(Ward).order_by(Ward.ward_number).all()


@router.post("/", response_model=WardResponse)
def create_ward(ward: WardCreate, db: Session = Depends(get_db)):
    db_ward = Ward(**ward.dict())
    db.add(db_ward)
    db.commit()
    db.refresh(db_ward)
    return db_ward


@router.get("/stats", response_model=List[WardStats])
def get_ward_stats(db: Session = Depends(get_db)):
    wards = db.query(Ward).all()
    stats = []
    for w in wards:
        damages = db.query(DamageReport).filter(DamageReport.ward_id == w.id).all()
        stats.append(WardStats(
            ward=w,
            total_damages=len(damages),
            high_severity=sum(1 for d in damages if d.severity == SeverityLevel.HIGH),
            medium_severity=sum(1 for d in damages if d.severity == SeverityLevel.MEDIUM),
            low_severity=sum(1 for d in damages if d.severity == SeverityLevel.LOW),
            pending_repairs=sum(1 for d in damages if d.repair_status == RepairStatusEnum.PENDING),
            completed_repairs=sum(1 for d in damages if d.repair_status == RepairStatusEnum.COMPLETED),
        ))
    return stats
