# Handles all reading and writing to conversations table
# Every message sent and received is saved here permanently

from app.db.supabase import client
from typing import List

def save_message(mobile: str, role: str, content: str, tool_used: str = None):
    """Save one message to conversations table."""
    try:
        data = {
            "session_id": mobile,
            "role":       role,
            "content":    content,
            "tool_used":  tool_used
        }
        client.table("conversations").insert(data).execute()
    except Exception as e:
        print(f"Error saving message for session {mobile}: {e}")

def get_last_messages(mobile: str, limit: int = 10) -> List[dict]:
    """
    Get last N messages for this mobile user (mapped to session_id column).
    Returns in chronological order (oldest first).
    """
    try:
        response = client.table("conversations")\
            .select("role, content, tool_used")\
            .eq("session_id", mobile)\
            .order("created_at", desc=True)\
            .limit(limit)\
            .execute()

        messages = response.data or []
        messages.reverse()

        return [
            {
                "role": msg["role"],
                "content": msg["content"],
                "tool_used": msg.get("tool_used")
            }
            for msg in messages
        ]

    except Exception as e:
        print(f"Database error in get_last_messages for session {mobile}: {e}")
        raise RuntimeError(f"Supabase conversation lookup failed: {e}") from e