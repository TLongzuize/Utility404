import { useEffect, useState, useRef } from 'react'
import { inspect, maxPackageBytes, type Bundle } from '../../sdk'
import { useLanguage } from '../app/LanguageProvider'
import { copy } from '../app/locales'
import { download } from '../components/download'
import { official, ids, read, snapshot, change, subscribe, type Installed, type Action } from './store'
import { Icon } from '../app/icons'
import { execute } from './run'

export default function Center() {
  const { t, language } = useLanguage()
  const [catalog, setCatalog] = useState<Bundle[]>([])
  const [installed, setInstalled] = useState<
    Map<string, { item: Installed | undefined; raw: string | null }>
  >(new Map())
  const [review, setReview] = useState<Bundle>()
  const [selected, select] = useState<Bundle>()
  const [input, setInput] = useState('')
  const [output, setOutput] = useState<string>()
  const [error, setError] = useState('')
  const [running, busy] = useState(false)
  const current = useRef<AbortController | null>(null)
  const importGeneration = useRef(0)
  const generation = useRef(0)
  const panel = useRef<HTMLElement>(null)
  function fail(e: unknown) {
    setError(e instanceof Error && Object.hasOwn(copy, e.message) ? e.message : 'plugin.storage')
  }
  function reset() {
    importGeneration.current++
    current.current?.abort()
    setReview(undefined)
    select(undefined)
    setInput('')
    setOutput(undefined)
    setError('')
  }
  async function refresh() {
    const token = ++generation.current
    try {
      const records: typeof installed = new Map()
      for (const id of ids()) {
        const raw = snapshot(id)
        records.set(id, { raw, item: await read(id, raw).catch(() => undefined) })
      }
      if (generation.current === token) setInstalled(records)
    } catch (e) {
      fail(e)
    }
  }
  useEffect(() => {
    void official().then(setCatalog).catch(fail)
    void refresh()
    const off = subscribe(() => {
      reset()
      void refresh()
    })
    return () => {
      generation.current++
      importGeneration.current++
      current.current?.abort()
      off()
    }
  }, [])
  useEffect(() => {
    if (review || selected) panel.current?.focus()
  }, [selected, review])
  async function apply(id: string, action: Action, item?: Bundle) {
    reset()
    try {
      await change(id, action, item, installed.get(id)?.raw ?? null)
    } catch (e) {
      fail(e)
    } finally {
      await refresh()
    }
  }
  async function run() {
    if (!selected || current.current) return
    const controller = new AbortController()
    current.current = controller
    busy(true)
    setOutput(undefined)
    setError('')
    try {
      const text = await execute(selected, input, controller.signal)
      if (!controller.signal.aborted) setOutput(text)
    } catch (e) {
      if (!controller.signal.aborted) fail(e)
    } finally {
      current.current = null
      busy(false)
    }
  }
  const info = (item: Bundle) => {
    const d = item.definition
    return (
      <>
        <h3>
          {d.name[language]} · {d.version}
        </h3>
        <p>{d.description[language]}</p>
        <small>
          {d.id} · {d.author} · {d.license}
        </small>
        <p>
          {catalog.some((c) => c.sha256 === item.sha256)
            ? t('extensions.catalog')
            : t('extensions.community')}
        </p>
      </>
    )
  }
  return (
    <div className="extensions">
      <div className="page-heading">
        <h1>{t('extensions.title')}</h1>
        <p>{t('extensions.details')}</p>
      </div>
      <label className="panel package-picker">
        <span className="package-description">
          <Icon name="upload" size={23} />
          <strong>{t('extensions.import')}</strong>
          <small>{t('extensions.packageHint')}</small>
        </span>
        <span aria-hidden="true" className="button secondary">
          {t('extensions.choose')}
        </span>
        <input
          type="file"
          accept=".u404plugin"
          aria-label={t('extensions.import')}
          className="file-input"
          onChange={async (event) => {
            const file = event.target.files?.[0]
            event.target.value = ''
            if (!file) return
            reset()
            const request = importGeneration.current
            try {
              if (file.size > maxPackageBytes) throw Error('plugin.large')
              const verified = await inspect(await file.text())
              if (request === importGeneration.current) setReview(verified)
            } catch (e) {
              if (request === importGeneration.current) fail(e)
            }
          }}
        />
      </label>
      {error && (
        <p role="alert" className="error">
          {t(error)}
        </p>
      )}
      {review && (
        <section className="panel review" tabIndex={-1} ref={panel}>
          <h2>{t('extensions.review')}</h2>
          {info(review)}
          <code>{review.definition.steps.join(' → ')}</code>
          <p>{t('extensions.permission')}</p>
          <p>
            {t('extensions.ready')} <code>{review.sha256}</code>
          </p>
          <button
            className="button primary"
            onClick={() => void apply(review.definition.id, 'install', review)}
          >
            {t(installed.has(review.definition.id) ? 'extensions.update' : 'extensions.install')}
          </button>
          <button className="quiet-button" onClick={reset}>
            {t('Cancel')}
          </button>
        </section>
      )}
      {selected && (
        <section className="panel review" tabIndex={-1} ref={panel}>
          <h2>{selected.definition.name[language]}</h2>
          <label>
            {t('Input text')}
            <textarea
              disabled={running}
              value={input}
              onChange={(e) => {
                setInput(e.target.value)
                setOutput(undefined)
              }}
            />
          </label>
          <button
            className="button primary"
            disabled={!input}
            onClick={() => (running ? current.current?.abort() : void run())}
          >
            {t(running ? 'Cancel processing' : 'extensions.run')}
          </button>
          <button className="quiet-button" onClick={reset}>
            {t('Close')}
          </button>
          {output !== undefined && (
            <>
              <label>
                {t('Result text')}
                <textarea value={output} readOnly />
              </label>
              <button
                className="button secondary"
                onClick={() => download(new Blob([output], { type: 'text/plain' }), 'result.txt')}
              >
                {t('Download')}
              </button>
            </>
          )}
        </section>
      )}
      <h2>
        {t('extensions.storage')} <small className="extension-count">{installed.size}</small>
      </h2>
      {!installed.size && <p className="extension-empty">{t('extensions.empty')}</p>}
      {installed.size > 0 && (
        <div className="extension-list">
          {Array.from(installed, ([id, { item }]) => (
            <article key={id} className="panel">
              {item ? (
                <>
                  <span className="extension-state">
                    {t(item.enabled ? 'extensions.installed' : 'extensions.disabled')}
                  </span>
                  {info(item.active)}
                  {item.enabled ? (
                    <button
                      className="button primary"
                      onClick={() => {
                        reset()
                        select(item.active)
                      }}
                    >
                      {t('extensions.use')}
                    </button>
                  ) : (
                    <p>{t('extensions.permission')}</p>
                  )}
                  <button
                    className="quiet-button"
                    onClick={() => void apply(id, item.enabled ? 'disable' : 'enable')}
                  >
                    {t(item.enabled ? 'extensions.disable' : 'extensions.enable')}
                  </button>
                  {item.previous && (
                    <button className="quiet-button" onClick={() => void apply(id, 'rollback')}>
                      {t('extensions.rollback')} · {item.previous.definition.version}
                    </button>
                  )}
                </>
              ) : (
                <p>
                  {id} · {t('plugin.corrupt')}
                </p>
              )}
              <button className="quiet-button" onClick={() => void apply(id, 'remove')}>
                {t('extensions.remove')}
              </button>
            </article>
          ))}
        </div>
      )}
      <h2>{t('extensions.catalog')}</h2>
      <div className="extension-list">
        {catalog.map((item) => (
          <article key={item.sha256} className="panel">
            <h3>
              <Icon
                name={
                  item.definition.id === 'forge404.agenda'
                    ? 'clock'
                    : item.definition.id === 'forge404.json-lines'
                      ? 'file'
                      : item.definition.id === 'forge404.fraction'
                        ? 'grid'
                        : 'check'
                }
                size={20}
              />
              {item.definition.name[language]} <small>v{item.definition.version}</small>
            </h3>
            <p>{item.definition.description[language]}</p>
            {installed.get(item.definition.id)?.item?.active.sha256 === item.sha256 ? (
              <span className="extension-state">{t('extensions.installed')}</span>
            ) : (
              <button
                className="button secondary"
                onClick={() => {
                  reset()
                  setReview(item)
                }}
              >
                {t('extensions.review')}
              </button>
            )}
            <button
              className="quiet-button"
              onClick={() => download(new Blob([JSON.stringify(item)]), item.definition.id + '.u404plugin')}
            >
              {t('Download')}
            </button>
          </article>
        ))}
      </div>
    </div>
  )
}
