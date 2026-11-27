import { useState, type ReactNode } from 'react'
import { speciesOptions, type SpeciesId } from '../../data/pets'
import { petSexLabels, toIsoDate, type PetProfile, type PetSex } from '../../data/household'
import { AccentBtn, Chip, TextField } from './ClientAtoms'

// The fields this form edits. The caller fills in id, vaccinations, vet practice, image and dates.
export type PetFormValues = Pick<
  PetProfile,
  'name' | 'speciesId' | 'breed' | 'sex' | 'birthDate' | 'weightKg' | 'neutered' | 'microchipped' | 'conditions' | 'medications'
>

type AgeMode = 'date' | 'approx'

function splitList(text: string): string[] {
  return text.split(',').map((item) => item.trim()).filter(Boolean)
}

function birthDateFromAge(years: number, months: number): string {
  const today = new Date()
  return toIsoDate(new Date(today.getFullYear() - years, today.getMonth() - months, today.getDate()))
}

const yesNoOptions: { label: string; value: boolean | undefined }[] = [
  { label: 'Yes', value: true },
  { label: 'No', value: false },
  { label: 'Not sure', value: undefined },
]

export default function PetFormScreen({
  pet,
  onSave,
}: {
  // Absent when adding a new pet
  pet?: PetProfile
  onSave: (values: PetFormValues) => void
}) {
  const [name, setName] = useState(pet?.name ?? '')
  const [speciesId, setSpeciesId] = useState<SpeciesId>(pet?.speciesId ?? 'dog')
  const [breed, setBreed] = useState(pet?.breed ?? '')
  const [sex, setSex] = useState<PetSex>(pet?.sex ?? 'unknown')
  const [ageMode, setAgeMode] = useState<AgeMode>('date')
  const [birthDate, setBirthDate] = useState(pet?.birthDate ?? '')
  const [ageYears, setAgeYears] = useState('')
  const [ageMonths, setAgeMonths] = useState('')
  const [weight, setWeight] = useState(pet?.weightKg ? String(pet.weightKg) : '')
  const [neutered, setNeutered] = useState<boolean | undefined>(pet?.neutered)
  const [microchipped, setMicrochipped] = useState<boolean | undefined>(pet?.microchipped)
  const [conditions, setConditions] = useState(pet?.conditions.join(', ') ?? '')
  const [medications, setMedications] = useState(pet?.medications.join(', ') ?? '')

  const years = Math.max(0, Math.floor(Number(ageYears) || 0))
  const months = Math.max(0, Math.floor(Number(ageMonths) || 0))
  const resolvedBirthDate = ageMode === 'date' ? birthDate : years > 0 || months > 0 ? birthDateFromAge(years, months) : ''
  const weightKg = Number(weight.replace(',', '.'))
  const ready = name.trim().length > 0 && resolvedBirthDate !== ''

  function save() {
    if (!ready) return
    onSave({
      name: name.trim(),
      speciesId,
      breed: breed.trim(),
      sex,
      birthDate: resolvedBirthDate,
      weightKg: weightKg > 0 ? weightKg : undefined,
      neutered,
      microchipped,
      conditions: splitList(conditions),
      medications: splitList(medications),
    })
  }

  return (
    <div className="flex flex-col flex-1 min-h-0 overflow-y-auto overscroll-contain px-6 pb-8 animate-fade-in">
      <div className="pt-2 pb-5">
        <h1 className="text-[var(--color-slate-100)] text-[19px] font-semibold leading-tight">
          {pet ? `Edit ${pet.name}` : 'Add a pet'}
        </h1>
        <p className="text-[12px] mt-1 text-[var(--color-slate-400)]">
          Experts see this when you ask for help, so they don't need to ask again.
        </p>
      </div>

      <div className="space-y-5 mb-6">
        <TextField label="Name" value={name} onChange={setName} required />

        <ChipGroup label="Species">
          {speciesOptions.map((option) => (
            <Chip key={option.id} label={option.label} selected={speciesId === option.id} onClick={() => setSpeciesId(option.id)} />
          ))}
        </ChipGroup>

        <TextField label="Breed" value={breed} onChange={setBreed} placeholder="e.g. Labrador Retriever" />

        <ChipGroup label="Sex">
          {(Object.keys(petSexLabels) as PetSex[]).map((id) => (
            <Chip key={id} label={petSexLabels[id]} selected={sex === id} onClick={() => setSex(id)} />
          ))}
        </ChipGroup>

        <div>
          {ageMode === 'date' ? (
            <TextField label="Date of birth" type="date" value={birthDate} onChange={setBirthDate} required />
          ) : (
            <div>
              <span className="block text-[13px] font-medium mb-2 text-[var(--color-slate-200)]">
                Approximate age<span className="text-[var(--color-slate-400)]"> (required)</span>
              </span>
              <div className="grid grid-cols-2 gap-2">
                <TextField label="Years" type="number" inputMode="numeric" value={ageYears} onChange={setAgeYears} />
                <TextField label="Months" type="number" inputMode="numeric" value={ageMonths} onChange={setAgeMonths} />
              </div>
            </div>
          )}
          <button
            type="button"
            onClick={() => setAgeMode(ageMode === 'date' ? 'approx' : 'date')}
            className="min-h-10 text-[12px] font-semibold text-[var(--color-accent-text)]"
          >
            {ageMode === 'date' ? "Don't know the date? Enter an approximate age" : 'Enter a date of birth instead'}
          </button>
        </div>

        <TextField label="Weight in kg (optional)" type="text" inputMode="decimal" value={weight} onChange={setWeight} placeholder="e.g. 4.5" />

        <ChipGroup label="Neutered">
          {yesNoOptions.map((option) => (
            <Chip key={option.label} label={option.label} selected={neutered === option.value} onClick={() => setNeutered(option.value)} />
          ))}
        </ChipGroup>

        <ChipGroup label="Microchipped">
          {yesNoOptions.map((option) => (
            <Chip key={option.label} label={option.label} selected={microchipped === option.value} onClick={() => setMicrochipped(option.value)} />
          ))}
        </ChipGroup>

        <TextField label="Conditions (separate with commas)" value={conditions} onChange={setConditions} placeholder="e.g. Mild arthritis" />
        <TextField label="Medications (separate with commas)" value={medications} onChange={setMedications} />
      </div>

      <AccentBtn onClick={save} disabled={!ready} className="mt-auto">
        {pet ? 'Save changes' : 'Add pet'}
      </AccentBtn>
    </div>
  )
}

function ChipGroup({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div role="group" aria-label={label}>
      <p className="text-[13px] font-medium mb-2 text-[var(--color-slate-200)]">{label}</p>
      <div className="flex flex-wrap gap-2">{children}</div>
    </div>
  )
}
