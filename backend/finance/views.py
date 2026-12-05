import json
import os
import logging

from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt

from google import genai
from google.genai import types


logger = logging.getLogger(__name__)


# ==========================================
# COMMON HELPERS
# ==========================================

def _parse_json_body(request):
    try:
        data = json.loads(request.body.decode("utf-8") or "{}")

        if not isinstance(data, dict):
            return None, JsonResponse(
                {"error": "JSON body must be an object"},
                status=400
            )

        return data, None

    except (json.JSONDecodeError, UnicodeDecodeError):
        return None, JsonResponse(
            {"error": "Invalid JSON body"},
            status=400
        )


def _safe_int(value, default=0):
    try:
        number = float(value)

        if not number >= 0:
            return default

        return int(number)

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
            f"50/30/20 budget for ₹{salary:,}. "
            f"Needs: ₹{needs:,}, "
            f"Savings: ₹{savings:,}, "
            f"Lifestyle: ₹{lifestyle:,}."
        ),
    }


def _normalize_budget(budget, salary):
    defaults = _split_salary_50_30_20(salary)

    if not isinstance(budget, dict):
        budget = {}

    needs = _safe_int(
        budget.get("needs_expenses_inr"),
        defaults["needs_expenses_inr"]
    )

    savings = _safe_int(
        budget.get("savings_investments_inr"),
        defaults["savings_investments_inr"]
    )

    lifestyle = _safe_int(
        budget.get("trip_lifestyle_inr"),
        defaults["trip_lifestyle_inr"]
    )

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
    """
    Basic fallback expense detection.
    Only extracts an amount when the message appears to report spending.
    """

    message_lower = message.lower()

    expense_keywords = [
        "spent",
        "spend",
        "expense",
        "paid",
        "purchase",
        "bought",
        "cost",
        "ചിലവ്",
        "ചെലവ്",
        "ചിലവായി",
        "ചെലവായി",
        "ചിലവാക്കി",
        "ചെലവാക്കി",
        "വാങ്ങി",
        "കൊടുത്തു",
        "പണം പോയി",
        "രൂപ പോയി",
    ]

    is_expense = any(
        keyword in message_lower
        for keyword in expense_keywords
    )

    if not is_expense:
        return 0

    digits = "".join(
        character if character.isdigit() else " "
        for character in message
    ).split()

    if not digits:
        return 0

    return _safe_int(digits[0])


def _fallback_malayalam_response(message, salary, budget):

    normalized_budget = _normalize_budget(budget, salary)

    needs = normalized_budget["needs_expenses_inr"]
    savings = normalized_budget["savings_investments_inr"]
    lifestyle = normalized_budget["trip_lifestyle_inr"]

    extra_expense = _extract_expense_amount(message)

    if extra_expense > 0:

        adjusted_lifestyle = max(
            0,
            lifestyle - extra_expense
        )

        remaining = max(
            0,
            extra_expense - lifestyle
        )

        adjusted_needs = max(
            0,
            needs - remaining
        )

        reply = (
            f"₹{extra_expense:,} അധിക ചിലവ് രേഖപ്പെടുത്തേണ്ടതായി മനസ്സിലാക്കി. "
            f"നിലവിലെ ബജറ്റ് ക്രമീകരിച്ചു. "
            f"ആവശ്യങ്ങൾ: ₹{adjusted_needs:,}, "
            f"സേവിംഗ്സ്: ₹{savings:,}, "
            f"ലൈഫ്സ്റ്റൈൽ: ₹{adjusted_lifestyle:,}. "
            f"ഇത് ഒരു അടിസ്ഥാന കണക്കുകൂട്ടലാണ്."
        )

    else:

        adjusted_needs = needs
        adjusted_lifestyle = lifestyle

        reply = (
            f"നിങ്ങളുടെ നിലവിലെ ബജറ്റ്: "
            f"ആവശ്യങ്ങൾ ₹{needs:,}, "
            f"സേവിംഗ്സ് ₹{savings:,}, "
            f"ലൈഫ്സ്റ്റൈൽ ₹{lifestyle:,}. "
            f"നിങ്ങളുടെ സാമ്പത്തിക കാര്യങ്ങളിൽ സഹായിക്കാൻ ഞാൻ തയ്യാറാണ്."
        )

    return {
        "reply_ml": reply,
        "spent_delta_inr": extra_expense,
        "budget": {
            "needs_expenses_inr": adjusted_needs,
            "savings_investments_inr": savings,
            "trip_lifestyle_inr": adjusted_lifestyle,
            "advice": reply,
        },
    }


