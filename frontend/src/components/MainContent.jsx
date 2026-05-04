import React, { useState } from 'react'
import { useApp } from '../context/AppContext'
import NotificationList from './NotificationList'
import AdminPanel from './AdminPanel'
import { BellIcon, SendIcon, HashIcon } from './Icons'

// Hamburger icon for mobile
function MenuIcon({ className = "w-5 h-5" }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5" />
    </svg>
  )
}

export default function MainContent({ onMenuClick }) {
  const { activeUser, unreadCount, notifications } = useApp()
  const [tab, setTab] = useState('inbox')
  const isAdmin = activeUser?.role === 'Admin'

  return (
    <div className="flex-1 flex flex-col overflow-hidden bg-white min-w-0">

      {/* Top bar */}
      <div className="h-[52px] flex items-center justify-between px-4 border-b border-gray-200 flex-shrink-0 bg-white shadow-sm">
        <div className="flex items-center gap-3 min-w-0">
          {/* Hamburger — only on mobile */}
          <button
            onClick={onMenuClick}
            className="lg:hidden p-1 rounded text-gray-500 hover:bg-gray-100 transition flex-shrink-0"
          >
            <MenuIcon />
          </button>

          <HashIcon className="w-4 h-4 text-gray-400 flex-shrink-0" />
          <span className="font-black text-gray-900 text-base truncate">
            {tab === 'inbox' ? 'notifications' : 'broadcast'}
          </span>
          <span className="text-gray-300 hidden md:block">|</span>
          <span className="text-sm text-gray-400 hidden md:block truncate">
            {tab === 'inbox'
              ? `${notifications.length} messages · ${unreadCount} unread`
              : 'Send to roles or everyone'}
          </span>
        </div>

        {/* Tabs */}
        <div className="flex items-center gap-1 flex-shrink-0">
          <TopBarTab
            active={tab === 'inbox'}
            onClick={() => setTab('inbox')}
            icon={<BellIcon className="w-4 h-4" />}
            label="Inbox"
            badge={unreadCount}
          />
          {isAdmin && (
            <TopBarTab
              active={tab === 'compose'}
              onClick={() => setTab('compose')}
              icon={<SendIcon className="w-4 h-4" />}
              label="Compose"
            />
          )}
        </div>
      </div>

      {/* Body */}
      <div className="flex-1 overflow-y-auto bg-white">
        {tab === 'compose' && isAdmin
          ? <AdminPanel />
          : <NotificationList />
        }
      </div>
    </div>
  )
}

function