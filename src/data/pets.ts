import type { WeeklyHours } from './availability'
import { tiers, type ExpertTierId, type TierDefinition } from './tiers'

// Peasy is an app for pet help only. This module holds everything that is specific to that:
// the tags a client picks, which expert levels may answer what, and the demo experts.

// ─── Tags ─────────────────────────────────────────────────────────────────────

export type SpeciesId = 'dog' | 'cat' | 'rabbit' | 'small-pet' | 'bird' | 'reptile' | 'other'

export const speciesOptions: { id: SpeciesId; label: string; noun: string; hint?: string }[] = [
  { id: 'dog', label: 'Dog', noun: 'dog' },
  { id: 'cat', label: 'Cat', noun: 'cat' },
  { id: 'rabbit', label: 'Rabbit', noun: 'rabbit' },
  { id: 'small-pet', label: 'Small pet', noun: 'small pet', hint: 'Guinea pig, hamster, rat, mouse, gerbil, chinchilla…' },
  { id: 'bird', label: 'Bird', noun: 'bird' },
  { id: 'reptile', label: 'Reptile', noun: 'reptile' },
  { id: 'other', label: 'Other', noun: 'pet' },
]

// Breed matters for dogs, cats and rabbits. For other pets the useful question is what kind of
// animal it is (a guinea pig and a hamster are both "small pets").
export function breedField(speciesId: SpeciesId): { label: string; placeholder: string } {
  const fields: Record<SpeciesId, { label: string; placeholder: string }> = {
    dog: { label: 'Breed', placeholder: 'e.g. Labrador Retriever, or a cross' },
    cat: { label: 'Breed', placeholder: 'e.g. Domestic shorthair' },
    rabbit: { label: 'Breed', placeholder: 'e.g. Mini Lop' },
    'small-pet': { label: 'What kind?', placeholder: 'e.g. Guinea pig, hamster, rat' },
    bird: { label: 'What kind?', placeholder: 'e.g. Budgie, cockatiel' },
    reptile: { label: 'What kind?', placeholder: 'e.g. Leopard gecko, corn snake' },
    other: { label: 'What kind of animal?', placeholder: 'e.g. Ferret, tortoise' },
  }
  return fields[speciesId]
}

export type TopicId =
  | 'health'
  | 'behaviour'
  | 'feeding'
  | 'training'
  | 'vet-advice'
  | 'older-pet'
  | 'new-pet'
  | 'other'

const allTiers: ExpertTierId[] = ['supervised-candidate', 'academy-expert', 'verified-professional', 'senior-verified-professional']
const registeredOnly: ExpertTierId[] = ['verified-professional', 'senior-verified-professional']

export type PetTopic = {
  id: TopicId
  label: string
  // Which expert levels may answer this topic. Anything about health goes to experts with external
  // credentials (for vets, RCVS registration); Academy levels only handle everyday-care topics.
  eligible: ExpertTierId[]
  recommended: ExpertTierId
}

export const topicOptions: PetTopic[] = [
  { id: 'health', label: 'Illness or injury', eligible: registeredOnly, recommended: 'verified-professional' },
  { id: 'vet-advice', label: "Understanding my vet's advice", eligible: registeredOnly, recommended: 'senior-verified-professional' },
  { id: 'older-pet', label: 'Older pet', eligible: registeredOnly, recommended: 'senior-verified-professional' },
  { id: 'behaviour', label: 'Behaviour', eligible: ['academy-expert', ...registeredOnly], recommended: 'verified-professional' },
  { id: 'feeding', label: 'Food and weight', eligible: allTiers, recommended: 'academy-expert' },
  { id: 'training', label: 'Training', eligible: allTiers, recommended: 'academy-expert' },
  { id: 'new-pet', label: 'New pet', eligible: allTiers, recommended: 'academy-expert' },
  { id: 'other', label: 'Something else', eligible: registeredOnly, recommended: 'verified-professional' },
]

const tierRank: Record<ExpertTierId, number> = {
  'supervised-candidate': 0,
  'academy-expert': 1,
  'verified-professional': 2,
  'senior-verified-professional': 3,
}

function topicsFor(topicIds: TopicId[]): PetTopic[] {
  return topicOptions.filter((topic) => topicIds.includes(topic.id))
}

