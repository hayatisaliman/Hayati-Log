const KEY = 'hayati-theme'
const norm = (t) => (t === 'light' ? 'light' : 'dark')
const mark = (t) => { document.documentElement.dataset.theme = norm(t) }

// applyTheme — settings.theme, mirrored to localStorage for the popup windows
export function applyTheme(t) {
  mark(t)
  try { localStorage.setItem(KEY, norm(t)) } catch {}
}

export function followTheme() {
  try { mark(localStorage.getItem(KEY)) } catch { mark('dark') }
  window.addEventListener('storage', (e) => { if (e.key === KEY) mark(e.newValue) })
}
