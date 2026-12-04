'use client'

/**
 * A dialog in the middle of the screen, clear of every edge and above the
 * site's header: a title row, a body that scrolls, and buttons always in
 * view. Closes with Escape, the Close button or a click outside.
 */
import { useEffect, useRef, type ReactNode } from 'react'

export function Dialog({
  title,
  eyebrow,
  onClose,
  footer,
  wide = false,
  children,
}: {
  title: string
  eyebrow?: string
  onClose: () => void
  footer?: ReactNode
  wide?: boolean
  children: ReactNode
}) {
  const close = useRef(onClose)
  close.current = onClose
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close.current()
    document.addEventListener('keydown', onKey)
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = overflow
    }
  }, [])

  return (
    <div className="fixed inset-0 z-[400] flex items-center justify-center bg-[#13111E]/40 p-4 sm:p-8" onMouseDown={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onMouseDown={e => e.stopPropagation()}
        className={`flex max-h-full w-full flex-col overflow-hidden rounded-[18px] bg-white shadow-[0_24px_64px_-16px_rgba(19,17,30,0.4)] ring-1 ring-[#EFEBFF] ${wide ? 'max-w-[720px]' : 'max-w-[560px]'}`}
      >
        <div className="flex shrink-0 items-start justify-between gap-3 border-b border-[#F0EDFF] px-6 py-4">
          <div className="min-w-0">
            {eyebrow && <p className="text-[11px] font-bold uppercase tracking-[0.1em] text-[#9A95BC]">{eyebrow}</p>}
            <h3 className="truncate text-[17px] font-extrabold text-[#13111E]">{title}</h3>
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="grid h-8 w-8 shrink-0 place-items-center rounded-[8px] text-[20px] leading-none text-[#8A86A8] hover:bg-[#F6F4FF] hover:text-[#13111E]">
            ×
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-6 py-5">{children}</div>
        {footer && <div className="flex shrink-0 flex-wrap items-center gap-2 border-t border-[#F0EDFF] bg-[#FCFBFF] px-6 py-3.5">{footer}</div>}
      </div>
    </div>
  )
}
