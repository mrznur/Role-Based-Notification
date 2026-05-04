import React, { useState } from 'react'
import { markRead, markUnread } from '../api'
import { useApp } from '../context/AppContext'
import { UserAvatar } from './Sidebar'
import { CheckIcon } from './Icons'
import NotificationModal from './NotificationModal'

function timeAgo(dateStr) {
  const diff = Math.floor((Date.now() - new Date(dateStr)) / 1000)
  if (diff < 60)     return 'just now'
  if (diff < 3600)   return `${Math.floor(diff / 60)}m ago`
  if (diff < 86400)  return `${Math.floor(diff / 3600)}h ago`
  if (diff < 604800) return `${Math.floor(diff / 86400)}d ago`
  return new Date(dateStr).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

export default function NotificationItem({ notification }) {
  const { activeUser, users, refreshNotifications, refreshAllUnreadCounts } = useApp()
  const [loading, setLoading] = useState(false)
  const [modalOpen, setModalOpen] = useState(false)

  const senderUser = users.find(u => u.name === notification.sent_by_name)
  const senderName = notification.sent_by_name || 'Rafiul Islam'
  const senderRole = senderUser?.role || 'Admin'

  const handleToggleRead = async (e) => {
    e.stopPropagation()
    setLoading(true)
    try {
      if (notification.is_read) await markUnread(notification.id)
      else await markRead(notification.id)
      await refreshNotifications(activeUser.id)
      refreshAllUnreadCounts(users) // update sidebar badges
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      <div
        onClick={() => setModalOpen(true)}
        className={`group flex gap-3 px-4 py-3 transition-colors cursor-pointer ${
          notification.is_read
            ? 'hover:bg-gray-50'
            : 'bg-blue-50/40 hover:bg-blue-50/70'
        }`}
      >
        {/* Sender avatar */}
        <div className="flex-shrink-0 mt-0.5">
          <UserAvatar name={senderName} role={senderRole} size="lg" />
        </div>

        {/* Message body */}
        <div className="flex-1 min-w-0">
          <div className="flex items-baseline gap-2 mb-0.5 flex-wrap">
            <span className={`text-base font-black leading-tight ${
              notification.is_read ? 'text-gray-500' : 'text-gray-900'
            }`}>
              {senderName}
            </span>
            {/* Role label next to name */}
            <span className="text-xs text-gray-400 font-medium">{senderRole}</span>
            {!notification.is_read && (
              <span className="w-2 h-2 rounded-full bg-blue-600 flex-shrink-0" />
            )}
            <span className="text-xs text-gray-400 font-normal ml-auto">
              {timeAgo(notification.created_at)}
            </span>
          </div>

          <p className={`text-sm font-bold leading-snug ${
            notification.is_read ? 'text-gray-400' : 'text-gray-800'
          }`}>
            {notification.title}
          </p>

          <p className={`text-sm leading-relaxed mt-0.5 truncate ${
            notification.is_read ? 'text-gray-400' : 'text-gray-600'
          }`}>
            {notification.message}
          </p>
        </div>

        {/* Hover action */}
        <div className="flex-shrink-0 opacity-0 group-hover:opacity-100 transition-opacity self-start mt-1">
          <button
            onClick={handleToggleRead}
            disabled={loading}
            title={notification.is_read ? 'Mark unread' : 'Mark read'}
            className="flex items-center gap-1 px-2 py-1 rounded border border-gray-200 bg-white text-xs font-semibold text-gray-500 hover:text-gray-800 hover:border-gray-300 hover:shadow-sm transition-all whitespace-nowrap"
          >
            {loading
              ? <div className="w-3 h-3 border-2 border-gray-400 border-t-transparent rounded-full animate-spin" />
              : <CheckIcon className="w-3 h-3" />
            }
            {notification.is_read ? 'Unread' : 'Read'}
          </button>
        </div>
      </div>

      {modalOpen && (
        <NotificationModal
          notification={notification}
          senderName={senderName}
          senderRole={senderRole}
          onClose={() => setModalOpen(false)}
        />
      )}
    </>
  )
}
