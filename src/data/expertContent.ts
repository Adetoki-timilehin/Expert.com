// ─── Expert demo content ─────────────────────────────────────────────────────
// Pet cards, and community questions for Tom's field. Every rule was checked against
// the cited page on 27 Nov 2026; wording is kept as researched.

export type SourcedRule = { text: string; source: string; url: string }

// What the expert sees of a pet's profile. Community posts only carry the basics.
export type PetCard = {
  name: string
  species: 'dog' | 'cat' | 'rabbit'
  breed: string
  age: string
  sex?: 'male' | 'female'
  weightKg?: number
  neutered?: boolean
  conditions?: string[]
  medications?: string[]
  vaccinations?: string
  vetPractice?: string
  profileUpdatedAgo?: string
}

// Keyed by request id (or call id for the seeded calls)
export const PET_CARDS: Record<string, PetCard> = {
  'req-1': {
    name: 'Rufus',
    species: 'dog',
    breed: 'Labrador Retriever',
    sex: 'male',
    age: '9 years',
    weightKg: 32,
    neutered: true,
    conditions: [],
    medications: [],
    vaccinations: 'Yearly booster up to date, last given 4 months ago',
    vetPractice: 'Hollybank Veterinary Centre',
    profileUpdatedAgo: '5 months ago',
  },
  'req-2': {
    name: 'Poppy',
    species: 'cat',
    breed: 'Domestic shorthair (tortoiseshell)',
    sex: 'female',
    age: '5 months',
    weightKg: 2.4,
    neutered: false,
    conditions: [],
    medications: [],
    vaccinations: 'First kitten vaccination course completed',
    vetPractice: 'Riverside Lane Vets',
    profileUpdatedAgo: '2 weeks ago',
  },
  'req-3': {
    name: 'Alfie',
    species: 'dog',
    breed: 'Border Terrier',
    sex: 'male',
    age: '11 years',
    weightKg: 7,
    neutered: true,
    conditions: ['Heart murmur (found two years ago)', 'Dental disease, extractions advised'],
    medications: ['Heart tablets prescribed by his vet'],
    vaccinations: 'Yearly booster up to date, last given 7 months ago',
    vetPractice: 'Castle Mead Veterinary Surgery',
    profileUpdatedAgo: '1 week ago',
  },
  'req-4': {
    name: 'Willow',
    species: 'cat',
    breed: 'Domestic shorthair (black and white)',
    sex: 'female',
    age: '14 years',
    weightKg: 3.6,
    neutered: true,
    conditions: [],
    medications: [],
    vaccinations: 'Boosters up to date, last check-up and vaccination 3 weeks ago',
    vetPractice: 'Ashcombe Road Veterinary Clinic',
    profileUpdatedAgo: '3 weeks ago',
  },
  // Seeded calls: profile basics only, nothing clinical
  'call-1': {
    name: 'Biscuit',
    species: 'dog',
    breed: 'Cockapoo',
    sex: 'male',
    age: '3 years',
    weightKg: 9,
    neutered: true,
    conditions: [],
    medications: [],
    vetPractice: 'Elmfield Veterinary Practice',
    profileUpdatedAgo: '2 months ago',
  },
  'call-2': {
    name: 'Smudge',
    species: 'cat',
    breed: 'Domestic shorthair (grey)',
    sex: 'female',
    age: '16 years',
    weightKg: 4.1,
    neutered: true,
    conditions: [],
    medications: [],
    vetPractice: 'Northgate Animal Clinic',
    profileUpdatedAgo: '6 weeks ago',
  },
}

export function petLine(pet: PetCard) {
  return `${pet.name} · ${pet.breed} · ${pet.age}`
}

// ─── Community questions in Tom's field ──────────────────────────────────────

export type CommunityQuestion = {
  id: string
  pet: PetCard
  ownerFirstName: string
  postedAgo: string
  title: string
  body: string
  rules: SourcedRule[]
}

const PDSA_EARS_ITCHY = 'https://www.pdsa.org.uk/pet-help-and-advice/pet-health-hub/symptoms/itchy-ears-and-head-shaking-in-dogs'
const PDSA_EAR_INFECTIONS = 'https://www.pdsa.org.uk/pet-help-and-advice/pet-health-hub/conditions/ear-infections-in-dogs'
const PDSA_CAT_VOMITING = 'https://pdsa.org.uk/pet-help-and-advice/pet-health-hub/symptoms/vomiting-in-cats'
const PDSA_RABBIT_VACCINES = 'https://www.pdsa.org.uk/pet-help-and-advice/pet-health-hub/other-veterinary-advice/rabbit-vaccines'
const RSPCA_RABBIT_VACCINES = 'https://www.rspca.org.uk/adviceandwelfare/pets/rabbits/health/vaccinations'

