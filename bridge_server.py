import os
import sys
import io
import time
import base64
import traceback
import tempfile
import subprocess

# Force UTF-8
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8', errors='replace')

# ── Auto-install dependencies ──────────────────────────────────────────────────
def install_deps():
    required = {
        'flask': 'flask', 
        'flask_cors': 'flask-cors', 
        'selenium': 'selenium', 
        'setuptools': 'setuptools',
        'undetected_chromedriver': 'undetected-chromedriver'
    }
    missing = []
    for module, package in required.items():
        try:
            __import__(module)
        except ImportError:
            missing.append(package)
    if missing:
        print(f"[INFO] Installing: {', '.join(missing)}")
        subprocess.check_call([sys.executable, "-m", "pip", "install"] + missing)
    print("[OK] All Python dependencies present.")

install_deps()

from flask import Flask, request, jsonify
from flask_cors import CORS
from selenium import webdriver
from selenium.webdriver.chrome.options import Options
from selenium.webdriver.common.by import By
from selenium.webdriver.common.keys import Keys
from selenium.webdriver.common.action_chains import ActionChains
import undetected_chromedriver as uc

app = Flask(__name__)
CORS(app)

@app.errorhandler(Exception)
def handle_exception(e):
    """Log the error and return JSON."""
    print("\n" + "!" * 60)
    print("  INTERNAL SERVER ERROR")
    traceback.print_exc()
    print("!" * 60 + "\n")
    return jsonify({"error": str(e), "traceback": traceback.format_exc()}), 500

# ── Config ─────────────────────────────────────────────────────────────────────
PROJ_DIR        = os.path.dirname(os.path.abspath(__file__))
TEMP_IMAGE_PATH = os.path.join(tempfile.gettempdir(), "fib_temp_food_image.jpg")

# Dedicated profile — NOT a copy of user's Chrome. User logs in once, saved forever.
GEMINI_PROFILE  = r"C:\FIB_Gemini_V1"
FIRST_RUN_FLAG  = os.path.join(GEMINI_PROFILE, ".fib_gemini_logged_in")

# ── Global state ───────────────────────────────────────────────────────────────
_driver = None


def is_first_run():
    """Check if user has logged into Gemini in this profile before."""
    return not os.path.exists(FIRST_RUN_FLAG)


def mark_logged_in():
    """Mark that the user has successfully logged in."""
    os.makedirs(GEMINI_PROFILE, exist_ok=True)
    with open(FIRST_RUN_FLAG, 'w') as f:
        f.write("logged_in")



def start_browser():
    """Launch Chrome via undetected-chromedriver with the dedicated FIB Gemini profile."""
    global _driver

    # If driver is alive, reuse it
    if _driver is not None:
        try:
            _ = _driver.title
            return True
        except Exception:
            _driver = None

    first_run = is_first_run()

    print("[INFO] Launching Undetected Chrome...")
    if first_run:
        print("[INFO] FIRST RUN: Chrome will open visible for Google/Gemini login.")
    else:
        print("[INFO] Session found. Chrome will open and minimize.")

    options = uc.ChromeOptions()
    options.add_argument(f"--user-data-dir={GEMINI_PROFILE}")
    options.add_argument("--no-first-run")
    options.add_argument("--no-default-browser-check")
    options.add_argument("--disable-extensions")
    options.add_argument("--disable-popup-blocking")
    options.add_argument("--window-size=1280,720")

    try:
        _driver = uc.Chrome(options=options, use_subprocess=True)
        print("[OK] Undetected Chrome started.")

        # Navigate to Gemini
        print("[INFO] Opening Gemini...")
        _driver.get("https://gemini.google.com/app")
        time.sleep(6)

        url = _driver.current_url.lower()
        needs_login = ("accounts.google.com" in url or "login" in url)

        if needs_login or first_run:
            print("\n" + "!" * 50)
            print("  ACTION REQUIRED: PLEASE LOG IN TO GEMINI")
            print("  The Chrome window is now visible.")
            print("!" * 50 + "\n")
            
            try:
                _driver.maximize_window()
                _driver.set_window_position(0, 0)
            except:
                pass

            # Wait for login (up to 5 minutes)
            for i in range(300):
                time.sleep(1)
                try:
                    cur = _driver.current_url.lower()
                    # If we are on the main app page and not a login page
                    if "gemini.google.com/app" in cur and "accounts.google.com" not in cur:
                        # Extra check: wait for the prompt area to exist
                        if _driver.find_elements(By.CSS_SELECTOR, "div.ql-editor"):
                            print("[OK] Gemini Dashboard detected!")
                            mark_logged_in()
                            print("[INFO] Minimizing Chrome in 5 seconds...")
                            time.sleep(5)
                            try:
                                _driver.minimize_window()
                            except:
                                pass
                            return True
                except Exception:
                    pass
                if i % 30 == 29:
                    print(f"  ...waiting for login ({i+1}s). Please finish login in the Chrome window.")

            print("[ERROR] Login timeout after 5 minutes.")
            return False
        else:
            print(f"[OK] Already logged into Gemini!")
            mark_logged_in()
            try:
                _driver.minimize_window()
            except:
                pass
            return True

    except Exception as e:
        print(f"[ERROR] Chrome launch failed: {e}")
        traceback.print_exc()
        _driver = None
        return False


