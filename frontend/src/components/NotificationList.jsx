import React, { useState } from 'react'
import { useApp } from '../context/AppContext'
import NotificationItem from './NotificationItem'
import { SearchIcon } from './Icons'

export default function NotificationList() {
  const { notifications } = useApp()
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('All')

  const filtered = notifications.filter(n => {
    const matchSearch =
      !search ||
      n.title.toLowerCase().includes(search.toLowerCase()) ||
      n.message.toLowerCase().includes(search.toLowerCase())
    const matchFilter =
      filter === 'All' ||
      (filter === 'Unread' && !n.is_read) ||
      (filter === 'Read' && n.is_read)
    return matchSearch && matchFilter
  })

  const counts = {
    All:    notifications.length,
    Unread: notifications.filter(n => !n.is_read).length,
    Read:   notifications.filter(n => n.is_read).length,
  }

  return (
    <div className="flex flex-col h-full">

      {/* Search bar — like Slack's channel search */}
      <div className="px-4 py-3 border-b border-gray-100 bg-white sticky top-0 z-10">
        <div className="flex items-center gap-3">
          <div className="relative flex-1">
            <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" />
            <input
              type="text"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search notifications..."
              className="w-full pl-8 pr-3 py-1.5 text-sm bg-gray-100 border border-transparent rounded-md text-gray-900 placeholder-gray-400 focus:outline-none focus:bg-white focus:border-gray-300 transition"
            />
          </div>
          {/* Filter pills */}
          <div className="flex items-center gap-1 flex-shrink-0">
            {['All', 'Unread', 'Read'].map(f => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`px-2.5 py-1 rounded text-sm font-semibold transition-all ${
                  filter === f
                    ? 'bg-gray-900 text-white'
                    : 'text-gray-500 hover:bg-gray-100 hover:text-gray-700'
                }`}
              >
                {f}
                {counts[f] > 0 && (
                  <span className={`ml-1 text-[10px] ${filter === f ? 'opacity-60' : 'text-gray-400'}`}>
                    {counts[f]}
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Message list — like Slack's message feed */}
      <div className="flex-1 overflow-y-auto">
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full py-24 text-center px-6">
            <div className="w-16 h-16 rounded-2xl bg-gray-100 flex items-center justify-center mb-4">
              <SearchIcon className="w-7 h-7 text-gray-300" />
            </div>
            <p className="text-[15px] font-bold text-gray-700">
              {search ? `No results for "${search}"` : "You're all caught up!"}
            </p>
            <p className="text-sm text-gray-400 mt-1">
              {search ? 'Try different keywords' : 'New notifications will appear here'}
            </p>
          </div>
        ) : (
          <div className="divide-y divide-gray-100">
            {filtered.map(notification => (
              <NotificationItem key={notification.id} notification={notification} />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
