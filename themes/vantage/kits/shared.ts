/**
 * What Vantage's kits share: the shell, an inner page's opening, form questions, and the search and privacy pages every
 * kit has. Everything is sample copy for fictional businesses; nothing claims awards, ratings, customers or counts.
 */
import { tok } from '@catalogue/dsl';
import { kitPage, pageLink, collectionLink, sampleImage } from '@catalogue/content-dsl';
import type { ContentBuilder } from '@catalogue/content-dsl';

export { pageLink, collectionLink, sampleImage };

export const muted = { variant: { tone: 'muted' } };
export const dark = { variant: { tone: 'inverse' } };

/** The options of a choice question: each answer is sent as the words it was given. */
export const choices = (...labels: string[]) => labels.map((label) => ({ id: label.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''), label, value: label }));
/** One question of a form. */
export const field = (label: string, name: string, type: string, extra: Record<string, unknown> = {}) => ({ label, name, type, required: false, placeholder: '', ...extra });
/** A paragraph of rich text. */
export const para = (text: string) => ({ type: 'p', spans: [{ text }] });
/** Question and answer pairs: each answer one plain paragraph. */
export const faqs = (...pairs: Array<[string, string]>) => pairs.map(([question, answer]) => ({ question, answer: [para(answer)] }));
/** A list of inclusions as rich text bullets. */
export const bullets = (...items: string[]) => [{ type: 'ul', items: items.map((text) => [{ text }]) }];

export const intro = (b: ContentBuilder, props: Record<string, unknown> = {}, variant: { tone?: string; layout?: string } = {}) =>
  b.place('intro.page', { eyebrow: '', heading: '{pageTitle}', lead: '', ...props }, { variant: { tone: 'muted', layout: 'split', ...variant } });

/**
 * The direct ways to reach a business beside its form: what a visitor uses while the form is not yet connected to a
 * form service, and a quiet second way once it is. Only the channels the kit already gives in its footer.
 */
export const direct = (email: string, phone?: { label: string; link: { type: string; target: string } }) => [
  ...(phone ? [{ id: 'direct-phone', label: phone.label, link: phone.link }] : []),
  { id: 'direct-email', label: email, link: { type: 'email', target: email } }
];

export const header = (mark: string, ctaLabel: string, ctaKey: string, {
  anchor, searchLast = false, fullHeightMenu = false
}: { anchor?: string; searchLast?: boolean; fullHeightMenu?: boolean } = {}) => (b: ContentBuilder) => [
  b.place('shell.header', { siteName: '{siteName}', mark, showSearch: true, searchLast, fullHeightMenu, ctaLabel, ctaLink: anchor ? { ...pageLink(ctaKey), anchor } : pageLink(ctaKey), ctaStyle: 'plain' })
];

type Contact = { label: string; link: { type: string; target: string } };
type FooterOptions = {
  mark: string;
  tagline: string;
  route: string;
  linksHeading: string;
  emphasizeCurrent?: boolean;
  contactHeading: string;
  contact: Contact[];
  legal?: Contact[];
};
export const footer = ({ mark, tagline, route, linksHeading, emphasizeCurrent = true, contactHeading, contact, legal = [] }: FooterOptions) => (b: ContentBuilder) => [
  b.place('shell.footer', {
    siteName: '{siteName}',
    mark, tagline, taglineLink: pageLink(route),
    linksHeading, emphasizeCurrent, contactHeading,
    contact,
    legal: [...legal, { label: 'Search', link: pageLink('search') }, { label: 'Privacy', link: pageLink('privacy') }],
    copyright: '© {year} {siteName}'
  })
];

type Browse = { label: string; page: string; advice?: string };

type SearchOptions = { browse?: Browse; underlineResults?: boolean; useDescriptionFallback?: boolean };

export const searchPage = (lead: string, { browse, underlineResults = true, useDescriptionFallback = false }: SearchOptions = {}) =>
  kitPage({ key: 'search', title: 'Search', route: '/search/', description: 'Search this site.', inMenu: false }, (b) => [
    b.place('site.search', {
      heading: 'Search this site', headingLevel: 'h1', lead, underlineResults, useDescriptionFallback,
      ...(browse ? { browseLabel: browse.label, browseLink: pageLink(browse.page), noResultsMessage: browse.advice ?? '' } : {})
    })
  ]);

export const privacyPage = (
  email: string, instructions: { collect: string; use: string; contact: string }, afterIntro?: { base: string; phone: string }
) =>
  kitPage({ key: 'privacy', title: 'Privacy', route: '/privacy/', description: 'A starting point for your privacy notice.', inMenu: false }, (b) => [
    intro(b, { lead: 'Before you publish, replace the text below with your own privacy notice.' }),
    ...[
      { heading: 'What we collect', instruction: instructions.collect },
      { heading: 'How we use your details', instruction: instructions.use },
      { heading: 'Who to contact', instruction: instructions.contact, contact: true }
    ].map(({ heading, instruction, contact }, index, sections) => b.place('content.text', {
      eyebrow: '',
      heading,
      body: [para(instruction), ...(contact ? [{ type: 'p', spans: [{ text: email, link: { type: 'email', target: email } }] }] : [])]
    }, {
      variant: { layout: 'letter' },
      overrides: {
        root: {
          base: {
            paddingBlockStart: index === 0 ? (afterIntro?.base ?? tok('space.section')) : tok('space.lg'),
            paddingBlockEnd: tok(index === sections.length - 1 ? 'space.section' : 'space.lg')
          },
          ...(index === 0 && afterIntro && { phone: { paddingBlockStart: afterIntro.phone } })
        },
        container: { base: { rowGap: tok('space.sm') } },
        heading: { base: { textStyle: tok('text.h3') } }
      }
    }))
  ]);

/** The search and privacy pages stay out of the main menu. */
export const visitorPages = ({ search, purpose, email }: { search: ReturnType<typeof searchPage>; purpose: string; email: string }) => [
  search,
  kitPage({ key: 'privacy', title: 'Privacy', route: '/privacy/', description: 'How we use the details you send.', inMenu: false }, (b) => [
    intro(b, { lead: 'What happens to the details you send us, in plain words.' }),
    b.place('content.text', {
      eyebrow: '',
      heading: 'How we use your details',
      body: [
        para(purpose),
        para('Our form and email services deliver your message to us. We use your email address or phone number to reply. We don’t add you to a mailing list when you ask a question.'),
        { type: 'p', spans: [{ text: 'Email us to ask what we have kept, correct it or have it deleted.' }] },
        { type: 'p', spans: [{ text: email, link: { type: 'email', target: email } }] }
      ]
    }, { variant: { layout: 'reading' } })
  ])
];
