import { expertsByTier, speciesOptions, type PetExpert, type SpeciesId, type TopicId } from './pets'
import { tiers, type ExpertTierId } from './tiers'
import { owner, petAge, type PetProfile } from './household'

// Community: public questions from pet owners, answered by Peasy experts, with replies from other
// owners sharing their experience. The seed posts are sourced, scripted content (checked 27 Nov 2026); keep the wording as written. Their times are
// worked out from now each time they load (they aren't stored), so they never go stale.

export type CommunitySource = { label: string; url: string }

export type CommunityAnswer = {
  id: string
  expertName: string
  tierId: ExpertTierId
  answeredAt: string
  text: string
  helpfulCount: number
  sources: CommunitySource[]
}

// A reply from another owner: their own experience, never advice. Shown under the expert
// answers, under "From owners". Not answered by experts in the demo.
export type OwnerReply = {
  id: string
  authorFirstName: string
  // "Owner of a 16-year-old cat"; blank for the owner's own replies
  authorContext: string
  postedAt: string
  text: string
  helpfulCount: number
  own?: boolean
  // An expert (Verified or Senior only) vouching that this experience is sound to share
  endorsedBy?: { expertName: string; tierId: EndorsingTierId }
}

// Only Verified and Senior experts can endorse owner replies
export type EndorsingTierId = Extract<ExpertTierId, 'verified-professional' | 'senior-verified-professional'>

export type CommunityPost = {
  id: string
  petName: string
  speciesId: SpeciesId
  breed: string
  age: string
  image: string
  imagePosition?: string
  topics: TopicId[]
  postedAt: string
  ownerFirstName: string
  title: string
  body: string
  answers: CommunityAnswer[]
  ownerReplies: OwnerReply[]
}

// A reply the owner wrote. Stored as entered; shown through ownReplyAsOwnerReply.
export type OwnReply = {
  id: string
  postId: string
  text: string
  postedAt: string
}

export const REPLY_MAX = 300

// A question the owner posted. Stored as entered; shown through ownQuestionAsPost.
export type OwnQuestion = {
  id: string
  title: string
  details: string
  // None, one or several of the owner's pets
  petIds: string[]
  topics: TopicId[]
  postedAt: string
}

export const QUESTION_TITLE_MAX = 70
export const QUESTION_DETAILS_MAX = 500

function hoursAgo(hours: number, now = Date.now()): string {
  return new Date(now - hours * 3_600_000).toISOString()
}

