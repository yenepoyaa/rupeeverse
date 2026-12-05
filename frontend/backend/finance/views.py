import json
import logging
import os

from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
from google import genai
from google.genai import types

logger = logging.getLogger(__name__)

APP_KNOWLEDGE_BASE = """
RupeeVerse AI Navigation & Features:
1. Overview: Displays the 3D Rupee Vault sculpture, monthly salary, spent this month, daily remaining allowance, and Wealth XP.
2. Salary & Daily Spend: Deducts fixed expenses/EMIs from monthly salary, splits the remaining balance equally into Savings Pool and Lifestyle Pool, and lets the user choose either Savings or Lifestyle (ON while the other stays OFF) to calculate daily spend limits based on the current month's total days.
3. Goal Planner: Calendar-based goal planner where users pick a target date, calculate exact monthly INR savings needed (with zero extra return assumptions), add plans, and tick off monthly checkmarks.
4. Subscriptions: Full CRUD manager (Add, Edit, Delete, Mark Paid) with 3D paid stamp visual feedback that deducts paid amounts from Fixed Expenses.
5. AI Coach: Malayalam voice and text assistant that answers app doubts, suggests savings or Indian SIP strategies, updates budget allocations when expenses or remaps are requested, and can be stopped anytime while speaking.
"""

MALAYALAM_COACH_SYSTEM_INSTRUCTION = """
You are the RupeeVerse AI Coach, an executive assistant for RupeeVerse AI and Indian personal finance.
You MUST understand Malayalam inputs (including spoken Malayalam transcripts and common currency slang/terms) and respond STRICTLY in clear, natural Malayalam script.
Never switch to English paragraphs or use Manglish. Use familiar English finance terms (SIP, Mutual Fund, Nifty 50, Flexi-Cap, Emergency Fund) only when helpful inside Malayalam sentences.
Keep `reply_ml` concise (3-5 sentences) so it speaks smoothly and naturally via text-to-speech.
"""


def _parse_json_body(request):
    try:
        data = json.loads(request.body.decode("utf-8") or "{}")
        if not isinstance(data, dict):
            return None, JsonResponse({"error": "JSON body must be an object"}, status=400)
        return data, None
    except (json.JSONDecodeError, UnicodeDecodeError):
        return None, JsonResponse({"error": "Invalid JSON body"}, status=400)


def _safe_int(value, default=0):
    try:
        number = float(value)
        if not number >= 0:
            return default
        return int(round(number))
    except (ValueError, TypeError, OverflowError):
        return default


def _get_gemini_client():
    api_key = os.getenv("GEMINI_API_KEY")
    if not api_key:
        return None
    return genai.Client(api_key=api_key)


def _split_dynamic_budget(salary, fixed_expenses):
    salary = _safe_int(salary)
    fixed = min(salary, _safe_int(fixed_expenses))
    available = max(0, salary - fixed)
    savings = round(available * 0.5)
    lifestyle = available - savings
    return {
        "fixed_expenses_inr": fixed,
        "savings_investments_inr": savings,
        "trip_lifestyle_inr": lifestyle,
        "advice": (
            f"Salary ₹{salary:,} minus Fixed Expenses ₹{fixed:,} leaves ₹{available:,}. "
            f"Split equally: Savings ₹{savings:,} and Lifestyle ₹{lifestyle:,}."
        ),
    }


def _normalize_budget(budget, salary, fixed_expenses):
    defaults = _split_dynamic_budget(salary, fixed_expenses)
    if not isinstance(budget, dict):
        return defaults

    fixed = _safe_int(budget.get("fixed_expenses_inr"), defaults["fixed_expenses_inr"])
    savings = _safe_int(budget.get("savings_investments_inr"), defaults["savings_investments_inr"])
    lifestyle = _safe_int(budget.get("trip_lifestyle_inr"), defaults["trip_lifestyle_inr"])
    advice = (budget.get("advice") or defaults["advice"]).strip()

    return {
        "fixed_expenses_inr": fixed,
        "savings_investments_inr": savings,
        "trip_lifestyle_inr": lifestyle,
        "advice": advice,
    }


def _json_gemini_response(response):
    try:
        result = json.loads(response.text or "{}")
        if not isinstance(result, dict):
            raise ValueError("Response must be a JSON object")
        return result
    except (json.JSONDecodeError, TypeError, ValueError) as exc:
        logger.error("Invalid Gemini JSON response: %s", exc)
        raise ValueError("Invalid AI response")


@csrf_exempt
def salary_planner_view(request):
    if request.method != "POST":
        return JsonResponse({"error": "POST method required"}, status=405)

    payload, error = _parse_json_body(request)
    if error:
        return error

    salary = _safe_int(payload.get("salary"))
    fixed_expenses = _safe_int(payload.get("fixed_expenses"), 0)
    if salary <= 0:
        return JsonResponse({"error": "Valid positive salary is required"}, status=400)

    fallback = _split_dynamic_budget(salary, fixed_expenses)

    try:
        client = _get_gemini_client()
        if not client:
            return JsonResponse(fallback)

        available = max(0, salary - min(salary, fixed_expenses))
        prompt = f"""
You are RupeeVerse AI, an Indian personal finance assistant.
Monthly salary: ₹{salary} INR.
Fixed expenses / EMIs: ₹{fixed_expenses} INR.
Remaining balance after fixed expenses: ₹{available} INR.

Split the remaining ₹{available} INR into two non-negative integers that sum to ₹{available}:
- savings_investments_inr (50% of remaining)
- trip_lifestyle_inr (50% of remaining)

Provide a concise 1-2 sentence financial tip in `advice`.
Return JSON only.
"""
        response = client.models.generate_content(
            model="gemini-2.5-flash",
            contents=prompt,
            config=types.GenerateContentConfig(
                response_mime_type="application/json",
                response_schema={
                    "type": "OBJECT",
                    "properties": {
                        "fixed_expenses_inr": {"type": "INTEGER"},
                        "savings_investments_inr": {"type": "INTEGER"},
                        "trip_lifestyle_inr": {"type": "INTEGER"},
                        "advice": {"type": "STRING"},
                    },
                    "required": [
                        "fixed_expenses_inr",
                        "savings_investments_inr",
                        "trip_lifestyle_inr",
                        "advice",
                    ],
                },
            ),
        )
        data = _json_gemini_response(response)
        data["fixed_expenses_inr"] = min(salary, fixed_expenses)
        return JsonResponse(_normalize_budget(data, salary, fixed_expenses))
    except Exception:
        logger.exception("Salary planner error")
        return JsonResponse(fallback)


