export type BMICategory =
  | 'Underweight'
  | 'Healthy Weight'
  | 'Overweight'
  | 'Obesity (Class I)'
  | 'Obesity (Class II)'
  | 'Obesity (Class III)'
  | 'Obesity';

export interface BMIResult {
  bmi: number;
  category: BMICategory;
  isPediatric: boolean;
  ageYears: number;
  percentileEstimate?: number;
  healthyWeightRangeKg: { min: number; max: number };
  guidance: string;
  formulaUsed: string;
}

/**
 * LMS reference median & spread approximation for BMI-for-age (ages 2-19)
 * Derived from CDC 2000 BMI-for-age growth reference (5th, 50th, 85th, 95th percentiles).
 * Used only to provide age-appropriate pediatric interpretation rather than adult cutoffs.
 */
interface PediatricBmiCutoffs {
  p5: number;
  p50: number;
  p85: number;
  p95: number;
}

const PEDIATRIC_MALE_CUTOFFS: Record<number, PediatricBmiCutoffs> = {
  2: { p5: 14.7, p50: 16.5, p85: 18.2, p95: 19.3 },
  3: { p5: 14.3, p50: 16.0, p85: 17.4, p95: 18.2 },
  4: { p5: 14.0, p50: 15.6, p85: 16.9, p95: 17.8 },
  5: { p5: 13.8, p50: 15.4, p85: 16.8, p95: 17.9 },
  6: { p5: 13.7, p50: 15.4, p85: 17.0, p95: 18.4 },
  7: { p5: 13.7, p50: 15.5, p85: 17.4, p95: 19.2 },
  8: { p5: 13.8, p50: 15.8, p85: 18.0, p95: 20.1 },
  9: { p5: 14.0, p50: 16.2, p85: 18.6, p95: 21.1 },
  10: { p5: 14.2, p50: 16.6, p85: 19.4, p95: 22.2 },
  11: { p5: 14.6, p50: 17.2, p85: 20.2, p95: 23.2 },
  12: { p5: 15.0, p50: 17.8, p85: 21.0, p95: 24.2 },
  13: { p5: 15.5, p50: 18.5, p85: 21.9, p95: 25.2 },
  14: { p5: 16.0, p50: 19.2, p85: 22.7, p95: 26.0 },
  15: { p5: 16.6, p50: 19.9, p85: 23.5, p95: 26.8 },
  16: { p5: 17.1, p50: 20.5, p85: 24.2, p95: 27.6 },
  17: { p5: 17.7, p50: 21.2, p85: 24.9, p95: 28.3 },
  18: { p5: 18.2, p50: 21.9, p85: 25.7, p95: 29.0 },
  19: { p5: 18.7, p50: 22.5, p85: 26.4, p95: 29.7 },
};

const PEDIATRIC_FEMALE_CUTOFFS: Record<number, PediatricBmiCutoffs> = {
  2: { p5: 14.4, p50: 16.2, p85: 18.0, p95: 19.1 },
  3: { p5: 14.0, p50: 15.7, p85: 17.2, p95: 18.3 },
  4: { p5: 13.7, p50: 15.3, p85: 16.8, p95: 18.0 },
  5: { p5: 13.5, p50: 15.2, p85: 16.8, p95: 18.3 },
  6: { p5: 13.4, p50: 15.2, p85: 17.1, p95: 18.8 },
  7: { p5: 13.4, p50: 15.4, p85: 17.6, p95: 19.7 },
  8: { p5: 13.5, p50: 15.8, p85: 18.3, p95: 20.7 },
  9: { p5: 13.7, p50: 16.3, p85: 19.1, p95: 21.8 },
  10: { p5: 14.0, p50: 16.9, p85: 20.0, p95: 23.0 },
  11: { p5: 14.4, p50: 17.5, p85: 20.9, p95: 24.1 },
  12: { p5: 14.8, p50: 18.1, p85: 21.7, p95: 25.3 },
  13: { p5: 15.3, p50: 18.7, p85: 22.6, p95: 26.3 },
  14: { p5: 15.8, p50: 19.3, p85: 23.3, p95: 27.3 },
  15: { p5: 16.3, p50: 19.9, p85: 24.0, p95: 28.1 },
  16: { p5: 16.8, p50: 20.4, p85: 24.7, p95: 28.9 },
  17: { p5: 17.2, p50: 20.9, p85: 25.2, p95: 29.6 },
  18: { p5: 17.6, p50: 21.3, p85: 25.7, p95: 30.3 },
  19: { p5: 17.8, p50: 21.6, p85: 26.1, p95: 31.0 },
};

