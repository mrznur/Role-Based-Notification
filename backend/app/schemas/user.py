from pydantic import BaseModel
from app.models.user import RoleEnum


class UserOut(BaseModel):
    id: int
    name: str
    email: str
    role: RoleEnum

    class Config:
        from_attributes = True
