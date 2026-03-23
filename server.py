from flask import Flask, request, jsonify
from flask_cors import CORS
import mysql.connector
import requests
import os
from groq import Groq
from dotenv import load_dotenv
from pathlib import Path

# --------------------------
# Load .env properly
# --------------------------
env_path = Path('.') / '.env'
load_dotenv(dotenv_path=env_path)

# --------------------------
# Flask Setup
# --------------------------
app = Flask(__name__)
CORS(app)
#chages done to add it on git properly.
# --------------------------
# Environment Variables
# --------------------------
MYSQL_HOST = os.getenv("MYSQL_HOST", "localhost")
MYSQL_USER = os.getenv("MYSQL_USER", "root")
MYSQL_PASSWORD = os.getenv("MYSQL_PASSWORD")
MYSQL_DATABASE = os.getenv("MYSQL_DATABASE", "codefixer_ai")

GROQ_API_KEY = os.getenv("GROQ_API_KEY")
RAPID_API_KEY = os.getenv("RAPIDAPI_KEY")

# Debug prints (IMPORTANT)
print("Groq Key:", GROQ_API_KEY)
print("RapidAPI Key:", RAPID_API_KEY)

# --------------------------
# Validate ENV
# --------------------------
if not GROQ_API_KEY:
    raise ValueError("❌ GROQ_API_KEY not found")

if not RAPID_API_KEY:
    raise ValueError("❌ RAPIDAPI_KEY not found")

# --------------------------
# Database Connection
# --------------------------
try:
    db = mysql.connector.connect(
        host=MYSQL_HOST,
        user=MYSQL_USER,
        password=MYSQL_PASSWORD,
        database=MYSQL_DATABASE,
        auth_plugin="mysql_native_password"
    )
    cursor = db.cursor(buffered=True)
    print("✅ Connected to MySQL")
except Exception as e:
    print("❌ DB Error:", e)
    db = None
    cursor = None

# --------------------------
# Groq Setup
# --------------------------
groq = Groq(api_key=GROQ_API_KEY)

# --------------------------
# Judge0 Setup
# --------------------------
JUDGE0_URL = "https://judge0-ce.p.rapidapi.com/submissions?base64_encoded=false&wait=true"

HEADERS = {
    "X-RapidAPI-Key": RAPID_API_KEY,
    "X-RapidAPI-Host": "judge0-ce.p.rapidapi.com",
    "Content-Type": "application/json"
}

LANG_MAP = {
    "javascript": 63,
    "python": 71,
    "java": 62,
    "cpp": 54,
    "csharp": 51
}

# --------------------------
# Home Route
# --------------------------
@app.route("/")
def home():
    return "✅ CodeFixer AI Backend Running!"

# --------------------------
# TEST AI ROUTE (VERY IMPORTANT)
# --------------------------
@app.route("/test-ai")
def test_ai():
    try:
        chat = groq.chat.completions.create(
            model="llama3-70b-8192",
            messages=[
                {"role": "user", "content": "Say hello in one line"}
            ]
        )
        return chat.choices[0].message.content
    except Exception as e:
        print("Groq Test Error:", e)
        return str(e)

# --------------------------
# Run Code
# --------------------------
@app.route("/run", methods=["POST"])
def run_code():
    try:
        data = request.get_json() or {}
        language = data.get("language")
        code = data.get("code")

        if not language or not code:
            return jsonify({"error": "language and code required"}), 400

        lang_id = LANG_MAP.get(language)
        if not lang_id:
            return jsonify({"error": "Unsupported language"}), 400

        payload = {
            "source_code": code,
            "language_id": lang_id
        }

        response = requests.post(JUDGE0_URL, headers=HEADERS, json=payload)
        response.raise_for_status()

        token = response.json().get("token")

        result_url = f"https://judge0-ce.p.rapidapi.com/submissions/{token}?base64_encoded=false"
        result = requests.get(result_url, headers=HEADERS).json()

        output = (
            result.get("stdout")
            or result.get("stderr")
            or result.get("compile_output")
            or ""
        )

        # Save to DB
        if db and cursor:
            cursor.execute(
                "INSERT INTO CodeSessions (language, code, output) VALUES (%s, %s, %s)",
                (language, code, output)
            )
            db.commit()

        return jsonify({
            "output": output,
            "error": result.get("stderr") or result.get("compile_output") or "",
            "status": result.get("status", {}).get("description", "Unknown")
        })

    except Exception as e:
        print("Run Error:", e)
        return jsonify({
            "error": "Run failed",
            "details": str(e)
        }), 500

# --------------------------
# AI ANALYZE (FIXED VERSION)
# --------------------------
@app.route("/ai-analyze", methods=["POST"])
def ai_analyze():
    try:
        data = request.get_json() or {}
        code = data.get("code", "")
        language = data.get("language", "")
        error_msg = data.get("error", "")

        prompt = f"""
Analyze this {language} code and explain the issue clearly:

{code}

Error: {error_msg}
"""

        chat = groq.chat.completions.create(
            model="llama3-70b-8192",
            messages=[
                {"role": "user", "content": prompt}
            ]
        )

        ai_text = chat.choices[0].message.content if chat.choices else "No response"

        # Save AI log
        if db and cursor:
            cursor.execute(
                "INSERT INTO AIErrorLogs (error_message, suggestion) VALUES (%s, %s)",
                (error_msg, ai_text)
            )
            db.commit()

        return jsonify({"response": ai_text})

    except Exception as e:
        print("Groq Error:", e)
        return jsonify({
            "error": "AI analysis failed",
            "details": str(e)
        }), 500

# --------------------------
# Run Server
# --------------------------
if __name__ == "__main__":
    print("🚀 Running on http://localhost:5000")
    app.run(host="0.0.0.0", port=5000, debug=True)