def _json_gemini_response(response):
    try:
        result = json.loads(response.text or "{}")

        if not isinstance(result, dict):
            raise ValueError("Gemini response must be a JSON object")

        return result

    except (json.JSONDecodeError, TypeError, ValueError) as error:
        logger.error("Invalid Gemini JSON response: %s", error)
        raise ValueError("Invalid response from AI service")


# ==========================================
# 1. AI SALARY PLANNER
# ==========================================

@csrf_exempt
def salary_planner_view(request):

    if request.method != "POST":
        return JsonResponse(
            {"error": "POST method required"},
            status=405
        )

    payload, error = _parse_json_body(request)

    if error:
        return error

    salary = _safe_int(payload.get("salary"))

    if salary <= 0:
        return JsonResponse(
            {"error": "Valid positive salary is required"},
            status=400
        )

    fallback = _split_salary_50_30_20(salary)

    try:
        client = _get_gemini_client()

        if not client:
            return JsonResponse(fallback)

        prompt = f"""
You are RupeeVerse AI, an Indian personal finance assistant.

Monthly salary: ₹{salary} INR.

Create a realistic monthly budget.

Use approximately:
- 50% for needs and essential expenses.
- 30% for savings and investments.
- 20% for lifestyle and trips.

Requirements:
- Use Indian Rupees only.
- All amounts must be non-negative integers.
- The three allocations must add up exactly to ₹{salary}.
- Provide practical financial advice.
- Do not invent financial information.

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
                        "needs_expenses_inr": {
                            "type": "INTEGER"
                        },
                        "savings_investments_inr": {
                            "type": "INTEGER"
                        },
                        "trip_lifestyle_inr": {
                            "type": "INTEGER"
                        },
                        "advice": {
                            "type": "STRING"
                        },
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

        budget = _normalize_budget(data, salary)

        return JsonResponse(budget)

    except Exception:
        logger.exception("Salary planner error")

        return JsonResponse(fallback)


# ==========================================
# 2. VOICE EXPENSE TRACKER
# ==========================================

@csrf_exempt
def voice_expense_view(request):

    if request.method != "POST":
        return JsonResponse(
            {"error": "POST method required"},
            status=405
        )

    payload, error = _parse_json_body(request)

    if error:
        return error

    text = (
        payload.get("text")
        or payload.get("transcript")
        or payload.get("message")
        or ""
    )

    if not isinstance(text, str):
        return JsonResponse(
            {"error": "Expense text must be a string"},
            status=400
        )

    text = text.strip()

    if not text:
        return JsonResponse(
            {"error": "Expense text is required"},
            status=400
        )

    amount = _extract_expense_amount(text)

    return JsonResponse({
        "transaction": {
            "title": text[:60],
            "amount": amount,
            "category": "EXPENSE" if amount > 0 else "NOTE",
        },
        "fallbackXp": 20 if amount > 0 else 10,
    })


# ==========================================
# 3. SUBSCRIPTION ALERTS
# ==========================================

@csrf_exempt
def subscription_alerts_view(request):

    if request.method not in ("GET", "POST"):
        return JsonResponse(
            {"error": "Method not allowed"},
            status=405
        )

    subscriptions = [
        {
            "id": 1,
            "name": "JioFiber Postpaid",
            "amount": 1178,
            "due": "Every month • 6th",
            "paid": False,
        },
        {
            "id": 2,
            "name": "Disney+ Hotstar Super",
            "amount": 899,
            "due": "Every month • 8th",
            "paid": False,
        },
        {
            "id": 3,
            "name": "Spotify Duo India",
            "amount": 149,
            "due": "Every month • 10th",
            "paid": False,
        },
    ]

    return JsonResponse({
        "subscriptions": subscriptions,
        "total_monthly_inr": sum(
            item["amount"] for item in subscriptions
        ),
    })


# ==========================================
# 4. MALAYALAM AI VOICE ASSISTANT
# ==========================================

@csrf_exempt
def malayalam_voice_assistant(request):

    if request.method != "POST":
        return JsonResponse(
            {"error": "POST method required"},
            status=405
        )

    payload, error = _parse_json_body(request)

    if error:
        return error

    message = payload.get("message", "")

    if not isinstance(message, str):
        return JsonResponse(
            {"error": "Message must be a string"},
            status=400
        )

    message = message.strip()

    if not message:
        return JsonResponse(
            {"error": "Message is required"},
            status=400
        )

    salary = _safe_int(payload.get("salary"))

    spent_this_month = _safe_int(
        payload.get("spent_this_month")
    )

    current_budget = payload.get("budget") or {}

    if not isinstance(current_budget, dict):
        current_budget = {}

    normalized_budget = _normalize_budget(
        current_budget,
        salary
    )

    try:
        client = _get_gemini_client()

        # Use fallback when the Gemini API key is missing.
        if not client:
            return JsonResponse(
                _fallback_malayalam_response(
                    message,
                    salary,
                    normalized_budget
                )
            )

        prompt = f"""
