import React, { useMemo, useState } from 'react';
import { ArrowLeftRight, Info } from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader';
import { FormField, inputClassName } from '../../components/common/FormField';

type UnitCategoryKey = 'length' | 'mass' | 'temperature' | 'volume' | 'speed' | 'data' | 'time';

interface UnitDef {
  id: string;
  label: string;
  toBase: (v: number) => number;
  fromBase: (b: number) => number;
}

const UNIT_SYSTEMS: Record<UnitCategoryKey, { label: string; units: UnitDef[] }> = {
  length: {
    label: 'Length',
    units: [
      { id: 'm', label: 'Meters (m)', toBase: (v) => v, fromBase: (b) => b },
      { id: 'km', label: 'Kilometers (km)', toBase: (v) => v * 1000, fromBase: (b) => b / 1000 },
      { id: 'cm', label: 'Centimeters (cm)', toBase: (v) => v / 100, fromBase: (b) => b * 100 },
      { id: 'mm', label: 'Millimeters (mm)', toBase: (v) => v / 1000, fromBase: (b) => b * 1000 },
      { id: 'mi', label: 'Miles (mi)', toBase: (v) => v * 1609.344, fromBase: (b) => b / 1609.344 },
      { id: 'ft', label: 'Feet (ft)', toBase: (v) => v * 0.3048, fromBase: (b) => b / 0.3048 },
      { id: 'in', label: 'Inches (in)', toBase: (v) => v * 0.0254, fromBase: (b) => b / 0.0254 },
    ],
  },
  mass: {
    label: 'Weight / Mass',
    units: [
      { id: 'kg', label: 'Kilograms (kg)', toBase: (v) => v, fromBase: (b) => b },
      { id: 'g', label: 'Grams (g)', toBase: (v) => v / 1000, fromBase: (b) => b * 1000 },
      { id: 'mg', label: 'Milligrams (mg)', toBase: (v) => v / 1e6, fromBase: (b) => b * 1e6 },
      { id: 'lb', label: 'Pounds (lb)', toBase: (v) => v * 0.45359237, fromBase: (b) => b / 0.45359237 },
      { id: 'oz', label: 'Ounces (oz)', toBase: (v) => v * 0.028349523, fromBase: (b) => b / 0.028349523 },
    ],
  },
  temperature: {
    label: 'Temperature',
    units: [
      { id: 'c', label: 'Celsius (°C)', toBase: (v) => v, fromBase: (b) => b },
      { id: 'f', label: 'Fahrenheit (°F)', toBase: (v) => ((v - 32) * 5) / 9, fromBase: (b) => (b * 9) / 5 + 32 },
      { id: 'k', label: 'Kelvin (K)', toBase: (v) => v - 273.15, fromBase: (b) => b + 273.15 },
    ],
  },
  volume: {
    label: 'Volume',
    units: [
      { id: 'l', label: 'Liters (L)', toBase: (v) => v, fromBase: (b) => b },
      { id: 'ml', label: 'Milliliters (mL)', toBase: (v) => v / 1000, fromBase: (b) => b * 1000 },
      { id: 'gal', label: 'US Gallons (gal)', toBase: (v) => v * 3.785411784, fromBase: (b) => b / 3.785411784 },
      { id: 'cup', label: 'US Cups', toBase: (v) => v * 0.2365882365, fromBase: (b) => b / 0.2365882365 },
    ],
  },
  speed: {
    label: 'Speed',
    units: [
      { id: 'mps', label: 'Meters/sec (m/s)', toBase: (v) => v, fromBase: (b) => b },
      { id: 'kph', label: 'Kilometers/hr (km/h)', toBase: (v) => v / 3.6, fromBase: (b) => b * 3.6 },
      { id: 'mph', label: 'Miles/hr (mph)', toBase: (v) => v * 0.44704, fromBase: (b) => b / 0.44704 },
      { id: 'kn', label: 'Knots (kn)', toBase: (v) => v * 0.514444, fromBase: (b) => b / 0.514444 },
    ],
  },
  data: {
    label: 'Digital Data',
    units: [
      { id: 'b', label: 'Bytes (B)', toBase: (v) => v, fromBase: (b) => b },
      { id: 'kb', label: 'Kilobytes (KB)', toBase: (v) => v * 1024, fromBase: (b) => b / 1024 },
      { id: 'mb', label: 'Megabytes (MB)', toBase: (v) => v * 1048576, fromBase: (b) => b / 1048576 },
      { id: 'gb', label: 'Gigabytes (GB)', toBase: (v) => v * 1073741824, fromBase: (b) => b / 1073741824 },
    ],
  },
  time: {
    label: 'Time',
    units: [
      { id: 's', label: 'Seconds (s)', toBase: (v) => v, fromBase: (b) => b },
      { id: 'min', label: 'Minutes (min)', toBase: (v) => v * 60, fromBase: (b) => b / 60 },
      { id: 'hr', label: 'Hours (h)', toBase: (v) => v * 3600, fromBase: (b) => b / 3600 },
      { id: 'day', label: 'Days (d)', toBase: (v) => v * 86400, fromBase: (b) => b / 86400 },
    ],
  },
};

