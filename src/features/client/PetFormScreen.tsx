import { useRef, useState, type ReactNode } from 'react'
import { breedField, speciesOptions, type SpeciesId } from '../../data/pets'
import { petSexLabels, toIsoDate, type PetProfile, type PetSex } from '../../data/household'
import { AccentBtn, Chip, ChipGroup, SectionLabel, TextField } from './ClientAtoms'

// The fields this form edits. The caller fills in id, vaccinations, avatar colour and dates.
export type PetFormValues = Pick<
  PetProfile,
  | 'name' | 'speciesId' | 'breed' | 'sex' | 'birthDate' | 'weightKg' | 'neutered' | 'microchipped' | 'indoor'
  | 'conditions' | 'medications' | 'allergies' | 'diet' | 'insurer' | 'notes' | 'vetPractice' | 'image' | 'imagePosition'
>

type AgeMode = 'date' | 'approx'

const NOTES_MAX = 300
// Photos are shrunk to this square before saving, so they fit in the browser's storage
const PHOTO_SIZE = 320

function splitList(text: string): string[] {
  return text.split(',').map((item) => item.trim()).filter(Boolean)
}

function birthDateFromAge(years: number, months: number): string {
  const today = new Date()
  return toIsoDate(new Date(today.getFullYear() - years, today.getMonth() - months, today.getDate()))
}

// Centre-crops the photo to a square and shrinks it to a small JPEG data URL
function shrinkPhoto(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      const side = Math.min(img.width, img.height)
      const canvas = document.createElement('canvas')
      canvas.width = PHOTO_SIZE
      canvas.height = PHOTO_SIZE
      const context = canvas.getContext('2d')
      if (!context) {
        URL.revokeObjectURL(url)
        reject(new Error('No canvas'))
        return
      }
      context.drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, PHOTO_SIZE, PHOTO_SIZE)
      URL.revokeObjectURL(url)
      resolve(canvas.toDataURL('image/jpeg', 0.82))
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('Not an image'))
    }
    img.src = url
  })
}

const yesNoOptions: { label: string; value: boolean | undefined }[] = [
  { label: 'Yes', value: true },
  { label: 'No', value: false },
  { label: 'Not sure', value: undefined },
]

