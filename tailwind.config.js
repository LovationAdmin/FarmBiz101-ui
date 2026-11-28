/** @type {import('tailwindcss').Config} */
const token = (name) => `rgb(var(--${name}) / <alpha-value>)`;

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  // Entry colours are picked from the kind (income / expense) at runtime.
  safelist: ['text-income', 'text-expense', 'border-income', 'border-expense', 'bg-income-soft', 'bg-expense-soft'],
  theme: {
    extend: {
      colors: {
        bg: token('bg'),
        surface: token('surface'),
        sunken: token('sunken'),
        ink: token('ink'),
        muted: token('muted'),
        line: token('line'),
        brand: token('brand'),
        'brand-ink': token('brand-ink'),
        'brand-soft': token('brand-soft'),
        income: token('income'),
        'income-soft': token('income-soft'),
        expense: token('expense'),
        'expense-soft': token('expense-soft'),
        harvest: token('harvest'),
        board: token('board'),
        'board-line': token('board-line'),
        chalk: token('chalk'),
        'chalk-dim': token('chalk-dim'),
        'chalk-income': token('chalk-income'),
        'chalk-expense': token('chalk-expense'),
      },
      borderRadius: { xl: '14px', '2xl': '20px' },
      fontFamily: {
        num: ['"Board Numerals"', 'system-ui', 'sans-serif'],
        sans: ['system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'Noto Sans', 'sans-serif'],
      },
    },
  },
  future: { hoverOnlyWhenSupported: true },
  plugins: [],
};
