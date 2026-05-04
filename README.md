# NotifyHub

A notification system built with React, FastAPI, and PostgreSQL. Admins broadcast messages to the team, users can reach out to admin or support, and everything updates in real time — no refresh needed.

---

## Users

There's no login. Just pick a user from the sidebar and you're in.

- **Rafiul Islam** — Admin
- **Nusrat Jahan** — Manager
- **Tanvir Ahmed** — Editor
- **Sumaiya Akter** — Viewer
- **Mahmudul Hasan** — Support
- **Farida Begum** — Manager

---

## How to run it

You need Python, Node.js, and PostgreSQL installed.

**1. Create the database**

```sql
CREATE DATABASE notifications_db;
```

**2. Backend** — run this from the `backend` folder

```bash
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
python -m app.seed
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/notifications_db uvicorn app.main:app --reload --port 8000
```

> Replace `postgres:postgres` with your actual PostgreSQL credentials.

**3. Frontend** — run this from the `frontend` folder

```bash
npm install
npm run dev
```

Go to **http://localhost:5173**

---

## Stack

- Frontend — React, Vite, Tailwind CSS
- Backend — FastAPI (Python)
- Database — PostgreSQL
- Realtime — Server-Sent Events

---

## API endpoints

- `GET /users`
- `POST /notifications`
- `GET /notifications/user/{id}`
- `GET /notifications/user/{id}/unread-count`
- `GET /notifications/sent/{id}`
- `PATCH /notifications/{id}/read`
- `PATCH /notifications/{id}/unread`
- `GET /notifications/stream/{id}`

Swagger UI at **http://localhost:8000/docs**

---

## Docker

```bash
docker-compose up --build
```

---

Want to understand how everything connects under the hood? See [ARCHITECTURE.md](./ARCHITECTURE.md).
