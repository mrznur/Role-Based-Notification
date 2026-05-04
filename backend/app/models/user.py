import enum
from sqlalchemy import Column, Integer, String, Enum
from app.database import Base


class RoleEnum(str, enum.Enum):
    """
    The five roles a user can have in the system.
    Inheriting from both str and Enum means each value is also a plain string,
    which makes JSON serialization work without extra conversion.
    """
    Admin   = "Admin"
    Manager = "Manager"
    Editor  = "Editor"
    Viewer  = "Viewer"
    Support = "Support"


class User(Base):
    """
    Represents a row in the 'users' table.
    Each user has exactly one role — no authentication, just identity.
    """
    __tablename__ = "users"

    id    = Column(Integer, primary_key=True, index=True)
    name  = Column(String, nullable=False)
    email = Column(String, unique=True, nullable=False)  # no two users share an email
    role  = Column(Enum(RoleEnum), nullable=False)       # must be one of the 5 defined roles