def ensure_ready():
    """Make sure Chrome + Gemini are ready. Reconnect if needed."""
    global _driver

    if _driver is None:
        return start_browser()

    try:
        url = _driver.current_url
        if "gemini.google.com/app" not in url:
            _driver.get("https://gemini.google.com/app")
            time.sleep(3)
        return True
    except Exception:
        _driver = None
        return start_browser()


# ═══════════════════════════════════════════════════════════════════════════════
#  FLASK ROUTES
# ═══════════════════════════════════════════════════════════════════════════════

@app.route('/show')
def show_browser():
    """Bring the hidden Chrome window to the front."""
    global _driver
    if not _driver:
        return jsonify({"error": "Browser not started"}), 400
    try:
        _driver.maximize_window()
        _driver.set_window_position(0, 0)
        return jsonify({"status": "ok", "message": "Chrome window shown"})
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/health')
def health():
    global _driver
    status = "starting"
    ok = False
    err = None
    
    try:
        if _driver:
            # Check if driver is still responsive
            try:
                _ = _driver.current_url
                ok = True
                status = "ok"
            except Exception as e:
                print(f"[INFO] Driver lost connection: {e}. Attempting auto-recovery...")
                _driver = None
                if start_browser():
                    ok = True
                    status = "ok"
                else:
                    err = "Auto-recovery failed"
                    status = "error"
        else:
            # Not started yet, try to start
            if start_browser():
                ok = True
                status = "ok"
            else:
                status = "starting"
    except Exception as e:
        err = str(e)
        status = "error"
            
    response = jsonify({
        "status": status,
        "browser_connected": ok,
        "error": err,
        "message": "Ready" if ok else f"Issue: {err}" if err else "Starting browser..."
    })
    response.headers['Cache-Control'] = 'no-store, no-cache, must-revalidate, post-check=0, pre-check=0, max-age=0'
    return response


@app.route('/')
@app.route('/status')
def index():
    ok = False
    url = "N/A"
    try:
        if _driver:
            url = _driver.current_url
            ok = True
    except Exception:
        pass
    c = "green" if ok else "red"
    s = f"CONNECTED - {url}" if ok else "NOT CONNECTED"
    return f"""<html><body style="font-family:sans-serif;text-align:center;
    padding:50px;background:#111;color:#eee">
    <h1>Food Bridge Server (Gemini)</h1>
    <p style="color:{c};font-size:1.3em">{s}</p>
    <a href="/status" style="color:#aaa">Refresh</a>
    </body></html>"""


