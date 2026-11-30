import { useState, useEffect, useRef } from "react"
import { sendMessage, getChatHistory } from "../api"
import Header from "../components/Header"
import MessageList from "../components/MessageList"
import ImagePreview from "../components/ImagePreview"
import InputBar from "../components/InputBar"

function ChatPage({ user }) {
  const mobile = user?.mobile || "default_farmer"
  const storageKey = `kisaan_chat_${mobile}`

  const defaultWelcome = {
    role: "ai",
    text: `नमस्ते ${user?.name || "किसान जी"}! मैं आपका किसान AI हूँ। आप मुझसे अपनी फसल, मौसम, मंडी भाव या खेतों के हिसाब-किताब के बारे में पूछ सकते हैं।`
  }

  const [messages, setMessages] = useState(() => {
    try {
      const saved = localStorage.getItem(storageKey)
      if (saved) {
        const parsed = JSON.parse(saved)
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed
        }
      }
    } catch (e) {
      console.error("Error reading chat from localStorage", e)
    }
    return [defaultWelcome]
  })

  const [input, setInput]       = useState("")
  const [language, setLanguage] = useState("hi")
  const [loading, setLoading]   = useState(false)
  const [image, setImage]       = useState(null)
  const [imageBase64, setImageBase64] = useState(null)

  // Problem 9 Fix: Synchronous useRef guard to block rapid double submission
  const isStreamingRef = useRef(false)

  // Persist messages to localStorage whenever they update
  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(messages))
    } catch (e) {
      console.error("Error saving chat to localStorage", e)
    }
  }, [messages, storageKey])

  // Fetch history from backend database if local chat only has initial welcome message
  useEffect(() => {
    if (messages.length <= 1 && mobile) {
      getChatHistory(mobile).then((history) => {
        if (history && history.length > 0) {
          const formatted = history.map((m) => ({
            role: m.role === "user" ? "user" : "ai",
            text: m.content,
            tool: m.tool_used || ""
          }))
          setMessages([defaultWelcome, ...formatted])
        }
      })
    }
  }, [mobile])

  function handleClearChat() {
    try {
      localStorage.removeItem(storageKey)
    } catch (e) {}
    setMessages([defaultWelcome])
  }

  function handleImageSelect(file) {
    setImage(URL.createObjectURL(file))
    const reader = new FileReader()
    reader.onload = () => {
      const base64 = reader.result.split(",")[1]
      setImageBase64(base64)
    }
    reader.readAsDataURL(file)
  }

  function handleRemoveImage() {
    setImage(null)
    setImageBase64(null)
  }

  async function handleSend() {
    if (!input.trim() && !imageBase64) return

    // Problem 9 Fix: Synchronous ref guard check
    if (isStreamingRef.current) return
    isStreamingRef.current = true

    const userMessage = input.trim()

    setMessages(prev => [...prev, {
      role: "user",
      text: userMessage || "📷 Photo sent for analysis",
      image: image
    }])

    setInput("")
    setLoading(true)

    setMessages(prev => [...prev, { role: "ai", text: "", tool: "" }])

    try {
      await sendMessage(
        mobile,
        userMessage,
        language,
        imageBase64,
        (chunk) => {
          setMessages(prev => {
            const updated = [...prev]
            const last = updated[updated.length - 1]
            updated[updated.length - 1] = { ...last, text: last.text + chunk }
            return updated
          })
        },
        (tool) => {
          setMessages(prev => {
            const updated = [...prev]
            updated[updated.length - 1] = { ...updated[updated.length - 1], tool }
            return updated
          })
        },
        () => {
          setLoading(false)
          isStreamingRef.current = false
        },
        user?.name || ""
      )
    } catch (error) {
      setMessages(prev => {
        const updated = [...prev]
        updated[updated.length - 1] = {
          ...updated[updated.length - 1],
          text: "माफ करें, कुछ गड़बड़ हो गई। कृपया दोबारा कोशिश करें।"
        }
        return updated
      })
      setLoading(false)
      isStreamingRef.current = false
    }

    setImage(null)
    setImageBase64(null)
  }

  return (
    <div className="flex flex-col items-center justify-center p-2 sm:p-4 animate-fade-in">
      <div className="w-full max-w-2xl bg-white rounded-2xl shadow-sm flex flex-col h-[84vh] border border-slate-200">
        <Header onClearChat={handleClearChat} user={user} />
        <MessageList messages={messages} loading={loading} />
        <ImagePreview image={image} onRemove={handleRemoveImage} />
        <InputBar
          input={input}
          onInputChange={setInput}
          onSend={handleSend}
          onImageSelect={handleImageSelect}
          loading={loading}
        />
      </div>
    </div>
  )
}

export default ChatPage