"""Export reports as PDF or CSV."""
import io
import csv
from fastapi import APIRouter, Depends, Query
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session
from ..database import get_db
from ..models import DamageReport

router = APIRouter(prefix="/api/export", tags=["Export"])


@router.get("/csv")
def export_csv(
    ward_id: int = Query(None),
    db: Session = Depends(get_db),
):
    q = db.query(DamageReport)
    if ward_id:
        q = q.filter(DamageReport.ward_id == ward_id)
    reports = q.order_by(DamageReport.priority_score.desc()).all()

    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow([
        "ID", "Ward ID", "Damage Type", "Severity", "Confidence",
        "Priority Score", "Area (px)", "Latitude", "Longitude",
        "Repair Status", "Detected At"
    ])
    for r in reports:
        writer.writerow([
            r.id, r.ward_id,
            r.damage_type.value if r.damage_type else "",
            r.severity.value if r.severity else "",
            r.confidence_score, r.priority_score, r.area_pixels,
            r.latitude, r.longitude,
            r.repair_status.value if r.repair_status else "",
            r.detected_at.isoformat() if r.detected_at else "",
        ])

    output.seek(0)
    return StreamingResponse(
        iter([output.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=damage_reports.csv"}
    )


@router.get("/pdf")
def export_pdf(
    ward_id: int = Query(None),
    db: Session = Depends(get_db),
):
    q = db.query(DamageReport)
    if ward_id:
        q = q.filter(DamageReport.ward_id == ward_id)
    reports = q.order_by(DamageReport.priority_score.desc()).all()

    buffer = io.BytesIO()
    try:
        from reportlab.lib.pagesizes import A4
        from reportlab.lib import colors
        from reportlab.platypus import SimpleDocTemplate, Table, TableStyle, Paragraph, Spacer
        from reportlab.lib.styles import getSampleStyleSheet

        doc = SimpleDocTemplate(buffer, pagesize=A4)
        styles = getSampleStyleSheet()
        elements = []

        elements.append(Paragraph("Bangalore Pothole Detection - Damage Report", styles['Title']))
        elements.append(Spacer(1, 20))

        data = [["ID", "Ward", "Type", "Severity", "Confidence", "Priority", "Status"]]
        for r in reports[:100]:
            data.append([
                str(r.id), str(r.ward_id),
                r.damage_type.value if r.damage_type else "",
                r.severity.value if r.severity else "",
                f"{r.confidence_score:.2f}",
                f"{r.priority_score:.2f}",
                r.repair_status.value if r.repair_status else "",
            ])

        table = Table(data)
        table.setStyle(TableStyle([
            ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#3b82f6')),
            ('TEXTCOLOR', (0, 0), (-1, 0), colors.white),
            ('ALIGN', (0, 0), (-1, -1), 'CENTER'),
            ('FONTSIZE', (0, 0), (-1, -1), 8),
            ('GRID', (0, 0), (-1, -1), 0.5, colors.grey),
            ('ROWBACKGROUNDS', (0, 1), (-1, -1), [colors.whitesmoke, colors.white]),
        ]))
        elements.append(table)
        doc.build(elements)

    except ImportError:
        buffer.write(b"PDF generation requires reportlab. Install it with: pip install reportlab")

    buffer.seek(0)
    return StreamingResponse(
        buffer,
        media_type="application/pdf",
        headers={"Content-Disposition": "attachment; filename=damage_reports.pdf"}
    )
