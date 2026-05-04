from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.database import engine, Base
from app.models import user, notification  # imported so SQLAlchemy registers the tables
from app.routes import users, notifications

# Create all database tables on startup if they don't already exist.
# Safe to run multiple times — won't drop or overwrite existing tables.
Base.metadata.create_all(bind=engine)

app = FastAPI(title="Role-Based Notification System")

# Allow the React frontend (running on a different port) to call this API.
# In production you would replace "*" with your actual frontend domain.
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(users.router)
app.include_router(notifications.router)


@app.get("/")
def health_check():
    return {"message": "Notification System API is running"}
