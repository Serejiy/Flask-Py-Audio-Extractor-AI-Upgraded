// Waveform helpers shared by the extract page and the player page.
// computePeaks() turns decoded audio into a list of loudness values,
// draw() paints those values as bars on a <canvas>.

const Waveform = {
  // Split the audio into `count` pieces and keep the loudest sample of each.
  // Returns numbers from 0 to 1, where 1 is the loudest piece of the file.
  computePeaks(audioBuffer, count = 800) {
    const samples = audioBuffer.getChannelData(0); // the first channel is enough for a preview
    const size = Math.max(1, Math.floor(samples.length / count));
    const peaks = [];

    for (let i = 0; i < count; i++) {
      let max = 0;
      const end = Math.min((i + 1) * size, samples.length);
      for (let j = i * size; j < end; j++) {
        const value = Math.abs(samples[j]);
        if (value > max) max = value;
      }
      peaks.push(max);
    }

    const loudest = Math.max(...peaks) || 1;
    return peaks.map((peak) => peak / loudest);
  },

  // Draw the bars. Bars between `from` and `to` (0..1 of the width) get the
  // highlight color. Without peaks (no data yet) a flat line is drawn.
  // Colors come from the CSS variables --wave-color and --wave-highlight.
  draw(canvas, peaks, from = 0, to = 0) {
    const ratio = window.devicePixelRatio || 1;
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;

    // Match the canvas pixels to the screen so the bars stay sharp
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);

    const ctx = canvas.getContext('2d');
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, width, height);

    const style = getComputedStyle(canvas);
    const baseColor = style.getPropertyValue('--wave-color').trim() || '#6f67a6';
    const highlightColor = style.getPropertyValue('--wave-highlight').trim() || '#3ddc97';

    const barWidth = 2;
    const gap = 2;
    const count = Math.max(1, Math.floor((width + gap) / (barWidth + gap)));
    const offset = (width - (count * (barWidth + gap) - gap)) / 2; // center the bars
    const maxHeight = height * 0.86;

    for (let i = 0; i < count; i++) {
      let value = 0.04;
      if (peaks && peaks.length) {
        // Several peaks fall on one bar, so take the loudest of them
        const first = Math.floor((i * peaks.length) / count);
        const last = Math.max(first + 1, Math.floor(((i + 1) * peaks.length) / count));
        value = Math.max(0.04, ...peaks.slice(first, last));
      }

      const barHeight = Math.max(2, value * maxHeight);
      const x = offset + i * (barWidth + gap);
      const y = (height - barHeight) / 2;
      const position = (i + 0.5) / count;

      ctx.fillStyle = position >= from && position <= to ? highlightColor : baseColor;
      ctx.beginPath();
      if (ctx.roundRect) {
        ctx.roundRect(x, y, barWidth, barHeight, 1.5);
      } else {
        ctx.rect(x, y, barWidth, barHeight);
      }
      ctx.fill();
    }
  },
};
