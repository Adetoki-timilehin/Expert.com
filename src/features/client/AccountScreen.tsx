import { type ReactNode } from 'react'
import { owner, type PetProfile } from '../../data/household'
import { ChevronRight, SectionLabel } from './ClientAtoms'
import PetAvatar from './PetAvatar'

export default function AccountScreen({
  pets,
  onViewPet,
  onAddPet,
  onHelp,
}: {
  pets: PetProfile[]
  onViewPet: (petId: string) => void
  onAddPet: () => void
  onHelp: () => void
}) {
  const fullName = `${owner.firstName} ${owner.lastName}`

  return (
    <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-5 pb-28 animate-fade-in">
      <div className="pt-2 pb-5">
        <h1 className="font-display text-[30px] text-[var(--color-slate-100)]">Account</h1>
      </div>

      <div className="rounded-3xl p-4 mb-5 border flex items-center gap-3 bg-[var(--color-slate-900)] border-[var(--color-slate-700)]">
        <div
          className="w-12 h-12 rounded-full flex items-center justify-center text-[15px] font-semibold flex-shrink-0"
          style={{ background: 'var(--color-slate-700)', color: 'var(--color-slate-200)' }}
          aria-hidden="true"
        >
          {owner.firstName[0]}{owner.lastName[0]}
        </div>
        <p className="text-[15px] font-semibold text-[var(--color-slate-100)]">{fullName}</p>
      </div>

      <SectionLabel className="mb-2">Your pets</SectionLabel>
      <Group>
        {pets.map((pet) => (
          <Row key={pet.id} onClick={() => onViewPet(pet.id)}>
            <PetAvatar pet={pet} size="sm" decorative />
            <span className="min-w-0 flex-1">
              <span className="block text-[13px] font-semibold text-[var(--color-slate-100)]">{pet.name}</span>
              {pet.breed && <span className="block text-[11px] text-[var(--color-slate-400)] truncate">{pet.breed}</span>}
            </span>
            <ChevronRight />
          </Row>
        ))}
        <Row onClick={onAddPet}>
          <span
            className="w-8 h-8 rounded-full flex items-center justify-center border border-dashed flex-shrink-0"
            style={{ borderColor: 'var(--color-slate-600)' }}
          >
            <svg width="12" height="12" viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <path d="M8 3v10M3 8h10" stroke="var(--color-slate-400)" strokeWidth="1.8" strokeLinecap="round"/>
            </svg>
          </span>
          <span className="flex-1 text-[13px] font-semibold text-[var(--color-accent-text)]">Add a pet</span>
        </Row>
      </Group>

      <SectionLabel className="mb-2">Payment</SectionLabel>
      <Group>
        <div className="flex items-center gap-3 py-3">
          <span className="flex-1 text-[13px] font-semibold text-[var(--color-slate-100)]">{owner.paymentCard}</span>
          <span className="text-[11px] text-[var(--color-slate-400)]">Default</span>
        </div>
      </Group>

      <SectionLabel className="mb-2">Support</SectionLabel>
      <Group>
        <Row onClick={onHelp}>
          <span className="flex-1 text-[13px] font-semibold text-[var(--color-slate-100)]">Help &amp; FAQ</span>
          <ChevronRight />
        </Row>
      </Group>
    </div>
  )
}

function Group({ children }: { children: ReactNode }) {
  return (
    <div className="rounded-3xl px-4 mb-5 border divide-y bg-[var(--color-slate-900)] border-[var(--color-slate-700)] divide-[var(--color-slate-800)]">
      {children}
    </div>
  )
}

function Row({ onClick, children }: { onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" onClick={onClick} className="w-full min-h-14 py-3 flex items-center gap-3 text-left">
      {children}
    </button>
  )
}
