import { tiers } from '../../data/tiers'
import { consultationStatusLabel, formatShortDate, type ActivePet, type PastConsultation, type PetProfile } from '../../data/household'
import { AccentBtn, ChevronRight, SectionLabel } from './ClientAtoms'
import OngoingCard from './OngoingCard'
import PetAvatar from './PetAvatar'
import type { OngoingConsultation } from './ongoingConsultation'

export default function ConsultationsScreen({
  pets,
  activePet,
  consultations,
  ongoing,
  onOpenOngoing,
  onOpenPast,
  onShowAll,
  onAskExpert,
}: {
  pets: PetProfile[]
  // Already resolved by the caller: a pet id when only one pet exists
  activePet: ActivePet
  consultations: PastConsultation[]
  ongoing: OngoingConsultation | null
  onOpenOngoing: () => void
  onOpenPast: (id: string) => void
  onShowAll: () => void
  onAskExpert: () => void
}) {
  const pet = activePet === 'all' ? null : pets.find((p) => p.id === activePet) ?? null
  // "Another pet" consultations belong to no profile pet, so they show under every filter
  const past = consultations.filter((c) => !pet || c.petIds.length === 0 || c.petIds.includes(pet.id))

  return (
    <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-5 pb-28 animate-fade-in">
      <div className="pt-2 pb-5">
        <h1 className="font-display text-[30px] text-[var(--color-slate-100)]">Consultations</h1>
        {/* The pet filter is shared with Home; only offer to clear it when there's a choice */}
        {pet && pets.length > 1 && (
          <p className="text-[12px] text-[var(--color-slate-400)]">
            Showing {pet.name} ·{' '}
            <button type="button" onClick={onShowAll} className="min-h-10 font-semibold text-[var(--color-accent-text)]">
              Show all
            </button>
          </p>
        )}
      </div>

      {/* The main service, so it leads the tab */}
      <AccentBtn onClick={onAskExpert} className="mb-6">
        Ask an expert
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
          <path d="M3 8h10M9 4l4 4-4 4" stroke="white" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
      </AccentBtn>

      {/* One at a time in the demo, so it always shows, whichever pet is selected */}
      {ongoing && (
        <section className="mb-5" aria-label="Ongoing">
          <SectionLabel className="mb-2">Ongoing</SectionLabel>
          <OngoingCard ongoing={ongoing} pets={pets} onOpen={onOpenOngoing} />
        </section>
      )}

      <section aria-label="Past">
        <SectionLabel className="mb-2">Past</SectionLabel>
        {past.length === 0 ? (
          <div className="rounded-3xl p-4 border bg-[var(--color-slate-900)] border-[var(--color-slate-700)]">
            <p className="text-[12px] text-[var(--color-slate-400)]">
              {pet ? `No past consultations for ${pet.name} yet.` : 'No past consultations yet.'}
            </p>
          </div>
        ) : (
          <div className="rounded-3xl px-4 border divide-y bg-[var(--color-slate-900)] border-[var(--color-slate-700)] divide-[var(--color-slate-800)]">
            {past.map((consultation) => {
              const about = pets.filter((p) => consultation.petIds.includes(p.id))
              return (
                <button
                  key={consultation.id}
                  type="button"
                  onClick={() => onOpenPast(consultation.id)}
                  className="w-full py-3 flex items-center gap-3 text-left"
                >
                  {about.length > 0 && (
                    <span className="flex -space-x-2 flex-shrink-0">
                      {about.map((p) => (
                        <PetAvatar key={p.id} pet={p} size="sm" className="ring-2 ring-[var(--color-slate-900)]" />
                      ))}
                    </span>
                  )}
                  <span className="min-w-0 flex-1">
                    {about.length === 0 && (
                      <span className="block text-[10px] uppercase tracking-wide font-semibold text-[var(--color-slate-400)]">Another pet</span>
                    )}
                    <span className="block text-[13px] font-semibold leading-snug text-[var(--color-slate-100)]">{consultation.title}</span>
                    <span className="block text-[11px] mt-0.5 truncate text-[var(--color-slate-400)]">
                      {consultation.expertName} · {tiers[consultation.tierId]?.name}
                    </span>
                    <span className="block text-[11px] text-[var(--color-slate-400)]">
                      {formatShortDate(consultation.date)} · {consultation.format === 'call' ? 'Call' : 'Chat'}
                      {consultationStatusLabel(consultation) && (
                        <span className="font-semibold text-[var(--color-slate-200)]"> · {consultationStatusLabel(consultation)}</span>
                      )}
                    </span>
                  </span>
                  <ChevronRight />
                </button>
              )
            })}
          </div>
        )}
      </section>
    </div>
  )
}
