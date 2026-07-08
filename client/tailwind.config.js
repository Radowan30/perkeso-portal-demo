/** @type {import('tailwindcss').Config} */
// Theme is FROZEN: these tokens reproduce the original CDN `tailwind.config`
// (perkeso blue + gold) exactly. Do not change any value.
export default {
  content: [
    './index.html',
    './src/**/*.{js,jsx}',
    './src/markup/**/*.html',
  ],
  theme: {
    extend: {
      colors: {
        perkeso: { DEFAULT: '#005BAA', dark: '#004680', darker: '#003561', light: '#E6F0F9' },
        gold: { DEFAULT: '#F4A800', dark: '#D89400', light: '#FFF6E0' },
      },
      fontFamily: {
        sans: ['system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'Helvetica', 'Arial', 'sans-serif'],
      },
    },
  },
  // Belt-and-suspenders for classes the ported engine builds by string
  // concatenation (so JIT can't always see them as literal tokens).
  safelist: [
    'bg-perkeso', 'bg-perkeso-dark', 'bg-perkeso-darker', 'bg-perkeso-light',
    'text-perkeso', 'text-gold', 'text-gold-dark', 'bg-gold', 'bg-gold-light',
    'text-green-600', 'text-green-700', 'bg-green-50', 'bg-green-100',
    'text-red-400', 'text-red-600',
    'bar-green', 'bar-blue', 'bar-gold',
  ],
  plugins: [],
};
