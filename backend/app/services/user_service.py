from sqlalchemy.orm import Session
from app.models.user import User


def get_all_users(database_session: Session):
    """Fetches every user from the database. No filtering — all users are returned."""
    return database_session.query(User).all()
