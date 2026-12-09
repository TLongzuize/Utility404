import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import type { Tool } from '../engine/types'
import { names as localized, strings } from './vi'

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
  useEffect(() => {
    document.documentElement.lang = language
    try { localStorage.setItem(key, language) } catch { /* Language still works for this tab. */ }
  }, [language])
  const vi = language === 'vi'
  const locale: Locale = {
    language, setLanguage,
    t: label => vi ? strings[label] ?? label : label,
    name: tool => vi ? localized[tool.id] ?? tool.name : tool.name,
    names: vi ? localized : empty,
    count: amount => vi ? `${amount} công cụ` : `${amount} ${amount === 1 ? 'tool' : 'tools'}`,
  }
  return <Context.Provider value={locale}>{children}</Context.Provider>
}

export function useLanguage() {
  const locale = useContext(Context)
  if (!locale) throw new Error('LanguageProvider is missing.')
  return locale
}
