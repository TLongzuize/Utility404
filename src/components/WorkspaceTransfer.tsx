import { useState } from 'react'
import { useWorkspace } from '../app/WorkspaceProvider'
import { Icon } from '../app/icons'
import { fileSize } from '../engine/validation'
import { supportsFile } from '../engine/workspace'
import type { Tool } from '../engine/types'
import { categories } from '../tools/manifests'
import { tools } from '../tools/registry'
import { Modal } from './Modal'

export function SendFiles({ files, source, close }: { files: File[]; source?: string; close: () => void }) {
  const { workspace } = useWorkspace()
  const [choice, setChoice] = useState('')
  const destinations = tools.filter(tool => tool.id !== source && tool.files &&
    (tool.files.max === undefined || files.length <= tool.files.max) && files.every(file => supportsFile(tool, file)))
  return <Modal title="Send files to a tool" close={close}>
    <p className="modal-description">{files.length} selected {files.length === 1 ? 'file' : 'files'} will open as input.</p>
    <label className="control"><span>Destination tool</span><select value={choice} onChange={event => setChoice(event.target.value)}><option value="">Choose a tool</option>{destinations.map(tool => <option key={tool.id} value={tool.id}>{tool.name} · {categories[tool.category].name}</option>)}</select></label>
    {!destinations.length && <p className="modal-description">Change your file selection to find a compatible tool.</p>}
    <div className="panel-actions"><button className="button primary" disabled={!choice} onClick={() => { workspace.send(choice, files); window.location.hash = `/tool/${choice}`; close() }}>Open tool <Icon name="arrow" size={16} /></button></div>
  </Modal>
}

export function PickWorkspaceFiles({ tool, limit, close, use }: { tool: Tool; limit: number; close: () => void; use: (files: File[]) => void }) {
  const { state } = useWorkspace()
  const [selected, setSelected] = useState<string[]>([])
  const files = state.files.filter(item => supportsFile(tool, item.file))
  return <Modal title="Choose from workspace" close={close}>
    {files.length ? <ul className="file-list workspace-pick-list">{files.map(item => <li key={item.id}><label className="workspace-pick">
      <input type="checkbox" checked={selected.includes(item.id)} disabled={!selected.includes(item.id) && selected.length >= limit} onChange={() =>
        setSelected(items => items.includes(item.id) ? items.filter(id => id !== item.id) : [...items, item.id])} />
      <span className="file-description"><strong>{item.file.name}</strong><small>{fileSize(item.file.size)}</small></span>
    </label></li>)}</ul> : <p className="modal-description">The workspace has no compatible files.</p>}
    <div className="panel-actions"><button className="button primary" disabled={!selected.length} onClick={() => { use(selected.flatMap(id => files.find(item => item.id === id)?.file ?? [])); close() }}>Use selected files <Icon name="arrow" size={16} /></button></div>
  </Modal>
}
