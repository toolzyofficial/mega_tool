import React, { useMemo, useState } from 'react';
import { Flame, Info } from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader';
import { FormField, inputClassName } from '../../components/common/FormField';
import { calculateBMR } from '../../services/calculatorService';

export const BMRCalculatorPage: React.FC = () => {
  const [sex, setSex] = useState<'male' | 'female'>('male');
  const [age, setAge] = useState('28');
  const [weightKg, setWeightKg] = useState('72');
  const [heightCm, setHeightCm] = useState('176');

  const result = useMemo(() => {
    const a = parseFloat(age);
    const w = parseFloat(weightKg);
    const h = parseFloat(heightCm);
    if (!Number.isFinite(a) || a < 10 || a > 120) return { error: 'Age must be between 10 and 120 years.' };
    if (!Number.isFinite(w) || w < 20 || w > 350) return { error: 'Weight must be between 20 and 350 kg.' };
    if (!Number.isFinite(h) || h < 80 || h > 250) return { error: 'Height must be between 80 and 250 cm.' };
    return { data: calculateBMR({ weightKg: w, heightCm: h, ageYears: a, sex }) };
  }, [age, heightCm, sex, weightKg]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="BMR Calculator"
        subtitle="Calculate your Basal Metabolic Rate — daily calories burned at complete rest."
        backTo="/calculators"
        backLabel="All Calculators"
        badge="Metabolism"
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-navy-850 p-5 space-y-4">
          <FormField label="Biological Sex">
            <select
              value={sex}
              onChange={(e) => setSex(e.target.value as 'male' | 'female')}
              className={inputClassName}
            >
              <option value="male">Male</option>
              <option value="female">Female</option>
            </select>
          </FormField>
          <FormField label="Age (years)">
            <input type="number" value={age} onChange={(e) => setAge(e.target.value)} className={inputClassName} />
          </FormField>
          <FormField label="Weight (kg)">
            <input type="number" step="0.1" value={weightKg} onChange={(e) => setWeightKg(e.target.value)} className={inputClassName} />
          </FormField>
          <FormField label="Height (cm)">
            <input type="number" step="0.5" value={heightCm} onChange={(e) => setHeightCm(e.target.value)} className={inputClassName} />
          </FormField>
        </div>

        <div className="lg:col-span-7 space-y-4">
          {result.error ? (
            <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-5 text-sm font-medium text-rose-500">
              {result.error}
            </div>
          ) : result.data ? (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-navy-850 p-5">
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-brand-purple dark:text-violet-300">
                    <Flame className="h-4 w-4" /> Mifflin-St Jeor (Recommended)
                  </div>
                  <p className="mt-3 text-3xl font-extrabold text-slate-900 dark:text-white">
                    {Math.round(result.data.mifflinStJeor).toLocaleString()}
                    <span className="ml-1.5 text-sm font-medium text-slate-400">kcal/day</span>
                  </p>
                </div>

                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-navy-850 p-5">
                  <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
                    Revised Harris-Benedict
                  </div>
                  <p className="mt-3 text-3xl font-extrabold text-slate-900 dark:text-white">
                    {Math.round(result.data.harrisBenedict).toLocaleString()}
                    <span className="ml-1.5 text-sm font-medium text-slate-400">kcal/day</span>
                  </p>
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-navy-850 p-5 space-y-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                  <Info className="h-3.5 w-3.5 text-brand-blue" /> Formula Explanation
                </h3>
                <p className="font-mono text-xs text-slate-700 dark:text-slate-300">
                  Mifflin-St Jeor: BMR = 10·W(kg) + 6.25·H(cm) − 5·Age + {sex === 'male' ? '5' : '(−161)'}
                </p>
                <p className="font-mono text-xs text-slate-700 dark:text-slate-300">
                  Harris-Benedict: {sex === 'male' ? '88.362 + 13.397W + 4.799H − 5.677A' : '447.593 + 9.247W + 3.098H − 4.330A'}
                </p>
              </div>
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
};
