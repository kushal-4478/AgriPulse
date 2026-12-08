# farmer_profile_service.py
# Handles all reading and writing to farmer_profiles table using mobile identification

from app.db.supabase import client

def get_or_create_profile(mobile: str, language: str = "hi", name: str = None) -> dict:
    """
    Atomic UPSERT operation using session_id as primary user identifier in Supabase.
    """
    try:
        profile_data = {
            "session_id": mobile,
            "language":   language,
        }
        if name:
            profile_data["name"] = name

        response = client.table("farmer_profiles")\
            .upsert(profile_data, on_conflict="session_id")\
            .execute()

        if response.data:
            return response.data[0]
        return profile_data

    except Exception as e:
        print(f"Error upserting profile for session {mobile}: {e}")
        return {"session_id": mobile, "language": language, "name": name or ""}


def update_profile(mobile: str, updates: dict):
    """
    Update specific fields in farmer profile.
    """
    try:
        if not updates:
            return

        updates["updated_at"] = "NOW()"

        client.table("farmer_profiles")\
            .update(updates)\
            .eq("session_id", mobile)\
            .execute()

    except Exception as e:
        print(f"Error updating profile for session {mobile}: {e}")


def update_summary(mobile: str, summary: str):
    """Save conversation summary to profile."""
    try:
        client.table("farmer_profiles")\
            .update({"summary": summary})\
            .eq("session_id", mobile)\
            .execute()
    except Exception as e:
        print(f"Error updating summary for session {mobile}: {e}")


def get_summary(mobile: str) -> str:
    """Get conversation summary for this farmer."""
    try:
        response = client.table("farmer_profiles")\
            .select("summary")\
            .eq("session_id", mobile)\
            .execute()

        if response.data and response.data[0].get("summary"):
            return response.data[0]["summary"]
        return ""

    except Exception as e:
        print(f"Error getting summary for session {mobile}: {e}")
        return ""