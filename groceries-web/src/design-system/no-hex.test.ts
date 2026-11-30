import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'

/* Aturan design system: warna hanya dari token. Hex dan rgb()/rgba() hanya boleh di tokens.css. */
const SRC = join(__dirname, '..')
const ALLOWED = new Set(['design-system/tokens.css'])
const COLOR = /#[0-9a-fA-F]{3,8}\b|\brgba?\(/

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name)
    if (statSync(p).isDirectory()) return files(p)
    return /\.(tsx?|css)$/.test(name) && !/\.test\.tsx?$/.test(name) ? [p] : []
  })
}

it('tidak ada warna mentah di luar tokens.css', () => {
  const offenders = files(SRC).flatMap((f) => {
    const rel = relative(SRC, f).replaceAll('\\', '/')
    if (ALLOWED.has(rel)) return []
    return readFileSync(f, 'utf8')
      .split('\n')
      .map((line, i) => (COLOR.test(line) ? `${rel}:${i + 1}: ${line.trim()}` : null))
      .filter((x): x is string => x !== null)
  })
  expect(offenders).toEqual([])
})
