import { useRef, useState, type ReactNode, type RefObject } from 'react'
import { useLanguage } from '../app/LanguageProvider'
import { Modal } from './Modal'

export type Confirmation = {
  title: string
  detail: ReactNode
  action: () => void | Promise<void>
  focusAfterConfirm?: RefObject<HTMLElement | null>
}

export function ConfirmDialog({ confirmation, close }: { confirmation: Confirmation; close: () => void }) {
  const { t, error } = useLanguage()
  const cancel = useRef<HTMLButtonElement>(null)
  const returnFocus = useRef<HTMLElement | null>(null)
  const ongoing = useRef(false)
  const [busy, setBusy] = useState(false)
  const [failure, setFailure] = useState('')
  const confirm = async () => {
    if (ongoing.current) return
    ongoing.current = true
    setBusy(true)
    setFailure('')
    try {
      await confirmation.action()
      returnFocus.current = confirmation.focusAfterConfirm?.current ?? null
      close()
    } catch (cause) {
      setFailure(error(cause))
    } finally {
      ongoing.current = false
      setBusy(false)
    }
  }
  return (
    <Modal
      title={confirmation.title}
      close={() => {
        if (!ongoing.current) close()
      }}
      initialFocus={cancel}
      returnFocus={returnFocus}
    >
      <p className="modal-description">{confirmation.detail}</p>
      {failure && (
        <p role="alert" className="error">
          {failure}
        </p>
      )}
      <div className="panel-actions">
        <button ref={cancel} className="button secondary" disabled={busy} onClick={close}>
          {t('Cancel')}
        </button>
        <button className="button primary" disabled={busy} onClick={() => void confirm()}>
          {t('Confirm')}
        </button>
      </div>
    </Modal>
  )
}
