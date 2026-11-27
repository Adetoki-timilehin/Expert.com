import { useState } from 'react'
import { speciesOptions, type SpeciesId } from '../../data/pets'
import { formatShortDate, petAge, timeAgo, type PetProfile } from '../../data/household'
import PetAvatar from './PetAvatar'

function summaryLine(pet: PetProfile): string {
  return [pet.breed, petAge(pet), pet.weightKg ? `${pet.weightKg} kg` : ''].filter(Boolean).join(' · ')
}

// The pets a consultation is about, kept attached to the chat and call screens so the
// details are always to hand. Tapping opens the full profile details in a bottom sheet.
// With no profile pets ("another pet"), it shows the species only.
export default function PetStrip({
  pets,
  speciesId,
  sharedWith,
}: {
  pets: PetProfile[]
  speciesId: SpeciesId
  sharedWith: string
}) {
  const [open, setOpen] = useState(false)

  if (pets.length === 0) {
    const species = speciesOptions.find((s) => s.id === speciesId)?.label ?? 'Pet'
    return (
      <div className="flex-shrink-0 px-5 py-2 border-b text-[11px] bg-[var(--color-slate-900)] border-[var(--color-slate-800)] text-[var(--color-slate-400)]">
        About: <span className="font-semibold text-[var(--color-slate-200)]">{species}</span>
      </div>
    )
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={`Pet details shared with ${sharedWith}`}
        className="flex-shrink-0 w-full px-5 py-2 border-b flex items-center gap-3 text-left bg-[var(--color-slate-900)] border-[var(--color-slate-800)]"
      >
        <span className="flex -space-x-2 flex-shrink-0">
          {pets.map((pet) => (
            <PetAvatar key={pet.id} pet={pet} size="sm" className="ring-2 ring-[var(--color-slate-900)]" />
          ))}
        </span>
        <span className="min-w-0 flex-1">
          {pets.map((pet) => (
            <span key={pet.id} className="block text-[11px] truncate text-[var(--color-slate-400)]">
              <span className="font-semibold text-[var(--color-slate-100)]">{pet.name}</span> · {summaryLine(pet)}
            </span>
          ))}
        </span>
        <span className="text-[10px] font-semibold flex-shrink-0 text-[var(--color-accent-text)]">Details</span>
      </button>
      {open && <PetDetailsSheet pets={pets} sharedWith={sharedWith} onClose={() => setOpen(false)} />}
    </>
  )
}

function PetDetailsSheet({ pets, sharedWith, onClose }: { pets: PetProfile[]; sharedWith: string; onClose: () => void }) {
  return (
    // Positioned against the app frame (AppShell's inner container)
    <div className="absolute inset-0 z-30 flex flex-col justify-end" role="dialog" aria-modal="true" aria-label="Pet details">
      <button type="button" aria-label="Close" onClick={onClose} className="absolute inset-0 bg-black/40" />
      <div className="relative max-h-[80%] overflow-y-auto overscroll-contain rounded-t-3xl px-5 pt-3 pb-8 animate-fade-in bg-[var(--color-ground-base)]">
        <div className="w-10 h-1 rounded-full mx-auto mb-4 bg-[var(--color-slate-700)]" />
        <div className="flex items-center justify-between mb-4">
          <p className="text-[12px] text-[var(--color-slate-400)]">Shared with {sharedWith} from your pet profile</p>
          <button type="button" onClick={onClose} className="min-h-10 px-2 text-[12px] font-semibold text-[var(--color-accent-text)]">
            Close
          </button>
        </div>
        <div className="space-y-4">
          {pets.map((pet) => (
            <div key={pet.id} className="rounded-3xl p-4 border bg-[var(--color-slate-900)] border-[var(--color-slate-700)]">
              <div className="flex items-center gap-3 mb-3">
                <PetAvatar pet={pet} />
                <div className="min-w-0">
                  <p className="text-[15px] font-semibold text-[var(--color-slate-100)]">{pet.name}</p>
                  <p className="text-[11px] text-[var(--color-slate-400)]">{summaryLine(pet)}</p>
                </div>
              </div>
              <DetailRow label="Conditions" value={pet.conditions.join(', ') || 'None recorded'} />
              <DetailRow label="Medications" value={pet.medications.join(', ') || 'None recorded'} />
              <DetailRow
                label="Vaccinations"
                value={pet.vaccinations.map((v) => `${v.name}, next due ${formatShortDate(v.nextDue)}`).join('; ') || 'None recorded'}
              />
              <DetailRow label="Vet practice" value={pet.vetPractice.name || 'Not added'} />
              <p className="text-[10px] mt-3 text-[var(--color-slate-600)]">Profile updated {timeAgo(pet.updatedAt)}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="py-2 border-t border-[var(--color-slate-800)]">
      <p className="text-[10px] uppercase tracking-wide font-semibold text-[var(--color-slate-400)]">{label}</p>
      <p className="text-[12px] mt-0.5 text-[var(--color-slate-100)]">{value}</p>
    </div>
  )
}
