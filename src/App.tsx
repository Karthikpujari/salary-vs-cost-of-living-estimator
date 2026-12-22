import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  BookmarkPlus,
  Copy,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { CityInputCard } from './components/CityInputCard';
import { ComparisonVisuals } from './components/ComparisonVisuals';
import { VerdictBanner } from './components/VerdictBanner';
import { getCityById } from './data/cities';
import {
  CURRENCIES,
  formatMoney,
  fromUsd,
  toUsd,
  type CurrencyCode,
} from './data/currencies';
import {
  calculateComparison,
  validateInputs,
  type EstimatorInput,
  type HouseholdType,
  type HousingStyle,
} from './utils/calculator';

interface SavedScenario {
  id: string;
  label: string;
  savedAt: string;
  input: EstimatorInput;
  monthlyDeltaFormatted: string;
}

const STORAGE_KEY = 'col_estimator_scenarios_v1';

const APP_TITLE =
  import.meta.env.VITE_APP_TITLE || 'Salary vs. Cost of Living Estimator';
const DEFAULT_BASE_CITY = import.meta.env.VITE_DEFAULT_BASE_CITY || 'austin';
const DEFAULT_TARGET_CITY = import.meta.env.VITE_DEFAULT_TARGET_CITY || 'nyc';
const DEFAULT_CURRENCY =
  (import.meta.env.VITE_DEFAULT_CURRENCY as CurrencyCode) || 'USD';

function getInitialInput(): EstimatorInput {
  const baseCity = getCityById(DEFAULT_BASE_CITY);
  const targetCity = getCityById(DEFAULT_TARGET_CITY);

  return {
    currentCityId: baseCity.id,
    currentSalary: 120000,
    currentCurrency: baseCity.currency,
    currentTaxRate: baseCity.defaultTaxRate,

    targetCityId: targetCity.id,
    targetSalary: 165000,
    targetCurrency: targetCity.currency,
    targetTaxRate: targetCity.defaultTaxRate,

    household: 'single',
    housingStyle: 'center_1br',
    displayCurrency: CURRENCIES[DEFAULT_CURRENCY] ? DEFAULT_CURRENCY : 'USD',
    customCurrentHousingUSD: null,
    customTargetHousingUSD: null,
  };
}

