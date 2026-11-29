import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

const USAGE = `Import a Notion or AppFlowy table (CSV export) into Hayati Log.

Usage: npm run import -- [--dry-run] [--force] [--file PATH] EXPORT [EXPORT ...]
EXPORT is a .csv file, or a folder holding one (an unzipped Notion export).
Notion: page ⋯ → Export → Markdown & CSV. AppFlowy: open the table → Share → CSV.
One row per day, with a date column. Every other column keeps its name: it fills the Daily Log
column with the same name, or becomes a new column. Labels keep their names too.
If the dates have no year, put the month and year in the file or table name, e.g. "Nov 2026".
Merges into the data file and keeps a copy in backups/ first. Never changes the export.`

const SUPPORT = process.platform === 'win32' ? process.env.APPDATA || path.join(os.homedir(), 'AppData', 'Roaming')
  : process.platform === 'darwin' ? path.join(os.homedir(), 'Library', 'Application Support')
  : process.env.XDG_DATA_HOME || path.join(os.homedir(), '.local', 'share')
const DATA_DIR = [path.join(SUPPORT, 'hayati.log'), path.join(SUPPORT, 'com.hayati.report')].find((d) => fs.existsSync(d)) || path.join(SUPPORT, 'hayati.log')
const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec']
const COMPUTED = new Set(['date', 'week', 'cycle', 'tracked'])
const YES = new Set(['yes', 'true', 'checked', '1', '✓', '✔', '✅'])
const NO = new Set(['no', 'false', 'unchecked', '0', ''])
const LABEL_COLORS = ['blue', 'green', 'orange', 'cyan', 'pink', 'red', 'light', 'gray']
const CLOCK = /^(\d{1,2})(?::(\d{2}))?\s*([AaPp][Mm])?$/

const newId = (prefix) => prefix + Math.random().toString(36).slice(2, 9).padEnd(7, '0')
const linesOf = (s) => String(s || '').split(/\r?\n/).map((l) => l.replace(/ /g, ' ').trim()).filter(Boolean)
const labelsOf = (s) => String(s || '').replace(/\r?\n/g, ',').split(',').map((x) => x.trim()).filter(Boolean)
const monthOf = (name) => { const i = MONTHS.indexOf(String(name).slice(0, 3).toLowerCase()); return i < 0 ? null : i + 1 }
const iso = (y, m, d) => {
  const t = new Date(Date.UTC(y, m - 1, d))
  return t.getUTCFullYear() === y && t.getUTCMonth() === m - 1 && t.getUTCDate() === d ? t.toISOString().slice(0, 10) : null
}

function parseCsv(text) {
  const rows = []
  let row = []
  let cell = ''
  let quoted = false
  text = text.replace(/^﻿/, '')
  for (let i = 0; i < text.length; i++) {
    const c = text[i]
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') { cell += '"'; i++ } else if (c === '"') quoted = false
      else cell += c
    } else if (c === '"') quoted = true
    else if (c === ',') { row.push(cell); cell = '' }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++
      row.push(cell); rows.push(row); row = []; cell = ''
    } else cell += c
  }
  if (cell || row.length) { row.push(cell); rows.push(row) }
  const header = (rows.shift() || []).map((h) => h.trim())
  return { header, rows: rows.filter((r) => r.some((v) => v.trim())).map((r) => Object.fromEntries(header.map((h, i) => [h, r[i] ?? '']))) }
}

function clock(s) {
  const m = CLOCK.exec(String(s || '').trim())
  if (!m || (m[2] == null && m[3] == null)) return null
  let h = +m[1]
  const mins = +(m[2] || 0)
  if (m[3]) {
    if (h < 1 || h > 12) return null
    h = (h % 12) + (m[3].toLowerCase() === 'pm' ? 12 : 0)
  }
  return h > 23 || mins > 59 ? null : h * 60 + mins
}

const datePart = (s) => String(s || '').trim().replace(/^@/, '').split('→')[0].trim().replace(/\s+\d{1,2}:\d{2}(\s*[AaPp][Mm])?$/, '').trim()

const DATE_FORMATS = {
  'month d, y': (v) => { const m = /^([A-Za-z]+)\.? (\d{1,2}),? (\d{4})$/.exec(v); return m && monthOf(m[1]) ? iso(+m[3], monthOf(m[1]), +m[2]) : null },
  'y-m-d': (v) => { const m = /^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/.exec(v); return m ? iso(+m[1], +m[2], +m[3]) : null },
  'm/d/y': (v) => { const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(v); return m ? iso(+m[3], +m[1], +m[2]) : null },
  'd/m/y': (v) => { const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(v); return m ? iso(+m[3], +m[2], +m[1]) : null },
  'd month y': (v) => { const m = /^(\d{1,2}) ([A-Za-z]+),? (\d{4})$/.exec(v); return m && monthOf(m[2]) ? iso(+m[3], monthOf(m[2]), +m[1]) : null },
}
const SHORT_FORMATS = {
  'month d': (v, y) => { const m = /^([A-Za-z]+)\.? (\d{1,2})$/.exec(v); return m && monthOf(m[1]) ? iso(y, monthOf(m[1]), +m[2]) : null },
  'd month': (v, y) => { const m = /^(\d{1,2}) ([A-Za-z]+)$/.exec(v); return m && monthOf(m[2]) ? iso(y, monthOf(m[2]), +m[1]) : null },
}

