import { useLanguage } from './LanguageProvider'
import { lazy, Suspense, useEffect, useRef, useState, type RefObject } from 'react'
import { Modal } from '../components/Modal'
import { activeCategories, findTools, normalizeSearch, tools, toolsById } from '../tools/registry'
import { categories } from '../tools/manifests'
import type { Category } from '../engine/types'
import { Catalog, catalogRoute, Empty, Home } from './Catalog'
import { Icon, Sprite } from './icons'
import { Preferences, Privacy } from './Preferences'
import { useOffline } from './OfflineProvider'
import { useRoute, useSettings } from './state'
import { displayVersion } from '../version'

const Center = lazy(() => import('../extensions/Center'))
const WorkflowPage = lazy(() => import('./WorkflowPage'))
const WorkspacePage = lazy(() => import('./WorkspacePage'))
const ToolPage = lazy(() => import('./ToolPage'))
const nav = [
  { route: 'home', label: 'Home', icon: 'nav-home' },
  { route: 'tools', label: 'All tools', icon: 'nav-grid' },
  { route: 'favorites', label: 'Favorites', icon: 'nav-star' },
  { route: 'recent', label: 'Recently used', icon: 'nav-clock' },
  { route: 'workspace', label: 'Local files', icon: 'nav-workspace' },
  { route: 'workflows', label: 'Workflows', icon: 'nav-workflow' },
]
const secondary = [
  { route: 'extensions', label: 'extensions.title', icon: 'nav-extensions' },
  { route: 'privacy', label: 'Privacy Center', icon: 'nav-shield' },
  { route: 'settings', label: 'Settings', icon: 'nav-settings' },
]

function Sidebar({ route, onNavigate }: { route: string; onNavigate?: () => void }) {
  const { t } = useLanguage()
  const link = (item: { route: string; label: string; icon: string; total?: number }) => {
    const current =
      route === item.route || (item.route === 'workspace' && ['history', 'queue'].includes(route))
    return (
      <a
        key={item.route}
        onClick={onNavigate}
        href={`#/${item.route}`}
        aria-current={current ? 'page' : undefined}
        className="nav-link"
      >
        <Sprite id={item.icon} size={22} />
        <span>{t(item.label)}</span>
        {item.total && <small aria-hidden="true">{item.total}</small>}
      </a>
    )
  }
  return (
    <div className="sidebar-inner">
      <a href="#/home" className="brand" onClick={onNavigate}>
        <img src={`${import.meta.env.BASE_URL}assets/mark.svg`} width="36" height="36" alt="" />
        <span>
          Utility<span className="brand-number">404</span>
        </span>
      </a>
      <nav className="nav-block" aria-label={t('Workspace navigation')}>
        {nav.map((item) => link({ ...item, total: item.route === 'tools' ? tools.length : undefined }))}
      </nav>
      <nav className="nav-block category-nav" aria-label={t('Tool categories')}>
        <div className="nav-label">{t('CATEGORIES')}</div>
        {activeCategories.map((key) =>
          link({
            route: `category/${key}`,
            label: categories[key].name,
            icon: key,
            total: tools.filter((tool) => tool.category === key).length,
          }),
        )}
      </nav>
      <div className="sidebar-bottom">
        <nav aria-label={t('Preferences')}>{secondary.map(link)}</nav>
        <div className="rail-foot">
          <span>FORGE404 STUDIOS™</span>
          <span className="version">v{displayVersion}</span>
        </div>
      </div>
    </div>
  )
}

