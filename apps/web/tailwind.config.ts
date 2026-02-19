import type { Config } from 'tailwindcss'

const config: Config = {
  darkMode: ['class'],
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      // ─── Chronos Color System ───────────────────────────────────────────────
      colors: {
        // Light (Pergaminho)
        parchment: {
          50:  '#fdf8f0',
          100: '#f9edd6',
          200: '#f2d9a8',
          300: '#e8c070',
          400: '#dda04a',
          500: '#c8832e',
          600: '#a96420',
          700: '#874d1c',
          800: '#6e3f1e',
          900: '#5a341c',
        },
        // Dark (Vazio/Paranormal)
        void: {
          50:  '#f0e8ff',
          100: '#ddd0ff',
          200: '#bba5ff',
          300: '#9a78ff',
          400: '#7c4dff',
          500: '#6200ea',
          600: '#5500d4',
          700: '#4400b0',
          800: '#320080',
          900: '#1a0040',
        },
        neon: {
          purple: '#b347ff',
          green:  '#39ff14',
          blue:   '#00f5ff',
        },
      },

      fontFamily: {
        // Pergaminho
        serif:    ['Cinzel', 'Georgia', 'serif'],
        body:     ['Lora', 'Georgia', 'serif'],
        // Paranormal
        display:  ['Orbitron', 'monospace'],
        mono:     ['JetBrains Mono', 'monospace'],
      },

      borderRadius: {
        lg: 'var(--radius)',
        md: 'calc(var(--radius) - 2px)',
        sm: 'calc(var(--radius) - 4px)',
      },

      animation: {
        'fade-in':      'fadeIn 0.4s ease forwards',
        'slide-up':     'slideUp 0.4s ease forwards',
        'glow-pulse':   'glowPulse 2s ease-in-out infinite',
        'flicker':      'flicker 3s linear infinite',
      },

      keyframes: {
        fadeIn: {
          from: { opacity: '0' },
          to:   { opacity: '1' },
        },
        slideUp: {
          from: { opacity: '0', transform: 'translateY(16px)' },
          to:   { opacity: '1', transform: 'translateY(0)' },
        },
        glowPulse: {
          '0%, 100%': { boxShadow: '0 0 8px rgba(179, 71, 255, 0.4)' },
          '50%':      { boxShadow: '0 0 24px rgba(179, 71, 255, 0.8)' },
        },
        flicker: {
          '0%, 19%, 21%, 23%, 25%, 54%, 56%, 100%': { opacity: '1' },
          '20%, 24%, 55%':                           { opacity: '0.6' },
        },
      },

      backgroundImage: {
        'parchment-texture': "url('/textures/parchment.png')",
        'noise':             "url('/textures/noise.svg')",
        'void-gradient':     'radial-gradient(ellipse at top, #1a0040 0%, #0a0a0f 60%)',
      },
    },
  },
  plugins: [],
}

export default config
