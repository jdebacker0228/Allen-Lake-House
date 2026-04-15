import { useState, useEffect, useCallback } from 'react'
import { fetchAllBookings, updateBookingStatus } from '../api'
import { findConflict } from '../utils/conflicts'
import { formatTime } from '../utils/dates'

const ADMIN_PASSWORD = import.meta.env.VITE_ADMIN_PASSWORD || 'lake2024!'

const FAMILY_BORDER = {
  Allen:     'border-l-blue-500',
  Bailey:    'border-l-emerald-500',
  Lunceford: 'border-l-purple-500',
  DeBacker:  'border-l-orange-500',
}

const STATUS_BADGE = {
  pending:  'bg-yellow-100 text-yellow-700 border-yellow-200',
  approved: 'bg-emerald-100 text-emerald-700 border-emerald-200',
  denied:   'bg-red-100 text-red-700 border-red-200',
}

const TABS = ['pending', 'approved', 'denied', 'all']

export default function AdminPanel() {
  const [authed, setAuthed] = useState(false)
  const [password, setPassword] = useState('')
  const [pwError, setPwError] = useState('')

  const [bookings, setBookings] = useState([])
  const [loading, setLoading] = useState(false)
  const [tab, setTab] = useState('pending')
  const [actionId, setActionId] = useState(null)
  const [toast, setToast] = useState('')

  const showToast = (msg) => {
    setToast(msg)
    setTimeout(() => setToast(''), 3500)
  }

  const load = useCallback(async () => {
    setLoading(true)
    const data = await fetchAllBookings()
    setBookings(data)
    setLoading(false)
  }, [])

  useEffect(() => {
    if (authed) load()
  }, [authed, load])

  const login = () => {
    if (password === ADMIN_PASSWORD) {
      setAuthed(true)
      setPwError('')
    } else {
      setPwError('Incorrect password.')
    }
  }

  const handleAction = async (booking, status) => {
    if (status === 'approved') {
      const others = bookings.filter(b => b.status === 'approved' && b.id !== booking.id)
      const conflict = findConflict(booking, others)
      if (conflict) {
        const ok = window.confirm(
          `Warning: This booking conflicts with ${conflict.fullName} (${conflict.family}, ${conflict.startDate}–${conflict.endDate}).\n\nApprove anyway?`
        )
        if (!ok) return
      }
    }

    setActionId(booking.id)
    try {
      await updateBookingStatus(booking.id, status, ADMIN_PASSWORD)
      showToast(status === 'approved' ? 'Booking approved.' : 'Booking denied.')
      await load()
    } catch {
      showToast('Error updating booking.')
    } finally {
      setActionId(null)
    }
  }

  const counts = TABS.reduce((acc, t) => {
    acc[t] = t === 'all' ? bookings.length : bookings.filter(b => b.status === t).length
    return acc
  }, {})

  const visible = tab === 'all' ? bookings : bookings.filter(b => b.status === tab)

  // ── Login screen ──────────────────────────────────────────────────────────
  if (!authed) {
    return (
      <div className="max-w-lg mx-auto px-4 py-10">
        <div className="card max-w-sm mx-auto">
          <div className="text-center mb-6">
            <div className="text-4xl mb-2">🔒</div>
            <h2 className="text-xl font-bold text-gray-800">Admin Access</h2>
            <p className="text-sm text-gray-400 mt-1">Enter the admin password to manage bookings.</p>
          </div>
          <div className="space-y-3">
            <input
              type="password"
              className="form-input"
              placeholder="Password"
              value={password}
              onChange={e => { setPassword(e.target.value); setPwError('') }}
              onKeyDown={e => e.key === 'Enter' && login()}
              autoFocus
            />
            {pwError && <p className="text-red-600 text-sm">{pwError}</p>}
            <button onClick={login} className="w-full btn-primary py-3">
              Login
            </button>
          </div>
        </div>
      </div>
    )
  }

  // ── Admin dashboard ────────────────────────────────────────────────────────
  return (
    <div className="max-w-lg mx-auto px-4 py-5">

      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-xl font-bold text-gray-800">Admin Panel</h2>
        <button onClick={() => setAuthed(false)} className="text-sm text-gray-400 hover:text-gray-600">
          Log out
        </button>
      </div>

      {/* Toast */}
      {toast && (
        <div className="bg-blue-50 border border-blue-200 text-blue-700 text-sm px-4 py-3 rounded-xl mb-4">
          {toast}
        </div>
      )}

      {/* Stats */}
      <div className="grid grid-cols-3 gap-2 mb-4">
        {['pending', 'approved', 'denied'].map(s => (
          <div key={s} className="card text-center py-3">
            <p className="text-2xl font-bold text-gray-800">{counts[s]}</p>
            <p className="text-xs text-gray-400 capitalize mt-0.5">{s}</p>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div className="flex rounded-xl border border-gray-200 overflow-hidden mb-4 bg-white">
        {TABS.map(t => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`flex-1 py-2 text-xs font-semibold capitalize transition-colors ${
              tab === t ? 'bg-blue-900 text-white' : 'text-gray-500 hover:bg-gray-50'
            }`}
          >
            {t} {counts[t] > 0 && <span className="opacity-70">({counts[t]})</span>}
          </button>
        ))}
      </div>

      {/* Booking list */}
      {loading ? (
        <div className="card text-center py-14 text-gray-400">Loading bookings…</div>
      ) : visible.length === 0 ? (
        <div className="card text-center py-10 text-gray-400 text-sm">
          No {tab === 'all' ? '' : tab} bookings.
        </div>
      ) : (
        <div className="space-y-3">
          {visible.map(b => (
            <div key={b.id} className={`card border-l-4 ${FAMILY_BORDER[b.family] || 'border-l-gray-300'}`}>
              <div className="flex items-start justify-between mb-2">
                <div>
                  <p className="font-semibold text-gray-800">{b.fullName}</p>
                  <p className="text-sm text-gray-400">{b.family} family</p>
                </div>
                <span className={`text-xs px-2.5 py-1 rounded-full font-medium border ${STATUS_BADGE[b.status]}`}>
                  {b.status}
                </span>
              </div>

              <div className="text-sm text-gray-600 space-y-0.5 mb-3">
                <p>📅 {b.startDate} → {b.endDate}</p>
                <p>🕐 Arrive {formatTime(b.arrivalTime)} &nbsp;|&nbsp; Depart {formatTime(b.departureTime)}</p>
                <p>👥 {b.numPeople} {b.numPeople === '1' ? 'person' : 'people'}</p>
                <p>{b.exclusive ? '★ Exclusive' : '⟳ Non-exclusive'}</p>
                <p className="text-xs text-gray-300 pt-0.5">Submitted: {b.submittedAt}</p>
              </div>

              {b.status === 'pending' && (
                <div className="flex gap-2">
                  <button
                    onClick={() => handleAction(b, 'approved')}
                    disabled={actionId === b.id}
                    className="flex-1 btn-success py-2 text-sm"
                  >
                    {actionId === b.id ? '…' : 'Approve'}
                  </button>
                  <button
                    onClick={() => handleAction(b, 'denied')}
                    disabled={actionId === b.id}
                    className="flex-1 btn-danger py-2 text-sm"
                  >
                    {actionId === b.id ? '…' : 'Deny'}
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
