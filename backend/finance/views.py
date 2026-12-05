import json
import os
import logging

from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt

from google import genai
from google.genai import types

logger = logging.getLogger(__name__)

APP_KNOWLEDGE_BASE = """
RupeeVerse AI App Guide:
- 3D Wealth Sculpture: Interactive 3D finance visual in the dashboard showing savings, needs, and lifestyle balance.
- AI Monthly Salary Allocator: Splits monthly INR salary using the 50/30/20 rule (50% Needs & Essentials, 30% Savings & SIP, 20% Trips & Lifestyle).
- Goal & Event Savings Planner: Calculates exact monthly INR savings needed for a target amount over N months (without assuming extra investment returns), with an Add option to save goals.
- Subscriptions Manager: Add, edit, delete, and mark recurring subscriptions as paid.
- Malayalam Voice AI Coach: Understands Malayalam/English voice or text, answers doubts about RupeeVerse AI features and personal finance (saving tips, emergency funds, Indian SIPs like Nifty 50 Index, Flexi-Cap, Liquid funds), remaps budget on new expenses, and replies in Malayalam.
- Localization: Uses Indian Rupee (₹) with en-IN formatting and empty initial salary input.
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


def _split_salary_50_30_20(salary):
    salary = _safe_int(salary)
    needs = round(salary * 0.50)
    savings = round(salary * 0.30)
    lifestyle = salary - needs - savings
    return {
        "needs_expenses_inr": needs,
        "savings_investments_inr": savings,
        "trip_lifestyle_inr": lifestyle,
        "advice": (
            f"50/30/20 plan for ₹{salary:,}: Needs ₹{needs:,}, "
            f"Savings & SIP ₹{savings:,}, Trips & Lifestyle ₹{lifestyle:,}."
        ),
    }


def _normalize_budget(budget, salary):
    defaults = _split_salary_50_30_20(salary)
    if not isinstance(budget, dict):
        budget = {}

    needs = _safe_int(budget.get("needs_expenses_inr"), defaults["needs_expenses_inr"])
    savings = _safe_int(budget.get("savings_investments_inr"), defaults["savings_investments_inr"])
    lifestyle = _safe_int(budget.get("trip_lifestyle_inr"), defaults["trip_lifestyle_inr"])
    total = needs + savings + lifestyle

    if salary > 0:
        if total == 0:
            return {
                "needs_expenses_inr": defaults["needs_expenses_inr"],
                "savings_investments_inr": defaults["savings_investments_inr"],
                "trip_lifestyle_inr": defaults["trip_lifestyle_inr"],
                "advice": budget.get("advice", defaults["advice"]),
            }
        if total != salary:
            needs = round(needs * salary / total)
            savings = round(savings * salary / total)
            lifestyle = salary - needs - savings

    return {
        "needs_expenses_inr": needs,
        "savings_investments_inr": savings,
        "trip_lifestyle_inr": lifestyle,
        "advice": budget.get("advice", defaults["advice"]),
    }


def _extract_expense_amount(message):
    message_lower = message.lower()
    expense_keywords = [
        "spent", "spend", "expense", "paid", "purchase", "bought", "cost",
        "ചിലവ്", "ചെലവ്", "ചിലവായി", "ചെലവായി", "ചിലവാക്കി", "ചെലവാക്കി",
        "വാങ്ങി", "കൊടുത്തു", "പണം പോയി", "രൂപ പോയി",
    ]
    if not any(kw in message_lower for kw in expense_keywords):
        return 0

    digits = "".join(ch if ch.isdigit() else " " for ch in message).split()
    if not digits:
        return 0
    return _safe_int(digits[0])


def _fallback_malayalam_response(message, salary, budget):
    normalized = _normalize_budget(budget, salary)
    needs = normalized["needs_expenses_inr"]
    savings = normalized["savings_investments_inr"]
    lifestyle = normalized["trip_lifestyle_inr"]
    extra_expense = _extract_expense_amount(message)

    if extra_expense > 0:
        adj_lifestyle = max(0, lifestyle - extra_expense)
        rem = max(0, extra_expense - lifestyle)
        adj_needs = max(0, needs - rem)
        reply = (
            f"₹{extra_expense:,} പുതിയ ചിലവ് ചേർത്തു. ബഡ്ജറ്റ് റീമാപ്പ് ചെയ്തു: "
            f"Needs ₹{adj_needs:,}, Savings ₹{savings:,}, Lifestyle ₹{adj_lifestyle:,}."
        )
        return {
            "reply_ml": reply,
            "spent_delta_inr": extra_expense,
            "budget": {
                "needs_expenses_inr": adj_needs,
                "savings_investments_inr": savings,
                "trip_lifestyle_inr": adj_lifestyle,
                "advice": reply,
            },
        }

    reply = (
        f"RupeeVerse AI-യിൽ നിങ്ങൾക്ക് സാലറി 50/30/20 പ്ലാൻ, ഗോൾ സേവിങ്സ് കാൽക്കുലേറ്റർ, "
        f"സബ്സ്ക്രിപ്ഷൻ മാനേജ്മെന്റ് എന്നിവ ഉപയോഗിക്കാം. നിലവിലെ ബഡ്ജറ്റ്: "
        f"Needs ₹{needs:,}, Savings ₹{savings:,}, Lifestyle ₹{lifestyle:,}."
    )
    return {
        "reply_ml": reply,
        "spent_delta_inr": 0,
        "budget": normalized,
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
    if salary <= 0:
        return JsonResponse({"error": "Valid positive salary is required"}, status=400)

    fallback = _split_salary_50_30_20(salary)

    try:
        client = _get_gemini_client()
        if not client:
            return JsonResponse(fallback)

        prompt = f"""