function pickDateParser(values, year) {
  const vals = values.map(datePart).filter(Boolean)
  if (!vals.length) return null
  for (const f of Object.values(DATE_FORMATS)) if (vals.every((v) => f(v))) return (v) => f(datePart(v))
  if (year) for (const f of Object.values(SHORT_FORMATS)) if (vals.every((v) => f(v, year))) return (v) => f(datePart(v), year)
  return null
}

function guessType(values) {
  const vals = values.map((v) => String(v || '').trim()).filter(Boolean)
  if (!vals.length) return null
  if (vals.every((v) => YES.has(v.toLowerCase()) || NO.has(v.toLowerCase()))) return 'checkbox'
  if (vals.every((v) => clock(v) != null)) return 'time'
  if (vals.every((v) => /^-?[\d,]*\.?\d+$/.test(v))) return 'number'
  if (vals.some((v) => v.includes('\n'))) return 'mixed'
  const counts = new Map()
  for (const t of vals.flatMap(labelsOf)) counts.set(t.toLowerCase(), (counts.get(t.toLowerCase()) || 0) + 1)
  if (Math.max(...counts.values()) > 1 && counts.size <= 40 && [...counts.keys()].every((t) => t.length <= 30)) return 'multi'
  return 'text'
}

const isEvening = (values) => {
  const times = values.map(clock).filter((t) => t != null)
  return times.length > 0 && times.filter((t) => t >= 18 * 60).length > times.length / 2
}

function findCsv(arg) {
  if (fs.statSync(arg).isFile()) return arg
  const all = fs.readdirSync(arg, { recursive: true }).map((f) => path.join(arg, String(f))).filter((f) => f.toLowerCase().endsWith('.csv')).sort()
  const found = all.find((f) => f.endsWith('_all.csv')) || all[0]
  if (!found) fail(`No CSV found in ${arg}`)
  return found
}

function monthYear(file) {
  const m = /\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\s+(\d{4})/i.exec(path.basename(file))
  return m ? { year: +m[2], month: monthOf(m[1]) } : { year: null, month: null }
}

function cellValue(field, raw) {
  const t = field.type
  if (t === 'checkbox') return YES.has(String(raw || '').trim().toLowerCase()) ? true : null
  const lines = linesOf(raw)
  if (!lines.length) return null
  if (t === 'mixed') return lines.map((text) => ({ id: newId('t-'), kind: 'text', text }))
  if (t === 'todo') return lines.map((text) => ({ id: newId('t-'), text, done: false }))
  if (t === 'time') return clock(lines[0])
  if (t === 'number') { const n = parseFloat(lines[0].replace(/,/g, '')); return Number.isNaN(n) ? null : n }
  if (t === 'select' || t === 'multi') {
    field.options ||= []
    const ids = []
    for (const tag of labelsOf(raw)) {
      let opt = field.options.find((o) => o.name.trim().toLowerCase() === tag.toLowerCase())
      if (!opt) {
        opt = { id: newId('o-'), name: tag, color: LABEL_COLORS[field.options.length % LABEL_COLORS.length] }
        field.options.push(opt)
      }
      if (!ids.includes(opt.id)) ids.push(opt.id)
    }
    return ids.length ? (t === 'select' ? ids[0] : ids) : null
  }
  return lines.join('\n')
}

function fail(msg) {
  console.error(msg)
  process.exit(1)
}

