import os
from google import genai
from google.genai import types
from pydantic import BaseModel, Field

client = genai.Client(api_key=os.environ.get("GEMINI_API_KEY"))


class ParsedExpense(BaseModel):
    title: str = Field(description="Short description of the expense or saving, e.g., 'Swiggy Biryani' or 'Goa Trip'")
    amount_inr: float = Field(description="Exact numeric value in Indian Rupees (INR). Convert lakhs (100000), crores (10000000), and 'bucks' (treated as INR).")
    category: str = Field(description="Must be one of: EXPENSE, SAVINGS, TRIP")
    sub_category: str = Field(description="Specific tag like Food, UPI, Rent, Travel, SIP, Shopping")
    xp_earned: int = Field(description="Gamification XP awarded (10 for expense logging, 50 for savings/trip deposits)")


class SalaryAllocation(BaseModel):
    needs_expenses_inr: float = Field(description="Recommended monthly living expenses in INR")
    savings_investments_inr: float = Field(description="Recommended SIP/PPF/FD savings in INR")
    trip_lifestyle_inr: float = Field(description="Recommended travel & leisure fund in INR")
    advice: str = Field(description="Short, encouraging financial tip tailored to Indian tax/investment context (e.g., 80C, UPI habits)")


def parse_voice_command_inr(transcript: str) -> str:
    prompt = f"""
    You are an Indian personal finance assistant. Parse this voice command into a structured transaction.
    Note: In Indian English, 'bucks' means Rupees (₹), '1 lakh' = 100,000, '1 crore' = 10,000,000, 'k' = 1,000.
    Voice Transcript: "{transcript}"
    """
    response = client.models.generate_content(
        model="gemini-2.5-flash",
        contents=prompt,
        config=types.GenerateContentConfig(
            response_mime_type="application/json",
            response_schema=ParsedExpense,
            temperature=0.1,
        ),
    )
    return response.text


def analyze_salary_inr(salary: float) -> str:
    prompt = f"""
    Analyze a monthly take-home salary of ₹{salary:,.2f} INR for an individual living in India.
    Provide a smart, realistic allocation across Expenses (50%), Savings/SIPs (30%), and Trip/Lifestyle Fund (20%),
    adjusted sensibly if the salary is very high or entry-level.
    """
    response = client.models.generate_content(
        model="gemini-2.5-flash",
        contents=prompt,
        config=types.GenerateContentConfig(
            response_mime_type="application/json",
            response_schema=SalaryAllocation,
            temperature=0.3,
        ),
    )
    return response.text
