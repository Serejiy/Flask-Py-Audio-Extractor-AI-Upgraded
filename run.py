import os

from app import app

if __name__ == "__main__":
    # The app listens on this computer only, and the debugger (it can run code) is off
    # unless you start it with FLASK_DEBUG=1
    app.run(debug=os.environ.get("FLASK_DEBUG") == "1", host="127.0.0.1")
