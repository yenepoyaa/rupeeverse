import json
import os
from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
from google import genai
from google.genai import types


def _parse_json_body(request):
    try:
        return json.loads(request.body.decode("utf-8") or "{}"), None
    except json.JSONDecodeError:
        return None, JsonResponse({"error": "Invalid JSON body"}, status=400)


def _split_salary_50_30_20(salary: int) -> dict:
    needs = round(salary * 0.5)
    savings = round(salary * 0.3)
    trip = max(0, salary - needs - savings)
    return {
        "needs_expenses_inr": needs,
        "savings_investments_inr": savings,
        "trip_lifestyle_inr": trip,
        "advice": (
            f"50/30/20 split for ₹{salary:,}: keep Needs at ₹{needs:,}, "
            f"automate ₹{savings:,} into SIP/PPF/index funds, and cap Lifestyle/Trip at ₹{trip:,}."
        ),
    }


def _fallback_malayalam_response(message: str, salary: int, budget: dict) -> dict:
    defaults = _split_salary_50_30_20(salary) if salary > 0 else {
        "needs_expenses_inr": 0,
        "savings_investments_inr": 0,
        "trip_lifestyle_inr": 0,
    }
    needs = int(budget.get("needs_expenses_inr") or defaults["needs_expenses_inr"])
    savings = int(budget.get("savings_investments_inr") or defaults["savings_investments_inr"])
    trip = int(budget.get("trip_lifestyle_inr") or defaults["trip_lifestyle_inr"])

    digits = "".join(ch if ch.isdigit() else " " for ch in (message or "")).split()
    extra_expense = int(digits[0]) if digits else 0

    if extra_expense > 0:
        adjusted_trip = max(0, trip - extra_expense)
        shortfall = max(0, extra_expense - trip)
        adjusted_needs = max(0, needs - shortfall)
        reply = (
            f"₹{extra_expense:,} അധിക ചിലവ് വന്നതായി മനസ്സിലാക്കി. "
            f"സേവിംഗ്സ് (₹{savings:,}) മാറ്റാതെ ട്രിപ്പ്/ലൈഫ്സ്റ്റൈൽ ബജറ്റിൽ നിന്ന് ക്രമീകരിച്ച് "
            f"നീഡ്സ് ₹{adjusted_needs:,}, സേവിംഗ്സ് ₹{savings:,}, ട്രിപ്പ്/ലൈഫ്സ്റ്റൈൽ ₹{adjusted_trip:,} എന്നിങ്ങനെ റീ-മാപ്പ് ചെയ്തിട്ടുണ്ട്."
        )
        return {
            "reply_ml": reply,
            "spent_delta_inr": extra_expense,
            "budget": {
                "needs_expenses_inr": adjusted_needs,
                "savings_investments_inr": savings,
                "trip_lifestyle_inr": adjusted_trip,
                "advice": reply,
            },
        }

    reply = (
        f"നിലവിലെ ബജറ്റ് പ്ലാൻ: നീഡ്സ് ₹{needs:,}, സേവിംഗ്സ് ₹{savings:,}, "
        f"ട്രിപ്പ്/ലൈഫ്സ്റ്റൈൽ ₹{trip:,}. അധിക ചിലവുകൾ ഉണ്ടായാൽ പറയൂ, ഞാൻ റീ-മാപ്പ് ചെയ്തു തരാം."
    )
    return {
        "reply_ml": reply,
        "spent_delta_inr": 0,
        "budget": {
            "needs_expenses_inr": needs,
            "savings_investments_inr": savings,
            "trip_lifestyle_inr": trip,
            "advice": reply,
        },
    }


