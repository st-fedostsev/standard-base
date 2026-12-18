"""Run Playwright against a disposable local backend/DB. Requires backend dependencies."""
import os
import secrets
import socket
import subprocess
import sys
import tempfile
import time
from pathlib import Path
from urllib.request import urlopen

frontend = Path(__file__).resolve().parents[3]
backend = frontend.parent / "backend" / "src"

def available(port):
    with socket.socket() as sock:
        return sock.connect_ex(("127.0.0.1", port)) != 0

def ready(url, process):
    deadline = time.monotonic() + 30
    while time.monotonic() < deadline:
        if process.poll() is not None:
            raise RuntimeError("Local server stopped during startup")
        try:
            with urlopen(url, timeout=1):
                return
        except OSError:
            time.sleep(0.3)
    raise RuntimeError("Local server did not start: " + url)

def main():
    if not all(available(port) for port in (8000, 5173)):
        sys.exit("Ports 8000/5173 must be free. Stop other local servers first.")
    with tempfile.TemporaryDirectory(prefix="bsp-playwright-") as folder:
        root = Path(folder)
        log_path = root / "dev-notifications.log"
        password = secrets.token_urlsafe(20) + "A!"
        env = {
            **os.environ,
            "db_connection_string": f"sqlite:///{(root / 'test.db').as_posix()}",
            "jwt_secret": secrets.token_hex(32),
            "jwt_algorithm": "HS256",
            "smtp_server": "localhost",
            "smtp_port": "2525",
            "smtp_email": "fixture@example.test",
            "smtp_password": "unused",
            "admin_email": "playwright-fixture@example.test",
            "admin_password": password,
            "environment": "DEV",
            "domain": "127.0.0.1:5173",
            "invite_uri": "accept-invite",
            "cookie_secure": "false",
            "PYTHONUNBUFFERED": "1",
            "PYTHONIOENCODING": "utf-8",
            "VITE_API_URL": "/api",
            "CI": "true",
            "PW_ISOLATED_DEV_LOG": str(log_path),
            "PW_ISOLATED_PASSWORD": password,
        }
        processes = []
        with log_path.open("w", encoding="utf-8") as backend_log, (root / "vite.log").open("w", encoding="utf-8") as vite_log:
            try:
                server = subprocess.Popen([sys.executable, "-m", "uvicorn", "main:app", "--host", "127.0.0.1", "--port", "8000"], cwd=backend, env=env, stdout=backend_log, stderr=subprocess.STDOUT)
                processes.append(server)
                ready("http://127.0.0.1:8000/docs", server)
                vite = subprocess.Popen(["node", "node_modules/vite/bin/vite.js", "--host", "127.0.0.1", "--port", "5173", "--strictPort"], cwd=frontend, env=env, stdout=vite_log, stderr=subprocess.STDOUT)
                processes.append(vite)
                ready("http://127.0.0.1:5173", vite)
                return subprocess.call(["node", "node_modules/@playwright/test/cli.js", "test", "--config", "playwright.live.config.ts", *sys.argv[1:]], cwd=frontend, env=env)
            finally:
                for process in reversed(processes):
                    if process.poll() is None:
                        process.terminate()
                    try:
                        process.wait(timeout=10)
                    except subprocess.TimeoutExpired:
                        process.kill()
                        process.wait()

if __name__ == "__main__":
    sys.exit(main())
