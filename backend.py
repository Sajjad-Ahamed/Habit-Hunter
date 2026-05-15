from flask import Flask, request, jsonify, render_template
from dotenv import load_dotenv
import os
import re
import json
import requests
import traceback

load_dotenv(override=True)

app = Flask(__name__)

AI_PROVIDER = os.getenv('AI_PROVIDER', '').strip().lower()
GOOGLE_API_KEY = os.getenv('GOOGLE_API_KEY')
AI_MODEL = os.getenv('AI_MODEL', 'gemini-1.5-flash').strip()
USE_AI_VALIDATION = False
if not AI_PROVIDER and GOOGLE_API_KEY:
    AI_PROVIDER = 'gemini'
if not AI_PROVIDER:
    AI_PROVIDER = 'gemini'
print(f'AI_PROVIDER={AI_PROVIDER}, AI_MODEL={AI_MODEL}, USE_AI_VALIDATION={USE_AI_VALIDATION}')

STOPWORDS = {
    'do', 'the', 'a', 'and', 'it', 'to', 'of', 'in', 'for', 'on', 'my', 'me',
    'your', 'this', 'that', 'is', 'are', 'be', 'at', 'by', 'with', 'as', 'an', 'or'
}


def normalize_quest(text: str) -> str:
    return re.sub(r"\s+", " ", text.strip())


def is_meaningful(text: str) -> bool:
    normalized = text.lower().strip()
    if len(normalized) < 4:
        return False
    if not re.search(r"[A-Za-z]", normalized):
        return False
    words = normalized.split(' ')
    return not all(word in STOPWORDS or len(word) <= 2 for word in words)


def parse_ai_response(content: str):
    try:
        payload = json.loads(content)
        return payload.get('valid', False), payload.get('message', ''), payload.get('normalized')
    except json.JSONDecodeError:
        return False, 'AI response was not valid JSON.', None


def build_ai_prompt(quest: str) -> str:
    return (
        'You are a habit coach. Evaluate whether the following quest is a meaningful daily habit. '
        'Respond only with a JSON object containing `valid` (true or false), `message`, and `normalized` text. '
        'Normalize the quest by trimming whitespace, capitalizing the first letter, and keeping the rest intact. '
        'If the quest is not meaningful, set `valid` to false and provide a short explanation in `message`. '
        'Reject vague or generic tasks like "do stuff", "be better", "stuff", or "fix things" because they are not actionable daily quests. '
        'If the quest is meaningful, set `valid` to true.'
        f'\n\nQuest: "{quest}"'
    )


def validate_with_gemini(quest: str):
    if not GOOGLE_API_KEY:
        return False, 'GOOGLE_API_KEY is required for Gemini validation.', None
    endpoints = [
        'https://generativelanguage.googleapis.com/v1/models/{model}:generate',
        'https://generativelanguage.googleapis.com/v1beta2/models/{model}:generate',
        'https://gemini.googleapis.com/v1/models/{model}:generate',
        'https://gemini.googleapis.com/v1beta2/models/{model}:generate'
    ]
    data = {
        'prompt': {'text': build_ai_prompt(quest)},
        'temperature': 0.2,
        'maxOutputTokens': 200,
    }
    headers = {
        'Content-Type': 'application/json',
        'x-goog-api-key': GOOGLE_API_KEY,
    }
    params = {'key': GOOGLE_API_KEY}

    def normalize_model_string(model_name: str) -> str:
        return model_name[len('models/'):] if model_name.startswith('models/') else model_name

    normalized_model = normalize_model_string(AI_MODEL)
    last_error = None
    for endpoint in endpoints:
        url = endpoint.format(model=normalized_model)
        response = requests.post(url, headers=headers, params=params, json=data, timeout=15)
        if response.status_code == 404:
            last_error = (response.status_code, response.text, url)
            continue
        if response.status_code != 200:
            error_text = response.text
            print('Gemini validation error:', response.status_code, error_text)
            return False, (
                f'Gemini API error: {response.status_code} - {error_text}. '
                f'Tried: {url}'
            ), None
        content = response.json().get('candidates', [{}])[0].get('content', '')
        return parse_ai_response(content), None

    if last_error:
        status, text, url = last_error
        print('Gemini validation error endpoint:', status, url, text)
        if status == 404:
            return False, (
                f'Gemini API error: {status} - endpoint not found for model {AI_MODEL}. '
                f'Tried: {url}. '
                'If you are using a Google API key, check that the model name and access are correct.'
            ), None
        return False, f'Gemini API error: {status} - {text}', None

    return False, 'Gemini validation failed with no usable endpoint.', None


