from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from typing import List

from app.database import get_db
from app.schemas.user import UserOut
from app.services.user_service import get_all_users

router = APIRouter(prefix="/users", tags=["Users"])


@router.get("", response_model=List[UserOut])
def list_all_users(database_session: Session = Depends(get_db)):
    """Returns all users in the system. Used by the frontend to populate the user switcher."""
    return get_all_users(database_session)
