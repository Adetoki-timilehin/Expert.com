import type { SpeciesId } from './pets'
import type { ExpertTierId } from './tiers'

// The client's household: the owner, their pets, care reminders and past consultations.
// Every seeded date is worked out from today when the data is first stored, so the demo
// never shows dates that have gone stale.

// ─── Dates ────────────────────────────────────────────────────────────────────

// Calendar dates are stored as local 'YYYY-MM-DD' so they don't shift with time zones.
export function toIsoDate(date: Date): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export function parseIsoDate(iso: string): Date {
  const [y, m, d] = iso.slice(0, 10).split('-').map(Number)
  return new Date(y, (m || 1) - 1, d || 1)
}

function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate())
}

function addDays(date: Date, days: number): Date {
  const next = startOfDay(date)
  next.setDate(next.getDate() + days)
  return next
}

// Clamps to the end of the month, so 31 Jan + 1 month is 28/29 Feb rather than early March.
function addMonths(date: Date, months: number): Date {
  const target = new Date(date.getFullYear(), date.getMonth() + months, 1)
  const lastDay = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate()
  target.setDate(Math.min(date.getDate(), lastDay))
  return target
}

function daysBetween(from: Date, to: Date): number {
  return Math.round((startOfDay(to).getTime() - startOfDay(from).getTime()) / 86_400_000)
}

// Today plus a number of days, as a calendar date
export function isoDateFromToday(days: number, today = new Date()): string {
  return toIsoDate(addDays(today, days))
}

export function daysUntil(iso: string, today = new Date()): number {
  return daysBetween(today, parseIsoDate(iso))
}

// "27 Feb", or "27 Feb 2027" when it isn't this year
export function formatShortDate(iso: string, today = new Date()): string {
  const date = parseIsoDate(iso)
  return date.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    ...(date.getFullYear() !== today.getFullYear() ? { year: 'numeric' } : {}),
  })
}

function plural(count: number, word: string): string {
  return `${count} ${word}${count === 1 ? '' : 's'}`
}

// "3 months ago", for "Profile updated 3 months ago"
export function timeAgo(iso: string, today = new Date()): string {
  const days = daysBetween(new Date(iso), today)
  if (days <= 0) return 'today'
  if (days === 1) return 'yesterday'
  if (days < 14) return `${days} days ago`
  if (days < 60) return `${plural(Math.round(days / 7), 'week')} ago`
  if (days < 365) return `${plural(Math.round(days / 30.4), 'month')} ago`
  return `${plural(Math.floor(days / 365), 'year')} ago`
}

// ─── Owner ────────────────────────────────────────────────────────────────────

export const owner = {
  firstName: 'Alex',
  lastName: 'Morgan',
  // Placeholder only; the demo takes no payment details
  paymentCard: 'Visa •••• 4242',
}

// ─── Pets ─────────────────────────────────────────────────────────────────────

export type PetSex = 'female' | 'male' | 'unknown'

export type Vaccination = { name: string; lastGiven: string; nextDue: string }

export type PetProfile = {
  id: string
  name: string
  speciesId: SpeciesId
  breed: string
  sex: PetSex
  birthDate: string
  weightKg?: number
  neutered?: boolean
  microchipped?: boolean
  indoor?: boolean
  conditions: string[]
  medications: string[]
  // Added 2 Dec 2026; optional so older saved pets still load
  allergies?: string[]
  diet?: string
  insurer?: string
  // Anything else the owner wants experts to know
  notes?: string
  vaccinations: Vaccination[]
  vetPractice: { name: string }
  // Photo URL; empty shows initials (PetAvatar also falls back if the photo fails to load)
  image: string
  // CSS object-position for the photo, when the default centre crop misses the face
  imagePosition?: string
  // Index into the avatar palette, fixed when the pet is added so colours don't shuffle
  avatarTone: number
  updatedAt: string
}

export const petSexLabels: Record<PetSex, string> = { female: 'Female', male: 'Male', unknown: 'Not sure' }

