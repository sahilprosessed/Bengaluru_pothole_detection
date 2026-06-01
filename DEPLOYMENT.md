# Deployment (Docker)

Run the full stack (React UI + FastAPI API) with Docker Compose.

## Prerequisites

- Docker Engine 24+ and Docker Compose v2
- OpenRouter (or OpenAI) API key for pothole vision detection

## Setup

1. Copy environment template and edit secrets:

```bash
cp .env.docker.example .env
```

Set at minimum:

- `OPENAI_API_KEY` — required for upload validation and detection
- `SECRET_KEY` — long random string for JWT in production
- `OPENROUTER_HTTP_REFERER` — your public site URL when deployed (e.g. `https://potholes.example.com`)

2. **Database options**

| Mode | `DATABASE_URL` |
|------|----------------|
| Default (Docker) | Omit or use `sqlite:////app/data/pothole_detection.db` (persisted in volume `backend_data`) |
| Supabase Postgres | Connection string from Supabase → Settings → Database. Run `backend/supabase/schema.sql` in the SQL Editor first. |

3. Build and start:

```bash
docker compose up --build -d
```

4. Open the app:

- **UI:** http://localhost (or `HTTP_PORT` from `.env`)
- **API docs (direct):** not exposed by default; use `docker compose exec backend curl localhost:8000/docs` or temporarily publish port 8000 for debugging.

Default login after first boot: `admin` / `admin123` (seeded on startup).

## Operations

```bash
# Logs
docker compose logs -f

# Rebuild after code changes
docker compose up --build -d

# Stop
docker compose down

# Stop and remove volumes (deletes SQLite DB and uploads)
docker compose down -v
```

## Architecture

```
Browser → frontend:80 (nginx)
            ├── /          → React static files
            ├── /api/*     → backend:8000
            ├── /uploads/* → backend:8000
            └── /annotated/* → backend:8000
```

Uploaded images and annotations are stored in Docker volumes (`backend_uploads`, `backend_annotated`). The SQLite database (if used) lives in `backend_data`.

## Production checklist

- [ ] Change `SECRET_KEY` and default admin password
- [ ] Set `OPENROUTER_HTTP_REFERER` to your production domain
- [ ] Use Supabase Postgres (`DATABASE_URL`) for multi-instance or managed backups
- [ ] Put TLS in front (Caddy, Traefik, or cloud load balancer) — terminate HTTPS there
- [ ] Restrict exposure: only publish port 80/443 on the frontend service

## Optional: expose API port

Add under `backend` in `docker-compose.yml`:

```yaml
ports:
  - "8000:8000"
```
