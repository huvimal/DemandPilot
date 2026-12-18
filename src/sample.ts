import type { Table } from './table'

/** Four years of made-up monthly sales of a small household shop. */
export function sample(): Table {
  let seed = 11
  const noise = () => { let s = 0; for (let i = 0; i < 6; i++) { seed = (seed * 48271) % 2147483647; s += seed / 2147483647 } return (s - 3) * 0.14 }
  const peak = (m: number, at: number, height: number, wide = 1.6) => height * Math.exp(-(Math.min(Math.abs(m - at), 12 - Math.abs(m - at)) ** 2) / (2 * wide * wide))
  const goods: [string, (t: number, m: number) => number][] = [
    ['Quạt đứng', (t, m) => (120 + t) * (0.55 + peak(m, 4, 1.5))], ['Chăn bông', (_, m) => 90 * (0.25 + peak(m, 11, 2.6))], ['Bình giữ nhiệt', (t) => 140 + 4.2 * t], ['Nồi chiên không dầu', (t, m) => 190 * Math.exp(-t / 90) * (0.9 + peak(m, 0, 0.5, 1))],
    ['Đèn bàn học', (_, m) => 85 * (0.7 + peak(m, 7, 1.4, 1))], ['Hộp cơm điện', () => 70], ['Bộ dao bếp', (t) => 48 + t * 0.3],
  ]
  const rows = Array.from({ length: 48 }, (_, t) => {
    const m = (t + 11) % 12, date = `${2022 + Math.floor((t + 11) / 12)}-${String(m + 1).padStart(2, '0')}-01`
    return goods.map(([name, f]) => [date, name, String(Math.max(0, Math.round(f(t, m) * (1 + noise()))))])
  }).flat()
  return { name: 'ban-hang-mau', columns: ['tháng', 'sản phẩm', 'số lượng'], rows }
}
