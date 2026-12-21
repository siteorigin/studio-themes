/**
 * Octavo's patterns: one or a few of its sections arranged and filled for a purpose, offered in Insert beside its
 * components, grouped by component category. Each gives only what differs from the components' own defaults, and
 * a button or link is given with its destination or left out, so none goes nowhere.
 */
import type { Pattern } from '@catalogue/content';
import { collectionLink, pageLink, pattern, sampleImage } from '@catalogue/content-dsl';
import { signupSection } from '../sections';

const muted = { variant: { tone: 'muted' } };


export const OCTAVO_PATTERNS: Pattern[] = [
  // Openings and navigation.
  pattern({ id: 'publication-masthead', name: 'Publication opening', description: 'An opening statement for a publication, then the topics to browse by.', category: 'hero', tags: ['masthead', 'opening', 'magazine', 'about', 'premise'] }, (b) => [
    b.place('hero.centered', { primaryLabel: 'Read the latest', primaryLink: collectionLink('articles') }, { variant: { layout: 'start' } }),
    b.place('nav.topics')
  ]),
  pattern({ id: 'topic-navigation', name: 'Topic navigation', description: 'A wrapping strip of topic links with a link to every story.', category: 'content', tags: ['topics', 'categories', 'browse', 'navigation'] }, (b) => [b.place('nav.topics')]),

  // Stories.
  pattern({ id: 'lead-story-group', name: 'Lead-story group', description: 'The latest stories as one dominant story, two supporting and a ruled latest rail.', category: 'blog', tags: ['lead story', 'latest', 'home', 'magazine', 'news'] }, (b) => [b.place('blog.posts', {}, { variant: { layout: 'lead' } })]),
  pattern({ id: 'compact-story-rows', name: 'Compact story rows', description: 'Recent stories as ruled rows of title, deck and byline, with or without pictures.', category: 'blog', tags: ['stories', 'rows', 'list', 'essays', 'recent'] }, (b) => [b.place('blog.posts', { heading: 'Recent writing', eyebrow: '' }, { variant: { layout: 'rows' } })]),
  pattern({ id: 'topic-section', name: 'Topic section', description: 'One topic’s stories under its name, in three covers.', category: 'blog', tags: ['topic', 'section', 'category', 'grid'] }, (b) => [b.place('blog.posts', { heading: 'Topic name', eyebrow: 'Topic', count: 3, skipShown: true, hideWhenEmpty: true }, { variant: { layout: 'grid', tone: 'muted' } })]),
  pattern({ id: 'related-reading', name: 'Related reading', description: 'More stories from the same collection, as compact rows. Leaves out the story it sits under.', category: 'blog', tags: ['related', 'more stories', 'read next'] }, (b) => [b.place('blog.posts', { heading: 'Read next', eyebrow: '', count: 3 }, { variant: { layout: 'rows', tone: 'muted' } })]),
  pattern({ id: 'edition-archive', name: 'Edition archive', description: 'A dated archive of editions or issues, newest first.', category: 'blog', tags: ['archive', 'editions', 'issues', 'newsletter'] }, (b) => [b.place('blog.posts', { heading: 'Archive', eyebrow: '', count: 12 }, { variant: { layout: 'ledger' } })]),

  // Reading.
  pattern({ id: 'article-intro', name: 'Article introduction', description: 'A page header with kicker, headline and deck, then the first passage of the text.', category: 'content', tags: ['article', 'intro', 'headline', 'deck'] }, (b) => [
    b.place('intro.page', { eyebrow: 'Topic', heading: '{pageTitle}', lead: 'A one-sentence deck that says what the piece is about.' }),
    b.place('content.text', { eyebrow: '', heading: '' })
  ]),
  pattern({ id: 'reading-body', name: 'Reading body', description: 'A long passage of text in one reading column, with subheadings and links.', category: 'content', tags: ['article', 'reading', 'essay', 'text', 'long read'] }, (b) => [b.place('content.text')]),
  pattern({ id: 'contributors-block', name: 'Contributors', description: 'The people who write or speak on the site: a portrait, a name, a role and a line of biography.', category: 'team', tags: ['contributors', 'authors', 'guests', 'people'] }, (b) => [b.place('team.grid', {}, muted)]),

  // Subscriptions and creators.
  pattern({ id: 'newsletter-promise', name: 'Newsletter promise', description: 'The promise and cadence, one edition to read and the signup.', category: 'conversion', tags: ['newsletter', 'subscribe', 'promise', 'sample', 'signup'] }, (b) => [
    b.place('edition.preview', {}, muted),
    signupSection(b, { endpoint: '', accessKey: '' })
  ]),
  pattern({ id: 'book-showcase', name: 'Book showcase', description: 'A book with its cover, facts and the places to buy it, then an excerpt.', category: 'content', tags: ['book', 'author', 'novel', 'excerpt'] }, (b) => [
    b.place('book.feature'),
    b.place('content.text', { eyebrow: 'An excerpt' }, muted)
  ]),
  pattern({ id: 'appearance-list', name: 'Appearances', description: 'A dated list of readings, talks and appearances.', category: 'content', tags: ['events', 'appearances', 'readings', 'talks'] }, (b) => [b.place('content.schedule')]),

  // Episodes.
  pattern({ id: 'episode-header', name: 'Episode header', description: 'The episode’s title, then its player, with room for a transcript.', category: 'media', tags: ['podcast', 'episode', 'player', 'transcript'] }, (b) => [
    b.place('intro.page', { eyebrow: 'Episode', heading: '{pageTitle}', lead: '' }),
    b.place('media.audio', { eyebrow: '' })
  ]),
  pattern({ id: 'transcript-body', name: 'Transcript', description: 'Show notes and a transcript in one reading column.', category: 'content', tags: ['transcript', 'show notes', 'podcast', 'text'] }, (b) => [
    b.place('content.text', { eyebrow: 'Show notes', heading: 'Notes' }),
    b.place('content.text', { eyebrow: 'Transcript', heading: 'Transcript' }, muted)
  ]),
  pattern({ id: 'guest-profile', name: 'Guest profile', description: 'A guest or host with a portrait, a role and a short biography.', category: 'team', tags: ['guest', 'host', 'profile', 'about'] }, (b) => [b.place('content.media', { image: sampleImage('portrait-host', 'Portrait of Ellis Marlow'), caption: '', credit: '', actionLabel: '', linkLabel: '' }, { variant: { layout: 'media-end' } })]),

  // Closing.
  pattern({ id: 'contact-and-tips', name: 'Contact and tips', description: 'How to get in touch, and a form.', category: 'contact', tags: ['contact', 'tips', 'support', 'pitch'] }, (b) => [
    b.place('contact.details', { eyebrow: '' }),
    b.place('contact.form', { eyebrow: '', endpoint: '', accessKey: '' }, muted)
  ]),
  pattern({ id: 'subscribe-panel', name: 'Subscribe panel', description: 'A closing signup on a dark band.', category: 'conversion', tags: ['subscribe', 'newsletter', 'closing', 'signup'] }, (b) => [signupSection(b, { endpoint: '', accessKey: '' }, 'inverse')]),
  pattern({ id: 'closing-action', name: 'Closing action', description: 'A closing band with one action.', category: 'conversion', tags: ['cta', 'closing', 'contact', 'pitch'] }, (b) => [b.place('cta.banner', { primaryLabel: 'Get in touch', primaryLink: pageLink('contact'), secondaryLabel: '' })])
];
