import { useEffect, useRef, useState } from 'react'
import type { Range } from './engine/forecast'
import type { Step } from './engine/series'
import type { T } from './i18n'

const tick = (most: number) => { const rough = most / 4, unit = 10 ** Math.floor(Math.log10(rough || 1)); return [1, 2, 2.5, 5, 10].map((k) => k * unit).find((s) => s >= rough) ?? unit }

/** Past sales as a line, the forecast as a second line inside its 80% range. */
export function Chart({ past, labels, next, step, t }: { past: number[]; labels: string[]; next: Range; step: Step; t: T }) {
  const box = useRef<HTMLDivElement>(null), [width, setWidth] = useState(() => Math.min(800, innerWidth - 40)), [at, setAt] = useState<number | null>(null)
  useEffect(() => { const o = new ResizeObserver(([e]) => setWidth(e!.contentRect.width)); o.observe(box.current!); return () => o.disconnect() }, [])
  const shown = Math.min(past.length, width < 560 ? 24 : 60), from = past.length - shown, seen = past.slice(from), n = shown + next.mean.length
  const height = width < 560 ? 250 : 340, L = 46, B = 28, T0 = 12, most = Math.max(...seen, ...next.high, 1), gap = tick(most), top = Math.ceil(most / gap) * gap, least = Math.min(0, ...seen, ...next.low)
  const x = (i: number) => L + (i * (width - L - 14)) / (n - 1), y = (v: number) => T0 + (1 - (v - least) / (top - least)) * (height - T0 - B)
  const line = (v: number[], start: number) => v.map((a, i) => `${i ? 'L' : 'M'}${x(start + i).toFixed(1)} ${y(a).toFixed(1)}`).join('')
  const last = seen.at(-1)!, high = [last, ...next.high], low = [last, ...next.low], every = Math.ceil(n / Math.max(3, Math.floor(width / 95)))
  const name = (i: number) => labels[from + i]!, value = at === null ? null : at < shown ? { v: seen[at]! } : { v: next.mean[at - shown]!, a: next.low[at - shown]!, b: next.high[at - shown]! }
  return (
    <div className="chart" ref={box}>
      <p className="legend"><span className="sold">{t.sold}</span><span className="next">{t.next}</span><span className="band">{t.likely}</span></p>
      <svg width={width} height={height} role="img" aria-label={`${t.sold}, ${t.next}`} onPointerMove={(e) => { const r = e.currentTarget.getBoundingClientRect(); setAt(Math.max(0, Math.min(n - 1, Math.round(((e.clientX - r.left - L) / (width - L - 14)) * (n - 1))))) }} onPointerLeave={() => setAt(null)}>
        {Array.from({ length: Math.round(top / gap) + 1 }, (_, i) => i * gap).map((v) => <g key={v}><line className="grid" x1={L} x2={width - 14} y1={y(v)} y2={y(v)} /><text x={L - 8} y={y(v) + 4} textAnchor="end">{t.n(v)}</text></g>)}
        {Array.from({ length: n }, (_, i) => i).filter((i) => (n - 1 - i) % every === 0).map((i) => <text key={i} x={x(i)} y={height - 8} textAnchor={i === n - 1 ? 'end' : 'middle'}>{t.short(name(i), step)}</text>)}
        <path className="range" d={`${line(high, shown - 1)}${low.map((v, i) => [x(shown - 1 + i), y(v)]).reverse().map(([a, b]) => `L${a!.toFixed(1)} ${b!.toFixed(1)}`).join('')}Z`} />
        <path className="past" d={line(seen, 0)} /><path className="future" d={line([last, ...next.mean], shown - 1)} />
        {at !== null && value && <g><line className="cross" x1={x(at)} x2={x(at)} y1={T0} y2={height - B} /><circle className={at < shown ? 'dot' : 'dot future'} cx={x(at)} cy={y(value.v)} r="5" /></g>}
      </svg>
      {at !== null && value && <p className="tip" style={{ left: Math.min(Math.max(x(at) - 75, 0), width - 160) }}>{t.when(name(at), step)}<b>{t.n(value.v)}</b>{value.a !== undefined && `${t.n(value.a)} – ${t.n(value.b!)}`}</p>}
    </div>
  )
}

/** A small picture of one product: the last two years and the forecast. */
export function Spark({ past, next }: { past: number[]; next: number[] }) {
  const seen = past.slice(-24), all = [...seen, ...next], most = Math.max(...all, 1), x = (i: number) => (i * 100) / (all.length - 1), y = (v: number) => 27 - (v / most) * 24
  const line = (v: number[], s: number) => v.map((a, i) => `${i ? 'L' : 'M'}${x(s + i).toFixed(1)} ${y(a).toFixed(1)}`).join('')
  return <svg className="spark" viewBox="0 0 100 30" preserveAspectRatio="none" aria-hidden="true"><path className="past" d={line(seen, 0)} /><path className="future" d={line([seen.at(-1)!, ...next], seen.length - 1)} /></svg>
}
