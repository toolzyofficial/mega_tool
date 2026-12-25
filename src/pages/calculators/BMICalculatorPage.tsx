import React, { useMemo, useState } from 'react';
import { Activity, Info, ShieldAlert } from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader';
import { FormField, inputClassName } from '../../components/common/FormField';
import { calculateBMI } from '../../services/calculatorService';

export const BMICalculatorPage: React.FC = () => {
  const [unitSystem, setUnitSystem] = useState<'metric' | 'imperial'>('metric');
  const [sex, setSex] = useState<'male' | 'female'>('male');
  const [age, setAge] = useState('24');
  const [weightKg, setWeightKg] = useState('70');
  const [heightCm, setHeightCm] = useState('175');
  const [weightLbs, setWeightLbs] = useState('154');
  const [heightFt, setHeightFt] = useState('5');
  const [heightIn, setHeightIn] = useState('9');

  const evaluation = useMemo(() => {
    const parsedAge = parseFloat(age);
    if (!Number.isFinite(parsedAge) || parsedAge < 2 || parsedAge > 120) {
      return { error: 'Enter a valid age between 2 and 120 years.' };
    }

    let kg = parseFloat(weightKg);
    let cm = parseFloat(heightCm);

    if (unitSystem === 'imperial') {
      const lbs = parseFloat(weightLbs);
      const ft = parseFloat(heightFt);
      const inches = parseFloat(heightIn || '0');
      if (!Number.isFinite(lbs) || lbs <= 0 || lbs > 1000) {
        return { error: 'Enter a valid weight in pounds (1 – 1000 lbs).' };
      }
      if (!Number.isFinite(ft) || ft < 1 || ft > 8 || !Number.isFinite(inches) || inches < 0 || inches >= 12) {
        return { error: 'Enter a valid height (1–8 ft and 0–11.9 in).' };
      }
      kg = lbs * 0.45359237;
      cm = (ft * 12 + inches) * 2.54;
    } else {
      if (!Number.isFinite(kg) || kg < 5 || kg > 450) {
        return { error: 'Enter a valid weight between 5 and 450 kg.' };
      }
      if (!Number.isFinite(cm) || cm < 50 || cm > 260) {
        return { error: 'Enter a valid height between 50 and 260 cm.' };
      }
    }

    return { result: calculateBMI({ weightKg: kg, heightCm: cm, ageYears: parsedAge, sex }) };
  }, [age, heightCm, heightFt, heightIn, sex, unitSystem, weightKg, weightLbs]);

  const badgeTone = (cat: string) => {
    if (cat === 'Healthy Weight') return 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300';
    if (cat === 'Underweight') return 'bg-sky-500/15 text-sky-600 dark:text-sky-300';
    if (cat === 'Overweight') return 'bg-amber-500/15 text-amber-600 dark:text-amber-300';
    return 'bg-rose-500/15 text-rose-600 dark:text-rose-300';
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="BMI Calculator"
        subtitle="Age-aware Body Mass Index calculator using WHO adult thresholds (20+) and CDC BMI-for-age percentiles (ages 2–19)."
        backTo="/calculators"
        backLabel="All Calculators"
        badge="Health"
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-navy-850 p-5 space-y-4">
          <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-100 dark:bg-navy-900 p-1">
            <button
              type="button"
              onClick={() => setUnitSystem('metric')}
              className={`rounded-lg py-2 text-xs font-semibold transition-all ${
                unitSystem === 'metric'
                  ? 'bg-white dark:bg-navy-800 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              Metric (kg, cm)
            </button>
            <button
              type="button"
              onClick={() => setUnitSystem('imperial')}
              className={`rounded-lg py-2 text-xs font-semibold transition-all ${
                unitSystem === 'imperial'
                  ? 'bg-white dark:bg-navy-800 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              Imperial (lbs, ft/in)
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <FormField label="Age (years)" htmlFor="bmi-age" hint="Ages 2–19 use pediatric percentiles">
              <input
                id="bmi-age"
                type="number"
                min={2}
                max={120}
                value={age}
                onChange={(e) => setAge(e.target.value)}
                className={inputClassName}
              />
            </FormField>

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
          </div>

          {unitSystem === 'metric' ? (
            <div className="grid grid-cols-2 gap-3">
              <FormField label="Weight (kg)" htmlFor="bmi-weight-kg">
                <input
                  id="bmi-weight-kg"
                  type="number"
                  step="0.1"
                  value={weightKg}
                  onChange={(e) => setWeightKg(e.target.value)}
                  className={inputClassName}
                />
              </FormField>
              <FormField label="Height (cm)" htmlFor="bmi-height-cm">
                <input
                  id="bmi-height-cm"
                  type="number"
                  step="0.5"
                  value={heightCm}
                  onChange={(e) => setHeightCm(e.target.value)}
                  className={inputClassName}
                />
              </FormField>
            </div>
          ) : (
            <div className="space-y-3">
              <FormField label="Weight (lbs)" htmlFor="bmi-weight-lbs">
                <input
                  id="bmi-weight-lbs"
                  type="number"
                  step="0.5"
                  value={weightLbs}
                  onChange={(e) => setWeightLbs(e.target.value)}
                  className={inputClassName}
                />
              </FormField>
              <div className="grid grid-cols-2 gap-3">
                <FormField label="Height (ft)" htmlFor="bmi-height-ft">
                  <input
                    id="bmi-height-ft"
                    type="number"
                    value={heightFt}
                    onChange={(e) => setHeightFt(e.target.value)}
                    className={inputClassName}
                  />
                </FormField>
                <FormField label="Height (in)" htmlFor="bmi-height-in">
                  <input
                    id="bmi-height-in"
                    type="number"
                    step="0.5"
                    value={heightIn}
                    onChange={(e) => setHeightIn(e.target.value)}
                    className={inputClassName}
                  />
                </FormField>
              </div>
            </div>
          )}
        </div>

        <div className="lg:col-span-7 space-y-4">
          {evaluation.error ? (
            <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-5 text-sm font-medium text-rose-600 dark:text-rose-300">
              {evaluation.error}
            </div>
          ) : evaluation.result ? (
            <>
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-navy-850 p-6 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <Activity className="h-5 w-5 text-brand-purple" />
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                      {evaluation.result.isPediatric
                        ? `Pediatric Interpretation (Age ${evaluation.result.ageYears})`
                        : `Adult Interpretation (Age ${evaluation.result.ageYears})`}
                    </span>
                  </div>
                  <span className={`rounded-full px-3 py-1 text-xs font-bold ${badgeTone(evaluation.result.category)}`}>
                    {evaluation.result.category}
                  </span>
                </div>

                <div className="mt-4 flex items-baseline gap-2">
                  <span className="text-4xl font-extrabold text-slate-900 dark:text-white">
                    {evaluation.result.bmi.toFixed(1)}
                  </span>
                  <span className="text-sm font-semibold text-slate-500 dark:text-slate-400">
                    kg/m²
                  </span>
                  {evaluation.result.isPediatric && evaluation.result.percentileEstimate !== undefined && (
                    <span className="ml-3 rounded-xl bg-brand-blue/10 px-3 py-1 text-xs font-bold text-brand-blue">
                      ~{evaluation.result.percentileEstimate}th Percentile
                    </span>
                  )}
                </div>

                <p className="mt-3 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  {evaluation.result.guidance}
                </p>

                <div className="mt-4 rounded-xl bg-slate-50 dark:bg-navy-900 p-3.5 border border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="text-slate-500 dark:text-slate-400">
                    Healthy weight range for this height & age:
                  </span>
                  <span className="font-bold text-slate-900 dark:text-white">
                    {evaluation.result.healthyWeightRangeKg.min.toFixed(1)} –{' '}
                    {evaluation.result.healthyWeightRangeKg.max.toFixed(1)} kg (
                    {(evaluation.result.healthyWeightRangeKg.min * 2.20462).toFixed(1)} –{' '}
                    {(evaluation.result.healthyWeightRangeKg.max * 2.20462).toFixed(1)} lbs)
                  </span>
                </div>
              </div>

              {evaluation.result.isPediatric && (
                <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 flex items-start gap-3">
                  <ShieldAlert className="h-5 w-5 text-amber-500 shrink-0 mt-0.5" />
                  <div className="text-xs text-slate-700 dark:text-slate-200 leading-relaxed">
                    <strong>Child & Teen BMI Notice:</strong> Adult BMI categories (18.5, 25, 30) are
                    not valid for ages 2–19 because body composition changes rapidly during growth.
                    This calculator applies age- and sex-specific CDC BMI-for-age percentile cutoffs
                    (&lt;5th Underweight, 5th–&lt;85th Healthy, 85th–&lt;95th Overweight, ≥95th Obesity).
                  </div>
                </div>
              )}

              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-navy-850 p-5 space-y-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                  <Info className="h-3.5 w-3.5 text-brand-blue" />
                  Formula & Reference
                </h3>
                <p className="font-mono text-xs text-slate-800 dark:text-slate-200">
                  {evaluation.result.formulaUsed}
                </p>
              </div>
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
};
