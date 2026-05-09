/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{html,ts,scss}'],
  theme: {
    extend: {
      colors: {
        bg: '#FAF7F2',
        surface: { DEFAULT: '#FFFFFF', alt: '#F4EFE6' },
        ink: { DEFAULT: '#0F172A', muted: '#475569', subtle: '#94A3B8' },
        hairline: { DEFAULT: '#E8E2D6', strong: '#D9D1BF' },
        accent: { DEFAULT: '#6B7F3A', soft: '#EFF1E3', deep: '#566532' },
        urgent: { DEFAULT: '#DC2626', soft: '#FEE2E2' },
        soon: { DEFAULT: '#D97706', soft: '#FEF3C7' },
        success: '#059669',
        error: '#B91C1C',
      },
      fontFamily: {
        sans: [
          'Inter',
          '-apple-system',
          'BlinkMacSystemFont',
          '"Segoe UI"',
          'system-ui',
          'sans-serif',
        ],
        mono: [
          'ui-monospace',
          'SFMono-Regular',
          '"SF Mono"',
          'monospace',
        ],
      },
      fontSize: {
        display: ['2.25rem', { lineHeight: '1.15', fontWeight: '700' }],
        h1: ['1.5rem', { lineHeight: '1.20', fontWeight: '700' }],
        h2: ['1.125rem', { lineHeight: '1.30', fontWeight: '600' }],
        body: ['1rem', { lineHeight: '1.45', fontWeight: '400' }],
        caption: ['0.875rem', { lineHeight: '1.40', fontWeight: '500' }],
        micro: ['0.75rem', { lineHeight: '1.35', fontWeight: '600' }],
      },
      spacing: {
        1: '4px',
        2: '8px',
        3: '12px',
        4: '16px',
        5: '20px',
        6: '24px',
        7: '32px',
        8: '40px',
        9: '48px',
        10: '64px',
      },
      borderRadius: {
        sm: '6px',
        md: '10px',
        lg: '14px',
        xl: '20px',
        pill: '9999px',
      },
      boxShadow: {
        card: '0 1px 2px rgba(0,0,0,0.04), 0 4px 12px rgba(0,0,0,0.04)',
        sheet: '0 -4px 24px rgba(0,0,0,0.08)',
        focus: '0 0 0 4px #EFF1E3',
        fab: '0 6px 16px rgba(86,101,50,0.32), 0 2px 4px rgba(0,0,0,0.08)',
      },
      transitionDuration: {
        150: '150ms',
        200: '200ms',
      },
      screens: {
        sm: '480px',
      },
    },
  },
  plugins: [],
};
