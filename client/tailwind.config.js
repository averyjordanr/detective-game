/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        // Noir/Detective theme colors
        noir: {
          50: '#f7f7f5',
          100: '#e8e6e1',
          200: '#d3cfc7',
          300: '#b5aea2',
          400: '#9a917f',
          500: '#857a68',
          600: '#736859',
          700: '#5d544a',
          800: '#4f4841',
          900: '#443f3a',
          950: '#252220',
        },
        blood: {
          50: '#fef2f2',
          100: '#fee2e2',
          200: '#fecaca',
          300: '#fca5a5',
          400: '#f87171',
          500: '#991b1b',
          600: '#7f1d1d',
          700: '#6b1616',
          800: '#5a1414',
          900: '#4a1212',
          950: '#2a0a0a',
        },
        gold: {
          50: '#fefce8',
          100: '#fef9c3',
          200: '#fef08a',
          300: '#fde047',
          400: '#d4a337',
          500: '#b8860b',
          600: '#9a7209',
          700: '#7c5c08',
          800: '#5e4606',
          900: '#403004',
          950: '#201802',
        },
      },
      fontFamily: {
        serif: ['Playfair Display', 'Georgia', 'serif'],
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
      },
      animation: {
        'fade-in': 'fadeIn 0.5s ease-out',
        'slide-up': 'slideUp 0.3s ease-out',
        'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        typewriter: 'typewriter 2s steps(40) forwards',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slideUp: {
          '0%': { transform: 'translateY(10px)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        },
        typewriter: {
          to: { width: '100%' },
        },
      },
      backgroundImage: {
        'paper-texture': "url('/textures/paper.png')",
        'leather-texture': "url('/textures/leather.png')",
      },
    },
  },
  plugins: [],
};
