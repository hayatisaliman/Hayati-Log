import { useEffect } from 'react'
import { flushSave } from './store.js'

const isTauri = typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window

// useUpdater — on launch, checks GitHub Releases' latest.json and offers to install
export function useUpdater(toast) {
  useEffect(() => {
    if (!isTauri || import.meta.env.DEV) return
    const t = setTimeout(async () => {
      try {
        const { check } = await import('@tauri-apps/plugin-updater')
        const update = await check()
        if (!update) return
        toast(`Hayati Log ${update.version} is ready`, {
          label: 'Update & restart',
          run: async () => {
            toast('Downloading update…')
            try {
              await flushSave()
              await update.downloadAndInstall()
              const { relaunch } = await import('@tauri-apps/plugin-process')
              await relaunch()
            } catch (e) { toast(`Update failed: ${e?.message || e}`) }
          },
        }, { sticky: true })
      } catch { /* offline or no release yet */ }
    }, 4000)
    return () => clearTimeout(t)
  }, [])
}
