import { useState, useEffect } from "react"
import { Link } from "react-router-dom"
import axios from "axios"

const BASE_URL = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000/api"

function DashboardPage({ user, onLogout }) {
  const [farms, setFarms] = useState([])
  const [summary, setSummary] = useState(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (user?.mobile) {
      loadDashboardData()
    }
  }, [user])

  async function loadDashboardData() {
    try {
      setLoading(true)
      const res = await axios.get(`${BASE_URL}/khata/farms?mobile=${user.mobile}`)
      const farmList = res.data.farms || []
      setFarms(farmList)

      if (farmList.length > 0) {
        const sumRes = await axios.get(`${BASE_URL}/khata/summary?mobile=${user.mobile}&farm_name=${farmList[0]}`)
        setSummary(sumRes.data)
      }
    } catch (e) {
      console.error("Error loading dashboard data:", e)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="max-w-2xl mx-auto p-4 space-y-4 animate-fade-in">
      {/* Profile Welcome Banner */}
      <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs flex items-center justify-between">
        <div>
          <span className="bg-slate-100 text-slate-700 text-[11px] px-2.5 py-0.5 rounded-full font-semibold border border-slate-200">
            किसान प्रोफाइल
          </span>
          <h1 className="text-xl font-bold text-slate-900 mt-1.5">
            राम-राम, {user?.name || "किसान भाई"}!
          </h1>
          <p className="text-xs text-slate-500 mt-0.5 font-medium">
            📱 {user?.mobile}
          </p>
        </div>
        <button
          onClick={onLogout}
          className="text-xs bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold px-3 py-1.5 rounded-lg border border-slate-200 transition"
        >
          बदलें (Switch)
        </button>
      </div>

      {/* Main Feature Cards */}
      <div className="grid grid-cols-2 gap-4">
        <Link
          to="/chat"
          className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs hover:border-emerald-800 transition group flex flex-col justify-between h-36"
        >
          <div className="flex items-center justify-between">
            <div className="w-10 h-10 bg-slate-100 rounded-xl flex items-center justify-center text-xl">
              💬
            </div>
            <span className="text-[11px] font-bold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
              AI सहायक
            </span>
          </div>
          <div>
            <h3 className="font-bold text-slate-900 text-base group-hover:text-emerald-800 transition-colors">
              किसान Chat
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">फसल सलाह, मौसम व बीमारी</p>
          </div>
        </Link>

        <Link
          to="/khata"
          className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs hover:border-emerald-800 transition group flex flex-col justify-between h-36"
        >
          <div className="flex items-center justify-between">
            <div className="w-10 h-10 bg-slate-100 rounded-xl flex items-center justify-center text-xl">
              📒
            </div>
            <span className="text-[11px] font-bold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
              डिजिटल बही
            </span>
          </div>
          <div>
            <h3 className="font-bold text-slate-900 text-base group-hover:text-emerald-800 transition-colors">
              किसान खाता
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">खेतों का नफा-नुकसान</p>
          </div>
        </Link>
      </div>

      {/* Farm Ledger Summary Widget */}
      <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
            <span>खाता की झलक</span>
            <span className="text-xs font-normal text-slate-400">({farms.length} खेत)</span>
          </h3>
          <Link to="/khata" className="text-xs font-semibold text-emerald-800 hover:underline">
            पूरा देखें ➔
          </Link>
        </div>

        {summary ? (
          <div className="grid grid-cols-3 gap-3 pt-1">
            <div className="bg-slate-50 rounded-xl p-3 text-center border border-slate-200">
              <p className="text-[11px] font-medium text-slate-500">कुल खर्चा</p>
              <p className="text-base font-bold text-rose-700 mt-0.5">
                ₹{summary.total_expense?.toLocaleString() || 0}
              </p>
            </div>
            <div className="bg-slate-50 rounded-xl p-3 text-center border border-slate-200">
              <p className="text-[11px] font-medium text-slate-500">कुल आमदनी</p>
              <p className="text-base font-bold text-emerald-700 mt-0.5">
                ₹{summary.total_income?.toLocaleString() || 0}
              </p>
            </div>
            <div className="bg-slate-50 rounded-xl p-3 text-center border border-slate-200">
              <p className="text-[11px] font-medium text-slate-500">नफा/नुकसान</p>
              <p className={`text-base font-bold mt-0.5 ${
                (summary.net_profit || 0) >= 0 ? "text-emerald-700" : "text-rose-700"
              }`}>
                ₹{summary.net_profit?.toLocaleString() || 0}
              </p>
            </div>
          </div>
        ) : (
          <div className="text-center py-4 bg-slate-50 rounded-xl border border-slate-200">
            <p className="text-xs text-slate-500">अभी कोई रिकॉर्ड दर्ज नहीं है</p>
            <Link to="/khata" className="text-xs text-emerald-800 font-semibold mt-1 block hover:underline">
              + नया खेत का हिसाब जोड़ें
            </Link>
          </div>
        )}
      </div>

      {/* Quick Shortcuts */}
      <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs">
        <h3 className="font-bold text-slate-900 text-sm mb-3">त्वरित सेवाएं</h3>
        <div className="grid grid-cols-4 gap-2 text-center">
          <Link to="/chat" className="p-3 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-xl transition">
            <div className="text-xl">🌦️</div>
            <span className="text-[11px] font-semibold text-slate-700 block mt-1">मौसम</span>
          </Link>
          <Link to="/chat" className="p-3 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-xl transition">
            <div className="text-xl">📈</div>
            <span className="text-[11px] font-semibold text-slate-700 block mt-1">मंडी भाव</span>
          </Link>
          <Link to="/chat" className="p-3 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-xl transition">
            <div className="text-xl">🍃</div>
            <span className="text-[11px] font-semibold text-slate-700 block mt-1">फसल बीमारी</span>
          </Link>
          <Link to="/chat" className="p-3 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-xl transition">
            <div className="text-xl">📜</div>
            <span className="text-[11px] font-semibold text-slate-700 block mt-1">योजनाएं</span>
          </Link>
        </div>
      </div>
    </div>
  )
}

export default DashboardPage
