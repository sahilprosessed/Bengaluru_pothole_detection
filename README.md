# 🛣️ Bangalore AI Pothole Detection System

AI-powered road damage detection system for **BBMP (Bangalore)**, built for the Smart City initiative. Uses vision LLMs via OpenRouter to detect and classify road damage, enabling data-driven repair prioritization with geolocation-based reporting.

![Architecture](https://img.shields.io/badge/Architecture-Modular%20Microservice-blue)
![Frontend](https://img.shields.io/badge/Frontend-React%20+%20Tailwind-61DAFB)
![Backend](https://img.shields.io/badge/Backend-FastAPI-009688)
![ML](https://img.shields.io/badge/ML-YOLOv8-FF6F00)
![Docker](https://img.shields.io/badge/Docker-Ready-2496ED)

---

## 🏗️ Architecture

```
┌─────────────────┐     ┌──────────────────┐     ┌─────────────────┐
│   Frontend      │────▶│   Backend API    │────▶│   ML Pipeline   │
│  React+Tailwind │     │   FastAPI        │     │  YOLO v8/v5     │
│  Leaflet Maps   │     │   SQLAlchemy     │     │  ultralytics    │
│  Recharts       │     │   JWT Auth       │     │  Multi-model    │
└─────────────────┘     └──────────────────┘     └─────────────────┘
                              │
                        ┌─────┴─────┐
                        │ Database  │
                        │ SQLite /  │
                        │ PostgreSQL│
                        └───────────┘
```

### Layers
1. **Data Acquisition** — Drone, vehicle-mounted, and mobile camera images with GPS metadata
2. **AI/ML** — YOLOv8n, YOLOv8s, YOLOv5s trained on Kaggle pothole dataset (1977 images)
3. **Backend** — FastAPI with REST APIs, JWT auth, severity engine, priority ranking
4. **Frontend** — React dashboard with map, analytics, repair tracking, model comparison
5. **Prioritization** — Automated repair queue based on severity × traffic weight

---

## 🚀 Quick Start

### Prerequisites
- Python 3.10+
- Node.js 18+

### Backend
```bash
cd backend
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```
API docs at: http://localhost:8000/docs

### Frontend
```bash
cd frontend
npm install
npm run dev
```
Dashboard at: http://localhost:5173

### Docker (deployment)
```bash
cp .env.docker.example .env   # set OPENAI_API_KEY and SECRET_KEY
docker compose up --build -d
```
Open http://localhost — nginx serves the UI and proxies `/api` to the backend. See [DEPLOYMENT.md](./DEPLOYMENT.md) for Supabase, volumes, and production notes.

---

## 📊 Features

| Feature | Description |
|---------|-------------|
| 🔍 AI Detection | YOLO-based pothole & crack detection with bounding boxes |
| 📍 Map View | Bangalore city map with severity-coded damage markers |
| 📈 Analytics | Ward-wise stats, severity distribution, trends |
| 🧠 Model Analysis | Compare 3 models with 6 interactive charts |
| 🛠️ Repair Tracker | Kanban board (Pending → In Progress → Completed) |
| 📄 Export | PDF and CSV reports |
| 🔐 Auth | JWT-based role access (admin/engineer) |

---

## 🧠 Model Training

```bash
# Download Kaggle dataset
pip install kaggle
kaggle datasets download -d atikur0786/pothole-detection-yolov8
unzip pothole-detection-yolov8.zip -d dataset/pothole_dataset

# Train all 3 models
cd backend
python -m app.ml.train
```

---

## 🧪 Testing

```bash
cd backend
python -m pytest tests/ -v
```

---

## 📁 Project Structure

```
snack_overflow/
├── backend/           # FastAPI backend
│   ├── app/
│   │   ├── main.py, config.py, database.py, models.py, schemas.py, auth.py
│   │   ├── routers/   # API endpoints
│   │   ├── services/  # Inference, severity, augmentation
│   │   └── ml/        # Training scripts & metrics
│   └── tests/
├── frontend/          # React + Tailwind
│   └── src/
│       ├── pages/     # Dashboard, Map, Reports, Repairs, ModelAnalysis, Login
│       └── components/
├── dataset/           # Kaggle dataset instructions
├── docker-compose.yml
└── README.md
```

---

## 🔮 Future Enhancements

- 📹 Live drone video feed processing
- 📱 Citizen reporting mobile app (React Native)
- 📊 Predictive road damage analytics (time-series ML)
- 🔗 Municipal ERP integration
- 🌐 Multi-language support (Marathi/Hindi)

---

## 📜 License

Built for BBMP Bangalore Smart City Initiative.
