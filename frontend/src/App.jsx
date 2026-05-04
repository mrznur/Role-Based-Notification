import React, { useState } from 'react'
import { AppProvider, useApp } from './context/AppContext'
import Sidebar from './components/Sidebar'
import MainContent from './components/MainContent'
import ToastContainer from './components/ToastContainer'

function Layout() {
  const [sidebarOpen, setSidebarOpen] = useState(false)

  return (
    <div className="flex h-screen overflow-hidden bg-white">
      {/* Mobile overlay — tapping outside closes sidebar */}
      {sidebarOpen && (
        <div
          className="fi