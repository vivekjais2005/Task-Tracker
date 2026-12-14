# Task Tracker

> **Live Demo:** https://task-tracker-frontend-9itezucnu.vercel.app
> **Backend API:** https://task-tracker-api-sfiq.onrender.com

A full-stack Task Tracker web application built with **Next.js (App Router, TypeScript, Tailwind CSS)**, **Python FastAPI**, and **PostgreSQL**.

---

## Architecture Overview

```
┌───────────────────────────┐      HTTP/JSON (JWT Bearer)      ┌───────────────────────────┐
│   Frontend (/frontend)    │ ───────────────────────────────▶ │    Backend (/backend)     │
│  Next.js 15 + TypeScript  │                                  │   Python FastAPI + CORS   │
│     + Tailwind CSS        │ ◀─────────────────────────────── │   SQLAlchemy + PyJWT      │
└───────────────────────────┘                                  └─────────────┬─────────────┘
                                                                             │ SQL (psycopg2)
                                                                             ▼
                                                               ┌───────────────────────────┐
                                                               │   Database (PostgreSQL)   │
                                                               │  users, task_lists, tasks │
                                                               └───────────────────────────┘
```

- **Frontend (`/frontend`)**: Next.js App Router with TypeScript, Tailwind CSS, protected dashboard routing, JWT persistence, inline task editing, due dates, priority badges, status filtering, debounced search, sorting, and pagination.
- **Backend (`/backend`)**: FastAPI REST API with `bcrypt` password hashing, `PyJWT` Bearer authentication, strict per-user data isolation, SQLAlchemy 2.0 ORM, and automatic schema initialization on startup.
- **Database (`db`)**: PostgreSQL 16 running as a separate service with healthchecks, persistent Docker volume, and `ON DELETE CASCADE` foreign keys across `users`, `task_lists`, and `tasks`.

---

## Quick Start (Docker — One Command)

Ensure Docker and Docker Compose are installed, then run from the repository root:

```bash
docker compose up --build
```

Services will be available at:
- **Frontend**: http://localhost:3000
- **Backend API**: http://localhost:8000 (Swagger docs at http://localhost:8000/docs)
- **PostgreSQL**: `localhost:5432`

To stop and remove containers (keeping the database volume):

```bash
docker compose down
```

---

## Local Development (Without Docker)

### 1. Start PostgreSQL
Ensure a PostgreSQL 16 instance is running locally and create a database (e.g., `tasktracker`).

### 2. Backend Setup (`/backend`)

```bash
cd backend
python -m venv .venv
# Windows PowerShell:
.\.venv\Scripts\Activate.ps1
# macOS/Linux:
# source .venv/bin/activate

pip install -r requirements.txt
cp .env.example .env
uvicorn app.main:app --reload --port 8000
```

### 3. Frontend Setup (`/frontend`)

```bash
cd frontend
npm install
cp .env.example .env.local
npm run dev
```

Open http://localhost:3000 in your browser.

---

## Running Automated Tests

The backend test suite uses `pytest` with an isolated in-memory SQLite database (`tests/conftest.py`), covering authentication, cross-user isolation, task/list CRUD, inline editing, filtering, search, sorting, and pagination:

```bash
cd backend
.\.venv\Scripts\python.exe -m pytest -v
```

---

## Environment Variables Reference

See `.env.example`, `backend/.env.example`, and `frontend/.env.example`.

| Variable | Scope | Default | Description |
| --- | --- | --- | --- |
| `POSTGRES_USER` | Docker / DB | `postgres` | PostgreSQL username |
| `POSTGRES_PASSWORD` | Docker / DB | `postgres` | PostgreSQL password |
| `POSTGRES_DB` | Docker / DB | `tasktracker` | PostgreSQL database name |
| `POSTGRES_PORT` | Docker / DB | `5432` | Host port mapped to PostgreSQL |
| `DATABASE_URL` | Backend | `postgresql+psycopg2://postgres:postgres@localhost:5432/tasktracker` | SQLAlchemy connection string |
| `JWT_SECRET_KEY` | Backend | `change-me-in-production-super-secret-key` | Secret key for signing JWTs (must be changed in production) |
| `JWT_ALGORITHM` | Backend | `HS256` | JWT signing algorithm |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | Backend | `1440` | Token lifetime in minutes |
| `CORS_ORIGINS` | Backend | `http://localhost:3000` | Comma-separated allowed frontend origins |
| `NEXT_PUBLIC_API_URL` | Frontend | `http://localhost:8000` | Base URL of the FastAPI backend |

---

## Deployment Notes

- **Backend + PostgreSQL (Render or Railway)**:
  - Provision a managed **PostgreSQL 16** database and copy its connection string into `DATABASE_URL` (ensure the driver prefix is `postgresql+psycopg2://`).
  - Deploy `/backend` as a Docker or Python web service with start command: `uvicorn app.main:app --host 0.0.0.0 --port $PORT`.
  - Set `JWT_SECRET_KEY` to a strong random value and set `CORS_ORIGINS` to your deployed frontend URL (e.g., `https://your-app.vercel.app`).
- **Frontend (Vercel)**:
  - Import the repository in Vercel with Root Directory set to `frontend`.
  - Set `NEXT_PUBLIC_API_URL` to your deployed backend URL (e.g., `https://your-api.onrender.com`).
  - Deploy and update the `Live Demo` link at the top of this README.
