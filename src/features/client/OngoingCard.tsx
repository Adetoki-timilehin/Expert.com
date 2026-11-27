import { freeCancellationLabel } from '../../data/availability'
import { tiers } from '../../data/tiers'
import type { PetProfile } from '../../data/household'
import { ChevronRight } from './ClientAtoms'
import PetAvatar from './PetAvatar'
import type { OngoingConsultation } from './ongoingConsultation'

// The live consultation or booked call, on Home and at the top of Consultations
export default function OngoingCard({
  ongoing,
  pets,
  onOpen,
}: {
  ongoing: OngoingConsultation
  pets: PetProfile[]
  onOpen: () => void
}) {
  const about = pets.filter((pet) => ongoing.petIds.includes(pet.id))
  return (
    <button
      type="button"
      onClick={onOpen}
      className="w-full rounded-3xl p-4 border text-left flex items-center gap-3"
      style={{ background: 'var(--color-accent-soft)', borderColor: 'var(--color-accent-border)' }}
    >
      {about.length > 0 && (
        <span className="flex -space-x-2 flex-shrink-0">
          {about.map((pet) => (
            <PetAvatar key={pet.id} pet={pet} size="sm" className="ring-2 ring-[var(--color-accent-soft)]" />
          ))}
        </span>
      )}
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-1.5 text-[10px] uppercase tracking-wide font-semibold text-[var(--color-accent-text)]">
          <span className="w-1.5 h-1.5 rounded-full bg-[var(--color-accent)] animate-pulse" />
          {ongoing.kind === 'call' ? 'Call booked' : 'Chat in progress'}
        </span>
        <span className="block text-[13px] font-semibold mt-1 truncate text-[var(--color-slate-100)]">{ongoing.title}</span>
        <span className="block text-[11px] mt-0.5 truncate text-[var(--color-slate-200)]">
          {ongoing.expertName} · {ongoing.kind === 'call' && ongoing.callLabel ? ongoing.callLabel : tiers[ongoing.tierId].name}
        </span>
        {ongoing.kind === 'call' && ongoing.callStartsAt && (
          <span className="block text-[11px] mt-0.5 text-[var(--color-slate-400)]">{freeCancellationLabel(new Date(ongoing.callStartsAt))}</span>
        )}
      </span>
      <ChevronRight />
    </button>
  )
}