export function App() {
  const [input, setInput] = useState<EstimatorInput>(getInitialInput);
  const [toast, setToast] = useState<string | null>(null);
  const [scenarios, setScenarios] = useState<SavedScenario[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? (JSON.parse(raw) as SavedScenario[]) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(scenarios));
    } catch {
      // Ignore storage quota errors
    }
  }, [scenarios]);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 2600);
  };

  const errors = useMemo(() => validateInputs(input), [input]);
  const result = useMemo(() => calculateComparison(input), [input]);

  const currentCity = result.current.city;
  const targetCity = result.target.city;

  const handleCityChange = (role: 'current' | 'target', cityId: string) => {
    const nextCity = getCityById(cityId);
    setInput((prev) => {
      if (role === 'current') {
        return {
          ...prev,
          currentCityId: nextCity.id,
          currentCurrency: nextCity.currency,
          currentTaxRate: nextCity.defaultTaxRate,
          customCurrentHousingUSD: null,
        };
      }
      return {
        ...prev,
        targetCityId: nextCity.id,
        targetCurrency: nextCity.currency,
        targetTaxRate: nextCity.defaultTaxRate,
        customTargetHousingUSD: null,
      };
    });
  };

  const handleSwap = () => {
    setInput((prev) => ({
      ...prev,
      currentCityId: prev.targetCityId,
      currentSalary: prev.targetSalary,
      currentCurrency: prev.targetCurrency,
      currentTaxRate: prev.targetTaxRate,
      customCurrentHousingUSD: prev.customTargetHousingUSD,

      targetCityId: prev.currentCityId,
      targetSalary: prev.currentSalary,
      targetCurrency: prev.currentCurrency,
      targetTaxRate: prev.currentTaxRate,
      customTargetHousingUSD: prev.customCurrentHousingUSD,
    }));
  };

  const handleReset = () => {
    setInput(getInitialInput());
    showToast('Reset to default baseline');
  };

  const handleSaveScenario = () => {
    const deltaDisplay = fromUsd(
      result.disposableMonthlyDeltaUSD,
      input.displayCurrency
    );
    const sign = deltaDisplay >= 0 ? '+' : '-';
    const formatted = `${sign}${formatMoney(
      Math.abs(deltaDisplay),
      input.displayCurrency
    )}/mo`;

    const item: SavedScenario = {
      id: `${Date.now()}`,
      label: `${currentCity.name.split(',')[0]} → ${targetCity.name.split(',')[0]}`,
      savedAt: new Date().toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      }),
      input,
      monthlyDeltaFormatted: formatted,
    };

    setScenarios((prev) => [item, ...prev].slice(0, 8));
    showToast('Scenario saved');
  };

  const handleCopySummary = async () => {
    const dc = input.displayCurrency;
    const fmt = (usd: number) => formatMoney(fromUsd(usd, dc), dc);
    const delta = result.disposableMonthlyDeltaUSD;
    const lines = [
      `${APP_TITLE}`,
      `${currentCity.name} (${formatMoney(input.currentSalary, input.currentCurrency)}) vs ${targetCity.name} (${formatMoney(input.targetSalary, input.targetCurrency)})`,
      `• Net Monthly Pay: ${fmt(result.current.netMonthlyUSD)} vs ${fmt(result.target.netMonthlyUSD)}`,
      `• Monthly Living Cost: ${fmt(result.current.monthlyExpensesUSD.total)} vs ${fmt(result.target.monthlyExpensesUSD.total)}`,
      `• Disposable Savings: ${fmt(result.current.disposableMonthlyUSD)} vs ${fmt(result.target.disposableMonthlyUSD)} (${delta >= 0 ? '+' : ''}${fmt(delta)}/mo)`,
      `• Break-Even Target Salary: ${formatMoney(result.equivalentTargetSalaryLocal, input.targetCurrency)}`,
    ];

    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      showToast('Comparison summary copied to clipboard');
    } catch {
      showToast('Unable to access clipboard');
    }
  };

  const equivalentHint = formatMoney(
    result.equivalentTargetSalaryLocal,
    input.targetCurrency
  );

  const curHousingDisplay = Math.round(
    fromUsd(result.current.monthlyExpensesUSD.housing, input.displayCurrency)
  );
  const tgtHousingDisplay = Math.round(
    fromUsd(result.target.monthlyExpensesUSD.housing, input.displayCurrency)
  );

  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="header-title-group">
          <h1>{APP_TITLE}</h1>
          <p>
            Compare job offers and salaries across global cities adjusted for
            taxes, housing, groceries, and real monthly disposable savings.
          </p>
        </div>

        <div className="header-actions">
          <button
            type="button"
            id="save-scenario-btn"
            className="btn"
            onClick={handleSaveScenario}
          >
            <BookmarkPlus size={16} />
            Save
          </button>
          <button
            type="button"
            id="copy-summary-btn"
            className="btn"
            onClick={handleCopySummary}
          >
            <Copy size={16} />
            Copy Summary
          </button>
          <button
            type="button"
            id="reset-btn"
            className="btn btn-ghost"
            onClick={handleReset}
          >
            <RotateCcw size={16} />
            Reset
          </button>
        </div>
      </header>

      <div className="controls-strip" role="region" aria-label="Lifestyle and display settings">
        <div className="control-group">
          <span className="control-label">Household</span>
          <div className="segmented" role="group" aria-label="Household size">
            {(
              [
                ['single', 'Single'],
                ['couple', 'Couple'],
                ['family', 'Family'],
              ] as [HouseholdType, string][]
            ).map(([val, label]) => (
              <button
                key={val}
                type="button"
                className={input.household === val ? 'active' : ''}
                onClick={() => setInput((p) => ({ ...p, household: val }))}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="control-group">
          <span className="control-label">Housing</span>
          <div className="segmented" role="group" aria-label="Housing preference">
            {(
              [
                ['center_1br', '1BR Center'],
                ['suburb_1br', '1BR Suburb'],
                ['family_2br', '2-3BR Home'],
              ] as [HousingStyle, string][]
            ).map(([val, label]) => (
              <button
                key={val}
                type="button"
                className={input.housingStyle === val ? 'active' : ''}
                onClick={() =>
                  setInput((p) => ({
                    ...p,
                    housingStyle: val,
                    customCurrentHousingUSD: null,
                    customTargetHousingUSD: null,
                  }))
                }
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="control-group">
          <label htmlFor="display-currency" className="control-label">
            Display In
          </label>
          <select
            id="display-currency"
            className="select-control mono"
            style={{ width: '105px', padding: '6px 10px', fontSize: '0.84rem' }}
            value={input.displayCurrency}
            onChange={(e) =>
              setInput((p) => ({
                ...p,
                displayCurrency: e.target.value as CurrencyCode,
              }))
            }
          >
            {Object.values(CURRENCIES).map((curr) => (
              <option key={curr.code} value={curr.code}>
                {curr.code}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="comparison-inputs">
        <CityInputCard
          role="current"
          city={currentCity}
          salary={input.currentSalary}
          currency={input.currentCurrency}
          taxRate={input.currentTaxRate}
          salaryError={errors.currentSalary}
          taxError={errors.currentTaxRate}
          onCityChange={(id) => handleCityChange('current', id)}
          onSalaryChange={(val) =>
            setInput((p) => ({ ...p, currentSalary: val }))
          }
          onCurrencyChange={(curr) =>
            setInput((p) => ({ ...p, currentCurrency: curr }))
          }
          onTaxRateChange={(rate) =>
            setInput((p) => ({ ...p, currentTaxRate: rate }))
          }
        />

        <div className="swap-column">
          <button
            type="button"
            id="swap-cities-btn"
            className="swap-btn"
            title="Swap current and target cities"
            aria-label="Swap current and target cities"
            onClick={handleSwap}
          >
            <ArrowLeftRight size={18} />
          </button>
        </div>

        <CityInputCard
          role="target"
          city={targetCity}
          salary={input.targetSalary}
          currency={input.targetCurrency}
          taxRate={input.targetTaxRate}
          salaryError={errors.targetSalary}
          taxError={errors.targetTaxRate}
          equivalentHint={equivalentHint}
          onApplyEquivalent={() =>
            setInput((p) => ({
              ...p,
              targetSalary: result.equivalentTargetSalaryLocal,
            }))
          }
          onCityChange={(id) => handleCityChange('target', id)}
          onSalaryChange={(val) =>
            setInput((p) => ({ ...p, targetSalary: val }))
          }
          onCurrencyChange={(curr) =>
            setInput((p) => ({ ...p, targetCurrency: curr }))
          }
          onTaxRateChange={(rate) =>
            setInput((p) => ({ ...p, targetTaxRate: rate }))
          }
        />
      </div>

      <VerdictBanner
        result={result}
        displayCurrency={input.displayCurrency}
        targetCurrency={input.targetCurrency}
      />

      <ComparisonVisuals
        result={result}
        displayCurrency={input.displayCurrency}
      />

      <div className="secondary-grid">
        <section className="card" aria-label="Custom housing rent overrides">
          <h3 className="section-title">Fine-Tune Monthly Rent</h3>
          <p className="section-subtitle">
            Override city baseline rent in {input.displayCurrency} if you already
            have specific housing quotes.
          </p>

          <div className="form-row-2">
            <div className="field">
              <label htmlFor="custom-cur-rent">
                {currentCity.name.split(',')[0]} Rent ({input.displayCurrency}/mo)
              </label>
              <input
                id="custom-cur-rent"
                type="number"
                min={0}
                step={50}
                className="input-control mono"
                value={curHousingDisplay}
                onChange={(e) => {
                  const val = Math.max(0, Number(e.target.value) || 0);
                  setInput((p) => ({
                    ...p,
                    customCurrentHousingUSD: toUsd(val, p.displayCurrency),
                  }));
                }}
              />
            </div>

            <div className="field">
              <label htmlFor="custom-tgt-rent">
                {targetCity.name.split(',')[0]} Rent ({input.displayCurrency}/mo)
              </label>
              <input
                id="custom-tgt-rent"
                type="number"
                min={0}
                step={50}
                className="input-control mono"
                value={tgtHousingDisplay}
                onChange={(e) => {
                  const val = Math.max(0, Number(e.target.value) || 0);
                  setInput((p) => ({
                    ...p,
                    customTargetHousingUSD: toUsd(val, p.displayCurrency),
                  }));
                }}
              />
            </div>
          </div>

          {(input.customCurrentHousingUSD !== null ||
            input.customTargetHousingUSD !== null) && (
            <button
              type="button"
              className="equiv-action"
              style={{ marginTop: '12px' }}
              onClick={() =>
                setInput((p) => ({
                  ...p,
                  customCurrentHousingUSD: null,
                  customTargetHousingUSD: null,
                }))
              }
            >
              Restore city index rent baselines
            </button>
          )}
        </section>

        <section className="card" aria-label="Saved scenarios">
          <div className="card-header" style={{ marginBottom: '12px' }}>
            <div>
              <h3 className="section-title">Saved Scenarios</h3>
              <p className="section-subtitle" style={{ marginBottom: 0 }}>
                Stored locally in your browser for quick offer comparisons.
              </p>
            </div>
          </div>

          {scenarios.length === 0 ? (
            <p className="section-subtitle" style={{ margin: 0 }}>
              No saved scenarios yet. Click <strong>Save</strong> above to
              bookmark a comparison.
            </p>
          ) : (
            <div className="scenario-list">
              {scenarios.map((item) => (
                <div key={item.id} className="scenario-item">
                  <div className="scenario-meta">
                    <span className="scenario-title">{item.label}</span>
                    <span className="scenario-sub mono">
                      {item.monthlyDeltaFormatted} · Saved {item.savedAt}
                    </span>
                  </div>
                  <div style={{ display: 'flex', gap: '6px' }}>
                    <button
                      type="button"
                      className="btn btn-sm"
                      onClick={() => {
                        setInput(item.input);
                        showToast(`Loaded ${item.label}`);
                      }}
                    >
                      Load
                    </button>
                    <button
                      type="button"
                      className="btn btn-sm btn-ghost"
                      aria-label={`Delete ${item.label}`}
                      onClick={() =>
                        setScenarios((prev) =>
                          prev.filter((s) => s.id !== item.id)
                        )
                      }
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {toast && (
        <div className="toast" role="status" aria-live="polite">
          {toast}
        </div>
      )}
    </div>
  );
}

export default App;
