import { useState, useEffect } from 'react'
import { getPreferences, savePreferences } from '../lib/storage'

type Theme = 'dark' | 'light' | 'system'
type ResolvedTheme = 'dark' | 'light'

function getSystemTheme(): ResolvedTheme {
  if (typeof window === 'undefined') return 'dark'
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

function resolveTheme(theme: Theme): ResolvedTheme {
  if (theme === 'system') return getSystemTheme()
  return theme
}

export function useTheme() {
  const [theme, setThemeState] = useState<Theme>('system')
  const [resolved, setResolved] = useState<ResolvedTheme>('dark')

  useEffect(() => {
    getPreferences().then((prefs) => {
      const t = prefs.theme as Theme
      setThemeState(t)
      setResolved(resolveTheme(t))
    })
  }, [])

  useEffect(() => {
    if (theme !== 'system') return
    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    const handler = () => setResolved(getSystemTheme())
    mq.addEventListener('change', handler)
    return () => mq.removeEventListener('change', handler)
  }, [theme])

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', resolved)
  }, [resolved])

  function toggle() {
    const next = resolved === 'dark' ? 'light' : 'dark'
    setThemeState(next)
    setResolved(next)
    savePreferences({ theme: next })
  }

  return { theme: resolved, toggle }
}
