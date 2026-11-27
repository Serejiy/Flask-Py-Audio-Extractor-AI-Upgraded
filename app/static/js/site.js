// Light and dark mode switch.
// The choice is saved in localStorage. Without a saved choice the page follows
// the system setting (prefers-color-scheme). The inline script in base.html
// applies a saved choice before the first paint, so the page never flashes.

const root = document.documentElement;
const systemDark = matchMedia('(prefers-color-scheme: dark)');

function currentMode() {
  return root.dataset.mode || (systemDark.matches ? 'dark' : 'light');
}

function syncSwitches() {
  document.querySelectorAll('[data-mode-switch]').forEach((button) => {
    button.setAttribute('aria-checked', String(currentMode() === 'dark'));
  });
}

// Canvases (the waveform, the night in the hero) listen to this and redraw in the new colours
function announce() {
  syncSwitches();
  document.dispatchEvent(new CustomEvent('themechange', { detail: { mode: currentMode() } }));
}

document.querySelectorAll('[data-mode-switch]').forEach((button) => {
  button.addEventListener('click', () => {
    const next = currentMode() === 'dark' ? 'light' : 'dark';
    root.dataset.mode = next;
    try {
      localStorage.setItem('mode', next);
    } catch (error) {
      // Storage can be blocked (private windows); the choice then lasts for this page only
    }
    announce();
  });
});

// Follow the system while the visitor has not chosen
systemDark.addEventListener('change', () => {
  if (!root.dataset.mode) announce();
});

syncSwitches();

// Texture: a 160px tile of fine noise, made once and used as --grain on the panels
// and on the night in the hero. Without scripts the surfaces are simply smooth.
(function makeGrain() {
  const size = 160;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const image = ctx.createImageData(size, size);
  for (let i = 0; i < image.data.length; i += 4) {
    const value = Math.random() * 255;
    image.data[i] = value;
    image.data[i + 1] = value;
    image.data[i + 2] = value;
    image.data[i + 3] = 34; // faint
  }
  ctx.putImageData(image, 0, 0);
  root.style.setProperty('--grain', `url("${canvas.toDataURL('image/png')}")`);
})();
