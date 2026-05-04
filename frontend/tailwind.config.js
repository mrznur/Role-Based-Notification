/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        // Slack's signature sidebar purple palette
        slack: {
          sidebar:      '#3F0E40',  // deep aubergine
          sidebarHover: '#350D36',  // darker on hover
          sidebarActive:'#1164A3',  // blue active state
          header:       '#350D36',  // slightly darker header
          text:         '#CFC3CF',  // muted lavender text
          textActive:   '#FFFFFF',  // white when active
          border:       '#522653',  // subtle purple border
        },
      },
      keyframes: {
        'fade-up': {
          '0%':   { opacity: '0', transform: 'translateY(6px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'slide-in': {
          '0%':   { opacity: '0', transform: 'translateX(12px)' },
          '100%': { opacity: '1', transform: 'translateX(0)' },
        },
      },
      animation: {
        'fade-up':  'fade-up 0.15s ease-out',
        'slide-in': 'slide-in 0.2s ease-out',
      },
    },
  },
  plugins: [],
}
