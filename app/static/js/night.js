// Landing page only.
// 1. The night in the first screen: slow light drawn on a canvas (wind lines,
//    lit windows on a far horizon, a distant train). It stops when it is off
//    screen, when the tab is hidden, when the visitor presses Pause, and it
//    never moves for people who ask their system for less motion.
// 2. The steps section: the step whose screenshot is in view is lit.

(function night() {
  const canvas = document.querySelector('[data-night]');
  if (!canvas) return;

  const hero = canvas.closest('[data-loop]');
  const toggle = hero.querySelector('[data-loop-toggle]');
  const ctx = canvas.getContext('2d');
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');

  let width = 0;
  let height = 0;
  let colours = {};
  let visible = true;
  let held = reduceMotion.matches;
  let frame = null;
  let previous = null;
  let sceneTime = 0; // grows only while the night is running, so a pause never makes it jump

  // A seeded random generator: the same horizon on every visit
  let seed = 7;
  const random = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  const windows = Array.from({ length: 70 }, () => ({
    x: random(),
    lift: random() * 0.012,
    size: 1 + random() * 1.6,
    phase: random() * Math.PI * 2,
    speed: 0.15 + random() * 0.35,
  }));

  const winds = Array.from({ length: 5 }, (_, i) => ({
    y: 0.16 + i * 0.13 + random() * 0.04,
    amplitude: 0.012 + random() * 0.022,
    length: 0.7 + random() * 0.6,
    phase: random() * Math.PI * 2,
    speed: 0.03 + random() * 0.04,
    alpha: 0.06 + random() * 0.07,
  }));

  // Colours come from the CSS tokens, so the night follows light and dark mode
  function readColours() {
    const style = getComputedStyle(document.documentElement);
    colours = {
      ink: style.getPropertyValue('--color-band-ink').trim(),
      lit: style.getPropertyValue('--color-band-accent').trim(),
    };
  }

  function resize() {
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    draw();
  }

  function draw() {
    const t = sceneTime / 1000;
    const horizon = height * 0.86;
    ctx.clearRect(0, 0, width, height);

    // Wind: long soft lines of light drifting across the sky
    ctx.lineWidth = 1;
    ctx.strokeStyle = colours.ink;
    winds.forEach((wind) => {
      ctx.globalAlpha = wind.alpha;
      ctx.beginPath();
      for (let x = 0; x <= width; x += 8) {
        const angle = ((x / width) * Math.PI * 2) / wind.length;
        const y = height * (wind.y + wind.amplitude * Math.sin(angle + wind.phase + t * wind.speed));
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    });

    // The horizon and its lit windows, each breathing at its own slow pace
    ctx.globalAlpha = 0.16;
    ctx.fillStyle = colours.ink;
    ctx.fillRect(0, horizon, width, 1);
    ctx.fillStyle = colours.lit;
    windows.forEach((spot) => {
      ctx.globalAlpha = 0.3 + 0.3 * Math.sin(spot.phase + t * spot.speed);
      ctx.fillRect(spot.x * width, horizon - height * spot.lift - spot.size, spot.size, spot.size);
    });

    // A far train crossing the horizon in about seventy seconds
    const trainX = ((t * (width + 240)) / 70) % (width + 240) - 240;
    ctx.globalAlpha = 0.65;
    for (let i = 0; i < 10; i++) {
      ctx.fillRect(trainX + i * 14, horizon - 5, 9, 2);
    }
    ctx.globalAlpha = 1;
  }

  function tick(now) {
    if (previous !== null) sceneTime += now - previous;
    previous = now;
    draw();
    frame = requestAnimationFrame(tick);
  }

  function sync() {
    const run = visible && !held && !document.hidden;
    if (run && frame === null) {
      previous = null;
      frame = requestAnimationFrame(tick);
    }
    if (!run && frame !== null) {
      cancelAnimationFrame(frame);
      frame = null;
    }
    toggle.textContent = held ? 'Play motion' : 'Pause motion';
  }

  toggle.addEventListener('click', () => {
    held = !held;
    sync();
  });

  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  }).observe(hero);

  document.addEventListener('visibilitychange', sync);
  document.addEventListener('themechange', () => {
    readColours();
    draw();
  });
  window.addEventListener('resize', resize);
  reduceMotion.addEventListener('change', () => {
    held = reduceMotion.matches;
    sync();
  });

  readColours();
  resize();
  sync();
})();


(function tour() {
  const section = document.querySelector('.tour');
  if (!section || !matchMedia('(min-width: 60rem)').matches) return;

  const steps = [...section.querySelectorAll('.tour-steps li')];
  const light = (number) => {
    steps.forEach((step) => step.classList.toggle('is-current', step.dataset.step === number));
  };

  section.classList.add('is-live');
  light('1');

  // A screenshot counts as "in view" when it crosses the middle band of the screen
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) light(entry.target.dataset.shot);
    });
  }, { rootMargin: '-45% 0px -45% 0px' });

  section.querySelectorAll('.shot').forEach((shot) => observer.observe(shot));
})();
