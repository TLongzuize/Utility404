import { localCopy } from './locales'
import { names } from './vi-names'
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import type { Tool } from '../engine/types'
import { messageDetail, renderMessage, type MessageValues, type UserMessage } from '../engine/messages'
import { fileSize } from '../engine/validation'
import { tools } from '../tools/registry'

type Language = 'en' | 'vi'
type Locale = {
  language: Language
  setLanguage: (language: Language) => void
  t: (label: string | UserMessage, values?: MessageValues) => string
  size: (bytes: number) => string
  error: (failure: unknown) => string
  locale: string
  name: (tool: Tool) => string
  names: Readonly<Record<string, string>>
  count: (amount: number) => string
}
const Context = createContext<Locale | null>(null)
const key = 'utility404.language'
const toolNames = new Map(tools.map((tool) => [tool.name, tool.id]))

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguage] = useState<Language>(() => {
    try {
      return localStorage.getItem(key) === 'vi' ? 'vi' : 'en'
    } catch {
      return 'en'
    }
  })
  const [dictionary, setDictionary] = useState<typeof import('./vi')>()
  useEffect(() => {
    let active = true
    if (language === 'vi' && !dictionary)
      void import('./vi')
        .then((value) => {
          if (active) setDictionary(value)
        })
        .catch(() => {})
    return () => {
      active = false
    }
  }, [language, dictionary])
  useEffect(() => {
    document.documentElement.lang = language
    try {
      localStorage.setItem(key, language)
    } catch {
      /* Language still works for this tab. */
    }
  }, [language])
  const vi = language === 'vi'
  const languageTag = vi ? 'vi-VN' : 'en-US'
  const lookup = (label: string) =>
    localCopy(label, vi) ??
    (vi ? (dictionary?.strings[label] ?? dictionary?.names[toolNames.get(label) ?? ''] ?? label) : label)
  const t: Locale['t'] = (label, values) =>
    renderMessage(typeof label === 'string' ? { key: label, values } : label, lookup, (value) =>
      value.toLocaleString(languageTag),
    )
  const locale: Locale = {
    language,
    setLanguage,
    locale: languageTag,
    t,
    size: (bytes) => fileSize(bytes, languageTag),
    error: (failure) => t(messageDetail(failure)),
    name: (tool) => (vi ? (names[tool.id] ?? tool.name) : tool.name),
    names,
    count: (amount) => (vi ? `${amount} công cụ` : `${amount} ${amount === 1 ? 'tool' : 'tools'}`),
  }
  return <Context.Provider value={locale}>{children}</Context.Provider>
}

export function useLanguage() {
  const locale = useContext(Context)
  if (!locale) throw new Error('LanguageProvider is missing.')
  return locale
}
