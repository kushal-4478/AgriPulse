import { useState } from "react"

function UserModal({ onSave }) {
  const [name, setName] = useState("")
  const [mobile, setMobile] = useState("")
  const [error, setError] = useState("")

  function handleSubmit(e) {
    e.preventDefault()
    const cleanMobile = mobile.trim()
    const cleanName = name.trim()

    if (!cleanName) {
      setError("कृपया अपना नाम लिखें (Please enter your name)")
      return
    }
    if (!cleanMobile || cleanMobile.length < 10) {
      setError("कृपया सही 10-अंकों का मोबाइल नंबर दर्ज करें")
      return
    }

    localStorage.setItem("kisaan_name", cleanName)
    localStorage.setItem("kisaan_mobile", cleanMobile)
    onSave({ name: cleanName, mobile: cleanMobile })
  }

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl p-6 sm:p-7 w-full max-w-md shadow-xl border border-slate-200 animate-fade-in">
        <div className="text-center mb-5">
          <div className="w-14 h-14 bg-slate-100 rounded-xl flex items-center justify-center mx-auto mb-3 text-2xl border border-slate-200">
            🌾
          </div>
          <h2 className="text-xl font-bold text-slate-900">
            किसान AI में स्वागत है
          </h2>
          <p className="text-xs text-slate-500 mt-1 font-medium">आगे बढ़ने के लिए अपना नाम और मोबाइल नंबर दर्ज करें</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">पूरा नाम</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="उदा. रमेश कुमार"
              className="w-full px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 font-medium focus:outline-none focus:ring-2 focus:ring-emerald-800 focus:bg-white transition placeholder-slate-400"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">मोबाइल नंबर</label>
            <input
              type="tel"
              value={mobile}
              onChange={(e) => setMobile(e.target.value)}
              placeholder="उदा. 9876543210"
              maxLength={10}
              className="w-full px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 font-medium focus:outline-none focus:ring-2 focus:ring-emerald-800 focus:bg-white transition placeholder-slate-400"
              required
            />
          </div>

          {error && (
            <p className="text-xs text-rose-600 font-medium bg-rose-50 border border-rose-200 p-2.5 rounded-xl text-center">
              ⚠️ {error}
            </p>
          )}

          <button
            type="submit"
            className="w-full bg-emerald-800 hover:bg-emerald-900 text-white font-semibold py-3 rounded-xl shadow-xs active:scale-[0.99] transition text-sm flex items-center justify-center gap-2"
          >
            <span>आगे बढ़ें</span>
            <span>➔</span>
          </button>
        </form>
      </div>
    </div>
  )
}

export default UserModal
