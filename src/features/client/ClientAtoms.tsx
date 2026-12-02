import { useEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { emergencyCopy } from '../../data/pets'
import { tiers, type ExpertTierId } from '../../data/tiers'

// Small pieces shared by the client app (home, pets, reminders) and the consultation flow.

/** Accent CTA button — the 10% accent in its primary form */
export function AccentBtn({
  children, onClick, disabled = false, className = '',
}: {
  children: ReactNode; onClick?: () => void; disabled?: boolean; className?: string
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`w-full bg-[var(--color-accent)] hover:bg-[var(--color-accent-hover)] disabled:opacity-40 disabled:cursor-not-allowed text-white font-semibold text-[15px] py-4 rounded-2xl transition-colors duration-200 flex items-center justify-center gap-2 ${className}`}
    >
      {children}
    </button>
  )
}

export function Chip({
  label,
  selected,
  onClick,
}: {
  label: string
  selected: boolean
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className="min-h-10 rounded-xl px-3.5 text-[12px] font-semibold border transition-colors duration-150"
      style={{
        background: selected ? 'var(--color-accent-soft)' : 'var(--color-slate-900)',
        borderColor: selected ? 'var(--color-accent)' : 'var(--color-slate-700)',
        color: selected ? 'var(--color-accent-text)' : 'var(--color-slate-200)',
      }}
    >
      {label}
    </button>
  )
}

export function EmergencyCard({ onClose, closeLabel = 'Back to my request' }: { onClose: () => void; closeLabel?: string }) {
  return (
    <div className="flex flex-col flex-1 min-h-0 overflow-y-auto overscroll-contain px-6 pb-8 animate-fade-in">
      <div className="pt-2 pb-6">
        <h2 className="text-[var(--color-slate-100)] text-[19px] font-semibold leading-tight mb-2">
          {emergencyCopy.title}
        </h2>
        <p className="text-[13px] leading-relaxed text-[var(--color-slate-200)] mb-3">{emergencyCopy.body}</p>
        <p className="text-[12px] leading-relaxed text-[var(--color-slate-400)]">{emergencyCopy.examples}</p>
      </div>

      <div
        className="rounded-2xl p-4 border mb-6"
        style={{ background: 'var(--color-slate-900)', borderColor: 'var(--color-slate-700)' }}
      >
        <p className="text-[12px] leading-relaxed text-[var(--color-slate-200)]">
          Chat with an expert can't treat an emergency. The quickest help is a vet who can see your pet.
        </p>
        <a
          href={emergencyCopy.source.url}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-block text-[11px] mt-2 underline"
          style={{ color: 'var(--color-logo-wordmark)' }}
        >
          {emergencyCopy.source.label}
        </a>
      </div>

      <AccentBtn onClick={onClose} className="mt-auto">
        {closeLabel}
      </AccentBtn>
    </div>
  )
}

/** Uppercase section label used above cards and lists */
export function SectionLabel({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <p className={`text-[10px] uppercase tracking-wide font-semibold text-[var(--color-slate-400)] ${className}`}>
      {children}
    </p>
  )
}

/** A labelled row of chips, for single-choice form fields */
export function ChipGroup({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div role="group" aria-label={label}>
      <p className="text-[13px] font-medium mb-2 text-[var(--color-slate-200)]">{label}</p>
      <div className="flex flex-wrap gap-2">{children}</div>
    </div>
  )
}

/** Labelled text input, styled like the intake textarea */
export function TextField({
  label, value, onChange, placeholder, type = 'text', required = false, inputMode, max,
}: {
  label: string
  value: string
  onChange: (value: string) => void
  placeholder?: string
  type?: 'text' | 'date' | 'number'
  required?: boolean
  inputMode?: 'decimal' | 'numeric' | 'text'
  // Latest allowed value, for date inputs
  max?: string
}) {
  return (
    <label className="block">
      <span className="block text-[13px] font-medium mb-2 text-[var(--color-slate-200)]">
        {label}{required && <span className="text-[var(--color-slate-400)]"> (required)</span>}
      </span>
      <input
        type={type}
        value={value}
        inputMode={inputMode}
        max={max}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full min-h-12 rounded-2xl px-4 text-[14px] text-[var(--color-slate-100)] outline-none border border-[var(--color-slate-700)] bg-[var(--color-slate-900)] focus:border-[var(--color-accent)] transition-colors"
      />
    </label>
  )
}

export function ArrowIcon({ colour = 'white' }: { colour?: string }) {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M3 8h10M9 4l4 4-4 4" stroke={colour} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  )
}

export function ChevronRight() {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true" className="flex-shrink-0">
      <path d="M6 4l4 4-4 4" stroke="var(--color-slate-400)" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  )
}

/**
 * Bottom sheet over the whole app frame (portalled out of any scrolling or animated parent).
 * Focuses its first control, closes on Escape, makes the rest of the frame inert while open,
 * and returns focus to whatever opened it.
 */
