import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useNavigate } from 'react-router'
import AppShell from '../../components/layout/AppShell'
import { tiers } from '../../data/tiers'
import { EXPERT_KEYS, ensureExpertSeedVersion, loadJson, saveJson } from '../../data/expertDemo'
import {
  ANSWER_MIN_LENGTH,
  COMMUNITY_QUESTIONS,
  PET_CARDS,
  SEEDED_ANSWERS,
  petLine,
  relativeTime,
  type CommunityQuestion,
  type PetCard,
  type PublishedAnswer,
} from '../../data/expertContent'

// ─── Types ──────────────────────────────────────────────────────────────────

type ExpertScreen =
  | 'home'
  | 'chats'
  | 'calls'
  | 'profile'
  | 'availability'
  | 'notifications'
  | 'open-requests'
  | 'community'
  | 'question'
  | 'consultation'
  | 'call-active'

// The slot the client picked when booking a call
type CallSlot = {
  clientName: string
  topic: string
  day: string
  time: string
  duration: string
  // Days after the demo's today (1 = tomorrow), and the start in minutes after midnight
  dayOffset: number
  startMinutes: number
}

type DummyRequest = {
  id: string
  tag: string
  query: string
  tier: string
  payout: number
  receivedAgo: string
  format: 'chat' | 'call'
  call?: CallSlot
  // Not picked up by the expert it was first offered to, so it is in the wider pool
  open?: boolean
}

type DummyCall = {
  id: string
  clientInitial: string
  clientName: string
  tag: string
  topic: string
  day: string
  time: string
  duration: string
  payout: number
  // Days after the demo's today (1 = tomorrow), and the start in minutes after midnight;
  // used to group, order and count free slots
  dayOffset: number
  startMinutes: number
  // Set for calls booked from a request with a case brief
  requestId?: string
  // Set for calls accepted from a request in this session
  justAccepted?: boolean
}

type ActivityTarget =
  | { kind: 'chat'; id: string }
  | { kind: 'question'; id: string }
  | { kind: 'calls' }
  | { kind: 'community' }
  | { kind: 'profile' }

type Activity = {
  id: string
  group: 'Today' | 'Earlier'
  icon: 'chat' | 'call' | 'payout' | 'helpful' | 'question'
  title: string
  detail: string
  when: string
  target: ActivityTarget
  // A reminder for this call or chat id, hidden once it is completed
  hideWhenCompleted?: string
}

type HistoryItem = {
  id: string
  tag: string
  querySnippet: string
  payout: number
  daysAgo: number
  rating: number
  review: string
  format: 'Chat' | 'Call'
}

type ChatMessage = { from: 'client' | 'expert'; text: string }

// Case brief: facts and sources only, never a recommendation or drafted reply
type BriefFact = { label: string; value: string; quote: string; isNew?: boolean }
type BriefRule = { text: string; source: string; url: string; isNew?: boolean }
type CaseBrief = { situation: BriefFact[]; gaps: { text: string; isNew?: boolean }[]; rules: BriefRule[] }

type Consultation = {
  id: string
  tag: string
  payout: number
  messages: ChatMessage[]
  brief: CaseBrief
  briefUnseen: boolean
  clientTyping: boolean
  repliesDelivered: number
  awaitingClient: boolean
  unread: boolean
}

// ─── Dummy data ──────────────────────────────────────────────────────────────

const EXPERT = {
  name: 'Tom Reilly',
  firstName: 'Tom',
  tier: 'Senior Verified Professional',
  speciality: 'Veterinary surgeon · Small animal',
  rating: 4.9,
  consultations: 127,
  responseTime: 'Under 2 min',
  memberSince: 'March 2024',
  monthEarnings: 423.00,
  totalEarnings: 3841.00,
}

const SENIOR_CALL_PAYOUT = tiers['senior-verified-professional'].callPayout ?? 0

// Offered to Tom on Home. Declining passes a request to the next expert (not modelled here).
const INITIAL_REQUESTS: DummyRequest[] = [
  {
    id: 'req-3',
    tag: "Dog · Vet's advice",
    query: "My 11-year-old terrier needs several teeth removed under general anaesthetic. The vet wants blood tests first and I'm worried about the anaesthetic at his age. Is it safe, and is there anything I should ask before agreeing?",
    tier: 'Senior Verified Professional',
    payout: 32,
    receivedAgo: '6 min ago',
    format: 'chat',
  },
  {
    id: 'req-4',
    tag: "Cat · Vet's advice",
    query: "My 14-year-old cat Willow has lost weight over the last few months. Our vet has suggested blood tests, and possibly a urine test, to look for a cause. I'd like to talk through what the tests involve and what our options are before I agree.",
    tier: 'Senior Verified Professional',
    payout: SENIOR_CALL_PAYOUT,
    receivedAgo: '9 min ago',
    format: 'call',
    call: {
      clientName: 'Ruth P.',
      topic: 'Talking through blood tests for an older cat',
      day: 'Friday',
      time: '10:00 AM',
      duration: '30 min',
      dayOffset: 4,
      startMinutes: 10 * 60,
    },
  },
]

// The wider pool: requests no expert has picked up yet, including ones booked below Tom's tier
const INITIAL_OPEN_REQUESTS: DummyRequest[] = [
  {
    id: 'req-2',
    tag: 'Cat · Behaviour',
    query: "My 5-month-old kitten keeps going to the toilet on the rug instead of her litter tray. We moved house two weeks ago and it's getting worse. I'm worried she'll never learn. How do I stop it?",
    tier: 'Verified Professional',
    payout: 17,
    receivedAgo: '14 min ago',
    format: 'chat',
    open: true,
  },
]

// Seen state is saved by id, so adding an item later shows the dot again
const ACTIVITY: Activity[] = [
  {
    id: 'n-reply-req-1',
    group: 'Today',
    icon: 'chat',
    title: 'The Labrador owner replied',
    detail: 'They are waiting for your next message.',
    when: '4 min ago',
    target: { kind: 'chat', id: 'req-1' },
  },
  {
    id: 'n-question-cq-bramble-ears',
    group: 'Today',
    icon: 'question',
    title: 'New question in your field',
    detail: 'Spaniel keeps shaking her head and scratching one ear',
    when: '40 min ago',
    target: { kind: 'question', id: 'cq-bramble-ears' },
  },
  {
    id: 'n-call-1',
    group: 'Today',
    icon: 'call',
    title: 'Call with Emma R. tomorrow at 2:30 PM',
    detail: 'Reactivity on walks · 30 min',
    when: '1 hr ago',
    target: { kind: 'calls' },
    hideWhenCompleted: 'call-1',
  },
  {
    id: 'n-cancel-call-2',
    group: 'Earlier',
    icon: 'call',
    title: "Daniel K. cancelled Thursday's call",
    detail: "More than 24 hours' notice, so the client was refunded and no payout is due.",
    when: 'Yesterday',
    target: { kind: 'calls' },
  },
  {
    id: 'n-helpful-seeded',
    group: 'Earlier',
    icon: 'helpful',
    title: 'Your answer was marked helpful by 12 owners',
    detail: 'Can I give my dog my own painkillers?',
    when: '2 days ago',
    target: { kind: 'community' },
  },
  {
    id: 'n-payout-h-1',
    group: 'Earlier',
    icon: 'payout',
    title: 'Payout of £32.00 sent',
    detail: 'Pulling on the lead and barking at other dogs',
    when: '3 days ago',
    target: { kind: 'profile' },
  },
]

const DUMMY_CALLS: DummyCall[] = [
  {
    id: 'call-1',
    clientInitial: 'E',
    clientName: 'Emma R.',
    tag: 'Dog · Behaviour',
    topic: 'Reactivity on walks',
    day: 'Tomorrow',
    time: '2:30 PM',
    duration: '30 min',
    payout: SENIOR_CALL_PAYOUT,
    dayOffset: 1,
    startMinutes: 14 * 60 + 30,
  },
  // Daniel K.'s Thursday call was cancelled with more than 24 hours' notice (see Notifications)
]

const HISTORY_ITEMS: HistoryItem[] = [
  {
    id: 'h-1',
    tag: 'Dog · Behaviour',
    querySnippet: 'Pulling on the lead and barking at other dogs',
    payout: 32,
    daysAgo: 4,
    rating: 5,
    review: 'Explained why he reacts and gave me a plan I could actually follow on walks.',
    format: 'Chat',
  },
  {
    id: 'h-2',
    tag: 'Cat · Illness',
    querySnippet: 'Vomiting after eating, and when to see a vet',
    payout: SENIOR_CALL_PAYOUT,
    daysAgo: 9,
    rating: 5,
    review: 'Very clear about what to watch for and when to book in. Exactly the guidance I needed.',
    format: 'Call',
  },
  {
    id: 'h-3',
    tag: 'Rabbit · Food and weight',
    querySnippet: 'Switching to a new hay and pellet routine',
    payout: 17,
    daysAgo: 14,
    rating: 4,
    review: 'Good advice, responded promptly. Outlined the change step by step.',
    format: 'Chat',
  },
  {
    id: 'h-4',
    tag: 'Dog · New pet',
    querySnippet: 'Settling in a rescue greyhound',
    payout: 32,
    daysAgo: 21,
    rating: 5,
    review: 'Clear and kind. Understood our situation quickly and gave very practical next steps.',
    format: 'Chat',
  },
  {
    id: 'h-5',
    tag: 'Small pet · Older pet',
    querySnippet: 'Caring for an elderly guinea pig',
    payout: 17,
    daysAgo: 30,
    rating: 5,
    review: 'Very thorough. Addressed all my concerns and gave me confidence.',
    format: 'Chat',
  },
]

// ─── Consultation scenarios (dummy chat + expert-only case brief per request) ──
// New requests open with only the client's first message. Each expert reply
// triggers the next entry in `replies`, which also updates the brief.
// Every rule below was checked against the cited page.

type ClientReply = {
  text: string
  // Added to the brief (tagged New) when this reply arrives
  brief: CaseBrief
  // Gaps answered by this reply, removed from the brief
  resolvedGaps?: string[]
}

type Scenario = {
  summary: string
  historySnippet: string
  chat: ChatMessage[]
  brief: CaseBrief
  replies: ClientReply[]
}

const PDSA_NSAIDS = 'https://pdsa.org.uk/pet-help-and-advice/pet-health-hub/medications/non-steroidal-anti-inflammatory-drugs-nsaids'
const PDSA_ARTHRITIS = 'https://www.pdsa.org.uk/pet-help-and-advice/pet-health-hub/conditions/arthritis-in-dogs'
const PDSA_DENTAL = 'https://www.pdsa.org.uk/pet-help-and-advice/pet-health-hub/conditions/dental-disease-in-dogs'
const RSPCA_LITTER = 'https://www.rspca.org.uk/adviceandwelfare/pets/cats/environment/litter'
const PDSA_DIAGNOSIS = 'https://pdsa.org.uk/pet-help-and-advice/looking-after-your-pet/all-pets/how-do-vets-diagnose-pets'

