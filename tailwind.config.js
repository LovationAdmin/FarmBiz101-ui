/** @type {import('tailwindcss').Config} */
const token = (name) => `rgb(var(--${name}) / <alpha-value>)`;

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  // Entry colours are picked from the kind (income / expense) at runtime.
  safelist: ['bg-maize text-ink', 'bg-maize', 'bg-earth', 'bg-sky', 'bg-coral', 'bg-indigo', 'bg-brand-2', 'bg-night', 'text-ink', 'text-white', 'text-income', 'text-expense', 'border-income', 'border-expense', 'bg-income-soft', 'bg-expense-soft', 'bg-income', 'bg-expense'],
  theme: {
    extend: {
      colors: {
        bg: token('bg'),
        surface: token('surface'),
        sunken: token('sunken'),
        ink: token('ink'),
        muted: token('muted'),
        faint: token('faint'),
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
        marigold: token('marigold'),
        indigo: token('indigo'),
        night: token('night'),
        earth: token('earth'),
        sky: token('sky'),
        coral: token('coral'),
        maize: token('maize'),
      },
      borderRadius: { xl: '14px', '2xl': '18px', '3xl': '24px' },
      boxShadow: {
        // Quiet and neutral: depth from hairlines, a soft shadow only on what floats.
        card: '0 1px 2px rgb(27 27 58 / 0.05), 0 2px 8px rgb(27 27 58 / 0.04)',
        lift: '0 2px 4px rgb(27 27 58 / 0.06), 0 8px 20px rgb(27 27 58 / 0.08)',
      },
      fontFamily: {
        sans: ['Bricolage Grotesque Variable', 'Roboto', 'system-ui', '-apple-system', 'Segoe UI', 'Noto Sans', 'sans-serif'],
      },
    },
  },
  future: { hoverOnlyWhenSupported: true },
  plugins: [],
};
