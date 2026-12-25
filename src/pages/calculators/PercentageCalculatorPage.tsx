import React, { useState } from 'react';
import { Percent } from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader';
import { FormField, inputClassName } from '../../components/common/FormField';

export const PercentageCalculatorPage: React.FC = () => {
  const [p1, setP1] = useState('15');
  const [v1, setV1] = useState('240');

  const [part, setPart] = useState('45');
  const [whole, setWhole] = useState('180');

  const [fromVal, setFromVal] = useState('120');
  const [toVal, setToVal] = useState('150');

  const res1 = (() => {
    const a = parseFloat(p1);
    const b = parseFloat(v1);
    return Number.isFinite(a) && Number.isFinite(b) ? (a / 100) * b : null;
  })();

  const res2 = (() => {
    const a = parseFloat(part);
    const b = parseFloat(whole);
    return Number.isFinite(a) && Number.isFinite(b) && b !== 0 ? (a / b) * 100 : null;
  })();

  const res3 = (() => {
    const a = parseFloat(fromVal);
    const b = parseFloat(toVal);
    return Number.isFinite(a) && Number.isFinite(b) && a !== 0 ? ((b - a) / Math.abs(a)) * 100 : null;
  })();

  return (
    <div className="space-y-6">
      <PageHeader
        title="Percentage Calculator"
        subtitle="Solve percentage of a number, ratio-to-percent, and percentage change with clear formulas."
        backTo="/calculators"
        backLabel="All Calculators"
        badge="Math"
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-navy-850 p-5 space-y-4">
          <h2 className="text-sm font-bold flex items-center gap-2">
            <Percent className="h-4 w-4 text-brand-purple" /> What is X% of Y?
          </h2>
          <FormField label="Percentage X (%)">
            <input type="number" value={p1} onChange={(e) => setP1(e.target.value)} className={inputClassName} />
          </FormField>
          <FormField label="Value Y">
            <input type="number" value={v1} onChange={(e) => setV1(e.target.value)} className={inputClassName} />
          </FormField>
          <div className="rounded-xl bg-slate-50 dark:bg-navy-900 p-4 border border-slate-100 dark:border-slate-800">
            <span className="text-xs text-slate-400 block">Result</span>
            <span className="text-2xl font-extrabold text-slate-900 dark:text-white">
              {res1 !== null ? res1.toLocaleString(undefined, { maximumFractionDigits: 4 }) : 'Invalid input'}
            </span>
            <p className="mt-1 font-mono text-[11px] text-slate-500">Formula: (X / 100) × Y</p>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-navy-850 p-5 space-y-4">
          <h2 className="text-sm font-bold flex items-center gap-2">
            <Percent className="h-4 w-4 text-brand-blue" /> X is what % of Y?
          </h2>
          <FormField label="Part X">
            <input type="number" value={part} onChange={(e) => setPart(e.target.value)} className={inputClassName} />
          </FormField>
          <FormField label="Whole Y (≠ 0)">
            <input type="number" value={whole} onChange={(e) => setWhole(e.target.value)} className={inputClassName} />
          </FormField>
          <div className="rounded-xl bg-slate-50 dark:bg-navy-900 p-4 border border-slate-100 dark:border-slate-800">
            <span className="text-xs text-slate-400 block">Result</span>
            <span className="text-2xl font-extrabold text-slate-900 dark:text-white">
              {res2 !== null ? `${res2.toFixed(2)}%` : 'Whole must be non-zero'}
            </span>
            <p className="mt-1 font-mono text-[11px] text-slate-500">Formula: (X / Y) × 100%</p>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-navy-850 p-5 space-y-4">
          <h2 className="text-sm font-bold flex items-center gap-2">
            <Percent className="h-4 w-4 text-emerald-500" /> Percentage Change
          </h2>
          <FormField label="Initial Value (≠ 0)">
            <input type="number" value={fromVal} onChange={(e) => setFromVal(e.target.value)} className={inputClassName} />
          </FormField>
          <FormField label="New Value">
            <input type="number" value={toVal} onChange={(e) => setToVal(e.target.value)} className={inputClassName} />
          </FormField>
          <div className="rounded-xl bg-slate-50 dark:bg-navy-900 p-4 border border-slate-100 dark:border-slate-800">
            <span className="text-xs text-slate-400 block">Change</span>
            <span
              className={`text-2xl font-extrabold ${
                res3 === null
                  ? 'text-rose-500'
                  : res3 >= 0
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-rose-500'
              }`}
            >
              {res3 !== null ? `${res3 >= 0 ? '+' : ''}${res3.toFixed(2)}%` : 'Initial must be non-zero'}
            </span>
            <p className="mt-1 font-mono text-[11px] text-slate-500">Formula: ((New − Old) / |Old|) × 100%</p>
          </div>
        </div>
      </div>
    </div>
  );
};
