"""Solapur Pothole Detection System — FastAPI Application."""
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
import os

from .config import settings
from .database import init_db, SessionLocal
from .models import Ward, Road, User, UserRole
from .auth import hash_password
from .routers import upload, reports, wards, repairs, analytics, model_analysis, export

app = FastAPI(
    title=settings.APP_NAME,
    description="AI-powered road damage detection for Solapur Municipal Corporation",
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
)

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Static files for uploaded and annotated images
app.mount("/uploads", StaticFiles(directory=settings.UPLOAD_DIR), name="uploads")
app.mount("/annotated", StaticFiles(directory=settings.ANNOTATED_DIR), name="annotated")

# Register routers
app.include_router(upload.router)
app.include_router(reports.router)
app.include_router(wards.router)
app.include_router(repairs.router)
app.include_router(analytics.router)
app.include_router(model_analysis.router)
app.include_router(export.router)


@app.on_event("startup")
def startup():
    init_db()
    _seed_data()


@app.get("/api/health")
def health_check():
    return {"status": "healthy", "service": settings.APP_NAME}


@app.post("/api/auth/register")
def register(username: str, email: str, full_name: str, password: str, role: str = "engineer"):
    db = SessionLocal()
    try:
        existing = db.query(User).filter(User.username == username).first()
        if existing:
            from fastapi import HTTPException
            raise HTTPException(400, "Username already exists")
        user = User(
            username=username, email=email, full_name=full_name,
            hashed_password=hash_password(password),
            role=UserRole(role) if role in [r.value for r in UserRole] else UserRole.ENGINEER,
        )
        db.add(user)
        db.commit()
        db.refresh(user)
        return {"id": user.id, "username": user.username, "role": user.role.value}
    finally:
        db.close()


@app.post("/api/auth/login")
def login(username: str, password: str):
    from .auth import verify_password, create_access_token
    db = SessionLocal()
    try:
        user = db.query(User).filter(User.username == username).first()
        if not user or not verify_password(password, user.hashed_password):
            from fastapi import HTTPException
            raise HTTPException(401, "Invalid credentials")
        token = create_access_token({"sub": user.username, "role": user.role.value})
        return {
            "access_token": token, "token_type": "bearer",
            "user": {"id": user.id, "username": user.username, "full_name": user.full_name, "role": user.role.value}
        }
    finally:
        db.close()


def _seed_data():
    """Seed initial wards and roads for Solapur."""
    db = SessionLocal()
    try:
        if db.query(Ward).count() > 0:
            return

        solapur_wards = [
            {"name": "Sakhar Peth", "ward_number": 1, "area_sq_km": 3.2, "population": 45000},
            {"name": "Budhwar Peth", "ward_number": 2, "area_sq_km": 2.8, "population": 38000},
            {"name": "Mangalwar Peth", "ward_number": 3, "area_sq_km": 4.1, "population": 52000},
            {"name": "Shukrawar Peth", "ward_number": 4, "area_sq_km": 3.5, "population": 41000},
            {"name": "Sadar Bazaar", "ward_number": 5, "area_sq_km": 2.9, "population": 35000},
            {"name": "Akkalkot Road", "ward_number": 6, "area_sq_km": 5.2, "population": 62000},
            {"name": "Vijapur Road", "ward_number": 7, "area_sq_km": 4.8, "population": 55000},
            {"name": "Jule Solapur", "ward_number": 8, "area_sq_km": 6.1, "population": 71000},
            {"name": "Kumatha Naka", "ward_number": 9, "area_sq_km": 3.7, "population": 43000},
            {"name": "Hotgi Road", "ward_number": 10, "area_sq_km": 5.5, "population": 58000},
        ]

        for ward_data in solapur_wards:
            ward = Ward(**ward_data)
            db.add(ward)
        db.flush()

        # Seed roads
        roads_data = [
            {"name": "Solapur-Pune Highway", "ward_id": 1, "length_km": 4.5, "traffic_level": 9, "latitude": 17.6599, "longitude": 75.9064},
            {"name": "Station Road", "ward_id": 2, "length_km": 2.1, "traffic_level": 8, "latitude": 17.6555, "longitude": 75.9120},
            {"name": "Mangalwar Peth Main Road", "ward_id": 3, "length_km": 3.2, "traffic_level": 7, "latitude": 17.6701, "longitude": 75.9200},
            {"name": "Shukrawar Peth Road", "ward_id": 4, "length_km": 1.8, "traffic_level": 6, "latitude": 17.6650, "longitude": 75.9050},
            {"name": "Sadar Bazaar Road", "ward_id": 5, "length_km": 1.5, "traffic_level": 9, "latitude": 17.6580, "longitude": 75.9150},
            {"name": "Akkalkot Highway", "ward_id": 6, "length_km": 8.2, "traffic_level": 8, "latitude": 17.6400, "longitude": 75.9300},
            {"name": "Vijapur Road", "ward_id": 7, "length_km": 6.5, "traffic_level": 7, "latitude": 17.6800, "longitude": 75.8900},
            {"name": "Jule Solapur Road", "ward_id": 8, "length_km": 5.0, "traffic_level": 6, "latitude": 17.6900, "longitude": 75.8800},
            {"name": "Kumatha Naka Road", "ward_id": 9, "length_km": 2.8, "traffic_level": 5, "latitude": 17.6500, "longitude": 75.9250},
            {"name": "Hotgi Road", "ward_id": 10, "length_km": 7.0, "traffic_level": 7, "latitude": 17.6300, "longitude": 75.9400},
        ]

        for road_data in roads_data:
            road = Road(**road_data)
            db.add(road)

        # Seed admin user
        admin = User(
            username="admin", email="admin@solapur.gov.in",
            full_name="System Administrator",
            hashed_password=hash_password("admin123"),
            role=UserRole.ADMIN,
        )
        db.add(admin)

        engineer = User(
            username="engineer", email="engineer@solapur.gov.in",
            full_name="Municipal Engineer",
            hashed_password=hash_password("engineer123"),
            role=UserRole.ENGINEER,
        )
        db.add(engineer)

        db.commit()
    except Exception:
        db.rollback()
    finally:
        db.close()