// Fictional practice, used for both seeded pets
const SEED_VET_PRACTICE = 'Elmfield Veterinary Practice'

// Unsplash photos for the seeded pets (Unsplash License)
const SEED_PHOTOS: Record<string, Pick<PetProfile, 'image' | 'imagePosition'>> = {
  bella: { image: 'https://images.unsplash.com/photo-1594752221796-0bcad628adba?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=600' },
  milo: { image: 'https://images.unsplash.com/photo-1771100515682-7cb724712ac9?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=600', imagePosition: 'center 30%' },
}

function seedPets(today = new Date()): PetProfile[] {
  return [
    {
      id: 'bella',
      name: 'Bella',
      speciesId: 'dog',
      breed: 'Labrador Retriever (yellow)',
      sex: 'female',
      birthDate: toIsoDate(addMonths(today, -(9 * 12 + 2))),
      weightKg: 32,
      neutered: true,
      microchipped: true,
      conditions: ['Mild arthritis'],
      medications: [],
      vaccinations: [
        { name: 'Annual booster', lastGiven: toIsoDate(addDays(today, -344)), nextDue: toIsoDate(addDays(today, 21)) },
      ],
      vetPractice: { name: SEED_VET_PRACTICE },
      ...SEED_PHOTOS.bella,
      avatarTone: 0,
      updatedAt: addMonths(today, -3).toISOString(),
    },
    {
      id: 'milo',
      name: 'Milo',
      speciesId: 'cat',
      breed: 'Domestic shorthair',
      sex: 'male',
      birthDate: toIsoDate(addMonths(today, -(2 * 12 + 1))),
      weightKg: 4.5,
      neutered: true,
      microchipped: true,
      indoor: true,
      conditions: [],
      medications: [],
      vaccinations: [
        { name: 'Annual vaccinations', lastGiven: toIsoDate(addDays(today, -355)), nextDue: toIsoDate(addDays(today, 10)) },
      ],
      vetPractice: { name: SEED_VET_PRACTICE },
      ...SEED_PHOTOS.milo,
      avatarTone: 1,
      updatedAt: addDays(today, -20).toISOString(),
    },
  ]
}

// "9 years", "1 year", "5 months", "10 weeks"
export function petAge(pet: Pick<PetProfile, 'birthDate'>, today = new Date()): string {
  const birth = parseIsoDate(pet.birthDate)
  let months = (today.getFullYear() - birth.getFullYear()) * 12 + (today.getMonth() - birth.getMonth())
  if (today.getDate() < birth.getDate()) months -= 1
  if (months < 3) return plural(Math.max(0, Math.floor(daysBetween(birth, today) / 7)), 'week')
  if (months < 12) return plural(months, 'month')
  return plural(Math.floor(months / 12), 'year')
}

export function petInitials(pet: Pick<PetProfile, 'name'>): string {
  return pet.name.trim().split(/\s+/).map((word) => word[0] ?? '').join('').slice(0, 2).toUpperCase() || '?'
}

// ─── Reminders ────────────────────────────────────────────────────────────────

export type ReminderType = 'vaccination' | 'flea-tick' | 'worming' | 'medication' | 'check-up' | 'other'

export type ReminderRepeat = 'none' | 'weekly' | 'every-4-weeks' | 'monthly' | 'every-3-months' | 'yearly'

export type Reminder = {
  id: string
  petId: string
  type: ReminderType
  title: string
  dueDate: string
  repeat: ReminderRepeat
  done?: boolean
  // When it was marked done (ISO date). A repeating reminder leaves a done copy behind.
  doneAt?: string
}

export const reminderTypes: { id: ReminderType; label: string; defaultTitle: string }[] = [
  { id: 'vaccination', label: 'Vaccination', defaultTitle: 'Vaccination' },
  { id: 'flea-tick', label: 'Flea & tick', defaultTitle: 'Flea & tick treatment' },
  { id: 'worming', label: 'Worming', defaultTitle: 'Worming treatment' },
  { id: 'medication', label: 'Medication', defaultTitle: 'Medication' },
  { id: 'check-up', label: 'Check-up', defaultTitle: 'Vet check-up' },
  { id: 'other', label: 'Other', defaultTitle: '' },
]

