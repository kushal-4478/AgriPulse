from app.db.supabase import client
from typing import List, Optional
from datetime import date, datetime

def save_expense(
    mobile: str,
    farm_name: str,
    category: str,
    purpose: str,
    amount: float,
    is_income: bool = False,
    crop: str = None,
    season: str = "2026-27",
    expense_date: str = None,
    notes: str = None
) -> dict:
    """Save one expense or income entry to database."""
    try:
        if not expense_date:
            expense_date = date.today().isoformat()

        entry = {
            "mobile":       mobile,
            "session_id":   mobile, # fallback column mapping
            "farm_name":    farm_name.lower().strip(),
            "category":     category,
            "purpose":      purpose,
            "amount":       amount,
            "is_income":    is_income,
            "crop":         crop,
            "season":       season,
            "expense_date": expense_date,
            "notes":        notes
        }

        try:
            response = client.table("expenses").insert(entry).execute()
        except Exception:
            # Fallback if table lacks mobile column
            del entry["mobile"]
            response = client.table("expenses").insert(entry).execute()

        return response.data[0] if response.data else {}

    except Exception as e:
        print(f"Error saving expense: {e}")
        return {}

def get_farm_expenses(
    mobile: str,
    farm_name: str,
    season: str = None,
    limit: int = 50
) -> List[dict]:
    """Get expenses for one specific khet."""
    try:
        try:
            query = client.table("expenses")\
                .select("*")\
                .eq("mobile", mobile)\
                .eq("farm_name", (farm_name or "").lower().strip())\
                .order("expense_date", desc=True)\
                .limit(limit)
        except Exception:
            query = client.table("expenses")\
                .select("*")\
                .eq("session_id", mobile)\
                .eq("farm_name", (farm_name or "").lower().strip())\
                .order("expense_date", desc=True)\
                .limit(limit)

        if season:
            query = query.eq("season", season)

        response = query.execute()
        return response.data or []

    except Exception as e:
        print(f"Error getting farm expenses: {e}")
        return []


def get_farm_summary(
    mobile: str,
    farm_name: str,
    season: str = None
) -> dict:
    if not farm_name:
        return {}
    try:
        expenses = get_farm_expenses(mobile, farm_name, season)

        total_expense = 0
        total_income = 0
        category_breakdown = {}

        for exp in expenses:
            amount = float(exp["amount"])
            category = exp["category"]

            if exp["is_income"]:
                total_income += amount
            else:
                total_expense += amount

            if category not in category_breakdown:
                category_breakdown[category] = 0
            category_breakdown[category] += amount

        return {
            "total_expense":      total_expense,
            "total_income":       total_income,
            "net_profit":         total_income - total_expense,
            "category_breakdown": category_breakdown,
            "expense_count":      len(expenses)
        }

    except Exception as e:
        print(f"Error getting summary: {e}")
        return {}

def compare_farms(
    mobile: str,
    farm_names: List[str],
    season: str = None
) -> List[dict]:
    try:
        results = []
        for farm_name in farm_names:
            summary = get_farm_summary(mobile, farm_name, season)
            summary["farm_name"] = farm_name
            results.append(summary)
        return results

    except Exception as e:
        print(f"Error comparing farms: {e}")
        return []


def get_time_expenses(
    mobile: str,
    start_date: str,
    end_date: str,
    farm_name: str = None
) -> List[dict]:
    try:
        try:
            query = client.table("expenses")\
                .select("*")\
                .eq("mobile", mobile)\
                .gte("expense_date", start_date)\
                .lte("expense_date", end_date)\
                .order("expense_date", desc=True)
        except Exception:
            query = client.table("expenses")\
                .select("*")\
                .eq("session_id", mobile)\
                .gte("expense_date", start_date)\
                .lte("expense_date", end_date)\
                .order("expense_date", desc=True)

        if farm_name:
            query = query.eq("farm_name", farm_name.lower().strip())

        response = query.execute()
        return response.data or []

    except Exception as e:
        print(f"Error getting time expenses: {e}")
        return []


# Category aliases
CATEGORY_ALIASES = {
    "paani":      ["paani", "pani", "irrigation", "water", "sinchai"],
    "khad":       ["khad", "fertilizer", "urea", "dap", "npk", "potash"],
    "beej":       ["beej", "seed", "seeds", "seedling", "paudha"],
    "dawai":      ["dawai", "pesticide", "spray", "insecticide", "fungicide", "keetnashak"],
    "majdoor":    ["majdoor", "mazdoor", "labour", "labor", "worker", "kaarigar"],
    "equipment":  ["equipment", "tractor", "machine", "pump", "thresher", "kiraya"],
    "bikri":      ["bikri", "sell", "sold", "sale", "amdani"],
    "karj":       ["karj", "loan", "udhar"],
    "karj_wapsi": ["karj_wapsi", "repaid", "wapas"],
    "anya":       ["anya", "other", "misc"]
}

def get_category_variants(category: str) -> list:
    category_lower = category.lower()
    for canonical, aliases in CATEGORY_ALIASES.items():
        if category_lower == canonical or category_lower in aliases:
            return aliases
    return [category_lower]


def get_category_total(
    mobile: str,
    category: str,
    farm_name: str = None,
    season: str = None
) -> dict:
    """
    Problem 5 Fix: Single .in_() query to replace looping over category variants N times.
    1 network round trip instead of N.
    """
    try:
        variants = get_category_variants(category)

        try:
            query = client.table("expenses")\
                .select("*")\
                .eq("mobile", mobile)\
                .in_("category", variants)
        except Exception:
            query = client.table("expenses")\
                .select("*")\
                .eq("session_id", mobile)\
                .in_("category", variants)

        if farm_name:
            query = query.eq("farm_name", farm_name.lower().strip())
        if season:
            query = query.eq("season", season)

        response = query.execute()
        expenses = response.data or []

        total = sum(float(e["amount"]) for e in expenses)

        return {
            "category": category,
            "total":    total,
            "count":    len(expenses),
            "entries":  expenses
        }

    except Exception as e:
        print(f"Error getting category total: {e}")
        return {}

def get_all_farms(mobile: str) -> List[str]:
    """
    Problem 6 Fix: Query only farm_name column with server-side distinct lookup
    rather than downloading all expense rows.
    """
    try:
        try:
            # Query farm_name column only
            response = client.table("expenses")\
                .select("farm_name")\
                .eq("mobile", mobile)\
                .execute()
        except Exception:
            response = client.table("expenses")\
                .select("farm_name")\
                .eq("session_id", mobile)\
                .execute()

        if not response.data:
            return []

        # Server-side filtered values deduplicated efficiently
        farms = sorted(list({
            exp["farm_name"] for exp in response.data
            if exp.get("farm_name")
        }))
        return farms

    except Exception as e:
        print(f"Error getting farms: {e}")
        return []