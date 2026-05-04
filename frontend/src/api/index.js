import axios from 'axios'

const api = axios.create({
  baseURL: '/api',
})

export const getUsers = () => api.get('/users')

export const createNotification = (data) => api.post('/notifications', data)

export const getUserNotifications = (userId) =>
  api.get(`/notifications/user/${userId}`)

export const getUnreadCount = (userId) =>
  api.get(`/notifications/user/${userId}/unread-count`)

export const markRead = (userNotificationId) =>
  api.patch(`/notifications/${userNotificationId}/read`)

export const markUnread = (userNotificationId) =>
  api.patch(`/notifications/${userNotificationId}/unread`)

export const getSentNotifications = (userId) =>
  api.get(`/notifications/sent/${userId}`)