export const repeatOptions: { id: ReminderRepeat; label: string }[] = [
  { id: 'none', label: "Doesn't repeat" },
  { id: 'weekly', label: 'Weekly' },
  { id: 'every-4-weeks', label: 'Every 4 weeks' },
  { id: 'monthly', label: 'Monthly' },
  { id: 'every-3-months', label: 'Every 3 months' },
  { id: 'yearly', label: 'Yearly' },
]

export function reminderTypeLabel(type: ReminderType): string {
  return reminderTypes.find((t) => t.id === type)?.label ?? 'Other'
}

export function repeatLabel(repeat: ReminderRepeat): string {
  return repeatOptions.find((r) => r.id === repeat)?.label ?? ''
}

function seedReminders(today = new Date()): Reminder[] {
  return [
    { id: 'r-milo-worming', petId: 'milo', type: 'worming', title: 'Worming treatment', dueDate: toIsoDate(addDays(today, -1)), repeat: 'every-3-months' },
    { id: 'r-bella-flea', petId: 'bella', type: 'flea-tick', title: 'Flea & tick treatment', dueDate: toIsoDate(addDays(today, 2)), repeat: 'monthly' },
    { id: 'r-bella-booster', petId: 'bella', type: 'vaccination', title: 'Annual booster', dueDate: toIsoDate(addDays(today, 21)), repeat: 'yearly' },
    { id: 'r-milo-checkup', petId: 'milo', type: 'check-up', title: 'Annual check-up & vaccinations', dueDate: toIsoDate(addDays(today, 10)), repeat: 'yearly' },
    // Suggested by the two seeded past consultations, and added
    { id: 'r-milo-litter', petId: 'milo', type: 'other', title: "Replace Milo's litter", dueDate: toIsoDate(addDays(today, 3)), repeat: 'weekly' },
    { id: 'r-bella-weigh', petId: 'bella', type: 'other', title: 'Weigh Bella', dueDate: toIsoDate(addDays(today, 12)), repeat: 'every-4-weeks' },
  ]
}

export function sortByDue(reminders: Reminder[]): Reminder[] {
  return [...reminders].sort((a, b) => a.dueDate.localeCompare(b.dueDate))
}

export function isOverdue(reminder: Reminder, today = new Date()): boolean {
  return !reminder.done && daysUntil(reminder.dueDate, today) < 0
}

function spanLabel(days: number): string {
  if (days < 14) return plural(days, 'day')
  if (days < 60) return plural(Math.round(days / 7), 'week')
  return plural(Math.round(days / 30.4), 'month')
}

// "Overdue by 1 day", "Due today", "Due tomorrow", "Due in 2 days", "Due in 3 weeks"
export function dueLabel(reminder: Reminder, today = new Date()): string {
  const days = daysUntil(reminder.dueDate, today)
  if (days < 0) return `Overdue by ${spanLabel(-days)}`
  if (days === 0) return 'Due today'
  if (days === 1) return 'Due tomorrow'
  return `Due in ${spanLabel(days)}`
}

// The next due date when a repeating reminder is marked done. It counts from the due date
// when done on time or early (keeps the schedule), and from today when done late.
export function nextDueDate(reminder: Reminder, today = new Date()): string {
  const due = parseIsoDate(reminder.dueDate)
  const base = due.getTime() < startOfDay(today).getTime() ? startOfDay(today) : due
  if (reminder.repeat === 'weekly') return toIsoDate(addDays(base, 7))
  if (reminder.repeat === 'every-4-weeks') return toIsoDate(addDays(base, 28))
  const months: Record<'none' | 'monthly' | 'every-3-months' | 'yearly', number> = { none: 0, monthly: 1, 'every-3-months': 3, yearly: 12 }
  return toIsoDate(addMonths(base, months[reminder.repeat]))
}

