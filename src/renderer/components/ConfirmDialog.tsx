import { useEffect, useId, useRef } from 'react'

interface ConfirmDialogProps {
  isOpen: boolean
  title: string
  description: string
  confirmText?: string
  cancelText?: string
  danger?: boolean
  onConfirm: () => void
  onCancel: () => void
}

export default function ConfirmDialog({
  isOpen,
  title,
  description,
  confirmText = 'Delete',
  cancelText = 'Cancel',
  danger = true,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const cancelBtnRef = useRef<HTMLButtonElement>(null)
  const titleId = useId()
  const descriptionId = useId()

  useEffect(() => {
    const dialog = dialogRef.current
    if (!isOpen || !dialog) return

    dialog.showModal()
    cancelBtnRef.current?.focus()
    return () => dialog.close()
  }, [isOpen])

  if (!isOpen) return null

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      aria-describedby={descriptionId}
      className="fixed inset-0 m-0 h-full max-h-none w-full max-w-none bg-transparent p-0"
      onCancel={(event) => {
        event.preventDefault()
        onCancel()
      }}
    >
      <div
        className="flex h-full items-center justify-center bg-black/60 modal-backdrop"
        onClick={(event) => {
          if (event.target === event.currentTarget) onCancel()
        }}
      >
        <div className="w-[320px] rounded-xl border border-flow-border bg-flow-surface p-4 shadow-flow-modal modal-content select-none">
          <h3 id={titleId} className="text-sm font-semibold text-flow-primary">{title}</h3>
          <p id={descriptionId} className="mt-1 text-xs text-flow-muted leading-relaxed">{description}</p>

          <div className="mt-4 flex items-center justify-end gap-2 pt-2 border-t border-white/[0.06]">
            <button
              ref={cancelBtnRef}
              type="button"
              onClick={onCancel}
              className="rounded px-3 py-1.5 text-xs text-flow-muted hover:text-flow-secondary transition-colors cursor-pointer"
            >
              {cancelText}
            </button>
            <button
              type="button"
              onClick={onConfirm}
              className={`rounded px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                danger
                  ? 'bg-red-500/20 text-red-300 hover:bg-red-500/30 border border-red-500/30'
                  : 'btn-primary'
              }`}
            >
              {confirmText}
            </button>
          </div>
        </div>
      </div>
    </dialog>
  )
}
