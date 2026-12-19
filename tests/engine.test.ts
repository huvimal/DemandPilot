import { describe, expect, test } from 'vitest'
import { backtest, forecast, isSeasonal, order } from '../src/engine/forecast'
import { after, build, guess, parseAmount, parseDate, periodOf } from '../src/engine/series'
import { sample } from '../src/sample'
import { parseTable } from '../src/table'

const wave = (n: number, m = 12) => Array.from({ length: n }, (_, i) => 100 + 40 * Math.sin((2 * Math.PI * i) / m))
describe('forecast', () => {
  test('a flat series stays flat, with no width', () => { const f = forecast(new Array<number>(20).fill(50), 3, 12); f.mean.forEach((v) => expect(v).toBeCloseTo(50, 6)); expect(f.high[0]! - f.low[0]!).toBeCloseTo(0, 6) })
  test('a trend goes on', () => { const f = forecast(Array.from({ length: 30 }, (_, i) => 10 + i), 3, 1); expect(f.mean[2]!).toBeGreaterThan(f.mean[0]!); expect(f.mean[0]!).toBeGreaterThan(38) })
  test('a season is found and repeated', () => { const y = wave(48), f = forecast(y, 12, 12); expect(f.seasonal).toBe(true); f.mean.forEach((v, h) => expect(Math.abs(v - y[36 + h]!)).toBeLessThan(6)); expect(isSeasonal([3, 1, 4, 1, 5, 9, 2, 6, 5, 3, 5, 8, 9, 7, 9], 4)).toBe(false) })
  test('sales never fall below zero, also with many zeros', () => { const f = forecast([0, 0, 5, 0, 0, 3, 0, 0, 0, 1, 0, 0, 0, 0, 0], 6, 12); for (const v of [...f.mean, ...f.low, ...f.high]) { expect(v).toBeGreaterThanOrEqual(0); expect(Number.isFinite(v)).toBe(true) } })
  test('the range widens', () => { const f = forecast([12, 15, 9, 14, 18, 11, 16, 13, 17, 20, 15, 19], 6, 1); expect(f.high[5]! - f.low[5]!).toBeGreaterThanOrEqual(f.high[0]! - f.low[0]!) })
  test('trying it on the past never looks at the future', () => { const y = [...wave(48)], a = backtest(y, 3, 12, 1)!; const z = [...y.slice(0, 45), 1e6, 1e6, 1e6]; expect(backtest(z, 3, 12, 1)!.ours).toBeGreaterThan(0.9); expect(a.ours).toBeLessThan(0.1); expect(backtest([1, 2, 3], 2, 12)).toBeNull() })
  test('orders cover the wait and count the stock', () => { const f = forecast(new Array<number>(20).fill(50), 4, 1); expect(order(f, 2, 30)).toEqual({ need: 100, buy: 70 }); expect(order(f, 2, 500).buy).toBe(0) })
})
test.each([['2026-12-31', '2026-12-31'], ['31/12/2026', '2026-12-31'], ['1-2-26', '2026-02-01'], ['2026/03', '2026-03-01'], ['31/02/2026', null], ['abc', null], ['12.5', null]])('date %s', (text, want) => { const d = parseDate(text); expect(d === null ? null : periodOf(d, 'day')).toBe(want) })
test.each([['1.250', 1250], ['1.250,5', 1250.5], ['1,250.5', 1250.5], ['12,5', 12.5], ['1.5', 1.5], ['-3', -3], ['1 200 đ', 1200], ['', null]])('amount %s', (text, want) => expect(parseAmount(text)).toBe(want))
test('periods', () => { expect(periodOf(parseDate('2026-12-20')!, 'week')).toBe('2026-12-14'); expect(after('2026-12-01', 'month')).toBe('2027-01-01') })
describe('tables', () => {
  test('the sample is understood', () => { const t = sample(), c = guess(t); expect(c).toEqual({ date: 'tháng', item: 'sản phẩm', amount: 'số lượng' }); const s = build(t, c)!; expect(s.step).toBe('month'); expect(s.starts).toHaveLength(48); expect(s.items).toHaveLength(7) })
  test('gaps count as zero, bad rows are reported, an unfinished week is left out', () => {
    const t = parseTable('ngày;mã;sl\n' + ['01/06/2026;A;5', '09/06/2026;A;7', '10/06/2026;A;1', '24/06/2026;A;2', '29/06/2026;A;9', 'x;A;1'].join('\n'), 'x.csv'), s = build(t, guess(t), 'week')!
    expect(s.starts).toEqual(['2026-06-01', '2026-06-08', '2026-06-15', '2026-06-22']); expect(s.items[0]!.values).toEqual([5, 8, 0, 2]); expect(s.skipped).toBe(1)
  })
  test('a table without dates is refused', () => { const t = parseTable('a,b\nx,y', 'x.csv'); expect(build(t, guess(t))).toBeNull() })
})