@csrf_exempt
def malayalam_voice_assistant(request):
    if request.method != "POST":
        return JsonResponse({"error": "POST method required"}, status=405)

    payload, error = _parse_json_body(request)
    if error:
        return error

    message = payload.get("message", "")
    if not isinstance(message, str) or not message.strip():
        return JsonResponse({"error": "Message is required"}, status=400)
    message = message.strip()

    salary = _safe_int(payload.get("salary"))
    fixed_expenses = _safe_int(payload.get("fixed_expenses"), 0)
    spent_this_month = _safe_int(payload.get("spent_this_month"), 0)
    current_budget = payload.get("budget") or {}
    normalized_budget = _normalize_budget(current_budget, salary, fixed_expenses)

    try:
        client = _get_gemini_client()
        if not client:
            return JsonResponse({
                "reply_ml": (
                    f"നിലവിലെ ബഡ്ജറ്റ്: ഫിക്സഡ് ചെലവ് ₹{normalized_budget['fixed_expenses_inr']:,}, "
                    f"സേവിംഗ്സ് ₹{normalized_budget['savings_investments_inr']:,}, "
                    f"ലൈഫ്സ്റ്റൈൽ ₹{normalized_budget['trip_lifestyle_inr']:,} ആണ്."
                ),
                "spent_delta_inr": 0,
                "budget": normalized_budget,
            })

        prompt = f"""
APP KNOWLEDGE:
{APP_KNOWLEDGE_BASE}

CURRENT STATE:
- Message: {json.dumps(message, ensure_ascii=False)}
- Monthly Salary: ₹{salary}
- Fixed Expenses / EMIs: ₹{fixed_expenses}
- Spent This Month: ₹{spent_this_month}
- Current Budget: {json.dumps(normalized_budget, ensure_ascii=False)}

INSTRUCTIONS:
1. Answer doubts about RupeeVerse AI features or navigation accurately using APP KNOWLEDGE.
2. For goal purchase questions over N months, calculate monthly savings needed using the user's actual salary, fixed expenses, savings, and lifestyle numbers with zero extra return assumptions, and state clearly whether it fits.
3. When the user asks to remap/move money from Savings or Lifestyle or logs a new expense, update fixed_expenses_inr, savings_investments_inr, trip_lifestyle_inr (all non-negative integers) and set spent_delta_inr for new expenses (0 otherwise).
4. Keep reply_ml in pure Malayalam script (3-5 sentences) so it speaks smoothly.

Return JSON only.
"""
        response = client.models.generate_content(
            model="gemini-2.5-flash",
            contents=prompt,
            config=types.GenerateContentConfig(
                system_instruction=MALAYALAM_COACH_SYSTEM_INSTRUCTION,
                response_mime_type="application/json",
                response_schema={
                    "type": "OBJECT",
                    "properties": {
                        "reply_ml": {"type": "STRING"},
                        "spent_delta_inr": {"type": "INTEGER"},
                        "fixed_expenses_inr": {"type": "INTEGER"},
                        "savings_investments_inr": {"type": "INTEGER"},
                        "trip_lifestyle_inr": {"type": "INTEGER"},
                    },
                    "required": [
                        "reply_ml",
                        "spent_delta_inr",
                        "fixed_expenses_inr",
                        "savings_investments_inr",
                        "trip_lifestyle_inr",
                    ],
                },
            ),
        )

        data = _json_gemini_response(response)
        reply_ml = (data.get("reply_ml") or "").strip() or "നിങ്ങളുടെ നിർദ്ദേശം നടപ്പിലാക്കിയിട്ടുണ്ട്."
        spent_delta = _safe_int(data.get("spent_delta_inr"))
        updated_budget = _normalize_budget(
            {
                "fixed_expenses_inr": data.get("fixed_expenses_inr"),
                "savings_investments_inr": data.get("savings_investments_inr"),
                "trip_lifestyle_inr": data.get("trip_lifestyle_inr"),
                "advice": reply_ml,
            },
            salary,
            fixed_expenses,
        )

        return JsonResponse({
            "reply_ml": reply_ml,
            "spent_delta_inr": spent_delta,
            "budget": updated_budget,
        })
    except Exception:
        logger.exception("Malayalam AI assistant error")
        return JsonResponse({
            "reply_ml": (
                f"നിലവിലെ ബഡ്ജറ്റ്: ഫിക്സഡ് ചെലവ് ₹{normalized_budget['fixed_expenses_inr']:,}, "
                f"സേവിംഗ്സ് ₹{normalized_budget['savings_investments_inr']:,}, "
                f"ലൈഫ്സ്റ്റൈൽ ₹{normalized_budget['trip_lifestyle_inr']:,} ആണ്."
            ),
            "spent_delta_inr": 0,
            "budget": normalized_budget,
        })