// The done copy a repeating reminder leaves behind when it rolls forward
export function doneCopy(reminder: Reminder, today = new Date()): Reminder {
  return { ...reminder, id: `${reminder.id}-done-${Date.now()}`, repeat: 'none', done: true, doneAt: toIsoDate(today) }
}

// ─── Past consultations ───────────────────────────────────────────────────────

// A reminder the expert suggests at the end of a consultation. The owner chooses whether to add it.
export type SuggestedReminder = {
  id: string
  petId: string
  type: ReminderType
  title: string
  // Due this many days after it's added
  inDays: number
  repeat: ReminderRepeat
}

export function reminderFromSuggestion(suggestion: SuggestedReminder, today = new Date()): Omit<Reminder, 'id'> {
  return {
    petId: suggestion.petId,
    type: suggestion.type,
    title: suggestion.title,
    dueDate: toIsoDate(addDays(today, suggestion.inDays)),
    repeat: suggestion.repeat,
  }
}

export type PastConsultation = {
  id: string
  petIds: string[]
  title: string
  date: string
  expertName: string
  tierId: ExpertTierId
  format: 'chat' | 'call'
  summary: string
  nextSteps: string[]
  // Pages the written outcome is based on (seeded consultations only)
  sources?: { label: string; url: string }[]
  // A booked call that was cancelled; absent for consultations that took place
  status?: 'cancelled-refunded' | 'cancelled'
  // Amount refunded, for 'cancelled-refunded'
  refund?: number
  suggestedReminders?: SuggestedReminder[]
  // Ids of suggestions already added to reminders
  addedSuggestionIds?: string[]
}

export function consultationStatusLabel(consultation: PastConsultation): string | null {
  if (consultation.status === 'cancelled-refunded') return 'Cancelled · Refunded'
  if (consultation.status === 'cancelled') return 'Cancelled'
  return null
}

// Sourced, scripted content (checked 27 Nov 2026). Wording is kept as written; don't paraphrase it.
function seedPastConsultations(today = new Date()): PastConsultation[] {
  return [
    {
      id: 'consult-milo-litter',
      petIds: ['milo'],
      title: 'Milo going outside his litter tray',
      date: toIsoDate(addDays(today, -21)),
      expertName: 'Dr Sarah Okafor',
      tierId: 'verified-professional',
      format: 'chat',
      summary: "Sarah went through Milo's tray set-up and explained that a cat regularly toileting outside the tray may have a health problem, such as a urinary issue, so he should see your vet even though he seems well. She also covered how stress and tray set-up can play a part, and which signs would make it an emergency in a male cat.",
      nextSteps: [
        'Book a vet appointment for Milo and take a urine sample if you can',
        'Call your vet straight away if he strains or passes little or no urine, or seems in pain',
        'Give him at least two trays in quiet spots, spot-clean daily and replace the litter weekly, with unscented litter',
        "Clean accidents with a biological or enzyme cleaner, and don't tell him off",
      ],
      sources: [
        { label: 'RSPCA: Litter trays', url: 'https://www.rspca.org.uk/adviceandwelfare/pets/cats/environment/litter' },
        { label: 'PDSA: Urine problems in cats', url: 'https://www.pdsa.org.uk/pet-help-and-advice/pet-health-hub/symptoms/urine-problems-in-cats' },
        { label: 'Cats Protection: Urinary problems', url: 'https://cats.org.uk/help-and-advice/health/urinary-problems' },
      ],
      suggestedReminders: [
        { id: 's-milo-litter', petId: 'milo', type: 'other', title: "Replace Milo's litter", inDays: 3, repeat: 'weekly' },
        { id: 's-milo-vet', petId: 'milo', type: 'check-up', title: 'Vet appointment for Milo', inDays: 2, repeat: 'none' },
      ],
      addedSuggestionIds: ['s-milo-litter'],
    },
    {
      id: 'consult-bella-weight',
      petIds: ['bella'],
      title: "Bella's food and weight",
      date: toIsoDate(addMonths(today, -2)),
      expertName: 'Natalie Chen',
      tierId: 'academy-expert',
      format: 'chat',
      summary: "Natalie talked through Bella's meals and treats now that her arthritis has slowed her down. She explained that keeping Bella slim takes pressure off her joints, showed how to check her shape by feeling her ribs and looking for a waist, and suggested asking the vet practice about a weight plan.",
      nextSteps: [
        "Measure Bella's food carefully each day and cut back on treats",
        'Check her shape: ribs easy to feel with a light touch, and a visible waist from above and the side',
        'Ask your vet practice about a weight clinic and whether a weight-reduction food would suit her',
        'Keep to regular short walks each day, unless your vet advises otherwise',
      ],
      sources: [
        { label: 'PDSA: Obesity in dogs', url: 'https://pdsa.org.uk/pet-help-and-advice/pet-health-hub/conditions/obesity-in-dogs' },
        { label: 'PDSA: Arthritis in dogs', url: 'https://www.pdsa.org.uk/pet-help-and-advice/pet-health-hub/conditions/arthritis-in-dogs' },
      ],
      suggestedReminders: [
        { id: 's-bella-weigh', petId: 'bella', type: 'other', title: 'Weigh Bella', inDays: 12, repeat: 'every-4-weeks' },
        { id: 's-bella-clinic', petId: 'bella', type: 'check-up', title: 'Ask the vet about a weight clinic', inDays: 7, repeat: 'none' },
      ],
      addedSuggestionIds: ['s-bella-weigh'],
    },
  ]
}

