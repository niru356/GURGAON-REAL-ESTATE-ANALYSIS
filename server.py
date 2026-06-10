import http.server
import socketserver
import webbrowser
import os
import subprocess
import sys

PORT = 8000
DIRECTORY = os.path.dirname(os.path.abspath(__file__))

class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=DIRECTORY, **kwargs)

def run_server():
    # Check if data json exists, if not generate it
    json_path = os.path.join(DIRECTORY, 'dashboard_data.json')
    if not os.path.exists(json_path):
        print("dashboard_data.json not found. Generating data by running main.py...")
        try:
            subprocess.run([sys.executable, 'main.py'], check=True)
        except Exception as e:
            print(f"Error running main.py: {e}")
            sys.exit(1)
        
    # Start web server
    socketserver.TCPServer.allow_reuse_address = True
    try:
        with socketserver.TCPServer(("", PORT), Handler) as httpd:
            print(f"Serving Gurgaon Real Estate Dashboard at http://localhost:{PORT}")
            print("Press Ctrl+C to stop the server.")
            # Open in browser
            webbrowser.open(f"http://localhost:{PORT}")
            httpd.serve_forever()
    except Exception as e:
        print(f"Error starting server: {e}")

if __name__ == '__main__':
    run_server()
