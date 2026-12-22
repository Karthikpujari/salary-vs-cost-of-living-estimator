import { TrendingUp, TrendingDown, Minus } from 'lucide-react';
import { formatMoney, fromUsd, type CurrencyCode } from '../data/currencies';
import type { ComparisonResult } from '../utils/calculator';

interface VerdictBannerProps {
  result: ComparisonResult;
  displayCurrency: CurrencyCode;
  targetCurrency: CurrencyCode;
}

export function VerdictBanner({
  result,
  displayCurrency,
  targetCurrency,
}: VerdictBannerProps) {
  const deltaDisplay = fromUsd(result.disposableMonthlyDeltaUSD, displayCurrency);
  const absDeltaFormatted = formatMoney(Math.abs(deltaDisplay), displayCurrency);
  const equivLocalFormatted = formatMoney(
    result.equivalentTargetSalaryLocal,
    targetCurrency
  );

  const isClose = Math.abs(result.disposableMonthlyDeltaUSD) < 75;
  const status: 'positive' | 'negative' | 'neutral' = isClose
    ? 'neutral'
    : result.disposableMonthlyDeltaUSD > 0
      ? 'positive'
      : 'negative';

  const colPctDiff = Math.round((result.colRatio - 1) * 100);
  const colDirection =
    colPctDiff === 0
      ? 'identical living costs'
      : colPctDiff > 0
        ? `${colPctDiff}% higher living costs`
        : `${Math.abs(colPctDiff)}% lower living costs`;

  return (
    <section
      className={`verdict-banner ${status}`}
      aria-live="polite"
      aria-label="Purchasing power verdict"
    >
      <div>
        <div className="verdict-status">
          {status === 'positive' && <TrendingUp size={16} />}
          {status === 'negative' && <TrendingDown size={16} />}
          {status === 'neutral' && <Minus size={16} />}
          {status === 'positive'
            ? 'Net Purchasing Power Gain'
            : status === 'negative'
              ? 'Net Purchasing Power Loss'
              : 'Roughly Equivalent Purchasing Power'}
        </div>

        <h2 className="verdict-headline">
          {status === 'positive' && (
            <>
              +{absDeltaFormatted}/mo more disposable savings in {result.target.city.name}
            </>
          )}
          {status === 'negative' && (
            <>
              -{absDeltaFormatted}/mo less disposable savings in {result.target.city.name}
            </>
          )}
          {status === 'neutral' && (
            <>
              Within {absDeltaFormatted}/mo of your current disposable savings
            </>
          )}
        </h2>

        <p className="verdict-sub">
          {result.target.city.name} has <strong>{colDirection}</strong> than{' '}
          {result.current.city.name} for your household profile. To match your
          current monthly savings, you need at least{' '}
          <strong className="mono">{equivLocalFormatted}</strong> gross in{' '}
          {result.target.city.name}.
        </p>
      </div>

      <div className="verdict-metrics">
        <div className="metric-box">
          <div className="metric-box-label">Break-Even Target Salary</div>
          <div className="metric-box-value mono">{equivLocalFormatted}</div>
        </div>
        <div className="metric-box">
          <div className="metric-box-label">Target Savings Rate</div>
          <div className="metric-box-value mono">
            {result.target.savingsRatePct.toFixed(1)}%
          </div>
        </div>
        <div className="metric-box">
          <div className="metric-box-label">Living Cost Ratio</div>
          <div className="metric-box-value mono">{result.colRatio.toFixed(2)}×</div>
        </div>
        <div className="metric-box">
          <div className="metric-box-label">Annual Savings Delta</div>
          <div className="metric-box-value mono">
            {Math.abs(deltaDisplay * 12) < 0.5
              ? ''
              : result.disposableMonthlyDeltaUSD >= 0
                ? '+'
                : '-'}
            {formatMoney(Math.abs(deltaDisplay * 12), displayCurrency, {
              compact: true,
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
