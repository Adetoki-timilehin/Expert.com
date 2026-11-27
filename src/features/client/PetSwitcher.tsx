import { type ReactNode } from 'react'
import type { ActivePet, PetProfile } from '../../data/household'
import PetAvatar from './PetAvatar'

// Row of round avatars at the top of Home. Hidden by the caller when there's only one pet.
// Toggle buttons (aria-pressed) rather than radios, so no arrow-key handling is needed.
export default function PetSwitcher({
  pets,
  active,
  onSelect,
  onAdd,
}: {
  pets: PetProfile[]
  active: ActivePet
  onSelect: (active: ActivePet) => void
  onAdd: () => void
}) {
  return (
    <div className="-mx-5 px-5 mb-5 overflow-x-auto">
      <div className="flex gap-4 w-max">
        <div className="flex gap-4" role="group" aria-label="Show pet">
          <SwitcherItem label="All pets" selected={active === 'all'} onClick={() => onSelect('all')}>
            <div
              className="w-12 h-12 rounded-full flex items-center justify-center"
              style={{ background: 'var(--color-slate-800)' }}
            >
              <PawIcon />
            </div>
          </SwitcherItem>
          {pets.map((pet) => (
            <SwitcherItem key={pet.id} label={pet.name} selected={active === pet.id} onClick={() => onSelect(pet.id)}>
              <PetAvatar pet={pet} decorative />
            </SwitcherItem>
          ))}
        </div>
        <button type="button" onClick={onAdd} aria-label="Add a pet" className="flex flex-col items-center gap-1.5 w-14">
          <span
            className="w-12 h-12 rounded-full flex items-center justify-center border border-dashed"
            style={{ borderColor: 'var(--color-slate-600)' }}
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <path d="M8 3v10M3 8h10" stroke="var(--color-slate-400)" strokeWidth="1.8" strokeLinecap="round"/>
            </svg>
          </span>
          <span className="text-[11px] font-semibold text-[var(--color-slate-400)]">Add</span>
        </button>
      </div>
    </div>
  )
}

function SwitcherItem({
  label,
  selected,
  onClick,
  children,
}: {
  label: string
  selected: boolean
  onClick: () => void
  children: ReactNode
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className="flex flex-col items-center gap-1.5 w-14"
    >
      <span
        className="rounded-full p-0.5 border-2 transition-colors"
        style={{ borderColor: selected ? 'var(--color-accent)' : 'transparent' }}
      >
        {children}
      </span>
      <span
        className="max-w-full truncate text-[11px] font-semibold"
        style={{ color: selected ? 'var(--color-accent-text)' : 'var(--color-slate-400)' }}
      >
        {label}
      </span>
    </button>
  )
}

export function PawIcon({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="var(--color-slate-400)" aria-hidden="true">
      <ellipse cx="6" cy="10" rx="2" ry="2.6"/>
      <ellipse cx="10" cy="6" rx="2" ry="2.6"/>
      <ellipse cx="14" cy="6" rx="2" ry="2.6"/>
      <ellipse cx="18" cy="10" rx="2" ry="2.6"/>
      <path d="M12 11c-3 0-6 4-6 6.5 0 1.7 1.4 2.5 3 2.5 1.2 0 2-.6 3-.6s1.8.6 3 .6c1.6 0 3-.8 3-2.5C18 15 15 11 12 11z"/>
    </svg>
  )
}