function seedPosts(): CommunityPost[] {
  return [
    {
      id: 'post-biscuit-crate',
      petName: 'Biscuit',
      speciesId: 'dog',
      breed: 'Cockapoo puppy',
      age: '10 weeks',
      image: 'https://images.unsplash.com/photo-1729251524660-d62a34a92685?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=600',
      imagePosition: 'center 30%',
      topics: ['new-pet', 'training'],
      postedAt: hoursAgo(2 * 24),
      ownerFirstName: 'Hannah',
      title: 'Our new puppy cries in his crate every night',
      body: "We picked up Biscuit on Saturday. He's lovely in the day and happy to nap in his crate, but as soon as we go to bed he cries, sometimes for an hour. The crate is in the kitchen. My partner thinks we should leave him so he learns, but it feels wrong. Is this normal for the first week, and what can we do to help him settle?",
      answers: [
        {
          id: 'post-biscuit-crate-a1',
          expertName: 'Natalie Chen',
          tierId: 'academy-expert',
          answeredAt: hoursAgo(2 * 24),
          text: "This is very normal, and it's kind of you to want to help him rather than leave him. Until a few days ago Biscuit slept in a pile with his mum and littermates, so waking alone in the dark is a big change. At his age he'll probably need a wee in the night too, so when he cries, check that first. Give him a warm, cosy bed, and a blanket over the crate can help. If he struggles, sleep in the same room for a while. When you go to him, keep it calm and low-key: just enough to reassure him. And never use the crate as a punishment, so it stays his safe place.",
          helpfulCount: 41,
          sources: [
            { label: 'PDSA: Vet Q&A, why do puppies cry at night?', url: 'https://www.pdsa.org.uk/what-we-do/blog/vet-qa-why-do-puppies-cry-at-night' },
            { label: 'PDSA: Crate training', url: 'https://www.pdsa.org.uk/pet-help-and-advice/looking-after-your-pet/puppies-dogs/crate-training' },
          ],
        },
      ],
      ownerReplies: [
        {
          id: 'post-biscuit-crate-r1',
          authorFirstName: 'Lucy',
          authorContext: 'Cockapoo owner',
          postedAt: hoursAgo(40),
          endorsedBy: { expertName: 'Dr Sarah Okafor', tierId: 'verified-professional' },
          text: 'We had exactly this with ours. Moving the crate next to our bed for the first couple of weeks made a huge difference, then we moved it back to the kitchen bit by bit. It does get better!',
          helpfulCount: 18,
        },
        {
          id: 'post-biscuit-crate-r2',
          authorFirstName: 'Tom',
          authorContext: 'Labrador owner',
          postedAt: hoursAgo(30),
          text: 'The first week was the hardest for us too. By the second week our pup was sleeping through most nights. Hang in there.',
          helpfulCount: 9,
        },
      ],
    },
    {
      id: 'post-pepper-diet',
      petName: 'Pepper',
      speciesId: 'rabbit',
      breed: 'Mini Lop',
      age: '3 years',
      image: 'https://images.unsplash.com/photo-1576103765851-dd115bcd6744?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=600',
      topics: ['feeding'],
      postedAt: hoursAgo(4 * 24),
      ownerFirstName: 'Owen',
      title: 'How much hay, pellets and veg should my rabbit get?',
      body: "Pepper is three and weighs about 2 kg. At the moment she gets a bowl of pellets in the morning, some carrot, and hay in her rack that I top up when it runs low. Someone at the pet shop said I'm doing it the wrong way round. I'd like to get it right. What should a normal day of food look like for her?",
      answers: [
        {
          id: 'post-pepper-diet-a1',
          expertName: 'Natalie Chen',
          tierId: 'academy-expert',
          answeredAt: hoursAgo(4 * 24),
          text: "Good on you for checking. Hay is the main event for rabbits. The RSPCA suggests a diet that's about 85% hay and grass, 10% leafy greens and 5% pellets. In practice, that means hay always available, at least a bundle as big as Pepper every day. Add a large handful of washed leafy greens, herbs or safe weeds daily. For pellets, allow about 25 g per kilo of body weight, roughly an egg cup per kilo. Carrot is quite sugary, so treat it as an occasional treat rather than daily food. Make any changes gradually, as sudden changes can upset a rabbit's tummy.",
          helpfulCount: 33,
          sources: [
            { label: 'RSPCA: What do rabbits eat?', url: 'https://www.rspca.org.uk/adviceandwelfare/pets/rabbits/diet' },
          ],
        },
        {
          id: 'post-pepper-diet-a2',
          expertName: 'Dr Amir Haddad',
          tierId: 'senior-verified-professional',
          answeredAt: hoursAgo(3 * 24),
          text: "Natalie's covered the amounts well. One thing to watch as you shift Pepper towards more hay: some rabbits pick at the pellets and leave the hay. If Pepper seems uninterested in hay, or reluctant to eat in general, that's a reason to get her checked by a vet rather than just trying a different hay. A rabbit that won't eat can have a gut or dental problem that needs looking at. If you're unsure what change is right for her, have a chat with your vet first. Otherwise, more hay and fewer pellets is a very good move.",
          helpfulCount: 19,
          sources: [
            { label: 'RSPCA: What do rabbits eat?', url: 'https://www.rspca.org.uk/adviceandwelfare/pets/rabbits/diet' },
          ],
        },
      ],
      ownerReplies: [
        {
          id: 'post-pepper-diet-r1',
          authorFirstName: 'Ellie',
          authorContext: 'Owner of two rabbits',
          postedAt: hoursAgo(70),
          text: 'I moved mine over to mostly hay last year and did it slowly over a couple of weeks. They eat far more hay now, and our vet was pleased at their last check-up.',
          helpfulCount: 11,
        },
      ],
    },
    {
      id: 'post-luna-thirst',
      petName: 'Luna',
      speciesId: 'cat',
      breed: 'Tabby, domestic shorthair',
      age: '14 years',
      image: 'https://images.unsplash.com/photo-1569531047373-2a8e9d2b8ff1?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=600',
      imagePosition: 'center 30%',
      topics: ['older-pet', 'health'],
      postedAt: hoursAgo(1 * 24),
      ownerFirstName: 'Margaret',
      title: 'My older cat is suddenly drinking much more water',
      body: "Luna is 14 and has always been a dainty drinker. Over the last couple of weeks I've been filling her bowl twice a day, and the litter tray is much wetter than usual. She's still eating and seems her usual self. Is this just her age, or is it something I should take her to the vet about? I don't want to fuss over nothing.",
      answers: [
        {
          id: 'post-luna-thirst-a1',
          expertName: 'Dr Maya Patel',
          tierId: 'senior-verified-professional',
          answeredAt: hoursAgo(1 * 24),
          text: "You're not fussing, and you've noticed exactly the right things. A clear rise in drinking and weeing is worth a vet appointment soon, even if Luna seems well. In cats it can be linked to several conditions, including kidney disease, an overactive thyroid, diabetes and urine infections. Kidney and thyroid problems are more common as cats get older. A vet can check with blood and urine tests, and the earlier some of these are found, the more can be done. Before you go, try to measure how much she drinks in 24 hours, and take a urine sample if you can. Please don't limit her water.",
          helpfulCount: 57,
          sources: [
            { label: 'PDSA: Is my cat drinking and weeing too much?', url: 'https://www.pdsa.org.uk/pet-help-and-advice/pet-health-hub/symptoms/is-my-cat-drinking-and-weeing-too-much' },
            { label: 'PDSA: Chronic kidney disease (CKD) in cats', url: 'https://pdsa.org.uk/pet-help-and-advice/pet-health-hub/conditions/chronic-kidney-disease-in-cats' },
            { label: 'PDSA: Hyperthyroidism in cats', url: 'https://www.pdsa.org.uk/pet-help-and-advice/pet-health-hub/conditions/hyperthyroidism-in-cats' },
          ],
        },
      ],
      ownerReplies: [
        {
          id: 'post-luna-thirst-r1',
          authorFirstName: 'Sue',
          authorContext: 'Owner of a 16-year-old cat',
          postedAt: hoursAgo(20),
          text: 'Our old boy had the same thing, and it turned out to be his thyroid. He\'s on tablets now and doing really well. So glad we went when we did.',
          helpfulCount: 23,
        },
        {
          id: 'post-luna-thirst-r2',
          authorFirstName: 'Raj',
          authorContext: 'Cat owner',
          postedAt: hoursAgo(12),
          endorsedBy: { expertName: 'Dr Maya Patel', tierId: 'senior-verified-professional' },
          text: 'Getting a urine sample from a cat felt impossible until our vet gave us special litter that doesn\'t soak anything up. Might be worth asking yours about it.',
          helpfulCount: 14,
        },
      ],
    },
    {
      id: 'post-max-pulling',
      petName: 'Max',
      speciesId: 'dog',
      breed: 'German Shepherd',
      age: '4 years',
      image: 'https://images.unsplash.com/photo-1612908047639-6ad3640525af?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=600',
      topics: ['training', 'behaviour'],
      postedAt: hoursAgo(5 * 24),
      ownerFirstName: 'Darren',
      title: 'German Shepherd pulls so hard on walks I can barely hold him',
      body: "Max is four, about 38 kg, and a gentle lad at home. On the lead he's a different dog. He pulls the whole way to the park, especially if he spots another dog or a squirrel. My shoulder is sore after every walk. I've tried yanking him back and saying no, but it hasn't helped. Would a different lead or harness fix it?",
      answers: [
        {
          id: 'post-max-pulling-a1',
          expertName: 'Marcus Reid',
          tierId: 'academy-expert',
          answeredAt: hoursAgo(5 * 24),
          text: "Most dogs pull because it works: pulling gets them where they want to go faster. So the aim is to make a loose lead the thing that pays off. Reward Max, with something he loves like chicken or cheese, whenever the lead is slack. When he pulls, don't step forward, as even one step tells him pulling works. Yanking and telling off tend to make things worse. A flat, fixed-length lead and a well-fitted Y-shaped harness can help, but equipment won't fix it alone. Be wary of \"no pull\" products that work by causing discomfort. Start in quiet places, where it's easier for him to focus.",
          helpfulCount: 48,
          sources: [
            { label: 'Dogs Trust: Pulling on the lead', url: 'https://www.dogstrust.org.uk/dog-advice/training/unwanted-behaviours/pulling-on-lead' },
          ],
        },
        {
          id: 'post-max-pulling-a2',
          expertName: 'Dr Maya Patel',
          tierId: 'senior-verified-professional',
          answeredAt: hoursAgo(4 * 24),
          text: "Marcus's plan is a great place to start. One extra point from the vet side: if Max has always pulled, it's very likely a training habit. But if walks have suddenly become much harder, or he seems more reactive than he used to be, it's worth a vet check first, because pain or illness can change how a dog behaves. If you've been working on it for a while and you're still struggling, Dogs Trust runs a behaviour support line, and a qualified behaviourist can watch him on a walk and tailor the plan to him. Do look after that shoulder too.",
          helpfulCount: 22,
          sources: [
            { label: 'Dogs Trust: Pulling on the lead', url: 'https://www.dogstrust.org.uk/dog-advice/training/unwanted-behaviours/pulling-on-lead' },
          ],
        },
      ],
      ownerReplies: [
        {
          id: 'post-max-pulling-r1',
          authorFirstName: 'Jo',
          authorContext: 'Owner of a rescue German Shepherd',
          postedAt: hoursAgo(100),
          endorsedBy: { expertName: 'Dr Maya Patel', tierId: 'senior-verified-professional' },
          text: 'I was in the same boat with my shepherd. Standing still every time he pulled felt silly at first, but after a few weeks of short, quiet walks he\'d got the idea. My shoulder thanks me!',
          helpfulCount: 16,
        },
      ],
    },
    {
      id: 'post-nibbles-eating',
      petName: 'Nibbles',
      speciesId: 'small-pet',
      breed: 'Guinea pig, Abyssinian',
      age: '2 years',
      image: 'https://images.unsplash.com/photo-1610271772377-379a23021795?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=600',
      topics: ['health'],
      postedAt: hoursAgo(3),
      ownerFirstName: 'Priti',
      title: 'Guinea pig has barely eaten today, should I wait?',
      body: "Nibbles usually squeaks for her veg the second she hears the fridge. Today she's ignored it and only nibbled a bit of hay. She's sitting in the corner of the hutch more than usual but is still moving about. Her sister is eating normally. Should I give her until tomorrow to see if she perks up, or is this something to act on now?",
      answers: [
        {
          id: 'post-nibbles-eating-a1',
          expertName: 'Dr Amir Haddad',
          tierId: 'senior-verified-professional',
          answeredAt: hoursAgo(2),
          text: "Please don't wait until tomorrow. Call your vet today. Guinea pigs hide illness well, so a change like this can mean she's feeling poorly, and tummy problems in guinea pigs can become serious quickly. Not eating can also be a sign of dental problems, which need treating. While you arrange it, check her droppings: if there are fewer than usual, or none, tell the practice, as that makes it more urgent. Keep fresh hay and water in reach, and don't give her any human medicines. If your practice doesn't see guinea pigs, ask them who does.",
          helpfulCount: 64,
          sources: [
            { label: 'PDSA: Guinea pig health', url: 'https://www.pdsa.org.uk/guineapighealth' },
            { label: 'RSPCA: Guinea pig health', url: 'https://www.rspca.org.uk/adviceandwelfare/pets/rodents/guineapigs/health' },
          ],
        },
      ],
      ownerReplies: [
        {
          id: 'post-nibbles-eating-r1',
          authorFirstName: 'Kate',
          authorContext: 'Guinea pig owner',
          postedAt: hoursAgo(1),
          text: 'Hope she\'s okay. Ours went off her food once and the vet found a tooth problem, so I\'m glad you\'re getting her seen today.',
          helpfulCount: 6,
        },
      ],
    },
    {
      id: 'post-kiwi-alone',
      petName: 'Kiwi',
      speciesId: 'bird',
      breed: 'Budgie',
      age: '1 year',
      image: 'https://images.unsplash.com/photo-1689534155845-4939038ef26b?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=600',
      imagePosition: '30% 25%',
      topics: ['behaviour'],
      postedAt: hoursAgo(1 * 7 * 24),
      ownerFirstName: 'Callum',
      title: 'Is it OK to keep one budgie on his own?',
      body: "Kiwi is our first budgie and we've had him about six months. He chirps away and seems happy, and we talk to him a lot. A friend says budgies should never be kept alone and we're being unkind. Do we need to get him a friend? If we do, how should we introduce them without upsetting him?",
      answers: [
        {
          id: 'post-kiwi-alone-a1',
          expertName: 'Dr Amir Haddad',
          tierId: 'senior-verified-professional',
          answeredAt: hoursAgo(6 * 24),
          text: "It's clear Kiwi is loved, and all that chatting helps. Budgies are social birds that live in groups in the wild, and the RSPCA's advice is that most birds do better with company of their own kind, with budgies kept in social groups. So a companion is worth considering. Hand-reared birds sometimes prefer people and may not get on with other birds, so go gently. Introduce them gradually: start with two cages about half a metre apart, then move them closer over several sessions while you watch how they react. If they don't get along, they'll need separate living space.",
          helpfulCount: 27,
          sources: [
            { label: 'RSPCA: Birds', url: 'https://www.rspca.org.uk/adviceandwelfare/pets/birds' },
            { label: 'RSPCA: Birds, company', url: 'https://www.rspca.org.uk/adviceandwelfare/pets/birds/company' },
          ],
        },
      ],
      ownerReplies: [
        {
          id: 'post-kiwi-alone-r1',
          authorFirstName: 'Ben',
          authorContext: 'Budgie owner',
          postedAt: hoursAgo(130),
          text: 'We got a second budgie for ours and kept them in separate cages side by side for a while first. They chatter to each other all day now.',
          helpfulCount: 8,
        },
      ],
    },
  ]
}

