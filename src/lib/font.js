import { mediaUrl } from './media.js'

export const SYSTEM_FONT = "-apple-system, BlinkMacSystemFont, 'Segoe UI', system-ui, sans-serif"
const DEFAULT_FONT = "'Nanum Myeongjo', Georgia, serif"
let applied = ''
let face = null

// applyFont — settings.uiFont: { kind: 'system' } or { kind: 'custom', src: 'media:…', name }
export async function applyFont(f) {
  const key = JSON.stringify(f || null)
  if (key === applied) return
  applied = key
  const root = document.documentElement.style
  if (f?.kind === 'system') return root.setProperty('--font', SYSTEM_FONT)
  if (f?.kind !== 'custom' || !f.src) return root.removeProperty('--font')
  try {
    const next = await new FontFace('Hayati Custom', `url("${await mediaUrl(f.src)}")`).load()
    if (applied !== key) return
    if (face) document.fonts.delete(face)
    document.fonts.add((face = next))
    root.setProperty('--font', `'Hayati Custom', ${DEFAULT_FONT}`)
  } catch {
    if (applied === key) root.removeProperty('--font')
  }
}
