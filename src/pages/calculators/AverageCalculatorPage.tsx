import React, { useMemo, useState } from 'react';
import { Divide, Info } from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader';
import { FormField, inputClassName } from '../../components/common/FormField';
import { calculateStatistics } from '../../services/calculatorService';

export const AverageCalculatorPage: React.FC = () => {
  const [rawInput, setRawInput] = useState('12, 18, 24, 30, 36, 42');

  const parsed = useMemo(() => {
    const tokens = rawInput
      .split(/[\s,;]+/)
      .map((t) => t.trim())
      .filter(Boolean);
    if (tokens.length === 0) return { error: 'Enter at least one number separated by commas or spaces.' };
    const nums = tokens.map(Number);
    if (nums.some((n) => !Number.isFinite(n))) {
      return { error: 'One or more entries are not valid numbers.' };
    }
    return { stats: calculateStatistics(nums) };
  }, [rawInput]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Average Calculator"
        subtitle="Calculate arithmetic, geometric, and harmonic means alongside median, mode, and sum."
        backTo="/calculators"
        backLabel="All Calculators"
        badge="Math"
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-navy-850 p-5 space-y-4">
          <FormField
            label="Dataset Numbers"
            hint="Separate values with commas, spaces, or line breaks."
          >
            <textarea
              rows={6}
              value={rawInput}
              onChange={(e) => setRawInput(e.target.value)}
              className={`${inputClassName} font-mono`}
            />
          </FormField>
        </div>

        <div className="lg:col-span-7 space-y-4">
          {parsed.error ? (
            <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-5 text-sm font-medium text-rose-500">
              {parsed.error}
            </div>
          ) : parsed.stats ? (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {[
                  { label: 'Arithmetic Mean', value: parsed.stats.mean.toFixed(4) },
                  {
                    label: 'Geometric Mean',
                    value: parsed.stats.geometricMean !== null ? parsed.stats.geometricMean.toFixed(4) : 'N/A (>0 only)',
                  },
                  {
                    label: 'Harmonic Mean',
                    value: parsed.stats.harmonicMean !== null ? parsed.stats.harmonicMean.toFixed(4) : 'N/A (>0 only)',
                  },
                  { label: 'Median', value: parsed.stats.median.toFixed(4) },
                  {
                    label: 'Mode',
                    value: parsed.stats.modes.length > 0 ? parsed.stats.modes.join(', ') : 'None (unique)',
                  },
                  { label: 'Sum (n = ' + parsed.stats.count + ')', value: parsed.stats.sum.toLocaleString() },
                ].map((card) => (
                  <div
                    key={card.label}
                    className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-navy-850 p-4"
                  >
                    <span className="text-[11px] font-medium text-slate-400 flex items-center gap-1">
                      <Divide className="h-3 w-3 text-brand-purple" />
                      {card.label}
                    </span>
                    <p className="mt-1.5 text-lg font-extrabold text-slate-900 dark:text-white break-words">
                      {card.value}
                    </p>
                  </div>
                ))}
              </div>

              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-navy-850 p-5 space-y-1.5">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                  <Info className="h-3.5 w-3.5 text-brand-blue" /> Formulas
                </h3>
                <p className="font-mono text-xs text-slate-600 dark:text-slate-300">
                  Arithmetic: (Σxᵢ) / n • Geometric: (∏xᵢ)^(1/n) • Harmonic: n / Σ(1/xᵢ)
                </p>
              </div>
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
};
