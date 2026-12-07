/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        primary: {
          950: '#013233',
          900: '#023938',
          800: '#044C42',
          700: '#055A4B',
          600: '#08574A',
          500: '#055A4B',
          400: '#10B981',
          300: '#5CC1A3',
          200: '#CBECE2',
          100: '#E8F7F2',
          50: '#F2FAF7',
        },
        cashly: {
          bg: '#F8FAFC',
          surface: '#FFFFFF',
          border: '#E6EEF0',
          ink: '#0F172A',
          income: '#16A34A',
          expense: '#EF4444',
          warning: '#D97706',
          muted: '#64748B',
        },
      },
      fontFamily: {
        sans: ['"Inter"', '"Plus Jakarta Sans"', 'system-ui', '-apple-system', 'sans-serif'],
        heading: ['"Poppins"', '"Inter"', 'system-ui', 'sans-serif'],
        num: ['"Poppins"', '"Inter"', 'sans-serif'],
      },
      boxShadow: {
        card: '0 2px 10px rgba(15, 23, 42, 0.03)',
        hero: '0 2px 10px rgba(1, 50, 51, 0.08)',
        nav: '0 -2px 12px rgba(15, 23, 42, 0.04)',
        modal: '0 16px 40px rgba(1, 50, 51, 0.16)',
      },
    },
  },
  plugins: [],
}
