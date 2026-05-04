from pydantic import BaseModel
from typing import List, Optional
from datetime import datetime
from app.models.notification import AudienceTypeEnum
from app.models.user import RoleEnum


class NotificationCreate(BaseModel):
    title: str
    message: str
    audience_type: AudienceTypeEnum
    roles: Optional[List[RoleEnum]] = []
    sent_by_user_id: Optional[int] = None
    sent_by_name: Optional[str] = None


class NotificationOut(BaseModel):
    id: int
    title: str
    message: str
    audience_type: AudienceTypeEnum
    sent_by_name: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True


class UserNotificationOut(BaseModel):
    id: int
    notification_id: int
    title: str
    message: str
    is_read: bool
    sent_by_name: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True


class UnreadCountOut(BaseModel):
    unread_count: int


class SentNotificationOut(BaseModel):
    id: int
    title: str
    message: str
    audience_type: AudienceTypeEnum
    created_at: datetime
    recipient_count: int
    read_count: int

    class Config:
        from_attributes = True
