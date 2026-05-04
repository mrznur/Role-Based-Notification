import enum
from sqlalchemy import Column, Integer, String, Boolean, ForeignKey, Enum, DateTime, func
from app.database import Base


class AudienceTypeEnum(str, enum.Enum):
    """
    Controls who receives a notification.
    ALL  → every user in the system
    ROLE → only users whose role matches the selected roles
    """
    ALL  = "ALL"
    ROLE = "ROLE"


class Notification(Base):
    """
    The core notification record — stores the content and who it was meant for.
    Does NOT store individual delivery status (that lives in UserNotification).
    """
    __tablename__ = "notifications"

    id              = Column(Integer, primary_key=True, index=True)
    title           = Column(String, nullable=False)
    message         = Column(String, nullable=False)
    audience_type   = Column(Enum(AudienceTypeEnum), nullable=False)

    # The user who sent this notification (nullable for backwards compatibility)
    sent_by_user_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    sent_by_name    = Column(String, nullable=True)  # stored directly so we don't need a JOIN

    # PostgreSQL sets this automatically when the row is inserted
    created_at      = Column(DateTime(timezone=True), server_default=func.now())


class NotificationRole(Base):
    """
    Records which roles were targeted when a ROLE-based notification was sent.
    One row per role per notification.
    Example: notification_id=5 targeted Manager and Editor → 2 rows here.
    """
    __tablename__ = "notification_roles"

    id              = Column(Integer, primary_key=True, index=True)
    notification_id = Column(Integer, ForeignKey("notifications.id", ondelete="CASCADE"), nullable=False)
    role            = Column(String, nullable=False)


class UserNotification(Base):
    """
    The delivery receipt — one row per user per notification.
    This is how we track who received what and whether they read it.
    Example: notification_id=5 sent to 3 users → 3 rows here, each with is_read=False initially.
    """
    __tablename__ = "user_notifications"

    id              = Column(Integer, primary_key=True, index=True)
    user_id         = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    notification_id = Column(Integer, ForeignKey("notifications.id", ondelete="CASCADE"), nullable=False)
    is_read         = Column(Boolean, default=False)
    created_at      = Column(DateTime(timezone=True), server_default=func.now())
