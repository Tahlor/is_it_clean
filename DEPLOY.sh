#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
PYTHON="${PYTHON:-python3}"
if [[ ! -d .venv ]]; then "$PYTHON" -m venv .venv; fi
./.venv/bin/python -m pip install --upgrade pip
./.venv/bin/pip install -r requirements.txt
./.venv/bin/python -m py_compile app.py scoring.py shared_llm.py
./.venv/bin/pytest -q
cat <<'EOF'
Is It Clean is installed and tested.
Run ./APP.sh, or point your process manager at APP.sh.
Camera access requires HTTPS (except localhost). Put the app behind the existing HTTPS/SSO proxy in production.
EOF
