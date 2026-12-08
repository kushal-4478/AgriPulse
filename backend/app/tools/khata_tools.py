# khata_tool.py
# AI-powered farm ledger tool
# Extracts expense data from natural language
# Performs DB operations based on farmer's request

from app.agent.state import AgentState
from app.config import GROQ_API_KEY
from app.db.expense_service import (
    save_expense,
    get_farm_expenses,
    get_farm_summary,
    compare_farms,
    get_time_expenses,
    get_category_total,
    get_all_farms
)
from langchain_groq import ChatGroq
from langchain_core.messages import HumanMessage, SystemMessage
from datetime import date, timedelta
from pydantic import BaseModel
from typing import Optional, List
import json

llm = ChatGroq(
    api_key=GROQ_API_KEY,
    model="llama-3.3-70b-versatile",
    temperature=0
)

# --- Pydantic model for structured extraction ---
# This defines exactly what fields Groq must return
class KhataExtraction(BaseModel):
    action: str
    # Possible values:
    # "add_expense"    → save new entry
    # "get_summary"    → show farm total
    # "compare"        → compare two khets
    # "time_report"    → expenses in time range
    # "category_total" → total for one category
    # "all_farms"      → show all khets
    # "incomplete"     → missing required fields
    # "not_khata"      → general farming/crop question, not a khata ledger request

    farm_name: Optional[str] = None
    farm_names: Optional[List[str]] = None  # for compare
    amount: Optional[float] = None
    purpose: Optional[str] = None
    category: Optional[str] = None
    is_income: Optional[bool] = False
    crop: Optional[str] = None
    season: Optional[str] = "2024-25"
    expense_date: Optional[str] = None
    time_period: Optional[str] = None  # "this_month", "last_week" etc
    missing_fields: Optional[List[str]] = None
    follow_up_question: Optional[str] = None

# --- Extraction prompt ---
# We give Groq today's date, conversation history, and clear instructions
# Groq must return ONLY valid JSON matching KhataExtraction

EXTRACTION_PROMPT = """You are a farm expense tracker for Indian farmers.
Your job is to extract structured expense/income data from Hindi/English messages.

Today: {today}
Yesterday: {yesterday}
Current month: {current_month}

Recent conversation history:
{chat_history}

Current message: {message}

CRITICAL MULTI-TURN DIALOGUE RULES:
1. Pay VERY CLOSE ATTENTION to the Recent conversation history!
2. If the AI previously asked a cross/clarifying question (e.g., asking for khet ka naam or amount), and the farmer is now answering that question in Current message:
   - MERGE the amount, category, purpose, and is_income from the previous turns WITH the new answer (like farm_name) in Current message!
   - Set action = "add_expense" and populate ALL merged fields (farm_name, amount, category, purpose, is_income) so the system CAN SAVE IT TO THE DATABASE TABLE!
   - DO NOT lose track of the motive to record the entry in the khata table.
3. If the farmer is asking a general crop care, disease, weather, or farming advice question (e.g. "gehu me paani kab de", "dawai konsi dalein"), set action = "not_khata".

ENTITY EXTRACTION RULES:
1. Amount → any number in message or recent context = rupees (2500, 20000, 1500 etc)
2. Farm name → "khet 1", "khet 2", "pehla khet", or any farm name mentioned in message or recent context
3. Income detection → if message/context has: becha, mila, aaya, bikri, sell, sold, karj liya = is_income true
4. Expense detection → lagaya, diya, kharcha, kharch = is_income false

CATEGORY MAPPING (map farmer's words to these):
- paani → paani, pani, irrigation, pump, sinchai, drip
- khad → khad, urea, DAP, fertilizer, NPK, potash
- beej → beej, seed, paudha, seedling
- dawai → dawai, spray, pesticide, keetnashak, fungicide
- majdoor → majdoor, mazdoor, labour, worker, kaarigar
- equipment → tractor, machine, pump set, thresher, kiraya
- bikri → becha, sell, sold, fasal bachi, amdani aayi
- karj → karj liya, loan liya, udhar liya
- karj_wapsi → karj diya, loan wapas, udhar chukaya
- anya → anything else

ACTION RULES:
- add_expense → farmer recording money spent OR earned (must have farm_name AND amount across context)
- get_summary → hisab, total, kitna kharcha, profit, loss, batao, dikhao
- compare → compare, tulna, dono, sabse zyada
- time_report → is mahine, pichle hafte, January mein, season mein
- category_total → paani pe kitna, khad ka total, majdoori kitni
- all_farms → sabke khet, har khet, sabka hisab
- incomplete → farm_name OR amount STILL missing after checking conversation history
- not_khata → asking general crop/weather/disease advice, not ledger tracking

DATE RULES:
- aaj, today, nothing mentioned → {today}
- kal, yesterday → {yesterday}
- is mahine → time_period: this_month
- pichle hafte → time_period: last_week
- pichhle mahine → time_period: last_month
- is season → time_period: this_season

Extract all relevant fields based on the rules above.
Be precise with amounts and farm names."""


