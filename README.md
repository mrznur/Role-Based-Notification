# Role-Based Notification System

A full-stack notification system with role-based targeting, real-time SSE updates, and a clean React + FastAPI architecture.

## Stack

- **Frontend**: React 18 + Vite + Tailwind CSS
- **Backend**: FastAPI (Python)
- **Database**: PostgreSQL (local)
- **Real-time**: Server-Sent Events (SSE)

---

## Project Structure

```
├── backend/
│   ├── app/
│   │   ├── main.py
│   │   ├── database.py
│   │   ├── sse.py
│   │   ├── models/
│   │   ├── schemas/
│   │   ├── routes/
│   │   ├── services/
│   │   └── seed.py
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── App.jsx
│   │   ├── api/
│   │   ├── components/
│   │   └── context/
│   └── package.json
└── docker-compose.yml
```

---

## Running Locally (Without Docker)

### 1. PostgreSQL Setup

Create a database:
```sql
CREATE DATABASE notifications_db;
```

### 2. Backend

```bash
cd backend

# Create virtual environment
python -m venv venv
source venv/bin/activate        # Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Set DB URL (optional, defaults to postgres:postgres@localhost:5432/notifications_db)
export DATABASE_URL=postgresql://postgres:postgres@localhost:5432/notifications_db

# Seed the database
python -m app.seed

# Start the server
uvicorn app.main:app --reload --port 8000
```

API docs available at: http://localhost:8000/docs

### 3. Frontend

```bash
cd frontend
npm install
npm run dev
```

App available at: http://localhost:5173

---

## Running with Docker

```bash
docker-compose up --build
```

- Frontend: http://localhost:5173
- Backend: http://localhost:8000
- API Docs: http://localhost:8000/docs

---

## Pre-seeded Users

| Name          | Email                | Role    |
|---------------|----------------------|---------|
| Alice Admin   | alice@example.com    | Admin   |
| Mark Manager  | mark@example.com     | Manager |
| Eva Editor    | eva@example.com      | Editor  |
| Victor Viewer | victor@example.com   | Viewer  |
| Sam Support   | sam@example.com      | Support |
| Nina Manager  | nina@example.com     | Manager |

---

## API Endpoints

| Method | Endpoint                                        | Description                  |
|--------|-------------------------------------------------|------------------------------|
| GET    | /users                                          | List all users               |
| POST   | /notifications                                  | Create notification (Admin)  |
| GET    | /notifications/user/{user_id}                   | Get user's notifications     |
| GET    | /notifications/user/{user_id}/unread-count      | Get unread count             |
| PATCH  | /notifications/{user_notification_id}/read      | Mark as read                 |
| PATCH  | /notifications/{user_notification_id}/unread    | Mark as unread               |
| GET    | /notifications/stream/{user_id}                 | SSE stream for real-time     |

---

## Features

- Role-based notification targeting (ALL or specific roles)
- Real-time delivery via Server-Sent Events
- User switcher to simulate different roles
- Admin panel (visible only to Admin role)
- Unread badge count
- Mark read/unread per notification
- Search and filter (All / Read / Unread)
- Toast alerts for new notifications
- Dark mode toggle
