# RupeeVerse AI — Indian Financial Tracker

Full-stack AI-powered financial tracker tailored for Indian users (INR / ₹, `en-IN` Lakhs & Crores formatting, voice expense tracking with Indian currency slang, salary allocation, subscription alerts, and gamification), featuring a Python Django + `google-genai` backend and a React + Three.js cartoon UI.

## Quick Start

### Backend
```bash
cd backend
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
pip install django djangorestframework django-cors-headers google-genai pydantic python-dotenv
python manage.py makemigrations
python manage.py migrate
python manage.py runserver
```

### Frontend
```bash
cd frontend
npm install
npm run dev
```
k