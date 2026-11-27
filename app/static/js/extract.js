// Extract page: preview the chosen video, draw its waveform,
// let the user select a range and send it to the server (/crop).

const picker = document.getElementById('picker');
const dropZone = document.getElementById('dropZone');
const videoInput = document.getElementById('videoInput');
const editor = document.getElementById('editor');
const videoName = document.getElementById('videoName');
const video = document.getElementById('cropperVideo');
const canvas = document.getElementById('waveform');
const slider = document.getElementById('slider');
const trackNote = document.getElementById('trackNote');
const startTime = document.getElementById('startTime');
const endTime = document.getElementById('endTime');
const lengthTime = document.getElementById('lengthTime');
const filenameInput = document.getElementById('filenameInput');
const playSelectionBtn = document.getElementById('playSelectionBtn');
const cropBtn = document.getElementById('cropBtn');
const statusText = document.getElementById('status');
const result = document.getElementById('result');
const downloadLink = document.getElementById('downloadLink');

let peaks = null;            // waveform data of the current video
let selection = [0, 0];      // selected range in seconds
let playingSelection = false;
let loadId = 0;              // helps ignore an old waveform if another video was chosen


// ---- 1. Choosing a video ----

videoInput.addEventListener('change', () => {
  const file = videoInput.files[0];
  if (file) openVideo(file);
});

// Drag and drop onto the dashed area
dropZone.addEventListener('dragover', (event) => {
  event.preventDefault();
  dropZone.classList.add('is-dragover');
});

dropZone.addEventListener('dragleave', () => {
  dropZone.classList.remove('is-dragover');
});

dropZone.addEventListener('drop', (event) => {
  event.preventDefault();
  dropZone.classList.remove('is-dragover');

  const file = event.dataTransfer.files[0];
  if (file && file.type.startsWith('video/')) {
    videoInput.files = event.dataTransfer.files; // the upload later reads the file from this input
    openVideo(file);
  } else {
    dropZone.querySelector('.picker-hint').textContent = 'That file is not a video. Choose a video file, for example an MP4.';
  }
});

function openVideo(file) {
  picker.hidden = true;
  editor.hidden = false;
  result.hidden = true;
  setStatus('');

  videoName.textContent = file.name;
  filenameInput.value = file.name.replace(/\.[^.]+$/, ''); // suggest the video name without its extension

  if (video.src) URL.revokeObjectURL(video.src);
  video.src = URL.createObjectURL(file); // play the file locally, without uploading it
  loadWaveform(file);

  if (isTooLarge(file)) showSizeError();
}

// The server limit (MAX_CONTENT_LENGTH in config.py) is passed in a data attribute
const maxUpload = Number(editor.dataset.maxUpload);

function isTooLarge(file) {
  return maxUpload > 0 && file.size > maxUpload;
}

function showSizeError() {
  const limitMb = Math.round(maxUpload / (1024 * 1024));
  setStatus('This video is larger than ' + limitMb + ' MB, so it cannot be uploaded. Choose a smaller video.', 'error');
}


// ---- 2. Waveform ----

async function loadWaveform(file) {
  const id = ++loadId;
  peaks = null;
  trackNote.hidden = true;
  redraw();

  // Decoding needs the whole file in memory, so very large videos are skipped
  if (file.size > 300 * 1024 * 1024) {
    showNote('This file is too large for a waveform preview. You can still extract audio from it.');
    return;
  }

  try {
    // The browser's Web Audio API decodes the sound track of the video
    const audioContext = new AudioContext();
    const audioBuffer = await audioContext.decodeAudioData(await file.arrayBuffer());
    audioContext.close();
    if (id !== loadId) return;
    peaks = Waveform.computePeaks(audioBuffer);
  } catch (error) {
    if (id !== loadId) return;
    showNote('No waveform preview for this file. If the video has sound, you can still extract it.');
  }
  redraw();
}

function showNote(text) {
  trackNote.textContent = text;
  trackNote.hidden = false;
}

function redraw() {
  const duration = video.duration || 0;
  const from = duration ? selection[0] / duration : 0;
  const to = duration ? selection[1] / duration : 0;
  Waveform.draw(canvas, peaks, from, to);
}

window.addEventListener('resize', redraw);
document.addEventListener('themechange', redraw); // light/dark switch: redraw in the new colours


// ---- 3. Range slider (noUiSlider library) ----