@app.route('/recognize', methods=['POST'])
def recognize():
    global _driver

    print("\n" + "=" * 50)
    print("  NEW RECOGNITION REQUEST (GEMINI)")
    print("=" * 50)

    # 1. Save image
    data = request.json
    if not data or 'image' not in data:
        return jsonify({"error": "No image data"}), 400

    with open(TEMP_IMAGE_PATH, 'wb') as f:
        f.write(base64.b64decode(data['image']))
    abs_path = os.path.abspath(TEMP_IMAGE_PATH)
    print(f"[OK] Image saved: {abs_path}")

    # 2. Ensure browser is ready
    if not ensure_ready():
        return jsonify({"error": "Chrome/Gemini not ready. Check Bridge Server window."}), 500

    # 3. Start new chat
    print("[STEP] Starting new conversation...")
    try:
        _driver.get("https://gemini.google.com/app")
        time.sleep(3)
    except Exception:
        pass

    # 4. Count existing response containers
    try:
        existing = len(_driver.find_elements(By.CSS_SELECTOR, "model-response, .model-response-text, .response-container, .message-content"))
    except Exception:
        existing = 0

    # 5. Upload image
    print("[STEP] Uploading image...")
    try:
        file_inputs = _driver.find_elements(By.CSS_SELECTOR, 'input[type="file"]')
        if not file_inputs:
            # Try to click the upload button first
            upload_btns = _driver.find_elements(By.CSS_SELECTOR, "button[aria-label*='upload']")
            if upload_btns:
                upload_btns[0].click()
                time.sleep(1)
                file_inputs = _driver.find_elements(By.CSS_SELECTOR, 'input[type="file"]')
        
        if not file_inputs:
            return jsonify({"error": "No file input found on Gemini page"}), 500
        
        file_inputs[0].send_keys(abs_path)
        print("[OK] Image uploaded")
    except Exception as e:
        return jsonify({"error": f"Upload failed: {e}"}), 500

    print("[STEP] Waiting for upload to process (5s)...")
    time.sleep(5)

    # 6. Type prompt
    PROMPT = "What food is in this image? Answer with ONLY the food name, nothing else. One or two words maximum."
    print(f"[STEP] Typing: {PROMPT}")
    typed = False
    for sel in ["div.ql-editor", "div[contenteditable='true']", "rich-textarea div[contenteditable='true']", "textarea", ".text-input-area"]:
        try:
            els = _driver.find_elements(By.CSS_SELECTOR, sel)
            for el in els:
                if el.is_displayed():
                    el.click()
                    time.sleep(0.3)
                    el.send_keys(PROMPT)
                    typed = True
                    print(f"[OK] Typed via {sel}")
                    break
        except Exception:
            continue
        if typed:
            break

    if not typed:
        return jsonify({"error": "Could not type into Gemini prompt"}), 500

    time.sleep(0.5)

    # 7. Submit
    print("[STEP] Submitting...")
    sent = False
    for sel in ["button.send-button", "button[aria-label*='Send']", "button[aria-label*='send']", "button[data-at='send']", ".send-button-container button"]:
        try:
            btns = _driver.find_elements(By.CSS_SELECTOR, sel)
            for b in btns:
                if b.is_displayed() and b.is_enabled():
                    b.click()
                    sent = True
                    break
        except Exception:
            continue
        if sent:
            break
    if not sent:
        ActionChains(_driver).send_keys(Keys.RETURN).perform()
    print("[OK] Submitted")

    # 8. Wait for response
    print("[STEP] Waiting for response (up to 60s)...")
    deadline = time.time() + 60
    while time.time() < deadline:
        time.sleep(2)
        try:
            # Try multiple selectors for response messages
            msgs = []
            for sel in ["model-response", ".model-response-text", ".response-container", ".message-content", ".markdown"]:
                msgs = _driver.find_elements(By.CSS_SELECTOR, sel)
                if len(msgs) > existing:
                    break
            
            if len(msgs) > existing:
                # Check if still generating
                stops = _driver.find_elements(By.CSS_SELECTOR, "button[aria-label*='Stop']") + \
                        _driver.find_elements(By.CSS_SELECTOR, "mat-icon[data-mat-icon-name='stop_circle']")
                if not stops or not any(s.is_displayed() for s in stops):
                    raw_text = msgs[-1].text.strip()
                    # Take the first meaningful line
                    result = raw_text.split('\n')[0].strip()
                    # Clean up common prefixes like "Answer:" or "Food:"
                    for prefix in ["Answer:", "Food:", "The food is", "This is", "It's", "It is"]:
                        if result.lower().startswith(prefix.lower()):
                            result = result[len(prefix):].strip().strip('.')
                    # Remove trailing periods
                    result = result.strip('.')
                    
                    print(f"[SUCCESS] Gemini said: {result!r}")
                    return jsonify({
                        "label": result,
                        "confidence": 0.99,
                        "source": "Gemini (Automated)"
                    })
        except Exception as e:
            print(f"[WARN] Poll error: {e}")

    return jsonify({"error": "Gemini timed out after 60s"}), 500


# ═══════════════════════════════════════════════════════════════════════════════

if __name__ == '__main__':
    print("=" * 50)
    print("  Food Bridge Server (Gemini)")
    print("=" * 50)
    print()

    # Launch browser
    print("[1/2] Launching Chrome + Gemini...")
    if start_browser():
        print("[OK] Ready!\n")
    else:
        print("[WARN] Browser issues. Will retry on first request.\n")

    # Start server
    print("[2/2] Starting Flask on port 5888...")
    print()
    print("  Bridge: http://localhost:5888")
    print("  Status: http://localhost:5888/status")
    print()
    app.run(host='0.0.0.0', port=5888, debug=False)