// ─── Storage ──────────────────────────────────────────────────────────────────

// Bump when the seed data changes, so testers with older saved state get the new seeds
export const CLIENT_SEED_VERSION = '3'
const SEED_VERSION_KEY = 'specialist.client.seedVersion'

// Clears everything the client demo saves (its keys, and the flow's completion flag), and
// nothing from the expert demo, the Academy, the role choice or captured feedback.
// The seeds are written again on the next load.
export function resetClientDemo() {
  Object.keys(localStorage)
    .filter((key) => key.startsWith('specialist.client.') || key === 'specialist.consultation.status')
    .forEach((key) => localStorage.removeItem(key))
}

// Call before reading any client state
export function ensureClientSeedVersion() {
  if (localStorage.getItem(SEED_VERSION_KEY) === CLIENT_SEED_VERSION) return
  resetClientDemo()
  localStorage.setItem(SEED_VERSION_KEY, CLIENT_SEED_VERSION)
}

// Testing preset: a household with only Bella, to show the app without the pet switcher
export function seedOnePetDemo() {
  resetClientDemo()
  localStorage.setItem(STORAGE_KEYS.pets, JSON.stringify(seedPets().filter((pet) => pet.id === 'bella')))
  localStorage.setItem(STORAGE_KEYS.reminders, JSON.stringify(seedReminders().filter((r) => r.petId === 'bella')))
  localStorage.setItem(STORAGE_KEYS.consultations, JSON.stringify(seedPastConsultations().filter((c) => c.petIds.includes('bella'))))
  localStorage.setItem(SEED_VERSION_KEY, CLIENT_SEED_VERSION)
}

const STORAGE_KEYS = {
  favourites: 'specialist.client.favourites',
  ownerPhoto: 'specialist.client.ownerPhoto',
  pets: 'specialist.client.pets',
  activePet: 'specialist.client.activePet',
  reminders: 'specialist.client.reminders',
  tab: 'specialist.client.tab',
  consultations: 'specialist.client.consultations',
} as const

