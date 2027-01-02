/**
 * Vantage's page layouts: whole pages of its sections, offered when a page is added. Each placement gives only what
 * differs from the component's own defaults, `{pageTitle}` is the new page's title, and `pageLink('<key>')` reaches
 * the project's page at `/<key>/`, or no link when there is none.
 *
 * The first six keep their IDs: Studio's Add page, its assistant and the posts importer ask for them by name.
 */
import type { PageLayout } from '@catalogue/content';
import { pageLayout, pageLink, sampleImage } from '@catalogue/content-dsl';
import type { ContentBuilder } from '@catalogue/content-dsl';

/** A page's own title on the sign, the opening every inner page of the theme has. */
const intro = (b: ContentBuilder, props: Record<string, unknown> = {}) => b.place('intro.page', { eyebrow: '', heading: '{pageTitle}', lead: '', ...props }, { variant: { tone: 'muted' } });
const muted = { variant: { tone: 'muted' } };
const contactLink = { primaryLabel: 'Get in touch', primaryLink: pageLink('contact'), secondaryLabel: '', secondaryLink: { type: 'none', target: '' } };

export const VANTAGE_LAYOUTS: PageLayout[] = [
  pageLayout({ id: 'intro', name: 'Page introduction', description: 'The page title on the sign, ready for the sections you add.', category: 'other', tags: ['blank', 'simple', 'title'] }, (b) => [intro(b)]),
  pageLayout({ id: 'services', name: 'What we do', description: 'An introduction, the directory of what you offer with a fact on each row’s edge, how a job goes, and a closing band.', category: 'services', tags: ['services', 'what we do', 'offer', 'directory'] }, (b) => [
    intro(b, { lead: 'What we do, who it is for, and what it costs to start.' }),
    b.place('features.grid', { heading: '', lead: '' }),
    b.place('content.steps', {}, muted),
    b.place('cta.banner', contactLink)
  ]),
  pageLayout({ id: 'about', name: 'About', description: 'An introduction, the story beside a picture, the people, and a closing band.', category: 'about', tags: ['about', 'story', 'who we are', 'team'] }, (b) => [
    intro(b, { lead: 'Who we are, where we work and how we started.' }),
    b.place('content.media', { image: sampleImage('foldwell-sewing') }),
    b.place('team.grid', {}, muted),
    b.place('cta.banner', contactLink)
  ]),
  pageLayout({ id: 'contact', name: 'Contact', description: 'An introduction, the ways to reach you, opening hours and a contact form.', category: 'contact', tags: ['contact', 'get in touch', 'form', 'hours'] }, (b) => [
    intro(b, { lead: 'Ring, write or use the form. We reply to every message ourselves.' }),
    b.place('contact.details'),
    b.place('contact.form', {}, muted)
  ]),
  pageLayout({ id: 'pricing', name: 'Prices', description: 'An introduction, your offers in rows with the price on each row’s edge, and the questions people ask about them.', category: 'pricing', tags: ['pricing', 'prices', 'packages', 'fees'] }, (b) => [
    intro(b, { lead: 'Prices are from, for the plainest version. Everything is quoted before it is made.' }),
    b.place('pricing.plans', { heading: '' }),
    b.place('faq.list', {}, muted)
  ]),
  pageLayout({ id: 'faq', name: 'Questions', description: 'An introduction, the questions people ask with their answers, and how to ask one that is missing.', category: 'faq', tags: ['faq', 'questions', 'answers', 'help'] }, (b) => [
    intro(b, { lead: 'The questions we are asked most, answered.' }),
    b.place('faq.list', { heading: '' }),
    b.place('cta.banner', { ...contactLink, heading: 'Something we haven’t answered?' }, muted)
  ]),
  pageLayout({ id: 'timetable', name: 'Timetable', description: 'An introduction, the week’s classes or sessions in dated rows, fees and a closing band.', category: 'services', tags: ['timetable', 'schedule', 'classes', 'sessions'] }, (b) => [
    intro(b, { lead: 'When each class runs, and where.' }),
    b.place('content.schedule'),
    b.place('pricing.plans', {}, muted),
    b.place('cta.banner', contactLink)
  ]),
  pageLayout({ id: 'events', name: 'Events', description: 'An introduction, what’s coming up as dated rows, and the questions people ask.', category: 'other', tags: ['events', 'calendar', 'rides', 'sessions'] }, (b) => [
    intro(b, { lead: 'What’s coming up.' }),
    b.place('content.events'),
    b.place('faq.list', {}, muted)
  ])
];
