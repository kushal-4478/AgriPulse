import { useRef } from "react"

function InputBar({ input, onInputChange, onSend, onImageSelect, loading }) {
  const fileRef = useRef(null)

  function handleKeyDown(e) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault()
      onSend()
    }
  }

  function handleFileChange(e) {
    const file = e.target.files[0]
    if (!file) return
    onImageSelect(file)
    // Reset file input so same file can be selected again
    e.target.value = ""
  }

  return (
    <div className="px-4 py-3 border-t border-slate-200 bg-white flex items-center gap-2 rounded-b-2xl">

      {/* Hidden file input */}
      <input
        type="file"
        accept="image/*"
        ref={fileRef}
        onChange={handleFileChange}
        className="hidden"
      />

      {/* Image upload button */}
      <button
        onClick={() => fileRef.current.click()}
        className="bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm px-3 py-2 rounded-xl border border-slate-200 transition active:scale-95 flex items-center gap-1 font-medium"
        title="फसल की फोटो भेजें"
      >
        <span>📷</span>
      </button>

      {/* Text input */}
      <input
        type="text"
        value={input}
        onChange={(e) => onInputChange(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder="अपना सवाल लिखें..."
        disabled={loading}
        className="flex-1 bg-slate-50 border border-slate-300 rounded-xl px-4 py-2 text-sm text-slate-900 font-medium focus:outline-none focus:ring-2 focus:ring-emerald-800 focus:bg-white transition disabled:opacity-50 placeholder-slate-400"
      />

      {/* Send button */}
      <button
        onClick={onSend}
        disabled={loading}
        className="bg-emerald-800 hover:bg-emerald-900 text-white rounded-xl px-4 py-2 text-sm font-semibold shadow-xs active:scale-95 disabled:opacity-50 transition"
      >
        {loading ? "..." : "भेजें"}
      </button>

    </div>
  )
}

export default InputBar