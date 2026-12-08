from pydantic import BaseModel
from typing import Optional

class ChatRequest(BaseModel):
    mobile: str
    name: Optional[str] = None
    message: str
    language: str = "hi"
    image_base64: Optional[str] = None
    location: Optional[dict] = None

class ChatResponse(BaseModel):
    reply: str
    tool_used: Optional[str] = None
    mobile: str