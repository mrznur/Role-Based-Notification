import React, { useState, useEffect } from 'react'
import { useApp } from '../context/AppContext'
import { createNotification, getSentNotifications } from '../api'
import { SendIcon, SpinnerIcon, CheckIcon } from './Icons'
import { ROLE_COLORS } from '../utils/roleStyles'
import { UserAvatar } from './Sidebar'

const ALL_ROLES = ['Manager', 'Editor', 'Viewer', 'Support'] // Admin excluded — can't send to self

const ROLE_BADGE = {
  Manager: 'bg-blue-50 text-blue-700 border-blue-200 hover:border-blue-400',
  Editor:  'bg-green-50 text-green-700 border-green-200 hover:border-green-400',
  Viewer:  'bg-slate-50 text-slate-600 border-slate-200 hover:border-slate-400',
  Support: 'bg-yellow-50 text-yellow-700 border-yellow-200 hover:border-yellow-400',
}
const ROLE_BADGE_SELECTED = {
  Manager: 'bg-blue-500 text-white border-blue-500',
  Editor:  'bg-green-500 text-white border-green-500',
  Viewer:  'bg-slate-500 text-white border-slate-500',
  Support: 'bg-yellow-500 text-white border-yellow-500',
}

function timeAgo(dateStr) {
  const diff = Math.floor((Date.now() - new Date(dateStr)) / 1000)
  if (diff < 60)     return 'just now'
  if (diff < 3600)   return `${Math.floor(diff / 60)}m ago`
  if (diff < 86400)  return `${Math.floor(diff / 3600)}h ago`
  if (diff < 604800) return `${Math.floor(diff / 86400)}d ago`
  return new Date(dateStr).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

// ─── COMPOSE TAB ────────────────────────────────────────────────────────────
function ComposeTab({ activeUser, onSent }) {
  const { addToast, refreshAllUnreadCounts, users } = useApp()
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
        title, message,
        audience_type: audience,
        roles: audience === 'ROLE' ? selectedRoles : [],
        sent_by_user_id: activeUser.id,
        sent_by_name: activeUser.name,
      })
      addToast(`Sent to ${audience === 'ALL' ? 'all members' : selectedRoles.join(', ')}`)
      setSent(true)
      setTitle(''); setMessage(''); setAudience('ALL'); setSelectedRoles([])
      setTimeout(() => { setSent(false); onSent() }, 1500)
      refreshAllUnreadCounts(users)
    } catch {
      setError('Failed to send. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const recipientLabel = audience === 'ALL'
    ? 'All members except you'
    : selectedRoles.length > 0 ? selectedRoles.join(', ') : 'No roles selected'

  return (
    <form onSubmit={handleSubmit}>
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">

        {/* Recipients */}
        <div className="px-5 pt-5 pb-4">
          <p className="text-[11px] font-bold text-gray-400 uppercase tracking-widest mb-3">Recipients</p>
          <div className="flex gap-2 mb-3">
            <button type="button" onClick={() => { setAudience('ALL'); setSelectedRoles([]) }}
              className={`flex-1 py-2.5 rounded-lg border-2 text-sm font-bold transition-all ${
                audience === 'ALL' ? 'border-slack-sidebar bg-slack-sidebar text-white' : 'border-gray-200 bg-white text-gray-500 hover:border-gray-300'
              }`}>
              Everyone
            </button>
            <button type="button" onClick={() => setAudience('ROLE')}
              className={`flex-1 py-2.5 rounded-lg border-2 text-sm font-bold transition-all ${
                audience === 'ROLE' ? 'border-slack-sidebar bg-slack-sidebar text-white' : 'border-gray-200 bg-white text-gray-500 hover:border-gray-300'
              }`}>
              By Role
            </button>
          </div>
          {audience === 'ROLE' && (
            <div className="flex flex-wrap gap-2 pt-1">
              {ALL_ROLES.map(role => {
                const isSelected = selectedRoles.includes(role)
                return (
                  <button key={role} type="button" onClick={() => toggleRole(role)}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-semibold border-2 transition-all ${
                      isSelected ? ROLE_BADGE_SELECTED[role] : ROLE_BADGE[role]
                    }`}>
                    {isSelected && <CheckIcon className="w-3 h-3" />}
                    <span className={`w-2 h-2 rounded-full flex-shrink-0 ${isSelected ? 'bg-white/70' : ROLE_COLORS[role]}`} />
                    {role}
                  </button>
                )
              })}
            </div>
          )}
          <p className="text-xs text-gray-400 mt-3">
            Note: <span className="font-medium text-gray-500">You won't receive your own broadcast.</span>
          </p>
        </div>

        <div className="border-t border-gray-100" />

        {/* Subject */}
        <div className="px-5 py-4">
          <p className="text-[11px] font-bold text-gray-400 uppercase tracking-widest mb-2">Subject</p>
          <input type="text" value={title} onChange={e => setTitle(e.target.value)}
            placeholder="e.g. Scheduled maintenance on Friday"
            className="w-full text-base font-semibold text-gray-900 placeholder-gray-300 bg-transparent focus:outline-none" />
        </div>

        <div className="border-t border-gray-100" />

        {/* Message */}
        <div className="px-5 py-4">
          <p className="text-[11px] font-bold text-gray-400 uppercase tracking-widest mb-2">Message</p>
          <textarea value={message} onChange={e => setMessage(e.target.value)}
            placeholder="Write your message here..." rows={5}
            className="w-full text-sm text-gray-700 placeholder-gray-300 bg-transparent focus:outline-none resize-none leading-relaxed" />
        </div>

        {error && (
          <div className="mx-5 mb-4 px-4 py-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-600">{error}</div>
        )}

        {/* Footer */}
        <div className="flex items-center justify-between px-5 py-4 bg-gray-50 border-t border-gray-100">
          <p className="text-xs text-gray-400 truncate mr-4">
            To: <span className="font-semibold text-gray-600">{recipientLabel}</span>
          </p>
          <button type="submit" disabled={loading || sent}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-bold transition-all shadow-sm flex-shrink-0 ${
              sent ? 'bg-green-500 text-white' : 'bg-slack-sidebar hover:bg-slack-header text-white disabled:opacity-50'
            }`}>
            {loading ? <SpinnerIcon className="w-4 h-4" /> : sent ? <CheckIcon className="w-4 h-4" /> : <SendIcon className="w-4 h-4" />}
            {loading ? 'Sending...' : sent ? 'Sent!' : 'Send'}
          </button>
        </div>
      </div>
    </form>
  )
}

// ─── SENT TAB ────────────────────────────────────────────────────────────────
function SentTab({ activeUser }) {
  const [sentItems, setSentItems] = useState([])
  const [loading, setLoading] = useState(true)

  const load = async () => {
    setLoading(true)
    try {
      const res = await getSentNotifications(activeUser.id)
      setSentItems(res.data)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [activeUser.id])

  if (loading) return (
    <div className="flex items-center justify-center py-20">
      <SpinnerIcon className="w-6 h-6 text-gray-300" />
    </div>
  )

  if (sentItems.length === 0) return (
    <div className="flex flex-col items-center justify-center py-20 text-center">
      <div className="w-14 h-14 rounded-2xl bg-gray-100 flex items-center justify-center mb-4">
        <SendIcon className="w-6 h-6 text-gray-300" />
      </div>
      <p className="text-base font-bold text-gray-600">No sent notifications</p>
      <p className="text-sm text-gray-400 mt-1">Broadcasts you send will appear here</p>
    </div>
  )

  return (
    <div className="space-y-3">
      {sentItems.map(item => (
        <div key={item.id} className="bg-white rounded-xl border border-gray-200 shadow-sm p-5">
          <div className="flex items-start justify-between gap-4">
            <div className="flex-1 min-w-0">
              <p className="text-sm font-black text-gray-900 leading-tight">{item.title}</p>
              <p className="text-sm text-gray-500 mt-1 leading-relaxed line-clamp-2">{item.message}</p>
            </div>
            <span className="text-xs text-gray-400 flex-shrink-0 mt-0.5">{timeAgo(item.created_at)}</span>
          </div>

          {/* Stats row */}
          <div className="flex items-center gap-4 mt-4 pt-3 border-t border-gray-100">
            <div className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-blue-400" />
              <span className="text-xs text-gray-500">
                <span className="font-bold text-gray-700">{item.recipient_count}</span> received
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-green-400" />
              <span className="text-xs text-gray-500">
                <span className="font-bold text-gray-700">{item.read_count}</span> read
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-gray-300" />
              <span className="text-xs text-gray-500">
                <span className="font-bold text-gray-700">{item.recipient_count - item.read_count}</span> unread
              </span>
            </div>
            <span className={`ml-auto text-[11px] font-semibold px-2 py-0.5 rounded-full ${
              item.audience_type === 'ALL'
                ? 'bg-purple-100 text-purple-700'
                : 'bg-blue-100 text-blue-700'
            }`}>
              {item.audience_type === 'ALL' ? 'Everyone' : 'By Role'}
            </span>
          </div>
        </div>
      ))}
    </div>
  )
}

// ─── MAIN ADMIN PANEL ────────────────────────────────────────────────────────
export default function AdminPanel() {
  const { activeUser } = useApp()
  const [tab, setTab] = useState('compose')

  return (
    <div className="h-full bg-gray-50 overflow-y-auto">
      <div className="max-w-2xl mx-auto px-4 sm:px-6 py-8">

        {/* Header */}
        <div className="mb-5">
          <h1 className="text-xl font-black text-gray-900">Admin Dashboard</h1>
          <p className="text-sm text-gray-400 mt-1">Manage broadcasts and track delivery</p>
        </div>

        {/* Sender card */}
        <div className="flex items-center gap-3 px-4 py-3 bg-white rounded-xl border border-gray-200 shadow-sm mb-5">
          <UserAvatar name={activeUser?.name || ''} role={activeUser?.role || ''} size="lg" />
          <div>
            <p className="text-sm font-bold text-gray-900 leading-tight">{activeUser?.name}</p>
            <p className="text-xs text-gray-400 mt-0.5">{activeUser?.role}</p>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-1 bg-white border border-gray-200 rounded-xl p-1 mb-5 shadow-sm">
          {[
            { key: 'compose', label: 'Compose' },
            { key: 'sent',    label: 'Sent' },
          ].map(t => (
            <button key={t.key} onClick={() => setTab(t.key)}
              className={`flex-1 py-2 rounded-lg text-sm font-bold transition-all ${
                tab === t.key
                  ? 'bg-slack-sidebar text-white shadow-sm'
                  : 'text-gray-500 hover:text-gray-700'
              }`}>
              {t.label}
            </button>
          ))}
        </div>

        {/* Tab content */}
        {tab === 'compose'
          ? <ComposeTab activeUser={activeUser} onSent={() => setTab('sent')} />
          : <SentTab activeUser={activeUser} />
        }
      </div>
    </div>
  )
}
