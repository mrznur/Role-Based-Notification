import React, { useState } from 'react'
import { useApp } from '../context/AppContext'
import { createNotification } from '../api'
import { SendIcon, SpinnerIcon, CheckIcon } from './Icons'
import { UserAvatar } from './Sidebar'

export default function ContactAdmin() {
  const { activeUser, addToast, refreshAllUnreadCounts, users } = useApp()
  const [title, setTitle] = useState('')
  const [message, setMessage] = useState('')
  const [target, setTarget] = useState('Admin') // 'Admin' or 'Support'
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [sent, setSent] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    if (!title.trim() || !message.trim()) return setError('Subject and message are required.')
    setLoading(true)
    try {
      await createNotification({
        title,
        message,
        audience_type: 'ROLE',
        roles: [target],
        sent_by_user_id: activeUser.id,
        sent_by_name: activeUser.name,
      })
      addToast(`Message sent to ${target}`)
      setSent(true)
      setTitle(''); setMessage('')
      setTimeout(() => setSent(false), 3000)
      refreshAllUnreadCounts(users)
    } catch {
      setError('Failed to send. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="h-full bg-gray-50 overflow-y-auto">
      <div className="max-w-2xl mx-auto px-4 sm:px-6 py-8">

        {/* Header */}
        <div className="mb-5">
          <h1 className="text-xl font-black text-gray-900">Contact</h1>
          <p className="text-sm text-gray-400 mt-1">Send a message to Admin or Support</p>
        </div>

        {/* Sender card */}
        <div className="flex items-center gap-3 px-4 py-3 bg-white rounded-xl border border-gray-200 shadow-sm mb-5">
          <UserAvatar name={activeUser?.name || ''} role={activeUser?.role || ''} size="lg" />
          <div>
            <p className="text-sm font-bold text-gray-900 leading-tight">{activeUser?.name}</p>
            <p className="text-xs text-gray-400 mt-0.5">{activeUser?.role} · Sending as yourself</p>
          </div>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit}>
          <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">

            {/* Send to */}
            <div className="px-5 pt-5 pb-4">
              <p className="text-[11px] font-bold text-gray-400 uppercase tracking-widest mb-3">Send To</p>
              <div className="flex gap-2">
                {['Admin', 'Support'].map(role => (
                  <button key={role} type="button" onClick={() => setTarget(role)}
                    className={`flex-1 py-2.5 rounded-lg border-2 text-sm font-bold transition-all ${
                      target === role
                        ? 'border-slack-sidebar bg-slack-sidebar text-white'
                        : 'border-gray-200 bg-white text-gray-500 hover:border-gray-300'
                    }`}>
                    {role}
                  </button>
                ))}
              </div>
            </div>

            <div className="border-t border-gray-100" />

            {/* Subject */}
            <div className="px-5 py-4">
              <p className="text-[11px] font-bold text-gray-400 uppercase tracking-widest mb-2">Subject</p>
              <input type="text" value={title} onChange={e => setTitle(e.target.value)}
                placeholder="What is this about?"
                className="w-full text-base font-semibold text-gray-900 placeholder-gray-300 bg-transparent focus:outline-none" />
            </div>

            <div className="border-t border-gray-100" />

            {/* Message */}
            <div className="px-5 py-4">
              <p className="text-[11px] font-bold text-gray-400 uppercase tracking-widest mb-2">Message</p>
              <textarea value={message} onChange={e => setMessage(e.target.value)}
                placeholder="Describe your issue or request..."
                rows={5}
                className="w-full text-sm text-gray-700 placeholder-gray-300 bg-transparent focus:outline-none resize-none leading-relaxed" />
            </div>

            {error && (
              <div className="mx-5 mb-4 px-4 py-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-600">{error}</div>
            )}

            {/* Footer */}
            <div className="flex items-center justify-between px-5 py-4 bg-gray-50 border-t border-gray-100">
              <p className="text-xs text-gray-400">
                To: <span className="font-semibold text-gray-600">{target} team</span>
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
      </div>
    </div>
  )
}
