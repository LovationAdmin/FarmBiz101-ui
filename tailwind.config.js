/** @type {import('tailwindcss').Config} */
const token = (name) => `rgb(var(--${name}) / <alpha-value>)`;

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  // Entry colours are picked from the kind (income / expense) at runtime.
  safelist: ['text-income', 'text-expense', 'border-income', 'border-expense', 'bg-income-soft', 'bg-expense-soft', 'bg-income', 'bg-expense'],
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
        'brand-2': token('brand-2'),
        'brand-ink': token('brand-ink'),
        'brand-soft': token('brand-soft'),
        income: token('income'),
        'income-soft': token('income-soft'),
        expense: token('expense'),
        'expense-soft': token('expense-soft'),
        harvest: token('harvest'),
        'harvest-soft': token('harvest-soft'),
      },
      borderRadius: { xl: '14px', '2xl': '20px', '3xl': '28px' },
      boxShadow: {
        card: '0 1px 2px rgb(27 38 29 / 0.06), 0 6px 16px rgb(27 38 29 / 0.07)',
        lift: '0 2px 4px rgb(27 38 29 / 0.08), 0 12px 28px rgb(46 125 50 / 0.22)',
      },
      fontFamily: {
        sans: ['Roboto', 'system-ui', '-apple-system', 'Segoe UI', 'Noto Sans', 'sans-serif'],
      },
    },
  },
  future: { hoverOnlyWhenSupported: true },
  plugins: [],
};