export const UnitConverterPage: React.FC = () => {
  const [cat, setCat] = useState<UnitCategoryKey>('length');
  const [fromId, setFromId] = useState('km');
  const [toId, setToId] = useState('mi');
  const [valueStr, setValueStr] = useState('10');

  const currentUnits = UNIT_SYSTEMS[cat].units;

  const handleCategoryChange = (nextCat: UnitCategoryKey) => {
    setCat(nextCat);
    const list = UNIT_SYSTEMS[nextCat].units;
    setFromId(list[0].id);
    setToId(list[1]?.id ?? list[0].id);
  };

  const converted = useMemo(() => {
    const val = parseFloat(valueStr);
    if (!Number.isFinite(val)) return { error: 'Enter a valid numeric value.' };
    const fromUnit = currentUnits.find((u) => u.id === fromId) ?? currentUnits[0];
    const toUnit = currentUnits.find((u) => u.id === toId) ?? currentUnits[1] ?? currentUnits[0];
    const base = fromUnit.toBase(val);
    const result = toUnit.fromBase(base);
    return { result, fromUnit, toUnit };
  }, [currentUnits, fromId, toId, valueStr]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Unit Converter"
        subtitle="Instant, accurate conversions across length, mass, temperature, volume, speed, data, and time."
        backTo="/calculators"
        backLabel="All Calculators"
        badge="Converter"
      />

      <div className="flex flex-wrap gap-2">
        {(Object.keys(UNIT_SYSTEMS) as UnitCategoryKey[]).map((key) => (
          <button
            key={key}
            type="button"
            onClick={() => handleCategoryChange(key)}
            className={`rounded-xl px-4 py-2 text-xs font-semibold transition-all ${
              cat === key
                ? 'bg-gradient-to-r from-brand-purple to-brand-blue text-white shadow-sm'
                : 'border border-slate-200 dark:border-slate-800 bg-white dark:bg-navy-850 text-slate-600 dark:text-slate-300'
            }`}
          >
            {UNIT_SYSTEMS[key].label}
          </button>
        ))}
      </div>

      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-navy-850 p-5 sm:p-6 space-y-5 max-w-3xl">
        <div className="grid grid-cols-1 sm:grid-cols-11 gap-3 items-end">
          <div className="sm:col-span-5 space-y-3">
            <FormField label="From Value">
              <input
                type="number"
                step="any"
                value={valueStr}
                onChange={(e) => setValueStr(e.target.value)}
                className={inputClassName}
              />
            </FormField>
            <FormField label="From Unit">
              <select value={fromId} onChange={(e) => setFromId(e.target.value)} className={inputClassName}>
                {currentUnits.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.label}
                  </option>
                ))}
              </select>
            </FormField>
          </div>

          <div className="sm:col-span-1 flex justify-center py-2">
            <button
              type="button"
              onClick={() => {
                setFromId(toId);
                setToId(fromId);
              }}
              aria-label="Swap units"
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-navy-900 hover:bg-brand-purple hover:text-white transition-colors"
            >
              <ArrowLeftRight className="h-4 w-4" />
            </button>
          </div>

          <div className="sm:col-span-5 space-y-3">
            <FormField label="Converted Result">
              <div className="w-full rounded-xl border border-slate-200 dark:border-slate-700/80 bg-slate-50 dark:bg-navy-900 px-3.5 py-2.5 text-sm font-extrabold text-brand-purple dark:text-violet-300">
                {converted.error
                  ? '—'
                  : converted.result!.toLocaleString(undefined, { maximumFractionDigits: 6 })}
              </div>
            </FormField>
            <FormField label="To Unit">
              <select value={toId} onChange={(e) => setToId(e.target.value)} className={inputClassName}>
                {currentUnits.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.label}
                  </option>
                ))}
              </select>
            </FormField>
          </div>
        </div>

        {converted.error ? (
          <p className="text-xs font-medium text-rose-500">{converted.error}</p>
        ) : (
          <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
            <Info className="h-3.5 w-3.5 text-brand-blue shrink-0" />
            {valueStr} {converted.fromUnit?.label} ={' '}
            <strong className="text-slate-900 dark:text-white">
              {converted.result!.toLocaleString(undefined, { maximumFractionDigits: 6 })}{' '}
              {converted.toUnit?.label}
            </strong>
          </p>
        )}
      </div>
    </div>
  );
};
