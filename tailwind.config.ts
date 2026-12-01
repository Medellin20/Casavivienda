import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './app/**/*.{ts,tsx}',
    './components/**/*.{ts,tsx}',
    './hooks/**/*.{ts,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        // Tonos del logotipo Casavivienda.
        ink: {
          DEFAULT: '#0B1D42',
          50: '#F4F6FB',
          100: '#E5EAF4',
          200: '#CDD7E8',
          300: '#A5B5CF',
          400: '#7186A8',
          500: '#526787',
          600: '#344C70',
          700: '#203860',
          800: '#162B51',
          900: '#0B1D42',
          950: '#051332',
        },
        canal: {
          DEFAULT: '#835400',
          50: '#FFF8E6',
          100: '#F9EDCB',
          200: '#F7D77F',
          300: '#F0BC46',
          400: '#D79A23',
          500: '#B57A0F',
          600: '#835400',
          700: '#704700',
          800: '#5B3900',
          900: '#452A00',
        },
        brick: {
          DEFAULT: '#B31227',
          50: '#FFF0EE',
          100: '#FBDDD9',
          200: '#F5B5AE',
          300: '#E98A80',
          400: '#CC5348',
          500: '#B31227',
          600: '#8D241C',
          700: '#741C14',
          800: '#58120C',
        },
        sand: {
          DEFAULT: '#F6F7FB',
          50: '#FFFFFF',
          100: '#F6F7FB',
          200: '#EDF0F7',
          300: '#DAE1EE',
          400: '#B9C6DD',
        },
        status: {
          available: '#3C7660',
          reserved: '#B8862E',
          rented: '#6B7280',
          draft: '#9CA3AF',
        },
      },
      fontFamily: {
        sans: ['var(--font-open-sans)', 'system-ui', 'sans-serif'],
      },
      fontSize: {
        'display-lg': ['3.5rem', { lineHeight: '1.05', letterSpacing: '-0.02em', fontWeight: '700' }],
        'display-md': ['2.5rem', { lineHeight: '1.1', letterSpacing: '-0.015em', fontWeight: '700' }],
        'display-sm': ['1.875rem', { lineHeight: '1.2', letterSpacing: '-0.01em', fontWeight: '700' }],
        eyebrow: ['0.75rem', { lineHeight: '1', letterSpacing: '0.14em', fontWeight: '600' }],
      },
      borderRadius: {
        xl: '0.875rem',
        '2xl': '1.25rem',
        '3xl': '1.75rem',
      },
      boxShadow: {
        soft: '0 2px 8px -2px rgba(5,19,50,0.08), 0 1px 2px -1px rgba(5,19,50,0.06)',
        card: '0 4px 16px -4px rgba(5,19,50,0.10), 0 2px 6px -2px rgba(5,19,50,0.06)',
        lifted: '0 20px 40px -12px rgba(5,19,50,0.22)',
      },
      keyframes: {
        'fade-up': {
          '0%': { opacity: '0', transform: 'translateY(12px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'fade-in': {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-700px 0' },
          '100%': { backgroundPosition: '700px 0' },
        },
        marquee: {
          '0%': { transform: 'translateX(0)' },
          '100%': { transform: 'translateX(-50%)' },
        },
        'marquee-reverse': {
          '0%': { transform: 'translateX(-50%)' },
          '100%': { transform: 'translateX(0)' },
        },
      },
      animation: {
        'fade-up': 'fade-up 0.6s cubic-bezier(0.16,1,0.3,1) both',
        'fade-in': 'fade-in 0.4s ease-out both',
        shimmer: 'shimmer 1.6s linear infinite',
        marquee: 'marquee 34s linear infinite',
        'marquee-reverse': 'marquee-reverse 34s linear infinite',
      },
      backgroundImage: {
        'canal-line':
          'linear-gradient(90deg, transparent, rgba(181,122,15,0.18) 20%, rgba(181,122,15,0.18) 80%, transparent)',
      },
    },
  },
  plugins: [require('@tailwindcss/typography')],
};

export default config;
