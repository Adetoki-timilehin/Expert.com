import { useEffect, useRef, useState, type ReactNode } from 'react'
import AppShell from '../../components/layout/AppShell'
import FeedbackPrompt from '../../components/feedback/FeedbackPrompt'
import { AccentBtn, AvatarChoice, Chip, EmergencyCard, ExpertPhoto, Sheet, TierBadge } from './ClientAtoms'
import PetAvatar from './PetAvatar'
import PetStrip from './PetStrip'
import SuggestedReminders from './SuggestedReminders'
import ExpertProfileScreen from './ExpertProfileScreen'
import { PawIcon } from './PetSwitcher'
import {
  formatShortDate,
  isoDateFromToday,
  toIsoDate,
  type ActivePet,
  type PastConsultation,
  type PetProfile,
} from '../../data/household'
import {
  buildPetContext,
  eligibleTiersFor,
  intakeFields,
  recommendTierFor,
  scopeNotice,
  speciesOptions,
  topicOptions,
  type PetContext,
  type PetDetails,
  type SpeciesId,
  type TopicId,
} from '../../data/pets'
import { tiers, type ExpertTierId, type TierDefinition } from '../../data/tiers'
import { canCancelFree, freeCancellationLabel, generateSlots, groupSlotsByDay, type CallSlot } from '../../data/availability'

/*
 * 60-30-10 Color Rule applied:
 *
 * 60% Dominant ground  → var(--color-ground-deep) / var(--color-ground-base)  (page shell + primary surfaces)
 * 30% Structural slate → var(--color-slate-900) / var(--color-slate-800) / var(--color-slate-700)  (cards, panels, borders)
 * 10% Calm accent      → var(--color-accent)  (ONLY: CTAs, active states, live indicators,
 *                                   checkmarks, progress arc)
 *
 * Saturation is dialed back ~20% from raw emerald so the accent reads as
 * "purposeful" rather than "urgent" — trust-building, not alarm-raising.
 */

type ConsultFormat = 'chat' | 'call'

type Screen = 'landing' | 'intake' | 'review' | 'matching' | 'match' | 'chat' | 'complete' | 'history' | 'call-slots' | 'call-confirm' | 'call-upcoming' | 'call-active' | 'call-complete'

const clientScreens: Screen[] = ['landing', 'intake', 'review', 'matching', 'match', 'chat', 'complete', 'history', 'call-slots', 'call-confirm', 'call-upcoming', 'call-active', 'call-complete']

const nonRestorable: Screen[] = ['call-slots', 'call-confirm', 'call-active', 'call-complete']

function getInitialClientScreen(): Screen {
  const saved = localStorage.getItem('specialist.client.screen')
  const completed = localStorage.getItem('specialist.consultation.status') === 'completed'
    || localStorage.getItem('specialist.client.consultationComplete') === 'true'
  if (completed && (saved === 'chat' || saved === 'match' || saved === 'matching')) {
    return 'complete'
  }
  if (nonRestorable.includes(saved as Screen)) return 'landing'
  // migrate old screen names
  if (saved === 'confirm') return 'intake'
  if (saved === 'pricing') return 'review'
  return clientScreens.includes(saved as Screen) ? saved as Screen : 'landing'
}

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : fallback
  } catch {
    return fallback
  }
}

function getInitialSpecies(): SpeciesId | null {
  const saved = localStorage.getItem('specialist.client.species') as SpeciesId | null
  return saved && speciesOptions.some((s) => s.id === saved) ? saved : null
}

function getInitialTopics(): TopicId[] {
  const saved = readJson<TopicId[]>('specialist.client.topics', [])
  return saved.filter((id) => topicOptions.some((t) => t.id === id))
}

// A picked call time. It only counts as booked once paid for on the confirm screen.
// `paid` is what was charged (the top-up only, when switching from a chat), for refunds.
type BookedSlot = CallSlot & { confirmed?: boolean; paid?: number; fromChat?: boolean }

const CALL_MINUTES = 30

// A paid call stays ongoing until it would have ended, so it can still be joined after the start time
function isLiveSlot(slot: BookedSlot, now: Date): boolean {
  return Boolean(slot.confirmed) && slot.date.getTime() + CALL_MINUTES * 60_000 > now.getTime()
}

function readCallSlots(): BookedSlot[] {
  try {
    const saved = localStorage.getItem('specialist.client.callSlots')
    if (!saved) return []
    const parsed: BookedSlot[] = JSON.parse(saved)
    return Array.isArray(parsed) ? parsed.map((s) => ({ ...s, date: new Date(s.date) })) : []
  } catch { return [] }
}


type ClientDemoProps = {
  // Leaves the consultation flow (the app's Home). Without it, Home goes to the flow's landing.
  onExit?: () => void
  // Start at the landing screen rather than restoring the saved screen
  fresh?: boolean
  // The owner's pets. Without them, the landing asks for a species as before.
  pets?: PetProfile[]
  // Preselected on a fresh start ('all' preselects nothing)
  activePet?: ActivePet
  // Called once when a chat or call completes. The caller owns household state and saves both.
  onConsultationSaved?: (consultation: PastConsultation) => void
  // Saved consultations, so the completion screen can offer the suggested reminders
  consultations?: PastConsultation[]
  // Adds one of a saved consultation's suggested reminders
  onAddSuggestedReminder?: (consultationId: string, suggestionId: string) => void
  // Favourite expert names: offered new requests first. Tapping an expert opens their profile.
  favourites?: string[]
  onToggleFavourite?: (name: string) => void
  // A booked call was cancelled: the caller saves the record, leaves the flow and shows `message`
  onCallCancelled?: (record: PastConsultation, message: string) => void
  // Replaces the flow's own History screen (the app's Consultations tab)
  onShowConsultations?: () => void
  // Reopen an ongoing consultation at this screen instead of the saved one
  resumeScreen?: 'chat' | 'call-upcoming'
  // Back from the resumed chat or call (returns to wherever it was reopened from)
  onResumeBack?: () => void
}