function GlobalSearch({
  close,
  trigger,
}: {
  close: () => void
  trigger: RefObject<HTMLButtonElement | null>
}) {
  const { t, name, names } = useLanguage()
  const [query, setQuery] = useState('')
  const [selected, setSelected] = useState(0)
  const search = useRef<HTMLInputElement>(null)
  const actions = [
    {
      id: 'workspace',
      route: 'workspace',
      name: 'Local Workspace',
      badge: 'Files and transfers',
      icon: 'nav-workspace',
    },
    { id: 'queue', route: 'queue', name: 'Processing Queue', badge: 'Background jobs', icon: 'nav-workflow' },
    {
      id: 'workflows',
      route: 'workflows',
      name: 'Workflow Builder',
      badge: 'Reusable automations',
      icon: 'nav-workflow',
    },
    {
      id: 'history',
      route: 'history',
      name: 'Processing History',
      badge: 'Session history',
      icon: 'nav-clock',
    },
    {
      id: 'extensions',
      route: 'extensions',
      name: 'extensions.title',
      badge: 'extensions.catalog',
      icon: 'nav-extensions',
    },
    {
      id: 'privacy',
      route: 'privacy',
      name: 'Privacy Center',
      badge: 'Local data controls',
      icon: 'nav-shield',
    },
  ]
  const matches = findTools(query, undefined, names).map((tool) => ({
    id: tool.id,
    route: `tool/${tool.id}`,
    name: name(tool),
    icon: `tool-${tool.id}`,
    badge: `${t(categories[tool.category].name)} · ${t(tool.status)} · ${tool.inputFormats.map((format) => t(format)).join('/')} → ${tool.outputFormats.map((format) => t(format)).join('/')}`,
  }))
  const matchedActions = actions
    .filter((action) =>
      normalizeSearch(`${action.name} ${t(action.name)} ${action.badge} ${t(action.badge)}`).includes(
        normalizeSearch(query),
      ),
    )
    .map((action) => ({ ...action, name: t(action.name), badge: t(action.badge) }))
  const shortlist = matches.slice(0, 8)
  if (matches.length > shortlist.length)
    shortlist.push({
      id: 'all-results',
      route: catalogRoute(query),
      name: t('View all {count} matching tools', { count: matches.length }),
      badge: t('Open the filtered catalog'),
      icon: 'nav-grid',
    })
  const results = [...matchedActions, ...shortlist]
  const go = (route: string) => {
    window.location.hash = `/${route}`
    close()
  }
  const groups = [
    { label: 'Commands', entries: matchedActions, start: 0 },
    { label: 'Tools', entries: shortlist, start: matchedActions.length },
  ]
  return (
    <Modal
      title={t('Search tools')}
      close={close}
      className="search-modal"
      initialFocus={search}
      fallbackFocus={trigger}
    >
      <label className="search-field">
        <Icon name="search" size={20} />
        <input
          ref={search}
          type="search"
          role="combobox"
          aria-autocomplete="list"
          aria-expanded="true"
          aria-controls="search-results"
          aria-activedescendant={results.length ? `search-${selected}` : undefined}
          aria-label={t('Search by tool name or keyword')}
          placeholder={t('Search by name or keyword…')}
          value={query}
          onChange={(event) => {
            setQuery(event.target.value)
            setSelected(0)
          }}
          onKeyDown={(event) => {
            if (event.key === 'Escape' && !event.nativeEvent.isComposing) {
              event.preventDefault()
              close()
              return
            }
            if (!results.length) return
            if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
              event.preventDefault()
              const next = (selected + (event.key === 'ArrowDown' ? 1 : -1) + results.length) % results.length
              setSelected(next)
              document.getElementById(`search-${next}`)?.scrollIntoView({ block: 'nearest' })
            }
            if (event.key === 'Enter' && !event.nativeEvent.isComposing) {
              event.preventDefault()
              go(results[selected].route)
            }
          }}
        />
      </label>
      <div
        className="search-results"
        id="search-results"
        role="listbox"
        aria-label={t('Search results')}
        hidden={!results.length}
      >
        {groups
          .filter((group) => group.entries.length > 0)
          .map(({ label, entries, start }) => (
            <div role="group" aria-label={t(label)} key={label}>
              <p className="search-group-label" aria-hidden="true">
                {t(label)}
              </p>
              {entries.map((tool, offset) => {
                const index = start + offset
                return (
                  <div
                    role="option"
                    aria-selected={index === selected}
                    key={tool.id}
                    id={`search-${index}`}
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => go(tool.route)}
                    className={`search-result ${index === selected ? 'selected' : ''}`}
                  >
                    <Sprite id={tool.icon} size={28} />
                    <span>
                      <strong>{tool.name}</strong>
                      <small>{tool.badge}</small>
                    </span>
                    <Icon name="arrow" size={16} />
                  </div>
                )
              })}
            </div>
          ))}
      </div>
      {!results.length && (
        <p className="search-empty" role="status">
          {t('No tools match your search.')}
        </p>
      )}
      <div className="search-helper">
        <span>
          <kbd>↑</kbd> <kbd>↓</kbd> {t('Navigate')}
        </span>
        <span>
          <kbd>Enter</kbd> {t('Open')}
        </span>
        <span>
          <kbd>Esc</kbd> {t('Close')}
        </span>
      </div>
    </Modal>
  )
}

