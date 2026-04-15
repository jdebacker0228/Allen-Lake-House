import { useState, useEffect } from 'react'
import { fetchApprovedBookings, submitBooking } from '../api'
import { findConflict, getConflictMessage } from '../utils/conflicts'

const FAMILIES = ['Allen', 'Bailey', 'Lunceford', 'DeBacker']

const FAMILY_COLORS = {
  Allen:     'border-blue-500 bg-blue-50 text-blue-700',
  Bailey:    'border-emerald-500 bg-emerald-50 text-emerald-700',
  Lunceford: 'border-purple-500 bg-purple-50 text-purple-700',
  DeBacker:  'border-orange-500 bg-orange-50 text-orange-700',
}

const blank = {
  fullName: '',
  email: '',
  family: '',
  startDate: '',
  endDate: '',
  arrivalTime: '',
  departureTime: '',
  numPeople: '',
  exclusive: false,
}

export default function BookingForm() {
  const [form, setForm] = useState(blank)
  const [approvedBookings, setApprovedBookings] = useState([])
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [submitted, setSubmitted] = useState(false)

  useEffect(() => {
    fetchApprovedBookings().then(setApprovedBookings)
  }, [])

  const set = (field, value) => {
    setForm(f => ({ ...f, [field]: value }))
    setError('')
  }

  const validate = () => {
    if (!form.fullName.trim()) return 'Please enter your full name.'
    if (!form.email.trim()) return 'Please enter your email address.'
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim()))
      return 'Please enter a valid email address.'
    if (!form.family) return 'Please select your family.'
    if (!form.startDate) return 'Please select an arrival date.'
    if (!form.endDate) return 'Please select a departure date.'
    if (form.endDate < form.startDate) return 'Departure date must be after arrival date.'
    if (!form.arrivalTime) return 'Please enter an arrival time.'
    if (!form.departureTime) return 'Please enter a departure time.'
    if (!form.numPeople || parseInt(form.numPeople) < 1)
      return 'Please enter the number of people.'
    return null
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    const validationErr = validate()
    if (validationErr) { setError(validationErr); return }

    const conflict = findConflict(form, approvedBookings)
    if (conflict) { setError(getConflictMessage(conflict, form.exclusive)); return }

    setSubmitting(true)
    try {
      await submitBooking(form)
      setSubmitted(true)
      setForm(blank)
    } catch {
      setError('Failed to submit. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  if (submitted) {
    return (
      <div className="max-w-lg mx-auto px-4 py-10">
        <div className="card text-center py-12">
          <div className="text-6xl mb-4">🏕️</div>
          <h2 className="text-xl font-bold text-gray-800 mb-2">Request Submitted!</h2>
          <p className="text-gray-500 text-sm mb-1 leading-relaxed">
            Your request has been sent to the cabin admin for approval.
          </p>
          <p className="text-gray-500 text-sm mb-6 leading-relaxed">
            A confirmation email has been sent to <span className="font-medium text-gray-700">{form.email || 'your email'}</span>.
          </p>
          <button onClick={() => setSubmitted(false)} className="btn-primary">
            Submit Another Request
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-lg mx-auto px-4 py-5">
      <div className="card">
        <h2 className="text-xl font-bold text-gray-800 mb-0.5">Request a Stay</h2>
        <p className="text-sm text-gray-400 mb-6">
          Admin approval required. A confirmation email will be sent once submitted.
        </p>

        <form onSubmit={handleSubmit} className="space-y-5">

          {/* Full Name */}
          <div>
            <label className="form-label">
              Full Name <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              className="form-input"
              placeholder="Jane Smith"
              value={form.fullName}
              onChange={e => set('fullName', e.target.value)}
            />
          </div>

          {/* Email Address */}
          <div>
            <label className="form-label">
              Email Address <span className="text-red-500">*</span>
            </label>
            <input
              type="email"
              className="form-input"
              placeholder="jane@example.com"
              value={form.email}
              onChange={e => set('email', e.target.value)}
              autoCapitalize="none"
              autoCorrect="off"
            />
            <p className="text-xs text-gray-400 mt-1">
              A confirmation will be sent here when you submit and again when approved.
            </p>
          </div>

          {/* Family */}
          <div>
            <label className="form-label">
              Family <span className="text-red-500">*</span>
            </label>
            <div className="grid grid-cols-2 gap-2">
              {FAMILIES.map(family => (
                <button
                  key={family}
                  type="button"
                  onClick={() => set('family', family)}
                  className={`py-2.5 px-3 rounded-xl border-2 text-sm font-semibold transition-all ${
                    form.family === family
                      ? FAMILY_COLORS[family]
                      : 'border-gray-200 text-gray-500 bg-white hover:border-gray-300'
                  }`}
                >
                  {family}
                </button>
              ))}
            </div>
          </div>

          {/* Dates */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="form-label">
                Arrival Date <span className="text-red-500">*</span>
              </label>
              <input
                type="date"
                className="form-input"
                value={form.startDate}
                onChange={e => set('startDate', e.target.value)}
              />
            </div>
            <div>
              <label className="form-label">
                Departure Date <span className="text-red-500">*</span>
              </label>
              <input
                type="date"
                className="form-input"
                value={form.endDate}
                onChange={e => set('endDate', e.target.value)}
              />
            </div>
          </div>

          {/* Times */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="form-label">
                Arrival Time <span className="text-red-500">*</span>
              </label>
              <input
                type="time"
                className="form-input"
                value={form.arrivalTime}
                onChange={e => set('arrivalTime', e.target.value)}
              />
            </div>
            <div>
              <label className="form-label">
                Departure Time <span className="text-red-500">*</span>
              </label>
              <input
                type="time"
                className="form-input"
                value={form.departureTime}
                onChange={e => set('departureTime', e.target.value)}
              />
            </div>
          </div>

          {/* Number of People */}
          <div>
            <label className="form-label">
              Number of People <span className="text-red-500">*</span>
            </label>
            <input
              type="number"
              className="form-input"
              placeholder="4"
              min="1"
              max="50"
              value={form.numPeople}
              onChange={e => set('numPeople', e.target.value)}
            />
          </div>

          {/* Exclusive toggle */}
          <div>
            <label className="form-label">Booking Type</label>
            <div className="flex rounded-xl border-2 border-gray-200 overflow-hidden">
              <button
                type="button"
                onClick={() => set('exclusive', false)}
                className={`flex-1 py-3 text-sm font-semibold transition-colors ${
                  !form.exclusive
                    ? 'bg-blue-800 text-white'
                    : 'bg-white text-gray-500 hover:bg-gray-50'
                }`}
              >
                Non-Exclusive
              </button>
              <button
                type="button"
                onClick={() => set('exclusive', true)}
                className={`flex-1 py-3 text-sm font-semibold transition-colors ${
                  form.exclusive
                    ? 'bg-yellow-500 text-white'
                    : 'bg-white text-gray-500 hover:bg-gray-50'
                }`}
              >
                ★ Exclusive
              </button>
            </div>
            <p className="text-xs text-gray-400 mt-1.5 leading-snug">
              {form.exclusive
                ? 'Exclusive: no other families may book overlapping dates.'
                : 'Non-exclusive: others can also be at the cabin during your stay.'}
            </p>
          </div>

          {/* Error */}
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-3 rounded-xl leading-snug">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full btn-primary py-3.5 text-base"
          >
            {submitting ? 'Submitting…' : 'Submit Booking Request'}
          </button>
        </form>
      </div>
    </div>
  )
}
