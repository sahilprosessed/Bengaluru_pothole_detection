"""Backend API tests."""
import pytest
from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)


def test_health():
    r = client.get("/api/health")
    assert r.status_code == 200
    assert r.json()["status"] == "healthy"


def test_get_wards():
    r = client.get("/api/wards/")
    assert r.status_code == 200
    data = r.json()
    assert len(data) >= 10  # Seeded 10 wards


def test_ward_stats():
    r = client.get("/api/wards/stats")
    assert r.status_code == 200


def test_dashboard_analytics():
    r = client.get("/api/analytics/dashboard")
    assert r.status_code == 200
    data = r.json()
    assert "total_detections" in data
    assert "severity_distribution" in data


def test_impact_metrics():
    r = client.get("/api/analytics/impact")
    assert r.status_code == 200


def test_model_comparison():
    r = client.get("/api/model-analysis/comparison")
    assert r.status_code == 200
    data = r.json()
    assert "models" in data
    assert len(data["models"]) == 2


def test_model_recommendation():
    r = client.get("/api/model-analysis/recommendation")
    assert r.status_code == 200
    data = r.json()
    assert "best_model" in data


def test_repair_queue():
    r = client.get("/api/repairs/queue")
    assert r.status_code == 200


def test_get_reports():
    r = client.get("/api/reports/")
    assert r.status_code == 200


def test_export_csv():
    r = client.get("/api/export/csv")
    assert r.status_code == 200
    assert "text/csv" in r.headers["content-type"]


def test_login():
    r = client.post("/api/auth/login?username=admin&password=admin123")
    assert r.status_code == 200
    data = r.json()
    assert "access_token" in data
