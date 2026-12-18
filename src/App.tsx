import { useEffect, useMemo, useRef, useState } from 'react'
import { Chart, Spark } from './Chart'
import { backtest, forecast, order } from './engine/forecast'
import { after, build, guess, SEASON, type Columns, type Step } from './engine/series'
import { texts, type Lang, type T } from './i18n'
import { sample } from './sample'
import { parseTable, save, type Table } from './table'

const firstLang = (): Lang => ((new URLSearchParams(location.search).get('lang') ?? navigator.language).startsWith('en') ? 'en' : 'vi')
const AHEAD: Record<Step, number[]> = { day: [7, 14, 28], week: [4, 8, 13], month: [3, 6, 12] }
const USUAL: Record<Step, number> = { day: 14, week: 8, month: 6 }

export default function App() {
  const [lang, setLang] = useState(firstLang), t = texts[lang]
  const [table, setTable] = useState<Table>(sample), [columns, setColumns] = useState<Columns>(() => guess(table)), [step, setStep] = useState<Step | undefined>(), [ahead, setAhead] = useState<number | undefined>()
  const [name, setName] = useState<string | null>(null), [problem, setProblem] = useState(false), input = useRef<HTMLInputElement>(null)
  useEffect(() => { document.documentElement.lang = lang; document.title = 'DemandPilot' }, [lang])

  const series = useMemo(() => build(table, columns, step), [table, columns, step]), kind = series?.step ?? 'month', steps = ahead ?? USUAL[kind]
  const enough = !!series && series.starts.length >= 8
  const items = useMemo(() => !series || !enough ? [] : series.items.slice(0, 300).map((i) => ({ ...i, next: forecast(i.values, steps, SEASON[kind]) })), [series, enough, steps, kind])
  const labels = useMemo(() => { if (!series) return []; const out = [...series.starts]; for (let i = 0; i < steps; i++) out.push(after(out.at(-1)!, kind)); return out }, [series, steps, kind])
  const item = items.find((i) => i.name === name) ?? items[0]
  const take = (next: Table) => { const c = guess(next); if (!build(next, c)) throw new Error(); setTable(next); setColumns(c); setStep(undefined); setAhead(undefined); setName(null); setProblem(false) }
  const open = async (file?: File) => { if (!file) return; try { if (file.size > 40e6) throw new Error(); take(parseTable(await file.text(), file.name)) } catch { setProblem(true) } }
  const csv = () => save('forecast.csv', [['item', 'period', 'forecast', 'low', 'high'], ...items.flatMap((i) => i.next.mean.map((v, h) => [i.name, labels[series!.starts.length + h]!, v.toFixed(1), i.next.low[h]!.toFixed(1), i.next.high[h]!.toFixed(1)]))])

  return (
    <div className="app" onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); void open(e.dataTransfer.files[0]) }}>
      <header>
        <div className="bar"><strong>DemandPilot</strong><button className="link" lang={t.switchTo} onClick={() => setLang(t.switchTo)}>{t.switch}</button></div>
        {item && <Headline t={t} when={t.when(labels[series!.starts.length]!, kind)} mean={item.next.mean[0]!} low={item.next.low[0]!} high={item.next.high[0]!} item={/^\p{Lu}\p{Ll}/u.test(item.name) ? item.name.charAt(0).toLowerCase() + item.name.slice(1) : item.name} />}
        {!enough && <h1>{t.few}</h1>}
        <div className="source"><button className="solid" onClick={() => input.current!.click()}>{t.open}</button><button className="link" onClick={() => take(sample())}>{t.sample}</button><span>{t.kinds} {t.private}</span><input ref={input} data-testid="file" type="file" hidden accept=".csv,.tsv,.json,.jsonl" onChange={(e) => { void open(e.target.files?.[0]); e.target.value = '' }} /></div>
        {problem && <p role="alert" className="problem">{t.problem}</p>}
      </header>
      <main>
        <aside>
          <h2>{t.goods}</h2>
          <ul>{items.map((i) => <li key={i.name}><button aria-pressed={i === item} onClick={() => setName(i.name)}><span>{i.name || t.all}</span><Spark past={i.values} next={i.next.mean} /></button></li>)}</ul>
          <form onSubmit={(e) => e.preventDefault()}>
            {(['date', 'item', 'amount'] as const).map((k) => <label key={k}>{t[k]}<select value={columns[k]} onChange={(e) => { setColumns({ ...columns, [k]: e.target.value }); setName(null) }}>{(k === 'item' || !columns[k]) && <option value="">{t.none}</option>}{table.columns.map((c) => <option key={c}>{c}</option>)}</select></label>)}
            <label>{t.step}<select value={kind} onChange={(e) => { setStep(e.target.value as Step); setAhead(undefined) }}>{(['day', 'week', 'month'] as const).map((k) => <option key={k} value={k}>{t.steps[k]}</option>)}</select></label>
            <label>{t.ahead}<select value={steps} onChange={(e) => setAhead(+e.target.value)}>{AHEAD[kind].concat(USUAL[kind]).filter((v, i, a) => a.indexOf(v) === i).sort((a, b) => a - b).map((v) => <option key={v} value={v}>{v} {t.unit[kind]}</option>)}</select></label>
          </form>
          {!!series?.skipped && <p className="quiet">{t.skipped(t.n(series.skipped))}</p>}
        </aside>
        {item && series && <article>
          <Chart past={item.values} labels={labels} next={item.next} step={kind} t={t} />
          <details><summary>{t.table}</summary><table><thead><tr><th>{t.period}</th><th>{t.next}</th><th>{t.low}</th><th>{t.high}</th></tr></thead><tbody>{item.next.mean.map((v, h) => <tr key={h}><td>{t.when(labels[series.starts.length + h]!, kind)}</td><td>{t.n(v)}</td><td>{t.n(item.next.low[h]!)}</td><td>{t.n(item.next.high[h]!)}</td></tr>)}</tbody></table></details>
          <div className="pair"><Trust values={item.values} steps={Math.min(steps, 6)} season={SEASON[kind]} seasonal={item.next.seasonal} t={t} /><Buy key={item.name} next={item.next} kind={kind} t={t} /></div>
          <footer><p>{t.limits}</p><button className="link" onClick={csv}>{t.csv}</button><a href="https://github.com/huvimal/DemandPilot">{t.code}</a></footer>
        </article>}
      </main>
    </div>
  )
}