// Newest first
export function loadCommunityPosts(): CommunityPost[] {
  return seedPosts().sort((a, b) => b.postedAt.localeCompare(a.postedAt))
}

function plural(count: number, word: string): string {
  return `${count} ${word}${count === 1 ? '' : 's'}`
}

// "Just now", "3 hours ago", "2 days ago", "1 week ago"
export function agoLabel(iso: string, now = Date.now()): string {
  const hours = Math.floor((now - new Date(iso).getTime()) / 3_600_000)
  if (hours < 1) return 'Just now'
  if (hours < 24) return `${plural(hours, 'hour')} ago`
  const days = Math.floor(hours / 24)
  if (days < 7) return `${plural(days, 'day')} ago`
  if (days < 30) return `${plural(Math.floor(days / 7), 'week')} ago`
  return `${plural(Math.floor(days / 30), 'month')} ago`
}

// The expert's profile (photo) from the demo experts, by name
export function findExpert(name: string): PetExpert | undefined {
  return Object.values(expertsByTier).flat().find((expert) => expert.name === name)
}

const TIER_RANK: Record<ExpertTierId, number> = {
  'supervised-candidate': 0,
  'academy-expert': 1,
  'verified-professional': 2,
  'senior-verified-professional': 3,
}

// The answer a preview shows: the most senior expert's, the earliest if tied
export function leadAnswer(answers: CommunityAnswer[]): CommunityAnswer | undefined {
  return answers.reduce<CommunityAnswer | undefined>(
    (best, answer) => (!best || TIER_RANK[answer.tierId] > TIER_RANK[best.tierId] ? answer : best),
    undefined,
  )
}

