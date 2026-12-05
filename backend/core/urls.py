from django.contrib import admin
from django.urls import path
from finance import views

urlpatterns = [
    path("admin/", admin.site.urls),

    path(
        "api/voice-expense/",
        views.voice_expense_view,
        name="voice_expense"
    ),

    path(
        "api/analyze-salary/",
        views.salary_planner_view,
        name="analyze_salary"
    ),

    path(
        "api/subscription-alerts/",
        views.subscription_alerts_view,
        name="subscription_alerts"
    ),

    path(
        "api/malayalam-voice/",
        views.malayalam_voice_assistant,
        name="malayalam_voice"
    ),
]