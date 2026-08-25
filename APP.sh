#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
PORT="${PORT:-8894}"
BIND="${BIND:-127.0.0.1:${PORT}}"
exec ./.venv/bin/gunicorn --bind "$BIND" --workers "${WEB_CONCURRENCY:-2}" --timeout "${GUNICORN_TIMEOUT:-120}" app:app