const SCENARIOS: Record<string, Scenario> = {
  // Already in progress when the expert logs in
  'req-1': {
    summary: '9-year-old Labrador limping on a back leg for three days; owner is considering human ibuprofen',
    historySnippet: 'Labrador limping on a back leg for three days',
    chat: [
      {
        from: 'client',
        text: "My 9-year-old Labrador has been limping on his back left leg for three days. He still eats, but he's slower on walks and stiff when he gets up. I'm tempted to give him some of my ibuprofen. Is that okay?",
      },
      {
        from: 'expert',
        text: "Thanks for getting in touch. Before anything else: please don't give him your ibuprofen, as it can be seriously harmful to dogs. A few questions so I can help properly: has he had any fall, knock or rough play? Is the leg swollen or warm, and is he putting any weight on it?",
      },
      {
        from: 'client',
        text: "No fall that I know of. The leg doesn't look swollen and he does put weight on it, but he holds it up after he's been lying down. He's about 32kg.",
      },
    ],
    brief: {
      situation: [
        { label: 'Pet', value: 'Labrador, 9 years old', quote: 'My 9-year-old Labrador' },
        { label: 'Problem', value: 'Limping on back left leg', quote: 'limping on his back left leg' },
        { label: 'Duration', value: 'Three days', quote: 'for three days' },
        { label: 'Eating', value: 'Still eating', quote: 'He still eats' },
        { label: 'Mobility', value: 'Slower on walks, stiff when getting up', quote: 'stiff when he gets up' },
        { label: 'Owner is considering', value: 'Giving human ibuprofen', quote: 'give him some of my ibuprofen' },
        { label: 'Injury', value: 'No known fall', quote: 'No fall that I know of' },
        { label: 'Swelling', value: 'None visible', quote: "doesn't look swollen" },
        { label: 'Weight-bearing', value: 'Puts weight on it, holds it up after resting', quote: 'holds it up after he\'s been lying down' },
        { label: 'Weight', value: 'About 32 kg', quote: '32kg' },
      ],
      gaps: [
        { text: 'Confirm Rufus is still on no medication or supplements (profile updated 5 months ago)' },
        { text: 'Whether he has seen a vet about this' },
        { text: 'Any previous limping or joint problems' },
        { text: 'Whether the leg is painful or warm when touched' },
      ],
      rules: [
        {
          text: 'Human medicines should not be given to pets unless a vet says to. Many human anti-inflammatories, such as ibuprofen and naproxen, are highly toxic to animals.',
          source: 'PDSA — Anti-inflammatory pain relief (NSAIDs)',
          url: PDSA_NSAIDS,
        },
        {
          text: 'If a pet has swallowed a human painkiller, contact a vet or an animal poisons line immediately.',
          source: 'PDSA — Anti-inflammatory pain relief (NSAIDs)',
          url: PDSA_NSAIDS,
        },
        {
          text: 'Signs of arthritis in dogs include stiffness (especially after rest or walks), limping or lameness, slowing down on walks and reluctance to jump or climb stairs. A vet should be contacted if arthritis is suspected.',
          source: 'PDSA — Arthritis in dogs',
          url: PDSA_ARTHRITIS,
        },
      ],
    },
    replies: [
      {
        text: "He hasn't taken anything, I held off. Would the vet be able to give him something for the pain? And is there anything I can do at home in the meantime?",
        resolvedGaps: ['Confirm Rufus is still on no medication or supplements (profile updated 5 months ago)'],
        brief: {
          situation: [
            { label: 'Medication', value: 'None given', quote: "He hasn't taken anything" },
            { label: 'Asking', value: 'Whether a vet can prescribe pain relief, and what to do at home meanwhile', quote: 'give him something for the pain' },
          ],
          gaps: [{ text: 'Whether he is registered with a vet who can see him soon' }],
          rules: [
            {
              text: 'Vets can prescribe anti-inflammatory pain relief for dogs, given either as a daily ongoing dose or in pulses for a few weeks at a time. If that is not enough, other types of pain relief may be an option.',
              source: 'PDSA — Arthritis in dogs',
              url: PDSA_ARTHRITIS,
            },
          ],
        },
      },
    ],
  },

  'req-2': {
    summary: "5-month-old kitten toileting on the rug since a house move two weeks ago",
    historySnippet: 'Kitten toileting outside the tray after a move',
    chat: [
      {
        from: 'client',
        text: "My 5-month-old kitten keeps going to the toilet on the rug instead of her litter tray. We moved house two weeks ago and it's getting worse. I'm worried she'll never learn. How do I stop it?",
      },
    ],
    brief: {
      situation: [
        { label: 'Pet', value: 'Kitten, 5 months old', quote: '5-month-old kitten' },
        { label: 'Problem', value: 'Toileting on the rug instead of the tray', quote: 'on the rug instead of her litter tray' },
        { label: 'Change', value: 'Moved house two weeks ago', quote: 'moved house two weeks ago' },
        { label: 'Trend', value: 'Getting worse', quote: "it's getting worse" },
      ],
      gaps: [
        { text: 'Number and position of litter trays' },
        { text: 'How often the tray is cleaned' },
        { text: 'Type of litter used' },
        { text: 'Whether she ever uses the tray' },
        { text: 'Any sign of discomfort, straining or blood' },
      ],
      rules: [
        {
          text: 'Toileting outside the tray regularly may be a sign of a health problem, so the owner should talk to a vet.',
          source: 'RSPCA — Litter trays',
          url: RSPCA_LITTER,
        },
        {
          text: 'Accidents at home can signal stress or anxiety.',
          source: 'RSPCA — Litter trays',
          url: RSPCA_LITTER,
        },
      ],
    },
    replies: [
      {
        text: "She's the only cat. There's one tray in the hallway, a big covered one, and I clean it every few days. She still uses it sometimes but not always.",
        resolvedGaps: ['Number and position of litter trays', 'How often the tray is cleaned', 'Whether she ever uses the tray'],
        brief: {
          situation: [
            { label: 'Trays', value: 'One covered tray in the hallway', quote: 'one tray in the hallway' },
            { label: 'Cleaning', value: 'Every few days', quote: 'every few days' },
            { label: 'Pattern', value: 'Uses the tray sometimes', quote: 'still uses it sometimes' },
          ],
          gaps: [],
          rules: [
            {
              text: 'The RSPCA recommends one tray per cat plus a spare, placed somewhere quiet, spot-cleaned daily with the litter fully replaced at least weekly.',
              source: 'RSPCA — Litter trays',
              url: RSPCA_LITTER,
            },
            {
              text: 'Strong-scented litter and cleaning products can put cats off using the tray.',
              source: 'RSPCA — Litter trays',
              url: RSPCA_LITTER,
            },
          ],
        },
      },
      {
        text: "Should I tell her off or put her nose in it when I find an accident? My partner says that's what you do.",
        brief: {
          situation: [
            { label: 'Asking', value: 'Whether to punish accidents', quote: 'tell her off' },
          ],
          gaps: [],
          rules: [
            {
              text: 'Punishment for toileting accidents is often counterproductive and may increase stress, which can make the problem worse.',
              source: 'RSPCA — Litter trays',
              url: RSPCA_LITTER,
            },
          ],
        },
      },
    ],
  },

  'req-3': {
    summary: "11-year-old terrier needing dental extractions under anaesthetic; owner worried about his age",
    historySnippet: 'Terrier needing dental extractions under anaesthetic',
    chat: [
      {
        from: 'client',
        text: "My 11-year-old terrier needs several teeth removed under general anaesthetic. The vet wants blood tests first and I'm worried about the anaesthetic at his age. Is it safe, and is there anything I should ask before agreeing?",
      },
    ],
    brief: {
      situation: [
        { label: 'Pet', value: 'Terrier, 11 years old', quote: '11-year-old terrier' },
        { label: 'Procedure', value: 'Several tooth extractions under general anaesthetic', quote: 'several teeth removed under general anaesthetic' },
        { label: 'Vet plan', value: 'Blood tests first', quote: 'wants blood tests first' },
        { label: 'Worry', value: 'Anaesthetic risk at his age', quote: "worried about the anaesthetic at his age" },
        { label: 'Asking', value: 'Whether it is safe, and what to ask the vet', quote: 'anything I should ask before agreeing' },
      ],
      gaps: [
        { text: "Confirm Alfie's heart tablets are still current (profile updated 1 week ago)" },
        { text: 'Any other health conditions, such as kidney or liver problems' },
        { text: 'What the vet found at the dental examination' },
      ],
      rules: [
        {
          text: 'Most dogs with dental disease need a dental procedure, and a general anaesthetic is the only safe way to carry one out.',
          source: 'PDSA — Dental disease in dogs',
          url: PDSA_DENTAL,
        },
      ],
    },
    replies: [
      {
        text: "He has a heart murmur that was picked up two years ago, and he's on tablets for it. The vet said the blood tests will check his kidneys and liver. I'm just scared of losing him.",
        resolvedGaps: ["Confirm Alfie's heart tablets are still current (profile updated 1 week ago)"],
        brief: {
          situation: [
            { label: 'Existing condition', value: 'Heart murmur found two years ago, on tablets', quote: 'heart murmur' },
            { label: 'Vet plan', value: 'Blood tests to check kidneys and liver', quote: 'check his kidneys and liver' },
            { label: 'Worry', value: 'Frightened of losing him', quote: "scared of losing him" },
          ],
          gaps: [{ text: 'Whether the vet has discussed the anaesthetic plan for his heart condition' }],
          rules: [
            {
              text: 'A structured pre-anaesthetic assessment can stop animals going to theatre with unrecognised risks. In one 2025 study of dogs and cats, 46% of cancellations followed an abnormal test result that the physical examination had not shown.',
              source: 'Veterinary Sciences (2025) — Pre-anaesthetic assessment in dogs and cats',
              url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC12298058/',
            },
          ],
        },
      },
      {
        text: "That helps. Is there anything I should ask the vet before I say yes? And should I be worried about the cost?",
        brief: {
          situation: [
            { label: 'Asking', value: 'What to ask the vet, and whether to worry about cost', quote: 'anything I should ask the vet' },
          ],
          gaps: [{ text: 'Whether the vet has given an estimate' }],
          rules: [
            {
              text: 'The number of teeth that need removing is hard to estimate until a full examination under anaesthetic.',
              source: 'PDSA — Dental disease in dogs',
              url: PDSA_DENTAL,
            },
          ],
        },
      },
    ],
  },

  // A call request: the brief is read before and during the call, so there are no chat replies
  'req-4': {
    summary: '14-year-old cat with weight loss over a few months; vet suggests blood tests and the owner wants to understand them first',
    historySnippet: 'Older cat losing weight; talking through blood tests',
    chat: [
      {
        from: 'client',
        text: "My 14-year-old cat Willow has lost weight over the last few months. Our vet has suggested blood tests, and possibly a urine test, to look for a cause. I'd like to talk through what the tests involve and what our options are before I agree.",
      },
      {
        from: 'client',
        text: "She went from about 4.2 kg to 3.6 kg. She's still eating, maybe even more than before. I'm nervous about putting her through a lot at her age, and I want to know what happens if the tests do find something.",
      },
    ],
    brief: {
      situation: [
        { label: 'Pet', value: 'Cat, 14 years old', quote: '14-year-old cat' },
        { label: 'Problem', value: 'Weight loss over a few months', quote: 'lost weight over the last few months' },
        { label: 'Vet plan', value: 'Blood tests, possibly a urine test', quote: 'blood tests, and possibly a urine test' },
        { label: 'Asking', value: 'What the tests involve and what the options are', quote: 'what the tests involve and what our options are' },
        { label: 'Consent', value: 'Has not agreed to the tests yet', quote: 'before I agree' },
        { label: 'Weight', value: 'About 4.2 kg down to 3.6 kg', quote: 'about 4.2 kg to 3.6 kg' },
        { label: 'Eating', value: 'Still eating, possibly more than before', quote: 'maybe even more than before' },
        { label: 'Worry', value: 'Putting her through a lot at her age', quote: 'putting her through a lot at her age' },
        { label: 'Asking', value: 'What happens if the tests find something', quote: 'what happens if the tests do find something' },
      ],
      gaps: [
        { text: 'Whether she is drinking or peeing more than usual' },
        { text: 'Any vomiting, diarrhoea or change in behaviour' },
        { text: 'Confirm she still has no conditions or medication (profile updated 3 weeks ago)' },
        { text: 'Whether the vet has said which tests, and whether they are done in house or sent away' },
      ],
      rules: [
        {
          text: 'Weight loss in cats is usually a sign of a problem. Possible causes include worms, dental disease, an overactive thyroid (hyperthyroidism), stress, kidney disease, diabetes and other illnesses, which is why vets often suggest tests.',
          source: 'PDSA — Weight loss in cats',
          url: 'https://www.pdsa.org.uk/pet-help-and-advice/pet-health-hub/symptoms/weight-loss-in-cats',
        },
        {
          text: "Blood and urine samples help a vet confirm what's wrong or rule out some possible illnesses. Some tests can be run at the practice, while others are sent away, so results can take a little longer. Not every illness can be confirmed by tests.",
          source: "PDSA — How do vets find out what's wrong with your pet?",
          url: PDSA_DIAGNOSIS,
        },
        {
          text: 'There is sometimes more than one way to treat a pet, and the vet should talk the owner through the risks and benefits of each option.',
          source: "PDSA — How do vets find out what's wrong with your pet?",
          url: PDSA_DIAGNOSIS,
        },
        {
          text: "Kidney disease is common in cats, especially as they get older, and can be diagnosed with blood and urine tests. It can't be cured, but the earlier it is found the better, as it can be slowed down and its symptoms reduced.",
          source: 'PDSA — Chronic kidney disease (CKD) in cats',
          url: 'https://pdsa.org.uk/pet-help-and-advice/pet-health-hub/conditions/chronic-kidney-disease-in-cats',
        },
        {
          text: 'An overactive thyroid (hyperthyroidism) is most common in middle-aged to older cats. Vets usually check for it with a blood test of thyroid hormone levels.',
          source: 'PDSA — Hyperthyroidism in cats',
          url: 'https://www.pdsa.org.uk/pet-help-and-advice/pet-health-hub/conditions/hyperthyroidism-in-cats',
        },
      ],
    },
    replies: [],
  },
}

function withReplyBrief(brief: CaseBrief, reply: ClientReply): CaseBrief {
  const old = <T extends { isNew?: boolean }>(items: T[]) => items.map((item) => ({ ...item, isNew: false }))
  const fresh = <T extends { isNew?: boolean }>(items: T[]) => items.map((item) => ({ ...item, isNew: true }))
  const resolved = reply.resolvedGaps ?? []
  return {
    situation: [...old(brief.situation), ...fresh(reply.brief.situation)],
    gaps: [...old(brief.gaps).filter((g) => !resolved.includes(g.text)), ...fresh(reply.brief.gaps)],
    rules: [...old(brief.rules), ...fresh(reply.brief.rules)],
  }
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function Stars({ rating, size = 12 }: { rating: number; size?: number }) {
  return (
    <span className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((n) => (
        <svg key={n} width={size} height={size} viewBox="0 0 12 12" fill="none" aria-hidden="true">
          <path
            d="M6 1l1.2 3.7H11L8.1 6.9l1.1 3.6L6 8.4 2.8 10.5l1.1-3.6L1 4.7h3.8z"
            fill={n <= rating ? 'var(--color-accent)' : 'var(--color-slate-700)'}
          />
        </svg>
      ))}
    </span>
  )
}

function TagBadge({ label }: { label: string }) {
  return (
    <span
      className="inline-flex rounded-full px-2.5 py-1 text-[10px] font-semibold"
      style={{ background: 'var(--color-accent-soft)', color: 'var(--color-accent-text)' }}
    >
      {label}
    </span>
  )
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <span className="text-[11px]" style={{ color: 'var(--color-slate-400)' }}>{label}</span>
      <span className="text-[11px] font-semibold text-right" style={{ color: 'var(--color-slate-200)' }}>{value}</span>
    </div>
  )
}

// ─── Pet card ─────────────────────────────────────────────────────────────────
// The pet's profile as the client keeps it. Compact by default, so it can sit on every
// brief; the chevron opens the rest. No photos on the expert side, so an initial stands in.

function listOrNone(items: string[] | undefined) {
  return items && items.length > 0 ? items.join('; ') : 'None listed'
}

// "11 years" → "11 yrs", "5 months" → "5 mths", for the one-line card
function shortAge(age: string) {
  return age.replace(/ years?$/, (m) => (m === ' year' ? ' yr' : ' yrs')).replace(/ months?$/, (m) => (m === ' month' ? ' mth' : ' mths'))
}

// "Heart murmur +1 · on medication": the first condition, a count of the rest, and
// whether any medication is listed
function petFlag(pet: PetCard) {
  const conditions = pet.conditions ?? []
  const parts = [
    conditions.length > 0 ? conditions[0].replace(/\s*\(.*\)$/, '').replace(/,.*$/, '') + (conditions.length > 1 ? ` +${conditions.length - 1}` : '') : null,
    pet.medications?.length ? 'on medication' : null,
  ]
  return parts.filter(Boolean).join(' · ')
}