const livesOptions: { label: string; value: boolean | undefined }[] = [
  { label: 'Indoors only', value: true },
  { label: 'Goes outside', value: false },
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
  const [image, setImage] = useState(pet?.image ?? '')
  const [imagePosition, setImagePosition] = useState(pet?.imagePosition)
  const [photoError, setPhotoError] = useState(false)
  const fileInput = useRef<HTMLInputElement>(null)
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
  const [indoor, setIndoor] = useState<boolean | undefined>(pet?.indoor)
  const [conditions, setConditions] = useState(pet?.conditions.join(', ') ?? '')
  const [medications, setMedications] = useState(pet?.medications.join(', ') ?? '')
  const [allergies, setAllergies] = useState(pet?.allergies?.join(', ') ?? '')
  const [diet, setDiet] = useState(pet?.diet ?? '')
  const [vetPractice, setVetPractice] = useState(pet?.vetPractice.name ?? '')
  const [insurer, setInsurer] = useState(pet?.insurer ?? '')
  const [notes, setNotes] = useState(pet?.notes ?? '')

  const years = Math.max(0, Math.floor(Number(ageYears) || 0))
  const months = Math.max(0, Math.floor(Number(ageMonths) || 0))
  const resolvedBirthDate = ageMode === 'date' ? birthDate : years > 0 || months > 0 ? birthDateFromAge(years, months) : ''
  const weightKg = Number(weight.replace(',', '.'))
  // Typed dates can get past the input's max, so check here too
  const ready = name.trim().length > 0 && resolvedBirthDate !== '' && resolvedBirthDate <= toIsoDate(new Date())
  const kind = breedField(speciesId)
  const speciesHint = speciesOptions.find((option) => option.id === speciesId)?.hint

  async function choosePhoto(file: File | undefined) {
    if (!file) return
    try {
      setImage(await shrinkPhoto(file))
      // A new photo is already centred, so the old crop no longer applies
      setImagePosition(undefined)
      setPhotoError(false)
    } catch {
      setPhotoError(true)
    }
  }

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
      indoor,
      conditions: splitList(conditions),
      medications: splitList(medications),
      allergies: splitList(allergies),
      diet: diet.trim() || undefined,
      insurer: insurer.trim() || undefined,
      notes: notes.trim() || undefined,
      vetPractice: { name: vetPractice.trim() },
      image,
      imagePosition,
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

      {/* Photo: an empty circle with a plus until one is chosen */}
      <div className="flex flex-col items-center mb-6">
        <button
          type="button"
          onClick={() => fileInput.current?.click()}
          aria-label={image ? 'Change photo' : 'Add a photo'}
          className="relative w-24 h-24 rounded-full flex items-center justify-center border-2 border-dashed border-[var(--color-slate-600)] bg-[var(--color-slate-900)]"
        >
          {image ? (
            <img
              src={image}
              alt=""
              className="w-full h-full rounded-full object-cover"
              style={imagePosition ? { objectPosition: imagePosition } : undefined}
            />
          ) : (
            <svg width="28" height="28" viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <path d="M8 3v10M3 8h10" stroke="var(--color-slate-400)" strokeWidth="1.5" strokeLinecap="round"/>
            </svg>
          )}
          <span
            aria-hidden="true"
            className="absolute bottom-0 right-0 w-8 h-8 rounded-full flex items-center justify-center bg-[var(--color-accent)] border-2 border-[var(--color-ground-base)]"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M4 8h3l2-3h6l2 3h3v11H4z" />
              <circle cx="12" cy="13" r="3.5" />
            </svg>
          </span>
        </button>
        <input
          ref={fileInput}
          type="file"
          accept="image/*"
          className="sr-only"
          tabIndex={-1}
          aria-hidden="true"
          onChange={(e) => {
            void choosePhoto(e.target.files?.[0])
            e.target.value = ''
          }}
        />
        <span className="text-[12px] font-semibold mt-2 text-[var(--color-accent-text)]">{image ? 'Change photo' : 'Add a photo'}</span>
        {image && (
          <button
            type="button"
            onClick={() => {
              setImage('')
              setImagePosition(undefined)
            }}
            className="min-h-10 text-[12px] font-semibold text-[var(--color-slate-400)]"
          >
            Remove photo
          </button>
        )}
        {photoError && (
          <p role="alert" className="text-[12px] mt-1 text-[var(--color-slate-200)]">That file couldn't be used. Try another photo.</p>
        )}
      </div>

      <div className="space-y-5 mb-6">
        <TextField label="Name" value={name} onChange={setName} required />

        <div>
          <ChipGroup label="Species">
            {speciesOptions.map((option) => (
              <Chip key={option.id} label={option.label} selected={speciesId === option.id} onClick={() => setSpeciesId(option.id)} />
            ))}
          </ChipGroup>
          {/* "Small pet" isn't obvious, so say what it covers */}
          {speciesHint && <p className="text-[11px] mt-2 text-[var(--color-slate-400)]">Small pet: {speciesHint.toLowerCase()}</p>}
        </div>

        <TextField label={`${kind.label} (optional)`} value={breed} onChange={setBreed} placeholder={kind.placeholder} />

        <ChipGroup label="Sex">
          {(Object.keys(petSexLabels) as PetSex[]).map((id) => (
            <Chip key={id} label={petSexLabels[id]} selected={sex === id} onClick={() => setSex(id)} />
          ))}
        </ChipGroup>

        <div>
          {ageMode === 'date' ? (
            <TextField label="Date of birth" type="date" value={birthDate} onChange={setBirthDate} max={toIsoDate(new Date())} required />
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
      </div>

      <FormSection title="Health (optional)">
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
        <TextField label="Allergies (separate with commas)" value={allergies} onChange={setAllergies} placeholder="e.g. Chicken, flea bites" />
      </FormSection>

      <FormSection title="More about them (optional)">
        <ChipGroup label="Lives">
          {livesOptions.map((option) => (
            <Chip key={option.label} label={option.label} selected={indoor === option.value} onClick={() => setIndoor(option.value)} />
          ))}
        </ChipGroup>
        <TextField label="Food" value={diet} onChange={setDiet} placeholder="e.g. Dry senior food, twice a day" />
        <TextField label="Vet practice" value={vetPractice} onChange={setVetPractice} />
        <TextField label="Pet insurance" value={insurer} onChange={setInsurer} placeholder="Insurer's name, or leave blank" />
        <label className="block">
          <span className="flex items-baseline justify-between mb-2">
            <span className="text-[13px] font-medium text-[var(--color-slate-200)]">Anything else experts should know</span>
            <span className="text-[11px] text-[var(--color-slate-600)]">{notes.length}/{NOTES_MAX}</span>
          </span>
          <textarea
            value={notes}
            maxLength={NOTES_MAX}
            rows={3}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="e.g. Nervous with strangers, rescued at 2"
            className="w-full rounded-2xl px-4 py-3 text-[14px] leading-[1.6] resize-none text-[var(--color-slate-100)] outline-none border border-[var(--color-slate-700)] bg-[var(--color-slate-900)] focus:border-[var(--color-accent)] transition-colors"
          />
        </label>
      </FormSection>

      <AccentBtn onClick={save} disabled={!ready} className="mt-auto">
        {pet ? 'Save changes' : 'Add pet'}
      </AccentBtn>
    </div>
  )
}

function FormSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mb-6 pt-5 border-t border-[var(--color-slate-800)]">
      <SectionLabel className="mb-4">{title}</SectionLabel>
      <div className="space-y-5">{children}</div>
    </section>
  )
}
