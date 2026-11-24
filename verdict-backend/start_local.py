"""Run the built STOCK X app with the local Groq configuration."""

from pathlib import Path
import os
import shutil
import subprocess
import sys
import time
from uuid import uuid4

from dotenv import dotenv_values


def main() -> int:
    backend_dir = Path(__file__).resolve().parent
    project_dir = backend_dir.parent
    next_cli = project_dir / "node_modules" / "next" / "dist" / "bin" / "next"
    node = shutil.which("node")
    if not node or not next_cli.is_file():
        raise SystemExit("Install Node.js and the project's npm dependencies before starting STOCK X.")
    if not (project_dir / ".next" / "BUILD_ID").is_file():
        raise SystemExit("Run npm run build from the project directory before starting STOCK X.")

    groq_key = os.environ.get("GROQ_API_KEY") or dotenv_values(backend_dir / ".env").get("GROQ_API_KEY")
    if not groq_key:
        raise SystemExit("Set GROQ_API_KEY in verdict-backend/.env before starting local inference.")

    host = "127.0.0.1"
    backend_port = "8000"
    frontend_port = "3000"
    frontend_env = {
        **os.environ,
        "VERDICT_BACKEND_URL": f"http://{host}:{backend_port}",
        "STOCKX_LOCAL_GROQ_API_KEY": groq_key,
        "STOCKX_LOCAL_INSTANCE_ID": uuid4().hex,
    }
    creationflags = getattr(subprocess, "CREATE_NO_WINDOW", 0)
    processes = []
    try:
        processes.append(subprocess.Popen(
            [sys.executable, "-m", "uvicorn", "main:app", "--host", host, "--port", backend_port],
            cwd=backend_dir,
            creationflags=creationflags,
        ))
        processes.append(subprocess.Popen(
            [node, str(next_cli), "start", "-H", host, "-p", frontend_port],
            cwd=project_dir,
            env=frontend_env,
            creationflags=creationflags,
        ))
        print(f"Starting STOCK X at http://{host}:{frontend_port}", flush=True)
        while True:
            for process in processes:
                if process.poll() is not None:
                    return process.returncode or 1
            time.sleep(0.5)
    except KeyboardInterrupt:
        return 0
    finally:
        for process in reversed(processes):
            if process.poll() is None:
                process.terminate()
                try:
                    process.wait(timeout=5)
                except subprocess.TimeoutExpired:
                    process.kill()
                    process.wait()


if __name__ == "__main__":
    raise SystemExit(main())
