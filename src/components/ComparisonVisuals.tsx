import { formatMoney, fromUsd, type CurrencyCode } from '../data/currencies';
import type { ComparisonResult } from '../utils/calculator';

interface ComparisonVisualsProps {
  result: ComparisonResult;
  displayCurrency: CurrencyCode;
}

export function ComparisonVisuals({
  result,
  displayCurrency,
}: ComparisonVisualsProps) {
  const conv = (usd: number) => fromUsd(usd, displayCurrency);
  const fmt = (usd: number) => formatMoney(conv(usd), displayCurrency);

  const cur = result.current;
  const tgt = result.target;

  const barMetrics = [
    {
      label: 'Net Take-Home (Monthly)',
      currentVal: cur.netMonthlyUSD,
      targetVal: tgt.netMonthlyUSD,
    },
    {
      label: 'Housing & Rent',
      currentVal: cur.monthlyExpensesUSD.housing,
      targetVal: tgt.monthlyExpensesUSD.housing,
    },
    {
      label: 'Non-Housing Living Costs',
      currentVal:
        cur.monthlyExpensesUSD.total - cur.monthlyExpensesUSD.housing,
      targetVal:
        tgt.monthlyExpensesUSD.total - tgt.monthlyExpensesUSD.housing,
    },
    {
      label: 'Disposable Savings (Monthly)',
      currentVal: cur.disposableMonthlyUSD,
      targetVal: tgt.disposableMonthlyUSD,
    },
  ];

  const maxScale = Math.max(
    1,
    ...barMetrics.flatMap((m) => [Math.abs(m.currentVal), Math.abs(m.targetVal)])
  );

  const tableRows = [
    {
      label: 'Gross Monthly Pay',
      curUSD: cur.grossMonthlyUSD,
      tgtUSD: tgt.grossMonthlyUSD,
      higherIsBetter: true,
    },
    {
      label: 'Estimated Taxes',
      curUSD: cur.taxesMonthlyUSD,
      tgtUSD: tgt.taxesMonthlyUSD,
      higherIsBetter: false,
    },
    {
      label: 'Net Take-Home Pay',
      curUSD: cur.netMonthlyUSD,
      tgtUSD: tgt.netMonthlyUSD,
      higherIsBetter: true,
    },
    {
      label: 'Housing / Rent',
      curUSD: cur.monthlyExpensesUSD.housing,
      tgtUSD: tgt.monthlyExpensesUSD.housing,
      higherIsBetter: false,
    },
    {
      label: 'Groceries & Food',
      curUSD: cur.monthlyExpensesUSD.groceries,
      tgtUSD: tgt.monthlyExpensesUSD.groceries,
      higherIsBetter: false,
    },
    {
      label: 'Utilities & Transit',
      curUSD: cur.monthlyExpensesUSD.utilitiesTransit,
      tgtUSD: tgt.monthlyExpensesUSD.utilitiesTransit,
      higherIsBetter: false,
    },
    {
      label: 'Healthcare & Lifestyle',
      curUSD: cur.monthlyExpensesUSD.healthcareLifestyle,
      tgtUSD: tgt.monthlyExpensesUSD.healthcareLifestyle,
      higherIsBetter: false,
    },
  ];

  return (
    <div className="analysis-grid">
      <section className="card" aria-label="Monthly cash flow comparison chart">
        <h3 className="section-title">Monthly Cash Flow Comparison</h3>
        <p className="section-subtitle">
          Normalized in {displayCurrency} per month across net pay, expenses, and savings.
        </p>

        <div className="bar-comparison-list">
          {barMetrics.map((item) => {
            const curPct = Math.min(
              100,
              Math.max(2, (Math.abs(item.currentVal) / maxScale) * 100)
            );
            const tgtPct = Math.min(
              100,
              Math.max(2, (Math.abs(item.targetVal) / maxScale) * 100)
            );

            return (
              <div key={item.label}>
                <div className="bar-row-header">
                  <span className="bar-row-name">{item.label}</span>
                  <span className="bar-row-values mono">
                    {fmt(item.currentVal)} vs {fmt(item.targetVal)}
                  </span>
                </div>
                <div className="dual-bar-track">
                  <div
                    className="bar-track"
                    title={`${cur.city.name}: ${fmt(item.currentVal)}`}
                  >
                    <div
                      className={`bar-fill ${item.currentVal < 0 ? 'negative' : 'current'}`}
                      style={{ width: `${curPct}%` }}
                    />
                  </div>
                  <div
                    className="bar-track"
                    title={`${tgt.city.name}: ${fmt(item.targetVal)}`}
                  >
                    <div
                      className={`bar-fill ${item.targetVal < 0 ? 'negative' : 'target'}`}
                      style={{ width: `${tgtPct}%` }}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <div className="legend-row">
          <span className="legend-item">
            <span className="legend-dot" style={{ background: 'var(--bar-current)' }} />
            {cur.city.name} (Current)
          </span>
          <span className="legend-item">
            <span className="legend-dot" style={{ background: 'var(--bar-target)' }} />
            {tgt.city.name} (Target)
          </span>
          <span className="legend-item">
            <span className="legend-dot" style={{ background: 'var(--accent-negative)' }} />
            Monthly Deficit
          </span>
        </div>
      </section>

      <section className="card" aria-label="Monthly line-item breakdown table">
        <h3 className="section-title">Line-Item Monthly Breakdown</h3>
        <p className="section-subtitle">
          Side-by-side monthly delta in {displayCurrency}.
        </p>

        <div style={{ overflowX: 'auto' }}>
          <table className="breakdown-table">
            <thead>
              <tr>
                <th>Category</th>
                <th className="num">{cur.city.name.split(',')[0]}</th>
                <th className="num">{tgt.city.name.split(',')[0]}</th>
                <th className="num">Delta</th>
              </tr>
            </thead>
            <tbody>
              {tableRows.map((row) => {
                const diff = row.tgtUSD - row.curUSD;
                const isGood = row.higherIsBetter ? diff >= 0 : diff <= 0;
                const diffClass =
                  Math.abs(diff) < 5 ? '' : isGood ? 'delta-pos' : 'delta-neg';
                const prefix = diff > 0 ? '+' : '';

                return (
                  <tr key={row.label}>
                    <td>{row.label}</td>
                    <td className="num mono">{fmt(row.curUSD)}</td>
                    <td className="num mono">{fmt(row.tgtUSD)}</td>
                    <td className={`num mono ${diffClass}`}>
                      {prefix}
                      {fmt(diff)}
                    </td>
                  </tr>
                );
              })}
              <tr className="total-row">
                <td>Disposable Savings</td>
                <td className="num mono">{fmt(cur.disposableMonthlyUSD)}</td>
                <td className="num mono">{fmt(tgt.disposableMonthlyUSD)}</td>
                <td
                  className={`num mono ${
                    result.disposableMonthlyDeltaUSD >= 0
                      ? 'delta-pos'
                      : 'delta-neg'
                  }`}
                >
                  {result.disposableMonthlyDeltaUSD >= 0 ? '+' : ''}
                  {fmt(result.disposableMonthlyDeltaUSD)}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
