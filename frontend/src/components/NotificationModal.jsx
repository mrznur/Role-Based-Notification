import React, { useEffect } from 'react'
import { markRead, markUnread } from '../api'
import { useApp } from '../context/AppContext'
import { CheckIcon, XIcon } from './Icons'
import { UserAvatar } from './Sidebar'

function timeAgo(dateStr) {
  const diff = Math.floor((Date.now() - new Date(dateStr)) / 1000)
  if (diff < 60)     return 'just now'
  if (diff < 3600)   return `${Math.floor(diff / 60)}m ago`
  if (diff < 86400)  return `${Math.floor(diff / 3600)}h ago`
  if (diff < 604800) return `${Math.floor(diff / 86400)}d ago`
  return new Date(dateStr).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}

export default function NotificationModal({ notification, onClose }) {
  const { activeUser, refreshNotifications } = useApp()

  // Close on Escape key
  useEffect(() => {
    const handleKeyDown = (e) => { if (e.key === 'Escape') onClose() }
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [onClose])

  // Auto mark as read when opened
  useEffect(() => {
    if (!notification.is_read) {
      markRead(notification.id).then(() => refreshNotifications(activeUser.id))
    }
  }, [notification.id])

  const handleToggleRead = async () => {
    if (notification.is_read) await markUnread(notification.id)
    else await markRead(notification.id)
    await refreshNotifications(activeUser.id)
    onClose()
  }

  const senderName = notification.sent_by_name || 'System'
  // Derive a fake role for the avatar color — use first letter heuristic or default
  const senderRole = 'Admin'

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="relative bg-white rounded-2xl shadow-2xl w-full max-w-lg mx-4 overflow-hidden animate-fade-up"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100 bg-gray-50">
          <div className="flex items-center gap-3">
            {/* Sender avatar */}
            <UserAvatar name={senderName} role={senderRole} size="lg" />
            <div>
              <p className="text-base font-black text-gray-900 leading-tight">{senderName}</p>
              <p className="text-xs text-gray-400 leading-tight mt-0.5">{timeAgo(notification.created_at)}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-gray-400 hover:text-gray-700 hover:bg-gray-200 transition"
          >
            <XIcon className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="px-6 py-5">
          <h2 className="text-lg font-black text-gray-900 leading-snug mb-3">
            {notification.title}
          </h2>
          <p className="text-sm text-gray-600 leading-relaxed">
            {notification.message}
          </p>

          {/* Meta */}
          <div className="mt-5 pt-4 border-t border-gray-100 flex items-center gap-3 flex-wrap">
            <span className="text-xs text-gray-400">
              {new Date(notification.created_at).toLocaleString('en-US', {
                weekday: 'short', month: 'short', day: 'numeric',
                hour: '2-digit', minute: '2-digit'
              })}
            </span>
            <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${
              notification.is_read
                ? 'bg-gray-100 text-gray-500'
                : 'bg-blue-100 text-blue-700'
            }`}>
              {notification.is_read ? 'Read' : 'Unread'}
            </span>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2 px-5 py-4 border-t border-gray-100 bg-gray-50">
          <button
            onClick={handleToggleRead}
            className="flex items-center gap-1.5 px-4 py-2 rounded-lg border border-gray-200 bg-white text-sm font-semibold text-gray-600 hover:border-gray-300 hover:text-gray-900 transition"
          >
            <CheckIcon className="w-3.5 h-3.5" />
            {notification.is_read ? 'Mark as Unread' : 'Mark as Read'}
          </button>
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-lg bg-slack-sidebar text-white text-sm font-bold hover:bg-slack-header transition"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  )
}