// Only tiers that every selected topic allows. With nothing selected, fall back to the safe set.
export function eligibleTiersFor(topicIds: TopicId[]): TierDefinition[] {
  const selected = topicsFor(topicIds)
  if (selected.length === 0) return registeredOnly.map((id) => tiers[id])
  const ids = allTiers.filter((id) => selected.every((topic) => topic.eligible.includes(id)))
  return (ids.length > 0 ? ids : registeredOnly).map((id) => tiers[id])
}

// The most demanding topic decides the recommended level.
export function recommendTierFor(topicIds: TopicId[]): ExpertTierId {
  const eligible = eligibleTiersFor(topicIds).map((tier) => tier.id)
  const selected = topicsFor(topicIds)
  const wanted = selected.reduce<ExpertTierId>(
    (top, topic) => (tierRank[topic.recommended] > tierRank[top] ? topic.recommended : top),
    selected[0]?.recommended ?? 'verified-professional',
  )
  return eligible.includes(wanted) ? wanted : eligible[eligible.length - 1]
}

export function lowestPrice(): number {
  return Math.min(...allTiers.map((id) => tiers[id].price))
}

// ─── Intake follow-ups ("Tell us more") ───────────────────────────────────────

export type IntakeField =
  | { type: 'chips'; id: 'duration' | 'seenVet' | 'age'; question: string; options: string[] }
  | { type: 'attachment'; hint: string }

export const intakeFields: IntakeField[] = [
  { type: 'chips', id: 'duration', question: 'How long has this been going on?', options: ['Just today', 'A few days', 'A few weeks', 'Longer'] },
  { type: 'chips', id: 'seenVet', question: 'Has your pet seen a vet about it?', options: ['Yes', 'No', 'Not yet, but planning to'] },
  { type: 'chips', id: 'age', question: "How old is your pet?", options: ['Under 1', '1 to 7', '8 or older', 'Not sure'] },
  { type: 'attachment', hint: 'Add a photo, short video or notes from your vet' },
]

export const scopeNotice =
  "Guidance only. Your expert can't examine your pet or prescribe medicine through chat, and chat is not a substitute for seeing a vet."

// ─── Emergency ────────────────────────────────────────────────────────────────

export const emergencyCopy = {
  title: 'This sounds urgent',
  body: "If your pet is in danger, don't wait for an online reply. Call your own vet now (practices have an out-of-hours number) or go to your nearest emergency vet. Ringing ahead lets them prepare.",
  examples: 'For example: swallowed something poisonous, collapse, trouble breathing, a seizure, heavy bleeding or a serious injury.',
  source: { label: 'PDSA: emergency care for pets', url: 'https://www.pdsa.org.uk/pet-help-and-advice/looking-after-your-pet/all-pets/emergency-care-for-pets' },
}

// ─── Experts ──────────────────────────────────────────────────────────────────

export type PetExpert = {
  name: string
  firstName: string
  title: string
  credentials: string
  location: string
  rating: string
  reviewCount: string
  image: string
  verificationItems: string[]
  // Regular weekly hours; call times are offered from these (only Verified levels take calls)
  weeklyHours: WeeklyHours
}

