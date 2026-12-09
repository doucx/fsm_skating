/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // RGB-triplet tokens so Tailwind can compose alpha (e.g. bg-foot-left/10).
        surface: 'rgb(var(--bg-base-rgb) / <alpha-value>)',
        'surface-2': 'rgb(var(--bg-base-2-rgb) / <alpha-value>)',
        raised: 'var(--bg-raised)',
        sunken: 'var(--bg-sunken)',
        hover: 'var(--bg-hover)',
        l1: 'var(--border-l1)',
        l2: 'var(--border-l2)',
        ink: 'rgb(var(--text-primary-rgb) / <alpha-value>)',
        'ink-2': 'rgb(var(--text-secondary-rgb) / <alpha-value>)',
        muted: 'rgb(var(--text-muted-rgb) / <alpha-value>)',
        faint: 'rgb(var(--text-faint-rgb) / <alpha-value>)',
        'foot-left': 'rgb(var(--accent-left-rgb) / <alpha-value>)',
        'foot-right': 'rgb(var(--accent-right-rgb) / <alpha-value>)',
        move: 'rgb(var(--accent-move-rgb) / <alpha-value>)',
        teal: 'rgb(var(--accent-teal-rgb) / <alpha-value>)',
        ok: 'rgb(var(--accent-ok-rgb) / <alpha-value>)',
        warn: 'rgb(var(--accent-warn-rgb) / <alpha-value>)',
        danger: 'rgb(var(--accent-danger-rgb) / <alpha-value>)',
      },
    },
  },
  plugins: [],
};