export const COMMUNITY_QUESTIONS: CommunityQuestion[] = [
  {
    id: 'cq-bramble-ears',
    pet: { name: 'Bramble', species: 'dog', breed: 'Cocker Spaniel', age: '6 years' },
    ownerFirstName: 'Gemma',
    postedAgo: '40 min ago',
    title: 'Spaniel keeps shaking her head and scratching one ear',
    body: "Bramble has been shaking her head and scratching at her left ear since yesterday. The inside looks a bit red and there's a yeasty smell. She had an ear infection last spring that cleared up with drops from the vet. Can I clean it with cotton buds and wait a few days, or does she need to go back in? She's otherwise bouncing around as usual.",
    rules: [
      {
        text: 'If a dog scratches their ears or shakes their head more than usual, contact your vet as soon as possible. Possible causes include ear infection, allergic skin disease, ear mites, fleas, something stuck in the ear, or an injury.',
        source: 'PDSA — Itchy ears and head shaking in dogs',
        url: PDSA_EARS_ITCHY,
      },
      {
        text: 'Ear infections are very painful and need prompt treatment. A head tilt or loss of balance can mean the infection has spread deeper and needs a same-day appointment.',
        source: 'PDSA — Ear infections in dogs',
        url: PDSA_EAR_INFECTIONS,
      },
      {
        text: "Never use cotton buds in a dog's ears. If infections keep coming back, there is usually an underlying cause, such as allergic skin disease, that needs looking into.",
        source: 'PDSA — Ear infections in dogs',
        url: PDSA_EAR_INFECTIONS,
      },
    ],
  },
  {
    id: 'cq-jasper-hairballs',
    pet: { name: 'Jasper', species: 'cat', breed: 'Maine Coon', age: '8 years' },
    ownerFirstName: 'Imran',
    postedAgo: '3 hours ago',
    title: 'Long-haired cat bringing up hairballs more often',
    body: "Jasper has always had the odd hairball, maybe once a month. In the last fortnight he's been sick four or five times, mostly fur but once just food. He's eating, though not with his usual enthusiasm. I brush him a couple of times a week. Is this a moulting thing I can manage at home, or should he be seen?",
    rules: [
      {
        text: 'Most cats vomit from time to time, and fur balls are one of the common causes. But contact your vet if a cat vomits more than once, seems unwell, or has other symptoms.',
        source: 'PDSA — Vomiting in cats',
        url: PDSA_CAT_VOMITING,
      },
      {
        text: "Contact a vet straight away if a cat has been vomiting for more than 24 hours, can't keep food or water down, has blood or black dots in the vomit, has low energy, pale gums, a painful tummy or diarrhoea, or is drinking or peeing more than usual.",
        source: 'PDSA — Vomiting in cats',
        url: PDSA_CAT_VOMITING,
      },
    ],
  },
  {
    id: 'cq-clover-vaccines',
    pet: { name: 'Clover', species: 'rabbit', breed: 'Netherland Dwarf', age: '1 year' },
    ownerFirstName: 'Fiona',
    postedAgo: '1 day ago',
    title: 'Does an indoor rabbit really need yearly vaccinations?',
    body: "Clover lives indoors with us in a flat and never goes outside or meets other rabbits. Our vet has reminded us her yearly vaccination is due. I'm happy to do it if it matters, but it seems a lot for a rabbit who never leaves the living room. What does the vaccine actually protect against, and is the risk real for an indoor bunny?",
    rules: [
      {
        text: 'Rabbits need protection against three potentially deadly diseases: myxomatosis, RVHD-1 and RVHD-2. Vaccination is recommended for indoor rabbits too, as the diseases can be carried by insects such as mosquitoes and fleas, wild rabbits, and on clothing and shoes.',
        source: 'PDSA — Rabbit vaccines',
        url: PDSA_RABBIT_VACCINES,
      },
      {
        text: 'Rabbits need regular boosters throughout their life, usually once a year. Your vet can advise on the right vaccines and timing for your rabbit.',
        source: 'RSPCA — Does my rabbit need vaccinations?',
        url: RSPCA_RABBIT_VACCINES,
      },
      {
        text: 'Side effects after vaccination are usually mild and short-lived. Call your vet for advice if you notice any, especially if your rabbit stops eating.',
        source: 'PDSA — Rabbit vaccines',
        url: PDSA_RABBIT_VACCINES,
      },
    ],
  },
]

// ─── Tom's published answers ─────────────────────────────────────────────────

export type PublishedAnswer = {
  questionId: string
  questionTitle: string
  text: string
  helpfulCount: number
  // ISO time; shown relative ("just now", "5 minutes ago")
  publishedAt: string
}

const MINUTE = 60_000
const DAY = 24 * 60 * MINUTE

function plural(count: number, word: string) {
  return `${count} ${word}${count === 1 ? '' : 's'}`
}

// "just now", "5 minutes ago", "3 hours ago", "2 days ago", "2 weeks ago", "1 month ago"
export function relativeTime(iso: string, now = Date.now()): string {
  const minutes = Math.floor((now - new Date(iso).getTime()) / MINUTE)
  if (!Number.isFinite(minutes) || minutes < 1) return 'just now'
  if (minutes < 60) return `${plural(minutes, 'minute')} ago`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${plural(hours, 'hour')} ago`
  const days = Math.floor(hours / 24)
  if (days < 7) return `${plural(days, 'day')} ago`
  if (days < 30) return `${plural(Math.floor(days / 7), 'week')} ago`
  return `${plural(Math.floor(days / 30), 'month')} ago`
}

// Seeded so the "marked helpful" notification has something behind it. The answer is
// built only from the PDSA rules already used in the Labrador case, inserted as written.
export const SEEDED_ANSWERS: PublishedAnswer[] = [
  {
    questionId: 'cq-seeded-painkillers',
    questionTitle: 'Can I give my dog my own painkillers?',
    text: 'Human medicines should not be given to pets unless a vet says to. Many human anti-inflammatories, such as ibuprofen and naproxen, are highly toxic to animals. (Source: PDSA — Anti-inflammatory pain relief (NSAIDs))\n\nIf a pet has swallowed a human painkiller, contact a vet or an animal poisons line immediately. (Source: PDSA — Anti-inflammatory pain relief (NSAIDs))',
    helpfulCount: 12,
    // Kept two weeks old relative to whenever the demo is opened
    publishedAt: new Date(Date.now() - 14 * DAY).toISOString(),
  },
]

// The shortest answer that can be published
export const ANSWER_MIN_LENGTH = 80
