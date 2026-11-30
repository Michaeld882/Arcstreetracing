/** @type {import('tailwindcss').Config} */
export default {
  content: [
    './index.html',
    './src/**/*.{js,ts,jsx,tsx}',
  ],
  theme: {
    extend: {
      fontFamily: {
        display: ['"Space Grotesk"', 'sans-serif'],
        sans: ['"DM Sans"', 'sans-serif'],
      },
      colors: {
        arc: {
          50: '#eaf2ff',
          100: '#cfe2ff',
          300: '#7cc4ff',
          400: '#4da3ff',
          500: '#2f6bff',
          600: '#2155d6',
          900: '#0b1530',
        },
      },
    },
  },
  plugins: [],
}