export default function ClientDemo({
  onExit,
  fresh = false,
  pets = [],
  activePet = 'all',
  onConsultationSaved,
  consultations = [],
  onAddSuggestedReminder,
  favourites = [],
  onToggleFavourite,
  onCallCancelled,
  onShowConsultations,
  resumeScreen,
  onResumeBack,
}: ClientDemoProps = {}) {
  // A fresh start drops call times that were picked but never paid for
  const [callSlots, setCallSlots] = useState<BookedSlot[]>(() => {
    const slots = readCallSlots()
    return fresh ? slots.filter((slot) => slot.confirmed) : slots
  })
  const [screen, setScreen] = useState<Screen>(() => {
    if (fresh) return 'landing'
    const initial = resumeScreen ?? getInitialClientScreen()
    // A call screen with no call left to show (it has ended): go to the chat if there is one
    if (initial === 'call-upcoming' && !callSlots.some((slot) => isLiveSlot(slot, new Date()))) {
      const chatOngoing = localStorage.getItem('specialist.client.chatStarted') === 'true'
        && localStorage.getItem('specialist.client.consultationComplete') !== 'true'
      return chatOngoing ? 'chat' : 'landing'
    }
    return initial
  })
  const [resumed] = useState(Boolean(resumeScreen))
  // Profile pets the consultation is about; empty means "another pet" (species only)
  const [petIds, setPetIds] = useState<string[]>(() => readJson<string[]>('specialist.client.consultPets', []))
  // On a fresh start the landing ignores the last request and preselects the active pet
  const [landingFresh, setLandingFresh] = useState(fresh)
  // Favourites as they were when this request started, so favouriting someone mid-consultation
  // doesn't swap the expert already matched
  const [matchFavourites, setMatchFavourites] = useState<string[]>(() => readJson<string[]>('specialist.client.matchFavourites', favourites))
  // An expert profile opened from this flow, shown over the current screen
  const [viewingExpert, setViewingExpert] = useState<string | null>(null)

  // The consultation just completed, so its screen can offer the suggested reminders after a reload
  const [completedId, setCompletedId] = useState<string | null>(() => localStorage.getItem('specialist.client.completedConsultId'))
  const [speciesId, setSpeciesId] = useState<SpeciesId | null>(getInitialSpecies)
  const [topicIds, setTopicIds] = useState<TopicId[]>(getInitialTopics)
  const [details, setDetails] = useState<PetDetails>(() => readJson<PetDetails>('specialist.client.details', {}))
  const [requestText, setRequestText] = useState(() =>
    localStorage.getItem('specialist.client.request') || ''
  )
  const [selectedTierId, setSelectedTierId] = useState<ExpertTierId>(() => {
    const saved = localStorage.getItem('specialist.client.tier') as ExpertTierId | null
    const savedScreen = localStorage.getItem('specialist.client.screen')
    // Only restore saved tier if user is mid-flow (not starting fresh). A resumed one always is.
    if (saved && (resumeScreen || (savedScreen && savedScreen !== 'landing' && savedScreen !== 'intake'))) return saved
    return recommendTierFor(getInitialTopics())
  })
  const [matchIndex, setMatchIndex] = useState(() => Number(localStorage.getItem('specialist.client.matchIndex')) || 0)
  const [format, setFormat] = useState<ConsultFormat>(() =>
    localStorage.getItem('specialist.client.format') === 'call' ? 'call' : 'chat'
  )
  const [consultationComplete, setConsultationComplete] = useState(
    () => localStorage.getItem('specialist.client.consultationComplete') === 'true'
      || localStorage.getItem('specialist.consultation.status') === 'completed'
  )
  // A resumed chat goes back to the consultations list, not to the payment step
  const [chatReturnScreen, setChatReturnScreen] = useState<'match' | 'history'>(
    () => resumeScreen === 'chat' || localStorage.getItem('specialist.client.chatReturn') === 'history' ? 'history' : 'match'
  )
  // Restored or resumed onto the call screen: that's the next paid call
  const [activeSlotId, setActiveSlotId] = useState<string | null>(() =>
    screen === 'call-upcoming'
      ? [...callSlots].filter((slot) => isLiveSlot(slot, new Date())).sort((a, b) => a.date.getTime() - b.date.getTime())[0]?.id ?? null
      : null
  )
  const [callFromChat, setCallFromChat] = useState(false)

  const now = new Date()
  const upcomingSlots = callSlots
    .filter((s) => isLiveSlot(s, now))
    .sort((a, b) => a.date.getTime() - b.date.getTime())
  const activeSlot =
    callSlots.find((s) => s.id === activeSlotId) ??
    upcomingSlots[0] ??
    null
  const selectedPets = pets.filter((pet) => petIds.includes(pet.id))
  // Mixed species: the first selected pet decides matching
  const effectiveSpecies: SpeciesId = selectedPets[0]?.speciesId ?? speciesId ?? 'dog'
  useEffect(() => {
    localStorage.setItem('specialist.client.matchFavourites', JSON.stringify(matchFavourites))
  }, [matchFavourites])

  const consult = buildPetContext({
    speciesId: effectiveSpecies,
    pets: selectedPets,
    topicIds,
    tierId: selectedTierId,
    details,
    text: requestText,
    matchIndex,
    favourites: matchFavourites,
  })
  const completedConsultation = consultations.find((c) => c.id === completedId)
  const completedSuggestions = completedConsultation && onAddSuggestedReminder ? (
    <SuggestedReminders
      consultation={completedConsultation}
      pets={pets}
      onAdd={(suggestionId) => onAddSuggestedReminder(completedConsultation.id, suggestionId)}
    />
  ) : null

  // Not saved while a fresh landing is showing: until the new request starts (its onNext),
  // the saved state still belongs to any ongoing consultation
  useEffect(() => {
    if (landingFresh) return
    localStorage.setItem('specialist.client.screen', screen)
  }, [screen, landingFresh])

  useEffect(() => {
    localStorage.setItem('specialist.client.species', speciesId ?? '')
    localStorage.setItem('specialist.client.topics', JSON.stringify(topicIds))
    localStorage.setItem('specialist.client.details', JSON.stringify(details))
    localStorage.setItem('specialist.client.request', requestText)
  }, [speciesId, topicIds, details, requestText])

  useEffect(() => {
    localStorage.setItem('specialist.client.consultPets', JSON.stringify(petIds))
  }, [petIds])

  useEffect(() => {
    if (completedId) localStorage.setItem('specialist.client.completedConsultId', completedId)
    else localStorage.removeItem('specialist.client.completedConsultId')
  }, [completedId])

  useEffect(() => {
    localStorage.setItem('specialist.client.chatReturn', chatReturnScreen)
  }, [chatReturnScreen])

  useEffect(() => {
    localStorage.setItem('specialist.client.tier', selectedTierId)
  }, [selectedTierId])

  useEffect(() => {
    localStorage.setItem('specialist.client.format', format)
  }, [format])

  useEffect(() => {
    localStorage.setItem('specialist.client.matchIndex', String(matchIndex))
  }, [matchIndex])

  useEffect(() => {
    localStorage.setItem('specialist.client.callSlots', JSON.stringify(callSlots))
  }, [callSlots])

  // Embedded in the app, History is the Consultations tab
  function showHistory() {
    if (onShowConsultations) onShowConsultations()
    else setScreen('history')
  }

  // An old saved 'history' screen (or any path that lands there) hands over to the app
  useEffect(() => {
    if (screen === 'history' && onShowConsultations) onShowConsultations()
  }, [screen, onShowConsultations])

  const goHome = onExit ?? (() => setScreen('landing'))

  function startFresh() {
    setLandingFresh(true)
    setScreen('landing')
  }

  function goBack() {
    // Back from a resumed chat or call returns to where it was opened from
    if (resumed && onResumeBack && (screen === 'chat' || screen === 'call-upcoming')) {
      onResumeBack()
      return
    }
    if (screen === 'chat') {
      if (chatReturnScreen === 'history') showHistory()
      else setScreen(chatReturnScreen)
      return
    }
    const previousScreen: Record<Screen, Screen | null> = {
      landing: null,
      intake: 'landing',
      review: 'intake',
      matching: 'review',
      match: 'review',
      chat: null,
      complete: 'history',
      history: 'landing',
      'call-slots': callFromChat ? 'chat' : 'match',
      'call-confirm': 'call-slots',
      'call-upcoming': 'history',
      'call-active': null,
      'call-complete': 'history',
    }
    const previous = previousScreen[screen]
    if (previous === 'history') {
      showHistory()
    } else if (previous) {
      setScreen(previous)
    } else if (screen === 'landing' && onExit) {
      onExit()
    }
  }

  // Saves the finished consultation (through the caller) with the expert's suggested reminders
  function saveCompleted(completedFormat: ConsultFormat) {
    const id = `consult-${Date.now()}`
    onConsultationSaved?.({
      id,
      petIds: selectedPets.map((pet) => pet.id),
      title: consult.title,
      date: toIsoDate(new Date()),
      expertName: consult.expert.name,
      tierId: selectedTierId,
      format: completedFormat,
      summary: consult.consultationSummary,
      nextSteps: consult.nextSteps,
      suggestedReminders: consult.followUps.map((followUp, i) => ({
        id: `${id}-s${i}`,
        petId: followUp.petId,
        type: 'check-up' as const,
        title: followUp.title,
        inDays: followUp.inDays,
        repeat: 'none' as const,
      })),
      addedSuggestionIds: [],
    })
    localStorage.removeItem('specialist.client.chatStarted')
    setCompletedId(onConsultationSaved ? id : null)
  }

  // No rescheduling in the demo: cancel (refunded until 24 hours before) and book again
  function cancelCall(slot: BookedSlot) {
    const refundable = canCancelFree(slot.date)
    const refund = refundable ? slot.paid ?? tiers[selectedTierId].callPrice ?? 0 : 0
    const remaining = callSlots.filter((s) => s.id !== slot.id)
    // Saved straight away: the caller closes the flow, so the usual effect wouldn't run
    localStorage.setItem('specialist.client.callSlots', JSON.stringify(remaining))
    setCallSlots(remaining)
    setActiveSlotId(null)
    const record: PastConsultation = {
      id: `consult-${Date.now()}`,
      petIds: selectedPets.map((pet) => pet.id),
      title: consult.title,
      date: toIsoDate(new Date()),
      expertName: consult.expert.name,
      tierId: selectedTierId,
      format: 'call',
      summary: `Call booked for ${slot.dayLabel} at ${slot.timeLabel}, cancelled before it took place.`,
      nextSteps: [],
      status: refundable ? 'cancelled-refunded' : 'cancelled',
      refund: refundable ? refund : undefined,
    }
    const message = refundable ? `Call cancelled · £${refund} refunded` : 'Call cancelled'
    if (onCallCancelled) onCallCancelled(record, message)
    else showHistory()
  }

  const defaultPetIds = activePet !== 'all' && pets.some((p) => p.id === activePet) ? [activePet] : []

  return (
    <AppShell onBack={viewingExpert ? () => setViewingExpert(null) : goBack} onHome={goHome} helpPath="/faq?for=client">
      <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
        {viewingExpert ? (
          <ExpertProfileScreen
            name={viewingExpert}
            favourite={favourites.includes(viewingExpert)}
            onToggleFavourite={() => onToggleFavourite?.(viewingExpert)}
          />
        ) : (
        <>
        {screen === 'landing' && (
          <LandingScreen
            pets={pets}
            initialPetIds={landingFresh ? defaultPetIds : petIds.filter((id) => pets.some((p) => p.id === id))}
            initialSpecies={landingFresh ? null : speciesId}
            initialTopics={landingFresh ? [] : topicIds}
            onHistory={showHistory}
            onNext={(nextSpecies, nextTopics, nextPetIds) => {
              setLandingFresh(false)
              setMatchFavourites(favourites)
              // One consultation at a time: a new request replaces any ongoing one
              setCallSlots([])
              setCompletedId(null)
              localStorage.removeItem('specialist.client.chatStarted')
              setPetIds(nextPetIds)
              setSpeciesId(nextSpecies)
              setTopicIds(nextTopics)
              setSelectedTierId(recommendTierFor(nextTopics))
              // Clear per-consultation state so it doesn't bleed into the new flow
              setDetails({})
              setRequestText('')
              setFormat('chat')
              setMatchIndex(0)
              setConsultationComplete(false)
              setChatReturnScreen('match')
              localStorage.removeItem('specialist.client.consultationComplete')
              localStorage.removeItem('specialist.consultation.status')
              setScreen('intake')
            }}
          />
        )}
        {screen === 'intake' && (
          <IntakeScreen
            // Age is on the profile, so don't ask for it
            hideAge={selectedPets.length > 0}
            initialDetails={details}
            initialText={requestText}
            onBack={() => setScreen('landing')}
            onNext={(nextDetails, nextText) => {
              setDetails(nextDetails)
              setRequestText(nextText)
              setScreen('review')
            }}
          />
        )}
        {screen === 'review' && (
          <ReviewScreen
            consult={consult}
            topicIds={topicIds}
            tierId={selectedTierId}
            format={format}
            details={details}
            requestText={requestText}
            onTierChange={setSelectedTierId}
            onFormatChange={setFormat}
            onEditTags={() => setScreen('landing')}
            onEditDetails={() => setScreen('intake')}
            onNext={() => setScreen('matching')}
          />
        )}
        {screen === 'matching' && (
          <MatchingScreen
            consult={consult}
            tierId={selectedTierId}
            onNext={() => setScreen('match')}
          />
        )}
        {screen === 'match' && (
          <MatchConfirmationScreen
            consult={consult}
            isFavourite={favourites.includes(consult.expert.name)}
            onViewExpert={onToggleFavourite ? () => setViewingExpert(consult.expert.name) : undefined}
            tierId={selectedTierId}
            format={format}
            onRematch={() => {
              setMatchIndex((index) => index + 1)
              setScreen('matching')
            }}
            onStartChat={() => {
              localStorage.setItem('specialist.client.chatStarted', 'true')
              setChatReturnScreen('match')
              setScreen('chat')
            }}
            onScheduleCall={() => {
              setCallFromChat(false)
              setScreen('call-slots')
            }}
          />
        )}
        {screen === 'chat' && (
          <ChatScreen
            consult={consult}
            tierId={selectedTierId}
            onBookCall={() => {
              setCallFromChat(true)
              setScreen('call-slots')
            }}
            pets={selectedPets}
            speciesId={effectiveSpecies}
            onComplete={() => {
              saveCompleted('chat')
              setConsultationComplete(true)
              localStorage.setItem('specialist.client.consultationComplete', 'true')
              setScreen('complete')
            }}
          />
        )}
        {screen === 'call-slots' && (
          <CallSlotsScreen
            expert={consult.expert}
            tierId={selectedTierId}
            fromChat={callFromChat}
            onSelect={(slot) => {
              setActiveSlotId(slot.id)
              // Earlier unpaid picks are dropped; paid calls stay
              setCallSlots((prev) => [...prev.filter((s) => s.confirmed && s.id !== slot.id), slot])
              setScreen('call-confirm')
            }}
          />
        )}
        {screen === 'call-confirm' && activeSlot && (
          <CallConfirmScreen
            consult={consult}
            tierId={selectedTierId}
            slot={activeSlot}
            fromChat={callFromChat}
            onNext={() => {
              const paidId = activeSlot.id
              const tier = tiers[selectedTierId]
              const paid = callFromChat ? (tier.callPrice ?? 0) - tier.price : tier.callPrice ?? 0
              setCallSlots((prev) => prev.map((s) => (s.id === paidId ? { ...s, confirmed: true, paid, fromChat: callFromChat } : s)))
              setScreen('call-upcoming')
            }}
          />
        )}
        {screen === 'call-upcoming' && activeSlot && (
          <CallUpcomingScreen
            consult={consult}
            tierId={selectedTierId}
            slot={activeSlot}
            refund={activeSlot.paid ?? tiers[selectedTierId].callPrice ?? 0}
            fromChat={Boolean(activeSlot.fromChat)}
            pets={selectedPets}
            speciesId={effectiveSpecies}
            onCancel={() => cancelCall(activeSlot)}
            onJoin={() => {
              setActiveSlotId(activeSlot.id)
              setScreen('call-active')
            }}
          />
        )}
        {screen === 'call-active' && (
          <CallActiveScreen
            consult={consult}
            tierId={selectedTierId}
            pets={selectedPets}
            speciesId={effectiveSpecies}
            onComplete={() => {
              saveCompleted('call')
              // By id from activeSlot, which also covers a call resumed or restored after a reload
              const endedId = activeSlot?.id
              if (endedId) setCallSlots((prev) => prev.filter((s) => s.id !== endedId))
              setActiveSlotId(null)
              setScreen('call-complete')
            }}
          />
        )}
        {screen === 'call-complete' && (
          <CallCompleteScreen
            consult={consult}
            suggestions={completedSuggestions}
            onHistory={showHistory}
            onHome={goHome}
          />
        )}
        {screen === 'complete' && (
          <ConsultationCompleteScreen
            consult={consult}
            onViewExpert={onToggleFavourite ? () => setViewingExpert(consult.expert.name) : undefined}
            suggestions={completedSuggestions}
            tierId={selectedTierId}
            onHistory={showHistory}
            onHome={startFresh}
          />
        )}
        {screen === 'history' && (
          <ConsultationHistoryScreen
            consult={consult}
            tierId={selectedTierId}
            complete={consultationComplete}
            upcomingSlots={upcomingSlots}
            onOpen={() => {
              if (consultationComplete) {
                setScreen('complete')
                return
              }
              setChatReturnScreen('history')
              setScreen('chat')
            }}
            onViewCall={(slotId) => { setActiveSlotId(slotId); setScreen('call-upcoming') }}
            onNewRequest={startFresh}
          />
        )}
        </>
        )}
      </div>
    </AppShell>
  )
}

// ─── Shared atoms ──────────────────────────────────────────────────────────────

/** Progress track — completed segments use accent, pending use structural */
function ProgressTrack({ total, done }: { total: number; done: number }) {
  return (
    <div className="flex gap-1.5 mb-7">
      {Array.from({ length: total }).map((_, i) => (
        <div
          key={i}
          className="h-1 flex-1 rounded-full transition-colors duration-300"
          style={{ background: i < done ? 'var(--color-accent)' : 'var(--color-slate-800)' }}
        />
      ))}
    </div>
  )
}

// ─── Screen 1: Landing ────────────────────────────────────────────────────────

