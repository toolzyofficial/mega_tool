import React, { useMemo, useState } from 'react';
import { Info, Zap } from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader';
import { FormField, inputClassName } from '../../components/common/FormField';
import { ACTIVITY_MULTIPLIERS, calculateBMR } from '../../services/calculatorService';

export const TDEECalculatorPage: React.FC = () => {
  const [sex, setSex] = useState<'male' | 'female'>('male');
  const [age, setAge] = useState('27');
  const [weightKg, setWeightKg] = useState('75');
  const [heightCm, setHeightCm] = useState('178');
  const [activityId, setActivityId] = useState<string>('moderate');

  const evaluation = useMemo(() => {
    const a = parseFloat(age);
    const w = parseFloat(weightKg);
    const h = parseFloat(heightCm);
    if (!Number.isFinite(a) || a < 10 || a > 120) return { error: 'Enter a valid age (10–120).' };
    if (!Number.isFinite(w) || w < 20 || w > 350) return { error: 'Enter a valid weight (20–350 kg).' };
    if (!Number.isFinite(h) || h < 80 || h > 250) return { error: 'Enter a valid height (80–250 cm).' };

    const { mifflinStJeor } = calculateBMR({ weightKg: w, heightCm: h, ageYears: a, sex });
    const activity = ACTIVITY_MULTIPLIERS.find((m) => m.id === activityId) ?? ACTIVITY_MULTIPLIERS[2];
    const tdee = mifflinStJeor * activity.factor;

    return {
      bmr: mifflinStJeor,
      tdee,
      factor: activity.factor,
      macros: {
        proteinG: Math.round((tdee * 0.3) / 4),
        carbsG: Math.round((tdee * 0.4) / 4),
        fatG: Math.round((tdee * 0.3) / 9),
      },
    };
  }, [activityId, age, heightCm, sex, weightKg]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="TDEE Calculator"
        subtitle="Total Daily Energy Expenditure based on Mifflin-St Jeor BMR and activity level."
        backTo="/calculators"
        backLabel="All Calculators"
        badge="Energy"
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-navy-850 p-5 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <FormField label="Sex">
              <select value={sex} onChange={(e) => setSex(e.target.value as 'male' | 'female')} className={inputClassName}>
                <option value="male">Male</option>
                <option value="female">Female</option>
              </select>
            </FormField>
            <FormField label="Age (years)">
              <input type="number" value={age} onChange={(e) => setAge(e.target.value)} className={inputClassName} />
            </FormField>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <FormField label="Weight (kg)">
              <input type="number" step="0.1" value={weightKg} onChange={(e) => setWeightKg(e.target.value)} className={inputClassName} />
            </FormField>
            <FormField label="Height (cm)">
              <input type="number" step="0.5" value={heightCm} onChange={(e) => setHeightCm(e.target.value)} className={inputClassName} />
            </FormField>
          </div>
          <FormField label="Activity Level">
            <select value={activityId} onChange={(e) => setActivityId(e.target.value)} className={inputClassName}>
              {ACTIVITY_MULTIPLIERS.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.label} (×{m.factor})
                </option>
              ))}
            </select>
          </FormField>
        </div>

        <div className="lg:col-span-7 space-y-4">
          {evaluation.error ? (
            <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-5 text-sm font-medium text-rose-500">
              {evaluation.error}
            </div>
          ) : evaluation.tdee ? (
            <>
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-navy-850 p-6">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-brand-purple dark:text-violet-300">
                  <Zap className="h-4 w-4" /> Maintenance Calories
                </div>
                <p className="mt-2 text-4xl font-extrabold text-slate-900 dark:text-white">
                  {Math.round(evaluation.tdee).toLocaleString()}
                  <span className="ml-2 text-sm font-medium text-slate-400">kcal/day</span>
                </p>

                <div className="mt-5 grid grid-cols-3 gap-3 text-center">
                  <div className="rounded-xl bg-sky-500/10 p-3">
                    <span className="text-[11px] font-semibold text-sky-600 dark:text-sky-300 block">Mild Cut (−300)</span>
                    <span className="text-base font-extrabold text-slate-900 dark:text-white">
                      {Math.round(evaluation.tdee - 300).toLocaleString()} kcal
                    </span>
                  </div>
                  <div className="rounded-xl bg-emerald-500/10 p-3">
                    <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-300 block">Maintain</span>
                    <span className="text-base font-extrabold text-slate-900 dark:text-white">
                      {Math.round(evaluation.tdee).toLocaleString()} kcal
                    </span>
                  </div>
                  <div className="rounded-xl bg-purple-500/10 p-3">
                    <span className="text-[11px] font-semibold text-purple-600 dark:text-purple-300 block">Lean Bulk (+300)</span>
                    <span className="text-base font-extrabold text-slate-900 dark:text-white">
                      {Math.round(evaluation.tdee + 300).toLocaleString()} kcal
                    </span>
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-navy-850 p-5 space-y-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Balanced 30/40/30 Macro Targets (Maintenance)
                </h3>
                <div className="grid grid-cols-3 gap-3 text-xs">
                  <div className="rounded-xl bg-slate-50 dark:bg-navy-900 p-3">
                    <span className="text-slate-400 block">Protein (30%)</span>
                    <span className="text-base font-bold">{evaluation.macros?.proteinG} g</span>
                  </div>
                  <div className="rounded-xl bg-slate-50 dark:bg-navy-900 p-3">
                    <span className="text-slate-400 block">Carbs (40%)</span>
                    <span className="text-base font-bold">{evaluation.macros?.carbsG} g</span>
                  </div>
                  <div className="rounded-xl bg-slate-50 dark:bg-navy-900 p-3">
                    <span className="text-slate-400 block">Fats (30%)</span>
                    <span className="text-base font-bold">{evaluation.macros?.fatG} g</span>
                  </div>
                </div>
                <p className="pt-2 font-mono text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                  <Info className="h-3.5 w-3.5 text-brand-blue shrink-0" />
                  TDEE = BMR ({Math.round(evaluation.bmr!)}) × {evaluation.factor} = {Math.round(evaluation.tdee)} kcal/day
                </p>
              </div>
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
};
