import { NavLink } from 'react-router-dom'

export default function Navbar() {
  return (
    <nav className="bg-blue-900 text-white shadow-lg sticky top-0 z-50">
      <div className="max-w-lg mx-auto px-4 py-3 flex items-center justify-between">
        <div>
          <p className="text-base font-bold leading-tight tracking-tight">Lake of the Ozarks</p>
          <p className="text-blue-300 text-xs">Family Cabin Scheduler</p>
        </div>
        <div className="flex gap-1">
          {[
            { to: '/', label: 'Calendar' },
            { to: '/book', label: 'Book' },
            { to: '/admin', label: 'Admin' },
          ].map(({ to, label }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              className={({ isActive }) =>
                `px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-white text-blue-900'
                    : 'text-blue-200 hover:bg-blue-800'
                }`
              }
            >
              {label}
            </NavLink>
          ))}
        </div>
      </div>
    </nav>
  )
}
