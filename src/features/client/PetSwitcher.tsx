import type { ActivePet, PetProfile } from '../../data/household'
import { AvatarChoice } from './ClientAtoms'
import PetAvatar from './PetAvatar'

// Row of pet pills at the top of Home. Hidden by the caller when there's only one pet.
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
      <div className="flex gap-2 w-max">
        <div className="flex gap-2" role="group" aria-label="Show pet">
          <AvatarChoice label="All pets" selected={active === 'all'} onClick={() => onSelect('all')}>
            <span className="w-8 h-8 rounded-full flex items-center justify-center bg-[var(--color-slate-800)]">
              <PawIcon size={14} />
            </span>
          </AvatarChoice>
          {pets.map((pet) => (
            <AvatarChoice key={pet.id} label={pet.name} selected={active === pet.id} onClick={() => onSelect(pet.id)}>
              <PetAvatar pet={pet} size="sm" decorative />
            </AvatarChoice>
          ))}
        </div>
        <button
          type="button"
          onClick={onAdd}
          aria-label="Add a pet"
          className="inline-flex items-center gap-1.5 min-h-11 px-3.5 rounded-full border border-dashed text-[13px] font-semibold border-[var(--color-slate-600)] text-[var(--color-slate-400)]"
        >
          <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
            <path d="M8 3v10M3 8h10" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/>
          </svg>
          Add
        </button>
      </div>
    </div>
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