You are RupeeVerse AI, a helpful Indian personal finance assistant.

LANGUAGE:
Understand Malayalam and English.
Always reply in natural Malayalam.

USER MESSAGE:
{json.dumps(message, ensure_ascii=False)}

MONTHLY SALARY:
₹{salary}

CURRENT MONTH SPENDING:
₹{spent_this_month}

CURRENT BUDGET:
{json.dumps(normalized_budget, ensure_ascii=False)}

INSTRUCTIONS:

1. Understand the user's actual request.

2. If the user reports a new expense, identify its amount.

3. Do not treat salary, savings, budget values, or hypothetical
   amounts as new expenses.

4. If the user asks a financial question without reporting
   an expense, set spent_delta_inr to 0.

5. Never invent an expense.

6. Do not count an existing expense again.

7. Keep savings protected unless the user explicitly asks
   to change the savings allocation.

8. Return all amounts as non-negative integers in INR.

9. The three budget allocations must add up exactly to
   ₹{salary} when salary is greater than zero.

10. If no budget change is needed, preserve the current budget.

11. Give a short, useful Malayalam reply.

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
                        "reply_ml": {
                            "type": "STRING"
                        },
                        "spent_delta_inr": {
                            "type": "INTEGER"
                        },
                        "needs_expenses_inr": {
                            "type": "INTEGER"
                        },
                        "savings_investments_inr": {
                            "type": "INTEGER"
                        },
                        "trip_lifestyle_inr": {
                            "type": "INTEGER"
                        },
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

        needs = _safe_int(
            data.get("needs_expenses_inr"),
            normalized_budget["needs_expenses_inr"]
        )

        savings = _safe_int(
            data.get("savings_investments_inr"),
            normalized_budget["savings_investments_inr"]
        )

        lifestyle = _safe_int(
            data.get("trip_lifestyle_inr"),
            normalized_budget["trip_lifestyle_inr"]
        )

        updated_budget = _normalize_budget(
            {
                "needs_expenses_inr": needs,
                "savings_investments_inr": savings,
                "trip_lifestyle_inr": lifestyle,
                "advice": data.get("reply_ml", ""),
            },
            salary
        )

        spent_delta = _safe_int(
            data.get("spent_delta_inr")
        )

        reply_ml = data.get("reply_ml")

        if not isinstance(reply_ml, str) or not reply_ml.strip():
            reply_ml = "നിങ്ങളുടെ സാമ്പത്തിക വിവരങ്ങൾ പരിശോധിച്ചു."

        return JsonResponse({
            "reply_ml": reply_ml,
            "spent_delta_inr": spent_delta,
            "budget": updated_budget,
        })

    except Exception:
        logger.exception(
            "Malayalam AI assistant error"
        )

        return JsonResponse(
            _fallback_malayalam_response(
                message,
                salary,
                normalized_budget
            )
        )