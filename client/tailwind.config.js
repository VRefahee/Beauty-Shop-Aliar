/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        beauty: {
          primary: '#EA3788',
          'primary-dark': '#B01F61',
          'primary-light': '#FDEBF3',
          secondary: '#FF6B8B',
          'secondary-dark': '#E04869',
          'secondary-light': '#FFF0F5',
          peach: '#FFA07A',
          charcoal: '#303030',
          gray: '#666666',
          'gray-light': '#999999',
          'border-dim': '#E0E0E0',
          bg: '#F6F6F6',
          surface: '#FFFFFF',
        },
      },
      borderRadius: {
        'card': '24px',
        'modal': '20px',
        'btn': '14px',
        'badge': '12px',
      },
      boxShadow: {
        'card': '0 4px 20px rgba(0, 0, 0, 0.04)',
        'card-hover': '0 12px 32px rgba(48, 48, 48, 0.08)',
        'glow-primary': '0 8px 24px rgba(234, 55, 136, 0.35)',
        'glow-secondary': '0 8px 24px rgba(255, 107, 139, 0.35)',
      },
      fontFamily: {
        sans: ['IRANSansX', 'Vazirmatn', 'system-ui', 'sans-serif'],
        satoshi: ['Satoshi', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
