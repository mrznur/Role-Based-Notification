import React, { useState } from 'react'
import { useApp } from '../context/AppContext'
import { ChevronRightIcon, BoltIcon, XIcon } from './Icons'
import { ROLE_COLORS } from '../utils/roleStyles'

// Colored square avatar with initials
function UserAvatar({ name, role, size = 'sm' }) {
  const initials = name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()
  const color = ROLE_COLORS[role] || 'bg-slate-500'
  const sz = size === 'lg' ? 'w-9 h-9 text-sm rounded-lg' : 'w-6 h-6 text-[11px] rounded'
  return (
    <div className={`${sz} ${color} flex items-center justify-center font-bold text-white flex-shrink-0`}>
      {initials}
    </div>
  )
}

export { UserAvatar }

export default function Sidebar({ onClose }) {
  const { users, activeUser, setActiveUser, unreadCount, userUnreadCounts } = useApp()
  const [membersOpen, setMembersOpen] = useState(true)

  const handleSelectUser = (user) => {
    setActiveUser(user)
    if (onClose) onClose() // close sidebar on mobile after selecting
  }

  return (
    <aside className="w-64 flex-shrink-0 flex flex-col h-full bg-slack-sidebar select-none">

      {/* Workspace header */}
      <div className="h-[52px] flex items-center justify-between px-4 border-b border-slack-border flex-shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-6 h-6 bg-white rounded-md flex items-center justify-center flex-shrink-0">
            <BoltIcon className="w-3.5 h-3.5 text-slack-sidebar" />
          </div>
          <span className="font-black text-white text-base truncate tracking-tight">NotifyHub</span>
        </div>
        {/* Close button — only visible on mobile */}
        <button
          onClick={onClose}
          className="lg:hidden w-7 h-7 rounded-full bg-white/20 hover:bg-white/30 flex items-center justify-center transition flex-shrink-0"
        >
          <XIcon className="w-3.5 h-3.5 text-white" />
        </button>
      </div>

      {/* Members list */}
      <div className="px-2 pt-3 flex-shrink-0">
        <button
          onClick={() => setMembersOpen(o => !o)}
          className="w-full flex items-center gap-1.5 px-2 py-1.5 rounded hover:bg-slack-sidebarHover transition group"
        >
          <ChevronRightIcon className={`w-3 h-3 text-slack-text transition-transform ${membersOpen ? 'rotate-90' : ''}`} />
          <span className="text-sm font-semibold text-slack-text group-hover:text-white">Members</span>
        </button>

        {membersOpen && (
          <div className="mt-1 space-y-0.5">
            {users.map(user => {
              const isActive = activeUser?.id === user.id
              const userUnread = userUnreadCounts[user.id] || 0
              const hasUnread = userUnread > 0

              return (
                <button
                  key={user.id}
                  onClick={() => handleSelectUser(user)}
                  className={`w-full flex items-center gap-2.5 px-2 py-2 rounded transition-all text-left ${
                    isActive ? 'bg-slack-sidebarActive' : 'hover:bg-slack-sidebarHover'
                  }`}
                >
                  <div className="relative flex-shrink-0">
                    <UserAvatar name={user.name} role={user.role} />
                    <span className="absolute -bottom-0.5 -right-0.5 w-2 h-2 rounded-full bg-green-400 border border-slack-sidebar" />
                  </div>

                  <div className="flex-1 min-w-0">
                    {/* Bold name if has unread */}
                    <p className={`text-sm truncate leading-tight ${
                      isActive ? 'text-white font-semibold'
                      : hasUnread ? 'text-white font-bold'
                      : 'text-slack-text font-medium'
                    }`}>
                      {user.name}
                    </p>
                    {/* Role shown below name */}
                    <p className="text-xs text-slack-text/60 truncate leading-tight">{user.role}</p>
                  </div>

                  {/* Unread badge */}
                  {hasUnread && (
                    <span className="text-[11px] font-black px-1.5 py-0.5 rounded-full leading-none flex-shrink-0 bg-white text-slack-sidebar">
                      {userUnread}
                    </span>
                  )}
                </button>
              )
            })}
          </div>
        )}
      </div>

      <div className="flex-1" />

      {/* Active user footer */}
      {activeUser && (
        <div className="border-t border-slack-border p-3 flex-shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="relative flex-shrink-0">
              <UserAvatar name={activeUser.name} role={activeUser.role} size="lg" />
              <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-green-400 border-2 border-slack-sidebar" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold text-white truncate leading-tight">{activeUser.name}</p>
              <p className="text-xs text-slack-text truncate leading-tight mt-0.5">{activeUser.role}</p>
            </div>
            {unreadCount > 0 && (
              <span className="bg-red-500 text-white text-[11px] font-black px-1.5 py-0.5 rounded-full leading-none flex-shrink-0">
                {unreadCount}
              </span>
            )}
          </div>
        </div>
      )}
    </aside>
  )
}
