import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import type { Tool } from '../engine/types'

type Language = 'en' | 'vi'
type Locale = {
  language: Language; setLanguage: (language: Language) => void; t: (label: string) => string;
  name: (tool: Tool) => string; names: Readonly<Record<string, string>>; count: (amount: number) => string;
}
const empty: Readonly<Record<string, string>> = {}
const Context = createContext<Locale | null>(null)
const key = 'utility404.language'

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguage] = useState<Language>(() => {
    try { return localStorage.getItem(key) === 'vi' ? 'vi' : 'en' } catch { return 'en' }
  })
  const [dictionary, setDictionary] = useState<typeof import('./vi')>()
  useEffect(() => {
    let active = true
    if (language === 'vi' && !dictionary) void import('./vi').then(value => {
      if (active) setDictionary(value)
    }).catch(() => {})
    return () => { active = false }
  }, [language, dictionary])
  useEffect(() => {
    document.documentElement.lang = language
    try { localStorage.setItem(key, language) } catch { /* Language still works for this tab. */ }
  }, [language])
  const vi = language === 'vi'
  const locale: Locale = {
    language, setLanguage,
    t: label => vi ? dictionary?.strings[label] ?? label : label,
    name: tool => vi ? dictionary?.names[tool.id] ?? tool.name : tool.name,
    names: vi ? dictionary?.names ?? empty : empty,
    count: amount => vi ? `${amount} công cụ` : `${amount} ${amount === 1 ? 'tool' : 'tools'}`,
  }
  return <Context.Provider value={locale}>{children}</Context.Provider>
}

export function useLanguage() {
  const locale = useContext(Context)
  if (!locale) throw new Error('LanguageProvider is missing.')
  return locale
}
