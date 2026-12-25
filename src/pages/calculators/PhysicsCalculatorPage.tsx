import React, { useMemo, useState } from 'react';
import { Atom, Info } from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader';
import { FormField, inputClassName } from '../../components/common/FormField';

type PhysicsMode = 'force' | 'kinetic' | 'kinematics' | 'ohms';

export const PhysicsCalculatorPage: React.FC = () => {
  const [mode, setMode] = useState<PhysicsMode>('force');
  const [a, setA] = useState('12');
  const [b, setB] = useState('9.81');
  const [c, setC] = useState('4');

  const computed = useMemo(() => {
    const x = parseFloat(a);
    const y = parseFloat(b);
    const z = parseFloat(c);

    if (mode === 'force') {
      if (!Number.isFinite(x) || !Number.isFinite(y) || x < 0) {
        return { error: 'Mass must be ≥ 0 kg and acceleration must be finite.' };
      }
      return {
        primaryLabel: 'Force (F)',
        primaryValue: `${(x * y).toFixed(4)} N`,
        secondary: `Momentum impulse at 1s: ${(x * y).toFixed(2)} N·s`,
        formula: 'F = m · a (Newtons = kg · m/s²)',
      };
    }

    if (mode === 'kinetic') {
      if (!Number.isFinite(x) || !Number.isFinite(y) || x < 0) {
        return { error: 'Mass must be ≥ 0 kg and velocity must be finite.' };
      }
      const ke = 0.5 * x * y * y;
      return {
        primaryLabel: 'Kinetic Energy (KE)',
        primaryValue: `${ke.toFixed(4)} J`,
        secondary: `${(ke / 1000).toFixed(4)} kJ • Momentum p = ${(x * y).toFixed(3)} kg·m/s`,
        formula: 'KE = ½ · m · v² (Joules)',
      };
    }

    if (mode === 'kinematics') {
      if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(z) || z < 0) {
        return { error: 'Enter valid velocity, acceleration, and non-negative time t ≥ 0.' };
      }
      const finalV = x + y * z;
      const disp = x * z + 0.5 * y * z * z;
      return {
        primaryLabel: 'Displacement (s) & Final Velocity (v)',
        primaryValue: `s = ${disp.toFixed(3)} m`,
        secondary: `Final Velocity v = ${finalV.toFixed(3)} m/s`,
        formula: 'v = u + a·t  |  s = u·t + ½·a·t²',
      };
    }

    // Ohm's law & power
    if (!Number.isFinite(x) || !Number.isFinite(y) || y <= 0) {
      return { error: 'Resistance R must be > 0 Ω.' };
    }
    const current = x / y;
    const power = x * current;
    return {
      primaryLabel: 'Current (I) & Power (P)',
      primaryValue: `${current.toFixed(4)} A`,
      secondary: `Dissipated Power P = ${power.toFixed(4)} W`,
      formula: 'I = V / R  |  P = V · I = V² / R',
    };
  }, [a, b, c, mode]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Physics Calculator"
        subtitle="Classical mechanics, kinematics, kinetic energy, and Ohm’s Law solvers with SI units."
        backTo="/calculators"
        backLabel="All Calculators"
        badge="Physics"
      />

      <div className="flex flex-wrap gap-2">
        {[
          { id: 'force', label: "Newton's 2nd Law (F = ma)" },
          { id: 'kinetic', label: 'Kinetic Energy (½mv²)' },
          { id: 'kinematics', label: 'Kinematics (s & v)' },
          { id: 'ohms', label: "Ohm's Law & Power" },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setMode(tab.id as PhysicsMode)}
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
          {mode === 'force' && (
            <>
              <FormField label="Mass m (kg)">
                <input type="number" step="0.1" value={a} onChange={(e) => setA(e.target.value)} className={inputClassName} />
              </FormField>
              <FormField label="Acceleration a (m/s²)">
                <input type="number" step="0.01" value={b} onChange={(e) => setB(e.target.value)} className={inputClassName} />
              </FormField>
            </>
          )}
          {mode === 'kinetic' && (
            <>
              <FormField label="Mass m (kg)">
                <input type="number" step="0.1" value={a} onChange={(e) => setA(e.target.value)} className={inputClassName} />
              </FormField>
              <FormField label="Velocity v (m/s)">
                <input type="number" step="0.1" value={b} onChange={(e) => setB(e.target.value)} className={inputClassName} />
              </FormField>
            </>
          )}
          {mode === 'kinematics' && (
            <>
              <FormField label="Initial Velocity u (m/s)">
                <input type="number" step="0.1" value={a} onChange={(e) => setA(e.target.value)} className={inputClassName} />
              </FormField>
              <FormField label="Acceleration a (m/s²)">
                <input type="number" step="0.1" value={b} onChange={(e) => setB(e.target.value)} className={inputClassName} />
              </FormField>
              <FormField label="Time t (s)">
                <input type="number" step="0.1" value={c} onChange={(e) => setC(e.target.value)} className={inputClassName} />
              </FormField>
            </>
          )}
          {mode === 'ohms' && (
            <>
              <FormField label="Voltage V (Volts)">
                <input type="number" step="0.1" value={a} onChange={(e) => setA(e.target.value)} className={inputClassName} />
              </FormField>
              <FormField label="Resistance R (Ohms Ω)">
                <input type="number" step="0.1" value={b} onChange={(e) => setB(e.target.value)} className={inputClassName} />
              </FormField>
            </>
          )}
        </div>

        <div className="lg:col-span-7 space-y-4">
          {computed.error ? (
            <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-5 text-sm font-medium text-rose-500">
              {computed.error}
            </div>
          ) : (
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-navy-850 p-6 space-y-4">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-brand-purple dark:text-violet-300">
                <Atom className="h-4 w-4" /> {computed.primaryLabel}
              </div>
              <p className="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white">
                {computed.primaryValue}
              </p>
              <p className="text-sm font-medium text-slate-600 dark:text-slate-300">
                {computed.secondary}
              </p>
              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 font-mono text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                <Info className="h-3.5 w-3.5 text-brand-blue shrink-0" />
                {computed.formula}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