function PetCardView({ pet, defaultOpen = false }: { pet: PetCard; defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen)
  const hasProfile = pet.profileUpdatedAgo !== undefined
  // The colour note in brackets is left to the details
  const breed = pet.breed.replace(/\s*\(.*\)$/, '')
  const rest = [shortAge(pet.age), pet.weightKg ? `${pet.weightKg} kg` : null].filter(Boolean).join(' · ')
  const flag = petFlag(pet)
  const summary = [pet.name, breed, rest, flag].filter(Boolean).join(' · ')
  // One row: the breed truncates first, then the flag
  const line = (
    <span className="flex-1 min-w-0 flex items-baseline gap-1 text-[11px] whitespace-nowrap overflow-hidden" aria-hidden={hasProfile || undefined}>
      <span className="flex-shrink-0 font-semibold" style={{ color: 'var(--color-slate-100)' }}>{pet.name}</span>
      <span className="min-w-0 truncate" style={{ color: 'var(--color-slate-400)', flexShrink: 1000 }}>· {breed}</span>
      <span className="flex-shrink-0" style={{ color: 'var(--color-slate-400)' }}>· {rest}</span>
      {flag && <span className="min-w-0 truncate font-semibold" style={{ color: 'var(--color-accent-text)' }}>· {flag}</span>}
    </span>
  )
  const avatar = (
    <span
      aria-hidden="true"
      className="w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-semibold flex-shrink-0"
      style={{ background: 'var(--color-slate-700)', color: 'var(--color-slate-200)' }}
    >
      {pet.name[0]}
    </span>
  )
  const box = { background: 'var(--color-slate-900)', borderColor: 'var(--color-slate-700)' }

  // Community posts carry no profile, so there is nothing to open
  if (!hasProfile) {
    return (
      <div className="rounded-xl border min-h-9 px-2 py-1.5 flex items-center gap-2" style={box}>
        {avatar}
        {line}
      </div>
    )
  }

  return (
    <div className="rounded-xl border" style={box}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-label={`${summary}. ${open ? 'Hide' : 'Show'} pet details`}
        className="w-full min-h-9 px-2 py-1.5 flex items-center gap-2 text-left"
      >
        {avatar}
        {line}
        <svg
          width="12" height="12" viewBox="0 0 10 10" fill="none" aria-hidden="true"
          className={`flex-shrink-0 transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
        >
          <path d="M2 4l3 3 3-3" stroke="var(--color-slate-400)" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
      {open && (
        <div className="px-3 pb-3 border-t animate-fade-in" style={{ borderColor: 'var(--color-slate-700)' }}>
          <div className="pt-2.5 space-y-1.5">
            <PetRow label="Breed" value={pet.breed} />
            {pet.sex && <PetRow label="Sex" value={`${pet.sex === 'male' ? 'Male' : 'Female'}${pet.neutered === undefined ? '' : pet.neutered ? ', neutered' : ', not neutered'}`} />}
            <PetRow label="Conditions" value={listOrNone(pet.conditions)} />
            <PetRow label="Medication" value={listOrNone(pet.medications)} />
            {pet.vaccinations && <PetRow label="Vaccinations" value={pet.vaccinations} />}
            {pet.vetPractice && <PetRow label="Vet practice" value={pet.vetPractice} />}
          </div>
          <p className="text-[10px] pt-2" style={{ color: 'var(--color-slate-600)' }}>Profile updated {pet.profileUpdatedAgo}</p>
        </div>
      )}
    </div>
  )
}

function PetRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start gap-3">
      <span className="w-24 flex-shrink-0 text-[11px]" style={{ color: 'var(--color-slate-400)' }}>{label}</span>
      <span className="flex-1 min-w-0 text-[11px] leading-snug" style={{ color: 'var(--color-slate-100)' }}>{value}</span>
    </div>
  )
}

function Switch({ checked, label, onChange }: { checked: boolean; label: string; onChange: (v: boolean) => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className="w-12 h-7 rounded-full p-1 transition-colors flex-shrink-0"
      style={{ background: checked ? 'var(--color-accent)' : 'var(--color-slate-700)' }}
    >
      <span className={`block w-5 h-5 rounded-full bg-white transition-transform ${checked ? 'translate-x-5' : 'translate-x-0'}`} />
    </button>
  )
}

function Chevron() {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" fill="none" className="flex-shrink-0" aria-hidden="true">
      <path d="M6 4l4 4-4 4" stroke="var(--color-slate-400)" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function PageTitle({ children, note }: { children: string; note?: string }) {
  return (
    <div className="pt-2 pb-5">
      <h1 className="font-display text-[28px]" style={{ color: 'var(--color-slate-100)' }}>{children}</h1>
      {note && <p className="text-[11px] mt-1 leading-relaxed" style={{ color: 'var(--color-slate-400)' }}>{note}</p>}
    </div>
  )
}

function SectionHeader({ label, note }: { label: string; note?: string }) {
  return (
    <div className="mb-3">
      <p className="text-[10px] uppercase tracking-wide font-semibold" style={{ color: 'var(--color-accent-text)' }}>{label}</p>
      {note && <p className="text-[11px] mt-1" style={{ color: 'var(--color-slate-400)' }}>{note}</p>}
    </div>
  )
}

// ─── Tabs ─────────────────────────────────────────────────────────────────────

const TAB_SCREENS: ExpertScreen[] = ['home', 'chats', 'calls', 'profile']

const TAB_ICONS: Record<string, React.ReactNode> = {
  home: <path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" />,
  chats: <path d="M4 5h16a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H9l-5 4V6a1 1 0 0 1 1-1z" />,
  calls: (
    <path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a1 1 0 0 1-1 1A16 16 0 0 1 4 5a1 1 0 0 1 1-1z" />
  ),
  history: (
    <>
      <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
      <path d="M3 3v5h5M12 7v5l3 2" />
    </>
  ),
  profile: (
    <>
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21a8 8 0 0 1 16 0" />
    </>
  ),
}

function WorkspaceTabs({
  current,
  unreadChats,
  onSelect,
}: {
  current: ExpertScreen
  unreadChats: number
  onSelect: (s: ExpertScreen) => void
}) {
  const tabs: { id: ExpertScreen; label: string }[] = [
    { id: 'home', label: 'Home' },
    { id: 'chats', label: 'Chats' },
    { id: 'calls', label: 'Calls' },
    { id: 'profile', label: 'Profile' },
  ]

  return (
    <nav
      className="absolute left-3 right-3 bottom-3 flex gap-1 p-1.5 rounded-full border shadow-lg"
      style={{ background: 'var(--color-slate-900)', borderColor: 'var(--color-slate-700)' }}
      aria-label="Expert workspace"
    >
      {tabs.map((tab) => {
        const active = current === tab.id
        return (
          <button
            key={tab.id}
            type="button"
            onClick={() => onSelect(tab.id)}
            aria-current={active ? 'page' : undefined}
            className="flex-1 min-w-0 min-h-12 py-1.5 rounded-full text-[10px] font-semibold transition-colors flex flex-col items-center justify-center gap-0.5"
            style={{
              color: active ? 'var(--color-accent-text)' : 'var(--color-slate-400)',
              background: active ? 'var(--color-accent-soft)' : 'transparent',
            }}
          >
            <span className="relative flex">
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
              {tab.id === 'chats' && unreadChats > 0 && (
                <span
                  role="img"
                  aria-label={`${unreadChats} unread ${unreadChats === 1 ? 'chat' : 'chats'}`}
                  className="absolute -top-0.5 -right-1 w-2 h-2 rounded-full border"
                  style={{ background: 'var(--color-accent)', borderColor: 'var(--color-slate-900)' }}
                />
              )}
            </span>
            <span className="max-w-full truncate leading-none">{tab.label}</span>
          </button>
        )
      })}
    </nav>
  )
}

// ─── ActiveConsultationCard ───────────────────────────────────────────────────

function ActiveConsultationCard({ consultation, onOpen }: { consultation: Consultation; onOpen: () => void }) {
  const last = consultation.messages[consultation.messages.length - 1]
  const waiting = last.from === 'client'
  const status = consultation.clientTyping ? 'Client is typing…' : waiting ? 'Client is waiting for your reply' : 'Waiting for the client'
  return (
    <button
      type="button"
      onClick={onOpen}
      className="w-full rounded-3xl p-4 text-left border"
      style={{ background: 'var(--color-slate-900)', borderColor: waiting ? 'var(--color-accent)' : 'var(--color-slate-700)' }}
    >
      <div className="flex items-center justify-between gap-3 mb-2">
        <div className="flex items-center gap-2">
          <TagBadge label={consultation.tag} />
          {consultation.unread && (
            <span className="text-[9px] font-semibold uppercase tracking-wide" style={{ color: 'var(--color-accent-text)' }}>New message</span>
          )}
        </div>
        <span className="text-[12px] font-bold" style={{ color: 'var(--color-accent-text)' }}>£{consultation.payout.toFixed(2)}</span>
      </div>
      <div className="flex items-center gap-2">
        <span
          className={`w-2 h-2 rounded-full flex-shrink-0 ${waiting ? 'animate-pulse' : ''}`}
          style={{ background: waiting ? 'var(--color-accent)' : 'var(--color-slate-600)' }}
          aria-hidden="true"
        />
        <p className="text-[12px] font-semibold" style={{ color: 'var(--color-slate-100)' }}>{status}</p>
      </div>
      <p className="text-[11px] mt-1 line-clamp-1" style={{ color: 'var(--color-slate-400)' }}>{SCENARIOS[consultation.id].summary}</p>
      <p className="text-[10px] font-semibold mt-2" style={{ color: 'var(--color-accent-text)' }}>Open chat ›</p>
    </button>
  )
}

// ─── RequestCard ──────────────────────────────────────────────────────────────
// One card for offers on Home and for the open pool. No countdown: the real build
// will time offers out and pass them on, which the demo leaves to the notes.

function RequestCard({
  request,
  acceptLabel,
  acceptDisabled = false,
  onAccept,
  onDecline,
}: {
  request: DummyRequest
  acceptLabel: string
  acceptDisabled?: boolean
  onAccept: () => void
  onDecline?: () => void
}) {
  const [expanded, setExpanded] = useState(false)
  const format = request.format === 'call' && request.call ? `Call · ${request.call.day} ${request.call.time}` : 'Chat'
  return (
    <article
      className="rounded-3xl p-5 border"
      style={{ background: 'var(--color-slate-900)', borderColor: 'var(--color-slate-700)' }}
    >
      <div className="flex items-start justify-between gap-3 mb-3">
        <div className="flex items-center gap-1.5 flex-wrap">
          <TagBadge label={request.tag} />
          <span
            className="inline-flex rounded-full px-2.5 py-1 text-[10px] font-semibold"
            style={{ background: 'var(--color-slate-800)', color: 'var(--color-slate-200)' }}
          >
            {format}
          </span>
        </div>
        <span className="text-[10px] flex-shrink-0 pt-1" style={{ color: 'var(--color-slate-600)' }}>{request.receivedAgo}</span>
      </div>

      <p className="text-[13px] font-semibold" style={{ color: 'var(--color-slate-100)' }}>{petLine(PET_CARDS[request.id])}</p>
      <p className="text-[12px] leading-relaxed mt-1" style={{ color: 'var(--color-slate-400)' }}>{SCENARIOS[request.id].summary}</p>

      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        aria-expanded={expanded}
        className="min-h-9 -ml-1 px-1 mt-1 text-[11px] font-semibold"
        style={{ color: 'var(--color-accent-text)' }}
      >
        {expanded ? 'Hide request' : 'Read the full request'}
      </button>
      {expanded && (
        <div className="mb-2 space-y-2 animate-fade-in">
          <PetCardView pet={PET_CARDS[request.id]} defaultOpen />
          <p className="text-[12px] leading-[1.7] rounded-2xl p-3" style={{ background: 'var(--color-slate-800)', color: 'var(--color-slate-200)' }}>
            {request.query}
          </p>
          {request.call && (
            <div className="rounded-2xl p-3 space-y-1.5 border" style={{ borderColor: 'var(--color-slate-700)' }}>
              <Row label="Client" value={request.call.clientName} />
              <Row label="When" value={`${request.call.day} at ${request.call.time}`} />
              <Row label="Length" value={request.call.duration} />
            </div>
          )}
        </div>
      )}

      <div className="flex items-center justify-between gap-3 pt-3 mt-1" style={{ borderTop: '1px solid var(--color-slate-700)' }}>
        <span className="text-[10px] leading-snug" style={{ color: 'var(--color-slate-400)' }}>
          {request.tier === EXPERT.tier ? request.tier : `Booked as ${request.tier} · payout follows the tier booked`}
        </span>
        <span className="text-[13px] font-bold flex-shrink-0" style={{ color: 'var(--color-accent-text)' }}>£{request.payout.toFixed(2)}</span>
      </div>

      <div className="flex gap-2 mt-4">
        {onDecline && (
          <button
            type="button"
            onClick={onDecline}
            className="flex-1 min-h-11 rounded-2xl border text-[12px] font-semibold"
            style={{ borderColor: 'var(--color-slate-700)', color: 'var(--color-slate-400)' }}
          >
            Decline
          </button>
        )}
        <button
          type="button"
          onClick={onAccept}
          disabled={acceptDisabled}
          className="flex-1 min-h-11 rounded-2xl text-white text-[12px] font-semibold disabled:opacity-40"
          style={{ background: 'var(--color-accent)' }}
        >
          {acceptLabel}
        </button>
      </div>
    </article>
  )
}

function acceptLabelFor(request: DummyRequest) {
  return request.format === 'call' ? 'Accept call' : 'Accept chat'
}

// ─── HomeScreen ───────────────────────────────────────────────────────────────

function BellButton({ unseen, onClick }: { unseen: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={unseen ? 'Notifications, new activity' : 'Notifications'}
      className="relative w-11 h-11 rounded-full border flex items-center justify-center flex-shrink-0"
      style={{ background: 'var(--color-slate-900)', borderColor: 'var(--color-slate-700)', color: 'var(--color-slate-200)' }}
    >
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M6 9a6 6 0 0 1 12 0c0 6 2.5 8 2.5 8h-17S6 15 6 9z" />
        <path d="M10 20.5a2.2 2.2 0 0 0 4 0" />
      </svg>
      {unseen && (
        <span
          aria-hidden="true"
          className="absolute top-2 right-2.5 w-2.5 h-2.5 rounded-full border-2"
          style={{ background: 'var(--color-accent)', borderColor: 'var(--color-slate-900)' }}
        />
      )}
    </button>
  )
}

// A compact link row for Home's "in progress" summaries
function SummaryRow({ label, value, detail, onClick }: { label: string; value: string; detail?: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="w-full rounded-2xl px-4 py-3 text-left border flex items-center gap-3"
      style={{ background: 'var(--color-slate-900)', borderColor: 'var(--color-slate-700)' }}
    >
      <div className="flex-1 min-w-0">
        <p className="text-[10px] uppercase tracking-wide" style={{ color: 'var(--color-slate-400)' }}>{label}</p>
        <p className="text-[13px] font-semibold mt-0.5 truncate" style={{ color: 'var(--color-slate-100)' }}>{value}</p>
        {detail && <p className="text-[11px] truncate" style={{ color: 'var(--color-slate-400)' }}>{detail}</p>}
      </div>
      <Chevron />
    </button>
  )
}

function HomeScreen({
  available,
  offers,
  consultations,
  nextCall,
  unseenNotifications,
  onAvailabilityChange,
  onAccept,
  onDecline,
  onOpenNotifications,
  onGoChats,
  onGoCalls,
}: {
  available: boolean
  offers: DummyRequest[]
  consultations: Consultation[]
  nextCall: DummyCall | null
  unseenNotifications: boolean
  onAvailabilityChange: (v: boolean) => void
  onAccept: (request: DummyRequest) => void
  onDecline: (id: string) => void
  onOpenNotifications: () => void
  onGoChats: () => void
  onGoCalls: () => void
}) {
  const waitingCount = consultations.filter((c) => c.messages[c.messages.length - 1].from === 'client').length
  return (
    <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-5 pb-28 animate-fade-in">
      <div className="pt-2 pb-5 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] uppercase tracking-wide" style={{ color: 'var(--color-slate-400)' }}>Good morning</p>
          <h1 className="font-display text-[30px]" style={{ color: 'var(--color-slate-100)' }}>{EXPERT.name}</h1>
        </div>
        <BellButton unseen={unseenNotifications} onClick={onOpenNotifications} />
      </div>

      {/* Availability */}
      <div
        className="rounded-3xl px-5 py-4 mb-5 flex items-center justify-between gap-4 border"
        style={{ background: 'var(--color-slate-900)', borderColor: 'var(--color-slate-700)' }}
      >
        <div className="min-w-0">
          <p className="text-[13px] font-semibold" style={{ color: 'var(--color-slate-100)' }}>Available for requests</p>
          <p className="text-[10px] mt-1" style={{ color: 'var(--color-slate-400)' }}>
            {available ? 'Clients can be matched with you' : 'New matching is paused'}
          </p>
        </div>
        <Switch checked={available} label="Available for requests" onChange={onAvailabilityChange} />
      </div>

      {/* New requests */}
      <section className="mb-6">
        <SectionHeader label={offers.length > 0 && available ? `New requests · ${offers.length}` : 'New requests'} />
        {!available ? (
          <p className="text-[11px] leading-relaxed rounded-2xl p-4" style={{ background: 'var(--color-slate-800)', color: 'var(--color-slate-400)' }}>
            You are unavailable, so no new requests are offered to you. Turn availability on to receive them.
          </p>
        ) : offers.length === 0 ? (
          <p className="text-[11px] leading-relaxed rounded-2xl p-4" style={{ background: 'var(--color-slate-800)', color: 'var(--color-slate-400)' }}>
            No new requests right now. Requests matched to you appear here.
          </p>
        ) : (
          <div className="space-y-3">
            {offers.map((req) => (
              <RequestCard
                key={req.id}
                request={req}
                acceptLabel={acceptLabelFor(req)}
                onAccept={() => onAccept(req)}
                onDecline={() => onDecline(req.id)}
              />
            ))}
          </div>
        )}
      </section>

      {/* In progress */}
      {(consultations.length > 0 || nextCall) && (
        <section className="mb-5">
          <SectionHeader label="In progress" />
          <div className="space-y-2">
            {consultations.length > 0 && (
              <SummaryRow
                label="Chats"
                value={`${consultations.length} active ${consultations.length === 1 ? 'chat' : 'chats'}`}
                detail={waitingCount > 0 ? `${waitingCount} waiting for your reply` : 'Waiting for clients'}
                onClick={onGoChats}
              />
            )}
            {nextCall && (
              <SummaryRow
                label="Next call"
                value={`${nextCall.day} at ${nextCall.time}`}
                detail={`${nextCall.clientName} · ${nextCall.topic}`}
                onClick={onGoCalls}
              />
            )}
          </div>
        </section>
      )}
    </div>
  )
}

// ─── NotificationsScreen ──────────────────────────────────────────────────────

function ActivityIcon({ icon }: { icon: Activity['icon'] }) {
  return (
    <div
      className="w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0"
      style={{ background: 'var(--color-slate-800)', color: 'var(--color-slate-200)' }}
    >
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        {icon === 'chat' && TAB_ICONS.chats}
        {icon === 'call' && TAB_ICONS.calls}
        {icon === 'question' && (
          <>
            <circle cx="12" cy="12" r="9" />
            <path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6v.6M12 17h.01" />
          </>
        )}
        {icon === 'helpful' && (
          <path d="M7 10v10H4V10zM7 10l4-7a2 2 0 0 1 2 2v4h5.5a2 2 0 0 1 2 2.3l-1.2 7A2 2 0 0 1 17.3 20H7" />
        )}
        {icon === 'payout' && (
          <>
            <circle cx="12" cy="12" r="9" />
            <path d="M14.5 8.5c-.5-.9-1.5-1.5-2.7-1.5-1.6 0-2.8 1-2.8 2.4 0 3.2 5.8 1.8 5.8 4.9 0 1.4-1.3 2.7-3 2.7-1.3 0-2.4-.6-2.9-1.6M12 5.5V7M12 17v1.5" />
          </>
        )}
      </svg>
    </div>
  )
}

// A sub-header row at the top of Notifications, like a "Follow requests" row
function PoolRow({
  title,
  detail,
  count,
  icon,
  onClick,
}: {
  title: string
  detail: string
  count: number
  icon: 'requests' | 'questions'
  onClick: () => void
}) {
  return (
    <button type="button" onClick={onClick} className="w-full min-h-14 py-3 flex items-center gap-3 text-left">
      <div
        className="w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0"
        style={{ background: 'var(--color-accent-soft)', color: 'var(--color-accent-text)' }}
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          {icon === 'requests' ? (
            <>
              <path d="M3 13h5l1.5 3h5L16 13h5" />
              <path d="M5.5 5h13L21 13v6a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-6z" />
            </>
          ) : (
            <>
              <circle cx="12" cy="12" r="9" />
              <path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6v.6M12 17h.01" />
            </>
          )}
        </svg>
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-[13px] font-semibold" style={{ color: 'var(--color-slate-100)' }}>{title}</p>
        <p className="text-[11px] leading-snug" style={{ color: 'var(--color-slate-400)' }}>{detail}</p>
      </div>
      <span className="text-[12px] font-semibold" style={{ color: count > 0 ? 'var(--color-accent-text)' : 'var(--color-slate-400)' }}>{count}</span>
      <Chevron />
    </button>
  )
}

function NotificationsScreen({
  activity,
  openCount,
  hiddenOpenCount,
  questionCount,
  fresh,
  onOpenRequests,
  onOpenQuestions,
  onSelect,
}: {
  activity: Activity[]
  openCount: number
  hiddenOpenCount: number
  questionCount: number
  onOpenQuestions: () => void
  // Items that were unseen when the page opened; highlighted for this visit
  fresh: string[]
  onOpenRequests: () => void
  onSelect: (activity: Activity) => void
}) {
  const groups: Activity['group'][] = ['Today', 'Earlier']
  return (
    <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-5 pb-8 animate-fade-in">
      <PageTitle>Notifications</PageTitle>

      <div className="divide-y mb-6 border-y" style={{ borderColor: 'var(--color-slate-700)' }}>
        <PoolRow
          title="Open requests"
          detail={
            openCount > 0
              ? `${openCount} waiting for an expert to pick up`
              : hiddenOpenCount > 0
                ? 'Booked below your tier. Turn on lower-tier requests in Profile to see them.'
                : 'None waiting right now'
          }
          count={openCount}
          icon="requests"
          onClick={onOpenRequests}
        />
        <PoolRow
          title="Questions in your field"
          detail={questionCount > 0 ? `${questionCount} open ${questionCount === 1 ? 'question' : 'questions'} from pet owners in Community` : 'Your published answers'}
          count={questionCount}
          icon="questions"
          onClick={onOpenQuestions}
        />
      </div>

      {groups.map((group) => {
        const items = activity.filter((a) => a.group === group)
        if (items.length === 0) return null
        return (
          <section key={group} className="mb-6">
            <h2 className="text-[13px] font-semibold mb-1" style={{ color: 'var(--color-slate-100)' }}>{group}</h2>
            <ul>
              {items.map((item) => {
                const isFresh = fresh.includes(item.id)
                return (
                  <li key={item.id}>
                    <button type="button" onClick={() => onSelect(item)} className="w-full py-3 flex items-start gap-3 text-left">
                      <ActivityIcon icon={item.icon} />
                      <div className="flex-1 min-w-0">
                        <p className="text-[12px] leading-snug" style={{ color: 'var(--color-slate-100)', fontWeight: isFresh ? 600 : 400 }}>
                          {item.title}
                        </p>
                        <p className="text-[11px] leading-snug mt-0.5" style={{ color: 'var(--color-slate-400)' }}>
                          {item.detail} <span style={{ color: 'var(--color-slate-600)' }}>· {item.when}</span>
                        </p>
                      </div>
                      {isFresh && (
                        <span
                          role="img"
                          aria-label="New"
                          className="mt-1.5 w-2 h-2 rounded-full flex-shrink-0"
                          style={{ background: 'var(--color-accent)' }}
                        />
                      )}
                    </button>
                  </li>
                )
              })}
            </ul>
          </section>
        )
      })}
    </div>
  )
}

// ─── OpenRequestsScreen ───────────────────────────────────────────────────────

function OpenRequestsScreen({
  requests,
  available,
  hiddenCount,
  onTake,
  onGoProfile,
}: {
  requests: DummyRequest[]
  available: boolean
  hiddenCount: number
  onTake: (request: DummyRequest) => void
  onGoProfile: () => void
}) {
  return (
    <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-5 pb-8 animate-fade-in">
      <PageTitle note="Requests no expert has picked up yet. Anyone eligible can take one.">Open requests</PageTitle>

      {!available && requests.length > 0 && (
        <div className="rounded-2xl p-4 mb-4" style={{ background: 'var(--color-slate-800)' }}>
          <p className="text-[11px] font-semibold" style={{ color: 'var(--color-slate-200)' }}>Go available to take open requests</p>
          <p className="text-[10px] leading-relaxed mt-1" style={{ color: 'var(--color-slate-400)' }}>Availability is on Home.</p>
        </div>
      )}

      {hiddenCount > 0 && (
        <div className="rounded-2xl p-4 mb-4" style={{ background: 'var(--color-slate-800)' }}>
          <p className="text-[11px] font-semibold" style={{ color: 'var(--color-slate-200)' }}>
            {hiddenCount} open {hiddenCount === 1 ? 'request is' : 'requests are'} booked below your tier
          </p>
          <p className="text-[10px] leading-relaxed mt-1" style={{ color: 'var(--color-slate-400)' }}>
            Turn on "Also offer me lower-tier requests" in Profile to see them. Payout follows the tier booked.
          </p>
          <button
            type="button"
            onClick={onGoProfile}
            className="min-h-10 mt-2 px-4 rounded-xl text-[11px] font-semibold"
            style={{ background: 'var(--color-accent-soft)', color: 'var(--color-accent-text)' }}
          >
            Open Profile
          </button>
        </div>
      )}

      {requests.length === 0 && hiddenCount === 0 && (
        <p className="text-[11px] leading-relaxed rounded-2xl p-4" style={{ background: 'var(--color-slate-800)', color: 'var(--color-slate-400)' }}>
          No open requests right now.
        </p>
      )}

      <div className="space-y-3">
        {requests.map((req) => (
          <RequestCard key={req.id} request={req} acceptLabel="Take request" acceptDisabled={!available} onAccept={() => onTake(req)} />
        ))}
      </div>
    </div>
  )
}

// ─── CommunityScreen ──────────────────────────────────────────────────────────
// Open owner questions in Tom's field, and the answers he has published.

const SPECIES_LABEL: Record<PetCard['species'], string> = { dog: 'Dog', cat: 'Cat', rabbit: 'Rabbit' }

function AnswerCard({ answer }: { answer: PublishedAnswer }) {
  return (
    <div className="rounded-3xl p-5 border" style={{ background: 'var(--color-slate-900)', borderColor: 'var(--color-slate-700)' }}>
      <p className="text-[13px] font-semibold" style={{ color: 'var(--color-slate-100)' }}>{answer.questionTitle}</p>
      <p className="text-[11px] leading-relaxed mt-2 line-clamp-4 whitespace-pre-line" style={{ color: 'var(--color-slate-400)' }}>{answer.text}</p>
      <div className="flex items-center justify-between gap-3 pt-3 mt-3" style={{ borderTop: '1px solid var(--color-slate-700)' }}>
        <span className="text-[11px] font-semibold" style={{ color: 'var(--color-accent-text)' }}>Helpful · {answer.helpfulCount}</span>
        <span className="text-[10px]" style={{ color: 'var(--color-slate-600)' }}>Published {relativeTime(answer.publishedAt)}</span>
      </div>
    </div>
  )
}

function CommunityScreen({
  openQuestions,
  answers,
  onOpen,
}: {
  openQuestions: CommunityQuestion[]
  answers: PublishedAnswer[]
  onOpen: (id: string) => void
}) {
  return (
    <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-5 pb-8 animate-fade-in">
      <PageTitle note="Open questions from pet owners in Community. Answers are public, under your name.">
        Questions in your field
      </PageTitle>

      <section className="mb-7">
        <SectionHeader label={openQuestions.length > 0 ? `Open questions · ${openQuestions.length}` : 'Open questions'} />
        {openQuestions.length === 0 ? (
          <p className="text-[11px] leading-relaxed rounded-2xl p-4" style={{ background: 'var(--color-slate-800)', color: 'var(--color-slate-400)' }}>
            You have answered every open question in your field. New ones appear in Notifications.
          </p>
        ) : (
          <div className="space-y-3">
            {openQuestions.map((q) => (
              <button
                key={q.id}
                type="button"
                onClick={() => onOpen(q.id)}
                className="w-full rounded-3xl p-5 text-left border"
                style={{ background: 'var(--color-slate-900)', borderColor: 'var(--color-slate-700)' }}
              >
                <div className="flex items-start justify-between gap-3 mb-2">
                  <TagBadge label={SPECIES_LABEL[q.pet.species]} />
                  <span className="text-[10px] flex-shrink-0 pt-1" style={{ color: 'var(--color-slate-600)' }}>{q.postedAgo}</span>
                </div>
                <p className="text-[13px] font-semibold leading-snug" style={{ color: 'var(--color-slate-100)' }}>{q.title}</p>
                <p className="text-[11px] mt-1" style={{ color: 'var(--color-slate-400)' }}>{petLine(q.pet)}</p>
                <p className="text-[10px] font-semibold mt-3" style={{ color: 'var(--color-accent-text)' }}>Answer ›</p>
              </button>
            ))}
          </div>
        )}
      </section>

      <section>
        <SectionHeader label="Your answers" />
        <div className="space-y-3">
          {answers.map((a) => (
            <AnswerCard key={a.questionId} answer={a} />
          ))}
        </div>
      </section>
    </div>
  )
}

// ─── QuestionScreen ───────────────────────────────────────────────────────────
// Modelled on the case brief: the question, the pet, sourced rules to insert, and a
// blank box the expert writes in. Nothing is drafted for them.

function QuestionScreen({
  question,
  published,
  onPublish,
  onDone,
}: {
  question: CommunityQuestion
  published: PublishedAnswer | null
  onPublish: (text: string) => void
  onDone: () => void
}) {
  const [answer, setAnswer] = useState('')
  const inputRef = useRef<HTMLTextAreaElement>(null)
  const length = answer.trim().length
  const ready = length >= ANSWER_MIN_LENGTH

  function insertRule(rule: BriefRule) {
    setAnswer((prev) => (prev.trim() ? `${prev.trimEnd()}\n\n` : '') + `${rule.text} (Source: ${rule.source})`)
    setTimeout(() => inputRef.current?.focus(), 0)
  }

  return (
    <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-5 pb-8 animate-fade-in">
      <div className="pt-2 pb-4">
        <div className="flex items-center gap-2 mb-2">
          <TagBadge label={SPECIES_LABEL[question.pet.species]} />
          <span className="text-[10px]" style={{ color: 'var(--color-slate-600)' }}>{question.ownerFirstName} · {question.postedAgo}</span>
        </div>
        <h1 className="font-display text-[24px] leading-tight" style={{ color: 'var(--color-slate-100)' }}>{question.title}</h1>
      </div>

      <p className="text-[13px] leading-[1.7] rounded-2xl p-4 mb-3" style={{ background: 'var(--color-slate-900)', color: 'var(--color-slate-200)' }}>
        {question.body}
      </p>

      <div className="mb-5">
        <PetCardView pet={question.pet} />
      </div>

      {published ? (
        <section aria-live="polite">
          <BriefSectionTitle>Your answer</BriefSectionTitle>
          <div className="rounded-3xl p-5 border mb-3" style={{ background: 'var(--color-slate-900)', borderColor: 'var(--color-accent-border)' }}>
            <p className="text-[12px] leading-relaxed whitespace-pre-line" style={{ color: 'var(--color-slate-100)' }}>{published.text}</p>
            <div className="flex items-center justify-between gap-3 pt-3 mt-3" style={{ borderTop: '1px solid var(--color-slate-700)' }}>
              <span className="text-[11px] font-semibold" style={{ color: 'var(--color-accent-text)' }}>Helpful · {published.helpfulCount}</span>
              <span className="text-[10px]" style={{ color: 'var(--color-slate-600)' }}>Published {relativeTime(published.publishedAt)}</span>
            </div>
          </div>
          <p className="text-[11px] mb-5" style={{ color: 'var(--color-slate-400)' }}>Visible to pet owners in Community</p>
          <button
            type="button"
            onClick={onDone}
            className="w-full min-h-12 rounded-2xl text-white text-[13px] font-semibold"
            style={{ background: 'var(--color-accent)' }}
          >
            Back to questions
          </button>
        </section>
      ) : (
        <>
          <section className="mb-5">
            <BriefSectionTitle>Relevant rules</BriefSectionTitle>
            <div className="space-y-2">
              {question.rules.map((rule) => (
                <RuleCard key={rule.text} rule={rule} onInsert={insertRule} />
              ))}
            </div>
            <p className="text-[10px] mt-1.5 leading-relaxed" style={{ color: 'var(--color-slate-600)' }}>
              Check each rule against its source before relying on it. You are responsible for everything you publish.
            </p>
          </section>

          <section>
            <label htmlFor="community-answer" className="block">
              <BriefSectionTitle>Your answer</BriefSectionTitle>
            </label>
            <textarea
              id="community-answer"
              ref={inputRef}
              value={answer}
              onChange={(e) => setAnswer(e.target.value)}
              rows={6}
              placeholder={`Answer ${question.ownerFirstName}'s question in your own words…`}
              aria-describedby="community-answer-hint"
              className="w-full rounded-2xl px-4 py-3 outline-none text-[13px] leading-relaxed resize-none"
              style={{ background: 'var(--color-ground-deep)', color: 'var(--color-slate-100)', border: '1px solid var(--color-slate-700)' }}
            />
            <p id="community-answer-hint" className="text-[10px] mt-1.5 mb-4" style={{ color: 'var(--color-slate-600)' }}>
              {ready ? 'Published under your name in Community.' : `At least ${ANSWER_MIN_LENGTH} characters (${length} so far).`}
            </p>
            <button
              type="button"
              onClick={() => onPublish(answer.trim())}
              disabled={!ready}
              className="w-full min-h-12 rounded-2xl text-white text-[13px] font-semibold disabled:opacity-40"
              style={{ background: 'var(--color-accent)' }}
            >
              Publish answer
            </button>
          </section>
        </>
      )}
    </div>
  )
}

