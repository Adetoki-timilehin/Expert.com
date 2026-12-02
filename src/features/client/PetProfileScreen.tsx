import { type ReactNode } from 'react'
import { breedField, speciesOptions } from '../../data/pets'
import { formatShortDate, petAge, petSexLabels, timeAgo, type PetProfile } from '../../data/household'
import { SectionLabel } from './ClientAtoms'
import PetAvatar from './PetAvatar'

function yesNo(value: boolean | undefined): string {
  return value === undefined ? 'Not sure' : value ? 'Yes' : 'No'
}

export default function PetProfileScreen({ pet, onEdit }: { pet: PetProfile; onEdit: () => void }) {
  const species = speciesOptions.find((s) => s.id === pet.speciesId)?.label ?? 'Pet'
  const details: { label: string; value: string }[] = [
    { label: 'Species', value: species },
    { label: breedField(pet.speciesId).label.replace('?', ''), value: pet.breed || 'Not added' },
    { label: 'Sex', value: petSexLabels[pet.sex] },
    { label: 'Age', value: `${petAge(pet)} (born ${formatShortDate(pet.birthDate)})` },
    { label: 'Weight', value: pet.weightKg ? `${pet.weightKg} kg` : 'Not added' },
    { label: 'Neutered', value: yesNo(pet.neutered) },
    { label: 'Microchipped', value: yesNo(pet.microchipped) },
    ...(pet.indoor !== undefined ? [{ label: 'Lives', value: pet.indoor ? 'Indoors only' : 'Goes outside' }] : []),
  ]

  return (
    <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-5 pb-28 animate-fade-in">
      <div className="flex items-center gap-4 pt-2 pb-5">
        <PetAvatar pet={pet} size="lg" decorative />
        <div className="min-w-0 flex-1">
          <h1 className="font-display text-[26px] leading-tight text-[var(--color-slate-100)]">{pet.name}</h1>
          <p className="text-[12px] text-[var(--color-slate-400)]">Profile updated {timeAgo(pet.updatedAt)}</p>
        </div>
        <button
          type="button"
          onClick={onEdit}
          className="min-h-10 px-4 rounded-xl border text-[12px] font-semibold flex-shrink-0 bg-[var(--color-slate-900)] border-[var(--color-slate-700)] text-[var(--color-slate-200)]"
        >
          Edit
        </button>
      </div>

      <Card label="Details">
        <div className="divide-y divide-[var(--color-slate-800)]">
          {details.map((row) => (
            <div key={row.label} className="flex items-start justify-between gap-4 py-2.5">
              <span className="text-[12px] text-[var(--color-slate-400)]">{row.label}</span>
              <span className="text-[12px] font-semibold text-right text-[var(--color-slate-100)]">{row.value}</span>
            </div>
          ))}
        </div>
      </Card>

      <Card label="Health">
        <ListBlock title="Conditions" items={pet.conditions} empty="None recorded" />
        <ListBlock title="Medications" items={pet.medications} empty="None recorded" />
        <ListBlock title="Allergies" items={pet.allergies ?? []} empty="None recorded" />
      </Card>

      {(pet.diet || pet.insurer || pet.notes) && (
        <Card label="More about them">
          <div className="divide-y divide-[var(--color-slate-800)]">
            {[
              { label: 'Food', value: pet.diet },
              { label: 'Insurance', value: pet.insurer },
              { label: 'Notes', value: pet.notes },
            ]
              .filter((row) => row.value)
              .map((row) => (
                <div key={row.label} className="py-2.5">
                  <p className="text-[11px] text-[var(--color-slate-400)]">{row.label}</p>
                  <p className="text-[13px] mt-0.5 text-[var(--color-slate-100)]">{row.value}</p>
                </div>
              ))}
          </div>
        </Card>
      )}

      <Card label="Vaccinations">
        {pet.vaccinations.length === 0 ? (
          <p className="py-2.5 text-[12px] text-[var(--color-slate-400)]">None recorded</p>
        ) : (
          <div className="divide-y divide-[var(--color-slate-800)]">
            {pet.vaccinations.map((vaccination) => (
              <div key={vaccination.name} className="py-2.5">
                <p className="text-[13px] font-semibold text-[var(--color-slate-100)]">{vaccination.name}</p>
                <p className="text-[11px] mt-0.5 text-[var(--color-slate-400)]">
                  Last given {formatShortDate(vaccination.lastGiven)} · Next due {formatShortDate(vaccination.nextDue)}
                </p>
              </div>
            ))}
          </div>
        )}
      </Card>

      <Card label="Vet practice">
        <p className="py-2.5 text-[13px] font-semibold text-[var(--color-slate-100)]">
          {pet.vetPractice.name || 'Not added'}
        </p>
      </Card>
    </div>
  )
}

function Card({ label, children }: { label: string; children: ReactNode }) {
  return (
    <section className="mb-4">
      <SectionLabel className="mb-2">{label}</SectionLabel>
      <div className="rounded-3xl px-4 py-1.5 border bg-[var(--color-slate-900)] border-[var(--color-slate-700)]">
        {children}
      </div>
    </section>
  )
}

function ListBlock({ title, items, empty }: { title: string; items: string[]; empty: string }) {
  return (
    <div className="py-2.5 border-b last:border-b-0 border-[var(--color-slate-800)]">
      <p className="text-[12px] text-[var(--color-slate-400)] mb-1">{title}</p>
      {items.length === 0 ? (
        <p className="text-[12px] text-[var(--color-slate-200)]">{empty}</p>
      ) : (
        <ul className="space-y-0.5">
          {items.map((item) => (
            <li key={item} className="text-[13px] font-semibold text-[var(--color-slate-100)]">{item}</li>
          ))}
        </ul>
      )}
    </div>
  )
}
