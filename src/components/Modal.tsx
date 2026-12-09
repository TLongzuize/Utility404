import { useLanguage } from '../app/LanguageProvider'
import { useEffect, useRef, type ReactNode } from 'react'
import { Icon } from '../app/icons'

export function Modal({ title, children, close, className = '' }: { title: string; children: ReactNode; close: () => void; className?: string }) {
  const { t } = useLanguage()
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dialog = ref.current
    dialog?.showModal()
    return () => dialog?.close()
  }, [])
  return <dialog ref={ref} aria-label={title} className={`modal ${className}`} onCancel={event => { event.preventDefault(); close() }}
    onClick={event => { if (event.target === event.currentTarget) close() }}>
    <div className="modal-inner">
      <div className="modal-header"><h2>{title}</h2><button className="icon-button" aria-label={t('Close dialog')} onClick={close}><Icon name="close" /></button></div>
      {children}
    </div>
  </dialog>
}
