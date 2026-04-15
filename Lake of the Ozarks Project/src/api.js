const SCRIPT_URL = import.meta.env.VITE_SCRIPT_URL

function isConfigured() {
  return SCRIPT_URL && !SCRIPT_URL.includes('YOUR_SCRIPT_ID')
}

export async function fetchApprovedBookings() {
  if (!isConfigured()) return DEMO_BOOKINGS.filter(b => b.status === 'approved')
  try {
    const res = await fetch(`${SCRIPT_URL}?action=getApproved`)
    const data = await res.json()
    return data.bookings || []
  } catch (err) {
    console.error('fetchApprovedBookings:', err)
    return []
  }
}

export async function fetchAllBookings() {
  if (!isConfigured()) return DEMO_BOOKINGS
  try {
    const res = await fetch(`${SCRIPT_URL}?action=getAll`)
    const data = await res.json()
    return data.bookings || []
  } catch (err) {
    console.error('fetchAllBookings:', err)
    return []
  }
}

export async function submitBooking(bookingData) {
  if (!isConfigured()) {
    // Demo mode: pretend success
    return { success: true }
  }
  const res = await fetch(SCRIPT_URL, {
    method: 'POST',
    body: JSON.stringify({ action: 'submitBooking', ...bookingData }),
  })
  return res.json()
}

export async function updateBookingStatus(id, status, adminPassword) {
  if (!isConfigured()) {
    return { success: true }
  }
  const res = await fetch(SCRIPT_URL, {
    method: 'POST',
    body: JSON.stringify({ action: 'updateStatus', id, status, adminPassword }),
  })
  return res.json()
}

// Demo data shown before Google Sheets is connected
const today = new Date()
const yyyy = today.getFullYear()
const mm = String(today.getMonth() + 1).padStart(2, '0')

const DEMO_BOOKINGS = [
  {
    id: '1',
    fullName: 'Sarah Allen',
    email: 'sarah@example.com',
    family: 'Allen',
    startDate: `${yyyy}-${mm}-05`,
    endDate: `${yyyy}-${mm}-10`,
    arrivalTime: '14:00',
    departureTime: '11:00',
    numPeople: '6',
    exclusive: false,
    status: 'approved',
    submittedAt: 'Demo',
  },
  {
    id: '2',
    fullName: 'Mike DeBacker',
    email: 'mike@example.com',
    family: 'DeBacker',
    startDate: `${yyyy}-${mm}-18`,
    endDate: `${yyyy}-${mm}-22`,
    arrivalTime: '16:00',
    departureTime: '10:00',
    numPeople: '4',
    exclusive: true,
    status: 'approved',
    submittedAt: 'Demo',
  },
  {
    id: '3',
    fullName: 'Tom Bailey',
    email: 'tom@example.com',
    family: 'Bailey',
    startDate: `${yyyy}-${mm}-25`,
    endDate: `${yyyy}-${mm}-28`,
    arrivalTime: '13:00',
    departureTime: '12:00',
    numPeople: '8',
    exclusive: false,
    status: 'pending',
    submittedAt: 'Demo',
  },
]