@csrf_exempt
def salary_planner_view(request):
    if request.method != "POST":
        return JsonResponse({"error": "POST method required"}, status=405)

    payload, err = _parse_json_body(request)
    if err:
        return err

    salary = max(0, int(payload.get("salary") or 0))
    if salary <= 0:
        return JsonResponse({"error": "Valid positive salary is required"}, status=400)

    fallback = _split_salary_50_30_20(salary)
    api_key = os.getenv("GEMINI_API_KEY")
    if not api_key:
        return JsonResponse(fallback)

    prompt = f"""
You are an Indian personal finance advisor for RupeeVerse AI.
Analyze a monthly salary of ₹{salary} (INR) and return a 50/30/20 allocation plus concise actionable advice in INR (₹).
Respond strictly as JSON matching the schema.
"""
    try:
        client = genai.Client(api_key=api_key)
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
        data = json.loads(response.text)
        return JsonResponse({
            "needs_expenses_inr": max(0, int(data.get("needs_expenses_inr", fallback["needs_expenses_inr"]))),
            "savings_investments_inr": max(0, int(data.get("savings_investments_inr", fallback["savings_investments_inr"]))),
            "trip_lifestyle_inr": max(0, int(data.get("trip_lifestyle_inr", fallback["trip_lifestyle_inr"]))),
            "advice": data.get("advice") or fallback["advice"],
        })
    except Exception:
        return JsonResponse(fallback)


@csrf_exempt
def voice_expense_view(request):
    if request.method != "POST":
        return JsonResponse({"error": "POST method required"}, status=405)

    payload, err = _parse_json_body(request)
    if err:
        return err

    text = (payload.get("text") or payload.get("transcript") or payload.get("message") or "").strip()
    if not text:
        return JsonResponse({"error": "Text is required"}, status=400)

    digits = "".join(ch if ch.isdigit() else " " for ch in text).split()
    amount = int(digits[0]) if digits else 0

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
        {"id": 1, "name": "JioFiber Postpaid", "amount": 1178, "due": "Every month • 6th", "paid": False},
        {"id": 2, "name": "Disney+ Hotstar Super", "amount": 899, "due": "Every month • 8th", "paid": False},
        {"id": 3, "name": "Spotify Duo India", "amount": 149, "due": "Every month • 10th", "paid": False},
    ]
    return JsonResponse({
        "subscriptions": subscriptions,
        "total_monthly_inr": sum(item["amount"] for item in subscriptions),
    })


@csrf_exempt
def malayalam_voice_assistant(request):
    if request.method != "POST":
        return JsonResponse({"error": "POST method required"}, status=405)

    payload, err = _parse_json_body(request)
    if err:
        return err

    message = (payload.get("message") or "").strip()
    salary = max(0, int(payload.get("salary") or 0))
    current_budget = payload.get("budget") or {}
    spent_this_month = max(0, int(payload.get("spent_this_month") or 0))

    if not message:
        return JsonResponse({"error": "Message is required"}, status=400)

    api_key = os.getenv("GEMINI_API_KEY")
    if not api_key:
        return JsonResponse(_fallback_malayalam_response(message, salary, current_budget))

    prompt = f"""
You are RupeeVerse AI, a helpful personal finance advisor and voice assistant that speaks natural, clear Malayalam.
The user spoke/typed in Malayalam: "{message}"
Current monthly salary (INR): {salary}
Current spent this month (INR): {spent_this_month}
Current budget split (INR): {json.dumps(current_budget)}

Tasks:
1. Understand the user's Malayalam financial update, extra expense, or question.
2. Give a clear, practical solution and answer in natural Malayalam (reply_ml).
3. Remap the INR budget cleanly so needs_expenses_inr, savings_investments_inr, and trip_lifestyle_inr are realistic non-negative integers.
4. Return spent_delta_inr (0 if no new expense was added, otherwise the new expense amount in INR).

Respond strictly in JSON matching the schema.
"""
    try:
        client = genai.Client(api_key=api_key)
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
        data = json.loads(response.text)
        needs = max(0, int(data.get("needs_expenses_inr", 0)))
        savings = max(0, int(data.get("savings_investments_inr", 0)))
        trip = max(0, int(data.get("trip_lifestyle_inr", 0)))
        reply_ml = data.get("reply_ml") or ""

        return JsonResponse({
            "reply_ml": reply_ml,
            "spent_delta_inr": max(0, int(data.get("spent_delta_inr", 0))),
            "budget": {
                "needs_expenses_inr": needs,
                "savings_investments_inr": savings,
                "trip_lifestyle_inr": trip,
                "advice": reply_ml,
            },
        })
    except Exception:
        return JsonResponse(_fallback_malayalam_response(message, salary, current_budget))