import asyncio
from typing import Dict, List

# Global registry of active SSE connections.
# Structure: { user_id: [queue_for_tab1, queue_for_tab2, ...] }
# A user can have multiple queues if they have multiple browser tabs open.
# When a notification is sent, we push to all queues for that user.
active_sse_connections: Dict[int, List[asyncio.Queue]] = {}


async def push_notification_to_user(user_id: int, payload: str):
    """
    Pushes a notification payload to all open browser tabs for a given user.
    If the user has no active SSE connection (app is closed), nothing happens.
    """
    user_queues = active_sse_connections.get(user_id, [])
    for message_queue in user_queues:
        await message_queue.put(payload)