function interpolatePercentile(bmi: number, c: PediatricBmiCutoffs): number {
  if (bmi <= c.p5) return Math.max(1, Math.round((bmi / c.p5) * 5));
  if (bmi <= c.p50) return Math.round(5 + ((bmi - c.p5) / (c.p50 - c.p5)) * 45);
  if (bmi <= c.p85) return Math.round(50 + ((bmi - c.p50) / (c.p85 - c.p50)) * 35);
  if (bmi <= c.p95) return Math.round(85 + ((bmi - c.p85) / (c.p95 - c.p85)) * 10);
  return Math.min(99, Math.round(95 + ((bmi - c.p95) / 4) * 4));
}

export function calculateBMI(params: {
  weightKg: number;
  heightCm: number;
  ageYears: number;
  sex: 'male' | 'female';
}): BMIResult {
  const { weightKg, heightCm, ageYears, sex } = params;
  const heightM = heightCm / 100;
  const bmi = weightKg / (heightM * heightM);
  const roundedAge = Math.min(19, Math.max(2, Math.round(ageYears)));

  // Children and teens (ages 2 to 19): CDC BMI-for-age percentile cutoffs
  if (ageYears < 20) {
    const table = sex === 'male' ? PEDIATRIC_MALE_CUTOFFS : PEDIATRIC_FEMALE_CUTOFFS;
    const cutoffs = table[roundedAge];
    const percentile = interpolatePercentile(bmi, cutoffs);

    let category: BMICategory = 'Healthy Weight';
    let guidance =
      'BMI falls within the 5th to <85th percentile for this age and sex (CDC pediatric growth reference).';

    if (bmi < cutoffs.p5) {
      category = 'Underweight';
      guidance =
        'BMI is below the 5th percentile for this age and sex. Consult a pediatrician for personalized growth tracking.';
    } else if (bmi >= cutoffs.p95) {
      category = 'Obesity';
      guidance =
        'BMI is at or above the 95th percentile for this age and sex. Adult BMI thresholds are NOT applied to children and teenagers.';
    } else if (bmi >= cutoffs.p85) {
      category = 'Overweight';
      guidance =
        'BMI is between the 85th and <95th percentile for this age and sex. Pediatric growth percentiles differ from adult BMI cutoffs.';
    }

    return {
      bmi,
      category,
      isPediatric: true,
      ageYears,
      percentileEstimate: percentile,
      healthyWeightRangeKg: {
        min: cutoffs.p5 * heightM * heightM,
        max: cutoffs.p85 * heightM * heightM,
      },
      guidance,
      formulaUsed: 'BMI = weight (kg) / height (m)² evaluated against CDC BMI-for-age percentiles (ages 2–19)',
    };
  }

  // Adults (20+ years): WHO adult BMI classifications
  let category: BMICategory = 'Healthy Weight';
  let guidance = 'Within the standard WHO healthy adult range (18.5 – 24.9 kg/m²).';

  if (bmi < 18.5) {
    category = 'Underweight';
    guidance = 'Below the WHO adult threshold of 18.5 kg/m².';
  } else if (bmi < 25) {
    category = 'Healthy Weight';
    guidance = 'Within the standard WHO healthy adult range (18.5 – 24.9 kg/m²).';
  } else if (bmi < 30) {
    category = 'Overweight';
    guidance = 'Within the WHO adult overweight range (25.0 – 29.9 kg/m²).';
  } else if (bmi < 35) {
    category = 'Obesity (Class I)';
    guidance = 'Within WHO Obesity Class I (30.0 – 34.9 kg/m²).';
  } else if (bmi < 40) {
    category = 'Obesity (Class II)';
    guidance = 'Within WHO Obesity Class II (35.0 – 39.9 kg/m²).';
  } else {
    category = 'Obesity (Class III)';
    guidance = 'At or above WHO Obesity Class III (≥ 40.0 kg/m²).';
  }

  return {
    bmi,
    category,
    isPediatric: false,
    ageYears,
    healthyWeightRangeKg: {
      min: 18.5 * heightM * heightM,
      max: 24.9 * heightM * heightM,
    },
    guidance,
    formulaUsed: 'BMI = weight (kg) / height (m)² evaluated against WHO adult thresholds (20+ years)',
  };
}

