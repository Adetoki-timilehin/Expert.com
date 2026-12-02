export type FaqCategory = 'General' | 'Clients' | 'Experts' | 'Academy' | 'Pricing' | 'Trust & safety'

export type FaqItem = {
  category: FaqCategory
  question: string
  answer: string
}

export const faqCategories: FaqCategory[] = [
  'General',
  'Clients',
  'Experts',
  'Academy',
  'Pricing',
  'Trust & safety',
]

export const faqItems: FaqItem[] = [
  {
    category: 'General',
    question: 'What is Peasy?',
    answer: 'Peasy is an app for looking after your pet. Keep your pets’ profiles and care reminders in one place, read expert answers to other owners’ questions, and chat with or call a vet or pet expert when you need help.',
  },
  {
    category: 'General',
    question: 'Is this version taking real payments or documents?',
    answer: 'No. This validation build uses simulated identities, evidence, payments, messages and application decisions. Testers should never enter real card details, identity documents or confidential professional records.',
  },
  {
    category: 'General',
    question: 'Can one person use both Client and Expert modes?',
    answer: 'Yes. The intended account model supports both roles. In this prototype, use the role selection screen at the start to switch between the Client and Expert experiences.',
  },
  {
    category: 'Clients',
    question: 'What does “verified” mean?',
    answer: 'Verification is specific, not generic. A profile should state exactly what was checked—for example identity, Enhanced DBS, insurance, qualification evidence or professional registration. A green badge must never imply checks that did not occur.',
  },
  {
    category: 'Clients',
    question: 'When am I charged?',
    answer: 'Only after you’ve seen your matched expert and confirmed. Nothing is taken before that. A chat costs from £12 to £45 depending on the expert’s level, and a call with a Verified or Senior Verified Professional costs £55 or £90. You can cancel a call free of charge up to 24 hours before it starts. This prototype doesn’t take real payments.',
  },
  {
    category: 'Clients',
    question: 'Can I cancel or change a call?',
    answer: 'You can cancel a booked call for a full refund up to 24 hours before it starts. After that, cancelling isn’t refunded. Calls can’t be moved to another time: cancel it and book a new time instead. If you switched from a chat to a call, the refund is the extra you paid for the call; the chat stays paid for.',
  },
  {
    category: 'Clients',
    question: 'What happens if no Expert is available?',
    answer: 'You aren’t charged, because you only pay once you’ve seen your matched expert and confirmed. You can try again a little later. In this prototype an expert is always found.',
  },
  {
    category: 'Clients',
    question: 'Can I request a different Expert?',
    answer: 'Yes. Before you pay, the match screen explains why that expert was chosen, and you can tap Show me someone else to see another.',
  },
  {
    category: 'Clients',
    question: 'What do I receive after a consultation?',
    answer: 'A chat of up to 30 minutes or a 30-minute call, then a written summary and recommended next steps, which are saved in Consultations. The expert may also suggest reminders, such as checking how your pet is doing, which you can add with one tap.',
  },
  {
    category: 'Clients',
    question: 'Is Peasy an emergency service?',
    answer: 'No. Peasy can help clarify next steps, but it does not replace a vet who can see your pet. In an emergency, such as poisoning, collapse, trouble breathing, a seizure or heavy bleeding, call your own vet or your nearest emergency vet straight away. Do not wait for an online reply.',
  },
  {
    category: 'Experts',
    question: 'How does Expert approval work?',
    answer: 'Applicants choose a role, provide evidence for that role and create a public profile. Submission is not approval. Evidence is reviewed, missing information can be requested and approval only applies to the roles and scopes that were verified.',
  },
  {
    category: 'Experts',
    question: 'Can Experts decline requests?',
    answer: 'Yes. Experts are expected to decline work outside their competence, availability or verified scope. A declined request passes to the next suitable Expert, and a responsible decline should not reduce profile quality or ranking.',
  },
  {
    category: 'Experts',
    question: 'Can I take requests booked below my tier?',
    answer: 'Only if you opt in. Turn on “Also offer me lower-tier requests” in your profile to be offered them and to see them among open requests that no Expert has picked up yet. The payout follows the tier the client booked, not your own tier.',
  },
  {
    category: 'Experts',
    question: 'How are Expert payouts calculated?',
    answer: 'Payouts vary by tier and format. For a £25 Verified Professional chat the prototype shows a £17 Expert payout and £8 covering platform costs and VAT. Calls pay £38 of £55 for a Verified Professional and £63 of £90 for a Senior Verified Professional. Every request shows its payout before you accept. Before a real pilot, the legal, tax and marketplace model will be reviewed.',
  },
  {
    category: 'Experts',
    question: 'How do clients book calls with me?',
    answer: 'Clients book 30-minute calls within the weekly hours you set in Profile, under Availability for calls. Changing your hours does not affect calls that are already booked. Calls cannot be moved to another time once booked.',
  },
  {
    category: 'Experts',
    question: 'What happens if a client cancels a call?',
    answer: 'If the client cancels 24 hours or more before the call, they get a full refund and no payout is due to you. If they cancel with less than 24 hours’ notice, they are not refunded, so you are still paid for the call. Either way you are told in Notifications.',
  },
  {
    category: 'Experts',
    question: 'When are Experts paid?',
    answer: 'The proposed pilot model creates a pending payout after consultation completion, followed by a scheduled payout to the Expert’s verified account. Holds may apply while a dispute or safety review is open.',
  },
  {
    category: 'Experts',
    question: 'What happens when credentials expire?',
    answer: 'Experts receive advance renewal reminders. An expired mandatory credential removes eligibility for affected requests until the updated evidence is reviewed.',
  },
  {
    category: 'Academy',
    question: 'What is an Academy Candidate?',
    answer: 'An Academy Candidate is completing an eligible low-risk pathway. Candidate status must be visible to Clients, the permitted scope is limited and any supervised consultation requires clear Client consent.',
  },
  {
    category: 'Academy',
    question: 'How is an Academy Expert identified to Clients?',
    answer: 'The full label “Academy Expert” must appear on the profile, match explanation, price option, consultation header and receipt. It must also name the completed pathway and state that this is a Peasy training achievement rather than an external professional qualification. The label must never be shortened to “Verified Professional” or a vague “Certified Specialist.”',
  },
  {
    category: 'Academy',
    question: 'Is an Academy Expert the same as a Verified Professional?',
    answer: 'No. An Academy Expert completed an internal low-risk pathway, assessment, practical work and supervised consultations. A Verified Professional holds relevant external experience or qualifications that Peasy has reviewed. The two statuses use different labels and should never be visually merged.',
  },
  {
    category: 'Academy',
    question: 'How do we prevent Candidates cheating?',
    answer: 'No single quiz creates Academy Expert status. The intended model combines identity checks, randomized scenario banks, answer-order randomization, practical assignments, plagiarism and anomaly review, supervised consultations and human quality review. Retakes can use cooldown periods and different scenarios. Academy Expert status can be withheld or revoked when integrity concerns are found.',
  },
  {
    category: 'Academy',
    question: 'Does an Academy course replace a professional qualification?',
    answer: 'No. Academy Expert status is an internal training achievement and cannot replace regulated, licensed or external professional qualifications. Academy pathways are restricted to eligible low-risk scopes such as everyday pet care and training.',
  },
  {
    category: 'Academy',
    question: 'Why include supervised consultations?',
    answer: 'Knowledge tests do not prove that someone can communicate responsibly with a real Client. Supervised consultations let a reviewer assess judgement, accuracy, boundaries, communication and the ability to escalate appropriately.',
  },
  {
    category: 'Academy',
    question: 'Can someone fail or lose Academy Expert status?',
    answer: 'Yes. Academy Candidates can receive development feedback and retry under controlled conditions. Academy Expert status may expire, require continuing development or be suspended after quality, safety or integrity concerns.',
  },
  {
    category: 'Pricing',
    question: 'How will Peasy decide prices?',
    answer: 'The current prices — £12 for a Supervised Candidate to £45 for a Senior Verified Professional for a chat, and £55 or £90 for a call — are testable starting points. Pilot pricing should be informed by Client willingness to pay, Expert compensation, category complexity, duration, support costs, payment costs, VAT and sustainable marketplace economics.',
  },
  {
    category: 'Pricing',
    question: 'Will every consultation cost £25?',
    answer: 'No. Prices vary by the Expert\'s tier and verification level, from £12 for a Supervised Academy Candidate up to £45 for a Senior Verified Professional. Clients always see the full price before they pay, and Experts see their payout before accepting.',
  },
  {
    category: 'Pricing',
    question: 'Will Experts bid against one another?',
    answer: 'Not in the MVP. Competitive bidding can reduce trust and pressure Experts to accept unsuitable work. Peasy should start with transparent fixed pricing and topic-specific eligibility.',
  },
  {
    category: 'Pricing',
    question: 'Will there be a subscription?',
    answer: 'The validation offer is a one-off consultation with no subscription. Membership or bundles should only be considered after repeat usage and value are demonstrated.',
  },
  {
    category: 'Trust & safety',
    question: 'How are sensitive documents protected?',
    answer: 'The production design should use private storage, short-lived access links, encryption, least-privilege permissions, retention limits and audit records. Reviewers should only access evidence required for their role. This prototype does not collect real documents.',
  },
  {
    category: 'Trust & safety',
    question: 'Can users report a consultation?',
    answer: 'The intended MVP includes report, block, dispute and support routes with a consultation audit trail. Safety-sensitive reports can pause contact and payouts while a trained reviewer investigates.',
  },
  {
    category: 'Trust & safety',
    question: 'Are consultations provided by AI?',
    answer: 'The marketplace proposition is human expertise. Automated tools may help structure a Client brief or identify missing information, but users should see what is shared and AI must not impersonate a verified professional.',
  },
  {
    category: 'Trust & safety',
    question: 'How are health questions handled?',
    answer: 'Questions about illness or injury only go to Verified Professionals and Senior Verified Professionals with external credentials, such as RCVS-registered vets and vet nurses. Academy Experts and Candidates handle everyday care, feeding and training only. Academy status alone cannot unlock health questions.',
  },
]
