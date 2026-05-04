import asyncio
import json

from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session
from typing import List

from app.database import get_db
from app.schemas.notification import NotificationCreate, NotificationOut, UserNotificationOut, UnreadCountOut, SentNotificationOut
from app.services import notification_service
from app.sse import active_sse_connections

router = APIRouter(prefix="/notifications", tags=["Notifications"])


@router.post("", response_model=NotificationOut)
async def create_notification(
    notification_data: NotificationCreate,
    database_session: Session = Depends(get_db)
):
    """
    Creates a notification and delivers it to the target users.
    After saving to the database, pushes a real-time SSE event
    to every target user who currently has the app open.
    """
    created_notification = notification_service.create_notification(database_session, notification_data)

    # Find all users who received this notification (just created in DB)
    from app.models.notification import UserNotification
    delivery_records = (
        database_session.query(UserNotification)
        .filter(UserNotification.notification_id == created_notification.id)
        .all()
    )
    recipient_user_ids = [record.user_id for record in delivery_records]

    # Build the SSE payload — only the fields the frontend needs for the toast/refresh
    sse_payload = json.dumps({
        "id":         created_notification.id,
        "title":      created_notification.title,
        "message":    created_notification.message,
        "created_at": created_notification.created_at.isoformat(),
    })

    # Push the payload into each recipient's SSE queue (if they're currently connected)
    for recipient_id in recipient_user_ids:
        user_queues = active_sse_connections.get(recipient_id, [])
        for message_queue in user_queues:
            await message_queue.put(sse_payload)

    return created_notification


@router.get("/sent/{user_id}", response_model=List[SentNotificationOut])
def get_sent_notifications(user_id: int, database_session: Session = Depends(get_db)):
    """Returns all notifications sent by a specific user with recipient/read stats."""
    return notification_service.get_sent_notifications(database_session, user_id)


@router.get("/user/{user_id}", response_model=List[UserNotificationOut])
def get_notifications_for_user(user_id: int, database_session: Session = Depends(get_db)):
    """Returns all notifications for a specific user, newest first."""
    return notification_service.get_user_notifications(database_session, user_id)


@router.get("/user/{user_id}/unread-count", response_model=UnreadCountOut)
def get_unread_count_for_user(user_id: int, database_session: Session = Depends(get_db)):
    """Returns the count of unread notifications for the badge in the UI."""
    unread_count = notification_service.get_unread_count(database_session, user_id)
    return {"unread_count": unread_count}


@router.patch("/{delivery_record_id}/read")
def mark_notification_as_read(delivery_record_id: int, database_session: Session = Depends(get_db)):
    """Marks a specific user notification as read."""
    updated_record = notification_service.update_read_status(database_session, delivery_record_id, is_read=True)
    if not updated_record:
        raise HTTPException(status_code=404, detail="Notification delivery record not found")
    return {"id": updated_record.id, "is_read": updated_record.is_read}


@router.patch("/{delivery_record_id}/unread")
def mark_notification_as_unread(delivery_record_id: int, database_session: Session = Depends(get_db)):
    """Marks a specific user notification as unread."""
    updated_record = notification_service.update_read_status(database_session, delivery_record_id, is_read=False)
    if not updated_record:
        raise HTTPException(status_code=404, detail="Notification delivery record not found")
    return {"id": updated_record.id, "is_read": updated_record.is_read}


@router.get("/stream/{user_id}")
async def open_sse_stream_for_user(user_id: int):
    """
    Opens a Server-Sent Events (SSE) stream for a specific user.

    When the browser connects here, we register a queue for that user.
    When a notification is sent to them, the queue receives the payload
    and this stream forwards it to the browser instantly — no polling needed.

    The connection stays open until the browser tab is closed.
    """
    # Each browser tab gets its own queue
    message_queue: asyncio.Queue = asyncio.Queue()

    # Register this queue under the user's id
    if user_id not in active_sse_connections:
        active_sse_connections[user_id] = []
    active_sse_connections[user_id].append(message_queue)

    async def stream_events_to_browser():
        try:
            while True:
                # Wait here until a message is put into the queue
                event_payload = await message_queue.get()
                # SSE format requires "data: <content>\n\n"
                yield f"data: {event_payload}\n\n"
        except asyncio.CancelledError:
            # Browser disconnected — clean up the queue
            if message_queue in active_sse_connections.get(user_id, []):
                active_sse_connections[user_id].remove(message_queue)

    return StreamingResponse(stream_events_to_browser(), media_type="text/event-stream")
