import os
from dotenv import load_dotenv

basedir = os.path.abspath(os.path.dirname(__file__))
# Read SECRET_KEY and other settings from .env (start.sh and start.bat write one on the first run)
load_dotenv(os.path.join(basedir, '.env'))

class Config(object):
    SQLALCHEMY_DATABASE_URI = 'sqlite:///' + os.path.join(basedir, 'app.db')
    SQLALCHEMY_TRACK_MODIFICATIONS = False
    # On a real server set the SECRET_KEY environment variable to a long random value
    SECRET_KEY = os.environ.get('SECRET_KEY', 'dev-only-change-me')
    # Largest upload Flask accepts (the video). Bigger requests get error 413.
    MAX_CONTENT_LENGTH = 100 * 1024 * 1024  # 100 MB
