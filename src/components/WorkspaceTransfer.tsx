import { useState } from 'react'
import { useWorkspace } from '../app/WorkspaceProvider'
import { Icon } from '../app/icons'
import { useLanguage } from '../app/LanguageProvider'
import { supportsFile } from '../engine/workspace'
import type { Tool } from '../engine/types'
import { categories } from '../tools/manifests'
import { tools } from '../tools/registry'
import { Modal } from './Modal'

export function SendFiles({ files, source, close }: { files: File[]; source?: string; close: () => void }) {
  const { t, name } = useLanguage()
  const { workspace } = useWorkspace()
  const [choice, setChoice] = useState('')
  const destinations = tools.filter(
    (tool) =>
      tool.id !== source &&
      tool.files &&
      (tool.files.max === undefined || files.length <= tool.files.max) &&
      files.every((file) => supportsFile(tool, file)),
  )
  return (
    <Modal title={t('Send files to a tool')} close={close}>
      <p className="modal-description">
        {t(
          files.length === 1
            ? '1 selected file will open as input.'
            : '{count} selected files will open as input.',
          { count: files.length },
        )}
      </p>
      <label className="control">
        <span>{t('Destination tool')}</span>
        <select value={choice} onChange={(event) => setChoice(event.target.value)}>
          <option value="">{t('Choose a tool')}</option>
          {destinations.map((tool) => (
            <option key={tool.id} value={tool.id}>
              {name(tool)} · {t(categories[tool.category].name)}
            </option>
          ))}
        </select>
      </label>
      {!destinations.length && (
        <p className="modal-description">{t('Change your file selection to find a compatible tool.')}</p>
      )}
      <div className="panel-actions">
        <button
          className="button primary"
          disabled={!choice}
          onClick={() => {
            workspace.send(choice, files)
            window.location.hash = `/tool/${choice}`
            close()
          }}
        >
          {t('Open tool')} <Icon name="arrow" size={16} />
        </button>
      </div>
    </Modal>
  )
}

export function PickWorkspaceFiles({
  tool,
  limit,
  close,
  use,
}: {
  tool: Tool
  limit: number
  close: () => void
  use: (files: File[]) => void
}) {
  const { t, size } = useLanguage()
  const { state } = useWorkspace()
  const [selected, setSelected] = useState<string[]>([])
  const files = state.files.filter((item) => supportsFile(tool, item.file))
  return (
    <Modal title={t('Choose from workspace')} close={close}>
      {files.length ? (
        <ul className="file-list workspace-pick-list">
          {files.map((item) => (
            <li key={item.id}>
              <label className="workspace-pick">
                <input
                  type="checkbox"
                  checked={selected.includes(item.id)}
                  disabled={!selected.includes(item.id) && selected.length >= limit}
                  onChange={() =>
                    setSelected((items) =>
                      items.includes(item.id) ? items.filter((id) => id !== item.id) : [...items, item.id],
                    )
                  }
                />
                <span className="file-description">
                  <strong>{item.file.name}</strong>
                  <small>{size(item.file.size)}</small>
                </span>
              </label>
            </li>
          ))}
        </ul>
      ) : (
        <p className="modal-description">{t('The workspace has no compatible files.')}</p>
      )}
      <div className="panel-actions">
        <button
          className="button primary"
          disabled={!selected.length}
          onClick={() => {
            use(selected.flatMap((id) => files.find((item) => item.id === id)?.file ?? []))
            close()
          }}
        >
          {t('Use selected files')} <Icon name="arrow" size={16} />
        </button>
      </div>
    </Modal>
  )
}