export function calculateBMR(params: {
  weightKg: number;
  heightCm: number;
  ageYears: number;
  sex: 'male' | 'female';
}): { mifflinStJeor: number; harrisBenedict: number } {
  const { weightKg, heightCm, ageYears, sex } = params;
  const mifflin =
    10 * weightKg + 6.25 * heightCm - 5 * ageYears + (sex === 'male' ? 5 : -161);
  const harris =
    sex === 'male'
      ? 88.362 + 13.397 * weightKg + 4.799 * heightCm - 5.677 * ageYears
      : 447.593 + 9.247 * weightKg + 3.098 * heightCm - 4.33 * ageYears;
  return { mifflinStJeor: mifflin, harrisBenedict: harris };
}

export const ACTIVITY_MULTIPLIERS = [
  { id: 'sedentary', label: 'Sedentary (little or no exercise)', factor: 1.2 },
  { id: 'light', label: 'Lightly active (1–3 days/week)', factor: 1.375 },
  { id: 'moderate', label: 'Moderately active (3–5 days/week)', factor: 1.55 },
  { id: 'very', label: 'Very active (6–7 days/week)', factor: 1.725 },
  { id: 'extra', label: 'Extra active (physical job / 2x training)', factor: 1.9 },
] as const;

export function calculateStatistics(values: number[]): {
  count: number;
  sum: number;
  mean: number;
  geometricMean: number | null;
  harmonicMean: number | null;
  median: number;
  modes: number[];
  min: number;
  max: number;
  range: number;
  populationVariance: number;
  sampleVariance: number;
  populationStdDev: number;
  sampleStdDev: number;
  q1: number;
  q3: number;
  iqr: number;
} {
  const sorted = [...values].sort((a, b) => a - b);
  const count = sorted.length;
  const sum = sorted.reduce((acc, v) => acc + v, 0);
  const mean = sum / count;

  const getMedian = (arr: number[]) => {
    const mid = Math.floor(arr.length / 2);
    return arr.length % 2 === 0 ? (arr[mid - 1] + arr[mid]) / 2 : arr[mid];
  };

  const median = getMedian(sorted);
  const lowerHalf = sorted.slice(0, Math.floor(count / 2));
  const upperHalf = sorted.slice(Math.ceil(count / 2));
  const q1 = count >= 2 ? getMedian(lowerHalf) : sorted[0];
  const q3 = count >= 2 ? getMedian(upperHalf) : sorted[0];

  const freq = new Map<number, number>();
  let maxFreq = 0;
  for (const v of sorted) {
    const f = (freq.get(v) ?? 0) + 1;
    freq.set(v, f);
    if (f > maxFreq) maxFreq = f;
  }
  const modes =
    maxFreq > 1 ? Array.from(freq.entries()).filter(([, f]) => f === maxFreq).map(([v]) => v) : [];

  const sqDiffSum = sorted.reduce((acc, v) => acc + Math.pow(v - mean, 2), 0);
  const populationVariance = sqDiffSum / count;
  const sampleVariance = count > 1 ? sqDiffSum / (count - 1) : 0;

  const allPositive = sorted.every((v) => v > 0);
  const geometricMean = allPositive
    ? Math.exp(sorted.reduce((acc, v) => acc + Math.log(v), 0) / count)
    : null;
  const harmonicMean = allPositive
    ? count / sorted.reduce((acc, v) => acc + 1 / v, 0)
    : null;

  return {
    count,
    sum,
    mean,
    geometricMean,
    harmonicMean,
    median,
    modes,
    min: sorted[0],
    max: sorted[count - 1],
    range: sorted[count - 1] - sorted[0],
    populationVariance,
    sampleVariance,
    populationStdDev: Math.sqrt(populationVariance),
    sampleStdDev: Math.sqrt(sampleVariance),
    q1,
    q3,
    iqr: q3 - q1,
  };
}

/**
 * Safe recursive-descent mathematical expression evaluator for Scientific Calculator.
 * Supports +, -, *, /, ^, %, parentheses, constants (pi, e), and functions
 * (sin, cos, tan, asin, acos, atan, ln, log, sqrt, abs, fact).
 */
