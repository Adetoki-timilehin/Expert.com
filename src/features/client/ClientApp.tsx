import { useEffect, useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router'
import AppShell from '../../components/layout/AppShell'
import {
  ensureClientSeedVersion,
  formatShortDate,
  loadActivePet,
  loadConsultations,
  loadPets,
  loadReminders,
  loadTab,
  nextDueDate,
  doneCopy,
  toIsoDate,
  reminderFromSuggestion,
  loadFavourites,
  loadOwnerPhoto,
  saveFavourites,
  saveOwnerPhoto,
  saveActivePet,
  saveConsultations,
  savePets,
  saveReminders,
  saveTab,
  type ActivePet,
  type PastConsultation,
  type PetProfile,
  type Reminder,
} from '../../data/household'
import {
  buildFeed,
  postsForSpecies,
  loadHelpful,
  loadOwnReplies,
  loadOwnQuestions,
  saveHelpful,
  saveOwnReplies,
  saveOwnQuestions,
  yourPetsSpecies,
  type FeedFilter,
  type OwnQuestion,
  type OwnReply,
} from '../../data/community'
import AskCommunityScreen from './AskCommunityScreen'
import ClientDemo from './ClientDemo'
import CommunityPostScreen from './CommunityPostScreen'
import CommunityScreen from './CommunityScreen'
import { AccentBtn, EmergencyCard, Sheet } from './ClientAtoms'
import AccountScreen from './AccountScreen'
import ConsultationDetailScreen from './ConsultationDetailScreen'
import ConsultationsScreen from './ConsultationsScreen'
import ExpertProfileScreen from './ExpertProfileScreen'
import HomeScreen from './HomeScreen'
import { readOngoingConsultation } from './ongoingConsultation'
import { avatarToneCount } from './PetAvatar'
import PetFormScreen, { type PetFormValues } from './PetFormScreen'
import PetProfileScreen from './PetProfileScreen'
import ReminderFormScreen from './ReminderFormScreen'
import RemindersScreen from './RemindersScreen'

// The client app: a pet care hub with a floating tab bar. "Ask an expert" opens the
// consultation flow (ClientDemo) full-screen, with the tab bar hidden.

export type ClientTab = 'home' | 'community' | 'consultations' | 'account'

const TABS: { id: ClientTab; label: string }[] = [
  { id: 'home', label: 'Home' },
  // Consultations before Community: expert help is the main service
  { id: 'consultations', label: 'Consultations' },
  { id: 'community', label: 'Community' },
  { id: 'account', label: 'Account' },
]

// Screens opened on top of a tab. Not persisted: a reload returns to the tab itself.
type View =
  | { kind: 'pet'; petId: string }
  | { kind: 'pet-form'; petId?: string }
  | { kind: 'reminders' }
  | { kind: 'reminder-form' }
  | { kind: 'emergency' }
  | { kind: 'consultation'; id: string }
  | { kind: 'post'; id: string }
  | { kind: 'ask-community' }
  | { kind: 'expert'; name: string }

// Views that keep the tab bar visible; forms and the emergency card take the whole screen
const VIEWS_WITH_TABS: View['kind'][] = ['pet', 'reminders', 'consultation', 'post', 'expert']

const FLOW_OPEN_KEY = 'specialist.client.flowOpen'

// Client-only FAQ (no expert-side answers or links to the role choice)
const CLIENT_FAQ = '/faq?for=client'

export default function ClientApp() {
  const navigate = useNavigate()
  // The first initialiser, so an outdated save is cleared before anything else reads it
  const [tab, setTab] = useState<ClientTab>(() => {
    ensureClientSeedVersion()
    return loadTab(TABS.map((t) => t.id), 'home')
  })
  const [stack, setStack] = useState<View[]>([])
  const [pets, setPets] = useState<PetProfile[]>(loadPets)
  const [reminders, setReminders] = useState<Reminder[]>(loadReminders)
  const [activePet, setActivePet] = useState<ActivePet>(loadActivePet)
  const [favourites, setFavourites] = useState<string[]>(loadFavourites)
  const [ownerPhoto, setOwnerPhoto] = useState(loadOwnerPhoto)
  const [consultations, setConsultations] = useState<PastConsultation[]>(loadConsultations)
  // Open on load means the user was mid-flow when they left, so the flow restores its screen
  const [flowOpen, setFlowOpen] = useState(() => localStorage.getItem(FLOW_OPEN_KEY) === 'true')
  const [flowFresh, setFlowFresh] = useState(false)
  const [flowResume, setFlowResume] = useState<'chat' | 'call-upcoming' | undefined>(undefined)
  const [flowReturn, setFlowReturn] = useState<ClientTab | undefined>(undefined)
  // "Ask an expert" while one is ongoing asks first (one consultation at a time in the demo)
  const [confirmNew, setConfirmNew] = useState(false)
  const [toast, setToast] = useState<string | null>(null)
  const [ownQuestions, setOwnQuestions] = useState<OwnQuestion[]>(loadOwnQuestions)
  const [helpful, setHelpful] = useState<string[]>(loadHelpful)
  const [ownReplies, setOwnReplies] = useState<OwnReply[]>(loadOwnReplies)
  // Kept here so it survives opening a question and coming back
  const [communityFilter, setCommunityFilter] = useState<FeedFilter>('all')

  useEffect(() => saveTab(tab), [tab])
  useEffect(() => savePets(pets), [pets])
  useEffect(() => saveReminders(reminders), [reminders])
  useEffect(() => saveActivePet(activePet), [activePet])
  useEffect(() => saveConsultations(consultations), [consultations])
  useEffect(() => localStorage.setItem(FLOW_OPEN_KEY, String(flowOpen)), [flowOpen])
  useEffect(() => saveOwnQuestions(ownQuestions), [ownQuestions])
  useEffect(() => saveHelpful(helpful), [helpful])
  useEffect(() => saveOwnReplies(ownReplies), [ownReplies])
  useEffect(() => saveFavourites(favourites), [favourites])
  useEffect(() => saveOwnerPhoto(ownerPhoto), [ownerPhoto])

  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => setToast(null), 2600)
    return () => window.clearTimeout(timer)
  }, [toast])

  // With exactly one pet, that pet is selected and the switcher is hidden
  const resolvedActivePet: ActivePet =
    pets.length === 1 ? pets[0].id : pets.some((p) => p.id === activePet) ? activePet : 'all'

  // Read from the flow's saved state; recomputed whenever the app renders with the flow closed
  const ongoing = flowOpen ? null : readOngoingConsultation()

  // Community shows every post; Home's preview follows the selected pet's species
  const homeSpecies = yourPetsSpecies(pets, resolvedActivePet)
  const feed = buildFeed(ownQuestions, pets, ownReplies)
  const homeCommunity = postsForSpecies(feed.filter((item) => !item.own), homeSpecies).slice(0, 2)

  const view = stack[stack.length - 1] ?? null
  const showTabs = !view || VIEWS_WITH_TABS.includes(view.kind)

  function push(next: View) {
    setStack((current) => [...current, next])
  }

  function pop() {
    setStack((current) => current.slice(0, -1))
  }

  function goToTab(next: ClientTab) {
    setStack([])
    setTab(next)
  }

  function openFlow() {
    setConfirmNew(false)
    setFlowFresh(true)
    setFlowResume(undefined)
    setFlowReturn(undefined)
    setFlowOpen(true)
  }

  function askExpert() {
    if (ongoing) setConfirmNew(true)
    else openFlow()
  }

  // `from` is where Back from the resumed chat or call returns to
  function resumeFlow(from: ClientTab) {
    if (!ongoing) return
    setConfirmNew(false)
    setFlowFresh(false)
    setFlowResume(ongoing.kind === 'call' ? 'call-upcoming' : 'chat')
    setFlowReturn(from)
    setFlowOpen(true)
  }

  function closeFlow(toTab: ClientTab) {
    setFlowOpen(false)
    setFlowFresh(false)
    setFlowResume(undefined)
    setFlowReturn(undefined)
    setStack([])
    setTab(toTab)
  }

  function saveConsultation(consultation: PastConsultation) {
    setConsultations((current) => [consultation, ...current])
  }

  // Adds one of a consultation's suggested reminders, once
  function addSuggestedReminder(consultationId: string, suggestionId: string) {
    const consultation = consultations.find((c) => c.id === consultationId)
    const suggestion = consultation?.suggestedReminders?.find((s) => s.id === suggestionId)
    if (!consultation || !suggestion || consultation.addedSuggestionIds?.includes(suggestionId)) return
    setReminders((current) => [...current, { ...reminderFromSuggestion(suggestion), id: `r-${Date.now()}` }])
    setConsultations((current) =>
      current.map((c) => (c.id === consultationId ? { ...c, addedSuggestionIds: [...(c.addedSuggestionIds ?? []), suggestionId] } : c)),
    )
    setToast('Added to reminders')
  }

  function postQuestion(question: Omit<OwnQuestion, 'id' | 'postedAt'>) {
    setOwnQuestions((current) => [{ ...question, id: `question-${Date.now()}`, postedAt: new Date().toISOString() }, ...current])
    // Back to the whole feed, where the new question is the newest post
    setCommunityFilter('all')
    pop()
    setToast('Question posted')
  }

  function deleteQuestion(id: string) {
    setOwnQuestions((current) => current.filter((question) => question.id !== id))
    setOwnReplies((current) => current.filter((reply) => reply.postId !== id))
    pop()
    setToast('Question deleted')
  }

  function postReply(postId: string, text: string) {
    setOwnReplies((current) => [...current, { id: `reply-${Date.now()}`, postId, text, postedAt: new Date().toISOString() }])
    setToast('Reply posted')
  }

  function deleteReply(id: string) {
    setOwnReplies((current) => current.filter((reply) => reply.id !== id))
    setToast('Reply deleted')
  }

  function toggleFavourite(name: string) {
    const adding = !favourites.includes(name)
    setFavourites((current) => (adding ? [...current, name] : current.filter((n) => n !== name)))
    setToast(adding ? 'Added to favourites' : 'Removed from favourites')
  }

  const viewExpert = (name: string) => push({ kind: 'expert', name })

  function toggleHelpful(answerId: string) {
    setHelpful((current) => (current.includes(answerId) ? current.filter((id) => id !== answerId) : [...current, answerId]))
  }

  function completeReminder(id: string) {
    const reminder = reminders.find((r) => r.id === id)
    if (!reminder) return
    if (reminder.repeat === 'none') {
      setReminders((current) => current.map((r) => (r.id === id ? { ...r, done: true, doneAt: toIsoDate(new Date()) } : r)))
      setToast(`${reminder.title} marked done`)
      return
    }
    // A repeating reminder leaves a done copy (for the Done list) and rolls forward
    const next = nextDueDate(reminder)
    setReminders((current) => [...current.map((r) => (r.id === id ? { ...r, dueDate: next } : r)), doneCopy(reminder)])
    setToast(`Done. Next due ${formatShortDate(next)}`)
  }

  // One reminder per pet chosen
  function addReminders(added: Omit<Reminder, 'id'>[]) {
    const stamp = Date.now()
    setReminders((current) => [...current, ...added.map((reminder, i) => ({ ...reminder, id: `r-${stamp}-${i}` }))])
    pop()
  }

  function savePet(values: PetFormValues, petId?: string) {
    const updatedAt = new Date().toISOString()
    if (petId) {
      setPets((current) => current.map((p) => (p.id === petId ? { ...p, ...values, updatedAt } : p)))
    } else {
      const id = `pet-${Date.now()}`
      setPets((current) => [
        ...current,
        { ...values, id, vaccinations: [], avatarTone: current.length % avatarToneCount, updatedAt },
      ])
      setActivePet(id)
    }
    pop()
  }

  if (flowOpen) {
    return (
      <ClientDemo
        fresh={flowFresh}
        resumeScreen={flowResume}
        onResumeBack={flowReturn ? () => closeFlow(flowReturn) : undefined}
        pets={pets}
        activePet={resolvedActivePet}
        onExit={() => closeFlow('home')}
        onShowConsultations={() => closeFlow('consultations')}
        onConsultationSaved={saveConsultation}
        consultations={consultations}
        onAddSuggestedReminder={addSuggestedReminder}
        favourites={favourites}
        onToggleFavourite={toggleFavourite}
        onCallCancelled={(record, message) => {
          setConsultations((current) => [record, ...current])
          closeFlow('consultations')
          setToast(message)
        }}
      />
    )
  }

  let content: ReactNode
  if (view?.kind === 'emergency') {
    content = <EmergencyCard onClose={pop} closeLabel="Back" />
  } else if (view?.kind === 'pet') {
    const pet = pets.find((p) => p.id === view.petId)
    content = pet ? <PetProfileScreen pet={pet} onEdit={() => push({ kind: 'pet-form', petId: pet.id })} /> : null
  } else if (view?.kind === 'pet-form') {
    const pet = view.petId ? pets.find((p) => p.id === view.petId) : undefined
    content = <PetFormScreen key={view.petId ?? 'new'} pet={pet} onSave={(values) => savePet(values, pet?.id)} />
  } else if (view?.kind === 'reminders') {
    content = (
      <RemindersScreen
        pets={pets}
        activePet={resolvedActivePet}
        reminders={reminders}
        onDone={completeReminder}
        onAdd={() => push({ kind: 'reminder-form' })}
      />
    )
  } else if (view?.kind === 'reminder-form') {
    content = (
      <ReminderFormScreen
        pets={pets}
        defaultPetId={resolvedActivePet === 'all' ? pets[0]?.id ?? '' : resolvedActivePet}
        onSave={addReminders}
      />
    )
  } else if (view?.kind === 'consultation') {
    const consultation = consultations.find((c) => c.id === view.id)
    content = consultation ? (
      <ConsultationDetailScreen
        consultation={consultation}
        pets={pets}
        onAddSuggestedReminder={(suggestionId) => addSuggestedReminder(consultation.id, suggestionId)}
        onViewExpert={viewExpert}
      />
    ) : null
  } else if (view?.kind === 'post') {
    const item = feed.find((i) => i.post.id === view.id)
    content = item ? (
      <CommunityPostScreen
        item={item}
        helpful={helpful}
        onToggleHelpful={toggleHelpful}
        onReply={(text) => postReply(item.post.id, text)}
        onDeleteReply={deleteReply}
        onAskExpert={askExpert}
        onDelete={item.own ? () => deleteQuestion(item.post.id) : undefined}
        onViewExpert={viewExpert}
        ownerPhoto={ownerPhoto}
      />
    ) : null
  } else if (view?.kind === 'expert') {
    content = (
      <ExpertProfileScreen
        name={view.name}
        favourite={favourites.includes(view.name)}
        onToggleFavourite={() => toggleFavourite(view.name)}
        answered={feed.filter((item) => item.post.answers.some((answer) => answer.expertName === view.name))}
        onOpenPost={(id) => push({ kind: 'post', id })}
      />
    )
  } else if (view?.kind === 'ask-community') {
    content = (
      <AskCommunityScreen
        pets={pets}
        onPost={postQuestion}
      />
    )
  } else if (tab === 'community') {
    content = (
      <CommunityScreen
        items={feed}
        filter={communityFilter}
        onFilterChange={setCommunityFilter}
        onOpenPost={(id) => push({ kind: 'post', id })}
        onAsk={() => push({ kind: 'ask-community' })}
      />
    )
  } else if (tab === 'consultations') {
    content = (
      <ConsultationsScreen
        pets={pets}
        activePet={resolvedActivePet}
        consultations={consultations}
        ongoing={ongoing}
        onOpenOngoing={() => resumeFlow('consultations')}
        onOpenPast={(id) => push({ kind: 'consultation', id })}
        onShowAll={() => setActivePet('all')}
        onAskExpert={askExpert}
      />
    )
  } else if (tab === 'account') {
    content = (
      <AccountScreen
        pets={pets}
        onViewPet={(petId) => push({ kind: 'pet', petId })}
        onAddPet={() => push({ kind: 'pet-form' })}
        onHelp={() => navigate(CLIENT_FAQ)}
        photo={ownerPhoto}
        onPhotoChange={setOwnerPhoto}
        favourites={favourites}
        onViewExpert={viewExpert}
      />
    )
  } else {
    content = (
      <HomeScreen
        pets={pets}
        activePet={resolvedActivePet}
        reminders={reminders}
        ongoing={ongoing}
        onOpenOngoing={() => resumeFlow('home')}
        communityItems={homeCommunity}
        // Posts belong to Community, so open them there (Back returns to the feed)
        onOpenPost={(id) => {
          setTab('community')
          setStack([{ kind: 'post', id }])
        }}
        onSeeCommunity={() => {
          setCommunityFilter('all')
          goToTab('community')
        }}
        onSelectPet={setActivePet}
        onAddPet={() => push({ kind: 'pet-form' })}
        onViewPet={(petId) => push({ kind: 'pet', petId })}
        onAskExpert={askExpert}
        onEmergency={() => push({ kind: 'emergency' })}
        onDone={completeReminder}
        onSeeAll={() => push({ kind: 'reminders' })}
      />
    )
  }

  return (
    <AppShell onHome={() => goToTab('home')} onBack={view ? pop : undefined} helpPath={CLIENT_FAQ}>
      <main className="relative flex-1 min-h-0 overflow-hidden flex flex-col">
        {content}
        {toast && (
          <div
            role="status"
            className={`absolute left-1/2 -translate-x-1/2 ${showTabs ? 'bottom-24' : 'bottom-6'} max-w-[calc(100%-2.5rem)] rounded-full px-4 py-2.5 text-[12px] font-semibold shadow-lg animate-fade-in`}
            style={{ background: 'var(--color-slate-100)', color: 'var(--color-ground-base)' }}
          >
            {toast}
          </div>
        )}
        {showTabs && <ClientTabs current={tab} onSelect={goToTab} />}
        {confirmNew && ongoing && (
          <Sheet label="Start a new consultation?" onClose={() => setConfirmNew(false)}>
            <p className="text-[15px] leading-snug font-semibold mb-2 text-[var(--color-slate-100)]">
              You have an ongoing consultation with {ongoing.expertName}.
            </p>
            <p className="text-[13px] leading-relaxed mb-6 text-[var(--color-slate-400)]">
              In this demo you can only have one at a time. Start a new one?
            </p>
            <AccentBtn onClick={() => resumeFlow(tab)} className="mb-3">Go to current</AccentBtn>
            <button
              type="button"
              onClick={openFlow}
              className="w-full min-h-12 rounded-2xl border text-[13px] font-semibold border-[var(--color-slate-700)] bg-[var(--color-slate-900)] text-[var(--color-slate-200)]"
            >
              Start new
            </button>
          </Sheet>
        )}
      </main>
    </AppShell>
  )
}

