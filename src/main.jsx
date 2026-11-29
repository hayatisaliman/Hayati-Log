import { Component } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/nanum-myeongjo/latin-400.css'
import '@fontsource/nanum-myeongjo/latin-700.css'
import '@fontsource/nanum-myeongjo/latin-800.css'
import './styles.css'
import { followTheme } from './lib/theme.js'

followTheme()

// openLinksInBrowser — note links go to the system browser in the desktop app
if (window.__TAURI_INTERNALS__) {
  window.open = (url) => {
    if (/^(https?:|mailto:)/i.test(String(url))) import('@tauri-apps/plugin-opener').then(({ openUrl }) => openUrl(String(url)))
    return null
  }
}

const root = createRoot(document.getElementById('root'))

// Crashed — shows the render error with a reload button instead of a blank window
class Crashed extends Component {
  state = { error: null }
  static getDerivedStateFromError(error) { return { error } }
  render() {
    if (!this.state.error) return this.props.children
    return (
      <div className="crashed">
        <h3>Something went wrong</h3>
        <pre>{String(this.state.error?.stack || this.state.error)}</pre>
        <button className="btn" onClick={() => location.reload()}>Reload</button>
      </div>
    )
  }
}

const label = window.__TAURI_INTERNALS__?.metadata?.currentWindow?.label

if (label === 'popup') {
  document.documentElement.classList.add('popup-root')
  import('./components/Popup.jsx').then(({ Popup }) => root.render(<Popup />))
} else if (label === 'bar') {
  document.documentElement.classList.add('popup-root', 'bar-root')
  import('./components/TaskbarBar.jsx').then(({ TaskbarBar }) => root.render(<TaskbarBar />))
} else {
  Promise.all([import('./App.jsx'), import('./lib/store.js')]).then(([{ default: App }, { loadData }]) => loadData().then(() => root.render(<Crashed><App /></Crashed>)))
}
