import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

/** M4 competition data: 100,000 real series from business, finance, industry and demographics. Downloaded when needed. */
const dir = process.env.M4 ?? join(import.meta.dirname, 'cache', 'M4')
export const KINDS = { Monthly: { steps: 18, season: 12 }, Quarterly: { steps: 8, season: 4 }, Weekly: { steps: 13, season: 1 }, Daily: { steps: 14, season: 1 } } as const
export type Kind = keyof typeof KINDS
export interface Series { y: number[]; next: number[] }

/** Every `step`-th series, starting at `from`. */
export function m4(kind: Kind, from: number, step: number): Series[] {
  if (!existsSync(join(dir, 'Dataset'))) {
    execFileSync('git', ['clone', '-q', '--depth', '1', '--filter=blob:none', '--sparse', 'https://github.com/Mcompetitions/M4-methods', dir], { stdio: 'inherit' })
    execFileSync('git', ['-C', dir, 'sparse-checkout', 'set', 'Dataset'], { stdio: 'inherit' })
  }
  const read = (part: 'Train' | 'Test') => readFileSync(join(dir, 'Dataset', part, `${kind}-${part.toLowerCase()}.csv`), 'utf8').trim().split('\n').slice(1).filter((_, i) => i % step === from)
    .map((l) => l.trim().split(',').slice(1).map((c) => c.replace(/"/g, '')).filter((c) => c && c !== 'NA').map(Number))
  const a = read('Train'), b = read('Test')
  return a.map((y, i) => ({ y, next: b[i]! }))
}