// ─── ChatsScreen ──────────────────────────────────────────────────────────────

function ChatsScreen({ consultations, onOpen }: { consultations: Consultation[]; onOpen: (id: string) => void }) {
  return (
    <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-5 pb-28 animate-fade-in">
      <PageTitle>Chats</PageTitle>
      {consultations.length === 0 ? (
        <p className="text-[11px] leading-relaxed rounded-2xl p-4" style={{ background: 'var(--color-slate-800)', color: 'var(--color-slate-400)' }}>
          No active chats. Chat requests you accept appear here.
        </p>
      ) : (
        <>
          <SectionHeader label={`${consultations.length} active ${consultations.length === 1 ? 'consultation' : 'consultations'}`} />
          <div className="space-y-2">
            {consultations.map((c) => (
              <ActiveConsultationCard key={c.id} consultation={c} onOpen={() => onOpen(c.id)} />
            ))}
          </div>
        </>
      )}
    </div>
  )
}

// ─── ConsultationScreen ───────────────────────────────────────────────────────

function NewTag() {
  return (
    <span
      className="text-[9px] font-semibold uppercase tracking-wide px-1.5 py-0.5 rounded"
      style={{ background: 'var(--color-accent-soft)', color: 'var(--color-accent-text)' }}
    >
      New
    </span>
  )
}