// Endorsed replies first, otherwise oldest first
export function sortOwnerReplies(replies: OwnerReply[]): OwnerReply[] {
  return [...replies].sort((a, b) => Number(Boolean(b.endorsedBy)) - Number(Boolean(a.endorsedBy)) || a.postedAt.localeCompare(b.postedAt))
}

// "Senior", for "Answered by Dr Maya Patel · Senior"
export function tierShortLabel(tierId: ExpertTierId): string {
  const short: Record<ExpertTierId, string> = {
    'supervised-candidate': 'Supervised',
    'academy-expert': 'Academy',
    'verified-professional': 'Verified',
    'senior-verified-professional': 'Senior',
  }
  return short[tierId] ?? tiers[tierId]?.name ?? ''
}

// The selected pet's species, or every species in the household (for Home's preview)
export function yourPetsSpecies(pets: PetProfile[], activePetId: string | 'all'): SpeciesId[] {
  const chosen = activePetId === 'all' ? pets : pets.filter((pet) => pet.id === activePetId)
  return [...new Set(chosen.map((pet) => pet.speciesId))]
}

// ─── Feed ─────────────────────────────────────────────────────────────────────

// One card in the feed: a seeded post, or one of the owner's own questions
export type FeedItem = {
  post: CommunityPost
  own: boolean
  // Empty for an own question with no pet chosen; several when it's about several pets
  speciesIds: SpeciesId[]
  // The owner's pets, for an own question about them
  pets: PetProfile[]
}