video.addEventListener('loadedmetadata', () => {
  if (slider.noUiSlider) slider.noUiSlider.destroy();

  if (!isFinite(video.duration)) {
    showNote('The browser cannot read the length of this video, so a part cannot be selected.');
    return;
  }

  noUiSlider.create(slider, {
    start: [0, Math.min(40, video.duration)],
    connect: true,
    behaviour: 'tap-drag',     // the selected range can be dragged as a whole too
    step: 0.1,                 // tenths of a second, the same precision as the times on screen
    keyboardPageMultiplier: 50, // arrow keys move 0.1 s, Page Up / Page Down move 5 s
    range: { min: 0, max: video.duration },
  });

  const handles = slider.querySelectorAll('.noUi-handle');
  handles[0].setAttribute('aria-label', 'Start of the selection');
  handles[1].setAttribute('aria-label', 'End of the selection');

  slider.noUiSlider.on('update', (values) => {
    selection = values.map(Number);
    startTime.textContent = formatTime(selection[0]);
    endTime.textContent = formatTime(selection[1]);
    lengthTime.textContent = (selection[1] - selection[0]).toFixed(1) + ' s';
    redraw();
  });

  // While a handle is dragged, the video shows the frame at that handle
  slider.noUiSlider.on('slide', (values, handle) => {
    video.pause();
    video.currentTime = Number(values[handle]);
  });
});


// ---- 4. Playing only the selected part ----

playSelectionBtn.addEventListener('click', () => {
  video.currentTime = selection[0];
  video.play();
  playingSelection = true;
});

// Stop when playback reaches the end of the selection
video.addEventListener('timeupdate', () => {
  if (playingSelection && video.currentTime >= selection[1]) {
    video.pause();
  }
});

video.addEventListener('pause', () => {
  playingSelection = false;
});


// ---- 5. Sending the selection to the server ----

cropBtn.addEventListener('click', async () => {
  const file = videoInput.files[0];
  if (!file) return;
  if (isTooLarge(file)) {
    showSizeError();
    return;
  }

  const name = filenameInput.value.trim() || 'audio';
  const formData = new FormData();
  formData.append('start_time', selection[0]);
  formData.append('end_time', selection[1]);
  formData.append('video', file);
  formData.append('filename', name);

  cropBtn.disabled = true;
  cropBtn.textContent = 'Extracting…';
  result.hidden = true;
  setStatus('Uploading the video and extracting the audio. Long videos can take a minute.');

  try {
    const response = await fetch(editor.dataset.cropUrl, { method: 'POST', body: formData });
    const type = response.headers.get('Content-Type') || '';

    if (!response.ok || !type.startsWith('audio/')) {
      const text = await response.text();
      // Error pages are HTML; short plain-text errors from routes.py are shown as they are
      throw new Error(text && !text.startsWith('<') ? text : 'the server could not process this video.');
    }

    // The server can change the name (for example add _1 when it is taken),
    // so the final name is read from the Content-Disposition header
    const savedName = fileNameFrom(response) || name + '.mp3';
    const blob = await response.blob();

    if (downloadLink.href.startsWith('blob:')) URL.revokeObjectURL(downloadLink.href);
    downloadLink.href = URL.createObjectURL(blob);
    downloadLink.download = savedName;
    downloadLink.textContent = 'Download ' + savedName;
    result.hidden = false;
    setStatus('Saved to your library as ' + savedName + '.', 'done');
  } catch (error) {
    setStatus('Could not extract the audio: ' + error.message, 'error');
  } finally {
    cropBtn.disabled = false;
    cropBtn.textContent = 'Extract audio';
  }
});

function fileNameFrom(response) {
  const header = response.headers.get('Content-Disposition') || '';
  const match = header.match(/filename\*=UTF-8''([^;]+)|filename="?([^";]+)"?/i);
  return match ? decodeURIComponent(match[1] || match[2]) : null;
}

function setStatus(text, type) {
  statusText.textContent = text;
  statusText.classList.toggle('is-error', type === 'error');
  statusText.classList.toggle('is-done', type === 'done');
}

// 75.43 -> "1:15.4"
function formatTime(seconds) {
  const total = Math.round(seconds * 10) / 10;
  const minutes = Math.floor(total / 60);
  const rest = (total - minutes * 60).toFixed(1).padStart(4, '0');
  return minutes + ':' + rest;
}
