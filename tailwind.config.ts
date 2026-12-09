import type { Config } from 'tailwindcss';

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        // SANKALP 2027 light palette (MLH-style): off-white paper, navy ink, yellow actions. No pink.
        // NOTE: `white` is remapped to navy so text-white / border-white/10 read as dark-on-light.
        white: '#0B1D30',
        snow: '#FFFFFF', // real white (logo boxes, cards)
        paper: '#F5F5F5', // page background
        ink: '#0B1D30',
        navy: { 950: '#F5F5F5', 900: '#FFFFFF', 800: '#EEF0F3', 700: '#E2E6EC', 600: '#CDD4DE' },
        brand: {
          cyan: '#B45309', // accent text (amber-700)
          blue: '#0B1D30',
          deep: '#0B1D30',
          yellow: '#F8B92A', // MLH-style action yellow
          red: '#E73427',
          lime: '#15803D', // success / done (green-700)
          sky: '#C5EFFF', lilac: '#E9E3FF', lemon: '#F9FFA5', mint: '#C8F5D8', peach: '#FFE0B8', cream: '#FFFFFF',
        },
        slate: { 200: '#1C2B3A', 300: '#2E3D4D', 400: '#4A5866', 500: '#6A7682', 600: '#8A949E' },
        amber: { 200: '#B45309', 300: '#B45309' },
        red: { 200: '#B91C1C', 300: '#DC2626' },
      },
      fontFamily: {
        display: ['"Space Grotesk"', 'system-ui', 'sans-serif'],
        sans: ['Inter', 'system-ui', 'sans-serif'],
        head: ['"Roboto Mono"', '"JetBrains Mono"', 'monospace'],
        mono: ['"JetBrains Mono"', 'monospace'],
        pixel: ['"Press Start 2P"', '"JetBrains Mono"', 'monospace'],
      },
      keyframes: {
        marquee: { from: { transform: 'translateX(0)' }, to: { transform: 'translateX(-50%)' } },
        float: { '0%,100%': { transform: 'translateY(0)' }, '50%': { transform: 'translateY(-10px)' } },
        shine: { from: { backgroundPosition: '200% 0' }, to: { backgroundPosition: '-200% 0' } },
        pulseRing: { '0%': { transform: 'scale(.9)', opacity: '.7' }, '100%': { transform: 'scale(1.8)', opacity: '0' } },
        drift: { from: { transform: 'translateX(-15vw)' }, to: { transform: 'translateX(115vw)' } },
        bob: { '0%,100%': { transform: 'translateY(0)' }, '50%': { transform: 'translateY(-4px)' } },
        spin3d: { '0%,100%': { transform: 'scaleX(1)' }, '50%': { transform: 'scaleX(.2)' } },
        blink: { '0%,49%': { opacity: '1' }, '50%,100%': { opacity: '0' } },
      },
      animation: {
        marquee: 'marquee 35s linear infinite',
        float: 'float 6s ease-in-out infinite',
        shine: 'shine 6s linear infinite',
        pulseRing: 'pulseRing 1.8s ease-out infinite',
        drift: 'drift 60s linear infinite',
        bob: 'bob 1.2s steps(2) infinite',
        coin: 'spin3d 1.2s steps(4) infinite',
        blink: 'blink 1s steps(1) infinite',
      },
    },
  },
  plugins: [],
} satisfies Config;
