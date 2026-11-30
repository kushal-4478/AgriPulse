import { useState, useEffect, useRef } from "react"
import axios from "axios"

const BASE_URL = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000/api"
const API = axios.create({ baseURL: BASE_URL })

function KhataPage({ user }) {
  const [farms, setFarms] = useState([])
  const [selectedFarm, setSelectedFarm] = useState(null)
  const [expenses, setExpenses] = useState([])
  const [summary, setSummary] = useState(null)
  const [loading, setLoading] = useState(false)
  const [input, setInput] = useState("")
  const [sending, setSending] = useState(false)
  const [response, setResponse] = useState("")

  // Problem 9 Fix: Synchronous ref guard
  const isStreamingRef = useRef(false)

  const mobile = user?.mobile || ""

  // Load farms on load or user change
  useEffect(() => {
    if (mobile) loadFarms()
  }, [mobile])

  // Load expenses when selected farm changes
  useEffect(() => {
    if (selectedFarm && mobile) {
      loadExpenses(selectedFarm)
      loadSummary(selectedFarm)
    }
  }, [selectedFarm, mobile])

  async function loadFarms() {
    try {
      setLoading(true)
      const res = await API.get(`/khata/farms?mobile=${mobile}`)
      setFarms(res.data.farms || [])
      if (res.data.farms?.length > 0) {
        setSelectedFarm(res.data.farms[0])
      }
    } catch (e) {
      console.error("Error loading farms:", e)
    } finally {
      setLoading(false)
    }
  }

  async function loadExpenses(farmName) {
    try {
      const res = await API.get(
        `/khata/expenses?mobile=${mobile}&farm_name=${farmName}`
      )
      setExpenses(res.data.expenses || [])
    } catch (e) {
      console.error("Error loading expenses:", e)
    }
  }

  async function loadSummary(farmName) {
    try {
      const res = await API.get(
        `/khata/summary?mobile=${mobile}&farm_name=${farmName}`
      )
      setSummary(res.data)
    } catch (e) {
      console.error("Error loading summary:", e)
    }
  }

  async function handleSend() {
    if (!input.trim()) return

    // Problem 9 Fix: Synchronous double submit guard check
    if (isStreamingRef.current) return
    isStreamingRef.current = true

    setSending(true)
    setResponse("")

    try {
      const res = await fetch(`${BASE_URL}/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mobile: mobile,
          name: user?.name || "",
          message: input,
          language: "hi",
          image_base64: null,
          location: { city: "Lucknow" }
        })
      })

      const reader = res.body.getReader()
      const decoder = new TextDecoder()
      let fullReply = ""
      let buffer = ""

      // Problem 8 Fix: Robust SSE line buffering across reader chunks
      while (true) {
        const { done, value } = await reader.read()
        if (done) break

        buffer += decoder.decode(value, { stream: true })
        const lines = buffer.split("\n")
        buffer = lines.pop() || ""

        for (const line of lines) {
          const trimmed = line.trim()
          if (trimmed.startsWith("data: ")) {
            try {
              const data = JSON.parse(trimmed.slice(6))
              if (data.type === "chunk") {
                fullReply += data.content
                setResponse(fullReply)
              }
            } catch (e) {}
          }
        }
      }

      // Refresh data after entry recording completes
      await loadFarms()
      if (selectedFarm) {
        await loadExpenses(selectedFarm)
        await loadSummary(selectedFarm)
      }
    } catch (e) {
      setResponse("Error. Please try again.")
    } finally {
      setSending(false)
      isStreamingRef.current = false
      setInput("")
    }
  }

  function handleKeyDown(e) {
    if (e.key === "Enter") handleSend()
  }

  return (
    <div className="max-w-2xl mx-auto p-4 space-y-4 animate-fade-in">
      {/* Page Title Header */}
      <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center text-xl text-slate-800 border border-slate-200">
            📒
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <span>किसान खाता</span>
              <span className="text-[11px] bg-emerald-50 text-emerald-800 border border-emerald-200 px-2.5 py-0.5 rounded-full font-semibold">
                {user?.name}
              </span>
            </h2>
            <p className="text-xs text-slate-500 mt-0.5 font-medium">अपने सभी खेतों का हिसाब-किताब एक जगह रखें</p>
          </div>
        </div>
      </div>

      {/* Quick Add Expense / Income Box */}
      <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs space-y-3">
        <p className="text-xs font-semibold text-slate-700">
          नया खर्चा या आमदनी दर्ज करें (जैसे: "khet 1 mein 2500 ka paani lagaya"):
        </p>
        <div className="flex gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="जैसे: khet 1 mein 2500 ka paani lagaya"
            className="flex-1 bg-slate-50 border border-slate-300 rounded-xl px-4 py-2 text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-800 focus:bg-white transition placeholder-slate-400"
          />
          <button
            onClick={handleSend}
            disabled={sending}
            className="bg-emerald-800 hover:bg-emerald-900 text-white rounded-xl px-4 py-2 text-sm font-semibold shadow-xs active:scale-95 disabled:opacity-50 transition"
          >
            {sending ? "..." : "दर्ज करें"}
          </button>
        </div>

        {/* AI Response Output */}
        {response && (
          <div className="mt-3 p-3.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 font-medium leading-relaxed">
            🌾 {response}
          </div>
        )}
      </div>

      {/* Farm Selection Tabs */}
      {farms.length > 0 && (
        <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-xs">
          <p className="text-xs font-bold text-slate-500 mb-2">खेत चुनें:</p>
          <div className="flex gap-2 flex-wrap">
            {farms.map((farm) => (
              <button
                key={farm}
                onClick={() => setSelectedFarm(farm)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition ${
                  selectedFarm === farm
                    ? "bg-emerald-800 text-white shadow-xs"
                    : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                }`}
              >
                🌱 {farm}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Summary Stats */}
      {summary && (
        <div className="grid grid-cols-3 gap-3">
          <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-xs text-center">
            <p className="text-[11px] font-medium text-slate-500 mb-0.5">कुल खर्चा</p>
            <p className="text-base font-bold text-rose-700">
              ₹{summary.total_expense?.toLocaleString() || 0}
            </p>
          </div>
          <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-xs text-center">
            <p className="text-[11px] font-medium text-slate-500 mb-0.5">कुल आमदनी</p>
            <p className="text-base font-bold text-emerald-700">
              ₹{summary.total_income?.toLocaleString() || 0}
            </p>
          </div>
          <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-xs text-center">
            <p className="text-[11px] font-medium text-slate-500 mb-0.5">नफा / नुकसान</p>
            <p className={`text-base font-bold ${
              (summary.net_profit || 0) >= 0 ? "text-emerald-700" : "text-rose-700"
            }`}>
              ₹{summary.net_profit?.toLocaleString() || 0}
            </p>
          </div>
        </div>
      )}

      {/* Category Breakdown */}
      {summary?.category_breakdown && Object.keys(summary.category_breakdown).length > 0 && (
        <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-xs">
          <p className="text-xs font-bold text-slate-900 mb-2">श्रेणी अनुसार खर्चे:</p>
          <div className="space-y-1.5">
            {Object.entries(summary.category_breakdown).map(([cat, amt]) => (
              <div key={cat} className="flex items-center justify-between text-xs bg-slate-50 p-2 rounded-lg border border-slate-200/60">
                <span className="text-slate-600 capitalize font-medium">{cat}</span>
                <span className="font-bold text-slate-900">₹{Number(amt).toLocaleString()}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Expense List Table */}
      {expenses.length > 0 && (
        <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-xs">
          <p className="text-xs font-bold text-slate-900 mb-3 flex items-center justify-between">
            <span>{selectedFarm} — कुल प्रविष्टियां</span>
            <span className="bg-slate-100 text-slate-700 font-semibold px-2 py-0.5 rounded-md text-[10px]">
              {expenses.length} दर्ज
            </span>
          </p>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500 font-semibold text-left">
                  <th className="py-2">तारीख</th>
                  <th className="py-2">श्रेणी</th>
                  <th className="py-2">विवरण</th>
                  <th className="py-2 text-right">राशि</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {expenses.map((exp, i) => (
                  <tr key={i} className="hover:bg-slate-50 transition-colors">
                    <td className="py-2.5 text-slate-600 font-medium">
                      {new Date(exp.expense_date).toLocaleDateString("hi-IN")}
                    </td>
                    <td className="py-2.5">
                      <span className="px-2 py-0.5 bg-slate-100 text-slate-700 border border-slate-200 rounded-md text-[10px] font-semibold capitalize">
                        {exp.category}
                      </span>
                    </td>
                    <td className="py-2.5 text-slate-600">{exp.purpose}</td>
                    <td
                      className={`py-2.5 text-right font-bold ${
                        exp.is_income ? "text-emerald-700" : "text-rose-700"
                      }`}
                    >
                      {exp.is_income ? "+" : "-"}₹{Number(exp.amount).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Empty State */}
      {farms.length === 0 && !loading && (
        <div className="bg-white rounded-2xl p-8 border border-slate-200 shadow-xs text-center">
          <p className="text-3xl mb-2">🌱</p>
          <p className="text-slate-900 font-bold text-sm">अभी कोई खेत का रिकॉर्ड नहीं है</p>
          <p className="text-slate-500 text-xs mt-1">
            ऊपर दिए गए बॉक्स में लिखें: "khet 1 mein 2500 ka paani lagaya"
          </p>
        </div>
      )}
    </div>
  )
}

export default KhataPage
