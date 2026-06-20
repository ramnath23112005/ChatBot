/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        discord: {
          50: '#f0f1f5',
          100: '#e0e2e8',
          200: '#c4c8d4',
          300: '#a0a6b8',
          400: '#7c839e',
          500: '#606885',
          600: '#4a5069',
          700: '#3c4156',
          800: '#313440',
          900: '#1e1f26',
          950: '#131318',
        },
        primary: {
          50: '#eff6ff',
          100: '#dbeafe',
          200: '#bfdbfe',
          300: '#93c5fd',
          400: '#60a5fa',
          500: '#3b82f6',
          600: '#2563eb',
          700: '#1d4ed8',
          800: '#1e40af',
          900: '#1e3a8a',
        },
      },
    },
  },
  plugins: [],
};
