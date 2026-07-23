# server.py
"""
Gurgaon Real Estate Analytics & AI Platform Server Launcher.
Ensures data pipeline and ML models are generated, then launches Flask web server.
"""

import os
import sys
import subprocess
import webbrowser

DIRECTORY = os.path.dirname(os.path.abspath(__file__))
PORT = 5000

def run_server():
    print("==================================================")
    print("  GURUGRAM REAL ESTATE ANALYTICS & AI PLATFORM")
    print("==================================================")

    # 1. Check data JSON file
    json_path = os.path.join(DIRECTORY, 'dashboard_data.json')
    if not os.path.exists(json_path):
        print("[+] dashboard_data.json not found. Generating dataset with main.py...")
        try:
            subprocess.run([sys.executable, os.path.join(DIRECTORY, 'main.py')], check=True)
        except Exception as e:
            print(f"[!] Error running main.py: {e}")
            sys.exit(1)

    # 2. Check ML model files
    model_path = os.path.join(DIRECTORY, 'backend', 'models', 'random_forest.pkl')
    if not os.path.exists(model_path):
        print("[+] Machine Learning model not found. Training RandomForest model with train_models.py...")
        try:
            subprocess.run([sys.executable, os.path.join(DIRECTORY, 'train_models.py')], check=True)
        except Exception as e:
            print(f"[!] Error running train_models.py: {e}")

    # 3. Launch Flask server
    print(f"[*] Starting Gurgaon Real Estate Server at http://localhost:{PORT}")
    webbrowser.open(f"http://localhost:{PORT}")

    app_path = os.path.join(DIRECTORY, 'backend', 'app.py')
    try:
        subprocess.run([sys.executable, app_path], check=True)
    except KeyboardInterrupt:
        print("\nServer stopped.")
    except Exception as e:
        print(f"❌ Error running server: {e}")

if __name__ == '__main__':
    run_server()
