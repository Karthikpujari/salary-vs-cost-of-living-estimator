import { CITIES, type CityData } from '../data/cities';
import { CURRENCIES, type CurrencyCode } from '../data/currencies';

interface CityInputCardProps {
  role: 'current' | 'target';
  city: CityData;
  salary: number;
  currency: CurrencyCode;
  taxRate: number;
  salaryError?: string;
  taxError?: string;
  equivalentHint?: string;
  onApplyEquivalent?: () => void;
  onCityChange: (cityId: string) => void;
  onSalaryChange: (salary: number) => void;
  onCurrencyChange: (currency: CurrencyCode) => void;
  onTaxRateChange: (taxRate: number) => void;
}

const REGIONS: CityData['region'][] = [
  'North America',
  'Europe',
  'Asia-Pacific',
  'Middle East',
];

export function CityInputCard({
  role,
  city,
  salary,
  currency,
  taxRate,
  salaryError,
  taxError,
  equivalentHint,
  onApplyEquivalent,
  onCityChange,
  onSalaryChange,
  onCurrencyChange,
  onTaxRateChange,
}: CityInputCardProps) {
  const isCurrent = role === 'current';
  const idPrefix = isCurrent ? 'current' : 'target';

  return (
    <section className="card" aria-labelledby={`${idPrefix}-card-title`}>
      <div className="card-header">
        <div>
          <div className="card-eyebrow">
            {isCurrent ? 'Baseline Location' : 'Target Offer'}
          </div>
          <h2 id={`${idPrefix}-card-title`} className="card-title">
            {isCurrent ? 'Current Role & City' : 'New Role & City'}
          </h2>
        </div>
        <span className="index-badge" title="Cost of Living Index (New York = 100)">
          COL {city.colIndex}
        </span>
      </div>

      <div className="form-grid">
        <div className="field">
          <label htmlFor={`${idPrefix}-city`}>
            City
            <span className="field-hint">Rent index: {city.rentIndex}</span>
          </label>
          <select
            id={`${idPrefix}-city`}
            className="select-control"
            value={city.id}
            onChange={(e) => onCityChange(e.target.value)}
          >
            {REGIONS.map((region) => (
              <optgroup key={region} label={region}>
                {CITIES.filter((c) => c.region === region).map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.country})
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </div>

        <div className="field">
          <label htmlFor={`${idPrefix}-salary`}>
            Gross Annual Salary
            <span className="field-hint">Before taxes</span>
          </label>
          <div className="salary-input-wrap">
            <input
              id={`${idPrefix}-salary`}
              type="number"
              min={0}
              step={1000}
              className={`input-control mono ${salaryError ? 'has-error' : ''}`}
              value={Number.isNaN(salary) ? '' : salary}
              onChange={(e) => {
                const val = e.target.value === '' ? 0 : Number(e.target.value);
                onSalaryChange(val);
              }}
              placeholder="e.g. 120000"
            />
            <select
              id={`${idPrefix}-currency`}
              aria-label={`${isCurrent ? 'Current' : 'Target'} salary currency`}
              className="select-control mono"
              value={currency}
              onChange={(e) => onCurrencyChange(e.target.value as CurrencyCode)}
            >
              {Object.values(CURRENCIES).map((curr) => (
                <option key={curr.code} value={curr.code}>
                  {curr.code}
                </option>
              ))}
            </select>
          </div>
          {salaryError && <span className="error-text">{salaryError}</span>}
          {!isCurrent && equivalentHint && onApplyEquivalent && (
            <button
              type="button"
              id="apply-equivalent-btn"
              className="equiv-action"
              onClick={onApplyEquivalent}
            >
              Set to break-even salary ({equivalentHint})
            </button>
          )}
        </div>

        <div className="form-row-2">
          <div className="field">
            <label htmlFor={`${idPrefix}-tax`}>
              Effective Tax Rate (%)
              <span className="field-hint">Default: {city.defaultTaxRate}%</span>
            </label>
            <input
              id={`${idPrefix}-tax`}
              type="number"
              min={0}
              max={65}
              step={0.5}
              className={`input-control mono ${taxError ? 'has-error' : ''}`}
              value={Number.isNaN(taxRate) ? '' : taxRate}
              onChange={(e) => {
                const val = e.target.value === '' ? 0 : Number(e.target.value);
                onTaxRateChange(val);
              }}
            />
            {taxError && <span className="error-text">{taxError}</span>}
          </div>

          <div className="field">
            <label>City Baseline</label>
            <button
              type="button"
              className="btn btn-sm"
              style={{ height: '41px', justifyContent: 'center' }}
              onClick={() => onTaxRateChange(city.defaultTaxRate)}
            >
              Reset tax to {city.defaultTaxRate}%
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
