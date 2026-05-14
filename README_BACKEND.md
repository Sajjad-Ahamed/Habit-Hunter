# Habit Hunter Backend Setup

This repository now includes a small Python backend that validates quest text before adding it to the habit tracker.

## What it does
- exposes `POST /validate`
- checks quest text for:
  - non-empty content
  - minimum length
  - alphabetic characters
  - meaningful wording
- returns normalized text and validation feedback

## Setup
1. Open a terminal in `c:\Users\S_Ahamed\Desktop\Habit_Hunter`
2. Create a virtual environment (optional but recommended):
   - `python -m venv venv`
   - `venv\Scripts\activate`
3. Install dependencies:
   - `python -m pip install -r requirements.txt`
4. Start the backend:
   - `python backend.py`
5. Open `habit_hunter.html` in your browser and add quests.

## Backend endpoint
- `POST http://127.0.0.1:5000/validate`
- Request body:
  ```json
  { "quest": "Read a book" }
  ```
- Response body:
  ```json
  {
    "valid": true,
    "message": "Quest looks good.",
    "normalized": "Read a book"
  }
  ```

## Notes
- The front-end now attempts to validate with this backend.
- If the backend is unavailable, the app still uses the local validation rules and will continue working.
- AI validation is optional and controlled by environment variables.

## AI provider configuration
Set these environment variables to enable AI validation, or use a `.env` file.

### Option 1: Use `.env`
1. Copy `.env.example` to `.env`
2. Replace the placeholder values with your real key

Example `.env` contents:
```text
AI_VALIDATE=true
AI_PROVIDER=openai
OPENAI_API_KEY=sk-REPLACE_WITH_YOUR_KEY
# If you want Gemini instead, use:
# AI_PROVIDER=gemini
# GOOGLE_API_KEY=YOUR_GOOGLE_KEY
# AI_MODEL=gemini-text-1
```

### Option 2: Set env vars manually
- `AI_VALIDATE=true`
- `AI_PROVIDER=gemini` or `AI_PROVIDER=openai`
- `GOOGLE_API_KEY=your_google_api_key` for Gemini
- `OPENAI_API_KEY=your_openai_api_key` for OpenAI
- `AI_MODEL=gemini-text-1` or another supported model name
- `OPENAI_API_BASE=https://api.openai.com/v1` (optional)

Example (PowerShell):
```powershell
$env:AI_VALIDATE='true'
$env:AI_PROVIDER='gemini'
$env:GOOGLE_API_KEY='your-key'
py backend.py
```

## Next step for AI integration
The backend already supports AI-powered validation for Gemini and OpenAI, with secure key handling on the server.
