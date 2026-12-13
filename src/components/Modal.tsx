import { useLanguage } from '../app/LanguageProvider'
import { useLayoutEffect, useRef, type ReactNode, type RefObject } from 'react'
import { Icon } from '../app/icons'

export function Modal({
  title,
  children,
  close,
  className = '',
  initialFocus,
  fallbackFocus,
  returnFocus,
}: {
  title: string
  children: ReactNode
  close: () => void
  className?: string
  initialFocus?: RefObject<HTMLElement | null>
  fallbackFocus?: RefObject<HTMLElement | null>
  returnFocus?: RefObject<HTMLElement | null>
}) {
  const { t } = useLanguage()
  const ref = useRef<HTMLDialogElement>(null)
  useLayoutEffect(() => {
    const dialog = ref.current!
    const previous = document.activeElement
    dialog.showModal()
    initialFocus?.current?.focus()
    return () => {
      dialog.close()
      const target =
        returnFocus?.current ??
        (previous instanceof HTMLElement && previous !== document.body && previous.isConnected
          ? previous
          : fallbackFocus?.current)
      target?.focus({ preventScroll: !returnFocus?.current })
    }
  }, [fallbackFocus, initialFocus, returnFocus])
  return (
    <dialog
      ref={ref}
      aria-label={title}
      className={`modal ${className}`}
      onCancel={(event) => {
        event.preventDefault()
        close()
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) close()
      }}
    >
      <div className="modal-inner">
        <div className="modal-header">
          <h2>{title}</h2>
          <button className="icon-button" aria-label={t('Close dialog')} onClick={close}>
            <Icon name="close" />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  )
}
