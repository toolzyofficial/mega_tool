import React, { useMemo, useState } from 'react';
import { Braces, Check, Copy, FileText, KeyRound, Palette, RefreshCw } from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader';
import { FormField, inputClassName } from '../../components/common/FormField';
import { useToast } from '../../contexts/ToastContext';

function hexToRgb(hex: string): { r: number; g: number; b: number } | null {
  const clean = hex.replace('#', '');
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return null;
  return {
    r: parseInt(clean.slice(0, 2), 16),
    g: parseInt(clean.slice(2, 4), 16),
    b: parseInt(clean.slice(4, 6), 16),
  };
}

export const OtherUtilitiesPage: React.FC = () => {
  const { showToast } = useToast();
  const [tab, setTab] = useState<'password' | 'json' | 'text' | 'color'>('password');

  // Password Generator state
  const [pwLength, setPwLength] = useState(16);
  const [pwUpper, setPwUpper] = useState(true);
  const [pwNumbers, setPwNumbers] = useState(true);
  const [pwSymbols, setPwSymbols] = useState(true);
  const [password, setPassword] = useState(() => 'MegaT00ls#94Kx!');

  // JSON Formatter state
  const [jsonInput, setJsonInput] = useState('{"app":"MEGA TOOLS","version":1,"features":["PDF","Images","Calculators"]}');
  const [jsonError, setJsonError] = useState('');

  // Text Counter state
  const [textInput, setTextInput] = useState('MEGA TOOLS helps you create resumes, convert images, edit PDFs, and run scientific calculations.');

  // Color Converter state
  const [hexColor, setHexColor] = useState('#7C3AED');

  const generatePassword = () => {
    let charset = 'abcdefghijklmnopqrstuvwxyz';
    if (pwUpper) charset += 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    if (pwNumbers) charset += '0123456789';
    if (pwSymbols) charset += '!@#$%^&*()-_=+[]{}';

    const array = new Uint32Array(pwLength);
    window.crypto.getRandomValues(array);
    const next = Array.from(array, (n) => charset[n % charset.length]).join('');
    setPassword(next);
  };

  const copyText = async (val: string, label: string) => {
    try {
      await navigator.clipboard.writeText(val);
      showToast(`${label} copied to clipboard`, 'success');
    } catch {
      showToast('Clipboard permission unavailable', 'error');
    }
  };

  const formatJson = (pretty: boolean) => {
    try {
      const parsed = JSON.parse(jsonInput);
      setJsonInput(JSON.stringify(parsed, null, pretty ? 2 : 0));
      setJsonError('');
      showToast(pretty ? 'JSON formatted' : 'JSON minified', 'success');
    } catch (e) {
      setJsonError(e instanceof Error ? e.message : 'Invalid JSON');
    }
  };

  const textStats = useMemo(() => {
    const trimmed = textInput.trim();
    const words = trimmed ? trimmed.split(/\s+/).length : 0;
    const chars = textInput.length;
    const charsNoSpaces = textInput.replace(/\s/g, '').length;
    const lines = textInput ? textInput.split(/\r?\n/).length : 0;
    const readingMins = Math.max(1, Math.ceil(words / 200));
    return { words, chars, charsNoSpaces, lines, readingMins };
  }, [textInput]);

  const rgb = hexToRgb(hexColor);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Developer & Text Utilities"
        subtitle="Crypto-random passwords, JSON formatter, text statistics, and color inspector."
        backTo="/"
        backLabel="Back to Dashboard"
        badge="Other Utilities"
      />

      <div className="flex flex-wrap gap-2">
        {[
          { id: 'password', label: 'Password Generator', icon: KeyRound },
          { id: 'json', label: 'JSON Formatter', icon: Braces },
          { id: 'text', label: 'Word Counter', icon: FileText },
          { id: 'color', label: 'Color Converter', icon: Palette },
        ].map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id as typeof tab)}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition-all ${
                active
                  ? 'bg-gradient-to-r from-brand-purple to-brand-blue text-white shadow-sm'
                  : 'border border-slate-200 dark:border-slate-800 bg-white dark:bg-navy-850 text-slate-600 dark:text-slate-300'
              }`}
            >
              <Icon className="h-4 w-4" />
              {item.label}
            </button>
          );
        })}
      </div>

      {tab === 'password' && (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-navy-850 p-5 space-y-5 max-w-2xl">
          <div className="flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-navy-900 px-4 py-3">
            <code className="flex-1 font-mono text-sm sm:text-base font-bold text-slate-900 dark:text-white break-all">
              {password}
            </code>
            <button
              type="button"
              onClick={() => copyText(password, 'Password')}
              aria-label="Copy password"
              className="rounded-lg p-2 text-slate-500 hover:bg-slate-200 dark:hover:bg-navy-800"
            >
              <Copy className="h-4 w-4" />
            </button>
          </div>

          <FormField label={`Length: ${pwLength} characters`}>
            <input
              type="range"
              min={8}
              max={64}
              value={pwLength}
              onChange={(e) => setPwLength(Number(e.target.value))}
              className="w-full accent-brand-purple"
            />
          </FormField>

          <div className="flex flex-wrap gap-4 text-xs font-medium">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={pwUpper}
                onChange={(e) => setPwUpper(e.target.checked)}
                className="accent-brand-purple rounded"
              />
              Uppercase (A–Z)
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={pwNumbers}
                onChange={(e) => setPwNumbers(e.target.checked)}
                className="accent-brand-purple rounded"
              />
              Numbers (0–9)
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={pwSymbols}
                onChange={(e) => setPwSymbols(e.target.checked)}
                className="accent-brand-purple rounded"
              />
              Symbols (!@#$...)
            </label>
          </div>

          <button
            type="button"
            onClick={generatePassword}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-brand-purple to-brand-blue px-5 py-2.5 text-sm font-semibold text-white hover:opacity-95"
          >
            <RefreshCw className="h-4 w-4" />
            Generate Secure Password
          </button>
        </div>
      )}

      {tab === 'json' && (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-navy-850 p-5 space-y-4">
          <FormField label="JSON Payload" error={jsonError}>
            <textarea
              rows={10}
              value={jsonInput}
              onChange={(e) => setJsonInput(e.target.value)}
              className={`${inputClassName} font-mono text-xs`}
            />
          </FormField>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => formatJson(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-brand-purple to-brand-blue px-4 py-2 text-xs font-semibold text-white"
            >
              <Check className="h-3.5 w-3.5" /> Validate & Format
            </button>
            <button
              type="button"
              onClick={() => formatJson(false)}
              className="rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200"
            >
              Minify
            </button>
            <button
              type="button"
              onClick={() => copyText(jsonInput, 'JSON')}
              className="rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200"
            >
              Copy
            </button>
          </div>
        </div>
      )}

      {tab === 'text' && (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-navy-850 p-5 space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            {[
              { label: 'Words', value: textStats.words },
              { label: 'Characters', value: textStats.chars },
              { label: 'No Spaces', value: textStats.charsNoSpaces },
              { label: 'Lines', value: textStats.lines },
              { label: 'Read Time', value: `${textStats.readingMins} min` },
            ].map((s) => (
              <div
                key={s.label}
                className="rounded-xl bg-slate-50 dark:bg-navy-900 p-3 border border-slate-100 dark:border-slate-800"
              >
                <span className="text-[11px] text-slate-400 block">{s.label}</span>
                <span className="text-lg font-extrabold text-slate-900 dark:text-white">{s.value}</span>
              </div>
            ))}
          </div>
          <textarea
            rows={7}
            value={textInput}
            onChange={(e) => setTextInput(e.target.value)}
            placeholder="Paste or type text here..."
            className={inputClassName}
          />
        </div>
      )}

      {tab === 'color' && (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-navy-850 p-5 space-y-4 max-w-xl">
          <div className="flex items-center gap-4">
            <input
              type="color"
              value={hexColor}
              onChange={(e) => setHexColor(e.target.value)}
              aria-label="Pick color"
              className="h-14 w-20 cursor-pointer rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent"
            />
            <div className="flex-1">
              <FormField label="HEX Value">
                <input
                  type="text"
                  value={hexColor}
                  onChange={(e) => setHexColor(e.target.value)}
                  className={`${inputClassName} font-mono`}
                />
              </FormField>
            </div>
          </div>

          {rgb && (
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="rounded-xl bg-slate-50 dark:bg-navy-900 p-3 border border-slate-100 dark:border-slate-800">
                <span className="text-slate-400 block">RGB</span>
                <span className="font-mono font-bold text-slate-900 dark:text-white">
                  rgb({rgb.r}, {rgb.g}, {rgb.b})
                </span>
              </div>
              <div className="rounded-xl bg-slate-50 dark:bg-navy-900 p-3 border border-slate-100 dark:border-slate-800">
                <span className="text-slate-400 block">Normalized</span>
                <span className="font-mono font-bold text-slate-900 dark:text-white">
                  ({(rgb.r / 255).toFixed(2)}, {(rgb.g / 255).toFixed(2)}, {(rgb.b / 255).toFixed(2)})
                </span>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