function BriefSectionTitle({ children }: { children: string }) {
  return (
    <p className="text-[10px] uppercase tracking-wide font-semibold mb-2" style={{ color: 'var(--color-slate-400)' }}>
      {children}
    </p>
  )
}

function RuleCard({ rule, onInsert }: { rule: BriefRule; onInsert?: (rule: BriefRule) => void }) {
  return (
    <div className="rounded-xl border px-3 py-2.5" style={{ background: 'var(--color-slate-900)', borderColor: 'var(--color-slate-700)' }}>
      <div className="flex items-start gap-2">
        <p className="flex-1 text-[12px] leading-relaxed" style={{ color: 'var(--color-slate-100)' }}>{rule.text}</p>
        {rule.isNew && <NewTag />}
      </div>
      <div className="flex items-center justify-between gap-3 mt-2">
        <a
          href={rule.url}
          target="_blank"
          rel="noreferrer"
          className="text-[10px] underline truncate"
          style={{ color: 'var(--color-slate-400)' }}
        >
          {rule.source}
        </a>
        {onInsert && (
          <button
            type="button"
            onClick={() => onInsert(rule)}
            className="flex-shrink-0 min-h-8 px-3 rounded-lg text-[10px] font-semibold"
            style={{ background: 'var(--color-accent-soft)', color: 'var(--color-accent-text)' }}
          >
            Insert
          </button>
        )}
      </div>
    </div>
  )
}

// Chats link facts to messages and let rules be inserted; a call's brief is read-only
// and shows the client's booking messages instead
function CaseBriefDrawer({
  brief,
  pet,
  bookingMessages,
  onClose,
  onShowFact,
  onInsertRule,
}: {
  brief: CaseBrief
  pet?: PetCard
  bookingMessages?: ChatMessage[]
  onClose: () => void
  onShowFact?: (quote: string) => void
  onInsertRule?: (rule: BriefRule) => void
}) {
  // Same pattern as the client demo's sheet: portalled over the whole app frame, focus
  // moves in, Escape closes, the rest of the frame is inert, and focus returns on close
  const [frame] = useState(() => document.querySelector<HTMLElement>('[data-app-frame]'))
  const containerRef = useRef<HTMLDivElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose

  useEffect(() => {
    const trigger = document.activeElement instanceof HTMLElement ? document.activeElement : null
    const background = frame
      ? Array.from(frame.children).filter((el) => el !== containerRef.current && !el.hasAttribute('inert'))
      : []
    background.forEach((el) => el.setAttribute('inert', ''))
    panelRef.current?.querySelector<HTMLElement>('button, a[href], [tabindex]:not([tabindex="-1"])')?.focus()
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') onCloseRef.current()
    }
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      background.forEach((el) => el.removeAttribute('inert'))
      trigger?.focus()
    }
  }, [frame])

  const drawer = (
    <div
      ref={containerRef}
      role="dialog"
      aria-modal="true"
      aria-label="Case brief"
      className="absolute inset-0 z-30 flex flex-col justify-end animate-fade-in"
    >
      {/* Click-away; Escape is the keyboard route */}
      <div aria-hidden="true" onClick={onClose} className="absolute inset-0" style={{ background: 'rgba(0,0,0,0.45)' }} />
      <div
        ref={panelRef}
        className="relative max-h-[85%] flex flex-col rounded-t-2xl border-t"
        style={{ background: 'var(--color-ground-base)', borderColor: 'var(--color-slate-700)' }}
      >
        <div className="flex-shrink-0 px-5 pt-4 pb-3 border-b" style={{ borderColor: 'var(--color-slate-700)' }}>
          <div className="flex items-center justify-between">
            <p className="text-[14px] font-semibold" style={{ color: 'var(--color-slate-100)' }}>Case brief</p>
            <button type="button" onClick={onClose} className="min-h-10 px-2 text-[11px] font-semibold" style={{ color: 'var(--color-slate-400)' }}>
              Close
            </button>
          </div>
          <p className="text-[10px] leading-relaxed" style={{ color: 'var(--color-slate-600)' }}>
            AI-prepared from the conversation. Facts and sources only — no recommendations. Only you can see this.
          </p>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-5 py-4 space-y-5">
          {pet && (
            <section>
              <BriefSectionTitle>Pet</BriefSectionTitle>
              <PetCardView pet={pet} defaultOpen />
            </section>
          )}

          {bookingMessages && (
            <section>
              <BriefSectionTitle>From the booking</BriefSectionTitle>
              <div className="space-y-2">
                {bookingMessages.map((msg) => (
                  <p key={msg.text} className="rounded-xl px-3 py-2.5 text-[12px] leading-relaxed" style={{ background: 'var(--color-slate-900)', color: 'var(--color-slate-200)' }}>
                    {msg.text}
                  </p>
                ))}
              </div>
            </section>
          )}

          <section>
            <BriefSectionTitle>Situation</BriefSectionTitle>
            <div className="rounded-xl border divide-y" style={{ borderColor: 'var(--color-slate-700)' }}>
              {brief.situation.map((fact) => {
                const content = (
                  <>
                    <span className="w-24 flex-shrink-0 text-[11px]" style={{ color: 'var(--color-slate-400)' }}>{fact.label}</span>
                    <span className="flex-1 min-w-0 text-[12px] leading-snug" style={{ color: 'var(--color-slate-100)' }}>{fact.value}</span>
                    {fact.isNew && <NewTag />}
                  </>
                )
                return onShowFact ? (
                  <button
                    key={fact.label + fact.value}
                    type="button"
                    onClick={() => onShowFact(fact.quote)}
                    className="w-full text-left px-3 py-2.5 flex items-start gap-3"
                    style={{ borderColor: 'var(--color-slate-700)' }}
                  >
                    {content}
                  </button>
                ) : (
                  <div key={fact.label + fact.value} className="px-3 py-2.5 flex items-start gap-3" style={{ borderColor: 'var(--color-slate-700)' }}>
                    {content}
                  </div>
                )
              })}
            </div>
            {onShowFact && <p className="text-[10px] mt-1.5" style={{ color: 'var(--color-slate-600)' }}>Tap a fact to see where the client said it.</p>}
          </section>

          <section>
            <BriefSectionTitle>Not yet known</BriefSectionTitle>
            <ul className="space-y-1.5">
              {brief.gaps.map((gap) => (
                <li key={gap.text} className="flex items-start gap-2 text-[12px] leading-snug" style={{ color: 'var(--color-slate-200)' }}>
                  <span className="mt-1.5 w-1 h-1 rounded-full flex-shrink-0" style={{ background: 'var(--color-slate-400)' }} />
                  <span className="flex-1">{gap.text}</span>
                  {gap.isNew && <NewTag />}
                </li>
              ))}
            </ul>
          </section>

          <section>
            <BriefSectionTitle>Relevant rules</BriefSectionTitle>
            <div className="space-y-2">
              {brief.rules.map((rule) => (
                <RuleCard key={rule.text} rule={rule} onInsert={onInsertRule} />
              ))}
            </div>
            <p className="text-[10px] mt-1.5 leading-relaxed" style={{ color: 'var(--color-slate-600)' }}>
              Check each rule against its source before relying on it. You are responsible for everything you send.
            </p>
          </section>
        </div>
      </div>
    </div>
  )
  return frame ? createPortal(drawer, frame) : drawer
}

