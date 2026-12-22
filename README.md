# Salary vs. Cost of Living Estimator

An interactive web application for comparing job offers and compensation packages across 22 global cities, normalized for effective taxes, housing, groceries, utilities, healthcare, and real monthly disposable savings.

## Features

- **Side-by-Side City & Offer Comparison**: Compare a baseline role and city against a target offer across North America, Europe, Asia-Pacific, and the Middle East.
- **Purchasing Power & Break-Even Solver**: Calculates the exact gross salary needed in the target city to match your current monthly disposable savings.
- **Household & Housing Profiles**: Adjust living cost multipliers for Single, Couple, or Family households and 1BR City Center, 1BR Suburb, or 2–3BR Home housing styles.
- **Multi-Currency Support**: Enter salaries in local currencies (`USD`, `EUR`, `GBP`, `CHF`, `CAD`, `INR`, `SGD`, `JPY`, `AUD`, `AED`) and normalize all charts and tables into any display currency.
- **Custom Overrides & Saved Scenarios**: Fine-tune monthly rent quotes, customize effective tax rates, swap cities in one click, copy a formatted summary, and save scenarios to `localStorage`.

## Tech Stack

- **Framework**: React 19 + TypeScript + Vite
- **Styling**: Vanilla CSS with custom properties and responsive grid/flex layouts
- **Icons**: `lucide-react`

## Project Structure

```text
src/
├── components/
│   ├── CityInputCard.tsx      # Baseline & target city/salary/tax input cards
│   ├── ComparisonVisuals.tsx  # Dual cash-flow bar chart & line-item breakdown table
│   └── VerdictBanner.tsx      # Purchasing power verdict & break-even summary
├── data/
│   ├── cities.ts              # 22-city cost-of-living, rent, and tax baseline dataset
│   └── currencies.ts          # Currency metadata, FX rates, and Intl formatting
├── utils/
│   └── calculator.ts          # Validation, tax & expense modeling, break-even solver
├── App.tsx                    # Main application state, overrides, & saved scenarios
├── index.css                  # Design tokens & responsive styles
└── main.tsx                   # React entry point
```

## Environment Variables

All environment variables are optional; sensible defaults are provided out of the box. To customize them locally, copy `.env.example` to `.env.local`:

```bash
cp .env.example .env.local
```

| Variable | Description | Default |
| --- | --- | --- |
| `VITE_APP_TITLE` | Application header title | `Salary vs. Cost of Living Estimator` |
| `VITE_DEFAULT_BASE_CITY` | Initial baseline city ID (e.g., `austin`, `nyc`, `london`, `bengaluru`) | `austin` |
| `VITE_DEFAULT_TARGET_CITY` | Initial target city ID | `nyc` |
| `VITE_DEFAULT_CURRENCY` | Default display currency code | `USD` |

## Getting Started

1. **Install dependencies**:
   ```bash
   npm install
   ```

2. **Run the development server**:
   ```bash
   npm run dev
   ```
   Open the local URL printed in your terminal (typically `http://localhost:5173`).

3. **Type-check and build for production**:
   ```bash
   npm run build
   ```
