import { createContext, useContext, useEffect, useState, useSyncExternalStore, type ReactNode } from 'react'
import { Workspace } from '../engine/workspace'

const Context = createContext<Workspace | null>(null)

export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const [workspace] = useState(() => new Workspace())
  useEffect(() => {
    const unsubscribe = workspace.observeConsent()
    void workspace.init()
    return unsubscribe
  }, [workspace])
  return <Context.Provider value={workspace}>{children}</Context.Provider>
}

export function useWorkspace() {
  const workspace = useContext(Context)
  if (!workspace) throw new Error('WorkspaceProvider is missing.')
  return { workspace, state: useSyncExternalStore(workspace.subscribe, workspace.get) }
}