// Demo experts per tier, so the person matched always fits the level the client chose.
// "Show me someone else" moves to the next one in the list. An empty image shows initials.
export const expertsByTier: Record<ExpertTierId, PetExpert[]> = {
  'supervised-candidate': [
    {
      name: 'Priya Sharma',
      firstName: 'Priya',
      title: 'Pet care trainee (supervised)',
      credentials: 'Peasy Academy candidate · 4 months',
      location: 'London, UK',
      rating: '4.81',
      reviewCount: '21 reviews',
      image: 'https://images.unsplash.com/photo-1594744803329-e58b31de8bf5?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=1080',
      verificationItems: ['Identity verified', 'Currently in Peasy Academy training', 'Every reply reviewed by a supervisor'],
      // Weekdays 10 to 4
      weeklyHours: { 1: [{ start: 10, end: 16 }], 2: [{ start: 10, end: 16 }], 3: [{ start: 10, end: 16 }], 4: [{ start: 10, end: 16 }], 5: [{ start: 10, end: 16 }] },
    },
    {
      name: 'Jordan Ellis',
      firstName: 'Jordan',
      title: 'Pet care trainee (supervised)',
      credentials: 'Peasy Academy candidate · 6 months',
      location: 'Leeds, UK',
      rating: '4.77',
      reviewCount: '17 reviews',
      image: 'https://images.unsplash.com/photo-1734830268394-6c4a1f165af1?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=1080',
      verificationItems: ['Identity verified', 'Currently in Peasy Academy training', 'Every reply reviewed by a supervisor'],
      // Weekdays 9 to 5
      weeklyHours: { 1: [{ start: 9, end: 17 }], 2: [{ start: 9, end: 17 }], 3: [{ start: 9, end: 17 }], 4: [{ start: 9, end: 17 }], 5: [{ start: 9, end: 17 }] },
    },
  ],
  'academy-expert': [
    {
      name: 'Natalie Chen',
      firstName: 'Natalie',
      title: 'Pet care and puppy training coach',
      credentials: 'Peasy Academy Expert · Pet care pathway',
      location: 'London, UK',
      rating: '4.93',
      reviewCount: '138 reviews',
      image: 'https://images.unsplash.com/photo-1573497019940-1c28c88b4f3e?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=1080',
      verificationItems: ['Identity verified', 'Completed the Peasy Academy pet care pathway', 'Scope limited to everyday care, feeding and training'],
      // Weekdays 9 to 5
      weeklyHours: { 1: [{ start: 9, end: 17 }], 2: [{ start: 9, end: 17 }], 3: [{ start: 9, end: 17 }], 4: [{ start: 9, end: 17 }], 5: [{ start: 9, end: 17 }] },
    },
    {
      name: 'Marcus Reid',
      firstName: 'Marcus',
      title: 'Dog and cat behaviour coach',
      credentials: 'Peasy Academy Expert · Pet care pathway',
      location: 'Leeds, UK',
      rating: '4.91',
      reviewCount: '112 reviews',
      image: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=1080',
      verificationItems: ['Identity verified', 'Completed the Peasy Academy pet care pathway', 'Scope limited to everyday care, feeding and training'],
      // Weekday evenings and Saturday mornings
      weeklyHours: { 1: [{ start: 17, end: 20 }], 2: [{ start: 17, end: 20 }], 3: [{ start: 17, end: 20 }], 4: [{ start: 17, end: 20 }], 6: [{ start: 9, end: 12 }] },
    },
  ],
  'verified-professional': [
    {
      name: 'Dr Sarah Okafor',
      firstName: 'Sarah',
      title: 'Veterinary surgeon',
      credentials: 'RCVS registered · Small animal · 7 yrs',
      location: 'Bristol, UK',
      rating: '4.98',
      reviewCount: '203 reviews',
      image: 'https://images.unsplash.com/photo-1594824476967-48c8b964273f?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=1080',
      verificationItems: ['Identity and RCVS registration checked', 'Professional indemnity reviewed', 'Scope limited to guidance, not diagnosis or prescribing'],
      // Weekdays 9 to 5
      weeklyHours: { 1: [{ start: 9, end: 17 }], 2: [{ start: 9, end: 17 }], 3: [{ start: 9, end: 17 }], 4: [{ start: 9, end: 17 }], 5: [{ start: 9, end: 17 }] },
    },
    {
      name: 'Dr James Whitmore',
      firstName: 'James',
      title: 'Veterinary surgeon',
      credentials: 'RCVS registered · Small animal · 9 yrs',
      location: 'London, UK',
      rating: '4.94',
      reviewCount: '271 reviews',
      image: 'https://images.unsplash.com/photo-1741241290790-0b69e17888da?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwyfHxwcm9mZXNzaW9uYWwlMjBVSyUyMG1hbGUlMjBwbHVtYmVyJTIwcG9ydHJhaXQlMjBoZWFkc2hvdCUyMHRyYWRlc3BlcnNvbnxlbnwxfHx8fDE3OTE4Nzc0Nzd8MA&ixlib=rb-4.1.0&q=80&w=1080',
      verificationItems: ['Identity and RCVS registration checked', 'Professional indemnity reviewed', 'Scope limited to guidance, not diagnosis or prescribing'],
      // Weekday mornings and evenings
      weeklyHours: { 1: [{ start: 9, end: 12 }, { start: 17, end: 20 }], 2: [{ start: 9, end: 12 }, { start: 17, end: 20 }], 3: [{ start: 9, end: 12 }, { start: 17, end: 20 }], 4: [{ start: 9, end: 12 }, { start: 17, end: 20 }] },
    },
  ],
  'senior-verified-professional': [
    {
      name: 'Dr Maya Patel',
      firstName: 'Maya',
      title: 'Veterinary surgeon',
      credentials: 'RCVS registered · Small animal and behaviour · 11 yrs',
      location: 'Manchester, UK',
      rating: '4.96',
      reviewCount: '192 reviews',
      image: 'https://images.unsplash.com/photo-1680001370835-14091dcc05f3?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxwcm9mZXNzaW9uYWwlMjBVSyUyMGZlbWFsZSUyMGRvY3RvciUyMHBvcnRyYWl0JTIwaGVhZHNob3R8ZW58MXx8fHwxNzkxODgyMTQwfDA&ixlib=rb-4.1.0&q=80&w=1080',
      verificationItems: ['Identity and RCVS registration checked', 'Professional indemnity reviewed', 'Experienced with complex and long-running cases'],
      // Tuesday to Friday 9 to 3, and Saturday mornings
      weeklyHours: { 2: [{ start: 9, end: 15 }], 3: [{ start: 9, end: 15 }], 4: [{ start: 9, end: 15 }], 5: [{ start: 9, end: 15 }], 6: [{ start: 9, end: 12 }] },
    },
    {
      name: 'Dr Amir Haddad',
      firstName: 'Amir',
      title: 'Veterinary surgeon',
      credentials: 'RCVS registered · Small animal and exotics · 14 yrs',
      location: 'Glasgow, UK',
      rating: '4.97',
      reviewCount: '240 reviews',
      image: 'https://images.unsplash.com/photo-1729162128021-f37dca3ff30d?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=1080',
      verificationItems: ['Identity and RCVS registration checked', 'Professional indemnity reviewed', 'Experienced with complex and long-running cases'],
      // Monday, Wednesday and Friday 10 to 6, and Saturday mornings
      weeklyHours: { 1: [{ start: 10, end: 18 }], 3: [{ start: 10, end: 18 }], 5: [{ start: 10, end: 18 }], 6: [{ start: 9, end: 13 }] },
    },
  ],
}

