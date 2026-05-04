import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react'
import { getUsers, getUserNotifications, getUnreadCount } from '../api'

const AppContext = createContext(null)

export function AppProvider({ children }) {
  const [users, setUsers] = useState([])
  const [activeUser, setActiveUser] = useState(null)
  const [notifications, setNotifications] = useState([])
  const [unreadCount, setUnreadCount] = useState(0)

  // Per-user unread counts — { userId: count } — used for sidebar badges
  const [userUnreadCounts, setUserUnreadCounts] = useState({})

  const [toasts, setToasts] = useState([])
  const eventSourceRef = useRef(null)

  // Load all users on mount
  useEffect(() => {
    getUsers().then((res) => {
      setUsers(res.data)
      if (res.data.length > 0) setActiveUser(res.data[0])
    })
  }, [])

  const addToast = useCallback((message) => {
    const id = Date.now()
    setToasts((prev) => [...prev, { id, message }])
    setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 4000)
  }, [])

  // Fetch notifications + unread count for the active user
  const refreshNotifications = useCallback(async (userId) => {
    if (!userId) return
    const [notifRes, countRes] = await Promise.all([
      getUserNotifications(userId),
      getUnreadCount(userId),
    ])
    setNotifications(notifRes.data)
    setUnreadCount(countRes.data.unread_count)
  }, [])

  // Fetch unread counts for ALL users — used to show badges in sidebar
  const refreshAllUnreadCounts = useCallback(async (allUsers) => {
    const counts = await Promise.all(
      allUsers.map(user =>
        getUnreadCount(user.id).then(res => ({ id: user.id, count: res.data.unread_count }))
      )
    )
    const countMap = {}
    counts.forEach(({ id, count }) => { countMap[id] = count })
    setUserUnreadCounts(countMap)
  }, [])

  // When users are loaded, fetch all their unread counts
  useEffect(() => {
    if (users.length > 0) {
      refreshAllUnreadCounts(users)
    }
  }, [users.length]) // only re-run when the count changes, not on every render

  // When active user changes: reload their notifications + reconnect SSE
  useEffect(() => {
    if (!activeUser) return
    refreshNotifications(activeUser.id)

    if (eventSourceRef.current) eventSourceRef.current.close()

    const eventSource = new EventSource(`/api/notifications/stream/${activeUser.id}`)
    eventSourceRef.current = eventSource

    eventSource.onmessage = (e) => {
      const data = JSON.parse(e.data)
      addToast(`${data.sent_by_name || 'Someone'}: ${data.title}`)
      refreshNotifications(activeUser.id)
      // Also refresh all sidebar counts so other users' badges update
      refreshAllUnreadCounts(users)
    }

    return () => eventSource.close()
  }, [activeUser, refreshNotifications, addToast, refreshAllUnreadCounts, users])

  return (
    <AppContext.Provider value={{
      users,
      activeUser,
      setActiveUser,
      notifications,
      unreadCount,
      userUnreadCounts,
      refreshNotifications,
      refreshAllUnreadCounts,
      toasts,
      addToast,
    }}>
      {children}
    </AppContext.Provider>
  )
}

export function useApp() {
  return useContext(AppContext)
}
