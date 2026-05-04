from sqlalchemy.orm import Session
from typing import List

from app.models.notification import Notification, NotificationRole, UserNotification, AudienceTypeEnum
from app.models.user import User
from app.schemas.notification import NotificationCreate


def create_notification(database_session: Session, notification_data: NotificationCreate) -> Notification:
    """
    Creates a notification and delivers it to the right users.

    Steps:
    1. Save the notification content to the notifications table
    2. If ROLE-based, save the target roles to notification_roles table
    3. Find all users who should receive it
    4. Create one delivery record (UserNotification) per target user
    5. Commit everything to the database at once
    """

    # Step 1: Create the notification record (content only, no delivery yet)
    new_notification = Notification(
        title           = notification_data.title,
        message         = notification_data.message,
        audience_type   = notification_data.audience_type,
        sent_by_user_id = notification_data.sent_by_user_id,
        sent_by_name    = notification_data.sent_by_name,
    )
    database_session.add(new_notification)

    # flush() sends the INSERT to the DB without committing,
    # so we get the auto-generated new_notification.id for the next steps
    database_session.flush()

    # Step 2: If targeting by role, record which roles were selected
    if notification_data.audience_type == AudienceTypeEnum.ROLE and notification_data.roles:
        for target_role in notification_data.roles:
            role_target_record = NotificationRole(
                notification_id = new_notification.id,
                role            = target_role.value  # .value converts enum to plain string e.g. "Manager"
            )
            database_session.add(role_target_record)

    # Step 3: Find the users who should receive this notification
    if notification_data.audience_type == AudienceTypeEnum.ALL:
        # Send to every user in the system
        target_users = database_session.query(User).all()
    else:
        # Send only to users whose role is in the selected roles list
        selected_role_values = [role.value for role in notification_data.roles]
        target_users = (
            database_session.query(User)
            .filter(User.role.in_(selected_role_values))
            .all()
        )

    # Step 4: Create one delivery record per target user
    # Exclude the sender — admins don't receive their own broadcasts
    for user in target_users:
        if user.id == notification_data.sent_by_user_id:
            continue  # skip the sender
        delivery_record = UserNotification(
            user_id         = user.id,
            notification_id = new_notification.id,
            is_read         = False  # unread by default
        )
        database_session.add(delivery_record)

    # Step 5: Save everything to the database in one transaction
    database_session.commit()
    database_session.refresh(new_notification)

    return new_notification


def get_user_notifications(database_session: Session, user_id: int) -> List[dict]:
    """
    Fetches all notifications for a specific user, newest first.

    Uses a JOIN between user_notifications and notifications tables
    so we get both the delivery status (is_read) and the content (title, message)
    in a single query.
    """
    # JOIN: match each delivery record with its notification content
    joined_results = (
        database_session.query(UserNotification, Notification)
        .join(Notification, UserNotification.notification_id == Notification.id)
        .filter(UserNotification.user_id == user_id)
        .order_by(Notification.created_at.desc())  # newest first
        .all()
    )

    # Flatten the joined pairs into clean dicts the schema can serialize
    notifications_list = []
    for delivery_record, notification_content in joined_results:
        notifications_list.append({
            "id":              delivery_record.id,
            "notification_id": notification_content.id,
            "title":           notification_content.title,
            "message":         notification_content.message,
            "is_read":         delivery_record.is_read,
            "sent_by_name":    notification_content.sent_by_name,
            "created_at":      notification_content.created_at,
        })

    return notifications_list


def get_unread_count(database_session: Session, user_id: int) -> int:
    """
    Returns the number of unread notifications for a user.
    Used to show the badge count in the UI.
    """
    return (
        database_session.query(UserNotification)
        .filter(
            UserNotification.user_id == user_id,
            UserNotification.is_read == False
        )
        .count()
    )


def update_read_status(database_session: Session, delivery_record_id: int, is_read: bool):
    """
    Marks a specific delivery record as read or unread.
    Returns None if the record doesn't exist (caller handles the 404).
    """
    delivery_record = (
        database_session.query(UserNotification)
        .filter(UserNotification.id == delivery_record_id)
        .first()
    )

    if not delivery_record:
        return None

    delivery_record.is_read = is_read
    database_session.commit()
    database_session.refresh(delivery_record)

    return delivery_record


def get_sent_notifications(database_session: Session, user_id: int) -> List[dict]:
    """
    Returns all notifications sent by a specific user, newest first.
    Includes how many recipients received each one.
    """
    sent_notifications = (
        database_session.query(Notification)
        .filter(Notification.sent_by_user_id == user_id)
        .order_by(Notification.created_at.desc())
        .all()
    )

    result = []
    for notification in sent_notifications:
        # Count how many users received this notification
        recipient_count = (
            database_session.query(UserNotification)
            .filter(UserNotification.notification_id == notification.id)
            .count()
        )
        # Count how many have read it
        read_count = (
            database_session.query(UserNotification)
            .filter(
                UserNotification.notification_id == notification.id,
                UserNotification.is_read == True
            )
            .count()
        )
        result.append({
            "id":              notification.id,
            "title":           notification.title,
            "message":         notification.message,
            "audience_type":   notification.audience_type,
            "created_at":      notification.created_at,
            "recipient_count": recipient_count,
            "read_count":      read_count,
        })

    return result
