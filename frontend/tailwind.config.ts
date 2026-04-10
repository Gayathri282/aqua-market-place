import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './app/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['DM Sans', 'system-ui', 'sans-serif'],
      },
      colors: {
        aqua: {
          50:  '#f0fbff',
          100: '#d4f0f8',   // main app background
          200: '#b0dff0',
          300: '#7bcbe6',
          400: '#3ab2d8',
          500: '#0e9abe',
          600: '#0882a3',
        },
        ink: '#0d1117',     // near-black for headings + CTA buttons
      },
      borderRadius: {
        '4xl': '2rem',
        '5xl': '2.5rem',
      },
      boxShadow: {
        'card':     '0 2px 16px 0 rgba(0,0,0,0.06)',
        'card-lg':  '0 8px 32px 0 rgba(0,0,0,0.10)',
        'pill':     '0 2px 8px 0 rgba(0,0,0,0.08)',
        'bottom':   '0 -4px 24px 0 rgba(0,0,0,0.08)',
      },
      animation: {
        'float':    'float 3s ease-in-out infinite',
        'fade-up':  'fadeUp 0.35s ease-out forwards',
        'shimmer':  'shimmer 1.6s ease-in-out infinite',
      },
      keyframes: {
        float: {
          '0%,100%': { transform: 'translateY(0)' },
          '50%':     { transform: 'translateY(-10px)' },
        },
        fadeUp: {
          from: { opacity: '0', transform: 'translateY(14px)' },
          to:   { opacity: '1', transform: 'translateY(0)' },
        },
        shimmer: {
          '0%':   { backgroundPosition: '200% 50%' },
          '100%': { backgroundPosition: '-200% 50%' },
        },
      },
      backgroundImage: {
        'shimmer-gradient': 'linear-gradient(90deg, #e2f4fa 25%, #cde9f2 50%, #e2f4fa 75%)',
      },
    },
  },
  plugins: [],
};

export default config;
