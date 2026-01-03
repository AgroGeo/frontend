/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        // Premium Agriculture Color System
        midnight: {
          DEFAULT: '#0F1419',
          light: '#1A1F29',
          lighter: '#242B38',
        },
        emerald: {
          DEFAULT: '#10B981',
          light: '#34D399',
          dark: '#059669',
          darker: '#047857',
        },
        lime: {
          DEFAULT: '#84CC16',
          light: '#A3E635',
          dark: '#65A30D',
        },
        cyan: {
          DEFAULT: '#06B6D4',
          light: '#22D3EE',
          dark: '#0891B2',
        },
        // Legacy support
        primary: {
          500: '#10b981',
          600: '#059669',
          700: '#047857',
        },
        'agro-green': {
          DEFAULT: '#059669',
          light: '#10b981',
          dark: '#064e3b',
        },
        'agro-lime': {
          DEFAULT: '#84cc16',
          light: '#a3e635',
        },
      },
      fontFamily: {
        sans: ['Roboto', 'sans-serif'],
        heading: ['Outfit', 'sans-serif'],
      },
      animation: {
        'fade-in': 'fadeIn 0.5s ease-out',
        'slide-in-up': 'slideInUp 0.6s ease-out',
        'scale-in': 'scaleIn 0.4s ease-out',
        'pulse-slow': 'pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'hover-lift': 'hoverLift 0.3s ease-out',
        'glow': 'glow 2s ease-in-out infinite',
        'shimmer': 'shimmer 2s linear infinite',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0', transform: 'translateY(10px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        slideInUp: {
          '0%': { opacity: '0', transform: 'translateY(20px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        scaleIn: {
          '0%': { opacity: '0', transform: 'scale(0.95)' },
          '100%': { opacity: '1', transform: 'scale(1)' },
        },
        hoverLift: {
          '0%': { transform: 'translateY(0) scale(1)' },
          '100%': { transform: 'translateY(-4px) scale(1.02)' },
        },
        glow: {
          '0%, 100%': { boxShadow: '0 0 20px rgba(16, 185, 129, 0.3)' },
          '50%': { boxShadow: '0 0 30px rgba(16, 185, 129, 0.6)' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-1000px 0' },
          '100%': { backgroundPosition: '1000px 0' },
        },
      },
      backdropBlur: {
        xs: '2px',
        '2xl': '40px',
      },
      backgroundImage: {
        'premium-gradient': 'linear-gradient(135deg, #10B981 0%, #06B6D4 100%)',
        'premium-gradient-dark': 'linear-gradient(135deg, #059669 0%, #0891B2 100%)',
        'hero-gradient': 'linear-gradient(135deg, #10B981 0%, #84CC16 50%, #06B6D4 100%)',
      },
    },
  },
  plugins: [],
}