function LandingScreen({
  pets,
  initialPetIds,
  initialSpecies,
  initialTopics,
  onHistory,
  onNext,
}: {
  pets: PetProfile[]
  initialPetIds: string[]
  initialSpecies: SpeciesId | null
  initialTopics: TopicId[]
  onHistory: () => void
  // `species` is the first selected pet's species when profile pets are chosen
  onNext: (species: SpeciesId, topics: TopicId[], petIds: string[]) => void
}) {
  const [petIds, setPetIds] = useState<string[]>(initialPetIds)
  // "Another pet" (not on the profile) reveals the species chips. It can't be combined with profile pets.
  const [otherPet, setOtherPet] = useState(pets.length === 0 || (initialPetIds.length === 0 && initialSpecies !== null))
  const [species, setSpecies] = useState<SpeciesId | null>(initialSpecies)
  const [topics, setTopics] = useState<TopicId[]>(initialTopics)

  function togglePet(id: string) {
    setOtherPet(false)
    setPetIds((current) => (current.includes(id) ? current.filter((p) => p !== id) : [...current, id]))
  }

  function chooseOtherPet() {
    setPetIds([])
    setOtherPet(!otherPet)
  }

  const selectedPets = pets.filter((pet) => petIds.includes(pet.id))
  const chosenSpecies: SpeciesId | null = selectedPets[0]?.speciesId ?? (otherPet ? species : null)
  const [emergency, setEmergency] = useState(false)
  const [showEmergencyCard, setShowEmergencyCard] = useState(false)

  function toggleTopic(id: TopicId) {
    setTopics((current) => (current.includes(id) ? current.filter((t) => t !== id) : [...current, id]))
  }

  function toggleEmergency() {
    if (emergency) {
      setEmergency(false)
      return
    }
    setEmergency(true)
    setShowEmergencyCard(true)
  }

  if (showEmergencyCard) {
    return <EmergencyCard onClose={() => setShowEmergencyCard(false)} />
  }

  const ready = chosenSpecies !== null && topics.length > 0

  return (
    <div className="flex flex-col flex-1 min-h-0 overflow-y-auto overscroll-contain px-6 pb-8 animate-fade-in">
      {/* Header */}
      <div className="mb-6 pt-2">
        <div className="flex items-center justify-between mb-4">
          <p className="text-[var(--color-slate-400)] text-[11px] font-semibold tracking-[0.14em] uppercase">
            Vets &amp; pet experts · 24/7
          </p>
          <button
            type="button"
            onClick={onHistory}
            className="min-h-10 px-3 rounded-xl text-[11px] font-semibold text-[var(--color-slate-400)] bg-[var(--color-slate-900)] border border-[var(--color-slate-700)]"
          >
            Consultations
          </button>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          {['Credentials checked', 'UK based', 'Encrypted'].map((b) => (
            <div
              key={b}
              className="flex items-center gap-1.5 rounded-full px-2.5 py-1 border"
              style={{ background: 'var(--color-slate-900)', borderColor: 'var(--color-slate-700)' }}
            >
              <svg width="7" height="7" viewBox="0 0 8 8" fill="none">
                <path d="M1.5 4l2 2 3-3" stroke="var(--color-accent)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
              <span className="text-[var(--color-slate-200)] text-[10px] font-medium">{b}</span>
            </div>
          ))}
        </div>
      </div>

      <h1 className="font-display text-[30px] leading-[1.15] text-[var(--color-slate-100)] mb-6">
        Get help with your pet
      </h1>

      {/* Pets from the profile, plus "Another pet" */}
      {pets.length > 0 && (
        <div className="mb-6">
          <p className="text-[10px] uppercase tracking-wide font-semibold mb-1 text-[var(--color-slate-400)]">
            Who's this about?
          </p>
          <p className="text-[11px] mb-3" style={{ color: 'var(--color-slate-600)' }}>Pick one or more</p>
          <div className="flex flex-wrap gap-2">
            {pets.map((pet) => (
              <AvatarChoice key={pet.id} label={pet.name} selected={petIds.includes(pet.id)} onClick={() => togglePet(pet.id)}>
                <PetAvatar pet={pet} size="sm" decorative />
              </AvatarChoice>
            ))}
            <AvatarChoice label="Another pet" selected={otherPet} onClick={chooseOtherPet}>
              <span className="w-8 h-8 rounded-full flex items-center justify-center" style={{ background: 'var(--color-slate-800)' }}>
                <PawIcon size={14} />
              </span>
            </AvatarChoice>
          </div>
        </div>
      )}

      {/* Species, for a pet that isn't on the profile */}
      {otherPet && (
        <div className="mb-6">
          <p className="text-[10px] uppercase tracking-wide font-semibold mb-3 text-[var(--color-slate-400)]">
            {pets.length > 0 ? 'What kind of pet?' : 'Which pet is it about?'}
          </p>
          <div className="flex flex-wrap gap-2">
            {speciesOptions.map((option) => (
              <Chip
                key={option.id}
                label={option.label}
                selected={species === option.id}
                onClick={() => setSpecies(species === option.id ? null : option.id)}
              />
            ))}
          </div>
          {species === 'small-pet' && (
            <p className="text-[11px] mt-2" style={{ color: 'var(--color-slate-400)' }}>
              {speciesOptions.find((o) => o.id === 'small-pet')?.hint}
            </p>
          )}
        </div>
      )}

      {/* Topics */}
      <div className="mb-6">
        <p className="text-[10px] uppercase tracking-wide font-semibold mb-1 text-[var(--color-slate-400)]">
          What's it about?
        </p>
        <p className="text-[11px] mb-3" style={{ color: 'var(--color-slate-600)' }}>Pick all that apply</p>
        <div className="flex flex-wrap gap-2">
          {topicOptions.map((option) => (
            <Chip
              key={option.id}
              label={option.label}
              selected={topics.includes(option.id)}
              onClick={() => toggleTopic(option.id)}
            />
          ))}
        </div>
      </div>

      {/* Emergency */}
      <div className="mb-6">
        <button
          type="button"
          onClick={toggleEmergency}
          aria-pressed={emergency}
          className="w-full rounded-2xl px-4 py-3 border flex items-center gap-3 text-left"
          style={{
            background: emergency ? 'var(--color-slate-800)' : 'var(--color-slate-900)',
            borderColor: emergency ? 'var(--color-slate-200)' : 'var(--color-slate-700)',
          }}
        >
          <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true" className="flex-shrink-0">
            <path d="M9 2.5l7 12.5H2L9 2.5z" stroke="var(--color-slate-200)" strokeWidth="1.5" strokeLinejoin="round"/>
            <path d="M9 7.5v3M9 12.5h.01" stroke="var(--color-slate-200)" strokeWidth="1.5" strokeLinecap="round"/>
          </svg>
          <span className="min-w-0">
            <span className="block text-[13px] font-semibold text-[var(--color-slate-100)]">It's an emergency</span>
            <span className="block text-[11px]" style={{ color: 'var(--color-slate-400)' }}>
              {emergency ? 'Please contact a vet now. You can still continue below.' : 'Poisoning, collapse, trouble breathing, seizure, heavy bleeding'}
            </span>
          </span>
        </button>
      </div>

      <AccentBtn onClick={() => chosenSpecies && onNext(chosenSpecies, topics, petIds)} disabled={!ready} className="mt-auto">
        Tell us more
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
          <path d="M3 8h10M9 4l4 4-4 4" stroke="white" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
      </AccentBtn>

    </div>
  )
}

// ─── Screen 2: Tell us more ───────────────────────────────────────────────────

function IntakeScreen({
  hideAge,
  initialDetails,
  initialText,
  onBack,
  onNext,
}: {
  hideAge: boolean
  initialDetails: PetDetails
  initialText: string
  onBack: () => void
  onNext: (details: PetDetails, text: string) => void
}) {
  const [details, setDetails] = useState<PetDetails>(initialDetails)
  const [text, setText] = useState(initialText)
  const [attachmentName, setAttachmentName] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  return (
    <div className="flex flex-col flex-1 min-h-0 overflow-y-auto overscroll-contain px-6 pb-8 animate-fade-in">
      <div className="pt-2 pb-4">
        <p className="text-[11px] font-medium uppercase tracking-wide text-[var(--color-slate-600)]">
          Step 1 of 2
        </p>
        <h2 className="text-[var(--color-slate-100)] text-[17px] font-semibold leading-tight">
          Tell us more
        </h2>
        <p className="text-[12px] mt-1" style={{ color: 'var(--color-slate-400)' }}>
          All optional. It helps your expert prepare and makes the most of your time together.
        </p>
      </div>

      <ProgressTrack total={2} done={1}/>

      {/* Free text */}
      <div className="relative mb-5">
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Anything else you'd like your expert to know?"
          aria-label="Anything else you'd like your expert to know"
          maxLength={500}
          rows={4}
          className="w-full text-[var(--color-slate-100)] text-[14px] leading-[1.65] rounded-2xl px-4 pt-4 pb-7 resize-none outline-none transition-colors duration-200"
          style={{ background: 'var(--color-ground-deep)', border: '1px solid var(--color-slate-700)' }}
          onFocus={(e) => (e.currentTarget.style.borderColor = 'var(--color-accent)')}
          onBlur={(e) => (e.currentTarget.style.borderColor = 'var(--color-slate-700)')}
        />
        <div className="absolute bottom-3 right-3 text-[11px]" style={{ color: 'var(--color-slate-600)' }}>
          {text.length}/500
        </div>
      </div>

      {/* Follow-up questions */}
      <div className="space-y-5 mb-6">
        {intakeFields.map((field) => {
          if (field.type === 'chips' && field.id === 'age' && hideAge) return null
          if (field.type === 'chips') {
            return (
              <div key={field.id}>
                <p className="text-[13px] font-medium mb-2.5 text-[var(--color-slate-200)]">{field.question}</p>
                <div className="flex flex-wrap gap-2">
                  {field.options.map((opt) => (
                    <Chip
                      key={opt}
                      label={opt}
                      selected={details[field.id] === opt}
                      onClick={() =>
                        setDetails((prev) => ({ ...prev, [field.id]: prev[field.id] === opt ? undefined : opt }))
                      }
                    />
                  ))}
                </div>
              </div>
            )
          }

          return (
            <div key="attachment">
              <p className="text-[13px] font-medium mb-2.5 text-[var(--color-slate-200)]">{field.hint}</p>
              <input
                ref={fileInputRef}
                type="file"
                className="hidden"
                accept="image/*,video/*,.pdf,.doc,.docx"
                onChange={(e) => setAttachmentName(e.target.files?.[0]?.name ?? null)}
              />
              <div
                className="flex items-center gap-2.5 rounded-2xl px-4 py-3 border w-full transition-colors"
                style={{
                  background: attachmentName ? 'var(--color-accent-soft)' : 'var(--color-slate-900)',
                  borderColor: attachmentName ? 'var(--color-accent-border)' : 'var(--color-slate-700)',
                }}
              >
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="flex items-center gap-2.5 flex-1 min-w-0 text-left"
                >
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" className="flex-shrink-0" aria-hidden="true">
                    <path d="M3 10V5a3 3 0 016 0v5.5a1.5 1.5 0 01-3 0V5" stroke="var(--color-slate-400)" strokeWidth="1.4" strokeLinecap="round"/>
                  </svg>
                  <span
                    className="text-[12px] font-medium truncate"
                    style={{ color: attachmentName ? 'var(--color-accent-text)' : 'var(--color-slate-400)' }}
                  >
                    {attachmentName ?? 'Tap to attach a file'}
                  </span>
                </button>
                {attachmentName && (
                  <button
                    type="button"
                    onClick={() => setAttachmentName(null)}
                    className="text-[11px] flex-shrink-0"
                    style={{ color: 'var(--color-slate-600)' }}
                  >
                    Remove
                  </button>
                )}
              </div>
            </div>
          )
        })}
      </div>

      <p className="text-[10px] leading-relaxed mb-4 text-[var(--color-slate-600)]">{scopeNotice}</p>

      <AccentBtn onClick={() => onNext(details, text)} className="mt-auto">
        Continue
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
          <path d="M3 8h10M9 4l4 4-4 4" stroke="white" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
      </AccentBtn>
      <button
        type="button"
        onClick={onBack}
        className="min-h-10 mt-2 text-[12px] font-medium text-[var(--color-slate-400)]"
      >
        Change what I picked
      </button>
    </div>
  )
}

// ─── Tier picker ──────────────────────────────────────────────────────────────

