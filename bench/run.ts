/** Scores the forecasts on real M4 series with the competition's own measures. */
import { writeFileSync } from 'node:fs'
import { forecast, METHODS } from '../src/engine/forecast'
import { KINDS, m4, type Kind } from './m4'

/** The method and the width of the range were chosen on other series: every 40th (monthly, quarterly), 8th (daily) or 2nd (weekly), with a different start. */
const TEST: Record<Kind, [from: number, step: number]> = { Monthly: [0, 10], Quarterly: [0, 10], Weekly: [0, 2], Daily: [0, 4] }
const names = Object.keys(METHODS), blocks: string[] = [], ranges: string[] = []
for (const [kind, [from, step]] of Object.entries(TEST) as [Kind, [number, number]][]) {
  const { steps, season } = KINDS[kind], list = m4(kind, from, step), score = new Map(names.map((n) => [n, { smape: 0, mase: 0 }]))
  let inside = 0, all = 0
  const start = performance.now()
  for (const { y, next } of list) {
    let scale = 0
    for (let i = season; i < y.length; i++) scale += Math.abs(y[i]! - y[i - season]!)
    scale /= y.length - season
    const recent = y.slice(-400)
    for (const n of names) {
      const { mean } = METHODS[n]!(recent, steps, season), s = score.get(n)!
      next.forEach((v, h) => { const miss = Math.abs(v - mean[h]!); s.smape += (200 * miss) / (Math.abs(v) + Math.abs(mean[h]!)) / steps; s.mase += miss / scale / steps })
    }
    const r = forecast(recent, steps, season)
    next.forEach((v, h) => { all++; if (v >= r.low[h]! && v <= r.high[h]!) inside++ })
  }
  const took = (performance.now() - start) / list.length, base = score.get('Last value')!
  blocks.push(`### ${kind}, ${list.length.toLocaleString('en')} series, ${steps} steps ahead\n\n| Method | sMAPE | MASE | OWA |\n| --- | ---: | ---: | ---: |\n${names.map((n) => { const s = score.get(n)!, b = n === 'DemandPilot' ? '**' : ''; return `| ${b}${n}${b} | ${(s.smape / list.length).toFixed(2)} | ${(s.mase / list.length).toFixed(3)} | ${b}${((s.smape / base.smape + s.mase / base.mase) / 2).toFixed(3)}${b} |` }).join('\n')}`)
  ranges.push(`| ${kind} | ${((100 * inside) / all).toFixed(1)}% | ${took.toFixed(1)} ms |`)
}
const report = `# Results

Real series from the [M4 forecasting competition](https://github.com/Mcompetitions/M4-methods), scored with its measures. OWA below 1 means better than repeating the last value with the seasonal pattern. Lower is better everywhere. "DemandPilot" is the average of Theta and the damped trend.

${blocks.join('\n\n')}

## Does the 80% range hold 80% of what happened?

| Series | Outcomes inside the range | Time a series, all methods |
| --- | ---: | ---: |
${ranges.join('\n')}
`
console.log(report)
if (process.argv.includes('--save')) writeFileSync(new URL('../reports/benchmark.md', import.meta.url), report)
