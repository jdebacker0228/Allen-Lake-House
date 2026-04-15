import { Routes, Route } from 'react-router-dom'
import Navbar from './components/Navbar'
import CalendarView from './components/CalendarView'
import BookingForm from './components/BookingForm'
import AdminPanel from './components/AdminPanel'

export default function App() {
  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />
      <main className="pb-12">
        <Routes>
          <Route path="/" element={<CalendarView />} />
          <Route path="/book" element={<BookingForm />} />
          <Route path="/admin" element={<AdminPanel />} />
        </Routes>
      </main>
    </div>
  )
}
