# Audio-Extractor (AI-upgraded)

A Flask web app that cuts the audio out of a video. Pick a video, drag two handles over its waveform and download that part as an MP3. Every clip is kept in your library and gets its own page you can share.

> **About this version.** I wrote the app itself as a study project. Its new design, a few security fixes and the one-command start were added with an AI assistant. The original version, with its full commit history, is in [Flask-Py-Audio-Extractor-Project-Beta](https://github.com/Serejiy/Flask-Py-Audio-Extractor-Project-Beta).

![Demo: choosing a video, selecting part of it, extracting the MP3, playing it and switching to night mode](docs/demo/audio-extractor-demo.gif)

[Watch the full demo (MP4, 67 seconds)](docs/demo/audio-extractor-demo.mp4)

## Screenshots

<table>
  <tr>
    <td><img src="docs/screenshots/landing-light.webp" alt="Landing page in light mode"></td>
    <td><img src="docs/screenshots/landing-dark.webp" alt="Landing page in dark mode"></td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/extract-light.webp" alt="The extract screen with part of the waveform selected, light mode"></td>
    <td><img src="docs/screenshots/extract-dark.webp" alt="The extract screen with part of the waveform selected, dark mode"></td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/library-light.webp" alt="The library with three saved clips"></td>
    <td><img src="docs/screenshots/player-dark.webp" alt="The listening page of a shared clip, dark mode"></td>
  </tr>
</table>

<p align="center"><img src="docs/screenshots/phones.webp" width="420" alt="The landing page at night and the extract screen by day on a phone"></p>

## Who did what

### What I built

The app and how it works, started in 2023:

- **Accounts**: registration and login with Flask-Login. Passwords are hashed with Flask-Bcrypt.
- **The extractor**: you choose a video and select a time range on a slider under the video preview. The server cuts that part with MoviePy and returns it as an MP3.
- **A library per user**: SQLAlchemy models for users and audio files, with database migrations in Flask-Migrate.
- **A listening page** for every clip, with its own player.
- **People search**: find other users and listen to their clips.

### What the AI upgrade added

- **Design.** A new look made with the Hallmark design skill:
  - A new logo: an in point and an out point with a lit line between them.
  - New self-hosted fonts: Instrument Sans and Figtree.
  - Light and dark mode, with a switch that remembers your choice.
  - A slow night scene behind the landing page. It pauses when you scroll away and stays still if your system asks for reduced motion.
  - The waveform editor with metal handles, and layouts for phones.
  - All pages now share one base template and one stylesheet instead of eight separate CSS files.
- **Security and bug fixes:**
  - Closed a path traversal hole: `/audio_storage/../app.db` used to download the whole database, password hashes included. Files are now served only from the clip owner's folder.
  - The extract page needs a login.
  - Uploads are limited to 100 MB, with a clear message instead of a crash.
  - Clip names go through `secure_filename`, and a new clip never overwrites an old one (`clip_1.mp3`).
  - The crop request checks its input. A missing video, a bad time range or a video with no sound gets a clear error.
  - `SECRET_KEY` is read from a `.env` file instead of being written in the code. The start scripts generate a random one.
  - `run.py` no longer starts the Flask debugger on every network interface.
  - Unknown users and clips return 404 instead of a server error.
  - Share links use the site's real address instead of a hard-coded `http://127.0.0.1:5000`.
  - Removed the `/share` route, whose template did not exist, and the unused `pydub` import.
- **One-command start:** `start.sh` and `start.bat`.

## Run it on your computer

You need Python 3.9 or newer. The ffmpeg that MoviePy uses is installed with the packages.

```bash
git clone https://github.com/Serejiy/Flask-Py-Audio-Extractor-AI-Upgraded.git
cd Flask-Py-Audio-Extractor-AI-Upgraded
./start.sh        # macOS and Linux
start.bat         # Windows: run it in a terminal or double-click it
```

Then open http://127.0.0.1:5000.

The first run makes a virtual environment in `.venv`, installs the packages, writes `.env` with a random `SECRET_KEY` and creates the database. Later runs just start the app.

<details>
<summary>The same steps by hand</summary>

```bash
python -m venv .venv
source .venv/bin/activate        # Windows: .venv\Scripts\activate
pip install -r requirements.txt
flask db upgrade
flask run
```

</details>

## Tech stack

| Part | Technology |
|------|------------|
| Backend | Python 3, Flask 3.1 |
| Database | SQLite through SQLAlchemy 2, migrations with Flask-Migrate |
| Accounts | Flask-Login, Flask-Bcrypt |
| Audio | MoviePy (ffmpeg) |
| Frontend | Jinja templates, plain CSS and JavaScript, noUiSlider, the Web Audio API for the waveforms |

## Project structure

```
app/
  __init__.py      the Flask app, database and login manager
  models.py        User and AudioFile
  routes.py        pages, cropping, library, sharing, search
  templates/       base.html and one template per page
  static/          CSS, JavaScript, fonts and images
migrations/        database migrations (Flask-Migrate)
config.py          settings, read from .env
run.py             starts the app with python run.py
start.sh           one-command start for macOS and Linux
start.bat          one-command start for Windows
design.md          the design system: colours, type, controls
```

## Before and after

<table>
  <tr>
    <th>My original version</th>
    <th>After the upgrade</th>
  </tr>
  <tr>
    <td><img src="docs/screenshots/orig-landing.webp" alt="The original landing page"></td>
    <td><img src="docs/screenshots/landing-light.webp" alt="The new landing page"></td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/orig-extract.webp" alt="The original extract page"></td>
    <td><img src="docs/screenshots/extract-light.webp" alt="The new extract screen"></td>
  </tr>
</table>

## What I learned

- Building web applications with Flask
- Working with databases using SQLAlchemy and Flask-Migrate
- Handling file uploads and processing in Python
- Structuring a multi-file Python project

## Credits

- Fonts: [Instrument Sans](https://github.com/Instrument/instrument-sans) and [Figtree](https://github.com/erikdkennedy/figtree), under the SIL Open Font License (`app/static/fonts`)
- [noUiSlider](https://refreshless.com/nouislider/), MIT licence (`app/static/vendor/nouislider`)
- Design made with the Hallmark skill by Together AI
