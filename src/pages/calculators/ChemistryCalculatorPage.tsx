import React, { useMemo, useState } from 'react';
import { FlaskConical, Info } from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader';
import { FormField, inputClassName } from '../../components/common/FormField';

type ChemMode = 'molarity' | 'ideal-gas' | 'dilution' | 'ph';

const R_ATM = 0.082057366; // L·atm/(mol·K)

export const ChemistryCalculatorPage: React.FC = () => {
  const [mode, setMode] = useState<ChemMode>('molarity');
  const [val1, setVal1] = useState('0.5');
  const [val2, setVal2] = useState('2.0');
  const [val3, setVal3] = useState('298.15');

  const result = useMemo(() => {
    const a = parseFloat(val1);
    const b = parseFloat(val2);
    const c = parseFloat(val3);

    if (mode === 'molarity') {
      if (!Number.isFinite(a) || a < 0 || !Number.isFinite(b) || b <= 0) {
        return { error: 'Moles (n) must be ≥ 0 and Volume (V) must be > 0 L.' };
      }
      return {
        label: 'Molarity (M)',
        value: `${(a / b).toFixed(5)} mol/L (M)`,
        sub: `${((a / b) * 1000).toFixed(2)} mM (millimolar)`,
        formula: 'M = n (mol) / V (L)',
      };
    }

    if (mode === 'ideal-gas') {
      // Solve for Pressure P = nRT / V
      if (!Number.isFinite(a) || a <= 0 || !Number.isFinite(b) || b <= 0 || !Number.isFinite(c) || c <= 0) {
        return { error: 'Moles (n), Volume (L), and Temperature (K) must all be > 0.' };
      }
      const pressureAtm = (a * R_ATM * c) / b;
      return {
        label: 'Pressure (P)',
        value: `${pressureAtm.toFixed(4)} atm`,
        sub: `${(pressureAtm * 101.325).toFixed(3)} kPa`,
        formula: 'P = (n · R · T) / V  where R = 0.08206 L·atm/(mol·K)',
      };
    }

    if (mode === 'dilution') {
      // Solve for V2 = (C1 * V1) / C2
      if (!Number.isFinite(a) || a <= 0 || !Number.isFinite(b) || b <= 0 || !Number.isFinite(c) || c <= 0) {
        return { error: 'C₁, V₁, and target C₂ must all be > 0.' };
      }
      const v2 = (a * b) / c;
      return {
        label: 'Required Final Volume (V₂)',
        value: `${v2.toFixed(4)} mL`,
        sub: `Add ${(v2 - b).toFixed(4)} mL of solvent (if V₂ > V₁)`,
        formula: 'C₁ · V₁ = C₂ · V₂  ⇒  V₂ = (C₁ · V₁) / C₂',
      };
    }

    // pH from [H+]
    if (!Number.isFinite(a) || a <= 0) {
      return { error: '[H⁺] concentration must be > 0 mol/L.' };
    }
    const ph = -Math.log10(a);
    const poh = 14 - ph;
    const nature = ph < 6.95 ? 'Acidic' : ph > 7.05 ? 'Basic (Alkaline)' : 'Neutral';
    return {
      label: `pH (${nature})`,
      value: `pH = ${ph.toFixed(3)}`,
      sub: `pOH = ${poh.toFixed(3)} at 25°C`,
      formula: 'pH = −log₁₀([H⁺])  |  pH + pOH = 14',
    };
  }, [mode, val1, val2, val3]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Chemistry Calculator"
        subtitle="Molarity, Ideal Gas Law (PV = nRT), Dilution (C₁V₁ = C₂V₂), and pH/pOH calculations."
        backTo="/calculators"
        backLabel="All Calculators"
        badge="Chemistry"
      />

      <div className="flex flex-wrap gap-2">
        {[
          { id: 'molarity', label: 'Molarity (M = n/V)' },
          { id: 'ideal-gas', label: 'Ideal Gas Law (PV = nRT)' },
          { id: 'dilution', label: 'Dilution (C₁V₁ = C₂V₂)' },
          { id: 'ph', label: 'pH & pOH' },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => {
              setMode(tab.id as ChemMode);
              if (tab.id === 'ph') setVal1('0.001');
              else if (tab.id === 'ideal-gas') {
                setVal1('1');
                setVal2('22.4');
                setVal3('273.15');
              } else if (tab.id === 'dilution') {
                setVal1('2.0');
                setVal2('50');
                setVal3('0.5');
              } else {
                setVal1('0.5');
                setVal2('2.0');
              }
            }}
            className={`rounded-xl px-4 py-2 text-xs font-semibold transition-all ${
              mode === tab.id
                ? 'bg-gradient-to-r from-brand-purple to-brand-blue text-white shadow-sm'
                : 'border border-slate-200 dark:border-slate-800 bg-white dark:bg-navy-850 text-slate-600 dark:text-slate-300'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-navy-850 p-5 space-y-4">
          {mode === 'molarity' && (
            <>
              <FormField label="Moles of Solute n (mol)">
                <input type="number" step="0.01" value={val1} onChange={(e) => setVal1(e.target.value)} className={inputClassName} />
              </FormField>
              <FormField label="Solution Volume V (Liters)">
                <input type="number" step="0.01" value={val2} onChange={(e) => setVal2(e.target.value)} className={inputClassName} />
              </FormField>
            </>
          )}
          {mode === 'ideal-gas' && (
            <>
              <FormField label="Amount of Gas n (mol)">
                <input type="number" step="0.01" value={val1} onChange={(e) => setVal1(e.target.value)} className={inputClassName} />
              </FormField>
              <FormField label="Volume V (Liters)">
                <input type="number" step="0.1" value={val2} onChange={(e) => setVal2(e.target.value)} className={inputClassName} />
              </FormField>
              <FormField label="Temperature T (Kelvin)">
                <input type="number" step="0.1" value={val3} onChange={(e) => setVal3(e.target.value)} className={inputClassName} />
              </FormField>
            </>
          )}
          {mode === 'dilution' && (
            <>
              <FormField label="Stock Concentration C₁ (M)">
                <input type="number" step="0.01" value={val1} onChange={(e) => setVal1(e.target.value)} className={inputClassName} />
              </FormField>
              <FormField label="Stock Volume V₁ (mL)">
                <input type="number" step="1" value={val2} onChange={(e) => setVal2(e.target.value)} className={inputClassName} />
              </FormField>
              <FormField label="Target Concentration C₂ (M)">
                <input type="number" step="0.01" value={val3} onChange={(e) => setVal3(e.target.value)} className={inputClassName} />
              </FormField>
            </>
          )}
          {mode === 'ph' && (
            <FormField label="[H⁺] Concentration (mol/L)" hint="Example: 0.001 or 1e-7">
              <input type="number" step="any" value={val1} onChange={(e) => setVal1(e.target.value)} className={inputClassName} />
            </FormField>
          )}
        </div>

        <div className="lg:col-span-7">
          {result.error ? (
            <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-5 text-sm font-medium text-rose-500">
              {result.error}
            </div>
          ) : (
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-navy-850 p-6 space-y-4">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-brand-purple dark:text-violet-300">
                <FlaskConical className="h-4 w-4" /> {result.label}
              </div>
              <p className="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white">
                {result.value}
              </p>
              <p className="text-sm font-medium text-slate-600 dark:text-slate-300">{result.sub}</p>
              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 font-mono text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                <Info className="h-3.5 w-3.5 text-brand-blue shrink-0" />
                {result.formula}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
