/**
 * Octavo's page layouts: whole pages of its sections, offered when a page is added. Each placement gives only what
 * differs from the component's own defaults, `{pageTitle}` is the new page's title, and `pageLink('<key>')` reaches the
 * project's page at `/<key>/` (`home`: Home), or no link when there is none.
 *
 * The first six keep their IDs: Studio's Add page, its assistant and the posts importer ask for them by name.
 */
import type { PageLayout } from '@catalogue/content';
import { pageLayout, pageLink, sampleImage } from '@catalogue/content-dsl';
import type { ContentBuilder } from '@catalogue/content-dsl';
import { defaultItems } from '../defaults';
import { signupSection } from '../sections';

/** A page's own title over its introduction, with nothing else said yet. */
const intro = (b: ContentBuilder, props: Record<string, unknown> = {}) => b.place('intro.page', { eyebrow: '', heading: '{pageTitle}', lead: '', ...props });

const muted = { variant: { tone: 'muted' } };

/** The plans' buttons, which start as an email to an example address, go to Contact. */
const plans = (componentId: 'pricing.plans' | 'pricing.toggle') => ({ plans: defaultItems(componentId, 'plans', () => ({ actionLink: pageLink('contact') })) });

export const OCTAVO_LAYOUTS: PageLayout[] = [
  pageLayout({ id: 'intro', name: 'Page introduction', description: 'The page title on its own, ready for the sections you add.', category: 'other', tags: ['blank', 'simple', 'title'] }, (b) => [intro(b)]),
  pageLayout({ id: 'services', name: 'Services', description: 'An introduction, a ruled list of what is offered and a passage of text on a soft background.', category: 'services', tags: ['services', 'what we do', 'offer'] }, (b) => [
    intro(b),
    b.place('features.grid'),
    b.place('content.text', {}, muted)
  ]),
  pageLayout({ id: 'about', name: 'About', description: 'An introduction, the story beside a picture, and the people who write here.', category: 'about', tags: ['about', 'story', 'team', 'who we are', 'masthead'] }, (b) => [
    intro(b),
    b.place('content.media', { image: sampleImage('market-morning', 'An illustration of a market square at dawn'), caption: 'A market square at dawn: a sample illustration.', credit: '', actionLabel: '', linkLabel: '' }, { variant: { layout: 'media-end' } }),
    b.place('team.grid', {}, muted)
  ]),
  pageLayout({ id: 'contact', name: 'Contact', description: 'An introduction, the ways to get in touch and a contact form.', category: 'contact', tags: ['contact', 'get in touch', 'form', 'tips', 'enquiry'] }, (b) => [
    intro(b),
    b.place('contact.details', { eyebrow: '' }),
    // Not connected to any form service until its owner connects one.
    b.place('contact.form', { eyebrow: '', endpoint: '', accessKey: '' }, muted)
  ]),
  pageLayout({ id: 'pricing', name: 'Membership', description: 'An introduction, the ways to support or join, and the questions people ask about them.', category: 'pricing', tags: ['pricing', 'plans', 'membership', 'support', 'subscription'] }, (b) => [
    intro(b),
    b.place('pricing.plans', { eyebrow: '', ...plans('pricing.plans') }),
    b.place('faq.list', { eyebrow: '', heading: 'Questions about membership' }, muted)
  ]),
  pageLayout({ id: 'faq', name: 'Questions', description: 'An introduction and a ruled list of questions with their answers.', category: 'faq', tags: ['faq', 'questions', 'answers', 'help'] }, (b) => [intro(b), b.place('faq.list', { eyebrow: '' })]),

  // Pages a publication adds.
  pageLayout({ id: 'home-publication', name: 'Home: publication', description: 'A topics strip, the latest stories in a lead group, more stories in rows, the contributors and a subscription.', category: 'home', tags: ['home', 'magazine', 'blog', 'news', 'publication'] }, (b) => [
    b.place('nav.topics'),
    // The lead story's headline is the page's Heading 1; the second list fetches twelve and starts after the six the lead
    // group shows, and stays off the page until there are more than six.
    b.place('blog.posts', { heading: '', eyebrow: '', headingLevel: 'h1', count: 6 }, { variant: { layout: 'lead' } }),
    b.place('blog.posts', { heading: 'More to read', count: 12, skip: 6, hideWhenEmpty: true }, { variant: { layout: 'rows', tone: 'muted' } }),
    b.place('team.grid', {}),
    signupSection(b, { endpoint: '', accessKey: '' }, 'inverse')
  ]),
  pageLayout({ id: 'archive', name: 'Archive', description: 'An introduction, the topics to browse by and the newest stories in dated rows.', category: 'blog', tags: ['archive', 'articles', 'all stories', 'editions', 'blog'] }, (b) => [
    intro(b, { heading: 'Archive', lead: 'The latest stories, newest first.' }),
    b.place('nav.topics'),
    b.place('blog.posts', { heading: '', eyebrow: '', count: 12 }, { variant: { layout: 'ledger' } })
  ]),
  pageLayout({ id: 'newsletter', name: 'Newsletter', description: 'The promise and cadence, one edition to read, the signup and the questions people ask before subscribing.', category: 'landing', tags: ['newsletter', 'subscribe', 'email', 'signup'] }, (b) => [
    intro(b, { heading: 'Subscribe', lead: 'One short email on a set day. Read an edition first.' }),
    b.place('edition.preview', {}, muted),
    signupSection(b, { endpoint: '', accessKey: '' }),
    b.place('faq.list', { eyebrow: '', heading: 'Before you subscribe' }, muted)
  ]),
  pageLayout({ id: 'book', name: 'Book', description: 'A book with its facts and retailers as the page’s opening, an excerpt and a call to get in touch.', category: 'portfolio', tags: ['book', 'author', 'novel', 'publication'] }, (b) => [
    b.place('book.feature', { headingLevel: 'h1' }),
    b.place('content.text', { eyebrow: 'An excerpt' }, muted),
    b.place('cta.banner', { primaryLabel: 'Get in touch', primaryLink: pageLink('contact'), secondaryLabel: '' })
  ]),
  pageLayout({ id: 'events', name: 'Appearances', description: 'An introduction and a dated list of readings, talks and appearances.', category: 'other', tags: ['events', 'appearances', 'readings', 'talks', 'calendar'] }, (b) => [
    intro(b, { heading: 'Appearances', lead: 'Readings, talks and workshops.' }),
    b.place('content.schedule', { eyebrow: '' })
  ]),
  pageLayout({ id: 'episode', name: 'Episode', description: 'A show page: the title, the player, with room for a transcript, and the show notes.', category: 'other', tags: ['podcast', 'episode', 'show notes', 'transcript'] }, (b) => [
    intro(b),
    b.place('media.audio', { eyebrow: '' }),
    b.place('content.text', { eyebrow: 'Show notes' }, muted)
  ]),
  pageLayout({ id: 'contributors', name: 'Contributors', description: 'An introduction and the people who write or speak here, each with a portrait and a line of biography.', category: 'team', tags: ['contributors', 'authors', 'guests', 'people', 'masthead'] }, (b) => [
    intro(b, { heading: 'Contributors' }),
    b.place('team.grid', { eyebrow: '', heading: '' })
  ]),
  pageLayout({ id: 'long-read', name: 'Long read', description: 'An introduction and a long article in one reading column, with a subheading and a list.', category: 'blog', tags: ['article', 'essay', 'long read', 'story'] }, (b) => [
    intro(b),
    b.place('content.text')
  ])
];