// The Community feed shows every post; the only filter is by species
export type FeedFilter = 'all' | SpeciesId

export function ownQuestionAsPost(question: OwnQuestion, pets: PetProfile[]): FeedItem {
  const about = pets.filter((p) => question.petIds.includes(p.id))
  // Breed and age only make sense for a single pet
  const pet = about.length === 1 ? about[0] : undefined
  return {
    own: true,
    pets: about,
    speciesIds: [...new Set(about.map((p) => p.speciesId))],
    post: {
      id: question.id,
      petName: about.map((p) => p.name).join(' & '),
      speciesId: about[0]?.speciesId ?? 'other',
      breed: pet?.breed ?? '',
      age: pet ? petAge(pet) : '',
      image: about[0]?.image ?? '',
      imagePosition: about[0]?.imagePosition,
      topics: question.topics,
      postedAt: question.postedAt,
      ownerFirstName: owner.firstName,
      title: question.title,
      body: question.details,
      answers: [],
      // Scripted: one owner replies as soon as the question is posted, so it isn't a dead end
      ownerReplies: [
        {
          id: `${question.id}-r1`,
          authorFirstName: 'Jess',
          authorContext: 'Pet owner',
          postedAt: question.postedAt,
          text: "Following this one. We went through something similar with ours, so I'd love to hear what the experts say.",
          helpfulCount: 0,
        },
      ],
    },
  }
}

