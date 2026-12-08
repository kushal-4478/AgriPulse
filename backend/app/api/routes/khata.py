from fastapi import APIRouter
from app.db.expense_service import (
    get_farm_expenses,
    get_farm_summary,
    get_all_farms
)

router = APIRouter()

@router.get("/khata/farms")
async def get_farms(mobile: str = None, session_id: str = None):
    user_mobile = mobile or session_id or ""
    farms = get_all_farms(user_mobile)
    return {"farms": farms}

@router.get("/khata/expenses")
async def get_expenses(farm_name: str, mobile: str = None, session_id: str = None):
    user_mobile = mobile or session_id or ""
    expenses = get_farm_expenses(user_mobile, farm_name)
    return {"expenses": expenses}

@router.get("/khata/summary")
async def get_summary(farm_name: str, mobile: str = None, session_id: str = None):
    user_mobile = mobile or session_id or ""
    summary = get_farm_summary(user_mobile, farm_name)
    return summary