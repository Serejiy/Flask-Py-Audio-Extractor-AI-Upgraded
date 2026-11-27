@echo off
rem Runs Audio-Extractor on this computer: double-click start.bat or run it in a terminal.
rem First run: makes a virtual environment, installs the packages, writes .env with a random
rem SECRET_KEY and creates the database. Later runs only start the app.
rem After you change requirements.txt, delete the .venv folder and run this again.
setlocal
cd /d "%~dp0"

if not exist .venv (
  echo Making a virtual environment in .venv
  py -3 -m venv .venv 2>nul || python -m venv .venv || goto :nopython
)
call .venv\Scripts\activate.bat || goto :error

if not exist .venv\.installed (
  echo Installing the packages from requirements.txt, the first time takes a minute
  python -m pip install --quiet --upgrade pip
  python -m pip install --quiet -r requirements.txt || goto :error
  echo installed> .venv\.installed
)

if not exist .env (
  echo Writing .env with a new random SECRET_KEY
  python -c "import secrets; print('SECRET_KEY=' + secrets.token_hex(32))" > .env
)

echo Bringing the database up to date
flask db upgrade || goto :error

echo.
echo Audio-Extractor is running at http://127.0.0.1:5000  - Ctrl+C stops it
flask run --host 127.0.0.1 --port 5000
goto :eof

:nopython
echo Python 3.9 or newer is needed: install it from https://www.python.org/downloads/
echo and tick "Add python.exe to PATH" in the installer.
pause
exit /b 1

:error
echo Something went wrong, read the message above.
pause
exit /b 1