You are RupeeVerse AI, an Indian personal finance assistant.
Monthly salary: ₹{salary} INR.
Allocate into 3 non-negative integers that sum to exactly ₹{salary}:
- needs_expenses_inr (~50%)
- savings_investments_inr (~30%)
- trip_lifestyle_inr (~20%)
Also give a concise, practical 1-2 sentence financial advice string in `advice`.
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
                        "needs_expenses_inr": {"type": "INTEGER"},
                        "savings_investments_inr": {"type": "INTEGER"},
                        "trip_lifestyle_inr": {"type": "INTEGER"},
                        "advice": {"type": "STRING"},
                    },
                    "required": [
                        "needs_expenses_inr",
                        "savings_investments_inr",
                        "trip_lifestyle_inr",
                        "advice",
                    ],
                },
            ),
        )
        data = _json_gemini_response(response)
        return JsonResponse(_normalize_budget(data, salary))
    except Exception:
        logger.exception("Salary planner error")
        return JsonResponse(fallback)


@csrf_exempt
def voice_expense_view(request):
    if request.method != "POST":
        return JsonResponse({"error": "POST method required"}, status=405)

    payload, error = _parse_json_body(request)
    if error:
        return error

    text = (payload.get("text") or payload.get("transcript") or payload.get("message") or "").strip()
    if not text:
        return JsonResponse({"error": "Text is required"}, status=400)

    amount = _extract_expense_amount(text)
    return JsonResponse({
        "transaction": {
            "title": text[:60],
            "amount": amount,
            "category": "EXPENSE" if amount > 0 else "NOTE",
        },
        "fallbackXp": 20 if amount > 0 else 10,
    })


@csrf_exempt
def subscription_alerts_view(request):
    if request.method not in ("GET", "POST"):
        return JsonResponse({"error": "Method not allowed"}, status=405)

    subscriptions = [
        {"id": 1, "name": "JioFiber Postpaid", "amount": 1178, "due": "Monthly • 6th", "paid": False},
        {"id": 2, "name": "Disney+ Hotstar Super", "amount": 899, "due": "Monthly • 8th", "paid": False},
    ]
    return JsonResponse({
        "subscriptions": subscriptions,
        "total_monthly_inr": sum(item["amount"] for item in subscriptions),
    })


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
    spent_this_month = _safe_int(payload.get("spent_this_month"))
    current_budget = payload.get("budget") or {}
    normalized_budget = _normalize_budget(current_budget, salary)

    try:
        client = _get_gemini_client()
        if not client:
            return JsonResponse(_fallback_malayalam_response(message, salary, normalized_budget))

        prompt = f"""
You are RupeeVerse AI Coach, an expert Indian personal finance and app guide assistant.

APP KNOWLEDGE:
{APP_KNOWLEDGE_BASE}

USER CONTEXT:
- Message: {json.dumps(message, ensure_ascii=False)}
- Monthly Salary: ₹{salary}
- Spent This Month: ₹{spent_this_month}
- Current Budget: {json.dumps(normalized_budget, ensure_ascii=False)}

INSTRUCTIONS:
1. Always reply in natural, clear Malayalam (using standard terms like SIP, Mutual Fund, Nifty 50, Flexi-Cap, Emergency Fund where helpful).
2. If the user asks any doubt about RupeeVerse AI features or how to use the app, answer clearly and accurately using APP KNOWLEDGE.
3. If the user asks how to save more money or which SIP/investment is best, give practical, beginner-friendly Indian SIP & savings guidance tailored to their ₹{salary} income.
4. If the user asks to remap/rebalance their budget or reports a new expense, update `needs_expenses_inr`, `savings_investments_inr`, `trip_lifestyle_inr` (summing to ₹{salary} when salary > 0) and set `spent_delta_inr` to the new expense amount (0 if no new expense).
5. Keep `reply_ml` concise (3–5 sentences) so it sounds natural when spoken aloud.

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
                        "reply_ml": {"type": "STRING"},
                        "spent_delta_inr": {"type": "INTEGER"},
                        "needs_expenses_inr": {"type": "INTEGER"},
                        "savings_investments_inr": {"type": "INTEGER"},
                        "trip_lifestyle_inr": {"type": "INTEGER"},
                    },
                    "required": [
                        "reply_ml",
                        "spent_delta_inr",
                        "needs_expenses_inr",
                        "savings_investments_inr",
                        "trip_lifestyle_inr",
                    ],
                },
            ),
        )

        data = _json_gemini_response(response)
        needs = _safe_int(data.get("needs_expenses_inr"), normalized_budget["needs_expenses_inr"])
        savings = _safe_int(data.get("savings_investments_inr"), normalized_budget["savings_investments_inr"])
        lifestyle = _safe_int(data.get("trip_lifestyle_inr"), normalized_budget["trip_lifestyle_inr"])
        spent_delta = _safe_int(data.get("spent_delta_inr"))
        reply_ml = (data.get("reply_ml") or "").strip() or "നിങ്ങളുടെ ചോദ്യത്തിന് ഉത്തരം തയ്യാറാക്കിയിട്ടുണ്ട്."

        updated_budget = _normalize_budget(
            {
                "needs_expenses_inr": needs,
                "savings_investments_inr": savings,
                "trip_lifestyle_inr": lifestyle,
                "advice": reply_ml,
            },
            salary,
        )

        return JsonResponse({
            "reply_ml": reply_ml,
            "spent_delta_inr": spent_delta,
            "budget": updated_budget,
        })
    except Exception:
        logger.exception("Malayalam AI assistant error")
        return JsonResponse(_fallback_malayalam_response(message, salary, normalized_budget))