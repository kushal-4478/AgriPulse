from app.agent.state import AgentState
from app.config import GEMINI_API_KEY
from google import genai
from google.genai import types
import base64

# New google.genai client style
client = genai.Client(api_key=GEMINI_API_KEY)

DISEASE_PROMPT = """You are an expert agricultural scientist specializing in crop health and disease identification.

CRITICAL INSTRUCTIONS FOR IMAGE ANALYSIS:
1. NEVER refuse to analyze an image because it is slightly blurry, dark, low-resolution, out-of-focus, or taken at an angle.
2. Even with minor image flaws, make your absolute best educated assessment based on visible shapes, colors, spots, yellowing, leaf damage, or stem texture.
3. ALWAYS provide helpful diagnostic insights and practical treatment advice for the farmer. Do not be overly strict about photo perfection.
4. Only if the image has zero plant, crop, or leaf material visible (e.g., completely black screen or unrelated object), ask for another picture.

Provide response in simple language:
1. Plant/Crop identified (or likely crop)
2. Suspected disease, pest issue, or nutrient deficiency
3. Key symptoms observed
4. Actionable treatment & preventive advice"""

def disease_node(state: AgentState) -> AgentState:
    image_base64 = state.get("image_base64")

    if not image_base64:
        state["tool_result"] = "No image received. Please send a photo of your crop for disease analysis."
        return state

    try:
        image_data = base64.b64decode(image_base64)

        response = client.models.generate_content(
            model="gemini-1.5-flash",
            contents=[
                DISEASE_PROMPT,
                types.Part.from_bytes(
                    data=image_data,
                    mime_type="image/jpeg"
                )
            ]
        )

        state["tool_result"] = response.text

    except Exception as e:
        print(f"Gemini vision error: {e}")
        state["tool_result"] = "तस्वीर का विश्लेषण करने में तकनीकी बाधा आई। कृपया दोबारा कोशिश करें या पौधे की समस्या लिखकर पूछें।"

    return state