function ownReplyAsOwnerReply(reply: OwnReply): OwnerReply {
  return { id: reply.id, authorFirstName: owner.firstName, authorContext: '', postedAt: reply.postedAt, text: reply.text, helpfulCount: 0, own: true }
}

// Every post, newest first, the owner's own questions mixed in like any other post. The owner's
// replies follow each post's other replies, oldest first.
export function buildFeed(questions: OwnQuestion[], pets: PetProfile[], replies: OwnReply[] = []): FeedItem[] {
  const items: FeedItem[] = [
    ...questions.map((question) => ownQuestionAsPost(question, pets)),
    ...loadCommunityPosts().map((post) => ({ post, own: false, speciesIds: [post.speciesId], pets: [] })),
  ]
  return items
    .map((item) => {
      const mine = replies
        .filter((reply) => reply.postId === item.post.id)
        .sort((a, b) => a.postedAt.localeCompare(b.postedAt))
        .map(ownReplyAsOwnerReply)
      return mine.length ? { ...item, post: { ...item.post, ownerReplies: [...item.post.ownerReplies, ...mine] } } : item
    })
    .sort((a, b) => b.post.postedAt.localeCompare(a.post.postedAt))
}

export function filterFeed(items: FeedItem[], filter: FeedFilter): FeedItem[] {
  if (filter === 'all') return items
  return items.filter((item) => item.speciesIds.includes(filter))
}