// ─── What the client sees for one consultation ────────────────────────────────

export type PetDetails = Partial<Record<'duration' | 'seenVet' | 'age', string>>

// A pet from the owner's profile, as far as the consultation needs it
export type ConsultPet = { id: string; name: string; speciesId: SpeciesId }

export type PetContext = {
  expert: PetExpert & { clientMessage: string; expertMessage: string }
  petLabel: string
  // Short name for the consultation in history, e.g. "Food and weight"
  title: string
  matchReason: string
  includedExpert: string
  matchingNoun: string
  matchingDescription: string
  consultationSummary: string
  nextSteps: string[]
  // One suggested reminder per profile pet, offered when the consultation completes
  followUps: { petId: string; title: string; inDays: number }[]
}

// How each topic reads as a sentence when the first message is written for the owner
const topicSentences: Record<TopicId, string> = {
  health: "I'm worried about an illness or injury.",
  'vet-advice': "I'd like help understanding my vet's advice.",
  'older-pet': "They're getting older and I'd like advice on looking after them.",
  behaviour: "I'm having some trouble with their behaviour.",
  feeding: 'I have questions about their food and weight.',
  training: "I'd like some help training them.",
  'new-pet': "They're new to our home.",
  other: "I have a question and I'm not sure where it fits.",
}

function joinWords(words: string[]): string {
  if (words.length <= 1) return words[0] ?? ''
  return `${words.slice(0, -1).join(', ')} and ${words[words.length - 1]}`
}

