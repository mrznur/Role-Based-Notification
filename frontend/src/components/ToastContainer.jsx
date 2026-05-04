import React from 'react'
import { useApp } from '../context/AppContext'
import { BellIcon } from './Icons'

export default function ToastContainer() {
  const { toasts } = useApp()
  return (
    <div className="fixed bottom-5 right-5 flex flex-col gap-2 z-50 pointer-events-none">
      {toasts.map(toast => (
        <div
          key={toast.id}
          className="pointer-events-auto flex items-center gap-3 bg-gray-900 text-white text-[13px] font-medium pl-3 pr-4 py-3 rounded-xl shadow-2xl shadow-black/30 animate-slide-in max-w-xs border border-white/10"
        >
          {/* Slack-style notification icon */}
          <div className="w-6 h-6 rounded-md bg-slack-sidebar flex items-center justify-center flex-shrink-0">
            <BellIcon className="w-3.5 h-3.5 text-white" />
          </div>
          <div>
            <p className="text-[11px] text-gray-400 leading-none mb-0.5">NotifyHub</p>
            <p className="leading-tight">{toast.message}</p>
          </div>
        </div>
      ))}
    </div>
  )
}
