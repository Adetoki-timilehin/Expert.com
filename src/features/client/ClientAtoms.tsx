import { type ReactNode } from 'react'
import { emergencyCopy } from '../../data/pets'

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
  label, value, onChange, placeholder, type = 'text', required = false, inputMode,
}: {
  label: string
  value: string
  onChange: (value: string) => void
  placeholder?: string
  type?: 'text' | 'date' | 'number'
  required?: boolean
  inputMode?: 'decimal' | 'numeric' | 'text'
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
