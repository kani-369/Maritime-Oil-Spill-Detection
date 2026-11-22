"""Turnkey Local Desktop Launcher for macOS (MacBook).

1. Builds the React + Tailwind + MapLibre UI (if needed).
2. Starts the FastAPI backend serving both API & Web UI on http://127.0.0.1:8000.
3. Automatically opens the application in your default Mac browser!

Usage:
    python launch_app.py
"""

import os
import sys
import time
import subprocess
import webbrowser
import threading

ROOT_DIR = os.path.dirname(os.path.abspath(__file__))
FRONTEND_DIR = os.path.join(ROOT_DIR, "frontend")
FRONTEND_DIST = os.path.join(FRONTEND_DIR, "dist")


def build_frontend_if_needed(force_rebuild: bool = False):
    """Ensure React frontend is built into static assets for local serving."""
    index_file = os.path.join(FRONTEND_DIST, "index.html")
    src_modified = False
    if os.path.isfile(index_file):
        dist_mtime = os.path.getmtime(index_file)
        for root, _, files in os.walk(os.path.join(FRONTEND_DIR, "src")):
            for f in files:
                if os.path.getmtime(os.path.join(root, f)) > dist_mtime:
                    src_modified = True
                    break

    if force_rebuild or not os.path.isfile(index_file) or src_modified:
        print("📦 Compiling React + Tailwind + MapLibre UI for local Mac...")
        subprocess.run(["npm", "run", "build"], cwd=FRONTEND_DIR, check=True)
        print("✅ Frontend build completed successfully!")
    else:
        print("✅ Pre-built frontend ready in frontend/dist.")
    return True


def main():
    force_rebuild = "--rebuild" in sys.argv
    port = int(os.environ.get("PORT", 8000))
    host = "127.0.0.1"
    app_url = f"http://{host}:{port}"

    print("=" * 65)
    print("🌊 MambaMPD Maritime Oil Spill Geospatial System (macOS)")
    print("=" * 65)

    # 1. Compile UI
    build_frontend_if_needed(force_rebuild=force_rebuild)

    # 2. Launch Local Server
    print(f"\n🚀 Starting local server at {app_url}...")
    print("👉 Press Ctrl+C in terminal to stop the application anytime.\n")

    # 3. Automatically open default Mac browser (Safari / Chrome)
    def open_browser():
        time.sleep(1.2)
        print(f"🌐 Opening {app_url} in your browser...")
        webbrowser.open(app_url)

    threading.Thread(target=open_browser, daemon=True).start()

    # 4. Run uvicorn server in foreground
    try:
        import uvicorn
        uvicorn.run("server.main:app", host=host, port=port, reload=False, log_level="info")
    except ImportError:
        subprocess.run([sys.executable, "-m", "uvicorn", "server.main:app", "--host", host, "--port", str(port)])


if __name__ == "__main__":
    main()
