import type { Step } from './engine/series'
export type Lang = 'vi' | 'en'
const d = (s: string) => new Date(`${s}T00:00:00Z`)
const vi = {
  switch: 'English', switchTo: 'en' as Lang, locale: 'vi', n: (x: number) => x.toLocaleString('vi', { maximumFractionDigits: Math.abs(x) < 10 ? 1 : 0 }), p: (x: number) => x.toLocaleString('vi', { style: 'percent', maximumFractionDigits: 0 }),
  when: (s: string, k: Step) => k === 'month' ? `tháng ${d(s).getUTCMonth() + 1}/${d(s).getUTCFullYear()}` : `${k === 'week' ? 'tuần ' : 'ngày '}${d(s).getUTCDate()}/${d(s).getUTCMonth() + 1}`, short: (s: string, k: Step) => k === 'month' ? `${d(s).getUTCMonth() + 1}/${String(d(s).getUTCFullYear()).slice(2)}` : `${d(s).getUTCDate()}/${d(s).getUTCMonth() + 1}`,
  open: 'Mở tệp bán hàng', sample: 'Dùng số liệu mẫu', kinds: 'CSV, JSON. Cần cột ngày và cột số lượng.', private: 'Số liệu được tính ngay trong trình duyệt và không gửi đi đâu.',
  head: (when: string, mean: string, item: string) => [`Dự kiến ${when} bán `, mean, item ? ` ${item}.` : '.'] as [string, string, string], range: (a: string, b: string) => `Khả năng cao nằm giữa ${a} và ${b}.`,
  goods: 'Mặt hàng', all: 'Tất cả', date: 'Cột ngày', item: 'Cột mặt hàng', amount: 'Cột số lượng', none: 'Không có', step: 'Tính theo', steps: { day: 'Ngày', week: 'Tuần', month: 'Tháng' } as Record<Step, string>, ahead: 'Nhìn trước', unit: { day: 'ngày', week: 'tuần', month: 'tháng' } as Record<Step, string>,
  sold: 'Đã bán', next: 'Dự báo', likely: 'Khoảng 80%', table: 'Xem dạng bảng', period: 'Kỳ', low: 'Thấp', high: 'Cao',
  trust: 'Tin được đến đâu?', trustText: (ours: string, simple: string, r: number) => `Thử dự báo ${r} lần trên quá khứ: lệch trung bình ${ours}, trong khi lặp lại mùa trước lệch ${simple}.`, better: 'Dự báo này hơn cách lặp lại.', worse: 'Với mặt hàng này, lặp lại mùa trước còn tốt hơn. Hãy dè chừng con số trên.', short0: 'Chưa đủ kỳ để thử trên quá khứ.',
  seasonal: 'Có mùa rõ rệt.', flat: 'Không thấy mùa rõ rệt.', buy: 'Cần nhập bao nhiêu?', stock: 'Đang có', wait: 'Hàng về sau', buyText: (b: string) => ['Nhập thêm ', b, '.'] as [string, string, string], enough: 'Đủ hàng, chưa cần nhập.', buyHint: (n: string, w: string) => `Để đủ bán trong ${w} ở khoảng 9 trên 10 trường hợp cần ${n}.`,
  limits: 'Dự báo chỉ dựa vào số đã bán. Nó không biết khuyến mãi, hết hàng, đối thủ hay Tết rơi vào tháng nào.', csv: 'Tải dự báo', code: 'Mã nguồn và kết quả đo', problem: 'Không đọc được tệp này. Cần bảng CSV hoặc JSON có cột ngày và cột số.', few: 'Cần ít nhất 8 kỳ để dự báo. Hãy chọn kỳ ngắn hơn hoặc thêm số liệu.', skipped: (n: string) => `Bỏ qua ${n} dòng không có ngày hoặc số hợp lệ.`,
}
const en: typeof vi = {
  switch: 'Tiếng Việt', switchTo: 'vi', locale: 'en', n: (x) => x.toLocaleString('en', { maximumFractionDigits: Math.abs(x) < 10 ? 1 : 0 }), p: (x) => x.toLocaleString('en', { style: 'percent', maximumFractionDigits: 0 }),
  when: (s, k) => k === 'month' ? d(s).toLocaleDateString('en', { month: 'long', year: 'numeric', timeZone: 'UTC' }) : `${k === 'week' ? 'the week of ' : ''}${d(s).toLocaleDateString('en', { day: 'numeric', month: 'short', timeZone: 'UTC' })}`, short: (s, k) => d(s).toLocaleDateString('en', k === 'month' ? { month: 'short', year: '2-digit', timeZone: 'UTC' } : { day: 'numeric', month: 'short', timeZone: 'UTC' }),
  open: 'Open sales file', sample: 'Use sample figures', kinds: 'CSV or JSON with a date column and a quantity column.', private: 'Figures are worked out in your browser and sent nowhere.',
  head: (when, mean, item) => [`Expect to sell `, mean, `${item ? ` × ${item}` : ''} in ${when}.`], range: (a, b) => `Most likely between ${a} and ${b}.`,
  goods: 'Products', all: 'All', date: 'Date column', item: 'Product column', amount: 'Quantity column', none: 'None', step: 'Count by', steps: { day: 'Day', week: 'Week', month: 'Month' }, ahead: 'Look ahead', unit: { day: 'days', week: 'weeks', month: 'months' },
  sold: 'Sold', next: 'Forecast', likely: '80% range', table: 'Show as table', period: 'Period', low: 'Low', high: 'High',
  trust: 'How far can you trust it?', trustText: (ours, simple, r) => `Tried ${r} times on the past: off by ${ours} on average, while repeating the last season is off by ${simple}.`, better: 'The forecast does better than repeating.', worse: 'For this product, repeating the last season does better. Treat the figure above with care.', short0: 'Too few periods to try it on the past.',
  seasonal: 'Clear seasons.', flat: 'No clear seasons.', buy: 'How much to order?', stock: 'In stock', wait: 'Delivery takes', buyText: (b) => [`Order `, b, ' more.'], enough: 'Enough in stock, no order needed.', buyHint: (n, w) => `Lasting ${w} in about 9 cases out of 10 takes ${n}.`,
  limits: 'The forecast knows past sales only. It does not know about promotions, empty shelves, competitors or the month in which Tết falls.', csv: 'Download forecast', code: 'Source code and measurements', problem: 'This file could not be read. It needs a CSV or JSON table with a date and a number column.', few: 'A forecast needs at least 8 periods. Choose shorter periods or add figures.', skipped: (n) => `Skipped ${n} rows without a valid date or number.`,
}
export const texts = { vi, en }
export type T = typeof vi
