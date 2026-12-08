/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        navy: { DEFAULT: '#0B1F33', light: '#12364D' },
        mint: { DEFAULT: '#16B8B1', dark: '#0F9691' },
        // Palette Aqua
        aqua: {
          glacier: '#EAF8FF',
          cyan: '#C9F3F5',
          turquoise: '#A8EDE8',
          sky: '#BBDFFF',
          lavender: '#E4DCFF',
          petrol: '#0B3445',
          teal: '#16B8B1',
          glow: '#5EE0DA',
        },
        ts: {
          night: '#0B1F33',
          petrol: '#0B3445',
          deep: '#16324F',
          teal: '#16B8B1',
          glow: '#5EE0DA',
          cyan: '#20C9C2',
          paper: '#F7FAFC',
          mist: '#EAF1F5',
        },
      },
      fontFamily: {
        sans: ['Plus Jakarta Sans', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
      borderRadius: {
        '4xl': '2rem',
        '5xl': '2.5rem',
      },
      boxShadow: {
        float: '0 24px 60px -18px rgba(11,52,69,.35)',
        soft: '0 8px 28px -12px rgba(11,52,69,.18)',
        glow: '0 10px 28px -6px rgba(22,184,177,.65)',
        glass: '0 18px 44px -26px rgba(11,52,69,.30), inset 0 1px 0 rgba(255,255,255,.9)',
      },
      keyframes: {
        float: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-10px)' },
        },
        pulseGlow: {
          '0%, 100%': { boxShadow: '0 0 0 0 rgba(22,184,177,0.30)' },
          '50%': { boxShadow: '0 0 0 14px rgba(22,184,177,0)' },
        },
        fadeUp: {
          from: { opacity: '0', transform: 'translateY(10px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
        fadeIn: {
          from: { opacity: '0' },
          to: { opacity: '1' },
        },
      },
      animation: {
        float: 'float 4s ease-in-out infinite',
        'float-delayed': 'float 4s ease-in-out infinite 1.2s',
        'float-slow': 'float 5.5s ease-in-out infinite 0.6s',
        'pulse-glow': 'pulseGlow 2.5s ease-in-out infinite',
        'fade-up': 'fadeUp .45s cubic-bezier(.2,.75,.25,1) backwards',
        'fade-in': 'fadeIn .3s ease-out backwards',
      },
    },
  },
  plugins: [],
};