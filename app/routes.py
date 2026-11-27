from app import app, db, login_manager, bcrypt
import os
import tempfile
from werkzeug.utils import secure_filename
from moviepy.editor import VideoFileClip
from flask import render_template, redirect, url_for, request, flash, send_file, send_from_directory
from flask_login import login_user, login_required, logout_user, current_user
from app.models import User, AudioFile

# Saved MP3 files live next to run.py in audio_storage/<user id>/
AUDIO_DIRECTORY = os.path.join(os.path.dirname(app.root_path), 'audio_storage')


@app.route('/')
def index():
    # Logged-in users go straight to their start page
    if current_user.is_authenticated:
        return redirect(url_for('logged_index'))
    return render_template('index.html')

@app.route('/extract')
@login_required
def extract():
    return render_template('extract.html')

# Flask answers with error 413 when an upload is bigger than MAX_CONTENT_LENGTH (config.py)
@app.errorhandler(413)
def file_too_large(error):
    limit_mb = app.config['MAX_CONTENT_LENGTH'] // (1024 * 1024)
    return f'The video is too large. The limit is {limit_mb} MB.', 413

@login_manager.user_loader
def load_user(user_id):
    return db.session.get(User, int(user_id))

@app.route('/registration', methods=['GET', 'POST'])
def registration():
    if request.method == 'POST':
        username = request.form['username']
        password = request.form['password']

        existing_user = User.query.filter_by(username=username).first()

        if existing_user:
            flash('Username is already taken. Please choose another one.', 'error')
        else:
            # Хеширование пароля с использованием Flask-Bcrypt
            hashed_password = bcrypt.generate_password_hash(password).decode('utf-8')

            new_user = User(username=username, password=hashed_password)
            db.session.add(new_user)
            db.session.commit()

            flash('Registration successful! You can now log in.', 'success')
            return redirect(url_for('login'))

    return render_template('register.html')

@app.route('/logged_index')
@login_required
def logged_index():
    return render_template('logged_index.html')


@app.route('/login', methods=['GET', 'POST'])
def login():
    try:
        if request.method == 'POST':
            username = request.form.get('login-username')
            password = request.form.get('login-password')

            user = User.query.filter_by(username=username).first()

            if user:
                if bcrypt.check_password_hash(user.password, password):

                    login_user(user)
                    flash('Login successful!', 'success')
                    return redirect(url_for('logged_index'))
                else:
                    print('Invalid password')
                    flash('Invalid username or password', 'error')
            else:
                flash('Invalid username or password', 'error')

        return render_template('login.html')

    except Exception as e:
        return 'Internal Server Error', 500



@app.route('/logout')
@login_required
def logout():
    logout_user()
    flash('Logged out successfully', 'success')
    return redirect(url_for('index'))

@app.route('/crop', methods=['POST'])
@login_required
def crop():
    video_file = request.files.get('video')
    if not video_file:
        return 'No video file was sent.', 400

    try:
        start_time = float(request.form.get('start_time', 0))
        end_time = float(request.form.get('end_time', 0))
    except ValueError:
        return 'Start and end time must be numbers.', 400

    if start_time < 0 or end_time <= start_time:
        return 'The end of the selection must be after the start.', 400

    # secure_filename removes unsafe parts like "../" from the name,
    # so nobody can write files outside their own folder
    user_filename = secure_filename(request.form.get('filename', '')) or 'audio'

    user_audio_directory = os.path.join(AUDIO_DIRECTORY, str(current_user.id))
    os.makedirs(user_audio_directory, exist_ok=True)

    unique_filename = user_filename
    counter = 1
    while os.path.exists(os.path.join(user_audio_directory, f'{unique_filename}.mp3')):
        unique_filename = f'{user_filename}_{counter}'
        counter += 1

    filename = f'{unique_filename}.mp3'
    output_path = os.path.join(user_audio_directory, filename)

    try:
        with tempfile.TemporaryDirectory() as temp_dir:
            video_path = os.path.join(temp_dir, 'input.mp4')
            video_file.save(video_path)

            # Используйте moviepy для отрезки видео и сохранения аудио
            with VideoFileClip(video_path) as video:
                if video.audio is None:
                    return 'This video has no audio track.', 400

                # The browser's idea of the length can differ a little from moviepy's
                end_time = min(end_time, video.audio.duration)
                if end_time <= start_time:
                    return 'The selection is outside the video.', 400

                audio = video.audio.subclip(start_time, end_time)
                audio.write_audiofile(output_path, codec='mp3', fps=44100)
    except Exception as e:
        return f'Error during crop: {e}', 500

    audio_file = AudioFile(filename=filename, path=output_path, user=current_user)
    db.session.add(audio_file)
    db.session.commit()

    # The clip is saved to the library and also sent back for download
    return send_file(output_path, as_attachment=True, download_name=filename)


@app.route('/profile')
@login_required
def profile():
    audio_files = AudioFile.query.filter_by(user_id=current_user.id).all()
    return render_template('profile.html', user=current_user, audio_files=audio_files)


@app.route('/listen_audio/<int:user_id>/<filename>')
def listen_audio(user_id, filename):
    user = db.get_or_404(User, user_id)
    return render_template('listen_audio.html', user_id=user_id, filename=filename, username=user.username)

@app.route('/audio_storage/<int:user_id>/<filename>')
def serve_audio(user_id, filename):
    # send_from_directory only serves files that are inside this folder,
    # so a request can't reach other files on the server (for example app.db)
    user_audio_directory = os.path.join(AUDIO_DIRECTORY, str(user_id))
    return send_from_directory(user_audio_directory, filename, as_attachment=True)


@app.route('/search_profiles', methods=['GET', 'POST'])
@login_required
def search_profiles():
    search_results = []
    query = ''

    if request.method == 'POST':
        query = request.form.get('search_username', '').strip()

        # Perform a simple case-insensitive search for matching usernames
        if query:
            search_results = User.query.filter(User.username.ilike(f'%{query}%')).all()

    return render_template('search_profiles.html', search_results=search_results, query=query)


@app.route('/view_profile/<int:user_id>')
@login_required
def view_profile(user_id):
    user = db.get_or_404(User, user_id)
    audio_files = AudioFile.query.filter_by(user_id=user_id).all()
    return render_template('view_profile.html', user=user, audio_files=audio_files)