export function Sheet({ label, onClose, children }: { label: string; onClose: () => void; children: ReactNode }) {
  const [frame] = useState(() => document.querySelector<HTMLElement>('[data-app-frame]'))
  const containerRef = useRef<HTMLDivElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose

  useEffect(() => {
    const trigger = document.activeElement instanceof HTMLElement ? document.activeElement : null
    const background = frame
      ? Array.from(frame.children).filter((el) => el !== containerRef.current && !el.hasAttribute('inert'))
      : []
    background.forEach((el) => el.setAttribute('inert', ''))
    panelRef.current?.querySelector<HTMLElement>('button, a[href], input, [tabindex]:not([tabindex="-1"])')?.focus()
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') onCloseRef.current()
    }
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      background.forEach((el) => el.removeAttribute('inert'))
      trigger?.focus()
    }
  }, [frame])

  const sheet = (
    <div ref={containerRef} className="absolute inset-0 z-30 flex flex-col justify-end" role="dialog" aria-modal="true" aria-label={label}>
      {/* Click-away; Escape is the keyboard route */}
      <div aria-hidden="true" onClick={onClose} className="absolute inset-0 bg-black/40" />
      <div
        ref={panelRef}
        className="relative max-h-[80%] overflow-y-auto overscroll-contain rounded-t-3xl px-6 pt-3 pb-8 animate-fade-in bg-[var(--color-ground-base)]"
      >
        <div className="w-10 h-1 rounded-full mx-auto mb-4 bg-[var(--color-slate-700)]" />
        {children}
      </div>
    </div>
  )
  return frame ? createPortal(sheet, frame) : sheet
}

/** Expert photo, or initials when there is none */
export function ExpertPhoto({
  expert,
  className,
  decorative = false,
}: {
  expert: { name: string; image: string }
  className: string
  // The name is already shown next to it
  decorative?: boolean
}) {
  if (expert.image) return <img src={expert.image} alt={decorative ? '' : expert.name} className={className}/>
  const initials = expert.name.replace(/^Dr\s+/, '').split(' ').map((word) => word[0]).join('').slice(0, 2)
  return (
    <div
      role={decorative ? undefined : 'img'}
      aria-label={decorative ? undefined : expert.name}
      aria-hidden={decorative || undefined}
      className={`${className} flex items-center justify-center text-[13px] font-semibold flex-shrink-0`}
      style={{ background: 'var(--color-slate-700)', color: 'var(--color-slate-200)' }}
    >
      {initials}
    </div>
  )
}

/** Expert level badge */
export function TierBadge({ tierId, size = 'sm' }: { tierId: ExpertTierId; size?: 'sm' | 'md' }) {
  const tier = tiers[tierId]
  const px = size === 'md' ? 'px-2.5 py-1' : 'px-2 py-0.5'
  const text = size === 'md' ? 'text-[11px]' : 'text-[10px]'

  if (tier.badge === 'outlined-supervised') {
    return (
      <span
        className={`inline-flex items-center gap-1 rounded-full border ${px} ${text} font-semibold`}
        style={{ borderColor: 'var(--color-slate-600)', color: 'var(--color-slate-400)' }}
      >
        <span className="w-1.5 h-1.5 rounded-full border border-current" />
        Supervised
      </span>
    )
  }
  if (tier.badge === 'slate') {
    return (
      <span
        className={`inline-flex items-center gap-1 rounded-full ${px} ${text} font-semibold`}
        style={{ background: 'var(--color-slate-800)', color: 'var(--color-slate-200)' }}
      >
        Academy
      </span>
    )
  }
  if (tier.badge === 'green-verified') {
    return (
      <span
        className={`inline-flex items-center gap-1 rounded-full ${px} ${text} font-semibold`}
        style={{ background: 'var(--color-accent-soft)', color: 'var(--color-accent-text)' }}
      >
        <svg width="9" height="9" viewBox="0 0 9 9" fill="none">
          <circle cx="4.5" cy="4.5" r="4" fill="var(--color-accent)"/>
          <path d="M2.5 4.5l1.5 1.5 2.5-3" stroke="white" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
        Verified
      </span>
    )
  }
  // green-verified-senior
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full ${px} ${text} font-semibold`}
      style={{ background: 'var(--color-accent-soft)', color: 'var(--color-accent-text)' }}
    >
      <svg width="9" height="9" viewBox="0 0 9 9" fill="none">
        <circle cx="4.5" cy="4.5" r="4" fill="var(--color-accent)"/>
        <path d="M2.5 4.5l1.5 1.5 2.5-3" stroke="white" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round"/>
      </svg>
      Senior Verified
    </span>
  )
}

/** A round avatar with a label underneath, toggled on and off (pet pickers) */
// A pet as a pill: small photo plus name. Pills rather than ringed circles, which read as
// Instagram or WhatsApp stories. Selected is filled with the accent tint and ticked.
export function AvatarChoice({
  label,
  selected,
  onClick,
  children,
}: {
  label: string
  selected: boolean
  onClick: () => void
  // A small (32px) avatar or icon
  children: ReactNode
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className="inline-flex items-center gap-2 min-h-11 pl-1 pr-3.5 rounded-full border transition-colors"
      style={{
        background: selected ? 'var(--color-accent-soft)' : 'var(--color-slate-900)',
        borderColor: selected ? 'var(--color-accent)' : 'var(--color-slate-700)',
      }}
    >
      {children}
      <span
        className="max-w-[9rem] truncate text-[13px] font-semibold"
        style={{ color: selected ? 'var(--color-accent-text)' : 'var(--color-slate-200)' }}
      >
        {label}
      </span>
      {selected && (
        <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true" className="-ml-0.5 flex-shrink-0">
          <path d="M3.5 8.5l3 3 6-7" stroke="var(--color-accent-text)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
      )}
    </button>
  )
}
