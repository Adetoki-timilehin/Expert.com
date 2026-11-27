import { buildPetContext, speciesOptions, topicOptions, type SpeciesId, type TopicId } from '../../data/pets'
import { tierIds, type ExpertTierId } from '../../data/tiers'

// Whether the consultation flow (ClientDemo) has a consultation in progress or a call booked.
// The flow keeps its state under these keys; this reads them so the app can show an
// "Ongoing" card without owning the flow's state. The demo has one consultation at a time.

export type OngoingConsultation = {
  kind: 'chat' | 'call'
  expertName: string
  tierId: ExpertTierId
  title: string
  petIds: string[]
  // "Fri 28 Nov · 14:00" for a booked call
  callLabel?: string
  // Start of the booked call, ISO
  callStartsAt?: string
}

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : fallback
  } catch {
    return fallback
  }
}

export function readOngoingConsultation(now = new Date()): OngoingConsultation | null {
  const complete = localStorage.getItem('specialist.client.consultationComplete') === 'true'
    || localStorage.getItem('specialist.consultation.status') === 'completed'
  // Older saves have no chatStarted flag; a saved chat screen means the same
  const chatStarted = localStorage.getItem('specialist.client.chatStarted') === 'true'
    || localStorage.getItem('specialist.client.screen') === 'chat'
  const calls = readJson<{ date: string; dayLabel: string; timeLabel: string; confirmed?: boolean }[]>('specialist.client.callSlots', [])
  // Only paid calls count, and one stays ongoing until its 30 minutes are up
  const nextCall = Array.isArray(calls)
    ? calls
      .filter((slot) => slot.confirmed && new Date(slot.date).getTime() + 30 * 60_000 > now.getTime())
      .sort((a, b) => a.date.localeCompare(b.date))[0]
    : undefined

  if (!nextCall && (!chatStarted || complete)) return null

  const savedSpecies = localStorage.getItem('specialist.client.species') as SpeciesId | null
  const speciesId = savedSpecies && speciesOptions.some((s) => s.id === savedSpecies) ? savedSpecies : 'dog'
  const topicIds = readJson<TopicId[]>('specialist.client.topics', []).filter((id) => topicOptions.some((t) => t.id === id))
  const savedTier = localStorage.getItem('specialist.client.tier') as ExpertTierId | null
  const tierId = savedTier && tierIds.includes(savedTier) ? savedTier : 'verified-professional'
  const consult = buildPetContext({
    speciesId,
    topicIds,
    tierId,
    details: {},
    text: '',
    matchIndex: Number(localStorage.getItem('specialist.client.matchIndex')) || 0,
  })
  const petIds = readJson<string[]>('specialist.client.consultPets', [])

  return {
    kind: nextCall ? 'call' : 'chat',
    expertName: consult.expert.name,
    tierId,
    title: consult.title,
    petIds: Array.isArray(petIds) ? petIds : [],
    callLabel: nextCall ? `${nextCall.dayLabel} · ${nextCall.timeLabel}` : undefined,
    callStartsAt: nextCall?.date,
  }
}