function main() {
  const args = process.argv.slice(2)
  const dry = args.includes('--dry-run')
  const force = args.includes('--force')
  const out = args.includes('--file') ? args[args.indexOf('--file') + 1] : path.join(DATA_DIR, 'report.json')
  const exports = args.filter((a, i) => !a.startsWith('--') && args[i - 1] !== '--file')
  if (!exports.length) fail(USAGE)
  if (!fs.existsSync(out)) fail(`${out} not found. Open Hayati Log once first.`)
  const data = JSON.parse(fs.readFileSync(out, 'utf8'))
  data.fields ||= []
  const byName = new Map(data.fields.map((f) => [f.name.trim().toLowerCase(), f]))

  const days = new Map()
  const owner = new Map()
  const used = new Map()
  const created = []
  const skippedCols = new Set()
  let skippedRows = 0
  for (const exp of exports) {
    if (!fs.existsSync(exp)) fail(`${exp} not found`)
    const file = findCsv(exp)
    const { year, month } = monthYear(file)
    const { header, rows } = parseCsv(fs.readFileSync(file, 'utf8'))
    const cols = Object.fromEntries(header.filter(Boolean).map((h) => [h, rows.map((r) => r[h])]))
    const ordered = [...header.filter((h) => h.toLowerCase() === 'date'), ...header.filter((h) => h && h.toLowerCase() !== 'date')]
    let dateCol = null
    let toDate = null
    for (const h of ordered) { toDate = pickDateParser(cols[h], year); if (toDate) { dateCol = h; break } }
    if (!dateCol) fail(`${path.basename(file)}: no column holds dates. If the dates have no year, add the month and year to the file name, e.g. "Nov 2026".`)
    const pairs = []
    for (const h of header) {
      if (!h || h === dateCol) continue
      const key = h.toLowerCase()
      let f = byName.get(key)
      if (f && COMPUTED.has(f.type)) { skippedCols.add(h); continue }
      if (!f) {
        const type = guessType(cols[h])
        if (!type) continue
        f = { id: newId('f-'), name: h, type, width: type === 'text' ? 160 : ['checkbox', 'time', 'number'].includes(type) ? 120 : 200 }
        if (type === 'multi') f.options = []
        data.fields.push(f)
        byName.set(key, f)
        created.push(f)
      }
      pairs.push({ f, h, evening: f.type === 'time' && isEvening(cols[h]) })
    }
    for (const r of rows) {
      const day = toDate(r[dateCol])
      if (!day) { skippedRows++; continue }
      const home = month == null || +day.slice(5, 7) === month
      const cells = {}
      for (const { f, h, evening } of pairs) {
        let v = cellValue(f, r[h])
        if (evening && v != null && v < 12 * 60) v += 1440
        if (v != null) { cells[f.id] = v; used.set(f.name, (used.get(f.name) || 0) + 1) }
      }
      if (!Object.keys(cells).length) continue
      if (!days.has(day) || (home && !owner.get(day))) {
        days.set(day, { ...(days.get(day) || {}), ...cells })
        owner.set(day, home)
      } else {
        const cur = days.get(day)
        for (const [k, v] of Object.entries(cells)) if (!(k in cur)) cur[k] = v
      }
    }
  }

  const existing = new Map((data.rows || []).map((r) => [r.date, r]))
  const clash = [...days.keys()].filter((d) => existing.has(d) && (Object.keys(existing.get(d).cells || {}).length || existing.get(d).blocks?.length)).sort()
  const perMonth = {}
  for (const d of [...days.keys()].sort()) perMonth[d.slice(0, 7)] = (perMonth[d.slice(0, 7)] || 0) + 1
  console.log(`Data file: ${out}`)
  console.log(`Days: ${days.size}  by month: ${JSON.stringify(perMonth)}`)
  console.log(`Columns filled: ${[...used].map(([k, v]) => `${k} (${v})`).join(', ') || 'none'}`)
  if (created.length) console.log(`New columns: ${created.map((f) => `${f.name} · ${f.type}`).join(', ')}`)
  if (skippedCols.size) console.log(`Skipped (worked out by the app): ${[...skippedCols].sort().join(', ')}`)
  if (skippedRows) console.log(`Rows skipped (no readable date): ${skippedRows}`)
  if (clash.length) {
    console.log(`Already logged in the app: ${clash.length} days, ${clash[0]} to ${clash.at(-1)}`)
    if (!force) fail('Stopping. Re-run with --force to replace those days.')
  }
  if (dry) {
    for (const d of [...days.keys()].sort().slice(0, 2)) console.log(d, JSON.stringify(days.get(d)).slice(0, 600))
    console.log('Dry run: nothing was written.')
    return
  }

  const keep = (data.rows || []).filter((r) => !days.has(r.date))
  for (const [d, cells] of days) keep.push({ id: `r-${d}`, date: d, cells, notes: '', blocks: existing.get(d)?.blocks || [] })
  data.rows = keep.sort((a, b) => (a.date < b.date ? -1 : 1))

  const backups = path.join(path.dirname(out), 'backups')
  fs.mkdirSync(backups, { recursive: true })
  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace('T', '-').slice(0, 15)
  fs.copyFileSync(out, path.join(backups, `before-import-${stamp}.json`))
  fs.writeFileSync(`${out}.tmp`, JSON.stringify(data, null, 1))
  fs.renameSync(`${out}.tmp`, out)
  console.log(`Wrote ${out}`)
}

main()
