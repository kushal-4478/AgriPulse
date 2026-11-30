import { useState, useEffect } from "react"
import { BrowserRouter, Routes, Route, Link, useLocation } from "react-router-dom"
import DashboardPage from "./pages/DashboardPage"
import ChatPage from "./pages/ChatPage"
import KhataPage from "./pages/KhataPage"
import UserModal from "./components/UserModal"

function NavBar({ user }) {
  const location = useLocation()

  return (
    <div className="fixed top-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200 px-4 py-2.5 max-w-2xl mx-auto shadow-xs">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Link to="/" className="text-slate-900 font-extrabold text-base tracking-tight flex items-center gap-2">
            <span className="text-lg">🌾</span>
            <span className="text-emerald-900 font-bold text-lg">किसान AI</span>
          </Link>
          {user && (
            <span className="text-[11px] bg-emerald-50 text-emerald-800 border border-emerald-200 font-semibold px-2.5 py-0.5 rounded-full hidden sm:inline-block">
              {user.name}
            </span>
          )}
        </div>

        <div className="flex gap-1">
          <Link
            to="/"
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              location.pathname === "/"
                ? "bg-emerald-800 text-white shadow-xs"
                : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
            }`}
          >
            डैशबोर्ड
          </Link>
          <Link
            to="/chat"
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              location.pathname === "/chat"
                ? "bg-emerald-800 text-white shadow-xs"
                : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
            }`}
          >
            Chat
          </Link>
          <Link
            to="/khata"
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              location.pathname === "/khata"
                ? "bg-emerald-800 text-white shadow-xs"
                : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
            }`}
          >
            खाता
          </Link>
        </div>
      </div>
    </div>
  )
}

function App() {
  const [user, setUser] = useState(null)
  const [showModal, setShowModal] = useState(false)

  useEffect(() => {
    const mobile = localStorage.getItem("kisaan_mobile")
    const name = localStorage.getItem("kisaan_name")
    if (mobile && name) {
      setUser({ mobile, name })
    } else {
      setShowModal(true)
    }
  }, [])

  function handleSaveUser(userData) {
    setUser(userData)
    setShowModal(false)
  }

  function handleLogout() {
    localStorage.removeItem("kisaan_mobile")
    localStorage.removeItem("kisaan_name")
    setUser(null)
    setShowModal(true)
  }

  return (
    <BrowserRouter>
      <div className="min-h-screen bg-slate-50 text-slate-900 font-sans pb-10">
        {showModal && <UserModal onSave={handleSaveUser} />}
        <NavBar user={user} onLogout={handleLogout} />
        <div className="pt-16">
          <Routes>
            <Route path="/"       element={<DashboardPage user={user} onLogout={handleLogout} />} />
            <Route path="/chat"  element={<ChatPage user={user} />} />
            <Route path="/khata"  element={<KhataPage user={user} />} />
          </Routes>
        </div>
      </div>
    </BrowserRouter>
  )
}

export default App