function TierPicker({
  eligible,
  tierId,
  recommendedId,
  onSelect,
}: {
  eligible: TierDefinition[]
  tierId: ExpertTierId
  recommendedId: ExpertTierId
  onSelect: (id: ExpertTierId) => void
}) {
  const [expandedId, setExpandedId] = useState<ExpertTierId | null>(null)

  return (
    <div className="border-t pt-4 px-4 pb-4 space-y-2" style={{ borderColor: 'var(--color-slate-800)' }}>
      <p className="text-[10px] uppercase tracking-wide font-semibold mb-3" style={{ color: 'var(--color-slate-600)' }}>
        Choose expert level
      </p>
      {eligible.map((t) => {
        const isSelected = t.id === tierId
        const isRecommended = t.id === recommendedId
        const isExpanded = expandedId === t.id
        return (
          <div
            key={t.id}
            className="rounded-xl border overflow-hidden transition-colors"
            style={{
              background: isSelected ? 'var(--color-accent-soft)' : 'var(--color-slate-800)',
              borderColor: isSelected ? 'var(--color-accent)' : 'var(--color-slate-700)',
            }}
          >
            {/* Main row — tap to select */}
            <button
              type="button"
              onClick={() => onSelect(t.id)}
              className="w-full p-3 text-left"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap mb-0.5">
                    <TierBadge tierId={t.id} />
                    {isRecommended && (
                      <span className="text-[9px] font-semibold rounded-full px-1.5 py-0.5" style={{ background: 'var(--color-accent)', color: 'white' }}>
                        Recommended
                      </span>
                    )}
                  </div>
                  <p className="text-[13px] font-semibold text-[var(--color-slate-100)] leading-snug">{t.name}</p>
                  <p className="text-[11px] mt-0.5" style={{ color: 'var(--color-slate-400)' }}>{t.suitableFor}</p>
                </div>
                <span className="text-[15px] font-semibold flex-shrink-0 text-[var(--color-slate-100)] mt-0.5">£{t.price}</span>
              </div>
            </button>

            {/* What's included toggle */}
            <button
              type="button"
              onClick={(e) => { e.stopPropagation(); setExpandedId(isExpanded ? null : t.id) }}
              className="w-full flex items-center justify-between px-3 py-2 border-t text-left"
              style={{ borderColor: isSelected ? 'var(--color-accent-border)' : 'var(--color-slate-700)' }}
            >
              <span className="text-[11px] font-medium" style={{ color: 'var(--color-slate-400)' }}>
                What's included
              </span>
              <svg
                width="12" height="12" viewBox="0 0 12 12" fill="none"
                className={`transition-transform duration-200 flex-shrink-0 ${isExpanded ? 'rotate-180' : ''}`}
              >
                <path d="M2 4l4 4 4-4" stroke="var(--color-slate-400)" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </button>

            {isExpanded && (
              <div className="px-3 pb-3 pt-2 border-t" style={{ borderColor: isSelected ? 'var(--color-accent-border)' : 'var(--color-slate-700)' }}>
                <p className="text-[11px] leading-relaxed mb-3" style={{ color: 'var(--color-slate-400)' }}>{t.description}</p>

                {/* Inherited tier summary */}
                {t.extendsId && (
                  <div className="flex items-center gap-1.5 mb-2">
                    <svg width="11" height="11" viewBox="0 0 11 11" fill="none" aria-hidden="true" className="flex-shrink-0">
                      <circle cx="5.5" cy="5.5" r="4.5" stroke="var(--color-slate-600)" strokeWidth="1"/>
                      <path d="M3 5.5l1.5 1.5 3-3" stroke="var(--color-slate-600)" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                    <span className="text-[11px]" style={{ color: 'var(--color-slate-600)' }}>
                      Everything in <TierBadge tierId={t.extendsId} />, plus:
                    </span>
                  </div>
                )}

                {/* This tier's own additions */}
                <div className="space-y-1.5">
                  {t.details.map((d) => (
                    <div key={d} className="flex items-start gap-2">
                      <svg width="10" height="10" viewBox="0 0 10 10" fill="none" className="flex-shrink-0 mt-0.5" aria-hidden="true">
                        <path d="M2 5l2 2 4-4" stroke="var(--color-accent-text)" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"/>
                      </svg>
                      <span className="text-[11px] leading-snug" style={{ color: 'var(--color-slate-200)' }}>{d}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}

// ─── Screen 3: Review ────────────────────────────────────────────────────────

function ReviewScreen({
  consult,
  topicIds,
  tierId,
  format,
  details,
  requestText,
  onTierChange,
  onFormatChange,
  onEditTags,
  onEditDetails,
  onNext,
}: {
  consult: PetContext
  topicIds: TopicId[]
  tierId: ExpertTierId
  format: ConsultFormat
  details: PetDetails
  requestText: string
  onTierChange: (tierId: ExpertTierId) => void
  onFormatChange: (format: ConsultFormat) => void
  onEditTags: () => void
  onEditDetails: () => void
  onNext: () => void
}) {
  const [showBreakdown, setShowBreakdown] = useState(false)
  const [showTierPicker, setShowTierPicker] = useState(false)
  const tier = tiers[tierId]
  const callPrice = tier.callPrice ?? null
  // Calls only exist for tiers that have a call price; fall back to chat
  const activeFormat: ConsultFormat = format === 'call' && callPrice ? 'call' : 'chat'
  const total = activeFormat === 'call' && callPrice ? callPrice : tier.price
  // The expert's share for this format, and one line for the rest: platform costs and VAT
  const expertShare = activeFormat === 'call' && tier.callPayout ? tier.callPayout : tier.expertPayout
  const serviceFee = +(total - expertShare).toFixed(2)
  const recommendedId = recommendTierFor(topicIds)
  const eligible = eligibleTiersFor(topicIds)
  const detailLine = [details.age ? `Age: ${details.age}` : '', details.duration, details.seenVet ? `Seen a vet: ${details.seenVet}` : '']
    .filter(Boolean)
    .join(' · ')

  return (
    <div className="flex flex-col flex-1 min-h-0 overflow-y-auto overscroll-contain px-6 pb-8 animate-fade-in">
      <div className="pt-2 pb-4">
        <p className="text-[11px] font-medium uppercase tracking-wide" style={{ color: 'var(--color-slate-600)' }}>
          Step 2 of 2
        </p>
        <h2 className="text-[var(--color-slate-100)] text-[17px] font-semibold leading-tight">
          Review your request
        </h2>
      </div>

      <ProgressTrack total={2} done={2}/>

      {/* What they told us */}
      <div className="rounded-2xl border mb-5 p-4" style={{ background: 'var(--color-slate-900)', borderColor: 'var(--color-slate-700)' }}>
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[10px] uppercase tracking-wide font-semibold mb-1.5" style={{ color: 'var(--color-slate-400)' }}>
              Your request
            </p>
            <p className="text-[14px] font-semibold text-[var(--color-slate-100)]">{consult.petLabel}</p>
            {detailLine && (
              <p className="text-[11px] mt-1" style={{ color: 'var(--color-slate-400)' }}>{detailLine}</p>
            )}
            {requestText.trim() && (
              <p className="text-[12px] leading-relaxed mt-2 line-clamp-2" style={{ color: 'var(--color-slate-200)' }}>
                {requestText.trim()}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onEditTags}
            className="text-[12px] font-semibold flex-shrink-0"
            style={{ color: 'var(--color-logo-wordmark)' }}
          >
            Edit
          </button>
        </div>
        <button
          type="button"
          onClick={onEditDetails}
          className="text-[11px] font-medium mt-3"
          style={{ color: 'var(--color-slate-400)' }}
        >
          {requestText.trim() || detailLine ? 'Change details' : 'Add more detail'}
        </button>
      </div>

      {/* Expert level */}
      <div className="rounded-2xl border mb-5" style={{ background: 'var(--color-slate-900)', borderColor: 'var(--color-slate-700)' }}>
        <div className="flex items-center justify-between gap-3 p-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <TierBadge tierId={tierId} size="md" />
            <div className="min-w-0">
              <p className="text-[13px] font-semibold truncate text-[var(--color-slate-100)]">{tier.name}</p>
              <p className="text-[10px]" style={{ color: 'var(--color-slate-600)' }}>
                {tierId === recommendedId ? 'Recommended for your request · ' : ''}{tier.responseTime}
              </p>
            </div>
          </div>
          {eligible.length > 1 && (
            <button
              type="button"
              onClick={() => setShowTierPicker(!showTierPicker)}
              className="text-[12px] font-semibold flex-shrink-0"
              style={{ color: 'var(--color-logo-wordmark)' }}
            >
              Change
            </button>
          )}
        </div>

        {showTierPicker && (
          <TierPicker
            eligible={eligible}
            tierId={tierId}
            recommendedId={recommendedId}
            onSelect={(id) => { onTierChange(id); setShowTierPicker(false) }}
          />
        )}
      </div>

      {/* Chat or call */}
      <div className="mb-5" role="radiogroup" aria-label="How would you like to talk">
        <p className="text-[11px] font-semibold uppercase tracking-wide mb-2" style={{ color: 'var(--color-slate-400)' }}>
          How would you like to talk?
        </p>
        <div className="grid grid-cols-2 gap-2">
          {([
            { id: 'chat' as ConsultFormat, name: 'Chat', detail: 'Message up to 30 min', price: tier.price, available: true },
            { id: 'call' as ConsultFormat, name: 'Call', detail: callPrice ? '30-min scheduled call' : 'Verified and Senior experts', price: callPrice, available: Boolean(callPrice) },
          ]).map((option) => {
            const active = activeFormat === option.id
            return (
              <button
                key={option.id}
                type="button"
                role="radio"
                aria-checked={active}
                disabled={!option.available}
                onClick={() => onFormatChange(option.id)}
                className="rounded-2xl border p-3.5 text-left disabled:opacity-50 disabled:cursor-not-allowed"
                style={{
                  background: active ? 'var(--color-accent-soft)' : 'var(--color-slate-900)',
                  borderColor: active ? 'var(--color-accent)' : 'var(--color-slate-700)',
                }}
              >
                <span className="flex items-center justify-between">
                  <span className="text-[13px] font-semibold" style={{ color: 'var(--color-slate-100)' }}>{option.name}</span>
                  {option.price !== null && (
                    <span className="text-[12px] font-semibold" style={{ color: active ? 'var(--color-accent-text)' : 'var(--color-slate-400)' }}>
                      £{option.price}
                    </span>
                  )}
                </span>
                <span className="block text-[10px] leading-snug mt-1.5" style={{ color: 'var(--color-slate-400)' }}>
                  {option.detail}
                </span>
              </button>
            )
          })}
        </div>
        {activeFormat === 'chat' && callPrice && (
          <p className="text-[11px] leading-snug mt-2" style={{ color: 'var(--color-slate-600)' }}>
            You can switch a chat to a call later. The chat fee counts toward the call.
          </p>
        )}
      </div>

      {/* Price card */}
      <div
        className="rounded-3xl p-6 mb-5 border"
        style={{ background: 'var(--color-slate-900)', borderColor: 'var(--color-slate-700)' }}
      >
        <p className="text-[11px] font-medium uppercase tracking-wide mb-1" style={{ color: 'var(--color-slate-400)' }}>
          {activeFormat === 'call' ? 'Call fee' : 'Consultation fee'}
        </p>
        <div className="flex items-baseline gap-1.5 mb-3">
          <span className="font-display text-[52px] text-[var(--color-slate-100)] leading-none">£{total}</span>
          <span className="text-[13px]" style={{ color: 'var(--color-slate-400)' }}>inc. VAT</span>
        </div>

        <div className="flex items-center gap-2 rounded-xl px-3 py-2 mb-3" style={{ background: 'var(--color-slate-800)' }}>
          <svg width="13" height="13" viewBox="0 0 13 13" fill="none" aria-hidden="true">
            <circle cx="6.5" cy="6.5" r="5.5" stroke="var(--color-accent)" strokeWidth="1.3"/>
            <path d="M6.5 5.5v3M6.5 4.5h.01" stroke="var(--color-accent)" strokeWidth="1.3" strokeLinecap="round"/>
          </svg>
          <span className="text-[11px] leading-snug" style={{ color: 'var(--color-slate-200)' }}>
            You pay after you've seen your expert and confirmed.
          </span>
        </div>

        {/* Breakdown for both formats: the expert's share for the format, plus the service fee */}
        <button
          type="button"
          onClick={() => setShowBreakdown(!showBreakdown)}
          className="flex items-center gap-1.5 text-[11px] font-semibold mb-2"
          style={{ color: 'var(--color-logo-wordmark)' }}
        >
          {showBreakdown ? 'Hide breakdown' : 'See breakdown'}
          <svg
            width="10" height="10" viewBox="0 0 10 10" fill="none"
            className={`transition-transform duration-200 ${showBreakdown ? 'rotate-180' : ''}`}
          >
            <path d="M2 4l3 3 3-3" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </button>

        {showBreakdown && (
          <div className="space-y-2.5 pt-3 border-t" style={{ borderColor: 'var(--color-slate-800)' }}>
            {[
              { label: `Expert ${tier.name} (${activeFormat === 'call' ? '30-min call' : 'up to 30 min'})`, value: `£${expertShare.toFixed(2)}` },
              { label: 'Service fee (incl. VAT)', value: `£${serviceFee.toFixed(2)}` },
            ].map((row) => (
              <div key={row.label} className="flex items-center justify-between">
                <span className="text-[12px]" style={{ color: 'var(--color-slate-400)' }}>{row.label}</span>
                <span className="text-[12px] font-medium" style={{ color: 'var(--color-slate-200)' }}>{row.value}</span>
              </div>
            ))}
            <div className="flex items-center justify-between pt-2.5 border-t" style={{ borderColor: 'var(--color-slate-800)' }}>
              <span className="text-[13px] font-semibold text-[var(--color-slate-100)]">Total</span>
              <span className="text-[15px] font-bold" style={{ color: 'var(--color-logo-wordmark)' }}>£{total.toFixed(2)}</span>
            </div>
          </div>
        )}
        {activeFormat === 'call' && (
          <p className="text-[11px] leading-snug mt-2" style={{ color: 'var(--color-slate-400)' }}>
            You can cancel for a full refund up to 24 hours before the call.
          </p>
        )}
      </div>

      {/* What's included */}
      <div className="rounded-2xl p-4 mb-5" style={{ background: 'var(--color-slate-900)' }}>
        <p className="text-[11px] font-semibold uppercase tracking-wide mb-3" style={{ color: 'var(--color-slate-400)' }}>
          What's included
        </p>
        <div className="space-y-2.5">
          {[
            consult.includedExpert,
            activeFormat === 'call' ? 'A 30-minute call at a time that suits you' : 'Secure, encrypted one-to-one chat session',
            'Written record of advice sent to your email',
          ].map((item) => (
            <div key={item} className="flex items-start gap-2.5">
              <div
                className="w-4 h-4 rounded-full flex items-center justify-center mt-0.5 flex-shrink-0"
                style={{ background: 'var(--color-accent-soft)' }}
              >
                <svg width="8" height="8" viewBox="0 0 8 8" fill="none">
                  <path d="M1.5 4l2 2 3-3" stroke="var(--color-accent)" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </div>
              <span className="text-[12px] leading-[1.5]" style={{ color: 'var(--color-slate-200)' }}>{item}</span>
            </div>
          ))}
        </div>
      </div>

      <AccentBtn onClick={onNext} className="mt-auto">
        Find experts
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
          <path d="M3 8h10M9 4l4 4-4 4" stroke="white" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
      </AccentBtn>
      <p className="text-center text-[11px] mt-3" style={{ color: 'var(--color-slate-600)' }}>
        By continuing you agree to the Terms of Service and Privacy Policy
      </p>
    </div>
  )
}

// ─── Screen 5: Matching ───────────────────────────────────────────────────────

function MatchingScreen({
  consult,
  tierId,
  onNext,
}: {
  consult: PetContext
  tierId: ExpertTierId
  onNext: () => void
}) {
  const [step, setStep] = useState(0)
  const tierName = tiers[tierId].name
  const matchingSteps = [
    'Reading your request',
    `Finding ${tierName} ${consult.matchingNoun}`,
    'Checking who is available now',
    'Asking an expert to take your request',
  ]

  useEffect(() => {
    const timers = matchingSteps.map((_, i) =>
      setTimeout(() => setStep(i + 1), 800 + i * 900)
    )
    const done = setTimeout(onNext, 800 + matchingSteps.length * 900 + 400)
    return () => { timers.forEach(clearTimeout); clearTimeout(done) }
  }, [onNext])

  return (
    <div className="flex flex-col flex-1 min-h-0 overflow-y-auto overscroll-contain items-center justify-center px-8 py-12 animate-fade-in">
      <div className="mb-10">
        <div
          className="w-16 h-16 rounded-2xl flex items-center justify-center"
          style={{ background: 'var(--color-accent)' }}
        >
          <svg width="36" height="36" viewBox="1 3 13 11" fill="none">
            <path d="M2 9C2 6.5 4.5 5 7.5 5s5.5 1.5 5.5 4-2.5 3.5-5.5 3.5S2 11.5 2 9z" stroke="#f5f2ee" strokeWidth="1.4"/>
            <circle className="pea-1" cx="5" cy="9" r="1.2" fill="#f5f2ee"/>
            <circle className="pea-2" cx="7.5" cy="8.5" r="1.2" fill="#f5f2ee"/>
            <circle className="pea-3" cx="10" cy="9" r="1.2" fill="#f5f2ee"/>
          </svg>
        </div>
      </div>

      <h2 className="font-display text-[28px] text-[var(--color-slate-100)] text-center leading-[1.2] mb-3">
        Finding your<br/>expert
      </h2>
      <p className="text-[14px] text-center leading-[1.6] mb-10 max-w-[240px]" style={{ color: 'var(--color-slate-400)' }}>
        {consult.matchingDescription}
      </p>

      {/* Step list — completed steps use accent; pending steps are structural */}
      <div className="w-full space-y-3 mb-10">
        {matchingSteps.map((s, i) => (
          <div key={s} className="flex items-center gap-3">
            <div
              className="w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0 transition-all duration-300"
              style={{
                background:  i < step ? 'var(--color-accent)' : i === step ? 'var(--color-accent-soft)' : 'var(--color-slate-900)',
                border:      i === step ? '1px solid var(--color-accent)' : 'none',
              }}
            >
              {i < step ? (
                <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
                  <path d="M2 5l2.5 2.5 3.5-4" stroke="white" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              ) : i === step ? (
                <div
                  className="w-2 h-2 rounded-full animate-pulse"
                  style={{ background: 'var(--color-accent)' }}
                />
              ) : null}
            </div>
            <span
              className="text-[13px] transition-colors duration-300"
              style={{
                color: i < step ? 'var(--color-accent-text)' : i === step ? 'var(--color-slate-100)' : 'var(--color-slate-600)',
              }}
            >
              {s}
            </span>
          </div>
        ))}
      </div>

      <div className="flex items-center gap-2">
        <div className="flex gap-1.5">
          <div className="w-2 h-2 rounded-full dot-1" style={{ background: 'var(--color-accent)' }}/>
          <div className="w-2 h-2 rounded-full dot-2" style={{ background: 'var(--color-accent)' }}/>
          <div className="w-2 h-2 rounded-full dot-3" style={{ background: 'var(--color-accent)' }}/>
        </div>
        <span className="text-[12px]" style={{ color: 'var(--color-slate-600)' }}>Please wait</span>
      </div>

      <div className="mt-auto flex items-center gap-2">
        <svg width="11" height="11" viewBox="0 0 11 11" fill="none">
          <path d="M5.5 1L2 2.5v3c0 2.5 1.5 4 3.5 4s3.5-1.5 3.5-4v-3L5.5 1z" stroke="var(--color-slate-600)" strokeWidth="1.2"/>
        </svg>
        <span className="text-[11px]" style={{ color: 'var(--color-slate-600)' }}>Your data is encrypted end-to-end</span>
      </div>
    </div>
  )
}

// ─── Screen 6: Match confirmation ─────────────────────────────────────────────

function MatchConfirmationScreen({
  consult,
  isFavourite,
  onViewExpert,
  tierId,
  format,
  onRematch,
  onStartChat,
  onScheduleCall,
}: {
  consult: PetContext
  isFavourite: boolean
  // Opens the expert's full profile (absent when the flow runs on its own)
  onViewExpert?: () => void
  tierId: ExpertTierId
  format: ConsultFormat
  onRematch: () => void
  onStartChat: () => void
  onScheduleCall: () => void
}) {
  const expert = consult.expert
  const tier = tiers[tierId]
  const isCall = format === 'call' && Boolean(tier.callPrice)
  const total = isCall && tier.callPrice ? tier.callPrice : tier.price

  return (
    <div className="flex flex-col flex-1 min-h-0 overflow-y-auto overscroll-contain px-6 pb-8 animate-fade-in">
      <div className="pt-2 pb-6">
        <p className="text-[11px] font-medium uppercase tracking-wide text-[var(--color-accent-text)]">
          Expert found
        </p>
        <h2 className="text-[var(--color-slate-100)] text-[17px] font-semibold leading-tight">
          Your expert is ready
        </h2>
      </div>

      <div className="rounded-3xl p-5 mb-4 border bg-[var(--color-slate-900)] border-[var(--color-slate-700)]">
        <div className="flex items-center gap-4 mb-5">
          <div className="relative flex-shrink-0">
            <ExpertPhoto expert={expert} className="w-16 h-16 rounded-2xl object-cover"/>
            <span className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full border-2 border-[var(--color-slate-900)] bg-[var(--color-slate-700)] flex items-center justify-center">
              <svg width="10" height="10" viewBox="0 0 10 10" fill="none" aria-hidden="true">
                <path d="M2 5l2 2 4-4" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </span>
          </div>
          <div className="min-w-0">
            {isFavourite && (
              <p className="text-[10px] font-semibold uppercase tracking-wide text-[var(--color-accent-text)]">One of your favourites</p>
            )}
            <h2 className="text-[17px] font-semibold truncate text-[var(--color-slate-100)]">{expert.name}</h2>
            <div className="flex items-center gap-2 mb-1">
              <p className="text-[12px] text-[var(--color-slate-400)]">{expert.title}</p>
              <TierBadge tierId={tierId} />
            </div>
            <p className="text-[11px] font-medium text-[var(--color-accent-text)]">
              {expert.rating} · {expert.reviewCount}
            </p>
            {onViewExpert && (
              <button type="button" onClick={onViewExpert} className="min-h-10 text-[12px] font-semibold text-[var(--color-accent-text)]">
                View full profile ›
              </button>
            )}
          </div>
        </div>

        <div className="rounded-2xl px-3 py-2 mb-4 flex items-center gap-2" style={{ background: 'var(--color-slate-800)' }}>
          <svg width="11" height="11" viewBox="0 0 11 11" fill="none">
            <path d="M5.5 1L3 2.5v3c0 2.5 1.5 4 2.5 4s2.5-1.5 2.5-4v-3L5.5 1z" stroke="var(--color-slate-600)" strokeWidth="1"/>
          </svg>
          <span className="text-[10px]" style={{ color: 'var(--color-slate-400)' }}>
            Matched as: <strong style={{ color: 'var(--color-slate-200)' }}>{tier.name}</strong> · £{total}
          </span>
        </div>

        <div className="rounded-2xl p-4 mb-4 bg-[var(--color-accent-soft)]">
          <p className="text-[10px] uppercase tracking-wide font-semibold mb-2 text-[var(--color-accent-text)]">
            Why this match
          </p>
          <p className="text-[12px] leading-relaxed text-[var(--color-slate-200)]">{consult.matchReason}</p>
        </div>

        <div className="space-y-3">
          {expert.verificationItems.map((item) => (
            <div key={item} className="flex items-center gap-2.5">
              <span className="w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0 bg-[var(--color-accent-soft)]">
                <svg width="10" height="10" viewBox="0 0 10 10" fill="none" aria-hidden="true">
                  <path d="M2 5l2 2 4-4" stroke="var(--color-accent)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </span>
              <span className="text-[12px] text-[var(--color-slate-200)]">{item}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="flex items-center justify-between rounded-2xl px-4 py-3 mb-5 bg-[var(--color-slate-800)]">
        <div>
          <p className="text-[10px] uppercase tracking-wide text-[var(--color-slate-600)]">Response time</p>
          <p className="text-[12px] font-semibold text-[var(--color-slate-200)]">Usually within 2 minutes</p>
        </div>
        <span className="flex items-center gap-1.5 text-[11px] font-semibold text-[var(--color-accent-text)]">
          <span className="w-2 h-2 rounded-full bg-[var(--color-accent)] animate-pulse"/>
          Online
        </span>
      </div>

      {/* Payment confirmation notice */}
      <div
        className="rounded-2xl px-4 py-3 mb-4 flex items-center gap-3 border"
        style={{ background: 'var(--color-slate-900)', borderColor: 'var(--color-slate-700)' }}
      >
        <div className="w-10 h-6 bg-[#1a1f71] rounded-md flex items-center justify-center flex-shrink-0">
          <span className="text-white text-[9px] font-black tracking-tight">VISA</span>
        </div>
        <p className="text-[12px] leading-snug text-[var(--color-slate-100)]">
          {isCall
            ? <>You'll pay <strong>£{total}</strong> to your Visa ending 4242 when you confirm a time.</>
            : <>Confirming will charge <strong>£{total}</strong> to your Visa ending 4242.</>}
        </p>
      </div>

      <button
        type="button"
        onClick={onRematch}
        className="w-full min-h-11 rounded-2xl mb-3 border border-[var(--color-slate-700)] text-[13px] font-semibold text-[var(--color-slate-400)]"
      >
        Show me someone else
      </button>
      {isCall ? (
        <AccentBtn onClick={onScheduleCall}>
          <svg width="15" height="15" viewBox="0 0 15 15" fill="none" aria-hidden="true">
            <rect x="1" y="3" width="13" height="11" rx="2" stroke="white" strokeWidth="1.4"/>
            <path d="M5 1v3M10 1v3M1 7h13" stroke="white" strokeWidth="1.4" strokeLinecap="round"/>
          </svg>
          Choose a time · £{total}
        </AccentBtn>
      ) : (
        <>
          <AccentBtn onClick={onStartChat}>
            Confirm &amp; pay £{total} · Start chat
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <rect x="2" y="6" width="12" height="9" rx="2" stroke="white" strokeWidth="1.6"/>
              <path d="M5 6V4.5a3 3 0 016 0V6" stroke="white" strokeWidth="1.6"/>
            </svg>
          </AccentBtn>
          {tier.callPrice && (
            <p className="text-center text-[11px] mt-2" style={{ color: 'var(--color-slate-600)' }}>
              You can switch to a call later. The chat fee counts toward it.
            </p>
          )}
        </>
      )}
    </div>
  )
}

// ─── Screen 7: Chat ───────────────────────────────────────────────────────────

function ChatScreen({
  consult,
  tierId,
  pets,
  speciesId,
  onBookCall,
  onComplete,
}: {
  consult: PetContext
  tierId: ExpertTierId
  pets: PetProfile[]
  speciesId: SpeciesId
  onBookCall: () => void
  onComplete: () => void
}) {
  const [input, setInput] = useState('')
  const messagesRef = useRef<HTMLDivElement>(null)
  const expert = consult.expert
  const [messages, setMessages] = useState<{ from: 'user' | 'expert'; text: string }[]>([
    {
      from: 'user',
      text: expert.clientMessage,
    },
    {
      from: 'expert',
      text: expert.expertMessage,
    },
  ])

  useEffect(() => {
    const messageList = messagesRef.current
    if (!messageList) return
    messageList.scrollTo({ top: messageList.scrollHeight, behavior: 'smooth' })
  }, [messages])

  function sendMessage() {
    if (!input.trim()) return
    setMessages((m) => [...m, { from: 'user', text: input }])
    setInput('')
  }

  return (
    <div className="flex flex-col flex-1 min-h-0 animate-fade-in">
      {/* Expert header — structural panel */}
      <div className="flex-shrink-0 px-5 py-3 border-b" style={{ background: 'var(--color-ground-deep)', borderColor: 'var(--color-slate-900)' }}>
        <div className="flex items-center gap-3 mb-3">
          <div className="flex items-center gap-3 flex-1 min-w-0">
            <div className="relative">
              <div className="w-11 h-11 rounded-full overflow-hidden bg-[var(--color-slate-800)]">
                <ExpertPhoto expert={expert} className="w-full h-full object-cover"/>
              </div>
              {/* Online dot — accent, communicates live/active state */}
              <div
                className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full border-2"
                style={{ background: 'var(--color-accent)', borderColor: 'var(--color-ground-deep)' }}
              />
            </div>

            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                <p className="text-[var(--color-slate-100)] text-[14px] font-semibold truncate">{expert.name}</p>
                <TierBadge tierId={tierId} />
              </div>
              <p className="text-[11px] truncate" style={{ color: 'var(--color-slate-400)' }}>
                {expert.title} · {expert.credentials}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-shrink-0">
            {tiers[tierId].callPrice && (
              <button
                type="button"
                onClick={onBookCall}
                className="min-h-10 px-3 rounded-xl border text-[11px] font-semibold flex items-center gap-1.5"
                style={{ background: 'var(--color-accent-soft)', borderColor: 'var(--color-accent-border)', color: 'var(--color-accent-text)' }}
              >
                <svg width="11" height="11" viewBox="0 0 11 11" fill="none" aria-hidden="true">
                  <rect x="0.5" y="2" width="10" height="8.5" rx="1.5" stroke="currentColor" strokeWidth="1.2"/>
                  <path d="M3.5 0.5v2M7.5 0.5v2M0.5 5h10" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/>
                </svg>
                Book call
              </button>
            )}
            <button
              type="button"
              onClick={onComplete}
              className="min-h-10 px-3 rounded-xl border flex-shrink-0 text-[11px] font-semibold"
              style={{ background: 'var(--color-slate-800)', borderColor: 'var(--color-slate-700)' }}
            >
              End
            </button>
          </div>
        </div>

        {/* Stats row — structural only */}
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-1.5">
            <svg width="11" height="11" viewBox="0 0 11 11" fill="#f59e0b">
              <path d="M5.5 1l1.2 2.5L9.5 4 7.5 6l.5 3L5.5 7.5 3 9l.5-3L1.5 4l2.8-.5z"/>
            </svg>
            <span className="text-[var(--color-slate-100)] text-[12px] font-semibold">{expert.rating}</span>
            <span className="text-[11px]" style={{ color: 'var(--color-slate-600)' }}>({expert.reviewCount})</span>
          </div>
          <div className="w-px h-3" style={{ background: 'var(--color-slate-700)' }}/>
          <span className="text-[11px]" style={{ color: 'var(--color-slate-400)' }}>{expert.location}</span>
          <div className="w-px h-3" style={{ background: 'var(--color-slate-700)' }}/>
          {/* Live indicator — accent for "active" meaning */}
          <div className="flex items-center gap-1">
            <div
              className="w-1.5 h-1.5 rounded-full animate-pulse"
              style={{ background: 'var(--color-accent)' }}
            />
            <span className="text-[11px] font-medium" style={{ color: 'var(--color-logo-wordmark)' }}>Online now</span>
          </div>
        </div>
      </div>

      <PetStrip pets={pets} speciesId={speciesId} sharedWith={expert.firstName} />

      {/* Messages */}
      <div ref={messagesRef} className="flex-1 overflow-y-auto overscroll-contain px-5 py-5 space-y-4 min-h-0">
        <div className="flex items-center gap-3 my-1">
          <div className="flex-1 h-px" style={{ background: 'var(--color-slate-900)' }}/>
          <span className="text-[10px] font-medium" style={{ color: 'var(--color-slate-600)' }}>Today, 14:23</span>
          <div className="flex-1 h-px" style={{ background: 'var(--color-slate-900)' }}/>
        </div>
        <p className="text-center text-[10px] leading-relaxed px-4" style={{ color: 'var(--color-slate-600)' }}>
          Experts may use research tools to prepare. Every reply is written by your expert.
        </p>

        {messages.map((msg, i) => (
          <div
            key={i}
            className={`flex ${msg.from === 'user' ? 'justify-end' : 'justify-start'} animate-chat-in`}
            style={{ animationDelay: `${i * 0.12}s` }}
          >
            {msg.from === 'expert' && (
              <div className="w-7 h-7 rounded-full overflow-hidden flex-shrink-0 mr-2 mt-1 bg-[var(--color-slate-800)]">
                <ExpertPhoto expert={expert} className="w-full h-full object-cover"/>
              </div>
            )}

            <div
              className={`max-w-[82%] rounded-2xl px-4 py-3 text-[13px] leading-[1.65] ${
                msg.from === 'user' ? 'rounded-br-md' : 'rounded-bl-md'
              }`}
              style={
                msg.from === 'user'
                  ? { background: 'var(--color-accent)', color: 'white' }
                  : { background: 'var(--color-slate-900)', color: 'var(--color-slate-200)', border: '1px solid var(--color-slate-800)' }
              }
            >
              {msg.text.split('\n\n').map((para, j) => (
                <p key={j} className={j > 0 ? 'mt-2.5' : ''}>{para}</p>
              ))}
              <p
                className={`text-[10px] mt-1.5 ${msg.from === 'user' ? 'text-right' : ''}`}
                style={{ color: msg.from === 'user' ? 'rgba(255,255,255,0.55)' : 'var(--color-slate-600)' }}
              >
                {msg.from === 'user' ? '14:23 · Sent' : `14:24 · ${expert.firstName}`}
              </p>
            </div>
          </div>
        ))}

        {/* Typing indicator — structural panel */}
        <div className="flex items-end gap-2">
          <div className="w-7 h-7 rounded-full overflow-hidden flex-shrink-0 bg-[var(--color-slate-800)]">
            <ExpertPhoto expert={expert} className="w-full h-full object-cover"/>
          </div>
          <div className="rounded-2xl rounded-bl-md px-4 py-3 border" style={{ background: 'var(--color-slate-900)', borderColor: 'var(--color-slate-800)' }}>
            <div className="flex gap-1.5 items-center">
              <div className="w-1.5 h-1.5 rounded-full dot-1" style={{ background: 'var(--color-slate-400)' }}/>
              <div className="w-1.5 h-1.5 rounded-full dot-2" style={{ background: 'var(--color-slate-400)' }}/>
              <div className="w-1.5 h-1.5 rounded-full dot-3" style={{ background: 'var(--color-slate-400)' }}/>
            </div>
          </div>
        </div>
      </div>

      {/* Encryption notice — structural, no accent */}
      <div
        className="flex-shrink-0 flex items-center justify-center gap-1.5 py-2 border-t border-b"
        style={{ background: 'var(--color-ground-deep)', borderColor: 'var(--color-slate-900)' }}
      >
        <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
          <path d="M5 1L2 2.5v3C2 8 3.5 9.5 5 9.5S8 8 8 5.5v-3L5 1z" stroke="var(--color-slate-600)" strokeWidth="1.1"/>
        </svg>
        <span className="text-[10px]" style={{ color: 'var(--color-slate-600)' }}>
          End-to-end encrypted · Stripe-secured payment
        </span>
      </div>

      {/* Input bar */}
      <div className="flex-shrink-0 px-4 py-3 flex items-end gap-2" style={{ background: 'var(--color-ground-base)' }}>
        <button
          type="button"
          aria-label="Add attachment"
          className="w-11 h-11 rounded-full flex items-center justify-center flex-shrink-0 border"
          style={{ background: 'var(--color-slate-900)', borderColor: 'var(--color-slate-700)' }}
        >
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
            <path d="M8 2v12M2 8h12" stroke="var(--color-slate-400)" strokeWidth="1.6" strokeLinecap="round"/>
          </svg>
        </button>

        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && sendMessage()}
          placeholder={`Reply to ${expert.firstName}…`}
          aria-label={`Message ${expert.firstName}`}
          className="flex-1 min-w-0 h-11 text-[var(--color-slate-100)] text-[13px] rounded-2xl px-4 outline-none transition-colors duration-200"
          style={{ background: 'var(--color-ground-deep)', border: '1px solid var(--color-slate-700)' }}
          onFocus={(e) => (e.currentTarget.style.borderColor = 'var(--color-accent)')}
          onBlur={(e) => (e.currentTarget.style.borderColor = 'var(--color-slate-700)')}
        />

        {/* Send — accent CTA, only interactive affordance in the bar */}
        <button
          type="button"
          onClick={sendMessage}
          disabled={!input.trim()}
          aria-label="Send message"
          className="w-11 h-11 rounded-full flex items-center justify-center flex-shrink-0 transition-colors duration-150 disabled:opacity-40 disabled:cursor-not-allowed"
          style={{ background: 'var(--color-accent)' }}
          onMouseEnter={(e) => (e.currentTarget.style.background = 'var(--color-accent-hover)')}
          onMouseLeave={(e) => (e.currentTarget.style.background = 'var(--color-accent)')}
        >
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
            <path d="M14 8L2 2l3 6-3 6z" fill="white"/>
          </svg>
        </button>
      </div>
    </div>
  )
}

// ─── Screen 8: Consultation complete ──────────────────────────────────────────

function ConsultationCompleteScreen({
  consult,
  onViewExpert,
  suggestions,
  tierId,
  onHistory,
  onHome,
}: {
  consult: PetContext
  onViewExpert?: () => void
  // The suggested reminders block, already built by the caller (null when there are none)
  suggestions: ReactNode
  tierId: ExpertTierId
  onHistory: () => void
  onHome: () => void
}) {
  const expert = consult.expert
  const tier = tiers[tierId]

  return (
    <div className="flex flex-col flex-1 min-h-0 overflow-y-auto overscroll-contain px-6 pb-8 animate-fade-in">
      <div className="flex flex-col items-center text-center pt-4 pb-7">
        <div className="w-12 h-12 rounded-full flex items-center justify-center mb-4 bg-[var(--color-accent)]">
          <svg width="22" height="22" viewBox="0 0 22 22" fill="none" aria-hidden="true">
            <path d="M5 11l4 4 8-8" stroke="white" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </div>
        <p className="text-[11px] uppercase tracking-wide font-semibold mb-2 text-[var(--color-accent-text)]">
          Consultation complete
        </p>
        <h2 className="font-display text-[30px] leading-tight text-[var(--color-slate-100)]">
          Your written outcome
        </h2>
      </div>

      <div className="rounded-3xl p-5 mb-4 border bg-[var(--color-slate-900)] border-[var(--color-slate-700)]">
        <div className="flex items-center gap-3 mb-4 pb-4 border-b border-[var(--color-slate-700)]">
          <ExpertPhoto expert={expert} className="w-10 h-10 rounded-xl object-cover"/>
          <div>
            {onViewExpert ? (
              <button type="button" onClick={onViewExpert} className="text-[13px] font-semibold underline underline-offset-2 text-[var(--color-slate-100)]">
                {expert.name}
              </button>
            ) : (
              <p className="text-[13px] font-semibold text-[var(--color-slate-100)]">{expert.name}</p>
            )}
            <div className="flex items-center gap-2">
              <p className="text-[10px] text-[var(--color-slate-400)]">{expert.title}</p>
              <TierBadge tierId={tierId} />
            </div>
          </div>
        </div>
        <p className="text-[10px] uppercase tracking-wide font-semibold mb-2 text-[var(--color-slate-400)]">
          Expert summary
        </p>
        <p className="text-[12px] leading-[1.65] text-[var(--color-slate-200)]">{consult.consultationSummary}</p>
      </div>

      <div className="rounded-2xl p-4 mb-4 bg-[var(--color-slate-900)]">
        <p className="text-[10px] uppercase tracking-wide font-semibold mb-3 text-[var(--color-slate-400)]">
          Recommended next steps
        </p>
        <div className="space-y-3">
          {consult.nextSteps.map((step, index) => (
            <div key={step} className="flex items-start gap-3">
              <span className="w-5 h-5 rounded-full flex-shrink-0 flex items-center justify-center text-[10px] font-bold bg-[var(--color-accent-soft)] text-[var(--color-accent-text)]">
                {index + 1}
              </span>
              <span className="text-[12px] leading-relaxed text-[var(--color-slate-200)]">{step}</span>
            </div>
          ))}
        </div>
      </div>

      {suggestions}

      {/* Receipt */}
      <div className="rounded-2xl p-4 mb-4 border border-[var(--color-slate-700)]" style={{ background: 'var(--color-slate-900)' }}>
        <p className="text-[10px] uppercase tracking-wide font-semibold mb-3" style={{ color: 'var(--color-slate-400)' }}>Receipt</p>
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px]" style={{ color: 'var(--color-slate-400)' }}>Expert level</span>
            <TierBadge tierId={tierId} size="md" />
          </div>
          <div className="flex items-center justify-between">
            <span className="text-[11px]" style={{ color: 'var(--color-slate-400)' }}>Consultation fee</span>
            <span className="text-[12px] font-semibold" style={{ color: 'var(--color-slate-100)' }}>£{tier.price.toFixed(2)}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-[11px]" style={{ color: 'var(--color-slate-400)' }}>Expert payout</span>
            <span className="text-[11px]" style={{ color: 'var(--color-slate-400)' }}>£{tier.expertPayout.toFixed(2)}</span>
          </div>
        </div>
      </div>


      <a
        href="https://tally.so/r/yXPWe6"
        target="_blank"
        rel="noopener noreferrer"
        className="w-full min-h-13 mt-2 mb-3 rounded-2xl bg-[var(--color-accent)] hover:bg-[var(--color-accent-hover)] text-white text-[15px] font-semibold flex items-center justify-center gap-2 transition-colors"
      >
        Share your feedback
        <svg width="15" height="15" viewBox="0 0 16 16" fill="none" aria-hidden="true">
          <path d="M3 8h10M9 4l4 4-4 4" stroke="white" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
      </a>
      <p className="text-center text-[10px] text-[var(--color-slate-600)] mb-5">Takes 2 minutes — helps us build this properly</p>

      <AccentBtn onClick={onHistory} className="mt-auto">View consultations</AccentBtn>
      <button
        type="button"
        onClick={onHome}
        className="w-full min-h-11 mt-3 rounded-2xl text-[12px] font-semibold text-[var(--color-slate-400)]"
      >
        Start a new request
      </button>
    </div>
  )
}

// ─── Screen 9: Consultation history ───────────────────────────────────────────

function ConsultationHistoryScreen({
  consult,
  tierId,
  complete,
  upcomingSlots,
  onOpen,
  onViewCall,
  onNewRequest,
}: {
  consult: PetContext
  tierId: ExpertTierId
  complete: boolean
  upcomingSlots: CallSlot[]
  onOpen: () => void
  onViewCall: (slotId: string) => void
  onNewRequest: () => void
}) {
  const expert = consult.expert

  return (
    <div className="flex flex-col flex-1 min-h-0 overflow-y-auto overscroll-contain px-6 pb-8 animate-fade-in">
      <div className="pt-2 pb-7">
        <h2 className="font-display text-[30px] text-[var(--color-slate-100)]">Consultations</h2>
      </div>

      {/* Upcoming call cards */}
      {upcomingSlots.length > 0 && (
        <div className="mb-4 space-y-2">
          {upcomingSlots.map((slot) => (
            <button
              key={slot.id}
              type="button"
              onClick={() => onViewCall(slot.id)}
              className="w-full rounded-3xl p-5 border text-left"
              style={{ background: 'var(--color-accent-soft)', borderColor: 'var(--color-accent-border)' }}
            >
              <span className="flex items-center justify-between mb-3">
                <span className="text-[10px] uppercase tracking-wide font-semibold text-[var(--color-accent-text)]">
                  Upcoming call
                </span>
                <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
                  <path d="M5 3l4 4-4 4" stroke="var(--color-accent-text)" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </span>
              <span className="flex items-center gap-3">
                <ExpertPhoto expert={expert} className="w-10 h-10 rounded-xl object-cover"/>
                <span className="min-w-0">
                  <span className="block text-[13px] font-semibold truncate text-[var(--color-slate-100)]">{expert.name}</span>
                  <span className="block text-[11px] mt-0.5 text-[var(--color-accent-text)]">
                    {slot.dayLabel} · {slot.timeLabel}
                  </span>
                </span>
              </span>
            </button>
          ))}
        </div>
      )}

      <div className="flex gap-2 mb-5 flex-wrap">
        <span className="rounded-full px-3 py-1.5 text-[11px] font-semibold bg-[var(--color-accent-soft)] text-[var(--color-accent-text)]">
          {complete ? 'Completed' : 'Active'}
        </span>
        <TierBadge tierId={tierId} size="md" />
      </div>

      <button
        type="button"
        onClick={onOpen}
        className="w-full rounded-3xl p-5 border text-left bg-[var(--color-slate-900)] border-[var(--color-slate-700)]"
      >
        <span className="flex items-center gap-3 mb-4">
          <ExpertPhoto expert={expert} className="w-12 h-12 rounded-xl object-cover"/>
          <span className="min-w-0">
            <span className="block text-[14px] font-semibold truncate text-[var(--color-slate-100)]">{expert.name}</span>
            <span className="block text-[11px] text-[var(--color-slate-400)]">{consult.petLabel}</span>
          </span>
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" className="ml-auto flex-shrink-0" aria-hidden="true">
            <path d="M6 4l4 4-4 4" stroke="var(--color-slate-400)" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </span>
        <span className="block text-[12px] leading-relaxed mb-4 text-[var(--color-slate-200)]">
          {complete ? consult.consultationSummary : `Your secure consultation with ${expert.firstName} is active.`}
        </span>
        <span className="flex items-center justify-between pt-3 border-t border-[var(--color-slate-700)]">
          <span className="text-[10px] text-[var(--color-slate-600)]">Today</span>
          <span className="text-[11px] font-semibold text-[var(--color-accent-text)]">
            {complete ? 'View outcome' : 'Open chat'}
          </span>
        </span>
      </button>

      <button
        type="button"
        onClick={onNewRequest}
        className="w-full min-h-12 mt-auto rounded-2xl border border-[var(--color-slate-700)] bg-[var(--color-slate-900)] text-[13px] font-semibold text-[var(--color-slate-200)]"
      >
        Start a new request
      </button>
    </div>
  )
}

// ─── Call screens ─────────────────────────────────────────────────────────────

function CallSlotsScreen({
  expert,
  tierId,
  fromChat,
  onSelect,
}: {
  expert: PetContext['expert']
  tierId: ExpertTierId
  fromChat: boolean
  onSelect: (slot: CallSlot) => void
}) {
  const tier = tiers[tierId]
  const callPrice = tier.callPrice!
  const topUp = callPrice - tier.price
  // The matched expert's free times from their weekly hours
  const [slots] = useState(() => generateSlots(expert.weeklyHours, expert.name))
  const grouped = groupSlotsByDay(slots)
  const [activeDayIndex, setActiveDayIndex] = useState(0)
  const [selected, setSelected] = useState<string | null>(null)
  const selectedSlot = slots.find((s) => s.id === selected) ?? null
  const activeGroup = grouped[activeDayIndex]

  return (
    <div className="flex flex-col flex-1 min-h-0 animate-fade-in">
      {/* Header */}
      <div className="flex-shrink-0 px-6 pt-2 pb-4">
        <p className="text-[11px] font-medium uppercase tracking-wide mb-1" style={{ color: 'var(--color-slate-600)' }}>
          30-min call
        </p>
        <h2 className="text-[var(--color-slate-100)] text-[17px] font-semibold leading-tight">
          {expert.firstName}'s free times
        </h2>
        <p className="text-[11px] mt-1" style={{ color: 'var(--color-slate-400)' }}>
          Free cancellation up to 24 hours before. To change the time, cancel and book again.
        </p>
      </div>

      {/* Day strip */}
      <div className="flex-shrink-0 flex gap-2 overflow-x-auto px-6 pb-4" style={{ scrollbarWidth: 'none' }}>
        {grouped.map(({ dayLabel }, i) => {
          const [dayName, date, month] = dayLabel.split(' ')
          const active = activeDayIndex === i
          return (
            <button
              key={dayLabel}
              type="button"
              onClick={() => { setActiveDayIndex(i); setSelected(null) }}
              className="flex-shrink-0 flex flex-col items-center rounded-2xl px-3 py-2.5 border min-w-[52px] transition-colors"
              style={{
                background: active ? 'var(--color-accent-soft)' : 'var(--color-slate-900)',
                borderColor: active ? 'var(--color-accent)' : 'var(--color-slate-700)',
              }}
            >
              <span className="text-[10px] font-semibold uppercase" style={{ color: active ? 'var(--color-accent-text)' : 'var(--color-slate-400)' }}>
                {dayName.slice(0, 3)}
              </span>
              <span className="text-[16px] font-bold leading-tight" style={{ color: active ? 'var(--color-slate-100)' : 'var(--color-slate-200)' }}>
                {date}
              </span>
              <span className="text-[9px]" style={{ color: active ? 'var(--color-accent-text)' : 'var(--color-slate-600)' }}>
                {month}
              </span>
            </button>
          )
        })}
      </div>

      {/* Time slots for selected day */}
      <div className="flex-1 overflow-y-auto overscroll-contain px-6 pb-4">
        {fromChat && (
          <div className="rounded-2xl px-4 py-3 mb-4 border" style={{ background: 'var(--color-accent-soft)', borderColor: 'var(--color-accent-border)' }}>
            <p className="text-[12px] leading-snug" style={{ color: 'var(--color-slate-200)' }}>
              Your £{tier.price} chat payment counts toward this call.{' '}
              <strong style={{ color: 'var(--color-slate-100)' }}>You'll only be charged £{topUp} more.</strong>
            </p>
          </div>
        )}

        {grouped.length === 0 && (
          <p className="text-[12px] leading-relaxed" style={{ color: 'var(--color-slate-400)' }}>
            {expert.firstName} has no free times in the next 7 days. You can chat instead, or try another expert.
          </p>
        )}
        <p className="text-[12px] font-semibold mb-3 text-[var(--color-slate-100)]">
          {activeGroup?.dayLabel}
        </p>
        <div className="grid grid-cols-3 gap-2">
          {activeGroup?.slots.map((slot) => {
            const active = selected === slot.id
            return (
              <button
                key={slot.id}
                type="button"
                onClick={() => setSelected(slot.id)}
                aria-pressed={active}
                className="rounded-xl py-3 border text-[12px] font-semibold transition-colors"
                style={{
                  background: active ? 'var(--color-accent-soft)' : 'var(--color-slate-900)',
                  borderColor: active ? 'var(--color-accent)' : 'var(--color-slate-700)',
                  color: active ? 'var(--color-accent-text)' : 'var(--color-slate-200)',
                }}
              >
                {slot.timeLabel}
              </button>
            )
          })}
        </div>
      </div>

      {/* CTA */}
      <div className="flex-shrink-0 px-6 pb-8 pt-3 border-t" style={{ borderColor: 'var(--color-slate-800)' }}>
        <AccentBtn
          onClick={() => selectedSlot && onSelect(selectedSlot)}
          disabled={!selected}
        >
          Continue to payment
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
            <path d="M3 8h10M9 4l4 4-4 4" stroke="white" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </AccentBtn>
      </div>
    </div>
  )
}

function CallConfirmScreen({
  consult,
  tierId,
  slot,
  fromChat,
  onNext,
}: {
  consult: PetContext
  tierId: ExpertTierId
  slot: CallSlot
  fromChat: boolean
  onNext: () => void
}) {
  const [agreed, setAgreed] = useState(false)
  const tier = tiers[tierId]
  const callPrice = tier.callPrice!
  const chargeAmount = fromChat ? callPrice - tier.price : callPrice

  return (
    <div className="flex flex-col flex-1 min-h-0 overflow-y-auto overscroll-contain px-6 pb-8 animate-fade-in">
      <div className="pt-2 pb-4">
        <p className="text-[11px] font-medium uppercase tracking-wide mb-1" style={{ color: 'var(--color-slate-600)' }}>
          Confirm booking
        </p>
        <h2 className="text-[var(--color-slate-100)] text-[17px] font-semibold leading-tight">
          Review &amp; pay
        </h2>
      </div>

      {/* Booking summary */}
      <div className="rounded-3xl p-5 mb-4 border" style={{ background: 'var(--color-slate-900)', borderColor: 'var(--color-slate-700)' }}>
        <div className="flex items-center gap-3 mb-4 pb-4 border-b" style={{ borderColor: 'var(--color-slate-800)' }}>
          <ExpertPhoto expert={consult.expert} className="w-12 h-12 rounded-xl object-cover flex-shrink-0"/>
          <div className="min-w-0">
            <p className="text-[14px] font-semibold text-[var(--color-slate-100)] truncate">{consult.expert.name}</p>
            <p className="text-[11px]" style={{ color: 'var(--color-slate-400)' }}>{consult.expert.title}</p>
          </div>
        </div>
        <div className="space-y-3">
          {[
            { label: 'Date', value: slot.dayLabel },
            { label: 'Time', value: slot.timeLabel },
            { label: 'Duration', value: '30 minutes' },
          ].map(({ label, value }) => (
            <div key={label} className="flex items-center justify-between">
              <span className="text-[12px]" style={{ color: 'var(--color-slate-400)' }}>{label}</span>
              <span className="text-[12px] font-medium text-[var(--color-slate-100)]">{value}</span>
            </div>
          ))}
        </div>
      </div>

      <p className="text-[11px] mb-4 -mt-1" style={{ color: 'var(--color-slate-400)' }}>
        Calls are recorded for your safety and stored securely. {freeCancellationLabel(slot.date)}.
      </p>

      {/* Price summary */}
      <div className="rounded-2xl p-4 mb-4 border" style={{ background: 'var(--color-slate-900)', borderColor: 'var(--color-slate-700)' }}>
        {fromChat && (
          <div className="flex items-center justify-between mb-2.5 pb-2.5 border-b" style={{ borderColor: 'var(--color-slate-800)' }}>
            <span className="text-[12px]" style={{ color: 'var(--color-slate-400)' }}>Chat already paid</span>
            <span className="text-[12px] font-medium" style={{ color: 'var(--color-slate-400)' }}>−£{tier.price}</span>
          </div>
        )}
        <div className="flex items-center justify-between">
          <span className="text-[13px] font-semibold text-[var(--color-slate-100)]">{fromChat ? 'Top-up today' : 'Total today'}</span>
          <span className="text-[17px] font-bold" style={{ color: 'var(--color-logo-wordmark)' }}>£{chargeAmount}</span>
        </div>
        {fromChat && (
          <p className="text-[10px] mt-1.5" style={{ color: 'var(--color-slate-600)' }}>
            Total call value £{callPrice} · £{tier.price} paid via chat
          </p>
        )}
      </div>

      {/* Card */}
      <div className="rounded-2xl px-4 py-3 mb-4 flex items-center gap-3 border" style={{ background: 'var(--color-ground-deep)', borderColor: 'var(--color-slate-700)' }}>
        <div className="w-10 h-6 bg-[#1a1f71] rounded-md flex items-center justify-center flex-shrink-0">
          <span className="text-white text-[9px] font-black tracking-tight">VISA</span>
        </div>
        <p className="text-[12px] leading-snug text-[var(--color-slate-100)]">
          Confirming will charge <strong>£{chargeAmount}</strong> to your Visa ending 4242.
        </p>
      </div>

      {/* Terms */}
      <button onClick={() => setAgreed(!agreed)} className="flex items-start gap-3 mb-6 text-left">
        <div
          className="w-5 h-5 rounded-md border-2 flex items-center justify-center flex-shrink-0 mt-0.5 transition-all duration-150"
          style={{ background: agreed ? 'var(--color-accent)' : 'transparent', borderColor: agreed ? 'var(--color-accent)' : 'var(--color-slate-700)' }}
        >
          {agreed && (
            <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
              <path d="M2 5l2.5 2.5 3.5-4" stroke="white" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          )}
        </div>
        <p className="text-[12px] leading-[1.55]" style={{ color: 'var(--color-slate-400)' }}>
          I agree to the call being recorded for quality and auditing purposes. I have read the{' '}
          <span className="underline" style={{ color: 'var(--color-logo-wordmark)' }}>Terms of Service</span>.
        </p>
      </button>

      <AccentBtn onClick={onNext} disabled={!agreed}>
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
          <rect x="2" y="6" width="12" height="9" rx="2" stroke="white" strokeWidth="1.6"/>
          <path d="M5 6V4.5a3 3 0 016 0V6" stroke="white" strokeWidth="1.6"/>
        </svg>
        Confirm &amp; pay £{chargeAmount}
      </AccentBtn>
      <p className="text-center text-[11px] mt-3" style={{ color: 'var(--color-slate-600)' }}>
        Secured by Stripe · 256-bit TLS encryption
      </p>
    </div>
  )
}

function CallUpcomingScreen({
  consult,
  tierId,
  slot,
  refund,
  fromChat,
  pets,
  speciesId,
  onCancel,
  onJoin,
}: {
  consult: PetContext
  tierId: ExpertTierId
  slot: CallSlot
  // What a cancellation would refund while it's still free (the top-up, for a call from a chat)
  refund: number
  fromChat: boolean
  pets: PetProfile[]
  speciesId: SpeciesId
  onCancel: () => void
  onJoin: () => void
}) {
  const expert = consult.expert
  const [now, setNow] = useState(() => new Date())
  const [confirmCancel, setConfirmCancel] = useState(false)
  const refundable = canCancelFree(slot.date, now)

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 30_000)
    return () => clearInterval(t)
  }, [])

  const msUntil = slot.date.getTime() - now.getTime()
  const canJoin = msUntil <= 5 * 60 * 1000 // within 5 min of start time

  return (
    <div className="flex flex-col flex-1 min-h-0 overflow-y-auto overscroll-contain px-6 pb-8 animate-fade-in">
      <div className="pt-2 pb-6">
        <p className="text-[11px] font-medium uppercase tracking-wide" style={{ color: 'var(--color-accent-text)' }}>
          Booking confirmed
        </p>
        <h2 className="text-[var(--color-slate-100)] text-[17px] font-semibold leading-tight">
          Your call is scheduled
        </h2>
      </div>

      <div className="-mx-6 mb-4 border-t border-[var(--color-slate-800)]">
        <PetStrip pets={pets} speciesId={speciesId} sharedWith={expert.firstName} />
      </div>

      {/* Call card */}
      <div className="rounded-3xl p-5 mb-4 border" style={{ background: 'var(--color-slate-900)', borderColor: 'var(--color-slate-700)' }}>
        <div className="flex items-center gap-4 mb-5">
          <div className="relative flex-shrink-0">
            <ExpertPhoto expert={expert} className="w-16 h-16 rounded-2xl object-cover"/>
          </div>
          <div className="min-w-0">
            <h2 className="text-[17px] font-semibold truncate text-[var(--color-slate-100)]">{expert.name}</h2>
            <p className="text-[12px]" style={{ color: 'var(--color-slate-400)' }}>{expert.title}</p>
            <TierBadge tierId={tierId} />
          </div>
        </div>

        <div className="space-y-3">
          {([
            {
              svg: <svg width="15" height="15" viewBox="0 0 15 15" fill="none" aria-hidden="true"><rect x="1" y="2.5" width="13" height="11.5" rx="2" stroke="var(--color-slate-400)" strokeWidth="1.3"/><path d="M1 6h13M5 1v3M10 1v3" stroke="var(--color-slate-400)" strokeWidth="1.3" strokeLinecap="round"/></svg>,
              label: slot.dayLabel,
            },
            {
              svg: <svg width="15" height="15" viewBox="0 0 15 15" fill="none" aria-hidden="true"><circle cx="7.5" cy="7.5" r="6" stroke="var(--color-slate-400)" strokeWidth="1.3"/><path d="M7.5 4.5v3l2 1.5" stroke="var(--color-slate-400)" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round"/></svg>,
              label: slot.timeLabel + ' · 30 minutes',
            },
            {
              svg: <svg width="15" height="15" viewBox="0 0 15 15" fill="none" aria-hidden="true"><rect x="5" y="1" width="5" height="8" rx="2.5" stroke="var(--color-slate-400)" strokeWidth="1.3"/><path d="M2.5 7.5a5 5 0 0010 0M7.5 12.5v2" stroke="var(--color-slate-400)" strokeWidth="1.3" strokeLinecap="round"/></svg>,
              label: 'In-app call · recorded for auditing',
            },
            {
              svg: <svg width="15" height="15" viewBox="0 0 15 15" fill="none" aria-hidden="true"><path d="M2 7.5l3.5 3.5L13 3.5" stroke="var(--color-slate-400)" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round"/></svg>,
              label: freeCancellationLabel(slot.date, now),
            },
          ] as { svg: React.ReactNode; label: string }[]).map(({ svg, label }) => (
            <div key={label} className="flex items-center gap-3">
              <span className="flex-shrink-0 w-5 flex items-center justify-center">{svg}</span>
              <span className="text-[13px] text-[var(--color-slate-200)]">{label}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="rounded-2xl px-4 py-3 mb-6 border" style={{ background: 'var(--color-slate-800)', borderColor: 'var(--color-slate-700)' }}>
        <p className="text-[11px] leading-relaxed" style={{ color: 'var(--color-slate-400)' }}>
          {canJoin
            ? 'Your expert is ready. Tap below to join.'
            : "You'll be notified 15 minutes before the call. Join from this screen when it's time."}
        </p>
      </div>

      {canJoin ? (
        <AccentBtn onClick={onJoin}>
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
            <path d="M4 3l9 5-9 5V3z" fill="white"/>
          </svg>
          Join call
        </AccentBtn>
      ) : (
        <>
          <button
            type="button"
            disabled
            className="w-full py-4 rounded-2xl text-[15px] font-semibold opacity-40 cursor-not-allowed border"
            style={{ background: 'var(--color-slate-900)', borderColor: 'var(--color-slate-700)', color: 'var(--color-slate-400)' }}
          >
            Available {slot.dayLabel} at {slot.timeLabel}
          </button>
          <button
            type="button"
            onClick={onJoin}
            className="text-center text-[11px] mt-3 w-full"
            style={{ color: 'var(--color-slate-600)' }}
          >
            Demo — join now
          </button>
        </>
      )}

      <button
        type="button"
        onClick={() => setConfirmCancel(true)}
        className="w-full min-h-11 mt-4 rounded-2xl text-[12px] font-semibold text-[var(--color-slate-400)]"
      >
        Cancel call
      </button>

      {confirmCancel && (
        <Sheet label="Cancel this call?" onClose={() => setConfirmCancel(false)}>
          <p className="text-[15px] leading-snug font-semibold mb-2 text-[var(--color-slate-100)]">
            {refundable
              ? `Cancel your call with ${expert.name} on ${slot.dayLabel} at ${slot.timeLabel}?`
              : 'Cancel this call?'}
          </p>
          <p className="text-[13px] leading-relaxed mb-6 text-[var(--color-slate-400)]">
            {refundable
              ? `You'll get a full refund of £${refund}.${fromChat ? ' That is the extra you paid for the call; your chat stays paid for.' : ''}`
              : "It's less than 24 hours before your call, so this can't be refunded."}
          </p>
          <AccentBtn onClick={() => setConfirmCancel(false)} className="mb-3">Keep my call</AccentBtn>
          <button
            type="button"
            onClick={onCancel}
            className="w-full min-h-12 rounded-2xl border text-[13px] font-semibold border-[var(--color-slate-700)] bg-[var(--color-slate-900)] text-[var(--color-slate-200)]"
          >
            Cancel call
          </button>
        </Sheet>
      )}
    </div>
  )
}

function CallActiveScreen({
  consult,
  pets,
  speciesId,
  onComplete,
}: {
  consult: PetContext
  tierId: ExpertTierId
  pets: PetProfile[]
  speciesId: SpeciesId
  onComplete: () => void
}) {
  const expert = consult.expert
  const [muted, setMuted] = useState(false)
  const [speakerOn, setSpeakerOn] = useState(true)
  const [elapsed, setElapsed] = useState(0)

  useEffect(() => {
    const interval = setInterval(() => setElapsed((e) => e + 1), 1000)
    return () => clearInterval(interval)
  }, [])

  const mins = Math.floor(elapsed / 60).toString().padStart(2, '0')
  const secs = (elapsed % 60).toString().padStart(2, '0')
  const remaining = Math.max(0, 1800 - elapsed)
  const remMins = Math.floor(remaining / 60).toString().padStart(2, '0')
  const remSecs = (remaining % 60).toString().padStart(2, '0')

  return (
    <div className="flex flex-col flex-1 min-h-0 animate-fade-in" style={{ background: 'var(--color-ground-deep)' }}>
      <PetStrip pets={pets} speciesId={speciesId} sharedWith={expert.firstName} />
      {/* Expert info */}
      <div className="flex flex-col items-center pt-10 pb-6 px-6">
        <div className="relative mb-4">
          <ExpertPhoto expert={expert} className="w-24 h-24 rounded-3xl object-cover"/>
          <span className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full border-2 border-[var(--color-ground-deep)] bg-[var(--color-accent)]"/>
        </div>
        <h2 className="text-[19px] font-semibold text-[var(--color-slate-100)] mb-1">{expert.name}</h2>
        <p className="text-[12px]" style={{ color: 'var(--color-slate-400)' }}>{expert.title}</p>

        {/* Timer */}
        <div className="mt-5 text-center">
          <p className="font-display text-[40px] text-[var(--color-slate-100)] leading-none tracking-tight">{mins}:{secs}</p>
          <p className="text-[11px] mt-1" style={{ color: 'var(--color-slate-600)' }}>{remMins}:{remSecs} remaining</p>
        </div>

        {/* Recording indicator */}
        <div className="flex items-center gap-1.5 mt-4 rounded-full px-3 py-1.5" style={{ background: 'var(--color-slate-900)' }}>
          <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse"/>
          <span className="text-[10px] font-semibold text-red-400">Recording</span>
        </div>
      </div>

      {/* Controls */}
      <div className="flex-1"/>
      <div className="px-8 pb-12">
        <div className="flex items-center justify-center gap-6 mb-8">
          <button
            type="button"
            onClick={() => setMuted(!muted)}
            className="w-14 h-14 rounded-full flex items-center justify-center border transition-colors"
            style={{
              background: muted ? 'var(--color-slate-700)' : 'var(--color-slate-900)',
              borderColor: 'var(--color-slate-700)',
            }}
          >
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
              {muted
                ? <><path d="M3 3l14 14" stroke="var(--color-slate-400)" strokeWidth="1.6" strokeLinecap="round"/><path d="M10 2a3 3 0 013 3v4l-6-6V5a3 3 0 013-3z" stroke="var(--color-slate-400)" strokeWidth="1.4"/><path d="M7 9v1a3 3 0 006 0v-1M10 15v3M7 18h6" stroke="var(--color-slate-400)" strokeWidth="1.4" strokeLinecap="round"/></>
                : <><path d="M10 2a3 3 0 013 3v5a3 3 0 01-6 0V5a3 3 0 013-3z" stroke="var(--color-slate-200)" strokeWidth="1.4"/><path d="M7 10a3 3 0 006 0M10 15v3M7 18h6" stroke="var(--color-slate-200)" strokeWidth="1.4" strokeLinecap="round"/></>
              }
            </svg>
          </button>

          <button
            type="button"
            onClick={onComplete}
            className="w-16 h-16 rounded-full flex items-center justify-center bg-red-600 hover:bg-red-700 transition-colors"
          >
            <svg width="22" height="22" viewBox="0 0 22 22" fill="none" aria-hidden="true">
              <path d="M3 8.5c0-1 .7-2 1.8-2.3A16 16 0 0111 5.5c2.2 0 4.4.3 6.2.7 1.1.3 1.8 1.3 1.8 2.3v1.2c0 .8-.5 1.5-1.3 1.8l-2.4.9c-.7.3-1.5.1-2-.5l-.9-1a8.5 8.5 0 01-2.8 0l-.9 1c-.5.6-1.3.8-2 .5l-2.4-.9C3.5 11.2 3 10.5 3 9.7V8.5z" fill="white"/>
            </svg>
          </button>

          <button
            type="button"
            onClick={() => setSpeakerOn(!speakerOn)}
            className="w-14 h-14 rounded-full flex items-center justify-center border transition-colors"
            style={{
              background: speakerOn ? 'var(--color-slate-900)' : 'var(--color-slate-700)',
              borderColor: 'var(--color-slate-700)',
            }}
          >
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
              <path d="M3 7h3l4-4v14l-4-4H3V7z" stroke={speakerOn ? 'var(--color-slate-200)' : 'var(--color-slate-400)'} strokeWidth="1.4" strokeLinejoin="round"/>
              {speakerOn && <path d="M14 6a5 5 0 010 8M12 8a2.5 2.5 0 010 4" stroke="var(--color-slate-200)" strokeWidth="1.4" strokeLinecap="round"/>}
            </svg>
          </button>
        </div>

        <p className="text-center text-[11px]" style={{ color: 'var(--color-slate-600)' }}>
          Tap the red button to end the call
        </p>
      </div>
    </div>
  )
}

function CallCompleteScreen({
  consult,
  suggestions,
  onHistory,
  onHome,
}: {
  consult: PetContext
  // The suggested reminders block, already built by the caller (null when there are none)
  suggestions: ReactNode
  onHistory: () => void
  onHome: () => void
}) {
  const expert = consult.expert

  return (
    <div className="flex flex-col flex-1 min-h-0 overflow-y-auto overscroll-contain px-6 pb-8 animate-fade-in">
      <div className="flex flex-col items-center pt-8 pb-6 text-center">
        <div className="w-16 h-16 rounded-full flex items-center justify-center mb-4" style={{ background: 'var(--color-accent-soft)' }}>
          <svg width="28" height="28" viewBox="0 0 28 28" fill="none" aria-hidden="true">
            <path d="M6 14l5.5 5.5 10.5-11" stroke="var(--color-accent)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </div>
        <h2 className="text-[20px] font-semibold text-[var(--color-slate-100)] mb-2">Call complete</h2>
        <p className="text-[13px] leading-relaxed max-w-xs" style={{ color: 'var(--color-slate-400)' }}>
          Your 30-minute call with {expert.firstName} has ended.
        </p>
      </div>

      <div className="rounded-2xl p-4 mb-4 border" style={{ background: 'var(--color-slate-900)', borderColor: 'var(--color-slate-700)' }}>
        <p className="text-[11px] font-semibold uppercase tracking-wide mb-3" style={{ color: 'var(--color-slate-400)' }}>
          Recording
        </p>
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0" style={{ background: 'var(--color-slate-800)' }}>
            <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true">
              <circle cx="9" cy="9" r="7" stroke="var(--color-slate-400)" strokeWidth="1.4"/>
              <path d="M7 6.5l5 2.5-5 2.5V6.5z" fill="var(--color-slate-400)"/>
            </svg>
          </div>
          <div>
            <p className="text-[13px] font-semibold text-[var(--color-slate-100)]">Call recording available</p>
            <p className="text-[11px]" style={{ color: 'var(--color-slate-400)' }}>Stored securely · accessible for 90 days</p>
          </div>
        </div>
      </div>

      <div className="rounded-2xl p-4 mb-6 border" style={{ background: 'var(--color-slate-900)', borderColor: 'var(--color-slate-700)' }}>
        <p className="text-[11px] font-semibold uppercase tracking-wide mb-3" style={{ color: 'var(--color-slate-400)' }}>
          What's next
        </p>
        <div className="space-y-2.5">
          {consult.nextSteps.map((step) => (
            <div key={step} className="flex items-start gap-2.5">
              <div className="w-4 h-4 rounded-full flex items-center justify-center mt-0.5 flex-shrink-0" style={{ background: 'var(--color-accent-soft)' }}>
                <svg width="8" height="8" viewBox="0 0 8 8" fill="none">
                  <path d="M1.5 4l2 2 3-3" stroke="var(--color-accent)" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </div>
              <span className="text-[12px] leading-[1.5]" style={{ color: 'var(--color-slate-200)' }}>{step}</span>
            </div>
          ))}
        </div>
      </div>

      {suggestions}

      <AccentBtn onClick={onHistory} className="mb-3">
        View consultation history
      </AccentBtn>
      <button
        type="button"
        onClick={onHome}
        className="w-full min-h-12 rounded-2xl border border-[var(--color-slate-700)] bg-[var(--color-slate-900)] text-[13px] font-semibold text-[var(--color-slate-200)]"
      >
        Back to home
      </button>
    </div>
  )
}
