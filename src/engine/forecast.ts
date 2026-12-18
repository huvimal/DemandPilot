/** Forecasts one series at a time with short, well tested statistical methods: no training data from elsewhere is needed. */
export interface Forecast { mean: number[]; /** Standard error of every step, before the interval width is applied. */ error: number[]; seasonal: boolean }
export type Method = (y: number[], steps: number, season: number) => Forecast

const sum = (a: number[]) => a.reduce((x, y) => x + y, 0)
const mean = (a: number[]) => sum(a) / a.length

/** Whether the pattern repeats: the autocorrelation at one season must pass a 90% test. */
export function isSeasonal(y: number[], m: number): boolean {
  if (m < 2 || y.length < 3 * m) return false
  const avg = mean(y), d = y.map((v) => v - avg), total = sum(d.map((v) => v * v))
  if (!total) return false
  const r = (k: number) => { let s = 0; for (let i = k; i < d.length; i++) s += d[i]! * d[i - k]!; return s / total }
  let wide = 1
  for (let k = 1; k < m; k++) wide += 2 * r(k) ** 2
  return Math.abs(r(m)) > 1.645 * Math.sqrt(wide / y.length)
}

/** Classical decomposition. Shares of the trend, or distances from it when the series touches zero. */
export function seasonOf(y: number[], m: number): { factors: number[]; times: boolean } {
  const times = y.every((v) => v > 0), half = Math.floor(m / 2), parts: number[][] = Array.from({ length: m }, () => [])
  for (let i = half; i < y.length - half; i++) {
    let t = 0
    for (let k = -half; k <= half; k++) t += y[i + k]! * (m % 2 === 0 && Math.abs(k) === half ? 0.5 : 1)
    t /= m
    if (!times || t) parts[i % m]!.push(times ? y[i]! / t : y[i]! - t)
  }
  const raw = parts.map((p) => (p.length ? mean(p) : times ? 1 : 0)), avg = mean(raw)
  return { factors: raw.map((f) => (times ? f / avg : f - avg)), times }
}

function smooth(y: number[], alpha: number): { level: number; errors: number } {
  let level = y[0]!, errors = 0
  for (let i = 1; i < y.length; i++) { const e = y[i]! - level; errors += e * e; level += alpha * e }
  return { level, errors }
}
function bestAlpha(y: number[]): { alpha: number; level: number; errors: number } {
  let a = 0.01, b = 0.99
  const at = (x: number) => smooth(y, x).errors, g = (Math.sqrt(5) - 1) / 2
  let c = b - g * (b - a), d = a + g * (b - a), fc = at(c), fd = at(d)
  for (let i = 0; i < 14; i++) if (fc < fd) { b = d; d = c; fd = fc; c = b - g * (b - a); fc = at(c) } else { a = c; c = d; fc = fd; d = a + g * (b - a); fd = at(d) }
  const alpha = (a + b) / 2
  return { alpha, ...smooth(y, alpha) }
}

/** Theta method (Assimakopoulos & Nikolopoulos, 2000), winner of the M3 competition. */
function theta(y: number[], steps: number): number[] {
  const n = y.length, tx = (n - 1) / 2, ty = mean(y)
  let top = 0, low = 0
  y.forEach((v, i) => { top += (i - tx) * (v - ty); low += (i - tx) ** 2 })
  const slope = low ? top / low : 0, start = ty - slope * tx, { level } = bestAlpha(y.map((v, i) => 2 * v - start - slope * i))
  return Array.from({ length: steps }, (_, h) => (level + start + slope * (n + h)) / 2)
}

