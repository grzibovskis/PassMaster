import webview
import json
import os
import sys
import re
import glob
import time
import threading
import ctypes
import platform

def resource_path(relative):
    """Get absolute path (works for dev + exe)"""
    if hasattr(sys, "_MEIPASS"):
        return os.path.join(sys._MEIPASS, relative)
    return os.path.join(os.path.abspath("."), relative)

APP_DIR = os.path.dirname(sys.executable if getattr(sys, "frozen", False) else __file__)
CONFIG_FILE = os.path.join(APP_DIR, "config.json")

DEFAULT_CONFIG = {
    "theme": "dark",
    "files": [
        {
            "title": "📊 Open Market file",
            "path": "C:/Users/Verners/Desktop/market.xlsm"
        },
        {
            "title": "📁 Open File",
            "path": "C:/Users/Verners/Desktop"
        }
    ],
    "cards": []
}

# HTML for loading screen
LOADING_HTML = '''
<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <style>
        body {
            margin: 0;
            padding: 0;
            background: linear-gradient(135deg, #0f1220 0%, #1b1f4a 100%);
            height: 100vh;
            display: flex;
            align-items: center;
            justify-content: center;
            font-family: 'Segoe UI', sans-serif;
            overflow: hidden;
        }
        
        .loader-container {
            text-align: center;
            animation: fadeIn 0.5s ease-out;
        }
        
        .spinner {
            width: 100px;
            height: 100px;
            margin: 0 auto 30px;
            position: relative;
        }
        
        .spinner::before {
            content: '';
            position: absolute;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            border: 4px solid transparent;
            border-top-color: #7c7cff;
            border-radius: 50%;
            animation: spin 1.5s linear infinite;
        }
        
        .spinner::after {
            content: '';
            position: absolute;
            top: 8px;
            left: 8px;
            width: calc(100% - 16px);
            height: calc(100% - 16px);
            border: 3px solid transparent;
            border-bottom-color: #b9c0ff;
            border-radius: 50%;
            animation: spinReverse 2s linear infinite;
        }
        
        .lock-icon {
            position: absolute;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%);
            font-size: 40px;
            animation: pulse 2s infinite;
        }
        
        @keyframes spin {
            0% { transform: rotate(0deg); }
            100% { transform: rotate(360deg); }
        }
        
        @keyframes spinReverse {
            0% { transform: rotate(0deg); }
            100% { transform: rotate(-360deg); }
        }
        
        @keyframes pulse {
            0%, 100% { transform: translate(-50%, -50%) scale(1); opacity: 0.8; }
            50% { transform: translate(-50%, -50%) scale(1.1); opacity: 1; }
        }
        
        @keyframes fadeIn {
            from { opacity: 0; transform: translateY(20px); }
            to { opacity: 1; transform: translateY(0); }
        }
        
        h1 {
            font-size: 36px;
            margin-bottom: 10px;
            background: linear-gradient(90deg, #7c7cff, #b9c0ff);
            -webkit-background-clip: text;
            -webkit-text-fill-color: transparent;
            background-clip: text;
        }
        
        p {
            color: #b9c0ff;
            font-size: 16px;
            margin-top: 0;
        }
    </style>
</head>
<body>
    <div class="loader-container">
        <div class="spinner">
            <div class="lock-icon">🔐</div>
        </div>
        <h1>PassMaster</h1>
        <p>Loading your secure vault...</p>
    </div>
</body>
</html>
'''

class Api:
    def load_config(self):
        if not os.path.exists(CONFIG_FILE):
            self.save_config(DEFAULT_CONFIG)
            return DEFAULT_CONFIG

        with open(CONFIG_FILE, "r", encoding="utf-8") as f:
            return json.load(f)

    def save_config(self, config):
        with open(CONFIG_FILE, "w", encoding="utf-8") as f:
            json.dump(config, f, indent=2)
        return True

    def open_path(self, path, ignore_numbers=False):
        # Normal behavior
        if not ignore_numbers:
            if os.path.exists(path):
                try:
                    os.startfile(path)
                    return "opened"
                except Exception as e:
                    return f"error: {e}"

                return "opened"
            return "not found"

        # --- Ignore numbers logic ---
        folder = os.path.dirname(path)
        filename = os.path.basename(path)

        name, ext = os.path.splitext(filename)

        # Remove trailing numbers
        base = re.sub(r"\d+$", "", name)

        # Build wildcard pattern
        pattern = os.path.join(folder, f"{base}*{ext}")

        matches = glob.glob(pattern)

        if matches:
            os.startfile(matches[0])
            return "opened (pattern match)"

        return "not found"

def bring_window_to_front(window):
    """Bring the window to the front on Windows"""
    if platform.system() == "Windows":
        try:
            # Get the window handle
            hwnd = window.hwnd if hasattr(window, 'hwnd') else None
            
            if hwnd:
                # Bring to front using Windows API
                ctypes.windll.user32.ShowWindow(hwnd, 9)  # SW_RESTORE = 9
                ctypes.windll.user32.SetForegroundWindow(hwnd)
                
                # Additional method for modern Windows
                ctypes.windll.user32.BringWindowToTop(hwnd)
                ctypes.windll.user32.SetWindowPos(hwnd, -1, 0, 0, 0, 0, 0x0001 | 0x0002)  # HWND_TOP and SWP_NOSIZE|SWP_NOMOVE
                
        except Exception as e:
            print(f"Could not bring window to front: {e}")

def main():
    # Create the window with loading screen
    window = webview.create_window(
        "PassMaster",
        html=LOADING_HTML,
        js_api=Api(),
        width=1200,
        height=900,
        resizable=True,
        min_size=(800, 600),
        confirm_close=True,
        text_select=False
    )
    
    def load_main_content():
        """Load the actual app content and bring window to front"""
        # Show loading screen for 2 seconds
        time.sleep(2)
        
        # Load the main app
        window.load_url(resource_path("index.html"))
        window.set_title("PassMaster - Secure Password Vault")
        
        # Ensure window is properly sized
        window.resize(1200, 900)
        
        # Small delay to ensure content is loaded
        time.sleep(0.5)
        
        # Bring window to front
        bring_window_to_front(window)
        
        # Additional focus attempt
        try:
            # Try to maximize then restore to ensure visibility
            window.maximize()
            time.sleep(0.1)
            window.restore()
        except:
            pass
    
    # Create a thread to handle the loading process
    def on_loaded():
        time.sleep(2)
        window.load_url(resource_path("index.html"))
        window.set_title("PassMaster - Secure Password Vault")
        bring_window_to_front(window)

    webview.start(on_loaded)

if __name__ == "__main__":
    main()