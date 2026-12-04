/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        primary: {
          900: '#0F2747',
          800: '#163765',
          700: '#16448F',
          600: '#184FA8',
          500: '#1D5CC4',
          400: '#4982DF',
          300: '#8AB2EE',
          200: '#BDD6F7',
          100: '#DCE9FA',
          50: '#EDF4FC',
        },
        cashly: {
          bg: '#F4F7FB',
          surface: '#FFFFFF',
          border: '#DCE6F2',
          income: '#157A52',
          expense: '#C82832',
          warning: '#8A5300',
          muted: '#4A5B73',
        },
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'system-ui', '-apple-system', 'sans-serif'],
        num: ['"Space Grotesk"', '"Plus Jakarta Sans"', 'sans-serif'],
      },
      boxShadow: {
        nav: '0 8px 28px rgba(15, 39, 71, 0.14)',
        modal: '0 20px 50px rgba(15, 39, 71, 0.22)',
      },
    },
  },
  plugins: [],
}
