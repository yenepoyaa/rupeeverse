from django.db import models


class UserProfile(models.Model):
    name = models.CharField(max_length=100, default="Aarav")
    monthly_salary = models.DecimalField(max_digits=14, decimal_places=2, default=0)
    xp_points = models.IntegerField(default=100)
    streak_days = models.IntegerField(default=1)
    level = models.IntegerField(default=1)


class Transaction(models.Model):
    CATEGORY_CHOICES = [
        ("EXPENSE", "Expense"),
        ("SAVINGS", "Savings"),
        ("TRIP", "Trip Fund"),
    ]
    title = models.CharField(max_length=200)
    amount = models.DecimalField(max_digits=14, decimal_places=2)
    category = models.CharField(max_length=20, choices=CATEGORY_CHOICES, default="EXPENSE")
    sub_category = models.CharField(max_length=50, default="General")
    created_at = models.DateTimeField(auto_now_add=True)


class Subscription(models.Model):
    name = models.CharField(max_length=100)
    amount = models.DecimalField(max_digits=10, decimal_places=2)
    billing_date = models.DateField()
    is_active = models.BooleanField(default=True)
    
class Habit(models.Model):
    name = models.CharField(max_length=200)
    streak = models.IntegerField(default=0)
    done_today = models.BooleanField(default=False)

class TodoItem(models.Model):
    task = models.CharField(max_length=250)
    priority = models.CharField(max_length=20, default="Normal")
    done = models.BooleanField(default=False)