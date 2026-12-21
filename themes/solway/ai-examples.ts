/**
 * Solway's examples for the site assistant: one of its components filled in for one kind of request, found by the
 * words in it. Each names a component of this theme, its props as the inspector would hold them, and the variant
 * options it suits. They are written for care and appointment sites of several kinds (a clinic, a solo practice, a
 * studio, a salon), carry placeholder names and sample prices a site replaces, and invent no proof: no reviews, no
 * ratings, no credentials a person has not stated, and no appointment times that are not the site's own.
 *
 * Between them they show the changes people ask for most: adding a practitioner, becoming a solo practice, rewriting
 * the first visit, adding a class, and a service with no price (its price left empty, never a dash or a "$"). An action
 * goes to a page the kits for that kind of business have, or is left out, and says what it does: a request is not a booking.
 */
import type { AiExample } from '@catalogue/pack';

const NO_IMAGE = { assetId: null, alt: '' };

export const SOLWAY_EXAMPLES: AiExample[] = [
  {
    id: 'hero-between-counsellor',
    componentId: 'hero.between',
    keywords: ['home', 'homepage', 'hero', 'counselling', 'counsellor', 'therapy', 'therapist', 'coach', 'solo', 'landing', 'opening', 'website'],
    description: 'Home page opening for a counsellor or coach: one sentence between two drawn faces, then who they are and one action',
    props: {
      heading: 'Say as much or as little as you like.',
      title: 'Individual counselling',
      lead: 'One-to-one sessions for adults who want space to think.',
      primaryLabel: 'Request an appointment',
      primaryLink: '/contact/'
    }
  },
  {
    id: 'hero-movement-physiotherapy',
    componentId: 'hero.movement',
    keywords: ['home', 'homepage', 'clinic', 'physio', 'physiotherapy', 'physiotherapist', 'osteopath', 'practice', 'hero', 'opening', 'landing', 'website'],
    description: 'Home page opening for a physiotherapist or osteopath: one sentence in three parts under three drawings of someone getting up',
    props: {
      first: 'Show me',
      second: 'how you',
      third: 'get up.',
      title: 'Physiotherapy for adults',
      lead: 'We start with the movement you find hard, then agree what to do about it together.',
      primaryLabel: 'Request an appointment',
      primaryLink: '/contact/'
    }
  },
  {
    id: 'hero-sentence-yoga',
    componentId: 'hero.sentence',
    keywords: ['home', 'homepage', 'studio', 'yoga', 'pilates', 'class', 'classes', 'hero', 'opening', 'landing', 'wellbeing', 'website'],
    description: 'Home page opening for a yoga or Pilates studio: a sentence in two halves, for a wide picture of someone lying down, seen from above, between them',
    variants: { layout: 'lying', tone: 'inverse' },
    props: {
      before: 'Resting counts',
      after: 'as joining in.',
      title: 'Yoga and Pilates classes',
      lead: 'Choose a class by its level, or ask us where to begin.',
      image: NO_IMAGE,
      primaryLabel: 'See the timetable',
      primaryLink: '/timetable/',
      secondaryLabel: 'Questions about classes',
      secondaryLink: '/faqs/'
    }
  },
  {
    id: 'hero-hand-dentist',
    componentId: 'hero.hand',
    keywords: ['home', 'homepage', 'dental', 'dentist', 'dentists', 'nervous', 'anxious', 'practice', 'hero', 'opening', 'landing', 'website'],
    description: 'Home page opening for a dentist, or anywhere people are nervous: a sentence about raising a hand around a drawn one. It invites, and promises nothing the owner has not said',
    props: {
      before: 'Hands up',
      after: 'if you are nervous.',
      title: 'Dental care for adults and children',
      lead: 'Tell us when you ask for an appointment, and say what would help.',
      primaryLabel: 'Request an appointment',
      primaryLink: '/contact/',
      secondaryLabel: 'What a first visit involves',
      secondaryLink: '/new-patients/'
    }
  },
  {
    id: 'intro-page-first-visit',
    componentId: 'intro.page',
    keywords: ['intro', 'inner', 'page', 'first', 'visit', 'about', 'services', 'fees', 'team', 'title'],
    description: 'Opening section for an inner page: a title and one sentence in a soft panel, with the page’s own facts in a visit card beside them',
    props: {
      eyebrow: 'Your first visit',
      heading: 'What happens at a first appointment',
      lead: 'How it goes, what to bring and what you can ask for, so there are no surprises on the day.',
      facts: [
        { icon: 'clock', label: '45 minutes' },
        { icon: 'clipboard-list', label: 'Bring any referral letters' }
      ],
      actionLabel: 'Request an appointment',
      actionLink: '/contact/'
    }
  },
  {
    id: 'features-services-care',
    componentId: 'features.grid',
    keywords: ['services', 'treatments', 'offer', 'help', 'support', 'appointments', 'what', 'grid', 'cards', 'site', 'website'],
    description: 'Three services, each saying what it involves, who it suits and how long it lasts',
    variant: 'default',
    props: {
      eyebrow: '',
      heading: 'How we can help',
      lead: 'Each service starts with a conversation, so you can see what suits you before you decide.',
      showIcons: false,
      items: [
        { icon: 'message-circle', title: 'Individual sessions', description: 'One-to-one time to talk through what is on your mind and what you would like to change.', suits: 'Adults who want regular, private support.', person: '', duration: '50 minutes', format: 'In person or online', fee: '', linkLabel: 'Find out more', link: '/services/' },
        { icon: 'heart', title: 'Couples sessions', description: 'A calm space for two people to be heard and to find a way forward together.', suits: 'Partners who would like help talking.', person: '', duration: '60 minutes', format: 'In person', fee: '', linkLabel: '', link: '' },
        { icon: 'calendar', title: 'A first conversation', description: 'A short call to say what you are looking for and ask anything before you book.', suits: 'Anyone unsure where to start.', person: '', duration: '15 minutes', format: 'Phone or video', fee: '', linkLabel: '', link: '' }
      ]
    }
  },
  {
    id: 'features-alternating-ways-of-working',
    componentId: 'features.alternating',
    keywords: ['ways', 'working', 'approach', 'treatment', 'service', 'alternating', 'picture', 'image', 'detail'],
    description: 'Two ways of working side by side with a picture each, saying who each suits and how long it lasts',
    props: {
      eyebrow: '',
      heading: 'What a visit involves',
      lead: 'Two of the ways we work with people.',
      items: [
        { eyebrow: 'In the room', title: 'Hands-on treatment', text: 'We explain what we find, treat the area that is troubling you and show you what to do between visits.', suits: 'People with a new or long-standing ache or strain.', duration: '45 minutes', format: 'In person', fee: '', image: NO_IMAGE, side: 'auto', linkLabel: 'Request an appointment', link: '/contact/' },
        { eyebrow: 'From home', title: 'Online follow-up', text: 'A short video call to review how things are going and adjust the plan.', suits: 'People who have already been seen and cannot travel.', duration: '30 minutes', format: 'Online', fee: '', image: NO_IMAGE, side: 'auto', linkLabel: '', link: '' }
      ]
    }
  },
  {
    id: 'content-media-approach',
    componentId: 'content.media',
    keywords: ['about', 'approach', 'practice', 'story', 'values', 'philosophy', 'space', 'room', 'media', 'picture', 'image'],
    description: 'A picture of the space beside a few plain sentences about how the practice works',
    variant: 'muted',
    variants: { layout: 'media-end' },
    props: {
      eyebrow: 'How we work',
      heading: 'Unhurried appointments, in plain words',
      body: [{ type: 'p', spans: [{ text: 'Appointments are long enough to listen. We explain what we find in plain words, and you decide with us what comes next.' }] }],
      points: [{ text: 'You see the same person each time' }, { text: 'Step-free access and a quiet waiting area' }, { text: 'Plain-spoken explanations, in writing if you like' }],
      image: NO_IMAGE,
      actionLabel: 'Request an appointment',
      actionLink: '/contact/'
    }
  },
  {
    id: 'steps-first-appointment',
    componentId: 'content.steps',
    keywords: ['first', 'visit', 'appointment', 'steps', 'process', 'expect', 'how', 'works', 'new', 'patients'],
    description: 'A first appointment in four steps, each with when it happens and an optional Good to know note',
    props: {
      eyebrow: '',
      heading: 'How your first appointment goes',
      lead: 'Knowing what happens can make the first visit easier.',
      showIcons: false,
      noteLabel: 'Good to know',
      steps: [
        { icon: 'send', when: 'Before you come', title: 'Ask for an appointment', description: 'Send a short request or call. We reply to agree a time and tell you who you will see.', note: 'Bring any referral letters and a list of your medicines.' },
        { icon: 'door-open', when: 'On the day', title: 'Arrive and settle in', description: 'Come a few minutes early. There is a quiet place to wait and somewhere private to change.', note: 'Wear clothes you can move in.' },
        { icon: 'message-circle', when: 'In the room', title: 'Talk, then a gentle look', description: 'We ask what brought you in, then look at the area that is troubling you. Nothing is done without explaining it first.', note: 'You can stop or ask a question at any point.' },
        { icon: 'file-text', when: 'Before you leave', title: 'Agree a plan together', description: 'We explain what we found in plain words and suggest what to do next. You leave with a short written plan.', note: '' }
      ],
      actionLabel: 'Request an appointment',
      actionLink: '/contact/',
      actionStyle: 'primary'
    }
  },
  {
    id: 'content-visit-first-session',
    componentId: 'content.visit',
    keywords: ['first', 'session', 'visit', 'call', 'expect', 'happens', 'nervous', 'reassure', 'counselling', 'counsellor', 'therapy', 'therapist', 'coach', 'sentence', 'explain'],
    description: 'A first session as one unfinished sentence: the heading is its start, and each title an ending that reads on from it, in small letters with a full stop',
    variants: { layout: 'phrase' },
    props: {
      eyebrow: '',
      heading: 'You do not have to',
      lead: '',
      steps: [
        { when: '', title: 'know where to begin.', description: 'Send a line or two. We start with a short call, and I ask the first question.', note: '' },
        { when: '', title: 'tell me everything.', description: 'In the first session we talk about what brought you here, in as much or as little detail as you like.', note: '' },
        { when: '', title: 'decide today.', description: 'Arrange another session, take some time to think, or leave it there.', note: '' }
      ],
      actionLabel: 'Ask about a first session',
      actionLink: '/contact/'
    }
  },
  {
    id: 'team-grid-add-practitioner',
    componentId: 'team.grid',
    keywords: ['team', 'practitioner', 'practitioners', 'staff', 'add', 'new', 'colleague', 'therapist', 'physiotherapist', 'dentist', 'clinic', 'people'],
    description: 'Add a practitioner to a clinic team: a portrait, role, a sentence on how they work, what they see people for and their days, and credentials only when stated',
    props: {
      eyebrow: '',
      heading: 'The people you will see',
      lead: '',
      people: [
        { portrait: NO_IMAGE, name: 'Sam Reid', role: 'Physiotherapist', bio: 'Sam likes to explain things with a drawing, and writes your exercises down.', focus: 'Getting back to sport and activity', days: 'Tuesday to Saturday', credentials: '', linkLabel: '', link: '' },
        { portrait: NO_IMAGE, name: 'Jo Hartley', role: 'Senior physiotherapist', bio: 'Jo has been part of the practice the longest and is glad to see anyone who wants a second opinion.', focus: 'Long-standing pain and second opinions', days: 'Monday, Wednesday and Friday', credentials: '', linkLabel: '', link: '' },
        { portrait: NO_IMAGE, name: 'Alex Morgan', role: 'Physiotherapist', bio: 'Alex works one to one, and is happiest when a plan is simple enough to fit into a normal week.', focus: 'Back and neck pain', days: 'Monday to Thursday', credentials: '', linkLabel: 'About Alex', link: '/team/alex-morgan/' }
      ]
    }
  },
  {
    id: 'team-grid-solo-profile',
    componentId: 'team.grid',
    keywords: ['solo', 'sole', 'practitioner', 'profile', 'single', 'one', 'person', 'meet', 'about', 'convert', 'myself', 'me'],
    description: 'A solo practice: one practitioner shown as a single large profile instead of a team grid',
    variant: 'default',
    variants: { layout: 'profile' },
    props: {
      eyebrow: 'Meet your counsellor',
      heading: 'Hello, I am Alex',
      lead: '',
      people: [
        { portrait: NO_IMAGE, name: 'Alex Morgan', role: 'Counsellor', bio: 'I work with adults one to one, at a pace that suits them. I will explain how sessions work before you book, and you are free to ask anything first.', focus: 'Adults with anxiety, low mood or a life change', days: 'Weekdays, in person or online', credentials: '', linkLabel: 'Ask about a first session', link: { type: 'page', target: '/contact/' } }
      ]
    }
  },
  {
    id: 'pricing-menu-clinic-fees',
    componentId: 'pricing.menu',
    keywords: ['fees', 'prices', 'price', 'cost', 'costs', 'rates', 'appointments', 'clinic', 'therapy', 'session', 'sessions', 'physio', 'dental'],
    description: 'Fees for a clinic, grouped by kind of appointment, each with its length, price and one line on what it is',
    props: {
      eyebrow: '',
      heading: 'Fees',
      lead: 'What each appointment costs, how long it lasts and how to book it.',
      items: [
        { category: 'Appointments', name: 'First appointment', description: 'We talk through what brings you in and agree a plan together.', duration: '60 min', qualifier: '', price: '$85', tags: '', linkLabel: '', link: '' },
        { category: 'Appointments', name: 'Follow-up session', description: 'A regular session with the same practitioner.', duration: '45 min', qualifier: '', price: '$70', tags: '', linkLabel: '', link: '' },
        { category: 'Other', name: 'Online session', description: 'By video call, from wherever you are.', duration: '50 min', qualifier: '', price: '$70', tags: 'Online', linkLabel: '', link: '' },
        { category: 'Other', name: 'Joint session', description: 'For two people attending together. We agree the fee when you enquire.', duration: '', qualifier: '', price: '', tags: '', linkLabel: '', link: '' }
      ]
    }
  },
  {
    id: 'pricing-menu-salon',
    componentId: 'pricing.menu',
    keywords: ['salon', 'hair', 'menu', 'treatments', 'beauty', 'price', 'prices', 'list', 'barber', 'nails', 'colour', 'cut'],
    description: 'A salon service menu with a duration, a "from" qualifier, a price and a way to ask for one; the consultation has no price, so its price is left empty',
    variant: 'default',
    props: {
      eyebrow: '',
      heading: 'Service menu',
      lead: 'Prices start from the figure shown; your stylist confirms the total at your consultation.',
      items: [
        { category: 'Cut and finish', name: 'Cut and blow-dry', description: 'A consultation, a cut and a finish to suit your hair.', duration: '60 min', qualifier: 'from', price: '$55', tags: '', linkLabel: 'Ask for a time', link: '/contact/' },
        { category: 'Cut and finish', name: 'Blow-dry', description: 'Shampoo, conditioning and a finish.', duration: '40 min', qualifier: 'from', price: '$35', tags: '', linkLabel: '', link: '' },
        { category: 'Colour', name: 'Full colour', description: 'One shade, root to tip, with a gloss.', duration: '2 hrs', qualifier: 'from', price: '$95', tags: '', linkLabel: '', link: '' },
        { category: 'Colour', name: 'Colour consultation', description: 'A free chat about what you would like, before anything is booked.', duration: '15 min', qualifier: '', price: '', tags: 'Free', linkLabel: '', link: '' }
      ]
    }
  },
  {
    id: 'pricing-plans-passes',
    componentId: 'pricing.plans',
    keywords: ['pricing', 'plans', 'passes', 'memberships', 'membership', 'class', 'classes', 'studio', 'yoga', 'pilates', 'drop', 'monthly'],
    description: 'Class passes and memberships, each with an honest way to ask about it',
    props: {
      eyebrow: '',
      heading: 'Passes and memberships',
      lead: 'Choose how you would like to come. Every option includes the same warm welcome.',
      plans: [
        { name: 'Drop-in', pricePrefix: '', price: '$18', period: 'per class', priceNote: 'Pay when you book. Cancel up to 12 hours before the class.', description: 'Try a class, or come when it suits you.', badge: '', features: [{ type: 'check', items: [[{ text: 'Any class on the timetable' }], [{ text: 'No commitment' }]] }], actionLabel: 'Ask about this pass', actionLink: '/contact/' },
        { name: 'Monthly membership', pricePrefix: '', price: '$89', period: 'per month', priceNote: 'Pause or cancel with 14 days’ notice.', description: 'Come as often as you like.', badge: '', features: [{ type: 'check', items: [[{ text: 'Unlimited classes' }], [{ text: 'Bring a friend once a month' }]] }], actionLabel: 'Ask about this pass', actionLink: '/contact/' }
      ]
    }
  },
  {
    id: 'schedule-add-class',
    componentId: 'content.schedule',
    keywords: ['timetable', 'schedule', 'class', 'classes', 'add', 'session', 'sessions', 'weekly', 'week', 'studio', 'yoga', 'pilates', 'book', 'booking'],
    description: 'A weekly class timetable; one class carries its own link, with a label that says what the link does',
    variant: 'default',
    variants: { layout: 'week' },
    props: {
      eyebrow: '',
      heading: 'Class timetable',
      filterBy: 'day',
      allLabel: 'Whole week',
      lead: 'Classes repeat every week. Find a day and a time that suits you.',
      items: [
        { day: 'Monday', time: '7:30–8:30 am', title: 'Morning flow', details: 'A steady, full-body yoga class to start the week.', place: 'Studio 1', level: 'All levels', format: 'Mat', linkLabel: '', link: '' },
        { day: 'Wednesday', time: '6:30–7:30 pm', title: 'Strength pilates', details: 'A steadier pace with light weights and resistance bands.', place: 'Studio 2', level: 'Some experience', format: 'Mat', linkLabel: 'Ask about this class', link: '/contact/' },
        { day: 'Saturday', time: '9:00–10:15 am', title: 'Weekend flow', details: 'A longer class with time to unwind at the end.', place: 'Studio 1', level: 'All levels', format: 'Mat', linkLabel: '', link: '' }
      ],
      emptyLabel: 'No sessions',
      note: 'We confirm your place when we reply.',
      actionLabel: 'Ask about a class',
      actionLink: '/contact/'
    }
  },
  {
    id: 'cta-banner-appointment',
    componentId: 'cta.banner',
    keywords: ['cta', 'call', 'action', 'appointment', 'book', 'booking', 'request', 'enquire', 'contact', 'get', 'touch', 'panel'],
    description: 'An appointment panel: one clear action with the practical facts beside it and an honest alternative for people who would rather phone',
    variant: 'default',
    variants: { layout: 'default' },
    props: {
      eyebrow: 'Get in touch',
      heading: 'Ask about an appointment',
      lead: 'Tell us a little about what you are looking for and when suits you. We will reply to arrange a time.',
      primaryLabel: 'Request an appointment',
      primaryLink: '/contact/',
      secondaryLabel: '',
      facts: [
        { icon: 'mail', label: 'We reply by email or phone' },
        { icon: 'calendar', label: 'Your opening days and times' },
        { icon: 'map-pin', label: 'Your town or neighbourhood' }
      ],
      altNote: '',
      altLabel: ''
    }
  },
  {
    id: 'faq-before-booking',
    componentId: 'faq.list',
    keywords: ['faq', 'questions', 'answers', 'before', 'booking', 'first', 'help', 'common', 'ask'],
    description: 'Questions people ask before they book, each answered in a few plain sentences',
    props: {
      eyebrow: '',
      heading: 'Questions people ask before they book',
      lead: '',
      items: [
        { question: 'What should I bring to my first appointment?', answer: [{ type: 'p', spans: [{ text: 'Just yourself. If you have a referral letter or earlier notes, bring them, but they are not required.' }] }] },
        { question: 'How long is a first appointment?', answer: [{ type: 'p', spans: [{ text: 'About an hour, so there is time to talk and to agree what happens next.' }] }] },
        { question: 'What if I need to change my appointment?', answer: [{ type: 'p', spans: [{ text: 'Let us know at least 24 hours before and we will find another time.' }] }] }
      ],
      startingState: 'first',
      structuredData: true
    }
  },
  {
    id: 'contact-form-appointment-request',
    componentId: 'contact.form',
    keywords: ['contact', 'form', 'enquiry', 'request', 'appointment', 'message', 'book', 'booking', 'email'],
    description: 'An appointment request with a privacy notice. Leave the endpoint empty until the site owner supplies one.',
    props: {
      eyebrow: '',
      heading: 'Ask about an appointment',
      lead: 'Tell us what you would like help with and when suits you. We will reply to arrange a time.',
      fields: [
        { label: 'Your name', name: 'name', type: 'text', options: [], required: true, placeholder: '', minDate: '', maxDate: '', minNumber: '', maxNumber: '', accept: '', hint: '', value: '' },
        { label: 'Email', name: 'email', type: 'email', options: [], required: true, placeholder: '', minDate: '', maxDate: '', minNumber: '', maxNumber: '', accept: '', hint: '', value: '' },
        { label: 'Phone (optional)', name: 'phone', type: 'tel', options: [], required: false, placeholder: '', minDate: '', maxDate: '', minNumber: '', maxNumber: '', accept: '', hint: '', value: '' },
        { label: 'How can we help?', name: 'message', type: 'textarea', options: [], required: true, placeholder: '', minDate: '', maxDate: '', minNumber: '', maxNumber: '', accept: '', hint: 'A sentence or two is plenty.', value: '' }
      ],
      provider: 'endpoint',
      endpoint: '',
      formName: 'appointment-request',
      submitLabel: 'Send request',
      successMessage: 'Thank you. We will reply to arrange a time.',
      errorMessage: 'Your request could not be sent. Please try again, or phone us.',
      note: 'Please leave out medical history and other private details. We will ask when we speak.',
      privacyNotice: [{ type: 'p', spans: [{ text: 'We use your details to reply and agree an appointment time.' }] }]
    }
  },
  {
    id: 'contact-details-practice',
    componentId: 'contact.details',
    keywords: ['contact', 'details', 'hours', 'opening', 'phone', 'email', 'address', 'location', 'find', 'directions'],
    description: 'How to reach the practice: phone, email and address, with opening hours and a link to directions',
    props: {
      eyebrow: '',
      heading: 'Opening hours and contact',
      lead: 'Call, email or call in. We usually reply within one working day.',
      items: [
        { icon: 'phone', label: 'Phone', value: '+1 555 0134', link: 'tel:+15550134' },
        { icon: 'mail', label: 'Email', value: 'hello@example.com', link: 'mailto:hello@example.com' },
        { icon: 'map-pin', label: 'Address', value: '12 Harbour Lane, Solway', link: '' }
      ],
      hoursLabel: 'Opening hours',
      hours: [
        { day: 'Monday to Friday', time: '8:00 am – 6:00 pm' },
        { day: 'Saturday', time: '9:00 am – 1:00 pm' },
        { day: 'Sunday', time: 'Closed' }
      ],
      directionsLabel: 'Get directions',
      directionsLink: 'https://example.com/directions'
    }
  },
  {
    id: 'media-gallery-space',
    componentId: 'media.gallery',
    keywords: ['gallery', 'photos', 'pictures', 'space', 'rooms', 'studio', 'salon', 'work', 'images', 'inside'],
    description: 'Pictures of the space or the work, each with a caption that says what it shows',
    props: {
      eyebrow: '',
      heading: 'The space',
      lead: '',
      images: [
        { image: NO_IMAGE, caption: 'A consulting room, with two chairs angled towards each other', action: 'image', link: '' },
        { image: NO_IMAGE, caption: 'The waiting area by the window', action: 'image', link: '' },
        { image: NO_IMAGE, caption: 'The studio, with mats and blocks ready', action: 'image', link: '' }
      ]
    }
  },
  {
    id: 'media-map-find-us',
    componentId: 'media.map',
    keywords: ['map', 'location', 'find', 'directions', 'address', 'where', 'visit', 'parking'],
    description: 'A map of the practice, loaded only when a visitor asks for it',
    props: {
      eyebrow: '',
      heading: 'Find us',
      lead: 'We are a short walk from the station, with parking on the street outside.',
      provider: 'google',
      address: '12 Harbour Lane, Solway',
      caption: 'Use the green door beside the bookshop.',
      title: 'Map of the practice'
    }
  },
  {
    id: 'content-text-cancellation',
    componentId: 'content.text',
    keywords: ['text', 'policy', 'cancellation', 'cancel', 'terms', 'information', 'practical', 'privacy', 'notice'],
    description: 'A short practical notice in plain words, such as a cancellation policy',
    variant: 'muted',
    props: {
      eyebrow: 'Practical information',
      heading: 'Cancelling and changing appointments',
      body: [{ type: 'p', spans: [{ text: 'Please give us 24 hours’ notice to change or cancel an appointment. Within that time we may ask for the fee.' }] }]
    }
  }
];
