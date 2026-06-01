"""Bangalore Pothole Detection System — FastAPI Application."""
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from .config import settings
from .database import init_db, SessionLocal
from .models import Ward, Road, User, UserRole
from .auth import hash_password
from .routers import upload, reports, wards, repairs, analytics, model_analysis, export
from .city_config import BANGALORE_WARDS, BANGALORE_ROADS, CITY_NAME, MUNICIPALITY

app = FastAPI(
    title=settings.APP_NAME,
    description=f"AI-powered road damage detection for {MUNICIPALITY}, {CITY_NAME}",
    version="2.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.mount("/uploads", StaticFiles(directory=settings.UPLOAD_DIR), name="uploads")
app.mount("/annotated", StaticFiles(directory=settings.ANNOTATED_DIR), name="annotated")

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
    return {"status": "healthy", "service": settings.APP_NAME, "city": CITY_NAME}


@app.get("/api/city")
def city_info():
    from .city_config import DEFAULT_LAT, DEFAULT_LNG, MAP_ZOOM, BOUNDS
    return {
        "name": CITY_NAME,
        "municipality": MUNICIPALITY,
        "center": {"lat": DEFAULT_LAT, "lng": DEFAULT_LNG},
        "zoom": MAP_ZOOM,
        "bounds": BOUNDS,
    }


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
    """Seed initial wards and roads for Bangalore."""
    db = SessionLocal()
    try:
        if db.query(Ward).count() > 0:
            return

        for ward_data in BANGALORE_WARDS:
            db.add(Ward(
                name=ward_data["name"],
                ward_number=ward_data["ward_number"],
                area_sq_km=ward_data["area_sq_km"],
                population=ward_data["population"],
            ))
        db.flush()

        for road_data in BANGALORE_ROADS:
            db.add(Road(**road_data))

        db.add(User(
            username="admin", email="admin@bbmp.gov.in",
            full_name="System Administrator",
            hashed_password=hash_password("admin123"),
            role=UserRole.ADMIN,
        ))
        db.add(User(
            username="engineer", email="engineer@bbmp.gov.in",
            full_name="Municipal Engineer",
            hashed_password=hash_password("engineer123"),
            role=UserRole.ENGINEER,
        ))

        db.commit()
    except Exception:
        db.rollback()
    finally:
        db.close()
