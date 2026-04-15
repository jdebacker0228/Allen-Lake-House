import { useState, useEffect } from 'react'
import { format, isSameMonth, isToday, addMonths, subMonths, startOfMonth } from 'date-fns'
import { getCalendarDays, bookingCoversDay, formatTime } from '../utils/dates'
import { fetchApprovedBookings } from '../api'

const FAMILY_COLORS = {
  Allen:     { dot: 'bg-blue-500',   bar: 'bg-blue-100 border-blue-400 text-blue-800',   border: 'border-l-blue-500' },
  Bailey:    { dot: 'bg-emerald-500', bar: 'bg-emerald-100 border-emerald-400 text-emerald-800', border: 'border-l-emerald-500' },
  Lunceford: { dot: 'bg-purple-500', bar: 'bg-purple-100 border-purple-400 text-purple-800', border: 'border-l-purple-500' },
  DeBacker:  { dot: 'bg-orange-500', bar: 'bg-orange-100 border-orange-400 text-orange-800', border: 'border-l-orange-500' },
}

const fallback = { dot: 'bg-gray-400', bar: 'bg-gray-100 border-gray-300 text-gray-700', border: 'border-l-gray-400' }

export default function CalendarView() {
  const [currentMonth, setCurrentMonth] = useState(startOfMonth(new Date()))
  const [bookings, setBookings] = useState([])
  const [loading, setLoading] = useState(true)
  const [selectedDay, setSelectedDay] = useState(null)

  useEffect(() => {
    fetchApprovedBookings().then(data => {
      setBookings(data)
      setLoading(false)
    })
  }, [])

  const days = getCalendarDays(currentMonth)

  const getBookingsForDay = (day) =>
    bookings.filter(b => bookingCoversDay(b, day))

  const selectedBookings = selectedDay ? getBookingsForDay(selectedDay) : []

  return (
    <div className="max-w-lg mx-auto px-4 py-5">

      {/* Month nav */}
      <div className="flex items-center justify-between mb-4">
        <button
          onClick={() => { setCurrentMonth(subMonths(currentMonth, 1)); setSelectedDay(null) }}
          className="w-9 h-9 flex items-center justify-center rounded-xl hover:bg-gray-200 transition-colors text-gray-600 font-bold text-lg"
        >
          ‹
        </button>
        <h2 className="text-xl font-bold text-gray-800">
          {format(currentMonth, 'MMMM yyyy')}
        </h2>
        <button
          onClick={() => { setCurrentMonth(addMonths(currentMonth, 1)); setSelectedDay(null) }}
          className="w-9 h-9 flex items-center justify-center rounded-xl hover:bg-gray-200 transition-colors text-gray-600 font-bold text-lg"
        >
          ›
        </button>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap gap-x-4 gap-y-1 mb-3">
        {Object.entries(FAMILY_COLORS).map(([family, c]) => (
          <div key={family} className="flex items-center gap-1.5">
            <div className={`w-2.5 h-2.5 rounded-full ${c.dot}`} />
            <span className="text-xs text-gray-500">{family}</span>
          </div>
        ))}
        <div className="flex items-center gap-1.5">
          <span className="text-xs">★</span>
          <span className="text-xs text-gray-500">Exclusive</span>
        </div>
      </div>

      {/* Calendar grid */}
      {loading ? (
        <div className="card text-center py-14 text-gray-400">Loading calendar…</div>
      ) : (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
          {/* Day-of-week header */}
          <div className="grid grid-cols-7 bg-blue-900">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(d => (
              <div key={d} className="text-center py-2 text-xs font-semibold text-blue-200">
                {d}
              </div>
            ))}
          </div>

          {/* Day cells */}
          <div className="grid grid-cols-7 divide-x divide-y divide-gray-100">
            {days.map((day, idx) => {
              const dayBookings = getBookingsForDay(day)
              const inMonth = isSameMonth(day, currentMonth)
              const today = isToday(day)
              const isSelected = selectedDay && format(day, 'yyyy-MM-dd') === format(selectedDay, 'yyyy-MM-dd')
              const hasExclusive = dayBookings.some(b => b.exclusive)

              return (
                <div
                  key={idx}
                  onClick={() => setSelectedDay(isSelected ? null : day)}
                  className={`
                    min-h-[58px] p-1 cursor-pointer select-none transition-colors
                    ${!inMonth ? 'bg-gray-50' : hasExclusive ? 'bg-yellow-50 hover:bg-yellow-100' : 'bg-white hover:bg-blue-50'}
                    ${isSelected ? 'ring-2 ring-inset ring-blue-500' : ''}
                  `}
                >
                  <span className={`
                    block text-center w-6 h-6 leading-6 rounded-full mx-auto text-xs font-semibold
                    ${today ? 'bg-blue-900 text-white' : inMonth ? 'text-gray-700' : 'text-gray-300'}
                  `}>
                    {format(day, 'd')}
                  </span>

                  {/* Booking dots */}
                  <div className="flex flex-wrap justify-center gap-0.5 mt-1">
                    {dayBookings.slice(0, 4).map((b, i) => {
                      const c = FAMILY_COLORS[b.family] || fallback
                      return (
                        <div
                          key={i}
                          className={`w-2 h-2 rounded-full ${c.dot} ${b.exclusive ? 'ring-1 ring-yellow-400 ring-offset-0' : ''}`}
                        />
                      )
                    })}
                    {dayBookings.length > 4 && (
                      <span className="text-gray-400 text-xs leading-none">+{dayBookings.length - 4}</span>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* Selected day panel */}
      {selectedDay && (
        <div className="mt-4">
          <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-2">
            {format(selectedDay, 'EEEE, MMMM d')}
          </h3>

          {selectedBookings.length === 0 ? (
            <div className="card text-center py-6 text-gray-400 text-sm">
              No bookings on this day.
            </div>
          ) : (
            <div className="space-y-2">
              {selectedBookings.map((b, i) => {
                const c = FAMILY_COLORS[b.family] || fallback
                return (
                  <div key={i} className={`card border-l-4 ${c.border}`}>
                    <div className="flex items-start justify-between">
                      <div>
                        <p className="font-semibold text-gray-800">{b.fullName}</p>
                        <p className={`text-sm font-medium ${c.dot.replace('bg-', 'text-')}`}>
                          {b.family} family
                        </p>
                      </div>
                      {b.exclusive && (
                        <span className="text-xs bg-yellow-100 text-yellow-700 border border-yellow-200 px-2 py-0.5 rounded-full font-medium">
                          ★ Exclusive
                        </span>
                      )}
                    </div>
                    <div className="mt-2 text-sm text-gray-600 space-y-0.5">
                      <p>📅 {b.startDate} → {b.endDate}</p>
                      <p>🕐 Arrive {formatTime(b.arrivalTime)} &nbsp;|&nbsp; Depart {formatTime(b.departureTime)}</p>
                      <p>👥 {b.numPeople} {b.numPeople === '1' ? 'person' : 'people'}</p>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
