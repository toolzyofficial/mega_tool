import React, { useMemo, useState } from 'react';
import { BarChart3, Info } from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader';
import { FormField, inputClassName } from '../../components/common/FormField';
import { calculateStatistics } from '../../services/calculatorService';

export const StatisticsCalculatorPage: React.FC = () => {
  const [rawInput, setRawInput] = useState('14, 18, 21, 21, 25, 29, 34, 40');

  const parsed = useMemo(() => {
    const tokens = rawInput
      .split(/[\s,;]+/)
      .map((t) => t.trim())
      .filter(Boolean);
    if (tokens.length === 0) return { error: 'Provide one or more numeric values.' };
    const nums = tokens.map(Number);
    if (nums.some((n) => !Number.isFinite(n))) {
      return { error: 'Invalid numeric entry detected.' };
    }
    return { stats: calculateStatistics(nums) };
  }, [rawInput]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Statistics Calculator"
        subtitle="Compute sample & population variance, standard deviation, quartiles, IQR, and range."
        backTo="/calculators"
        backLabel="All Calculators"
        badge="Statistics"
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-navy-850 p-5">
          <FormField
            label="Sample / Population Data"
            hint="Enter numbers separated by commas or spaces."
          >
            <textarea
              rows={7}
              value={rawInput}
              onChange={(e) => setRawInput(e.target.value)}
              className={`${inputClassName} font-mono`}
            />
          </FormField>
        </div>

        <div className="lg:col-span-8 space-y-4">
          {parsed.error ? (
            <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-5 text-sm font-medium text-rose-500">
              {parsed.error}
            </div>
          ) : parsed.stats ? (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {[
                  { label: 'Mean (μ / x̄)', value: parsed.stats.mean.toFixed(4) },
                  { label: 'Sample Std Dev (s)', value: parsed.stats.sampleStdDev.toFixed(4) },
                  { label: 'Pop. Std Dev (σ)', value: parsed.stats.populationStdDev.toFixed(4) },
                  { label: 'Sample Variance (s²)', value: parsed.stats.sampleVariance.toFixed(4) },
                  { label: 'Pop. Variance (σ²)', value: parsed.stats.populationVariance.toFixed(4) },
                  { label: 'Median (Q2)', value: parsed.stats.median.toFixed(4) },
                  { label: 'Q1 / Q3', value: `${parsed.stats.q1.toFixed(2)} / ${parsed.stats.q3.toFixed(2)}` },
                  { label: 'IQR (Q3 − Q1)', value: parsed.stats.iqr.toFixed(4) },
                  { label: 'Min / Max / Range', value: `${parsed.stats.min} / ${parsed.stats.max} / ${parsed.stats.range}` },
                ].map((m) => (
                  <div
                    key={m.label}
                    className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-navy-850 p-4"
                  >
                    <span className="text-[11px] font-medium text-slate-400 flex items-center gap-1">
                      <BarChart3 className="h-3 w-3 text-brand-blue" /> {m.label}
                    </span>
                    <p className="mt-1.5 text-base sm:text-lg font-extrabold text-slate-900 dark:text-white">
                      {m.value}
                    </p>
                  </div>
                ))}
              </div>

              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-navy-850 p-5 space-y-1.5">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                  <Info className="h-3.5 w-3.5 text-brand-blue" /> Statistical Formulas
                </h3>
                <p className="font-mono text-xs text-slate-600 dark:text-slate-300">
                  Sample Variance: s² = Σ(xᵢ − x̄)² / (n − 1) • Population Variance: σ² = Σ(xᵢ − μ)² / n
                </p>
              </div>
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
};
