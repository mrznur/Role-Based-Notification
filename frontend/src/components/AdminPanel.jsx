import React, { useState } from 'react'
import { useApp } from '../context/AppContext'
import { createNotification } from '../api'
import { SendIcon, SpinnerIcon, CheckIcon, UserGroupIcon } from './Icons'
import { ROLE_COLORS } from '../utils/roleStyles'
import { UserAvatar } from './Sidebar'

const ALL_ROLES = ['Admin', 'Manager', 'Editor', 'Viewer', 'Support']

export default function AdminPanel() {
  const { activeUser, addToast, refreshAllUnreadCounts, users } = useApp()
  const [title, setTitle] = useState('')
  const [message, setMessage] = useState('')
  const [audience, setAudience] = useState('ALL')
  const [selectedRoles, setSelectedRoles] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [sent, setSent] = useState(false)

  const toggleRole = (role) =>
    setSelectedRoles(prev =>
      prev.includes(role) ? prev.filter(r => r !== role) : [...prev, role]
    )

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    if (!title.trim() || !message.trim()) return setError('Title and message are required.')
    if (audience === 'ROLE' && selectedRoles.length === 0) return setError('Select at least one role.')

    setLoading(true)
    try {
      await createNotification({
        title,
        message,
        audience_type: audience,
        roles: audience === 'ROLE' ? selectedRoles : [],
        sent_by_user_id: activeUser.id,
        sent_by_name: activeUser.name,
      })
      addToast(`Sent to ${audience === 'ALL' ? 'all members' : selectedRoles.join(', ')}`)
      setSent(true)
      setTitle(''); setMessage(''); setAudience('ALL'); setSelectedRoles([])
      setTimeout(() => setSent(false), 3000)
      // Refresh sidebar badges for all users
      refreshAllUnreadCounts(users)
    } catch {
      setError('Failed to send. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const recipientSummary = audience === 'ALL'
    ? 'All team members'
    : selectedRoles.length > 0
      ? selectedRoles.join(', ')
      : 'No roles selected'

  return (
    <div className="h-full flex items-start justify-center px-6 py-8 bg-gray-50">
      <div className="w-full max-w-xl">

        {/* Page title */}
        <div className="mb-6">
          <h1 className="text-xl font-black text-gray-900">New Broadcast</h1>
          <p className="text-sm text-gray-500 mt-1">Send a notification to your team members</p>
        </div>

        {/* Sender info row */}
        <div className="flex items-center gap-3 mb-5 px-4 py-3 bg-white rounded-xl border border-gray-200 shadow-sm">
          <UserAvatar name={activeUser?.name || ''} role={activeUser?.role || ''} size="lg" />
          <div>
            <p className="text-sm font-bold text-gray-900">{activeUser?.name}</p>
            <p className="text-xs text-gray-400">{activeUser?.role} · Sending as yourself</p>
          </div>
        </div>

        {/* Compose card */}
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">

          {/* Recipients */}
          <div className="px-5 pt-5 pb-4 border-b border-gray-100">
            <label className="block text-xs font-bold text-gray-400 uppercase tracking-widest mb-3">
              To
            </label>
            <div className="flex flex-wrap gap-2">
              {/* Everyone pill */}
              <button
                type="button"
                onClick={() => { setAudience('ALL'); setSelectedRoles([]) }}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-semibold border-2 transition-all ${
                  audience === 'ALL'
                    ? 'bg-slack-sidebar border-slack-sidebar text-white'
                    : 'bg-white border-gray-200 text-gray-500 hover:border-gray-300'
                }`}
              >
                <UserGroupIcon className="w-3.5 h-3.5" />
                Everyone
              </button>

              {/* Role pills */}
              {ALL_ROLES.map(role => {
                const isSelected = audience === 'ROLE' && selectedRoles.includes(role)
                return (
                  <button
                    key={role}
                    type="button"
                    onClick={() => { setAudience('ROLE'); toggleRole(role) }}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-semibold border-2 transition-all ${
                      isSelected
                        ? 'bg-slack-sidebar border-slack-sidebar text-white'
                        : 'bg-white border-gray-200 text-gray-500 hover:border-gray-300'
                    }`}
                  >
                    <span className={`w-2 h-2 rounded-full ${ROLE_COLORS[role]}`} />
                    {role}
                  </button>
                )
              })}
            </div>
          </div>

          {/* Subject */}
          <div className="px-5 py-4 border-b border-gray-100">
            <label className="block text-xs font-bold text-gray-400 uppercase tracking-widest mb-2">
              Subject
            </label>
            <input
              type="text"
              value={title}
              onChange={e => setTitle(e.target.value)}
              placeholder="e.g. System maintenance on Friday"
              className="w-full text-base text-gray-900 placeholder-gray-300 focus:outline-none bg-transparent font-medium"
            />
          </div>

          {/* Message */}
          <div className="px-5 py-4">
            <label className="block text-xs font-bold text-gray-400 uppercase tracking-widest mb-2">
              Message
            </label>
            <textarea
              value={message}
              onChange={e => setMessage(e.target.value)}
              placeholder="Write your message here..."
              rows={5}
              className="w-full text-sm text-gray-700 placeholder-gray-300 focus:outline-none resize-none bg-transparent leading-relaxed"
            />
          </div>

          {/* Error */}
          {error && (
            <div className="mx-5 mb-4 px-4 py-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-600">
              {error}
            </div>
          )}

          {/* Footer */}
          <div className="flex items-center justify-between px-5 py-4 bg-gray-50 border-t border-gray-100">
            <p className="text-sm text-gray-400">
              → <span className="font-semibold text-gray-600">{recipientSummary}</span>
            </p>
            <button
              onClick={handleSubmit}
              disabled={loading || sent}
              className={`flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-bold transition-all shadow-sm ${
                sent
                  ? 'bg-green-500 text-white shadow-green-200'
                  : 'bg-slack-sidebar hover:bg-slack-header text-white shadow-purple-200 disabled:opacity-50'
              }`}
            >
              {loading ? <SpinnerIcon className="w-4 h-4" />
               : sent   ? <CheckIcon className="w-4 h-4" />
               :           <SendIcon className="w-4 h-4" />}
              {loading ? 'Sending...' : sent ? 'Sent!' : 'Send'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
