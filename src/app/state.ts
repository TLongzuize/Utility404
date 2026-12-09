import { useEffect, useState } from 'react'

export type Theme = 'light' | 'dark' | 'system'
export type Settings = { theme: Theme; favorites: string[]; recent: string[]; rememberRecent: boolean }
export const storageKey = 'utility404.settings'
export const defaults: Settings = { theme: 'system', favorites: [], recent: [], rememberRecent: true }

export function getSettings(): Settings {
  try {
    const raw = JSON.parse(localStorage.getItem(storageKey) ?? '{}')
    const strings = (value: unknown) => Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : []
    return {
      theme: ['light', 'dark', 'system'].includes(raw.theme) ? raw.theme : 'system',
      favorites: strings(raw.favorites),
      recent: strings(raw.recent),
      rememberRecent: raw.rememberRecent !== false,
    }
  } catch {
    return defaults
  }
}

export function useSettings() {
  const [settings, setSettings] = useState(getSettings)
  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(settings))
    } catch {
      // The application still works when browser storage is unavailable.
    }
    const media = matchMedia('(prefers-color-scheme: dark)')
    const apply = () => {
      document.documentElement.dataset.theme = settings.theme === 'system' ? media.matches ? 'dark' : 'light' : settings.theme
    }
    apply()
    media.addEventListener('change', apply)
    return () => media.removeEventListener('change', apply)
  }, [settings])
  return [settings, setSettings] as const
}

export function useRoute() {
  const read = () => window.location.hash.replace(/^#\/?/, '') || 'home'
  const [route, setRoute] = useState(read)
  useEffect(() => {
    const listener = () => setRoute(read())
    addEventListener('hashchange', listener)
    return () => removeEventListener('hashchange', listener)
  }, [])
  return route
}