function ConsultationScreen({
  consultation,
  onOpenBrief,
  onSend,
  onComplete,
  onBack,
}: {
  consultation: Consultation
  onOpenBrief: () => void
  onSend: (text: string) => void
  onComplete: () => void
  onBack: () => void
}) {
  const { messages, brief, briefUnseen, clientTyping } = consultation
  const listRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)
  const messageRefs = useRef<(HTMLDivElement | null)[]>([])
  const [reply, setReply] = useState('')
  const [briefOpen, setBriefOpen] = useState(false)
  const [highlighted, setHighlighted] = useState<number | null>(null)

  useEffect(() => {
    const list = listRef.current
    if (list) list.scrollTo({ top: list.scrollHeight, behavior: 'smooth' })
  }, [messages, clientTyping])

  useEffect(() => {
    if (highlighted === null) return
    const timer = setTimeout(() => setHighlighted(null), 1800)
    return () => clearTimeout(timer)
  }, [highlighted])

  function openBrief() {
    setBriefOpen(true)
    onOpenBrief()
  }

  function showFact(quote: string) {
    setBriefOpen(false)
    const index = messages.findIndex((m) => m.from === 'client' && m.text.includes(quote))
    if (index === -1) return
    messageRefs.current[index]?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    setHighlighted(index)
  }

  function insertRule(rule: BriefRule) {
    setReply((prev) => (prev.trim() ? `${prev.trimEnd()}\n\n` : '') + `${rule.text} (Source: ${rule.source})`)
    setBriefOpen(false)
    setTimeout(() => inputRef.current?.focus(), 0)
  }

  function send() {
    if (!reply.trim()) return
    onSend(reply.trim())
    setReply('')
  }

  return (
    <div className="relative flex-1 min-h-0 flex flex-col animate-fade-in">
      {/* Header */}
      <div
        className="flex-shrink-0 px-5 py-3 border-b"
        style={{ borderColor: 'var(--color-slate-700)', background: 'var(--color-ground-deep)' }}
      >
        <div className="flex items-center justify-between gap-3">
          <button type="button" onClick={onBack} className="min-h-10 px-2 text-[11px] font-semibold" style={{ color: 'var(--color-slate-400)' }}>Back</button>
          <div className="text-center min-w-0">
            <p className="text-[13px] font-semibold" style={{ color: 'var(--color-slate-100)' }}>Active consultation</p>
            <p className="text-[10px]" style={{ color: 'var(--color-slate-400)' }}>{consultation.tag}</p>
          </div>
          <button
            type="button"
            onClick={onComplete}
            className="min-h-10 px-3 rounded-xl text-[11px] font-semibold"
            style={{ background: 'var(--color-slate-800)', color: 'var(--color-slate-200)' }}
          >
            Complete
          </button>
        </div>
      </div>

      {/* Request summary + brief entry point */}
      <div className="flex-shrink-0 px-5 py-3 flex items-center gap-3" style={{ background: 'var(--color-accent-soft)' }}>
        <div className="flex-1 min-w-0">
          <p className="text-[10px] uppercase tracking-wide font-semibold mb-1" style={{ color: 'var(--color-accent-text)' }}>Request summary</p>
          <p className="text-[11px] leading-relaxed line-clamp-2" style={{ color: 'var(--color-slate-400)' }}>
            {SCENARIOS[consultation.id].summary}
          </p>
        </div>
        <button
          type="button"
          onClick={openBrief}
          className="relative flex-shrink-0 min-h-10 px-3 rounded-xl border text-[11px] font-semibold flex items-center gap-1.5"
          style={{ background: 'var(--color-ground-base)', borderColor: 'var(--color-accent-border)', color: 'var(--color-accent-text)' }}
        >
          <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">
            <rect x="1.5" y="0.5" width="9" height="11" rx="1.5" stroke="currentColor" strokeWidth="1.1" />
            <path d="M3.5 3.5h5M3.5 6h5M3.5 8.5h3" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" />
          </svg>
          Brief
          {briefUnseen && (
            <span
              aria-label="Brief updated"
              className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full border-2"
              style={{ background: 'var(--color-accent)', borderColor: 'var(--color-ground-base)' }}
            />
          )}
        </button>
      </div>

      {/* Pet profile, on hand every time the chat is opened */}
      <div className="flex-shrink-0 px-5 pt-2">
        <PetCardView pet={PET_CARDS[consultation.id]} />
      </div>

      {/* Messages */}
      <div ref={listRef} className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-5 py-5 space-y-4">
        {messages.map((msg, i) => (
          <div
            key={i}
            ref={(el) => { messageRefs.current[i] = el }}
            className={`flex ${msg.from === 'expert' ? 'justify-end' : 'justify-start'}`}
          >
            <div
              className="max-w-[84%] rounded-2xl px-4 py-3 text-[13px] leading-relaxed whitespace-pre-line transition-shadow duration-300"
              style={{
                background: msg.from === 'expert' ? 'var(--color-accent)' : 'var(--color-slate-900)',
                color: msg.from === 'expert' ? 'white' : 'var(--color-slate-200)',
                boxShadow: highlighted === i ? '0 0 0 2px var(--color-accent)' : 'none',
              }}
            >
              {msg.text}
            </div>
          </div>
        ))}
        {clientTyping && (
          <div className="flex justify-start">
            <div className="rounded-2xl px-4 py-3 flex items-center gap-1" style={{ background: 'var(--color-slate-900)' }}>
              {[0, 1, 2].map((n) => (
                <span
                  key={n}
                  className="w-1.5 h-1.5 rounded-full animate-bounce"
                  style={{ background: 'var(--color-slate-400)', animationDelay: `${n * 0.15}s` }}
                />
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Composer */}
      <div className="flex-shrink-0 border-t px-4 pt-3 pb-3" style={{ borderColor: 'var(--color-slate-700)', background: 'var(--color-ground-base)' }}>
        <div className="flex items-end gap-2">
          <textarea
            ref={inputRef}
            value={reply}
            onChange={(e) => setReply(e.target.value)}
            rows={reply.includes('\n') || reply.length > 60 ? 4 : 1}
            placeholder="Reply to the client…"
            aria-label="Your reply"
            className="flex-1 min-w-0 rounded-2xl px-4 py-3 outline-none text-[13px] leading-relaxed resize-none"
            style={{
              background: 'var(--color-ground-deep)',
              color: 'var(--color-slate-100)',
              border: '1px solid var(--color-slate-700)',
            }}
          />
          <button
            type="button"
            onClick={send}
            disabled={!reply.trim()}
            aria-label="Send message"
            className="w-11 h-11 rounded-full flex items-center justify-center flex-shrink-0 disabled:opacity-40"
            style={{ background: 'var(--color-accent)' }}
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <path d="M14 8L2 2l3 6-3 6z" fill="white" />
            </svg>
          </button>
        </div>
      </div>

      {briefOpen && (
        <CaseBriefDrawer
          brief={brief}
          pet={PET_CARDS[consultation.id]}
          onClose={() => setBriefOpen(false)}
          onShowFact={showFact}
          onInsertRule={insertRule}
        />
      )}
    </div>
  )
}

// ─── ConsultationCompleteScreen ────────────────────────────────────────────────

function ConsultationCompleteScreen({
  payout,
  onDone,
}: {
  payout: number
  onDone: () => void
}) {
  return (
    <div className="flex-1 flex flex-col items-center justify-center text-center px-8 animate-fade-in">
      <div
        className="w-16 h-16 rounded-full mb-6 flex items-center justify-center"
        style={{ background: 'var(--color-accent-soft)' }}
      >
        <svg width="28" height="28" viewBox="0 0 28 28" fill="none" aria-hidden="true">
          <path d="M6 14l6 6 10-12" stroke="var(--color-accent)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>
      <h2 className="font-display text-[28px] mb-2" style={{ color: 'var(--color-slate-100)' }}>Consultation complete</h2>
      <p className="text-[13px] leading-relaxed mb-2" style={{ color: 'var(--color-slate-400)' }}>
        Your payout of <span className="font-semibold" style={{ color: 'var(--color-accent-text)' }}>£{payout.toFixed(2)}</span> is being processed and will appear in your balance within 24 hours.
      </p>
      <p className="text-[11px] mb-8" style={{ color: 'var(--color-slate-600)' }}>
        The client will be prompted to rate this consultation.
      </p>
      <button
        type="button"
        onClick={onDone}
        className="w-full min-h-13 rounded-2xl text-white text-[14px] font-semibold"
        style={{ background: 'var(--color-accent)' }}
      >
        Back to dashboard
      </button>
    </div>
  )
}

// ─── CallsScreen ──────────────────────────────────────────────────────────────

function CallCard({
  call,
  onJoin,
  onOpenBrief,
}: {
  call: DummyCall
  onJoin: (id: string) => void
  onOpenBrief: (requestId: string) => void
}) {
  return (
    <div
      className="rounded-3xl p-5 border"
      style={{ background: 'var(--color-slate-900)', borderColor: 'var(--color-slate-700)' }}
    >
      <div className="flex items-start gap-3 mb-4">
        <div
          className="w-10 h-10 rounded-full flex items-center justify-center text-[14px] font-bold flex-shrink-0"
          style={{ background: 'var(--color-slate-700)', color: 'var(--color-slate-200)' }}
        >
          {call.clientInitial}
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-[13px] font-semibold" style={{ color: 'var(--color-slate-100)' }}>{call.clientName}</p>
          <p className="text-[11px]" style={{ color: 'var(--color-slate-400)' }}>{call.topic}</p>
        </div>
        <TagBadge label={call.tag} />
      </div>

      {call.justAccepted && (
        <p className="text-[10px] font-semibold uppercase tracking-wide mb-3" style={{ color: 'var(--color-accent-text)' }}>Just accepted</p>
      )}

      {PET_CARDS[call.id] && (
        <div className="mb-3 space-y-2">
          <PetCardView pet={PET_CARDS[call.id]} />
          {call.requestId && (
            <button
              type="button"
              onClick={() => onOpenBrief(call.requestId!)}
              className="w-full min-h-10 rounded-xl border text-[11px] font-semibold"
              style={{ borderColor: 'var(--color-accent-border)', color: 'var(--color-accent-text)' }}
            >
              Read the case brief
            </button>
          )}
        </div>
      )}

      <div className="space-y-2 mb-4">
        <Row label="When" value={`${call.day} at ${call.time}`} />
        <Row label="Duration" value={call.duration} />
        <Row label="Your payout" value={`£${call.payout.toFixed(2)}`} />
      </div>

      <button
        type="button"
        onClick={() => onJoin(call.id)}
        className="w-full min-h-10 rounded-2xl text-[12px] font-semibold"
        style={{ background: 'var(--color-slate-700)', color: 'var(--color-slate-200)' }}
      >
        Available {call.day} at {call.time}
      </button>
      <button
        type="button"
        onClick={() => onJoin(call.id)}
        className="w-full mt-2 text-[10px] font-semibold"
        style={{ color: 'var(--color-accent-text)' }}
      >
        Demo — join now
      </button>
    </div>
  )
}

// The next seven days, from tomorrow; a call never falls on the demo's today
const UPCOMING_DAY_OFFSETS = [1, 2, 3, 4, 5, 6, 7]

function CallsScreen({
  calls,
  hours,
  onJoin,
  onOpenBrief,
}: {
  calls: DummyCall[]
  hours: WeeklyHours
  onJoin: (id: string) => void
  onOpenBrief: (requestId: string) => void
}) {
  return (
    <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-5 pb-28 animate-fade-in">
      <div className="pt-2 pb-5">
        <h1 className="font-display text-[28px]" style={{ color: 'var(--color-slate-100)' }}>Calls</h1>
        <p className="text-[11px] mt-1" style={{ color: 'var(--color-slate-400)' }}>Upcoming calls, and the 30-minute slots still free in your hours.</p>
      </div>

      {calls.length === 0 && (
        <p className="text-[11px] leading-relaxed rounded-2xl p-4 mb-6" style={{ background: 'var(--color-slate-800)', color: 'var(--color-slate-400)' }}>
          No upcoming calls. Calls clients book, and call requests you accept, appear here.
        </p>
      )}

      <div className="space-y-6 mb-6">
        {UPCOMING_DAY_OFFSETS.map((offset) => {
          const dayCalls = calls.filter((c) => c.dayOffset === offset)
          const free = freeSlots(hours[weekdayIndex(offset)], dayCalls)
          return (
            <section key={offset} aria-labelledby={`calls-day-${offset}`}>
              <div className="flex items-baseline justify-between gap-3 mb-2">
                <h2 id={`calls-day-${offset}`} className="text-[13px] font-semibold" style={{ color: 'var(--color-slate-100)' }}>
                  {offset === 1 ? 'Tomorrow' : WEEKDAYS[weekdayIndex(offset)]}
                  {offset === 1 && <span className="font-normal" style={{ color: 'var(--color-slate-400)' }}> · {WEEKDAYS[weekdayIndex(offset)]}</span>}
                </h2>
                <span className="text-[11px] flex-shrink-0" style={{ color: free ? 'var(--color-accent-text)' : 'var(--color-slate-400)' }}>
                  {free === null ? 'Not available' : `${free} ${free === 1 ? 'slot' : 'slots'} free`}
                </span>
              </div>
              {dayCalls.length > 0 && (
                <div className="space-y-3">
                  {dayCalls.map((call) => (
                    <CallCard key={call.id} call={call} onJoin={onJoin} onOpenBrief={onOpenBrief} />
                  ))}
                </div>
              )}
            </section>
          )
        })}
      </div>

      <div className="rounded-2xl p-4" style={{ background: 'var(--color-slate-800)' }}>
        <p className="text-[11px] font-semibold mb-1" style={{ color: 'var(--color-slate-200)' }}>Calls are end-to-end encrypted</p>
        <p className="text-[10px] leading-relaxed" style={{ color: 'var(--color-slate-400)' }}>
          Join from a quiet location with a stable internet connection. Calls begin automatically when both parties join.
        </p>
      </div>
    </div>
  )
}

// ─── Weekly hours for calls ───────────────────────────────────────────────────
// Weekly hours only: no date-specific time off and no rescheduling in the demo.

type DayHours = { on: boolean; start: number; end: number }
// Monday first; times are minutes after midnight
type WeeklyHours = DayHours[]

const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
// The demo's today is a Monday, so "Tomorrow" is Tuesday and the Friday call is 4 days out
const DEMO_TODAY = 0
const CALL_MINUTES = 30

function weekdayIndex(dayOffset: number) {
  return (DEMO_TODAY + dayOffset) % 7
}

const NINE = 9 * 60
const SEED_HOURS: WeeklyHours = [
  ...Array.from({ length: 5 }, () => ({ on: true, start: NINE, end: 17 * 60 })),
  { on: true, start: NINE, end: 12 * 60 },
  // Off, with weekday times ready if it is turned on
  { on: false, start: NINE, end: 17 * 60 },
]

function loadHours(): WeeklyHours {
  const saved = loadJson<unknown>(EXPERT_KEYS.availabilityHours, null)
  const valid = Array.isArray(saved)
    && saved.length === 7
    && saved.every((d) => d && typeof d.on === 'boolean' && typeof d.start === 'number' && typeof d.end === 'number' && d.end > d.start)
  return valid ? (saved as WeeklyHours) : SEED_HOURS
}

// 30-minute slots in the day's hours that no booked call overlaps; null when the day is off
function freeSlots(day: DayHours, calls: DummyCall[]): number | null {
  if (!day.on) return null
  let free = 0
  for (let t = day.start; t + CALL_MINUTES <= day.end; t += CALL_MINUTES) {
    if (!calls.some((c) => c.startMinutes < t + CALL_MINUTES && c.startMinutes + CALL_MINUTES > t)) free++
  }
  return free
}

function clockLabel(minutes: number) {
  return `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`
}

// 06:00 to 22:00 in 30-minute steps
const TIME_OPTIONS = Array.from({ length: 33 }, (_, i) => 6 * 60 + i * 30)

// "Mon–Fri 09:00–17:00 · Sat 09:00–12:00": runs of consecutive days with the same hours
function hoursSummary(hours: WeeklyHours) {
  const parts: string[] = []
  let i = 0
  while (i < 7) {
    const day = hours[i]
    if (!day.on) { i++; continue }
    let j = i
    while (j + 1 < 7 && hours[j + 1].on && hours[j + 1].start === day.start && hours[j + 1].end === day.end) j++
    const days = i === j ? WEEKDAYS[i].slice(0, 3) : `${WEEKDAYS[i].slice(0, 3)}–${WEEKDAYS[j].slice(0, 3)}`
    parts.push(`${days} ${clockLabel(day.start)}–${clockLabel(day.end)}`)
    i = j + 1
  }
  return parts.length > 0 ? parts.join(' · ') : 'No hours set, so clients cannot book calls'
}

function TimeSelect({ label, value, onChange }: { label: string; value: number; onChange: (v: number) => void }) {
  return (
    <select
      aria-label={label}
      value={value}
      onChange={(e) => onChange(Number(e.target.value))}
      className="min-h-10 flex-1 min-w-0 rounded-xl px-3 text-[12px] outline-none"
      style={{ background: 'var(--color-ground-deep)', color: 'var(--color-slate-100)', border: '1px solid var(--color-slate-700)' }}
    >
      {TIME_OPTIONS.map((m) => (
        <option key={m} value={m}>{clockLabel(m)}</option>
      ))}
    </select>
  )
}

function AvailabilityScreen({ hours, onSave }: { hours: WeeklyHours; onSave: (hours: WeeklyHours) => void }) {
  const [draft, setDraft] = useState<WeeklyHours>(hours)
  const [saved, setSaved] = useState(false)
  const invalid = draft.some((d) => d.on && d.end <= d.start)
  const changed = JSON.stringify(draft) !== JSON.stringify(hours)

  function update(index: number, change: Partial<DayHours>) {
    setDraft((prev) => prev.map((d, i) => (i === index ? { ...d, ...change } : d)))
    setSaved(false)
  }

  return (
    <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-5 pb-8 animate-fade-in">
      <PageTitle note="Clients can book 30-minute calls in these hours. Calls already booked aren't affected by changes.">
        Availability
      </PageTitle>

      <div className="space-y-2 mb-5">
        {draft.map((day, i) => {
          const dayInvalid = day.on && day.end <= day.start
          return (
            <div
              key={WEEKDAYS[i]}
              className="rounded-2xl px-4 py-3 border"
              style={{ background: 'var(--color-slate-900)', borderColor: dayInvalid ? 'var(--color-accent)' : 'var(--color-slate-700)' }}
            >
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[13px] font-semibold" style={{ color: 'var(--color-slate-100)' }}>{WEEKDAYS[i]}</p>
                  {!day.on && <p className="text-[10px]" style={{ color: 'var(--color-slate-400)' }}>Not available</p>}
                </div>
                <Switch checked={day.on} label={`Available on ${WEEKDAYS[i]}`} onChange={(on) => update(i, { on })} />
              </div>
              {day.on && (
                <div className="flex items-center gap-2 mt-2">
                  <TimeSelect label={`${WEEKDAYS[i]} start`} value={day.start} onChange={(start) => update(i, { start })} />
                  <span className="text-[11px] flex-shrink-0" style={{ color: 'var(--color-slate-400)' }}>to</span>
                  <TimeSelect label={`${WEEKDAYS[i]} end`} value={day.end} onChange={(end) => update(i, { end })} />
                </div>
              )}
              {dayInvalid && (
                <p className="text-[10px] font-semibold mt-1.5" style={{ color: 'var(--color-accent-text)' }}>The end time must be after the start time.</p>
              )}
            </div>
          )
        })}
      </div>

      <button
        type="button"
        onClick={() => { onSave(draft); setSaved(true) }}
        disabled={invalid || !changed}
        className="w-full min-h-12 rounded-2xl text-white text-[13px] font-semibold disabled:opacity-40"
        style={{ background: 'var(--color-accent)' }}
      >
        Save hours
      </button>
      <p aria-live="polite" className="text-[10px] mt-2 text-center" style={{ color: 'var(--color-slate-400)' }}>
        {saved ? 'Hours saved' : invalid ? 'Fix the highlighted days to save.' : ''}
      </p>
    </div>
  )
}

// ─── CallActiveScreen ─────────────────────────────────────────────────────────

function CallActiveScreen({
  call,
  onEnd,
  onOpenBrief,
}: {
  call: DummyCall
  onEnd: () => void
  onOpenBrief: (requestId: string) => void
}) {
  const [elapsed, setElapsed] = useState(0)

  useEffect(() => {
    const t = setInterval(() => setElapsed((s) => s + 1), 1000)
    return () => clearInterval(t)
  }, [])

  const mins = String(Math.floor(elapsed / 60)).padStart(2, '0')
  const secs = String(elapsed % 60).padStart(2, '0')

  return (
    <div className="flex-1 flex flex-col items-center justify-center text-center px-6 animate-fade-in">
      <div className="w-20 h-20 rounded-full mb-4 flex items-center justify-center text-[28px] font-bold"
        style={{ background: 'var(--color-slate-800)', color: 'var(--color-slate-200)' }}>
        {call.clientInitial}
      </div>
      <p className="text-[13px] font-semibold mb-1" style={{ color: 'var(--color-slate-100)' }}>{call.clientName}</p>
      <p className="text-[11px] mb-2" style={{ color: 'var(--color-slate-400)' }}>{call.topic}</p>
      <p className="font-display text-[36px] mb-1" style={{ color: 'var(--color-slate-100)' }}>
        {mins}:{secs}
      </p>
      <p className={`text-[10px] ${PET_CARDS[call.id] ? 'mb-4' : 'mb-10'}`} style={{ color: 'var(--color-accent-text)' }}>Call in progress · Encrypted</p>
      {PET_CARDS[call.id] && (
        <div className="w-full mb-8 space-y-2 text-left">
          <PetCardView pet={PET_CARDS[call.id]} />
          {call.requestId && (
            <button
              type="button"
              onClick={() => onOpenBrief(call.requestId!)}
              className="w-full min-h-10 rounded-xl border text-[11px] font-semibold"
              style={{ borderColor: 'var(--color-accent-border)', color: 'var(--color-accent-text)' }}
            >
              Case brief
            </button>
          )}
        </div>
      )}

      <div className="flex items-center gap-6 mb-10">
        <button type="button" className="w-14 h-14 rounded-full flex items-center justify-center" style={{ background: 'var(--color-slate-800)' }} aria-label="Mute">
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
            <path d="M10 2a3 3 0 00-3 3v5a3 3 0 006 0V5a3 3 0 00-3-3zM5 10a5 5 0 0010 0M10 15v3" stroke="var(--color-slate-200)" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
        </button>
        <button type="button" className="w-14 h-14 rounded-full flex items-center justify-center" style={{ background: 'var(--color-slate-800)' }} aria-label="Speaker">
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
            <path d="M3 7h3l5-4v14l-5-4H3V7zM14 7a4 4 0 010 6" stroke="var(--color-slate-200)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      </div>

      <button
        type="button"
        onClick={onEnd}
        className="w-full min-h-13 rounded-2xl text-white text-[14px] font-semibold"
        style={{ background: '#c0392b' }}
      >
        End call
      </button>
    </div>
  )
}

// ─── History list ────────────────────────────────────────────────────────────

function HistoryList({ items }: { items: HistoryItem[] }) {
  return (
    <section aria-labelledby="history-heading" className="mt-8">
      <h2 id="history-heading" className="font-display text-[22px] mb-4" style={{ color: 'var(--color-slate-100)' }}>History</h2>
      <div className="space-y-3">
        {items.map((item) => (
          <div
            key={item.id}
            className="rounded-3xl p-5 border"
            style={{ background: 'var(--color-slate-900)', borderColor: 'var(--color-slate-700)' }}
          >
            <div className="flex items-start justify-between gap-3 mb-3">
              <div className="flex items-center gap-2 flex-wrap">
                <TagBadge label={item.tag} />
                <span
                  className="rounded-full px-2.5 py-1 text-[10px] font-semibold"
                  style={{ background: 'var(--color-slate-800)', color: 'var(--color-slate-400)' }}
                >
                  {item.format}
                </span>
              </div>
              <span className="text-[10px] flex-shrink-0" style={{ color: 'var(--color-slate-600)' }}>
                {item.daysAgo === 1 ? 'Yesterday' : `${item.daysAgo} days ago`}
              </span>
            </div>

            <p className="text-[12px] font-semibold mb-2" style={{ color: 'var(--color-slate-100)' }}>{item.querySnippet}</p>

            <div className="flex items-center gap-2 mb-3">
              <Stars rating={item.rating} />
              <span className="text-[10px]" style={{ color: 'var(--color-slate-600)' }}>{item.rating}.0</span>
            </div>

            <p className="text-[11px] leading-relaxed mb-3 italic" style={{ color: 'var(--color-slate-400)' }}>
              "{item.review}"
            </p>

            <div className="flex items-center justify-between pt-3" style={{ borderTop: '1px solid var(--color-slate-700)' }}>
              <span className="text-[10px]" style={{ color: 'var(--color-slate-600)' }}>Payout</span>
              <span className="text-[12px] font-bold" style={{ color: 'var(--color-accent-text)' }}>£{item.payout.toFixed(2)}</span>
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}

// ─── ProfileScreen ────────────────────────────────────────────────────────────

function ProfileScreen({
  historyItems,
  monthEarnings,
  crossTier,
  hiddenCount,
  hours,
  onCrossTierChange,
  onOpenAvailability,
}: {
  historyItems: HistoryItem[]
  monthEarnings: number
  crossTier: boolean
  hiddenCount: number
  hours: WeeklyHours
  onCrossTierChange: (v: boolean) => void
  onOpenAvailability: () => void
}) {
  return (
    <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-5 pb-28 animate-fade-in">
      <div className="pt-2 pb-5">
        <h1 className="font-display text-[28px]" style={{ color: 'var(--color-slate-100)' }}>Profile</h1>
      </div>

      {/* Identity card */}
      <div className="rounded-3xl p-5 border mb-4" style={{ background: 'var(--color-slate-900)', borderColor: 'var(--color-slate-700)' }}>
        <div className="flex items-center gap-4 mb-4">
          <div
            className="w-14 h-14 rounded-full flex items-center justify-center text-[22px] font-bold flex-shrink-0"
            style={{ background: 'var(--color-accent-soft)', color: 'var(--color-accent-text)' }}
          >
            TR
          </div>
          <div>
            <p className="text-[17px] font-semibold" style={{ color: 'var(--color-slate-100)' }}>{EXPERT.name}</p>
            <p className="text-[11px] mt-0.5" style={{ color: 'var(--color-slate-400)' }}>{EXPERT.speciality}</p>
            <span
              className="inline-flex mt-1 rounded-full px-2.5 py-1 text-[10px] font-semibold"
              style={{ background: 'var(--color-accent-soft)', color: 'var(--color-accent-text)' }}
            >
              {EXPERT.tier}
            </span>
          </div>
        </div>
        <div className="space-y-2">
          <Row label="Member since" value={EXPERT.memberSince} />
          <Row label="Avg. response time" value={EXPERT.responseTime} />
          <Row label="Next verification" value="In 94 days" />
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-3 mb-4">
        <div className="rounded-2xl p-4 border" style={{ background: 'var(--color-slate-900)', borderColor: 'var(--color-slate-700)' }}>
          <span className="block text-[9px] uppercase tracking-wide" style={{ color: 'var(--color-slate-400)' }}>Rating</span>
          <span className="block font-display text-[28px] mt-1" style={{ color: 'var(--color-slate-100)' }}>{EXPERT.rating} ★</span>
          <span className="block text-[10px] mt-1" style={{ color: 'var(--color-slate-600)' }}>From {EXPERT.consultations} consultations</span>
        </div>
        <div className="rounded-2xl p-4 border" style={{ background: 'var(--color-slate-900)', borderColor: 'var(--color-slate-700)' }}>
          <span className="block text-[9px] uppercase tracking-wide" style={{ color: 'var(--color-slate-400)' }}>Total earned</span>
          <span className="block font-display text-[28px] mt-1" style={{ color: 'var(--color-slate-100)' }}>£{EXPERT.totalEarnings.toFixed(0)}</span>
          <span className="block text-[10px] mt-1" style={{ color: 'var(--color-accent-text)' }}>£{monthEarnings.toFixed(0)} this month</span>
        </div>
      </div>

      {/* Weekly hours for calls */}
      <button
        type="button"
        onClick={onOpenAvailability}
        className="w-full rounded-3xl p-5 mb-4 flex items-center justify-between gap-4 border text-left"
        style={{ background: 'var(--color-slate-900)', borderColor: 'var(--color-slate-700)' }}
      >
        <div className="min-w-0">
          <p className="text-[13px] font-semibold" style={{ color: 'var(--color-slate-100)' }}>Availability for calls</p>
          <p className="text-[10px] mt-1 leading-relaxed" style={{ color: 'var(--color-slate-400)' }}>{hoursSummary(hours)}</p>
        </div>
        <Chevron />
      </button>

      {/* Cross-tier requests (opt-in) */}
      <div
        className="rounded-3xl p-5 mb-4 flex items-center justify-between gap-4 border"
        style={{ background: 'var(--color-slate-900)', borderColor: 'var(--color-slate-700)' }}
      >
        <div className="min-w-0">
          <p className="text-[13px] font-semibold" style={{ color: 'var(--color-slate-100)' }}>Also offer me lower-tier requests</p>
          <p className="text-[10px] mt-1 leading-relaxed" style={{ color: 'var(--color-slate-400)' }}>
            {crossTier
              ? "You'll also see requests booked below your tier in Open requests. Payout follows the tier booked."
              : hiddenCount > 0
                ? `Off. ${hiddenCount} lower-tier ${hiddenCount === 1 ? 'request is' : 'requests are'} hidden. Payout follows the tier booked.`
                : 'Off. You only see requests booked at your tier.'}
          </p>
        </div>
        <Switch checked={crossTier} label="Also offer me lower-tier requests" onChange={onCrossTierChange} />
      </div>

      {/* Earnings breakdown */}
      <div className="rounded-3xl p-5 border mb-4" style={{ background: 'var(--color-slate-900)', borderColor: 'var(--color-slate-700)' }}>
        <p className="text-[11px] uppercase tracking-wide mb-3" style={{ color: 'var(--color-slate-400)' }}>Payout rates</p>
        <div className="space-y-2">
          <Row label="Chat (Senior VP)" value="£32.00 per session" />
          <Row label="Call (Senior VP)" value={`£${SENIOR_CALL_PAYOUT.toFixed(2)} per call`} />
          <div className="h-px my-2" style={{ background: 'var(--color-slate-700)' }} />
          <Row label="Platform fee" value="About 30% of the client price" />
        </div>
      </div>

      {/* Credentials */}
      <div className="rounded-3xl p-5 border mb-4" style={{ background: 'var(--color-slate-900)', borderColor: 'var(--color-slate-700)' }}>
        <p className="text-[11px] uppercase tracking-wide mb-3" style={{ color: 'var(--color-slate-400)' }}>Verified credentials</p>
        <div className="space-y-3">
          {[
            { label: 'BVSc, veterinary medicine', sub: 'University of Bristol, 2012' },
            { label: 'Member of the Royal College of Veterinary Surgeons (MRCVS)', sub: 'RCVS register checked by Peasy' },
            { label: 'Small animal practice', sub: '12 years in general practice' },
          ].map((cred) => (
            <div key={cred.label} className="flex items-start gap-3">
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" className="flex-shrink-0 mt-0.5" aria-hidden="true">
                <circle cx="8" cy="8" r="6" stroke="var(--color-accent)" strokeWidth="1.4" />
                <path d="M5.5 8l2 2 3-3" stroke="var(--color-accent)" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              <div>
                <p className="text-[12px] font-semibold" style={{ color: 'var(--color-slate-100)' }}>{cred.label}</p>
                <p className="text-[10px]" style={{ color: 'var(--color-slate-400)' }}>{cred.sub}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="rounded-2xl p-4" style={{ background: 'var(--color-slate-800)' }}>
        <p className="text-[11px] font-semibold mb-1" style={{ color: 'var(--color-slate-200)' }}>Quality metrics</p>
        <div className="space-y-1.5 mt-2">
          <Row label="Client satisfaction" value="98%" />
          <Row label="Response within 2 min" value="94%" />
          <Row label="Substantiated complaints" value="0" />
        </div>
      </div>

      <HistoryList items={historyItems} />
    </div>
  )
}

// ─── Main component ───────────────────────────────────────────────────────────

function newConsultation(request: DummyRequest): Consultation {
  const scenario = SCENARIOS[request.id]
  return {
    id: request.id,
    tag: request.tag,
    payout: request.payout,
    messages: scenario.chat,
    brief: scenario.brief,
    briefUnseen: true,
    clientTyping: false,
    repliesDelivered: 0,
    awaitingClient: false,
    unread: false,
  }
}

function callFromRequest(request: DummyRequest, slot: CallSlot): DummyCall {
  return {
    id: request.id,
    clientInitial: slot.clientName[0],
    clientName: slot.clientName,
    tag: request.tag,
    topic: slot.topic,
    day: slot.day,
    time: slot.time,
    duration: slot.duration,
    payout: request.payout,
    dayOffset: slot.dayOffset,
    startMinutes: slot.startMinutes,
    requestId: request.id,
  }
}

// Already in progress when the expert logs in
const SEEDED_CONSULTATION: Consultation = {
  id: 'req-1',
  tag: 'Dog · Illness or injury',
  payout: 32,
  messages: SCENARIOS['req-1'].chat,
  brief: SCENARIOS['req-1'].brief,
  briefUnseen: true,
  clientTyping: false,
  repliesDelivered: 0,
  awaitingClient: false,
  unread: true,
}

// What happened to each request, chat and call, in the order it happened (saved). Chat
// messages are not saved: a chat reopens from its first message and replays its script.
type RequestStatus = 'accepted' | 'declined' | 'completed'
type RequestRecord = { id: string; status: RequestStatus }

const ALL_REQUESTS = [...INITIAL_REQUESTS, ...INITIAL_OPEN_REQUESTS]

// Rebuilds the lists from the seeds and the saved request state
function loadDashboard() {
  const records = loadJson<RequestRecord[]>(EXPERT_KEYS.requestState, [])
  const statusOf = (id: string) => records.find((r) => r.id === id)?.status
  const accepted = records
    .filter((r) => r.status === 'accepted')
    .map((r) => ALL_REQUESTS.find((req) => req.id === r.id))
    .filter((req): req is DummyRequest => req !== undefined)
  const completedChats = records
    .filter((r) => r.status === 'completed')
    .map((r) => (r.id === SEEDED_CONSULTATION.id ? SEEDED_CONSULTATION : ALL_REQUESTS.find((req) => req.id === r.id && req.format === 'chat')))
    .filter((c): c is Consultation | DummyRequest => c !== undefined)
  const completedCallPayouts = records
    .filter((r) => r.status === 'completed')
    .map((r) => {
      const seeded = DUMMY_CALLS.find((c) => c.id === r.id)
      const request = ALL_REQUESTS.find((req) => req.id === r.id && req.format === 'call')
      return seeded?.payout ?? request?.payout ?? 0
    })
  return {
    records,
    offers: INITIAL_REQUESTS.filter((r) => !statusOf(r.id)),
    openRequests: INITIAL_OPEN_REQUESTS.filter((r) => !statusOf(r.id)),
    consultations: [
      ...(statusOf(SEEDED_CONSULTATION.id) ? [] : [SEEDED_CONSULTATION]),
      ...accepted.filter((r) => r.format === 'chat').map(newConsultation),
    ],
    calls: [
      ...DUMMY_CALLS.filter((c) => !statusOf(c.id)),
      ...accepted.flatMap((r) => (r.format === 'call' && r.call ? [callFromRequest(r, r.call)] : [])),
    ],
    history: [
      ...completedChats.reverse().map((c): HistoryItem => ({
        id: `h-${c.id}`,
        tag: c.tag,
        querySnippet: SCENARIOS[c.id].historySnippet,
        payout: c.payout,
        daysAgo: 0,
        rating: 5,
        review: 'Awaiting client review.',
        format: 'Chat',
      })),
      ...HISTORY_ITEMS,
    ],
    monthEarnings: EXPERT.monthEarnings + completedChats.reduce((sum, c) => sum + c.payout, 0) + completedCallPayouts.reduce((sum, p) => sum + p, 0),
  }
}

export default function ExpertDashboard() {
  const navigate = useNavigate()
  // The first initialiser, so an outdated save is cleared before anything else reads it
  const [initial] = useState(() => {
    ensureExpertSeedVersion()
    return loadDashboard()
  })
  const [screen, setScreen] = useState<ExpertScreen>('home')
  const [requestRecords, setRequestRecords] = useState<RequestRecord[]>(initial.records)
  const [available, setAvailable] = useState(
    () => localStorage.getItem(EXPERT_KEYS.available) !== 'false'
  )
  const [crossTier, setCrossTier] = useState(
    () => localStorage.getItem(EXPERT_KEYS.crossTier) === 'true'
  )
  const [offers, setOffers] = useState<DummyRequest[]>(initial.offers)
  const [openRequests, setOpenRequests] = useState<DummyRequest[]>(initial.openRequests)
  const [seenNotifications, setSeenNotifications] = useState<string[]>(() => loadJson<string[]>(EXPERT_KEYS.seenNotifications, []))
  // Unseen when Notifications was last opened, so this visit can still highlight them
  const [freshNotifications, setFreshNotifications] = useState<string[]>([])
  const [consultations, setConsultations] = useState<Consultation[]>(initial.consultations)
  const [openConsultationId, setOpenConsultationId] = useState<string | null>(null)
  // Where Back from a chat goes (the tab or page it was opened from)
  const [chatReturn, setChatReturn] = useState<ExpertScreen>('chats')
  // Set when Profile is opened from Open requests, so Back returns there
  const [profileReturn, setProfileReturn] = useState<ExpertScreen | null>(null)
  const [completedPayout, setCompletedPayout] = useState<number | null>(null)
  const [activeCalls, setActiveCalls] = useState<DummyCall[]>(initial.calls)
  const [activeCallId, setActiveCallId] = useState<string | null>(null)
  const [historyItems, setHistoryItems] = useState<HistoryItem[]>(initial.history)
  const [monthEarnings, setMonthEarnings] = useState(initial.monthEarnings)
  const [hours, setHours] = useState<WeeklyHours>(loadHours)
  // Community answers published in the demo, newest first (saved)
  const [answers, setAnswers] = useState<PublishedAnswer[]>(() => loadJson<PublishedAnswer[]>(EXPERT_KEYS.answers, []))
  const [openQuestionId, setOpenQuestionId] = useState<string | null>(null)
  // The request whose case brief is open over Calls or a call in progress
  const [briefRequestId, setBriefRequestId] = useState<string | null>(null)

  useEffect(() => {
    localStorage.setItem(EXPERT_KEYS.available, String(available))
  }, [available])

  useEffect(() => {
    localStorage.setItem(EXPERT_KEYS.crossTier, String(crossTier))
  }, [crossTier])

  useEffect(() => {
    saveJson(EXPERT_KEYS.seenNotifications, seenNotifications)
  }, [seenNotifications])

  useEffect(() => {
    saveJson(EXPERT_KEYS.answers, answers)
  }, [answers])

  useEffect(() => {
    saveJson(EXPERT_KEYS.requestState, requestRecords)
  }, [requestRecords])

  useEffect(() => {
    saveJson(EXPERT_KEYS.availabilityHours, hours)
  }, [hours])

  function recordRequest(id: string, status: RequestStatus) {
    setRequestRecords((prev) =>
      prev.some((r) => r.id === id) ? prev.map((r) => (r.id === id ? { id, status } : r)) : [...prev, { id, status }]
    )
  }

  // Lower-tier bookings are only shown to experts who opted in
  const visibleOpenRequests = crossTier ? openRequests : openRequests.filter((r) => r.tier === EXPERT.tier)
  const hiddenCount = openRequests.length - visibleOpenRequests.length
  const activity = ACTIVITY.filter(
    (a) => !a.hideWhenCompleted || !requestRecords.some((r) => r.id === a.hideWhenCompleted && r.status === 'completed')
  )
  const unseenNotifications = activity.some((a) => !seenNotifications.includes(a.id))
  const sortedCalls = activeCalls.slice().sort((a, b) => a.dayOffset - b.dayOffset || a.startMinutes - b.startMinutes)
  const openQuestions = COMMUNITY_QUESTIONS.filter((q) => !answers.some((a) => a.questionId === q.id))
  const allAnswers = [...answers, ...SEEDED_ANSWERS]
  const openQuestion = COMMUNITY_QUESTIONS.find((q) => q.id === openQuestionId) ?? null

  const activeCall = activeCalls.find((c) => c.id === activeCallId) ?? null

  const showTabs = TAB_SCREENS.includes(screen)

  // A call's brief closes when the expert moves on (joins, ends or leaves the call)
  useEffect(() => {
    setBriefRequestId(null)
  }, [screen])

  function handleBack() {
    if (screen === 'notifications') { setScreen('home'); return }
    if (screen === 'open-requests') { setScreen('notifications'); return }
    if (screen === 'community') { setScreen('notifications'); return }
    if (screen === 'question') { setScreen('community'); return }
    if (screen === 'consultation') { setCompletedPayout(null); setScreen(chatReturn); return }
    if (screen === 'call-active') { setScreen('calls'); return }
    if (screen === 'availability') { setScreen('profile'); return }
    if (screen === 'profile' && profileReturn) { setScreen(profileReturn); setProfileReturn(null); return }
    navigate('/expert')
  }

  // Lets follow-up timers know whether the expert is looking at that consultation
  const openConsultationRef = useRef<string | null>(null)
  useEffect(() => {
    openConsultationRef.current = screen === 'consultation' ? openConsultationId : null
  }, [screen, openConsultationId])

  const openConsultation = consultations.find((c) => c.id === openConsultationId) ?? null

  function updateConsultation(id: string, change: (c: Consultation) => Partial<Consultation>) {
    setConsultations((prev) => prev.map((c) => (c.id === id ? { ...c, ...change(c) } : c)))
  }

  function handleOpenConsultation(id: string, from: ExpertScreen = 'chats') {
    setCompletedPayout(null)
    setOpenConsultationId(id)
    setChatReturn(from)
    updateConsultation(id, () => ({ unread: false }))
    setScreen('consultation')
  }

  function handleOpenNotifications() {
    setFreshNotifications(activity.filter((a) => !seenNotifications.includes(a.id)).map((a) => a.id))
    setSeenNotifications((prev) => [...new Set([...prev, ...activity.map((a) => a.id)])])
    setScreen('notifications')
  }

  function handleSelectActivity(activity: Activity) {
    const { target } = activity
    if (target.kind === 'chat') {
      // The chat may have been completed since
      if (consultations.some((c) => c.id === target.id)) handleOpenConsultation(target.id, 'notifications')
      else setScreen('chats')
      return
    }
    if (target.kind === 'question') {
      handleOpenQuestion(target.id)
      return
    }
    setScreen(target.kind)
  }

  function handleOpenQuestion(id: string) {
    setOpenQuestionId(id)
    setScreen('question')
  }

  function handlePublishAnswer(question: CommunityQuestion, text: string) {
    setAnswers((prev) => [
      { questionId: question.id, questionTitle: question.title, text, helpfulCount: 0, publishedAt: new Date().toISOString() },
      ...prev,
    ])
  }

  // Accepting a chat opens it; accepting a call books it at the client's chosen time
  function handleAcceptRequest(request: DummyRequest, from: ExpertScreen) {
    recordRequest(request.id, 'accepted')
    setOffers((prev) => prev.filter((r) => r.id !== request.id))
    setOpenRequests((prev) => prev.filter((r) => r.id !== request.id))
    if (request.format === 'call' && request.call) {
      const slot = request.call
      setActiveCalls((prev) => [
        ...prev.map((c) => ({ ...c, justAccepted: false })),
        { ...callFromRequest(request, slot), justAccepted: true },
      ])
      setScreen('calls')
      return
    }
    setConsultations((prev) => [...prev, newConsultation(request)])
    // Back from the new chat goes to Chats, where it now lives
    handleOpenConsultation(request.id, from === 'home' ? 'chats' : from)
  }

  // In the real product a declined offer passes to the next expert
  function handleDeclineRequest(id: string) {
    recordRequest(id, 'declined')
    setOffers((prev) => prev.filter((r) => r.id !== id))
  }

  function handleCompleteConsultation() {
    if (!openConsultation) return
    const { id, tag, payout } = openConsultation
    recordRequest(id, 'completed')
    setConsultations((prev) => prev.filter((c) => c.id !== id))
    setOpenConsultationId(null)
    setCompletedPayout(payout)
    setMonthEarnings((prev) => prev + payout)
    setHistoryItems((prev) => [
      {
        id: `h-${id}`,
        tag,
        querySnippet: SCENARIOS[id].historySnippet,
        payout,
        daysAgo: 0,
        rating: 5,
        review: 'Awaiting client review.',
        format: 'Chat',
      },
      ...prev,
    ])
  }

  function handleSend(text: string) {
    if (!openConsultation) return
    const { id, repliesDelivered, awaitingClient } = openConsultation
    const reply = SCENARIOS[id].replies[repliesDelivered]
    const scheduleReply = reply !== undefined && !awaitingClient
    updateConsultation(id, (c) => ({
      messages: [...c.messages, { from: 'expert', text }],
      awaitingClient: c.awaitingClient || scheduleReply,
    }))
    if (!scheduleReply) return
    setTimeout(() => updateConsultation(id, () => ({ clientTyping: true })), 2500)
    setTimeout(() => {
      updateConsultation(id, (c) => ({
        clientTyping: false,
        awaitingClient: false,
        repliesDelivered: c.repliesDelivered + 1,
        messages: [...c.messages, { from: 'client', text: reply.text }],
        unread: openConsultationRef.current !== id,
      }))
    }, 4500)
    setTimeout(() => {
      updateConsultation(id, (c) => ({ brief: withReplyBrief(c.brief, reply), briefUnseen: true }))
    }, 5000)
  }

  function handleJoinCall(id: string) {
    setActiveCallId(id)
    setScreen('call-active')
  }

  function handleEndCall() {
    if (!activeCall) return
    recordRequest(activeCall.id, 'completed')
    setActiveCalls((prev) => prev.filter((c) => c.id !== activeCallId))
    setMonthEarnings((prev) => prev + activeCall.payout)
    setActiveCallId(null)
    setScreen('calls')
  }

  return (
    <AppShell onHome={() => navigate('/expert')} onBack={handleBack} helpPath="/faq?for=expert">
      <main className="relative flex-1 min-h-0 overflow-hidden flex flex-col">
        {screen === 'home' && (
          <HomeScreen
            available={available}
            offers={offers}
            consultations={consultations}
            nextCall={sortedCalls[0] ?? null}
            unseenNotifications={unseenNotifications}
            onAvailabilityChange={setAvailable}
            onAccept={(req) => handleAcceptRequest(req, 'home')}
            onDecline={handleDeclineRequest}
            onOpenNotifications={handleOpenNotifications}
            onGoChats={() => setScreen('chats')}
            onGoCalls={() => setScreen('calls')}
          />
        )}

        {screen === 'notifications' && (
          <NotificationsScreen
            activity={activity}
            openCount={visibleOpenRequests.length}
            hiddenOpenCount={hiddenCount}
            questionCount={openQuestions.length}
            fresh={freshNotifications}
            onOpenRequests={() => setScreen('open-requests')}
            onOpenQuestions={() => setScreen('community')}
            onSelect={handleSelectActivity}
          />
        )}

        {screen === 'open-requests' && (
          <OpenRequestsScreen
            requests={visibleOpenRequests}
            available={available}
            hiddenCount={hiddenCount}
            onTake={(req) => handleAcceptRequest(req, 'open-requests')}
            onGoProfile={() => { setProfileReturn('open-requests'); setScreen('profile') }}
          />
        )}

        {screen === 'community' && (
          <CommunityScreen openQuestions={openQuestions} answers={allAnswers} onOpen={handleOpenQuestion} />
        )}

        {screen === 'question' && openQuestion && (
          <QuestionScreen
            key={openQuestion.id}
            question={openQuestion}
            published={answers.find((a) => a.questionId === openQuestion.id) ?? null}
            onPublish={(text) => handlePublishAnswer(openQuestion, text)}
            onDone={() => setScreen('community')}
          />
        )}

        {screen === 'chats' && (
          <ChatsScreen consultations={consultations} onOpen={(id) => handleOpenConsultation(id, 'chats')} />
        )}

        {screen === 'consultation' && completedPayout !== null && (
          <ConsultationCompleteScreen
            payout={completedPayout}
            onDone={() => { setCompletedPayout(null); setScreen('home') }}
          />
        )}

        {screen === 'consultation' && completedPayout === null && openConsultation && (
          <ConsultationScreen
            key={openConsultation.id}
            consultation={openConsultation}
            onOpenBrief={() => updateConsultation(openConsultation.id, () => ({ briefUnseen: false }))}
            onSend={handleSend}
            onComplete={handleCompleteConsultation}
            onBack={() => setScreen(chatReturn)}
          />
        )}

        {screen === 'calls' && (
          <CallsScreen
            calls={sortedCalls}
            hours={hours}
            onJoin={handleJoinCall}
            onOpenBrief={setBriefRequestId}
          />
        )}

        {screen === 'call-active' && activeCall && (
          <CallActiveScreen
            call={activeCall}
            onEnd={handleEndCall}
            onOpenBrief={setBriefRequestId}
          />
        )}

        {(screen === 'calls' || screen === 'call-active') && briefRequestId && (
          <CaseBriefDrawer
            brief={SCENARIOS[briefRequestId].brief}
            pet={PET_CARDS[briefRequestId]}
            bookingMessages={SCENARIOS[briefRequestId].chat}
            onClose={() => setBriefRequestId(null)}
          />
        )}

        {screen === 'profile' && (
          <ProfileScreen
            historyItems={historyItems}
            monthEarnings={monthEarnings}
            crossTier={crossTier}
            hiddenCount={hiddenCount}
            hours={hours}
            onCrossTierChange={setCrossTier}
            onOpenAvailability={() => setScreen('availability')}
          />
        )}

        {screen === 'availability' && (
          <AvailabilityScreen hours={hours} onSave={setHours} />
        )}
        {showTabs && (
          <WorkspaceTabs
            current={screen}
            unreadChats={consultations.filter((c) => c.unread).length}
            onSelect={(next) => { setProfileReturn(null); setScreen(next) }}
          />
        )}
      </main>
    </AppShell>
  )
}