def list_gemini_models():
    """Return the raw model list from the Gemini-style API for the configured key."""
    if not GOOGLE_API_KEY:
        return False, 'GOOGLE_API_KEY is required for Gemini model discovery.', None

    endpoints = [
        'https://generativelanguage.googleapis.com/v1/models',
        'https://generativelanguage.googleapis.com/v1beta2/models',
        'https://gemini.googleapis.com/v1/models',
        'https://gemini.googleapis.com/v1beta2/models',
    ]
    headers = {
        'Content-Type': 'application/json',
        'x-goog-api-key': GOOGLE_API_KEY,
    }
    params = {'key': GOOGLE_API_KEY}

    last_error = None
    for endpoint in endpoints:
        response = requests.get(endpoint, headers=headers, params=params, timeout=15)
        if response.status_code == 200:
            return True, response.json(), None
        if response.status_code == 404:
            last_error = (response.status_code, response.text, endpoint)
            continue
        return False, None, (response.status_code, response.text, endpoint)

    if last_error:
        status, text, url = last_error
        return False, None, (status, text, url)

    return False, None, ('unknown', 'No response from any Gemini model listing endpoint.', None)


def validate_with_ai(quest: str):
    if AI_PROVIDER == 'gemini':
        return validate_with_gemini(quest)
    return False, 'No AI provider configured. Set AI_PROVIDER=gemini.', None


def validate_quest(text: str):
    text = normalize_quest(text)
    if not text:
        return False, 'Quest text cannot be empty.', None
    if len(text) < 4:
        return False, 'Quest text is too short to be meaningful.', None
    if not re.search(r"[A-Za-z]", text):
        return False, 'Quest must contain letters.', None
    if not is_meaningful(text):
        return False, 'Please enter a meaningful quest, not a filler phrase.', None
    normalized = text[0].upper() + text[1:]
    if USE_AI_VALIDATION:
        ai_valid, ai_message, ai_normalized = validate_with_ai(normalized)
        if not ai_valid:
            return False, ai_message, None
        return True, ai_message or 'Quest looks good.', ai_normalized or normalized
    return True, 'Quest looks good.', normalized


@app.after_request
def add_cors_headers(response):
    response.headers['Access-Control-Allow-Origin'] = '*'
    response.headers['Access-Control-Allow-Headers'] = 'Content-Type'
    response.headers['Access-Control-Allow-Methods'] = 'GET, POST, OPTIONS'
    return response

@app.route('/')
def home():
    return render_template('habit_hunter.html')

@app.route('/health', methods=['GET'])
def health_check():
    return jsonify(status='ok')


@app.route('/config', methods=['GET'])
def config():
    return jsonify(provider=AI_PROVIDER, model=AI_MODEL, validation=USE_AI_VALIDATION)


@app.route('/debug_models', methods=['GET'])
def debug_models():
    success, data, error = list_gemini_models()
    if success:
        return jsonify(models=data)
    status, text, url = error
    return jsonify(error={
        'status': status,
        'message': text,
        'url': url
    }), 400


@app.route('/validate', methods=['POST'])
def validate():
    try:
        body = request.get_json(force=True, silent=True) or {}
        quest = body.get('quest', '')
        valid, message, normalized = validate_quest(quest)
        return jsonify(valid=valid, message=message, normalized=normalized)
    except Exception as exc:
        print('Validation endpoint error:', exc)
        traceback.print_exc()
        return jsonify(valid=False, message='Internal server error during validation.', normalized=None), 500


if __name__ == '__main__':
    app.run(host='127.0.0.1', port=5000, debug=True)
