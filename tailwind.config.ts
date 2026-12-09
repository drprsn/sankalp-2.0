import type { Config } from 'tailwindcss';

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: '#050B1A',
        navy: { 950: '#050B1A', 900: '#0A1630', 800: '#0F2147', 700: '#1B3A6B', 600: '#24508F' },
        brand: { cyan: '#38E1FF', blue: '#4F7CFF', red: '#E3262E', lime: '#B8FF5C' },
      },
      fontFamily: {
        display: ['"Space Grotesk"', 'system-ui', 'sans-serif'],
        sans: ['Inter', 'system-ui', 'sans-serif'],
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
