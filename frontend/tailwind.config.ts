import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{js,ts,jsx,tsx,mdx}'],
  theme: {
    extend: {
      colors: {
        velvet: {
          white: 'rgb(var(--v-surface-rgb) / <alpha-value>)',
          milk: 'rgb(var(--v-bg-alt-rgb) / <alpha-value>)',
          mist: 'rgb(var(--v-mist-rgb) / <alpha-value>)',
          lavender: 'rgb(var(--v-lavender-rgb) / <alpha-value>)',
          plum: 'rgb(var(--v-plum-rgb) / <alpha-value>)',
          'plum-dark': 'rgb(var(--v-plum-dark-rgb) / <alpha-value>)',
          ink: 'rgb(var(--v-ink-rgb) / <alpha-value>)',
          muted: 'rgb(var(--v-muted-rgb) / <alpha-value>)',
          border: 'rgb(var(--v-border-rgb) / <alpha-value>)',
        },
      },
      fontFamily: {
        serif: ['var(--font-cormorant)', 'Georgia', 'serif'],
        sans: ['var(--font-manrope)', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        velvet: 'var(--v-shadow)',
        'velvet-lg': 'var(--v-shadow-lg)',
        glass: 'var(--v-shadow-glass)',
      },
      borderRadius: {
        '2xl': '1rem',
        '3xl': '1.5rem',
      },
    },
  },
  plugins: [],
};

export default config;