/** Exponential smoothing with a trend that fades. */
function damped(y: number[], steps: number): number[] {
  let best = { errors: Infinity, level: y.at(-1)!, trend: 0, phi: 1 }
  for (const phi of [0.8, 0.9, 0.95, 0.98]) for (const alpha of [0.05, 0.15, 0.3, 0.5, 0.7, 0.9]) for (const beta of [0.01, 0.05, 0.1, 0.25, 0.5]) {
    let level = y[0]!, trend = y.length > 1 ? (y[Math.min(4, y.length - 1)]! - y[0]!) / Math.min(4, y.length - 1) : 0, errors = 0
    for (let i = 1; i < y.length; i++) { const guess = level + phi * trend, e = y[i]! - guess; errors += e * e; if (errors > best.errors) break; level = guess + alpha * e; trend = phi * trend + alpha * beta * e }
    if (errors < best.errors) best = { errors, level, trend, phi }
  }
  let add = 0
  return Array.from({ length: steps }, (_, h) => { add += best.phi ** (h + 1); return best.level + add * best.trend })
}

function withSeason(core: (y: number[], steps: number) => number[]): Method {
  return (y, steps, m) => {
    const seasonal = isSeasonal(y, m), s = seasonal ? seasonOf(y, m) : null
    const flat = s ? y.map((v, i) => (s.times ? v / s.factors[i % m]! : v - s.factors[i % m]!)) : y
    const { alpha, errors } = bestAlpha(flat), sigma = Math.sqrt(errors / Math.max(1, flat.length - 2))
    const back = (v: number, h: number) => { const f = s?.factors[(y.length + h) % m]; return f === undefined ? v : s!.times ? v * f : v + f }
    return { mean: core(flat, steps).map(back), error: Array.from({ length: steps }, (_, h) => sigma * Math.sqrt(1 + h * alpha * alpha) * (s?.times ? Math.abs(s.factors[(y.length + h) % m]!) : 1)), seasonal }
  }
}

export const METHODS: Record<string, Method> = {
  'Last value': withSeason((y, steps) => new Array<number>(steps).fill(y.at(-1)!)),
  'Smoothing': withSeason((y, steps) => new Array<number>(steps).fill(bestAlpha(y).level)),
  'Damped trend': withSeason(damped),
  'Theta': withSeason(theta),
  'DemandPilot': withSeason((y, steps) => { const a = theta(y, steps), b = damped(y, steps); return a.map((v, h) => (v + b[h]!) / 2) }),
}
/** How many standard errors the 80% range spans to each side. Set on the development series so that it holds 80% of outcomes. */
export const WIDTH = 1.45

export interface Range { mean: number[]; low: number[]; high: number[]; error: number[]; seasonal: boolean }
export function forecast(y: number[], steps: number, season: number, positive = y.every((v) => v >= 0)): Range {
  const f = METHODS['DemandPilot']!(y, steps, season), floor = (v: number) => (positive ? Math.max(0, v) : v)
  return { mean: f.mean.map(floor), low: f.mean.map((v, h) => floor(v - WIDTH * f.error[h]!)), high: f.mean.map((v, h) => floor(v + WIDTH * f.error[h]!)), error: f.error, seasonal: f.seasonal }
}

/** Forecasts the last periods from the ones before and compares, next to simply repeating the last season. */
export function backtest(y: number[], steps: number, season: number, rounds = 4): { ours: number; simple: number; rounds: number } | null {
  let ours = 0, simple = 0, total = 0, done = 0
  for (let r = 0; r < rounds; r++) {
    const end = y.length - r * steps, past = y.slice(0, end - steps), real = y.slice(end - steps, end)
    if (past.length < Math.max(8, season > 1 && y.length > 3 * season ? season + 4 : 8)) break
    const f = forecast(past, steps, season), lag = past.length >= season && season > 1 ? season : 1
    real.forEach((v, h) => { ours += Math.abs(v - f.mean[h]!); simple += Math.abs(v - past[past.length - lag + (h % lag)]!); total += Math.abs(v) })
    done++
  }
  return done && total ? { ours: ours / total, simple: simple / total, rounds: done } : null
}

/** How much to order so that stock lasts until the next delivery in about nine cases out of ten. Assumes that the misses of single periods are independent. */
export function order(f: Range, wait: number, stock: number): { need: number; buy: number } {
  const steps = Math.min(wait, f.mean.length), need = sum(f.mean.slice(0, steps)) + WIDTH * Math.sqrt(sum(f.error.slice(0, steps).map((e) => e * e)))
  return { need, buy: Math.max(0, Math.ceil(need - stock)) }
}