export function evaluateScientificExpression(rawExpr: string, angleUnit: 'deg' | 'rad'): number {
  const expr = rawExpr
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .replace(/−/g, '-')
    .replace(/π/g, 'pi')
    .replace(/\s+/g, '');

  if (!expr) throw new Error('Empty expression');

  let pos = 0;
  const toRad = (v: number) => (angleUnit === 'deg' ? (v * Math.PI) / 180 : v);
  const fromRad = (v: number) => (angleUnit === 'deg' ? (v * 180) / Math.PI : v);

  const factorial = (n: number): number => {
    if (!Number.isInteger(n) || n < 0 || n > 170) {
      throw new Error('Factorial requires an integer between 0 and 170');
    }
    let res = 1;
    for (let i = 2; i <= n; i++) res *= i;
    return res;
  };

  const peek = () => expr[pos] ?? '';
  const consume = () => expr[pos++] ?? '';

  function parseExpression(): number {
    let val = parseTerm();
    while (peek() === '+' || peek() === '-') {
      const op = consume();
      const right = parseTerm();
      val = op === '+' ? val + right : val - right;
    }
    return val;
  }

  function parseTerm(): number {
    let val = parsePower();
    while (peek() === '*' || peek() === '/' || peek() === '%') {
      const op = consume();
      const right = parsePower();
      if (op === '*') val *= right;
      else if (op === '/') {
        if (right === 0) throw new Error('Division by zero');
        val /= right;
      } else {
        if (right === 0) throw new Error('Modulo by zero');
        val %= right;
      }
    }
    return val;
  }

  function parsePower(): number {
    const base = parseUnary();
    if (peek() === '^') {
      consume();
      return Math.pow(base, parsePower());
    }
    return base;
  }

  function parseUnary(): number {
    if (peek() === '+') {
      consume();
      return parseUnary();
    }
    if (peek() === '-') {
      consume();
      return -parseUnary();
    }
    return parsePostfix();
  }

  function parsePostfix(): number {
    let val = parsePrimary();
    while (peek() === '!') {
      consume();
      val = factorial(val);
    }
    return val;
  }

  function parsePrimary(): number {
    if (peek() === '(') {
      consume();
      const val = parseExpression();
      if (consume() !== ')') throw new Error('Mismatched parentheses');
      return val;
    }

    // Number literal
    if (/[0-9.]/.test(peek())) {
      const start = pos;
      let dotCount = 0;
      while (/[0-9.]/.test(peek())) {
        if (peek() === '.') dotCount++;
        if (dotCount > 1) throw new Error('Invalid number format');
        consume();
      }
      if (peek() === 'e' || peek() === 'E') {
        consume();
        if (peek() === '+' || peek() === '-') consume();
        if (!/[0-9]/.test(peek())) throw new Error('Invalid scientific notation');
        while (/[0-9]/.test(peek())) consume();
      }
      const num = Number(expr.slice(start, pos));
      if (!Number.isFinite(num)) throw new Error('Number out of range');
      return num;
    }

    // Identifier (function or constant)
    if (/[a-zA-Z]/.test(peek())) {
      const start = pos;
      while (/[a-zA-Z0-9]/.test(peek())) consume();
      const ident = expr.slice(start, pos).toLowerCase();

      if (ident === 'pi') return Math.PI;
      if (ident === 'e') return Math.E;

      if (peek() !== '(') throw new Error(`Unknown identifier "${ident}"`);
      consume(); // '('
      const arg = parseExpression();
      if (consume() !== ')') throw new Error(`Missing closing parenthesis for ${ident}`);

      switch (ident) {
        case 'sin':
          return Math.sin(toRad(arg));
        case 'cos':
          return Math.cos(toRad(arg));
        case 'tan':
          return Math.tan(toRad(arg));
        case 'asin':
          if (arg < -1 || arg > 1) throw new Error('asin domain error [-1, 1]');
          return fromRad(Math.asin(arg));
        case 'acos':
          if (arg < -1 || arg > 1) throw new Error('acos domain error [-1, 1]');
          return fromRad(Math.acos(arg));
        case 'atan':
          return fromRad(Math.atan(arg));
        case 'ln':
          if (arg <= 0) throw new Error('ln domain error (> 0)');
          return Math.log(arg);
        case 'log':
          if (arg <= 0) throw new Error('log domain error (> 0)');
          return Math.log10(arg);
        case 'sqrt':
          if (arg < 0) throw new Error('sqrt domain error (≥ 0)');
          return Math.sqrt(arg);
        case 'abs':
          return Math.abs(arg);
        default:
          throw new Error(`Unsupported function "${ident}"`);
      }
    }

    throw new Error(`Unexpected token "${peek()}"`);
  }

  const result = parseExpression();
  if (pos < expr.length) throw new Error(`Unexpected character "${peek()}"`);
  if (!Number.isFinite(result)) throw new Error('Result is undefined or infinite');
  return result;
}
