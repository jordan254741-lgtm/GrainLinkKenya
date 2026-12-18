/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#E8F5E9',
          100: '#C8E6C9',
          200: '#A5D6A7',
          300: '#81C784',
          400: '#4CAF50',
          500: '#2E7D32',
          600: '#256628',
          700: '#1B5E20',
          800: '#144316',
          900: '#0D2F10',
        },
        harvest: {
          50: '#FFF8E1',
          100: '#FFECB3',
          200: '#FFE082',
          300: '#FFD54F',
          400: '#FFCA28',
          500: '#F9A825',
          600: '#F57F17',
          700: '#E65100',
        },
        canvas: '#F6F7F2',
      },
      fontFamily: {
        sans: [
          'system-ui',
          '-apple-system',
          'Segoe UI',
          'Roboto',
          'Helvetica Neue',
          'Arial',
          'sans-serif',
        ],
      },
      boxShadow: {
        card: '0 1px 2px rgba(13, 47, 16, 0.06), 0 4px 14px rgba(13, 47, 16, 0.05)',
        nav: '0 -2px 12px rgba(13, 47, 16, 0.08)',
      },
      screens: {
        xs: '380px',
      },
    },
  },
  plugins: [],
}