export function buildPetContext(input: {
  speciesId: SpeciesId
  topicIds: TopicId[]
  tierId: ExpertTierId
  details: PetDetails
  text: string
  matchIndex?: number
  // Favourite expert names: offered the request first within the chosen level
  favourites?: string[]
  // Profile pets the consultation is about. Empty or absent means "another pet" (species only).
  pets?: ConsultPet[]
}): PetContext {
  const species = speciesOptions.find((s) => s.id === input.speciesId) ?? speciesOptions[0]
  const topicLabels = topicsFor(input.topicIds).map((t) => t.label.toLowerCase())
  const experts = withFavouritesFirst(expertsByTier[input.tierId], input.favourites ?? [])
  const expert = experts[(input.matchIndex ?? 0) % experts.length]
  const tier = tiers[input.tierId]
  const topicPhrase = topicLabels.length > 0 ? joinWords(topicLabels) : 'general care'
  const pets = input.pets ?? []
  const petNames = joinWords(pets.map((pet) => pet.name))
  const topicTitle = topicsFor(input.topicIds).map((t) => t.label).join(', ') || 'General question'
  // Every species involved, for wording; matching still uses input.speciesId (the first pet's)
  const speciesNouns = pets.length > 0
    ? [...new Set(pets.map((pet) => speciesOptions.find((s) => s.id === pet.speciesId)?.noun ?? 'pet'))]
    : [species.noun]
  const speciesPlural = joinWords(speciesNouns.map((noun) => (noun === 'pet' ? 'pets' : `${noun}s`)))

  const ageSentence: Record<string, string> = {
    'Under 1': 'They are under a year old.',
    '1 to 7': 'They are between 1 and 7 years old.',
    '8 or older': 'They are 8 years old or older.',
  }
  const detailBits = [
    input.details.age ? ageSentence[input.details.age] ?? '' : '',
    input.details.duration ? `This has been going on ${input.details.duration.toLowerCase()}.` : '',
    input.details.seenVet === 'Yes' ? 'They have already seen a vet.' : input.details.seenVet === 'No' ? "They haven't seen a vet yet." : '',
  ].filter(Boolean)

  const clientMessage = input.text.trim()
    ? input.text.trim()
    : [
        // Names only: the expert sees the pet profile alongside the chat, so no details are repeated here
        `Hi ${expert.firstName}, I'd like some help with ${pets.length > 0 ? petNames : `my ${species.noun}`}.`,
        ...topicsFor(input.topicIds).map((topic) => topicSentences[topic.id]),
        ...detailBits,
      ].join(' ')

  const expertMessage =
    `Hello, and thanks for the details. I can't examine your ${species.noun} from here, but I can help you make sense of what you're seeing and what to do next.\n\n` +
    `A couple of questions first: has anything changed recently, such as food, routine or surroundings? And is there anything that seems to make it better or worse?`

  return {
    expert: { ...expert, clientMessage, expertMessage },
    petLabel: `${pets.length > 0 ? petNames : species.label} · ${joinWords(topicsFor(input.topicIds).map((t) => t.label))}`,
    // "Bella: Behaviour, Food and weight", "Rabbit: Training"
    title: `${pets.length > 0 ? petNames : species.label}: ${topicTitle}`,
    matchReason: `${expert.firstName} works with ${speciesPlural} and is matched on what you told us: ${topicPhrase}.`,
    includedExpert: `Matched to a ${tier.name}`,
    matchingNoun: 'pet experts',
    matchingDescription: `Matching you with a ${tier.name} who works with ${speciesPlural}.`,
    consultationSummary: `${expert.firstName} went through what you've seen, explained what to keep an eye on and when it should be looked at in person, and suggested questions to take to your own vet.`,
    nextSteps: [
      'Note down when it started, how often it happens and anything that makes it better or worse',
      'Take photos or short videos to show your vet',
      'Book an appointment with your own vet if it continues or gets worse, and call straight away if your pet seems in distress',
    ],
    followUps: pets.map((pet) => ({ petId: pet.id, title: `Check how ${pet.name} is doing`, inDays: 14 })),
  }
}

// An expert and their level, by name (for profiles opened from Community or past consultations)
export function findExpertWithTier(name: string): { expert: PetExpert; tierId: ExpertTierId } | undefined {
  for (const [tierId, experts] of Object.entries(expertsByTier) as [ExpertTierId, PetExpert[]][]) {
    const expert = experts.find((e) => e.name === name)
    if (expert) return { expert, tierId }
  }
  return undefined
}

// Favourites first, keeping the usual order otherwise, so matching offers them the request first
export function withFavouritesFirst(experts: PetExpert[], favourites: string[]): PetExpert[] {
  return [...experts.filter((e) => favourites.includes(e.name)), ...experts.filter((e) => !favourites.includes(e.name))]
}