// ─── Tabs ─────────────────────────────────────────────────────────────────────
// Same floating bar as the expert workspace

const TAB_ICONS: Record<ClientTab, ReactNode> = {
  home: <path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" />,
  community: (
    <>
      <path d="M4 5h12a1 1 0 0 1 1 1v7a1 1 0 0 1-1 1H9l-4 3v-3H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z" />
      <path d="M17 9h3a1 1 0 0 1 1 1v7a1 1 0 0 1-1 1h-1v3l-4-3h-4a1 1 0 0 1-1-1v-1" />
    </>
  ),
  consultations: (
    <>
      <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
      <path d="M3 3v5h5M12 7v5l3 2" />
    </>
  ),
  account: (
    <>
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21a8 8 0 0 1 16 0" />
    </>
  ),
}

function ClientTabs({ current, onSelect }: { current: ClientTab; onSelect: (tab: ClientTab) => void }) {
  return (
    <nav
      // Tighter than the expert bar so "Consultations" clears the pill's curve at 360px
      className="absolute left-2 right-2 bottom-3 flex gap-0.5 p-1 rounded-full border shadow-lg"
      style={{ background: 'var(--color-slate-900)', borderColor: 'var(--color-slate-700)' }}
      aria-label="Peasy"
    >
      {TABS.map((tab) => {
        const active = current === tab.id
        return (
          <button
            key={tab.id}
            type="button"
            onClick={() => onSelect(tab.id)}
            aria-current={active ? 'page' : undefined}
            className={`${tab.id === 'consultations' ? 'flex-[1.3]' : 'flex-1'} min-w-0 min-h-12 py-1.5 rounded-full text-[9px] font-semibold transition-colors flex flex-col items-center justify-center gap-0.5`}
            style={{
              color: active ? 'var(--color-accent-text)' : 'var(--color-slate-400)',
              background: active ? 'var(--color-accent-soft)' : 'transparent',
            }}
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill={active ? 'currentColor' : 'none'}
              fillOpacity={active ? 0.25 : 0}
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              {TAB_ICONS[tab.id]}
            </svg>
            <span className="max-w-full truncate leading-none">{tab.label}</span>
          </button>
        )
      })}
    </nav>
  )
}
