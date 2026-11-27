# Design: Audio-Extractor

The locked system. Every Hallmark run reads this first and pages share it. Change it on purpose; the file is the rule.

## System
- Genre: atmospheric
- Shape of the first page: Workbench (`/`); every other page is an app screen
- Theme: Ribbon (machined parts lit from above, recessed beds, a night that moves behind the hero)
- Axes: light/grotesk-sans/warm · posture: committed · modes: light ("dawn") and dark ("two in the morning"), amber held in both

## Tokens
`app/static/css/tokens.css` is the source of truth. The roles, light mode:
```css
:root {
  --color-paper: oklch(98.2% 0.008 82);  --color-paper-2: oklch(95.8% 0.011 82);  --color-paper-3: oklch(92.3% 0.014 82);
  --color-ink: oklch(18% 0.006 80);  --color-ink-2: oklch(30% 0.008 80);  --color-muted: oklch(47% 0.012 80);  --color-rule: oklch(89.5% 0.011 82);
  --color-accent: oklch(70% 0.13 62);  --color-accent-ink: oklch(20% 0.03 62);  --color-focus: oklch(52% 0.13 58);
  --font-display: "Instrument Sans", ui-sans-serif, system-ui, sans-serif;  --font-body: "Figtree", ui-sans-serif, system-ui, sans-serif;
  --radius-card: 20px;  --radius-pill: 999px;  --rule-hair: 1px;  --shadow-card: none;
}
```
Dark mode is the same roles in `[data-mode="dark"]`, and in `prefers-color-scheme: dark` when nobody has chosen: paper `oklch(13.2% 0.022 258)`, ink `oklch(93.5% 0.012 85)`, accent `oklch(82% 0.095 68)`. Both faces are self-hosted in `app/static/fonts` under the OFL.
The spacing scale, the type scale, the easings and the durations are the scaffold's and live in `tokens.css`.

## Controls
- Primary: accent fill · pill · 44px (52px in the hero, 36px in the header)
- Secondary: machined metal pill, lit from above · same radius and height; on the hero band it is an outline
- The light and dark switch is a `role="switch"` button; the choice is kept in `localStorage` and set before first paint

## Motion
- Character: calm. One ambient night behind the hero (wind lines, lit windows, a far train) that stops off screen, on a hidden tab, with its own pause button and under reduced motion. One scroll reveal on the tour screenshots. Under reduced motion everything ends at once.

## Exports
`app/static/css/tokens.css` in this project. Tailwind, DTCG or shadcn blocks are added here on request.
