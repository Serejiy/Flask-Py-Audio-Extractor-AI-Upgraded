// Player page: play the clip and show the progress on its waveform.

const audio = document.getElementById('audio');
const canvas = document.getElementById('playerWave');
const seek = document.getElementById('seek');
const playBtn = document.getElementById('playBtn');
const playIcon = document.getElementById('playIcon');
const pauseIcon = document.getElementById('pauseIcon');
const backBtn = document.getElementById('backBtn');
const forwardBtn = document.getElementById('forwardBtn');
const currentTimeText = document.getElementById('currentTime');
const durationText = document.getElementById('duration');

let peaks = null;

// Load the file once more to draw its waveform (the browser usually has it cached)
async function loadWaveform() {
  try {
    const response = await fetch(audio.src);
    const audioContext = new AudioContext();
    const audioBuffer = await audioContext.decodeAudioData(await response.arrayBuffer());
    audioContext.close();
    peaks = Waveform.computePeaks(audioBuffer);
  } catch (error) {
    peaks = null; // a flat line is drawn instead
  }
  redraw();
}

function redraw() {
  const progress = audio.duration ? audio.currentTime / audio.duration : 0;
  Waveform.draw(canvas, peaks, 0, progress); // the part already played is green
}

function updateTime() {
  const duration = audio.duration || 0;
  seek.value = duration ? Math.round((audio.currentTime / duration) * 1000) : 0;
  seek.setAttribute('aria-valuetext', formatTime(audio.currentTime) + ' of ' + formatTime(duration));
  currentTimeText.textContent = formatTime(audio.currentTime);
  durationText.textContent = formatTime(duration);
  redraw();
}

function updatePlayButton() {
  const playing = !audio.paused;
  playIcon.hidden = playing;
  pauseIcon.hidden = !playing;
  playBtn.setAttribute('aria-label', playing ? 'Pause' : 'Play');
}

playBtn.addEventListener('click', () => {
  if (audio.paused) {
    audio.play();
  } else {
    audio.pause();
  }
});

backBtn.addEventListener('click', () => {
  audio.currentTime = Math.max(0, audio.currentTime - 10);
});

forwardBtn.addEventListener('click', () => {
  audio.currentTime = Math.min(audio.duration || 0, audio.currentTime + 10);
});

// Clicking or dragging on the waveform moves the playback position
seek.addEventListener('input', () => {
  if (audio.duration) audio.currentTime = (seek.value / 1000) * audio.duration;
  updateTime();
});

// Arrow keys jump 5 seconds (the range input's own step would be far too small)
seek.addEventListener('keydown', (event) => {
  if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
  event.preventDefault();
  const jump = event.key === 'ArrowRight' ? 5 : -5;
  audio.currentTime = Math.min(Math.max(0, audio.currentTime + jump), audio.duration || 0);
  updateTime();
});

audio.addEventListener('play', updatePlayButton);
audio.addEventListener('pause', updatePlayButton);
audio.addEventListener('ended', updatePlayButton);
audio.addEventListener('loadedmetadata', updateTime);
audio.addEventListener('timeupdate', updateTime);
window.addEventListener('resize', redraw);
document.addEventListener('themechange', redraw); // light/dark switch: redraw in the new colours

// 75 -> "1:15"
function formatTime(seconds) {
  const total = Math.floor(seconds);
  return Math.floor(total / 60) + ':' + String(total % 60).padStart(2, '0');
}

redraw();
loadWaveform();
