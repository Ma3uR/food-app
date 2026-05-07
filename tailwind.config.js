/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{html,ts,scss}'],
  theme: {
    extend: {
      colors: {
        urgent: '#dc2626',
        soon: '#f59e0b',
        ok: '#16a34a',
      },
      screens: {
        sm: '480px',
      },
    },
  },
  plugins: [],
};
