# NotifyHub — Full Architecture Guide

This document explains every feature in the system: how it works, which functions are involved,
and exactly how the frontend, backend, and database connect for each operation.

---

## Table of Contents

1. [System Overview](#1-system-overview)
2. [Database Schema](#2-database-schema)
3. [How a Notification is Sent](#3-how-a-notification-is-sent)
4. [How a User Views Their Notifications](#4-how-a-user-views-their-notifications)
5. [How Read / Unread Works](#5-how-read--unread-works)
6. [How the Sidebar Badges Update](#6-how-the-sidebar-badges-update)
7. [How Real-Time (SSE) Works](#7-how-real-time-sse-works)
8. [How the Modal Works](#8-how-the-modal-works)
9. [How the Sent Tab Works (Admin)](#9-how-the-sent-tab-works-admin)
10. [How Contact Admin Works (Non-Admin Users)](#10-how-contact-admin-works-non-admin-users)
11. [How User Switching Works](#11-how-user-switching-works)
12. [Full Request-Response Flow Diagram](#12-full-request-response-flow-diagram)

---

## 1. System Overview

```
Browser (React)
    │
    │  HTTP requests (axios)
    ▼
Vite Dev Server (proxy /api → localhost:8000)
    │
    │  forwards to
    ▼
FastAPI Backend (Python)
    │
    │  SQLAlchemy ORM
    ▼
PostgreSQL Database
```

There is no authentication. Users are pre-seeded. A dropdown in the sidebar simulates switching
between users. The active user's ID is stored in React state (AppContext).

---

## 2. Database Schema

### Table: `users`
| Column | Type   | Notes                          |
|--------|--------|--------------------------------|
| id     | int    | primary key, auto-increment    |
| name   | string | e.g. "Rafiul Islam"            |
| email  | string | unique                         |
| role   | enum   | Admin / Manager / Editor / Viewer / Support |

### Table: `notifications`
| Column             | Type     | Notes                                      |
|--------------------|----------|--------------------------------------------|
| id                 | int      | primary key                                |
| title              | string   | subject of the notification                |
| message            | string   | body text                                  |
| audience_type      | enum     | ALL or ROLE                                |
| sent_by_user_id    | int      | FK → users.id (who sent it)                |
| sent_by_name       | string   | stored directly to avoid JOIN on reads     |
| created_at         | datetime | set automatically by PostgreSQL            |

### Table: `notification_roles`
| Column          | Type   | Notes                                           |
|-----------------|--------|-------------------------------------------------|
| id              | int    | primary key                                     |
| notification_id | int    | FK → notifications.id (CASCADE delete)          |
| role            | string | which role was targeted e.g. "Manager"          |

This table only has rows when `audience_type = ROLE`.
One row per targeted role per notification.

### Table: `user_notifications`
| Column          | Type    | Notes                                          |
|-----------------|---------|------------------------------------------------|
| id              | int     | primary key — this is the "delivery record ID" |
| user_id         | int     | FK → users.id — who received it                |
| notification_id | int     | FK → notifications.id                          |
| is_read         | boolean | false by default                               |
| created_at      | datetime| set automatically by PostgreSQL                |

This is the most important table. It is the delivery receipt.
One row = one user received one notification.
`is_read` on this row is what the read/unread system tracks.

---

## 3. How a Notification is Sent

### Trigger
Admin clicks "Send" in the Compose tab, or any user clicks "Send" in the Contact tab.

### Step-by-step

#### FRONTEND — `AdminPanel.jsx` / `ContactAdmin.jsx`
```js
// User fills in title, message, selects audience
// On submit:
await createNotification({
  title,
  message,
  audience_type: 'ALL' or 'ROLE',
  roles: ['Manager', 'Editor'],   // only if ROLE
  sent_by_user_id: activeUser.id,
  sent_by_name: activeUser.name,
})
```

#### FRONTEND — `api/index.js`
```js
export const createNotification = (data) => api.post('/notifications', data)
// Sends: POST /api/notifications
// Vite proxy rewrites to: POST http://localhost:8000/notifications
```

#### BACKEND — `routes/notifications.py`
```python
@router.post("", response_model=NotificationOut)
async def create_notification(notification_data: NotificationCreate, database_session: Session = Depends(get_db)):
```
- FastAPI receives the JSON body
- Validates it against `NotificationCreate` Pydantic schema
- Calls the service function
- After saving, pushes SSE events to recipients

#### BACKEND — `services/notification_service.py` → `create_notification()`
This is where all the logic lives:

```python
# Step 1: Save the notification content
new_notification = Notification(title=..., message=..., audience_type=..., sent_by_name=...)
database_session.add(new_notification)
database_session.flush()  # gets the new ID without committing yet
```

```python
# Step 2: If ROLE-based, save which roles were targeted
for target_role in notification_data.roles:
    role_target_record = NotificationRole(notification_id=new_notification.id, role=target_role.value)
    database_session.add(role_target_record)
```

```python
# Step 3: Find target users
if audience_type == ALL:
    target_users = database_session.query(User).all()
else:
    target_users = database_session.query(User).filter(User.role.in_(selected_role_values)).all()
```

```python
# Step 4: Create one delivery record per user (skip the sender)
for user in target_users:
    if user.id == notification_data.sent_by_user_id:
        continue  # admin does not receive their own broadcast
    delivery_record = UserNotification(user_id=user.id, notification_id=new_notification.id, is_read=False)
    database_session.add(delivery_record)

database_session.commit()  # saves everything at once
```

#### DATABASE — what gets written
- 1 row in `notifications`
- N rows in `notification_roles` (if ROLE-based)
- M rows in `user_notifications` (one per recipient, is_read=False)

#### BACKEND — SSE push (back in the route)
```python
# Find all recipient user IDs from the delivery records just created
recipient_user_ids = [record.user_id for record in delivery_records]

# Push payload into each user's SSE queue
for recipient_id in recipient_user_ids:
    for message_queue in active_sse_connections.get(recipient_id, []):
        await message_queue.put(sse_payload)
```

#### FRONTEND — SSE listener in `AppContext.jsx`
```js
eventSource.onmessage = (e) => {
  const data = JSON.parse(e.data)
  addToast(`${data.sent_by_name}: ${data.title}`)  // shows toast
  refreshNotifications(activeUser.id)               // reloads notification list
  refreshAllUnreadCounts(users)                     // updates sidebar badges
}
```

---

## 4. How a User Views Their Notifications

### Trigger
User opens the app, or switches to a different user in the sidebar.

### Step-by-step

#### FRONTEND — `AppContext.jsx`
```js
useEffect(() => {
  if (!activeUser) return
  refreshNotifications(activeUser.id)  // called every time activeUser changes
}, [activeUser])
```

#### FRONTEND — `AppContext.jsx` → `refreshNotifications()`
```js
const refreshNotifications = useCallback(async (userId) => {
  const [notifRes, countRes] = await Promise.all([
    getUserNotifications(userId),   // GET /notifications/user/:id
    getUnreadCount(userId),         // GET /notifications/user/:id/unread-count
  ])
  setNotifications(notifRes.data)   // stored in context
  setUnreadCount(countRes.data.unread_count)
}, [])
```

#### FRONTEND — `api/index.js`
```js
export const getUserNotifications = (userId) =>
  api.get(`/notifications/user/${userId}`)
// GET /api/notifications/user/1
// Vite proxy → GET http://localhost:8000/notifications/user/1
```

#### BACKEND — `routes/notifications.py`
```python
@router.get("/user/{user_id}", response_model=List[UserNotificationOut])
def get_notifications_for_user(user_id: int, database_session: Session = Depends(get_db)):
    return notification_service.get_user_notifications(database_session, user_id)
```

#### BACKEND — `services/notification_service.py` → `get_user_notifications()`
```python
# JOIN query: combines user_notifications + notifications tables
joined_results = (
    database_session.query(UserNotification, Notification)
    .join(Notification, UserNotification.notification_id == Notification.id)
    .filter(UserNotification.user_id == user_id)
    .order_by(Notification.created_at.desc())  # newest first
    .all()
)

# Flatten into a list of dicts
for delivery_record, notification_content in joined_results:
    notifications_list.append({
        "id":           delivery_record.id,        # UserNotification.id — used for mark-read
        "title":        notification_content.title,
        "message":      notification_content.message,
        "is_read":      delivery_record.is_read,
        "sent_by_name": notification_content.sent_by_name,
        "created_at":   notification_content.created_at,
    })
```

#### DATABASE — what gets queried
```sql
SELECT un.id, un.is_read, n.title, n.message, n.sent_by_name, n.created_at
FROM user_notifications un
JOIN notifications n ON un.notification_id = n.id
WHERE un.user_id = 1
ORDER BY n.created_at DESC;
```

#### FRONTEND — `NotificationList.jsx`
```js
// Reads notifications from context (already fetched above)
const { notifications } = useApp()

// Filters by search text and All/Read/Unread filter
const filtered = notifications.filter(n => {
  const matchSearch = n.title.includes(search) || n.message.includes(search)
  const matchFilter = filter === 'All' || (filter === 'Unread' && !n.is_read) || ...
  return matchSearch && matchFilter
})

// Renders one <NotificationItem> per result
filtered.map(n => <NotificationItem notification={n} />)
```

---

## 5. How Read / Unread Works

There are three ways a notification gets marked as read:
1. Clicking the hover "Read" button on a notification row
2. Opening the notification modal (auto-marks as read)
3. Clicking "Mark as Read" inside the modal

And one way to mark unread:
1. Clicking "Unread" hover button, or "Mark as Unread" in the modal

### Step-by-step (hover button)

#### FRONTEND — `NotificationItem.jsx` → `handleToggleRead()`
```js
const handleToggleRead = async (e) => {
  e.stopPropagation()  // prevent modal from opening
  if (notification.is_read) await markUnread(notification.id)
  else await markRead(notification.id)
  await refreshNotifications(activeUser.id)  // reload list
  refreshAllUnreadCounts(users)              // update sidebar badges
}
```

Note: `notification.id` here is the `UserNotification.id` (delivery record),
NOT the `Notification.id`. This is important — we're updating the delivery record,
not the notification itself.

#### FRONTEND — `api/index.js`
```js
export const markRead   = (userNotificationId) => api.patch(`/notifications/${userNotificationId}/read`)
export const markUnread = (userNotificationId) => api.patch(`/notifications/${userNotificationId}/unread`)
// PATCH /api/notifications/5/read
// Vite proxy → PATCH http://localhost:8000/notifications/5/read
```

#### BACKEND — `routes/notifications.py`
```python
@router.patch("/{delivery_record_id}/read")
def mark_notification_as_read(delivery_record_id: int, database_session: Session = Depends(get_db)):
    updated_record = notification_service.update_read_status(database_session, delivery_record_id, is_read=True)
    if not updated_record:
        raise HTTPException(status_code=404, detail="Not found")
    return {"id": updated_record.id, "is_read": updated_record.is_read}
```

#### BACKEND — `services/notification_service.py` → `update_read_status()`
```python
def update_read_status(database_session, delivery_record_id, is_read):
    delivery_record = database_session.query(UserNotification).filter(
        UserNotification.id == delivery_record_id
    ).first()

    if not delivery_record:
        return None

    delivery_record.is_read = is_read  # flip the boolean
    database_session.commit()
    database_session.refresh(delivery_record)
    return delivery_record
```

#### DATABASE — what gets updated
```sql
UPDATE user_notifications SET is_read = true WHERE id = 5;
```

Only one row changes. Other users' delivery records for the same notification are unaffected.
Each user has their own independent read status.

#### FRONTEND — after the API call
```js
await refreshNotifications(activeUser.id)
// Re-fetches the full list → React re-renders with updated is_read values
// Unread dot disappears, row loses blue tint, text goes gray

refreshAllUnreadCounts(users)
// Re-fetches unread count for every user → sidebar badges update
```

---

## 6. How the Sidebar Badges Update

The sidebar shows an unread count badge next to each user's name.
This requires knowing the unread count for ALL users, not just the active one.

#### FRONTEND — `AppContext.jsx` → `refreshAllUnreadCounts()`
```js
const refreshAllUnreadCounts = useCallback(async (allUsers) => {
  // Fire one API call per user simultaneously
  const counts = await Promise.all(
    allUsers.map(user =>
      getUnreadCount(user.id).then(res => ({ id: user.id, count: res.data.unread_count }))
    )
  )
  // Build a map: { 1: 3, 2: 0, 3: 1, ... }
  const countMap = {}
  counts.forEach(({ id, count }) => { countMap[id] = count })
  setUserUnreadCounts(countMap)  // stored in context
}, [])
```

This is called in four situations:
1. On initial load (after users are fetched)
2. When a notification is sent (new unreads created)
3. When a notification is marked read/unread (count changes)
4. When an SSE event arrives (someone else sent a notification)

#### FRONTEND — `Sidebar.jsx`
```js
const userUnread = userUnreadCounts[user.id] || 0
const hasUnread  = userUnread > 0

// Bold name if has unreads
<span className={hasUnread ? 'text-white font-bold' : 'text-slack-text font-medium'}>
  {user.name}
</span>

// Badge number
{hasUnread && <span>{userUnread}</span>}
```

---

## 7. How Real-Time (SSE) Works

SSE (Server-Sent Events) is a one-way push channel from server to browser.
The browser opens a persistent HTTP connection and the server streams data into it.

### Connection setup

#### FRONTEND — `AppContext.jsx`
```js
// Opens when activeUser changes
const eventSource = new EventSource(`/api/notifications/stream/${activeUser.id}`)

eventSource.onmessage = (e) => {
  const data = JSON.parse(e.data)
  addToast(`${data.sent_by_name}: ${data.title}`)
  refreshNotifications(activeUser.id)
  refreshAllUnreadCounts(users)
}

// Cleanup: close old connection before opening new one
return () => eventSource.close()
```

#### BACKEND — `routes/notifications.py` → `open_sse_stream_for_user()`
```python
@router.get("/stream/{user_id}")
async def open_sse_stream_for_user(user_id: int):
    message_queue = asyncio.Queue()

    # Register this browser tab's queue
    if user_id not in active_sse_connections:
        active_sse_connections[user_id] = []
    active_sse_connections[user_id].append(message_queue)

    async def stream_events_to_browser():
        try:
            while True:
                event_payload = await message_queue.get()  # blocks until message arrives
                yield f"data: {event_payload}\n\n"         # SSE format
        except asyncio.CancelledError:
            active_sse_connections[user_id].remove(message_queue)  # cleanup on disconnect

    return StreamingResponse(stream_events_to_browser(), media_type="text/event-stream")
```

#### BACKEND — `sse.py`
```python
# Global registry: { user_id: [queue1, queue2, ...] }
# Multiple queues per user = multiple open browser tabs
active_sse_connections: Dict[int, List[asyncio.Queue]] = {}
```

### Pushing a message

When a notification is created, the route pushes to all recipient queues:
```python
for recipient_id in recipient_user_ids:
    for message_queue in active_sse_connections.get(recipient_id, []):
        await message_queue.put(sse_payload)
# This wakes up the blocked `await message_queue.get()` in the stream
# which immediately yields the data to the browser
```

### What the browser receives
```
data: {"id": 5, "title": "Server down", "message": "Fix it", "created_at": "2026-05-04T10:00:00"}

```
The `EventSource.onmessage` handler fires, the toast appears, and the list refreshes.

---

## 8. How the Modal Works

### Opening
```js
// NotificationItem.jsx — clicking the row
onClick={() => setModalOpen(true)}

// Passes notification data + resolved sender info as props
<NotificationModal
  notification={notification}
  senderName={senderName}
  senderRole={senderRole}
  onClose={() => setModalOpen(false)}
/>
```

### Auto-mark as read on open
```js
// NotificationModal.jsx
useEffect(() => {
  if (!notification.is_read) {
    markRead(notification.id).then(() => {
      refreshNotifications(activeUser.id)
      refreshAllUnreadCounts(users)  // sidebar badge updates immediately
    })
  }
}, [notification.id])
// Runs once when the modal mounts
```

### Closing
Three ways:
```js
// 1. Click backdrop
<div onClick={onClose}>

// 2. Click X button or Close button
<button onClick={onClose}>

// 3. Press Escape key
useEffect(() => {
  const handleKeyDown = (e) => { if (e.key === 'Escape') onClose() }
  document.addEventListener('keydown', handleKeyDown)
  return () => document.removeEventListener('keydown', handleKeyDown)
}, [onClose])
```

---

## 9. How the Sent Tab Works (Admin)

### Trigger
Admin clicks the "Sent" tab in the Admin Dashboard.

#### FRONTEND — `AdminPanel.jsx` → `SentTab`
```js
useEffect(() => {
  getSentNotifications(activeUser.id)  // GET /notifications/sent/:id
    .then(res => setSentItems(res.data))
}, [activeUser.id])
```

#### BACKEND — `routes/notifications.py`
```python
@router.get("/sent/{user_id}", response_model=List[SentNotificationOut])
def get_sent_notifications(user_id: int, database_session: Session = Depends(get_db)):
    return notification_service.get_sent_notifications(database_session, user_id)
```

#### BACKEND — `services/notification_service.py` → `get_sent_notifications()`
```python
# Find all notifications sent by this user
sent_notifications = database_session.query(Notification)
    .filter(Notification.sent_by_user_id == user_id)
    .order_by(Notification.created_at.desc())
    .all()

# For each, count total recipients and how many have read it
for notification in sent_notifications:
    recipient_count = database_session.query(UserNotification)
        .filter(UserNotification.notification_id == notification.id).count()

    read_count = database_session.query(UserNotification)
        .filter(UserNotification.notification_id == notification.id,
                UserNotification.is_read == True).count()
```

#### DATABASE — what gets queried
```sql
-- Get sent notifications
SELECT * FROM notifications WHERE sent_by_user_id = 1 ORDER BY created_at DESC;

-- For each notification, get delivery stats
SELECT COUNT(*) FROM user_notifications WHERE notification_id = 5;
SELECT COUNT(*) FROM user_notifications WHERE notification_id = 5 AND is_read = true;
```

#### FRONTEND — display
Each sent item shows:
- Title + message preview
- Timestamp
- `received` count (total delivery records)
- `read` count (is_read = true)
- `unread` count (received - read)
- Badge: "Everyone" or "By Role"

---

## 10. How Contact Admin Works (Non-Admin Users)

Non-admin users see a "Contact" tab. They can message Admin or Support.
This reuses the exact same notification system — it's just a ROLE-based notification
sent by a regular user targeting Admin or Support role.

#### FRONTEND — `ContactAdmin.jsx`
```js
await createNotification({
  title,
  message,
  audience_type: 'ROLE',
  roles: ['Admin'],          // or ['Support']
  sent_by_user_id: activeUser.id,
  sent_by_name: activeUser.name,
})
```

This hits the same `POST /notifications` endpoint.
The backend creates delivery records for all users with the Admin (or Support) role.
The sender is excluded (they won't receive their own message).
Admin sees it in their Inbox with the sender's name shown.

---

## 11. How User Switching Works

There is no login. Clicking a user in the sidebar calls `setActiveUser(user)`.

#### FRONTEND — `AppContext.jsx`
```js
// This effect runs every time activeUser changes
useEffect(() => {
  if (!activeUser) return

  // 1. Load this user's notifications
  refreshNotifications(activeUser.id)

  // 2. Close the old SSE connection
  if (eventSourceRef.current) eventSourceRef.current.close()

  // 3. Open a new SSE connection for this user
  const eventSource = new EventSource(`/api/notifications/stream/${activeUser.id}`)
  eventSourceRef.current = eventSource

  eventSource.onmessage = (e) => { ... }

  // 4. Cleanup when switching again
  return () => eventSource.close()
}, [activeUser])
```

Also in `MainContent.jsx`:
```js
// Reset to Inbox tab when user switches
useEffect(() => { setTab('inbox') }, [activeUser?.id])
```

---

## 12. Full Request-Response Flow Diagram

### Sending a notification

```
AdminPanel.jsx
  │ handleSubmit()
  │ createNotification({ title, message, audience_type, roles, sent_by_name })
  ▼
api/index.js
  │ api.post('/notifications', data)
  ▼
Vite proxy
  │ rewrites /api/notifications → http://localhost:8000/notifications
  ▼
FastAPI: POST /notifications
  │ validates body with NotificationCreate schema
  │ calls notification_service.create_notification()
  ▼
notification_service.create_notification()
  │ INSERT INTO notifications (title, message, ...) → gets new id
  │ INSERT INTO notification_roles (if ROLE-based)
  │ SELECT users WHERE role IN (...)  OR  SELECT all users
  │ INSERT INTO user_notifications (user_id, notification_id, is_read=false) × N
  │ COMMIT
  ▼
FastAPI route (after service returns)
  │ SELECT user_notifications WHERE notification_id = new_id → get recipient_ids
  │ for each recipient_id: active_sse_connections[id].put(payload)
  ▼
SSE stream (open in browser for each recipient)
  │ await queue.get() unblocks
  │ yields "data: {...}\n\n"
  ▼
Browser EventSource.onmessage
  │ addToast()
  │ refreshNotifications(activeUser.id)
  │ refreshAllUnreadCounts(users)
  ▼
React re-renders
  │ NotificationList shows new item
  │ Sidebar badges update
  │ Toast appears bottom-right
```

### Marking a notification as read

```
NotificationItem.jsx (hover button) OR NotificationModal.jsx (auto on open)
  │ markRead(notification.id)   ← this is UserNotification.id, not Notification.id
  ▼
api/index.js
  │ api.patch('/notifications/5/read')
  ▼
FastAPI: PATCH /notifications/5/read
  │ calls notification_service.update_read_status(id, is_read=True)
  ▼
notification_service.update_read_status()
  │ SELECT * FROM user_notifications WHERE id = 5
  │ UPDATE user_notifications SET is_read = true WHERE id = 5
  │ COMMIT
  ▼
FastAPI returns { id: 5, is_read: true }
  ▼
Frontend (after await)
  │ refreshNotifications(activeUser.id)  → re-fetches list, row turns gray
  │ refreshAllUnreadCounts(users)        → sidebar badge decrements
  ▼
React re-renders
  │ Blue dot disappears from row
  │ Sidebar badge number decreases (or disappears if 0)
  │ User name goes back to normal weight if no more unreads
```

---

## Key Design Decisions

| Decision | Reason |
|---|---|
| `sent_by_name` stored directly in `notifications` | Avoids a JOIN on every notification fetch |
| `UserNotification.id` used for mark-read, not `Notification.id` | Each user has independent read status |
| Sender excluded from their own delivery records | Admin shouldn't receive their own broadcasts |
| `refreshAllUnreadCounts` called after every read/unread | Keeps all sidebar badges in sync |
| SSE over WebSockets | Simpler for one-way server→client push; no need for bidirectional |
| `asyncio.Queue` per browser tab | Supports multiple open tabs per user cleanly |
| Pydantic schemas separate from SQLAlchemy models | Validation layer is independent of DB layer |
| `db.flush()` before `db.commit()` | Gets the auto-generated ID mid-transaction without committing |
