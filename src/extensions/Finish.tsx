import { useEffect, useState, useRef } from 'react'
import type { Bundle } from '../../sdk'
import { useLanguage } from '../app/LanguageProvider'
import { download } from '../components/download'
import { ids, read, subscribe } from './store'
import { execute } from './run'

// Deliberately outside Workflow JSON v1. Neither an imported definition nor a
// stored preset can grant permission or even name an extension to invoke.
export default function Finish({ text }: { text: string }) {
  const { t, language } = useLanguage()
  const [choices, list] = useState<Bundle[]>([])
  const [selection, choose] = useState('')
  const [result, setResult] = useState<string>()
  const [failure, fail] = useState('')
  const [running, busy] = useState(false)
  const active = useRef<AbortController | null>(null)
  useEffect(() => {
    let generation = 0
    function reset() {
      generation++
      active.current?.abort()
      choose('')
      list([])
      setResult(undefined)
      fail('')
    }
    async function refresh() {
      reset()
      const token = generation
      try {
        const valid: Bundle[] = []
        for (const id of ids()) {
          const entry = await read(id).catch(() => undefined)
          if (entry?.enabled) valid.push(entry.active)
        }
        if (generation === token) list(valid)
      } catch {
        /* Local storage is optional. The original result remains available. */
      }
    }
    void refresh()
    const off = subscribe(() => void refresh())
    return () => {
      generation++
      off()
      active.current?.abort()
    }
  }, [text])
  const selected = choices.find((b) => b.sha256 === selection)
  async function apply() {
    if (!selected || active.current) return
    const controller = new AbortController()
    active.current = controller
    busy(true)
    fail('')
    setResult(undefined)
    try {
      const next = await execute(selected, text, controller.signal)
      if (!controller.signal.aborted) setResult(next)
    } catch (e) {
      if (!controller.signal.aborted)
        fail(e instanceof Error && e.message.startsWith('plugin.') ? e.message : 'plugin.failed')
    } finally {
      active.current = null
      busy(false)
    }
  }
  if (!choices.length) return null
  return (
    <details>
      <summary>{t('extensions.finish')}</summary>
      <label className="control">
        {t('extensions.choice')}
        <select
          value={selection}
          disabled={running}
          onChange={(e) => {
            choose(e.target.value)
            fail('')
            setResult(undefined)
          }}
        >
          <option value="">—</option>
          {choices.map((b) => (
            <option key={b.sha256} value={b.sha256}>
              {b.definition.name[language]} · {b.definition.id} · {b.definition.version}
            </option>
          ))}
        </select>
      </label>
      {selected && (
        <>
          <p>{selected.definition.description[language]}</p>
          <p>{t('extensions.permission')}</p>
          <button
            className="button secondary"
            onClick={() => (running ? active.current?.abort() : void apply())}
          >
            {t(running ? 'Cancel processing' : 'extensions.confirm')}
          </button>
        </>
      )}
      {failure && <p role="alert">{t(failure)}</p>}
      {result !== undefined && (
        <>
          <textarea readOnly aria-label={t('Result text')} value={result} />
          <button
            className="button secondary"
            onClick={() => download(new Blob([result], { type: 'text/plain' }), 'extension.txt')}
          >
            {t('Download')}
          </button>
        </>
      )}
    </details>
  )
}
