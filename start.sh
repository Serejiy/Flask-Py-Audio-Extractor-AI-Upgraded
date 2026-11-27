#!/usr/bin/env bash
# Runs Audio-Extractor on this computer with one command: ./start.sh
# First run: makes a virtual environment, installs the packages, writes .env with a random
# SECRET_KEY and creates the database. Later runs only start the app.
set -euo pipefail
cd "$(dirname "$0")"

PY="${PYTHON:-python3}"
PORT="${PORT:-5000}"

if ! command -v "$PY" >/dev/null 2>&1; then
  echo "Python 3.9 or newer is needed: install it from https://www.python.org/downloads/" >&2
  exit 1
fi

if [ ! -d .venv ]; then
  echo "Making a virtual environment in .venv"
  "$PY" -m venv .venv
fi
# shellcheck disable=SC1091
. .venv/bin/activate

# Install again only when requirements.txt changed since the last install
if [ ! -f .venv/.installed ] || [ requirements.txt -nt .venv/.installed ]; then
  echo "Installing the packages from requirements.txt (the first time takes a minute)"
  python -m pip install --quiet --upgrade pip
  python -m pip install --quiet -r requirements.txt
  touch .venv/.installed
fi

if [ ! -f .env ]; then
  echo "Writing .env with a new random SECRET_KEY"
  python -c "import secrets; print('SECRET_KEY=' + secrets.token_hex(32))" > .env
fi

echo "Bringing the database up to date"
flask db upgrade

echo
echo "Audio-Extractor is running at http://127.0.0.1:$PORT  (Ctrl+C stops it)"
exec flask run --host 127.0.0.1 --port "$PORT"
