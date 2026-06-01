from sqlalchemy import create_engine
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker
from .config import settings

_connect_args = {}
if "sqlite" in settings.DATABASE_URL:
    _connect_args["check_same_thread"] = False

engine = create_engine(
    settings.DATABASE_URL,
    connect_args=_connect_args,
    pool_pre_ping=True,
)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def init_db():
    from . import models  # noqa
    Base.metadata.create_all(bind=engine)
    _ensure_reporter_columns()


def _ensure_reporter_columns():
    """Add reporter columns to existing databases (SQLite local dev)."""
    from sqlalchemy import inspect, text
    insp = inspect(engine)
    if "damage_reports" not in insp.get_table_names():
        return
    existing = {c["name"] for c in insp.get_columns("damage_reports")}
    alters = []
    if "reporter_name" not in existing:
        alters.append("ADD COLUMN reporter_name VARCHAR(100)")
    if "reporter_contact" not in existing:
        alters.append("ADD COLUMN reporter_contact VARCHAR(50)")
    if not alters:
        return
    with engine.begin() as conn:
        for clause in alters:
            try:
                conn.execute(text(f"ALTER TABLE damage_reports {clause}"))
            except Exception:
                pass
