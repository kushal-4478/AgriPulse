function Header({ onClearChat }) {
  return (
    <div className="bg-emerald-900 text-white px-5 py-3.5 rounded-t-2xl flex items-center justify-between border-b border-emerald-950">
      <div className="flex items-center gap-2.5">
        <span className="text-xl">🌾</span>
        <div>
          <h1 className="text-base font-extrabold tracking-tight">किसान AI</h1>
          <p className="text-emerald-200/80 text-[11px]">आपका कृषि सहायक</p>
        </div>
      </div>

      {onClearChat && (
        <button
          onClick={onClearChat}
          className="bg-emerald-800 hover:bg-emerald-700 text-emerald-100 hover:text-white text-xs px-3 py-1.5 rounded-lg border border-emerald-700 transition-all font-semibold active:scale-95 shadow-xs"
        >
          नया चैट
        </button>
      )}
    </div>
  )
}

export default Header