function Headline({ t, when, mean, low, high, item }: { t: T; when: string; mean: number; low: number; high: number; item: string }) {
  const [a, b, c] = t.head(when, t.n(mean), item)
  return <><h1>{a}{b}{c}</h1><p className="range">{t.range(t.n(low), t.n(high))}</p></>
}

function Trust({ values, steps, season, seasonal, t }: { values: number[]; steps: number; season: number; seasonal: boolean; t: T }) {
  const b = useMemo(() => backtest(values, steps, season), [values, steps, season])
  return <section><h2>{t.trust}</h2><p>{b ? `${t.trustText(t.p(b.ours), t.p(b.simple), b.rounds)} ${b.ours < b.simple ? t.better : t.worse}` : t.short0}</p><p className="quiet">{seasonal ? t.seasonal : t.flat}</p></section>
}

function Buy({ next, kind, t }: { next: Parameters<typeof order>[0]; kind: Step; t: T }) {
  const [stock, setStock] = useState(0), [wait, setWait] = useState(2), { need, buy } = order(next, wait, stock), [a, b, c] = t.buyText(t.n(buy))
  return <section><h2>{t.buy}</h2><div className="fields"><label>{t.stock}<input type="number" min="0" value={stock} onChange={(e) => setStock(Math.max(0, +e.target.value || 0))} /></label><label>{t.wait}<span><input type="number" min="1" max={next.mean.length} value={wait} onChange={(e) => setWait(Math.min(next.mean.length, Math.max(1, Math.round(+e.target.value) || 1)))} /> {t.unit[kind]}</span></label></div>
    <p className="buy">{buy ? <>{a}<b>{b}</b>{c}</> : t.enough}</p><p className="quiet">{t.buyHint(t.n(Math.ceil(need)), `${wait} ${t.unit[kind]}`)}</p></section>
}