export function App() {
  const routeWithQuery = useRoute()
  const [page, searchParams] = routeWithQuery.split('?', 2)
  const showOffline = new URLSearchParams(searchParams).get('section') === 'offline'
  // Preserve bookmarks to the former Privacy Center controls.
  const route = page === 'privacy' && showOffline ? 'settings' : page
  const offline = useOffline()
  const { t, name, language, setLanguage } = useLanguage()
  const [compact, setCompact] = useState(false)
  const [settings, setSettings] = useSettings()
  const [dialog, setDialog] = useState<'search' | 'navigation' | null>(null)
  const [online, setOnline] = useState(navigator.onLine)
  const [notice, setNotice] = useState('')
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const main = useRef<HTMLElement>(null)
  const searchTrigger = useRef<HTMLButtonElement>(null)
  const firstRoute = useRef(routeWithQuery)
  const [section, key] = route.split('/')
  const tool = section === 'tool' ? toolsById.get(key) : undefined
  const category =
    section === 'category' && activeCategories.includes(key as Category) ? (key as Category) : undefined
  const crumb = tool
    ? name(tool)
    : t(
        route === 'queue'
          ? 'Processing Queue'
          : route === 'history'
            ? 'Processing History'
            : category
              ? categories[category].name
              : ([...nav, ...secondary].find((item) => item.route === route)?.label ?? 'Page not found'),
      )

  useEffect(() => {
    if (routeWithQuery !== firstRoute.current) {
      window.scrollTo(0, 0)
      main.current?.focus({ preventScroll: true })
      firstRoute.current = routeWithQuery
    }
    document.title =
      route === 'home' ? 'Utility404 — Everything you need. Nothing to pay.' : `${crumb} · Utility404`
  }, [route, routeWithQuery, crumb])

  useEffect(() => {
    if (tool)
      setSettings((state) =>
        !state.rememberRecent || state.recent[0] === tool.id
          ? state
          : {
              ...state,
              recent: [tool.id, ...state.recent.filter((id) => id !== tool.id)].slice(0, 20),
            },
      )
  }, [tool, setSettings])

  useEffect(() => {
    const update = () => setOnline(navigator.onLine)
    const shortcut = (event: KeyboardEvent) => {
      const editing =
        event.target instanceof HTMLElement &&
        (event.target.matches('input, textarea, select') || event.target.isContentEditable)
      if (document.querySelector('dialog[open]')) return
      if (
        ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') ||
        (!editing && event.key === '/' && !event.ctrlKey && !event.metaKey)
      ) {
        event.preventDefault()
        setDialog('search')
      }
    }
    addEventListener('online', update)
    addEventListener('offline', update)
    addEventListener('keydown', shortcut)
    return () => {
      removeEventListener('online', update)
      removeEventListener('offline', update)
      removeEventListener('keydown', shortcut)
      clearTimeout(timer.current)
    }
  }, [])

  const toast = (text: string) => {
    setNotice(text)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setNotice(''), 3600)
  }
  const toggleFavorite = (id: string) => {
    const starred = settings.favorites.includes(id)
    setSettings((state) => ({
      ...state,
      favorites: starred ? state.favorites.filter((item) => item !== id) : [...state.favorites, id],
    }))
    toast(starred ? 'Removed from favorites.' : 'Added to favorites.')
  }
  const favorite = { favorites: settings.favorites, toggleFavorite }
  const preferences = { settings, setSettings, toast }
  const close = () => setDialog(null)
  const themeToggle = () =>
    setSettings((state) => ({
      ...state,
      theme: document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark',
    }))

  return (
    <div className={`shell${compact ? ' compact' : ''}`}>
      <a
        className="skip-link"
        href="#main-content"
        onClick={(event) => {
          event.preventDefault()
          main.current?.focus()
        }}
      >
        {t('Skip to content')}
      </a>
      <aside className="sidebar" id="sidebar">
        <Sidebar route={route} />
      </aside>
      <div className="shell-main">
        <header className="topbar">
          <button
            className="icon-button nav-trigger"
            aria-label={t('Open navigation')}
            onClick={() => setDialog('navigation')}
          >
            <Icon name="menu" />
          </button>
          <a href="#/home" aria-label="Utility404" className="mobile-brand">
            <img src={`${import.meta.env.BASE_URL}assets/mark.svg`} width="27" height="27" alt="" />
            <span>
              Utility<span className="brand-number">404</span>
            </span>
          </a>
          <button
            className="icon-button collapse-nav"
            aria-label={t(compact ? 'Show sidebar' : 'Hide sidebar')}
            aria-controls="sidebar"
            aria-expanded={!compact}
            onClick={() => setCompact(!compact)}
          >
            <Icon name="sidebar" size={19} />
          </button>
          <nav className="breadcrumbs" aria-label={t('Breadcrumb')}>
            {route !== 'home' && (
              <>
                <a href="#/home">{t('Home')}</a>
                <Icon name="chevron" size={14} />
              </>
            )}
            {tool && (
              <>
                <a className="crumb-category" href={`#/category/${tool.category}`}>
                  {t(categories[tool.category].name)}
                </a>
                <span className="crumb-category">
                  <Icon name="chevron" size={14} />
                </span>
              </>
            )}
            <span aria-current="page">{crumb}</span>
          </nav>
          <div className="top-actions">
            <a href="#/privacy" className="local-badge">
              <Icon name="shield" size={17} />
              {t('Local processing')}
            </a>
            <span className="top-divider" />
            <button
              ref={searchTrigger}
              className="top-search"
              onClick={() => setDialog('search')}
              aria-label={t('Search all tools')}
            >
              <Icon name="search" size={18} />
              <kbd>{navigator.platform.includes('Mac') ? '⌘' : 'Ctrl'} K</kbd>
            </button>
            <button
              className="locale-switch"
              aria-label={t(language === 'vi' ? 'Switch to English' : 'Switch to Vietnamese')}
              title={language === 'vi' ? 'English' : 'Tiếng Việt'}
              onClick={() => setLanguage(language === 'vi' ? 'en' : 'vi')}
            >
              <Icon name="globe" size={17} />
              {language.toUpperCase()}
            </button>
            <button
              className="icon-button theme-trigger"
              aria-label={t('Toggle color theme')}
              title={t('Toggle color theme')}
              onClick={themeToggle}
            >
              <Icon name="moon" size={19} />
              <Icon name="sun" size={19} />
            </button>
          </div>
        </header>
        {!online && (
          <div className="offline-banner" role="status">
            <Icon name="offline" size={17} /> {t('You’re offline. Cached tools are available.')}
          </div>
        )}
        {/* Settings has its own prompt. An extra banner shifts the reload button during a click. */}
        {online && route !== 'settings' && offline.update && (
          <div className="offline-banner update-banner">
            <Icon name="info" size={17} />
            <span>{t('A new version is ready.')}</span>
            <a href="#/settings?section=offline" className="text-link">
              {t('Review update')} <Icon name="arrow" size={16} />
            </a>
          </div>
        )}
        <main ref={main} id="main-content" className="content" tabIndex={-1}>
          {route === 'home' ? (
            <Home {...favorite} />
          ) : route === 'tools' || category || route === 'favorites' || route === 'recent' ? (
            <Catalog
              key={routeWithQuery}
              initialQuery={new URLSearchParams(searchParams).get('q') ?? ''}
              category={category}
              view={route === 'recent' || route === 'favorites' ? route : 'tools'}
              settings={settings}
              {...favorite}
            />
          ) : route === 'extensions' ? (
            <Suspense fallback={<p role="status">{t('extensions.title')}…</p>}>
              <Center />
            </Suspense>
          ) : route === 'settings' ? (
            <Preferences key={routeWithQuery} {...preferences} showOffline={showOffline} />
          ) : route === 'privacy' ? (
            <Privacy key={routeWithQuery} {...preferences} />
          ) : route === 'workflows' ? (
            <Suspense
              fallback={
                <p className="loading" role="status">
                  {t('Loading workflows…')}
                </p>
              }
            >
              <WorkflowPage toast={toast} />
            </Suspense>
          ) : route === 'workspace' || route === 'queue' || route === 'history' ? (
            <Suspense
              fallback={
                <p className="loading" role="status">
                  {t('Loading workspace…')}
                </p>
              }
            >
              <WorkspacePage key={route} view={route} toast={toast} />
            </Suspense>
          ) : tool ? (
            <Suspense
              fallback={
                <p className="loading" role="status">
                  {t('Loading tool…')}
                </p>
              }
            >
              <ToolPage
                key={tool.id}
                tool={tool}
                {...favorite}
                toast={toast}
                dismissToast={(message) => setNotice((current) => (current === message ? '' : current))}
                preset={settings.presets[tool.id]}
                savePreset={(options) =>
                  setSettings((state) => ({ ...state, presets: { ...state.presets, [tool.id]: options } }))
                }
              />
            </Suspense>
          ) : (
            <Empty
              title={t('Page not found')}
              text="Browse the catalog to find a tool."
              icon="compass"
              action={
                <a href="#/tools" className="button primary">
                  {t('Explore tools')}
                </a>
              }
            />
          )}
        </main>
        <footer className="footer">
          <span>Utility404 · FORGE404 STUDIOS™</span>
          <span>
            <a href="#/privacy">{t('Privacy')}</a>
            <span className="footer-line">·</span> {t('MIT licensed')}
          </span>
        </footer>
      </div>
      {dialog === 'search' && <GlobalSearch close={close} trigger={searchTrigger} />}
      {dialog === 'navigation' && (
        <Modal title={t('Navigation')} close={close} className="mobile-nav">
          <Sidebar route={route} onNavigate={close} />
        </Modal>
      )}
      <div className="toast-area" role="status" aria-live="polite">
        {notice && (
          <div className="toast">
            <Icon name="check" size={18} />
            {t(notice)}
            <button
              className="icon-button"
              aria-label={t('Dismiss notification')}
              onClick={() => setNotice('')}
            >
              <Icon name="close" size={16} />
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
