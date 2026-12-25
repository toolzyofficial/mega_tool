import React, { useState } from 'react';
import { Delete, Equal, RotateCcw } from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader';
import { evaluateScientificExpression } from '../../services/calculatorService';

export const ScientificCalculatorPage: React.FC = () => {
  const [expression, setExpression] = useState('sin(30) + sqrt(144)');
  const [angleUnit, setAngleUnit] = useState<'deg' | 'rad'>('deg');
  const [output, setOutput] = useState<string>('12.5');
  const [error, setError] = useState('');
  const [history, setHistory] = useState<Array<{ expr: string; res: string }>>([]);

  const runEval = (exprOverride?: string) => {
    const target = exprOverride ?? expression;
    try {
      const value = evaluateScientificExpression(target, angleUnit);
      const formatted = Number.isInteger(value)
        ? String(value)
        : Number(value.toPrecision(12)).toString();
      setOutput(formatted);
      setError('');
      setHistory((prev) => [{ expr: target, res: formatted }, ...prev].slice(0, 8));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid mathematical expression');
    }
  };

  const appendToken = (token: string) => {
    setExpression((prev) => (prev === '0' ? token : prev + token));
  };

  const buttons = [
    ['sin(', 'cos(', 'tan(', '(', ')'],
    ['asin(', 'acos(', 'atan(', 'π', 'e'],
    ['ln(', 'log(', 'sqrt(', '^', '!'],
    ['7', '8', '9', '÷', 'abs('],
    ['4', '5', '6', '×', '%'],
    ['1', '2', '3', '−', '.'],
    ['0', '00', '+', '=', 'C'],
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Scientific Calculator"
        subtitle="Full-featured trigonometric, logarithmic, exponential, and factorial evaluator."
        backTo="/calculators"
        backLabel="All Calculators"
        badge="Scientific"
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-navy-850 p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div className="inline-flex rounded-xl bg-slate-100 dark:bg-navy-900 p-1">
              {(['deg', 'rad'] as const).map((unit) => (
                <button
                  key={unit}
                  type="button"
                  onClick={() => setAngleUnit(unit)}
                  className={`rounded-lg px-3 py-1 text-xs font-bold uppercase transition-all ${
                    angleUnit === unit
                      ? 'bg-brand-purple text-white shadow-sm'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {unit}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setExpression((prev) => prev.slice(0, -1))}
                aria-label="Backspace"
                className="inline-flex items-center gap-1 rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-navy-800"
              >
                <Delete className="h-3.5 w-3.5" /> Backspace
              </button>
              <button
                type="button"
                onClick={() => {
                  setExpression('');
                  setOutput('0');
                  setError('');
                }}
                className="inline-flex items-center gap-1 rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-navy-800"
              >
                <RotateCcw className="h-3.5 w-3.5" /> Clear
              </button>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-navy-900 p-4 space-y-2">
            <input
              type="text"
              value={expression}
              onChange={(e) => setExpression(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  runEval();
                }
              }}
              aria-label="Scientific expression input"
              placeholder="Enter expression..."
              className="w-full bg-transparent font-mono text-base sm:text-lg font-medium text-slate-700 dark:text-slate-200 focus:outline-none"
            />
            {error ? (
              <p className="text-xs font-semibold text-rose-500">{error}</p>
            ) : (
              <p className="text-right font-mono text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white break-all">
                = {output}
              </p>
            )}
          </div>

          <div className="grid grid-cols-5 gap-2">
            {buttons.flat().map((btn) => {
              const isEquals = btn === '=';
              const isClear = btn === 'C';
              return (
                <button
                  key={btn}
                  type="button"
                  onClick={() => {
                    if (isEquals) runEval();
                    else if (isClear) {
                      setExpression('');
                      setOutput('0');
                      setError('');
                    } else {
                      appendToken(btn);
                    }
                  }}
                  className={`rounded-xl py-3 text-xs sm:text-sm font-bold transition-all active:scale-95 ${
                    isEquals
                      ? 'bg-gradient-to-r from-brand-purple to-brand-blue text-white shadow-md'
                      : isClear
                      ? 'bg-rose-500/15 text-rose-600 dark:text-rose-300 hover:bg-rose-500/25'
                      : /[0-9.]/.test(btn)
                      ? 'bg-slate-100 dark:bg-navy-800 text-slate-900 dark:text-white hover:bg-slate-200 dark:hover:bg-navy-700'
                      : 'border border-slate-200 dark:border-slate-800 bg-white dark:bg-navy-900/70 text-brand-purple dark:text-violet-300 hover:bg-slate-50 dark:hover:bg-navy-800'
                  }`}
                >
                  {isEquals ? <Equal className="h-4 w-4 mx-auto" /> : btn}
                </button>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-5 space-y-4">
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-navy-850 p-5 space-y-3">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              Supported Functions & Syntax
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              Supports <code className="font-mono">sin, cos, tan, asin, acos, atan</code> (in{' '}
              {angleUnit.toUpperCase()}), <code className="font-mono">ln</code> (base e),{' '}
              <code className="font-mono">log</code> (base 10),{' '}
              <code className="font-mono">sqrt, abs</code>, power <code className="font-mono">^</code>,
              factorial <code className="font-mono">!</code>, and constants{' '}
              <code className="font-mono">pi, e</code>.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-navy-850 p-5 space-y-3">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">Calculation Tape</h2>
            {history.length === 0 ? (
              <p className="text-xs text-slate-400">Press = or Enter to log expressions here.</p>
            ) : (
              <ul className="space-y-2">
                {history.map((h, i) => (
                  <li key={i}>
                    <button
                      type="button"
                      onClick={() => {
                        setExpression(h.expr);
                        setOutput(h.res);
                        setError('');
                      }}
                      className="w-full text-left rounded-xl bg-slate-50 dark:bg-navy-900 px-3 py-2 border border-slate-100 dark:border-slate-800 hover:border-brand-purple/40"
                    >
                      <span className="block font-mono text-xs text-slate-500 dark:text-slate-400 truncate">
                        {h.expr}
                      </span>
                      <span className="block font-mono text-sm font-bold text-slate-900 dark:text-white">
                        = {h.res}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
