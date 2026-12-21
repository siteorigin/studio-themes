/**
 * Bramwell's examples for the site assistant: one of its components filled in for one kind of request, found by the
 * words in it. Each names a component of this theme, its props as the inspector would hold them, and the variant
 * options it suits. They are written for kinds of firm other than the theme's house business, and offer no proof the
 * owner has not supplied: no clients, results, ratings or credentials.
 */
import type { AiExample } from '@catalogue/pack';

export type { AiExample };

const NO_IMAGE = { assetId: null, alt: '' };

export const BRAMWELL_EXAMPLES: AiExample[] = [
  {
    id: 'hero-split-accountant',
    componentId: 'hero.split',
    keywords: ['hero', 'home', 'homepage', 'accountant', 'accounting', 'bookkeeping', 'tax', 'landing', 'site', 'website'],
    description: 'Home page opening for an accounting practice: add a picture of one real thing, such as a tin of receipts, clear at its start side',
    variants: { layout: 'cover' },
    props: {
      eyebrow: '',
      heading: 'Accounting for independent businesses',
      lead: 'We keep your books, run your payroll and prepare your accounts, so you can get on with running the business.',
      primaryLabel: 'Request a consultation',
      primaryLink: '/contact/',
      secondaryLabel: 'See our services',
      secondaryLink: '/services/',
      image: NO_IMAGE,
      factsHeading: '',
      facts: []
    }
  },
  {
    id: 'hero-split-engineering',
    componentId: 'hero.split',
    keywords: ['hero', 'engineering', 'manufacturing', 'machining', 'fabrication', 'industrial', 'b2b', 'quote'],
    description: 'Opening for a manufacturer: add a picture of one part, clear at its start side',
    variants: { layout: 'cover', tone: 'muted' },
    props: {
      eyebrow: '',
      heading: 'Machined parts, made to your drawings',
      lead: 'Send a drawing and the quantity you need, and we reply with a quotation by email.',
      primaryLabel: 'Request a quotation',
      primaryLink: '/request-a-quote/',
      image: NO_IMAGE,
      factsHeading: '',
      facts: []
    }
  },
  {
    id: 'intro-page-practice',
    componentId: 'intro.page',
    keywords: ['intro', 'inner', 'page', 'practice', 'services', 'law', 'legal', 'about', 'approach'],
    description: 'Opening section for an inner page of a law firm',
    props: { eyebrow: 'Our approach', heading: 'How we work with you from the first call', lead: 'Four steps, the same for every matter, so you know what comes next.' }
  },
  {
    id: 'brief-shortlist',
    componentId: 'content.brief',
    keywords: ['brief', 'prospectus', 'recruitment', 'shortlist', 'scope', 'facts', 'project', 'hiring'],
    description: 'A hiring brief with a question for the employer and a short list of things to bring',
    variants: { layout: 'band', tone: 'muted' },
    props: {
      eyebrow: 'Hiring brief',
      reference: 'Role review',
      heading: 'What will the new hire do in their first month?',
      lead: 'Talk us through a week in the role. We use that account to draft the advert and agree what to look for in applications.',
      facts: [
        { label: 'Bring', value: 'The last job description, if there is one' },
        { label: 'Invite', value: 'The person who will manage the role' },
        { label: 'Decide', value: 'Which skills the team can teach on the job' }
      ]
    }
  },
  {
    id: 'features-service-index',
    componentId: 'features.grid',
    keywords: ['services', 'practice', 'areas', 'capabilities', 'offer', 'what', 'we', 'do', 'index', 'list', 'site', 'website'],
    description: 'A numbered index of services, each title linking to the page that describes them',
    variant: 'index',
    props: {
      eyebrow: 'Practice areas',
      heading: 'Three areas of law',
      lead: 'Each area says what we do, who we act for and how we usually begin.',
      items: [
        { icon: 'house', title: 'Property and tenancy', description: 'Buying or selling a home, leases, and disagreements between landlords and tenants.', linkLabel: '', link: '/practice-areas/' },
        { icon: 'briefcase', title: 'Employment', description: 'Contracts, changes to terms and disagreements at work, for employees and small employers.', linkLabel: '', link: '/practice-areas/' },
        { icon: 'file-text', title: 'Wills and estates', description: 'Planning ahead with a will or a power of attorney, and practical help with an estate.', linkLabel: '', link: '/practice-areas/' }
      ]
    }
  },
  {
    id: 'steps-engagement',
    componentId: 'content.steps',
    keywords: ['process', 'approach', 'steps', 'how', 'works', 'onboarding', 'engagement', 'getting', 'started', 'adviser', 'financial'],
    description: 'Four stages of an engagement as a ledger on the dark ground, each with what the client has at the end of it',
    variant: 'inverse',
    props: {
      eyebrow: 'How we work',
      heading: 'From first conversation to a plan you can use',
      steps: [
        { title: 'First conversation', description: 'We hear what has changed in your life or business and what you want to be settled.', duration: '', outcome: 'Your decision on whether to go further' },
        { title: 'Fact-finding', description: 'We agree what documents we need and how we will keep them safe.', duration: '', outcome: 'A written summary of your position' },
        { title: 'A written plan', description: 'We set out what we recommend and why, and you decide what to take forward.', duration: '', outcome: 'A written plan with our reasons' },
        { title: 'Review', description: 'We meet at the intervals you choose and change the plan when your situation does.', duration: '', outcome: 'A plan kept up to date' }
      ]
    }
  },
  {
    id: 'fees-bookkeeping',
    componentId: 'pricing.scope',
    keywords: ['scope', 'included', 'exclusions', 'price', 'fees', 'extras', 'quote', 'accountant', 'bookkeeping'],
    description: 'The work a monthly fee covers and the work that needs a separate quote',
    variants: { layout: 'columns' },
    props: {
      eyebrow: 'Our fee',
      heading: 'Monthly bookkeeping',
      lead: 'We match the entries on your bank statement to the records in your books.',
      fee: 'Agreed per month',
      basis: 'We look at a typical month of transactions before we quote.',
      included: [
        { text: 'Matching receipts and payments' },
        { text: 'A list of missing records' },
        { text: 'A call to go through open questions' }
      ],
      extras: [{ text: 'Bringing earlier months up to date' }, { text: 'Moving to a new bookkeeping system' }],
      note: 'If we find a gap in an earlier month, we ask before working on it.'
    }
  },
  {
    id: 'team-directory',
    componentId: 'team.grid',
    keywords: ['team', 'people', 'staff', 'partners', 'consultants', 'advisers', 'about', 'who'],
    description: 'Two or three named people, each with a role and what they work on',
    variant: 'muted',
    props: {
      eyebrow: 'People',
      heading: 'The people you will deal with',
      people: [
        { portrait: NO_IMAGE, name: 'Alex Morgan', role: 'Partner', specialism: 'Employment and workplace disputes', bio: 'Advises employees and owners of small businesses on contracts and changes to terms.' },
        { portrait: NO_IMAGE, name: 'Sam Rivera', role: 'Associate', specialism: 'Wills and estates', bio: 'Helps families plan ahead and administer an estate.' }
      ]
    }
  },
  {
    id: 'faq-first-contact',
    componentId: 'faq.list',
    keywords: ['faq', 'questions', 'answers', 'help', 'support', 'accountant', 'it', 'services', 'recruitment'],
    description: 'Practical questions a new client asks before getting in touch',
    props: {
      eyebrow: 'Questions',
      heading: 'Before you get in touch',
      items: [
        { question: 'What happens after I send an enquiry?', answer: 'Someone reads it and replies by email to arrange a short call.' },
        { question: 'Do you work with businesses of my size?', answer: 'Tell us how many people you employ and what you need; we will say plainly whether we are the right fit.' }
      ]
    }
  },
  {
    id: 'contact-details-firm',
    componentId: 'contact.details',
    keywords: ['contact', 'details', 'address', 'phone', 'email', 'hours', 'location', 'office'],
    description: 'How to reach the firm: email, phone, office and hours as a ruled list',
    props: {
      eyebrow: 'Contact',
      heading: 'Write to us or call',
      items: [
        { icon: 'mail', label: 'Email', value: 'hello@example.com', link: { type: 'email', target: 'hello@example.com' } },
        { icon: 'phone', label: 'Phone', value: '+1 555 010 0100', link: { type: 'tel', target: '+15550100100' } },
        { icon: 'map-pin', label: 'Office', value: '12 Market Street', link: { type: 'none', target: '' } }
      ]
    }
  },
  {
    id: 'cta-enquiry',
    componentId: 'cta.banner',
    keywords: ['cta', 'contact', 'enquiry', 'inquiry', 'consultation', 'quote', 'call', 'action', 'end', 'close'],
    description: 'The closing invitation of a page: one clear first step and a truthful note about what follows',
    variant: 'inverse',
    props: {
      eyebrow: 'Get in touch',
      heading: 'Tell us what you are dealing with',
      lead: 'A first conversation is a chance to see whether we can help.',
      primaryLabel: 'Discuss your needs',
      primaryLink: '/contact/',
      secondaryLabel: '',
      note: 'We reply by email.'
    }
  }
];
