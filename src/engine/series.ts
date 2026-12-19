import type { Table } from '../table'

export type Step = 'day' | 'week' | 'month'
export const SEASON: Record<Step, number> = { day: 7, week: 52, month: 12 }
export interface Columns { date: string; item: string; amount: string }
export interface Item { name: string; values: number[] }
export interface Series { step: Step; starts: string[]; items: Item[]; skipped: number }

/** 2026-12-31, 31/12/2026, 31-12-26 and 2026/12 become days. Vietnamese order: day first. */
export function parseDate(text: string): number | null {
  const t = text.trim()
  let m = /^(\d{4})[-/.](\d{1,2})(?:[-/.](\d{1,2}))?/.exec(t), y: number, mo: number, d: number
  if (m) { y = +m[1]!; mo = +m[2]!; d = m[3] ? +m[3] : 1 } else {
    m = /^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4}|\d{2})(?!\d)/.exec(t)
    if (!m) return null
    d = +m[1]!; mo = +m[2]!; y = +m[3]! < 100 ? 2000 + +m[3]! : +m[3]!
  }
  const date = new Date(Date.UTC(y, mo - 1, d))
  return date.getUTCMonth() === mo - 1 && date.getUTCDate() === d ? date.getTime() / 864e5 : null
}
/** 1.250,5 and 1,250.5 are the same amount. A single separator before exactly three digits marks thousands. */
export function parseAmount(text: string): number | null {
  let t = text.replace(/[^\d.,-]/g, '')
  if (!/\d/.test(t)) return null
  const dot = t.lastIndexOf('.'), comma = t.lastIndexOf(',')
  if (dot >= 0 && comma >= 0) t = dot > comma ? t.replace(/,/g, '') : t.replace(/\./g, '').replace(',', '.')
  else if (comma >= 0) t = /^-?\d{1,3}(?:,\d{3})+$/.test(t) ? t.replace(/,/g, '') : t.replace(',', '.')
  else if (/^-?\d{1,3}(?:\.\d{3})+$/.test(t)) t = t.replace(/\./g, '')
  const v = Number(t)
  return Number.isFinite(v) ? v : null
}
const isoDay = (day: number) => new Date(day * 864e5).toISOString().slice(0, 10)
/** First day of the period that holds a day. Weeks start on Monday. */
export function periodOf(day: number, step: Step): string {
  if (step === 'day') return isoDay(day)
  if (step === 'week') return isoDay(day - ((day + 3) % 7))
  return `${isoDay(day).slice(0, 7)}-01`
}
export function after(start: string, step: Step): string {
  const d = new Date(`${start}T00:00:00Z`)
  if (step === 'month') d.setUTCMonth(d.getUTCMonth() + 1); else d.setUTCDate(d.getUTCDate() + (step === 'day' ? 1 : 7))
  return d.toISOString().slice(0, 10)
}

export function guess(t: Table): Columns {
  const look = t.columns.map((name, i) => { const v = t.rows.slice(0, 400).map((r) => r[i]!); return { name, dates: v.filter((x) => parseDate(x) !== null).length / v.length, numbers: v.filter((x) => /^[\s\d.,-]+$/.test(x) && parseAmount(x) !== null).length / v.length, kinds: new Set(v).size } })
  const date = look.find((c) => c.dates > 0.8)?.name ?? '', rest = look.filter((c) => c.name !== date)
  const amount = rest.find((c) => c.numbers > 0.8 && /(?:số lượng|sl|quantity|qty|units|amount|sales|bán|doanh)/i.test(c.name))?.name ?? rest.filter((c) => c.numbers > 0.8).sort((a, b) => b.kinds - a.kinds)[0]?.name ?? ''
  const item = rest.find((c) => c.name !== amount && /(?:tên|sản phẩm|mặt hàng|item|product|sku|name|mã)/i.test(c.name))?.name ?? rest.find((c) => c.name !== amount && c.numbers < 0.5 && c.kinds < t.rows.length / 3)?.name ?? ''
  return { date, item, amount }
}

/** The longest steps that still leave enough periods to learn from. */
export function bestStep(days: number[]): Step {
  let from = Infinity, to = -Infinity
  for (const d of days) { from = Math.min(from, d); to = Math.max(to, d) }
  const span = to - from
  return span > 24 * 30 ? 'month' : span > 16 * 7 ? 'week' : 'day'
}

/** Adds up every period. Periods without a sale count as zero, and a last period that is not over yet is left out. */
export function build(t: Table, c: Columns, wanted?: Step): Series | null {
  const [di, ii, ai] = [c.date, c.item, c.amount].map((n) => t.columns.indexOf(n)) as [number, number, number]
  if (di < 0 || ai < 0) return null
  const rows = t.rows.flatMap((r) => { const day = parseDate(r[di]!), amount = parseAmount(r[ai]!); return day === null || amount === null ? [] : [{ day, amount, item: ii < 0 ? '' : r[ii]!.trim() }] })
  if (!rows.length) return null
  const step = wanted ?? bestStep(rows.map((r) => r.day)), sums = new Map<string, Map<string, number>>()
  let first = rows[0]!.day, last = first
  for (const r of rows) { first = Math.min(first, r.day); last = Math.max(last, r.day) }
  const starts: string[] = [], lastDay = isoDay(last + 1)
  const regular = new Set(rows.map((r) => r.day)).size <= new Set(rows.map((r) => periodOf(r.day, step))).size // already one date a period
  for (let s = periodOf(first, step); s <= isoDay(last); s = after(s, step)) if (regular || after(s, step) <= lastDay || starts.length < 2) starts.push(s)
  for (const r of rows) { const key = periodOf(r.day, step); let m = sums.get(r.item); if (!m) sums.set(r.item, (m = new Map())); m.set(key, (m.get(key) ?? 0) + r.amount) }
  const items = [...sums].map(([name, m]) => ({ name, values: starts.map((s) => m.get(s) ?? 0) })).sort((a, b) => b.values.reduce((x, y) => x + y, 0) - a.values.reduce((x, y) => x + y, 0))
  return { step, starts, items, skipped: t.rows.length - rows.length }
}