async def extract_khata_info(message: str, chat_history: str = "") -> KhataExtraction:
    """
    Use LangChain structured output to extract expense information.
    Considers chat history to support multi-turn cross-questioning.
    """
    today = date.today().isoformat()
    yesterday = (date.today() - timedelta(days=1)).isoformat()
    current_month = date.today().strftime("%B %Y")

    prompt = EXTRACTION_PROMPT.format(
        today=today,
        yesterday=yesterday,
        current_month=current_month,
        chat_history=chat_history or "No previous history.",
        message=message
    )

    try:
        llm_structured = llm.with_structured_output(KhataExtraction)

        extracted = await llm_structured.ainvoke([
            SystemMessage(content="You are a farm expense data extractor."),
            HumanMessage(content=prompt)
        ])

        return extracted

    except Exception as e:
        print(f"Structured output error: {e}")
        return KhataExtraction(
            action="incomplete",
            missing_fields=["all"],
            follow_up_question="Maaf karein, samajh nahi aaya. Kripaya dobara likhein jaise: 'khet 2 mein 2500 ka paani lagaya'"
        )

def get_date_range(time_period: str) -> tuple:
    """
    Convert time period string to start and end dates.
    Returns (start_date, end_date) as strings.
    """
    today = date.today()

    if time_period == "this_month":
        start = today.replace(day=1)
        end = today
    elif time_period == "last_week":
        start = today - timedelta(days=7)
        end = today
    elif time_period == "last_month":
        first_this_month = today.replace(day=1)
        last_month_end = first_this_month - timedelta(days=1)
        start = last_month_end.replace(day=1)
        end = last_month_end
    elif time_period == "this_season":
        start = date(2024, 10, 1)
        end = today
    else:
        start = today - timedelta(days=30)
        end = today

    return start.isoformat(), end.isoformat()


def format_expense_list(expenses: list) -> str:
    if not expenses:
        return "Koi kharcha nahi mila."

    lines = []
    total_expense = 0
    total_income = 0

    for exp in expenses:
        amount = float(exp["amount"])
        date_str = exp["expense_date"]
        category = exp["category"]
        purpose = exp["purpose"]
        is_income = exp.get("is_income", False)

        if is_income:
            total_income += amount
            lines.append(f"{date_str} | {category} | +{amount} (income) | {purpose}")
        else:
            total_expense += amount
            lines.append(f"{date_str} | {category} | -{amount} | {purpose}")

    lines.append(f"\nTotal Kharcha: {total_expense}")
    lines.append(f"Total Amdani: {total_income}")
    lines.append(f"Net Profit/Loss: {total_income - total_expense}")

    return "\n".join(lines)


