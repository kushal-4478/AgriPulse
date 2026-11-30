function MessageBubble({ message }) {
  const isUser = message.role === "user"

  return (
    <div className={`flex ${isUser ? "justify-end" : "justify-start"} animate-fade-in`}>
      {/* Avatar for AI */}
      {!isUser && (
        <div className="w-8 h-8 rounded-lg bg-emerald-800 flex items-center justify-center text-white text-xs mr-2 mt-1 flex-shrink-0 shadow-xs">
          🌾
        </div>
      )}

      <div
        className={`max-w-[82%] px-4 py-3 rounded-2xl text-sm leading-relaxed ${
          isUser
            ? "bg-emerald-800 text-white rounded-tr-xs shadow-xs font-medium"
            : "bg-slate-100 border border-slate-200/80 text-slate-900 rounded-tl-xs"
        }`}
      >
        {/* Crop image if sent */}
        {message.image && (
          <img
            src={message.image}
            alt="crop"
            className="rounded-xl mb-2.5 max-h-48 object-cover w-full border border-slate-200"
          />
        )}

        {/* Message text */}
        <p className="whitespace-pre-wrap">{message.text}</p>

        {/* Tool badge */}
        {message.tool && (
          <div className="mt-2 flex items-center gap-1.5">
            <span className="text-[10px] bg-slate-200/80 text-slate-700 font-semibold px-2 py-0.5 rounded-md capitalize">
              {message.tool}
            </span>
          </div>
        )}
      </div>

      {/* Avatar for user */}
      {isUser && (
        <div className="w-8 h-8 rounded-lg bg-slate-700 flex items-center justify-center text-white text-xs ml-2 mt-1 flex-shrink-0 shadow-xs">
          👨‍🌾
        </div>
      )}
    </div>
  )
}

export default MessageBubble