// Seeds the key when it's absent; falls back to the seed (without overwriting) when it's malformed.
function loadList<T>(key: string, seed: () => T[], isValid: (item: unknown) => item is T): T[] {
  try {
    const raw = localStorage.getItem(key)
    if (raw === null) {
      const seeded = seed()
      localStorage.setItem(key, JSON.stringify(seeded))
      return seeded
    }
    const parsed: unknown = JSON.parse(raw)
    if (Array.isArray(parsed)) return parsed.filter(isValid)
  } catch {
    // fall through to the seed
  }
  return seed()
}

function isPet(item: unknown): item is PetProfile {
  const pet = item as PetProfile
  return Boolean(pet) && typeof pet.id === 'string' && typeof pet.name === 'string' && typeof pet.birthDate === 'string'
    && Array.isArray(pet.conditions) && Array.isArray(pet.medications) && Array.isArray(pet.vaccinations)
}

function isReminder(item: unknown): item is Reminder {
  const reminder = item as Reminder
  return Boolean(reminder) && typeof reminder.id === 'string' && typeof reminder.petId === 'string'
    && typeof reminder.title === 'string' && typeof reminder.dueDate === 'string'
}

export function loadPets(): PetProfile[] {
  // Pets saved before photos existed: give the two seeded pets their photo
  return loadList(STORAGE_KEYS.pets, seedPets, isPet).map((pet) =>
    !pet.image && SEED_PHOTOS[pet.id] ? { ...pet, ...SEED_PHOTOS[pet.id] } : pet,
  )
}

export function savePets(pets: PetProfile[]) {
  localStorage.setItem(STORAGE_KEYS.pets, JSON.stringify(pets))
}

export function loadReminders(): Reminder[] {
  return loadList(STORAGE_KEYS.reminders, seedReminders, isReminder)
}

export function saveReminders(reminders: Reminder[]) {
  localStorage.setItem(STORAGE_KEYS.reminders, JSON.stringify(reminders))
}

function isConsultation(item: unknown): item is PastConsultation {
  const consultation = item as PastConsultation
  return Boolean(consultation) && typeof consultation.id === 'string' && Array.isArray(consultation.petIds)
    && typeof consultation.title === 'string' && typeof consultation.date === 'string' && Array.isArray(consultation.nextSteps)
}

// Stored newest first: new consultations are added at the front
export function loadConsultations(): PastConsultation[] {
  return loadList(STORAGE_KEYS.consultations, seedPastConsultations, isConsultation)
}

export function saveConsultations(consultations: PastConsultation[]) {
  localStorage.setItem(STORAGE_KEYS.consultations, JSON.stringify(consultations))
}

// 'all' or a pet id
export type ActivePet = 'all' | string

export function loadActivePet(): ActivePet {
  return localStorage.getItem(STORAGE_KEYS.activePet) || 'all'
}

export function saveActivePet(activePet: ActivePet) {
  localStorage.setItem(STORAGE_KEYS.activePet, activePet)
}

export function loadTab<T extends string>(allowed: readonly T[], fallback: T): T {
  const saved = localStorage.getItem(STORAGE_KEYS.tab) as T | null
  return saved && allowed.includes(saved) ? saved : fallback
}

export function saveTab(tab: string) {
  localStorage.setItem(STORAGE_KEYS.tab, tab)
}

// ─── Favourite experts and the owner's photo ──────────────────────────────────

// Expert names. Favourites are offered the owner's requests first, within the chosen level.
export function loadFavourites(): string[] {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(STORAGE_KEYS.favourites) ?? '[]')
    return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === 'string') : []
  } catch {
    return []
  }
}

export function saveFavourites(names: string[]) {
  localStorage.setItem(STORAGE_KEYS.favourites, JSON.stringify(names))
}

// A small JPEG data URL, or '' for initials
export function loadOwnerPhoto(): string {
  return localStorage.getItem(STORAGE_KEYS.ownerPhoto) ?? ''
}

export function saveOwnerPhoto(photo: string) {
  if (photo) localStorage.setItem(STORAGE_KEYS.ownerPhoto, photo)
  else localStorage.removeItem(STORAGE_KEYS.ownerPhoto)
}