async def khata_node(state: AgentState) -> AgentState:
    mobile = state.get("mobile") or state.get("session_id", "default_farmer")
    message = state["message"]

    # Format chat history for multi-turn extraction
    chat_history = state.get("chat_history") or []
    history_lines = []
    for msg in chat_history[-6:]:
        role = "Farmer" if msg.get("role") == "user" else "AI"
        history_lines.append(f"{role}: {msg.get('content', '')}")
    history_str = "\n".join(history_lines)

    # Step 1 — Extract structured info asynchronously with history
    extracted = await extract_khata_info(message, history_str)

    # Step 2 — Handle non-khata query (e.g. general crop advice accidentally sent to khata)
    if extracted.action == "not_khata":
        state["tool_result"] = (
            "यह सवाल फसल सलाह, बीमारी या मौसम से जुड़ा हुआ लगता है। "
            "फसल सलाह या सामान्य प्रश्न के लिए कृपया '💬 Chat' पेज का प्रयोग करें। "
            "यदि आप खाता में खर्चा दर्ज करना चाहते हैं तो ऐसे लिखें: 'khet 1 mein 2500 ka paani lagaya'"
        )
        state["tool_results"] = [state["tool_result"]]
        return state

    # Step 3 — Python level fixes
    if extracted.action == "get_summary" and not extracted.farm_name:
        extracted.action = "all_farms"

    if extracted.action == "compare" and not extracted.farm_names:
        if extracted.farm_name:
            extracted.action = "get_summary"
        else:
            extracted.action = "all_farms"

    # Step 4 — Handle incomplete info
    if extracted.action == "add_expense":
        missing = []
        if not extracted.farm_name:
            missing.append("khet ka naam (जैसे khet 1)")
        if not extracted.amount:
            missing.append("kitne rupaye (जैसे 2500)")
        if not extracted.category:
            missing.append("kharche ka karan (जैसे paani या khad)")

        if missing:
            missing_text = " aur ".join(missing)
            state["tool_result"] = f"Kripaya batayen: {missing_text}?"
            state["tool_results"] = [state["tool_result"]]
            return state

    if extracted.action == "incomplete" or extracted.missing_fields:
        state["tool_result"] = extracted.follow_up_question or "Kripaya khet ka naam, amount aur kharche ka karan batayen."
        state["tool_results"] = [state["tool_result"]]
        return state

    # Step 4 — Route to correct operation
    result_text = ""

    if extracted.action == "add_expense":
        saved = save_expense(
            mobile=mobile,
            farm_name=extracted.farm_name,
            category=extracted.category,
            purpose=extracted.purpose or extracted.category,
            amount=extracted.amount,
            is_income=extracted.is_income or False,
            crop=extracted.crop,
            season=extracted.season or "2024-25",
            expense_date=extracted.expense_date,
        )
        if saved:
            entry_type = "amdani" if extracted.is_income else "kharcha"
            result_text = (
                f"Saved: Farm={extracted.farm_name}, "
                f"Amount={extracted.amount}, "
                f"Category={extracted.category}, "
                f"Type={entry_type}, "
                f"Date={extracted.expense_date}"
            )
        else:
            result_text = "Error saving. Please try again."

    elif extracted.action == "get_summary":
        summary = get_farm_summary(mobile, extracted.farm_name, extracted.season)
        result_text = (
            f"Farm: {extracted.farm_name}\n"
            f"Total Kharcha: {summary.get('total_expense', 0)}\n"
            f"Total Amdani: {summary.get('total_income', 0)}\n"
            f"Net Profit: {summary.get('net_profit', 0)}\n"
            f"Category Breakdown: {summary.get('category_breakdown', {})}\n"
            f"Total Entries: {summary.get('expense_count', 0)}"
        )

    elif extracted.action == "compare":
        farm_names = extracted.farm_names or []
        if extracted.farm_name and extracted.farm_name not in farm_names:
            farm_names.append(extracted.farm_name)
        if not farm_names:
            farm_names = get_all_farms(mobile)
        results = compare_farms(mobile, farm_names, extracted.season)
        lines = ["Comparison:"]
        for r in results:
            lines.append(
                f"{r['farm_name']}: "
                f"Kharcha={r.get('total_expense', 0)}, "
                f"Amdani={r.get('total_income', 0)}, "
                f"Profit={r.get('net_profit', 0)}"
            )
        result_text = "\n".join(lines)

    elif extracted.action == "time_report":
        start, end = get_date_range(extracted.time_period or "this_month")
        expenses = get_time_expenses(
            mobile, start, end, extracted.farm_name
        )
        result_text = f"Time period: {start} to {end}\n"
        result_text += format_expense_list(expenses)

    elif extracted.action == "category_total":
        result = get_category_total(
            mobile,
            extracted.category,
            extracted.farm_name,
            extracted.season
        )
        result_text = (
            f"Category: {extracted.category}\n"
            f"Total: {result.get('total', 0)}\n"
            f"Entries: {result.get('count', 0)}"
        )

    elif extracted.action == "all_farms":
        farms = get_all_farms(mobile)
        if not farms:
            result_text = "Koi khet nahi mila. Pehle kuch kharcha darj karein."
        else:
            lines = ["All farms summary:"]
            for farm in farms:
                summary = get_farm_summary(mobile, farm)
                lines.append(
                    f"{farm}: "
                    f"Kharcha={summary.get('total_expense', 0)}, "
                    f"Amdani={summary.get('total_income', 0)}, "
                    f"Profit={summary.get('net_profit', 0)}"
                )
            result_text = "\n".join(lines)

    else:
        result_text = "Samajh nahi aaya. Dobara likhein jaise: 'khet 1 ka hisab batao'"

    state["tool_result"] = result_text
    state["tool_results"] = [result_text]
    return state