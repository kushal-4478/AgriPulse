const BASE_URL = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000/api"

/**
 * Fetch saved conversation history from backend for given mobile number
 */
export async function getChatHistory(mobile) {
  if (!mobile) return []
  try {
    const response = await fetch(`${BASE_URL}/chat/history/${encodeURIComponent(mobile)}`)
    if (!response.ok) return []
    const data = await response.json()
    return data.messages || []
  } catch (error) {
    console.error("Error fetching chat history:", error)
    return []
  }
}

/**
 * Problem 8 Fix: Stream reader line buffering.
 * Accumulates chunk text in a buffer across reader.read() iterations.
 * Splits on newlines and processes only complete "data: " SSE events,
 * preserving incomplete trailing chunks for the subsequent read.
 */
export async function sendMessage(
  mobile,
  message,
  language,
  imageBase64,
  onChunk,   // called for every stream fragment
  onTool,    // called when tool routing decision arrives
  onDone,    // called when stream completes
  name = ""
) {
  const response = await fetch(`${BASE_URL}/chat`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      mobile:       mobile,
      name:         name,
      message:      message,
      language:     language || "hi",
      image_base64: imageBase64 || null,
      location:     { city: "Lucknow" }
    })
  })

  if (!response.ok) {
    throw new Error(`HTTP error! status: ${response.status}`)
  }

  const reader = response.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ""

  while (true) {
    const { done, value } = await reader.read()
    if (done) break

    // Decode current byte chunk and append to buffer
    buffer += decoder.decode(value, { stream: true })

    // Split buffer into lines
    const lines = buffer.split("\n")

    // Keep the last incomplete fragment in buffer for the next read
    buffer = lines.pop() || ""

    for (const line of lines) {
      const trimmed = line.trim()
      if (trimmed.startsWith("data: ")) {
        try {
          const data = JSON.parse(trimmed.slice(6))

          if (data.type === "tool")  onTool(data.tool)
          if (data.type === "chunk") onChunk(data.content)
          if (data.type === "done")  onDone()

        } catch (e) {
          // If JSON parse fails inside a complete line, log warning
          console.warn("Skipped malformed SSE line:", line)
        }
      }
    }
  }

  // Flush remaining buffer text if any remains when done
  if (buffer.trim().startsWith("data: ")) {
    try {
      const data = JSON.parse(buffer.trim().slice(6))
      if (data.type === "tool")  onTool(data.tool)
      if (data.type === "chunk") onChunk(data.content)
      if (data.type === "done")  onDone()
    } catch (e) {
      // Ignored
    }
  }
}