// Home's preview: posts about the species the owner keeps (no filter label is shown there)
export function postsForSpecies(items: FeedItem[], species: SpeciesId[]): FeedItem[] {
  if (species.length === 0) return items
  return items.filter((item) => item.speciesIds.some((id) => species.includes(id)))
}

// Filter chip labels: "Dogs", "Cats", "Small pets"
const speciesPlurals: Record<SpeciesId, string> = {
  dog: 'Dogs',
  cat: 'Cats',
  rabbit: 'Rabbits',
  'small-pet': 'Small pets',
  bird: 'Birds',
  reptile: 'Reptiles',
  other: 'Other pets',
}

export function speciesFilterLabel(id: SpeciesId): string {
  return speciesPlurals[id]
}

// Species that have community posts, in the usual species order
export function speciesWithPosts(): SpeciesId[] {
  const present = new Set(loadCommunityPosts().map((post) => post.speciesId))
  return speciesOptions.map((option) => option.id).filter((id) => present.has(id))
}

// "Biscuit · Cockapoo puppy · 10 weeks"
export function petLine(post: CommunityPost): string {
  return [post.petName, post.breed, post.age].filter(Boolean).join(' · ')
}

// ─── Storage ──────────────────────────────────────────────────────────────────

const QUESTIONS_KEY = 'specialist.client.questions'
const HELPFUL_KEY = 'specialist.client.helpful'
const REPLIES_KEY = 'specialist.client.replies'

function readList<T>(key: string, isValid: (item: unknown) => item is T): T[] {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(key) ?? '[]')
    return Array.isArray(parsed) ? parsed.filter(isValid) : []
  } catch {
    return []
  }
}

function isOwnQuestion(item: unknown): item is OwnQuestion {
  const question = item as OwnQuestion
  return Boolean(question) && typeof question.id === 'string' && typeof question.title === 'string'
    && typeof question.postedAt === 'string' && Array.isArray(question.topics)
}

// Stored newest first. Questions saved before 2 Dec 2026 have a single petId instead of petIds.
export function loadOwnQuestions(): OwnQuestion[] {
  return readList(QUESTIONS_KEY, isOwnQuestion).map((question) => {
    if (Array.isArray(question.petIds)) return question
    const legacy = (question as { petId?: string | null }).petId
    return { ...question, petIds: legacy ? [legacy] : [] }
  })
}

export function saveOwnQuestions(questions: OwnQuestion[]) {
  localStorage.setItem(QUESTIONS_KEY, JSON.stringify(questions))
}

function isOwnReply(item: unknown): item is OwnReply {
  const reply = item as OwnReply
  return Boolean(reply) && typeof reply.id === 'string' && typeof reply.postId === 'string'
    && typeof reply.text === 'string' && typeof reply.postedAt === 'string'
}

export function loadOwnReplies(): OwnReply[] {
  return readList(REPLIES_KEY, isOwnReply)
}

export function saveOwnReplies(replies: OwnReply[]) {
  localStorage.setItem(REPLIES_KEY, JSON.stringify(replies))
}

// Ids of answers and owner replies the owner marked helpful
export function loadHelpful(): string[] {
  return readList(HELPFUL_KEY, (item): item is string => typeof item === 'string')
}

export function saveHelpful(ids: string[]) {
  localStorage.setItem(HELPFUL_KEY, JSON.stringify(ids))
}
