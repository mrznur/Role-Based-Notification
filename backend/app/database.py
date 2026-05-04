import os
from sqlalchemy import create_engine
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker

# Read the database connection URL from environment variable.
# Falls back to a local PostgreSQL database if not set.
DATABASE_URL = os.getenv(
    "DATABASE_URL",
    "postgresql://postgres:postgres@localhost:5432/notifications_db"
)

# The engine is the core interface to the database.
# It manages the actual connection pool to PostgreSQL.
engine = create_engine(DATABASE_URL)

# SessionLocal is a factory that creates new database sessions.
# Each request gets its own session — opened at the start, closed at the end.
# autocommit=False → we manually call db.commit() to save changes
# autoflush=False  → SQLAlchemy won't auto-send pending changes before queries
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

# Base is the parent class for all database models (tables).
# Every model class inherits from this so SQLAlchemy can track them.
Base = declarative_base()


def get_db():
    """
    FastAPI dependency that provides a database session per request.
    The 'yield' makes this a generator — code after yield runs as cleanup.
    FastAPI automatically calls this before each route and closes the session after.
    """
    database_session = SessionLocal()
    try:
        yield database_session
    finally:
        # Always close the session, even if an error occurred
        database_session.close()
