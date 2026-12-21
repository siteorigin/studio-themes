/**
 * The Open Hands Initiative kit: a small community charity that explains its programmes and invites people to
 * volunteer or give. Everything about the organisation is fictional sample content to replace.
 *
 * Route plan (a static page and a collection never claim the same path):
 *
 *   /                          Home                       hero.bands (from the programmes), routes.audience (their week),
 *                                                         blog.featured (inverse), routes.audience (rows: volunteer,
 *                                                         donate), info.panel, cta.banner (joined board)
 *   /mission/                  Mission                    hero.handover (a crate across two grounds), content.text,
 *                                                         info.panel (organisation profile),
 *                                                         team.grid, faq.list, cta.banner
 *   /programmes/               Programmes (archive)       collection `programmes`, layout charity-programmes-index
 *   /programmes/<slug>/        Programme                  layout charity-programme (3 seeded)
 *   /stories/                  Stories (archive)          collection `stories`, layout charity-stories-index
 *   /stories/<slug>/           Story                      layout charity-story (3 seeded)
 *   /get-involved/             Get involved               routes.audience (opening), blog.posts (roles), content.steps,
 *                                                         contact.form (volunteer enquiry), cta.banner
 *   /get-involved/roles/       Volunteer roles (archive)  collection `roles`, layout charity-roles-index
 *   /get-involved/roles/<slug>/ Volunteer role            layout charity-role (2 seeded)
 *   /donate/                   Donate                     hero.shelves (the supplies, by programme), content.text,
 *                                                         info.panel, faq.list, cta.banner
 *   /visit/                    Visit                      contact.arrival (a folded map), contact.hours (from the
 *                                                         programmes), cta.banner
 *   /contact/                  Contact                    contact.form (a letterbox with the contacts)
 *
 * Setup the owner still has to do (authoring notes, not public copy): any donation provider link,
 * the two enquiry forms' endpoints, the real address, hours, fees and registration details, and
 * the sample times of the programmes.
 *
 * The collections are declared programmes first because a story names its programme. Entries have fixed IDs
 * (`entryId`, which a kit's batch uses to link to an entry made in it) so the story's reference, the programme links
 * and the Home page's routes can point at the entries. There is no organisation collection: the profile is the
 * Mission page's information panel, with one person on the team grid. No impact numbers, donation amounts, ratings
 * or testimonials appear anywhere, so removing proof leaves nothing to take out.
 */
import type { KitCollection, SiteKit } from '@catalogue/content';
import { collectionLink, kitPage, pageLink, sampleImage, sampleRef, siteKit } from '@catalogue/content-dsl';
import board from '../components/hero.activities/component.json' with { type: 'json' };
import { connectLists } from '../connections';
import { demoDate } from './dates';

type KitEntry = KitCollection['entries'][number];

const NO_LINK = { type: 'none', target: '' };
/** A kit entry with a fixed ID. `entryId` is how one batch makes an entry and links to it; the kit type leaves it out. */
const entry = (entryId: string, e: KitEntry): KitEntry => ({ ...e, entryId }) as KitEntry;
const entryLink = (entryId: string) => ({ type: 'entry', target: entryId });

const PROGRAMME = { garden: 'en_charitygarden', meal: 'en_charitymeal', repair: 'en_charityrepair' } as const;
const STORY = { seeds: 'en_charityseeds', crates: 'en_charitycrates', repairs: 'en_charityrepairs' } as const;

const HALL = 'Millbrook Community Hall\n12 Cedar Lane';
const EMAIL = 'hello@openhands.example';
const PHONE = '+1 555 0134';
/**
 * Only the organisation can confirm costs, access, office hours and checks. Leave them out until setup.
 */
const NOT_SET = '';

/** Visit details shared by programmes and roles. Leave out any that have no value. */
const rows = (...pairs: Array<[string, string]>) => pairs.filter(([, value]) => value).map(([label, value]) => ({ label, value }));

const PROGRAMMES: KitCollection = {
  key: 'programmes',
  settings: {
    name: 'Programmes',
    singularName: 'Programme',
    route: '/programmes/',
    kind: 'structured',
    pages: { detail: true, archive: true },
    description: 'The community programmes of {siteName}: what each is for, who it is for, where and when it runs and how to take part.',
    pageSize: 12,
    // Alphabetical, so a new programme takes its place without anyone reordering.
    archiveSort: { field: 'title', direction: 'asc' },
    taxonomies: {
      categories: { label: 'Categories', terms: { growing: { label: 'Growing' }, eating: { label: 'Eating together' }, repairing: { label: 'Making and mending' } } }
    },
    fields: {
      purpose: { type: 'string', label: 'Purpose', default: '', description: 'One sentence: what the programme is for.' },
      audience: { type: 'string', label: 'Who it is for', default: '', description: 'Shown on the programmes page, and first among the visit details on its own page.' },
      location: { type: 'string', label: 'Location', default: '', description: 'The room and the building. Shown on the programmes page, on its own page and over its directions on Visit.' },
      short: { type: 'string', label: 'Short name', default: '', maxLength: 24, description: 'Two or three words, such as Grow food, for the opening of the front page. Leave empty to keep the programme out of it.' },
      day: {
        type: 'enum',
        label: 'Day',
        default: 'saturday',
        description: 'The day it runs each week. The front page’s opening, the programmes page, the session times on Visit and its own page all show it.',
        options: [
          { value: 'monday', label: 'Mondays' },
          { value: 'tuesday', label: 'Tuesdays' },
          { value: 'wednesday', label: 'Wednesdays' },
          { value: 'thursday', label: 'Thursdays' },
          { value: 'friday', label: 'Fridays' },
          { value: 'saturday', label: 'Saturdays' },
          { value: 'sunday', label: 'Sundays' },
          // The value the session times on Visit read as no weekday to mark.
          { value: 'none', label: 'By arrangement' }
        ]
      },
      time: { type: 'string', label: 'Time', default: 'Ask for times', description: 'When it starts and ends, such as 10:00 to 13:00. Shown wherever the day is. The session times on Visit leave out a programme with none.' },
      directions: { type: 'string', label: 'Finding it', default: '', multiline: true, description: 'Where to go on arrival, shown under the location on Visit. Leave empty to keep it out of the directions.' },
      icon: {
        type: 'enum',
        label: 'Icon',
        default: 'map',
        description: 'Drawn beside the directions on Visit.',
        // A list's icon takes a choice's label, not its value (docs/studio-gaps.md), so each label is the icon's name.
        options: ['map', 'utensils', 'wrench', 'sprout', 'book', 'users', 'house', 'heart'].map((name) => ({ value: name, label: name }))
      },
      participation: {
        type: 'enum',
        label: 'How to take part',
        default: 'drop-in',
        options: [
          { value: 'drop-in', label: 'Drop in' },
          { value: 'register', label: 'Tell us first' },
          { value: 'volunteer', label: 'Volunteer' }
        ]
      },
      participationLabel: { type: 'string', label: 'Action label', default: '', maxLength: 72, description: 'The invitation on the activity board. Leave empty for no button.' },
      participationLink: { type: 'link', label: 'Action link', default: NO_LINK },
      activities: {
        type: 'list',
        label: 'Activities',
        itemLabel: 'Activity',
        titleField: 'text',
        fields: {
          text: { type: 'string', label: 'Activity', default: '' },
          drawing: { type: 'enum', label: 'Drawing', default: 'none', options: board.properties.activities.fields.drawing.options }
        },
        default: []
      },
      practical: {
        type: 'list',
        label: 'Practical information',
        itemLabel: 'Detail',
        titleField: 'label',
        fields: { label: { type: 'string', label: 'Label', default: '' }, value: { type: 'string', label: 'Value', default: '' } },
        default: []
      },
      packing: {
        type: 'list',
        label: 'What to bring',
        description: 'A list visitors can tick off before they leave home. Leave empty if they can come as they are.',
        itemLabel: 'Item',
        titleField: 'title',
        fields: {
          title: { type: 'string', label: 'Item', default: '', maxLength: 140 },
          detail: { type: 'string', label: 'Note', default: '' }
        },
        default: []
      }
    }
  },
  entryLayout: 'charity-programme',
  archiveLayout: 'charity-programmes-index',
  inMenu: true,
  entries: [
    entry(PROGRAMME.garden, {
      title: 'Community garden days',
      slug: 'garden-days',
      terms: { categories: ['growing'] },
      publishedAt: demoDate(-60),
      draft: false,
      excerpt: 'Planting, weeding, composting and a shared break in the community garden. Drop in for as long as you like.',
      featuredImage: sampleRef('charity-garden'),
      body: [
        'Garden days are open sessions in a shared garden. There is always a job that suits the time and energy you have, from sowing seed trays to turning the compost.',
        '**What a session looks like**',
        'Someone from the garden team gives a short welcome and shows where the tools are. People choose a job, work at their own pace and stop for a shared break halfway through.',
        '**Who comes**',
        'Nobody needs to know anything about growing first. Children come with an adult who stays with them.'
      ].join('\n\n'),
      values: {
        purpose: 'Grow vegetables with your neighbours and take home a share of the harvest.',
        audience: 'Neighbours of every age and experience',
        location: 'The garden behind Millbrook Community Hall',
        short: 'Grow food',
        day: 'saturday',
        time: '10:00 to 13:00',
        directions: 'Go round the back of the hall to the vegetable beds. The garden host will show you where we keep the tools.',
        icon: 'sprout',
        participation: 'drop-in',
        participationLabel: 'Ask us a question',
        participationLink: pageLink('contact'),
        activities: [
          { text: 'Sowing and planting', drawing: 'seedling' },
          { text: 'Weeding and watering', drawing: 'water' },
          { text: 'Composting', drawing: 'leaves' },
          { text: 'Sharing out the harvest', drawing: 'carrot' }
        ],
        practical: rows(
          ['How to take part', 'Drop in. No booking is needed.'],
          ['Provided', 'Tools and gloves'],
          ['Cost', NOT_SET],
          ['Access', NOT_SET]
        ),
        packing: [
          { title: 'Outdoor shoes', detail: 'The paths can be muddy after rain.' },
          { title: 'A hat or a rain jacket', detail: 'Dress to be outside.' },
          { title: 'A bag for the walk home', detail: 'Bring one in case there’s a harvest to share.' }
        ]
      }
    }),
    entry(PROGRAMME.meal, {
      title: 'Shared table',
      slug: 'shared-table',
      terms: { categories: ['eating'] },
      publishedAt: demoDate(-61),
      draft: false,
      excerpt: 'A meal cooked and eaten together at one long table. Tell us you are coming so we can plan the cooking.',
      featuredImage: sampleRef('charity-meal'),
      body: [
        'The shared table is a weekly meal at one long table. A small team cooks first, the tables are set, and everyone eats together.',
        '**What a session looks like**',
        'Doors open half an hour before the meal. People sit wherever there is a space, serve themselves from shared dishes and help clear up afterwards if they would like to.',
        '**Who comes**',
        'Some people come on their own, others with a friend. Some come early to cook or set the tables, and are welcome to.'
      ].join('\n\n'),
      values: {
        purpose: 'A regular meal where anyone in the neighbourhood can sit down with others.',
        audience: 'Anyone who would like a meal and company',
        location: 'The main hall, Millbrook Community Hall',
        short: 'Share meals',
        day: 'wednesday',
        time: '12:00 to 14:00',
        directions: 'Come in from Cedar Lane and look for the long table. If you’re early to help cook, ask for the kitchen.',
        icon: 'utensils',
        participation: 'register',
        participationLabel: 'Tell us you are coming',
        participationLink: pageLink('contact'),
        activities: [
          { text: 'Cooking together', drawing: 'pot' },
          { text: 'Setting the tables', drawing: 'plate' },
          { text: 'Eating together', drawing: 'bread' },
          { text: 'Clearing up as a team', drawing: 'bubbles' }
        ],
        practical: rows(
          ['How to take part', 'Tell us you are coming so we can plan the cooking. To help cook, come two hours before the meal.'],
          ['Cost', NOT_SET],
          ['Food information', NOT_SET],
          ['Access', NOT_SET]
        )
      }
    }),
    entry(PROGRAMME.repair, {
      title: 'Repair workshop',
      slug: 'repair-workshop',
      terms: { categories: ['repairing'] },
      publishedAt: demoDate(-62),
      draft: false,
      excerpt: 'Bring a broken household item and mend it beside a volunteer who can show you how.',
      featuredImage: sampleRef('charity-repair'),
      body: [
        'At the repair workshop people bring things that have stopped working and try to mend them with help from volunteers who like fixing things.',
        '**What a session looks like**',
        'A volunteer looks at what you have brought and says honestly whether it is likely to be mendable. You then work on it together, or they guide you while you do it.',
        '**Who comes**',
        'Some people bring a lamp to mend. Others enjoy fixing things and stay to share the skill.'
      ].join('\n\n'),
      values: {
        purpose: 'Keeping household things in use, and passing on the skills to mend them.',
        audience: 'Anyone with something to mend, and anyone who likes fixing things',
        location: 'The workshop room, Millbrook Community Hall',
        short: 'Fix things',
        day: 'thursday',
        time: '18:00 to 20:30',
        directions: 'Bring your item in and ask for the repair team. A volunteer will take a look with you.',
        icon: 'wrench',
        participation: 'drop-in',
        participationLabel: 'Offer to help as a fixer',
        participationLink: { ...pageLink('get-involved'), anchor: 'volunteer-form' },
        activities: [
          { text: 'Looking over what people bring', drawing: 'lens' },
          { text: 'Mending small electrical and household items', drawing: 'plug' },
          { text: 'Mending bicycles and furniture', drawing: 'bicycle' },
          { text: 'Sharing repair skills', drawing: 'speech' }
        ],
        practical: rows(
          ['How to take part', 'Drop in with the item. Some things cannot be mended safely, and we will say so.'],
          ['Cost', NOT_SET],
          ['Access', NOT_SET]
        ),
        packing: [
          { title: 'The item you want to mend', detail: 'If it’s hard to carry, call before you set out.' },
          { title: 'Any loose parts', detail: 'A small box will keep the pieces together.' },
          { title: 'The manual, if you have it', detail: 'A picture or model number can help too.' }
        ]
      }
    })
  ]
};

const STORIES: KitCollection = {
  key: 'stories',
  settings: {
    name: 'Stories',
    singularName: 'Story',
    route: '/stories/',
    kind: 'editorial',
    pages: { detail: true, archive: true },
    description: 'How the programmes of {siteName} work, explained by the people who run them.',
    pageSize: 12,
    archiveSort: { field: 'publishedAt', direction: 'desc' },
    taxonomies: { categories: { label: 'Categories', terms: { behind: { label: 'Behind the scenes' }, process: { label: 'How it works' } } } },
    fields: {
      programme: { type: 'reference', label: 'Programme', collection: 'programmes', default: '' },
      programmeLink: { type: 'link', label: 'Programme page', default: NO_LINK, description: 'Where the “View the programme” button goes.' }
    }
  },
  entryLayout: 'charity-story',
  archiveLayout: 'charity-stories-index',
  inMenu: true,
  entries: [
    entry(STORY.seeds, {
      title: 'Where the garden’s seeds come from',
      slug: 'where-the-seeds-come-from',
      terms: { categories: ['process'] },
      publishedAt: demoDate(-14),
      draft: false,
      authors: [{ credit: 'The garden team' }],
      excerpt: 'Each spring the hall hosts a seed swap. This is how it works and how it feeds the garden days.',
      featuredImage: sampleRef('charity-seeds'),
      body: [
        'Most of the seeds we sow at the garden days are not bought. They arrive in small envelopes at the spring seed swap, which the garden team runs in the hall.',
        '## How the swap works',
        'People bring spare seeds, in envelopes with the plant’s name and the year written on them. Others take what they would like to grow. Nobody keeps score of who brought what.',
        '## What happens to what is left',
        'The garden team sorts the envelopes that are left over, checks what is still good to sow and keeps it for the garden days. Anything that is not good is composted.',
        '## Take part',
        'You can bring seeds to any garden day, or come to the swap. The garden days page says when the next sessions run.'
      ].join('\n\n'),
      values: { programme: PROGRAMME.garden, programmeLink: entryLink(PROGRAMME.garden) }
    }),
    entry(STORY.crates, {
      title: 'From garden bed to table: how the crates move',
      slug: 'from-garden-bed-to-table',
      terms: { categories: ['behind'] },
      publishedAt: demoDate(-47),
      draft: false,
      authors: [{ credit: 'The shared table team' }],
      excerpt: 'Vegetables picked at garden days can end up in the cooking pot at the shared table.',
      featuredImage: sampleRef('charity-hands'),
      body: [
        'On a garden day, whatever is ready to pick is picked, washed and put into wooden crates. That is where the route to the shared table begins.',
        '## From the garden to the hall',
        'The crates are carried across to the hall and set out on a folding table. The kitchen team looks through what has arrived and plans the next meal around it, adding what else is needed.',
        '## What this means for the meal',
        'The menu is decided by what there is. That can change from week to week, so the shared table does not publish menus in advance.',
        '## Take part',
        'If you would like to help carry, wash or cook, tell us. The shared table page has the details.'
      ].join('\n\n'),
      values: { programme: PROGRAMME.meal, programmeLink: entryLink(PROGRAMME.meal) }
    }),
    entry(STORY.repairs, {
      title: 'How the repair workshop decides what to fix',
      slug: 'how-we-decide-what-to-fix',
      terms: { categories: ['process'] },
      publishedAt: demoDate(-90),
      draft: false,
      authors: [{ credit: 'The repair workshop volunteers' }],
      excerpt: 'Not everything can be mended, and some things should not be. How a volunteer decides, and what they say when the answer is no.',
      featuredImage: sampleRef('charity-bench'),
      body: [
        'Every session starts the same way. A volunteer looks at what you have brought, asks what it did before it stopped, and decides whether to try.',
        '## Three questions',
        'Is it safe to open? Can the part that failed be reached and replaced? Would the mend last? If the answer to any of them is no, the volunteer says so and explains why.',
        '## When the answer is no',
        'We would rather tell you than send you home with something half-mended. Where we can, we say what the next step might be, such as a manufacturer’s repair service or a safe way to dispose of it.',
        '## Take part',
        'Come along with something to mend, or offer to help as a fixer. The repair workshop page has the details.'
      ].join('\n\n'),
      values: { programme: PROGRAMME.repair, programmeLink: entryLink(PROGRAMME.repair) }
    })
  ]
};

const ROLES: KitCollection = {
  key: 'roles',
  settings: {
    name: 'Volunteer roles',
    singularName: 'Role',
    route: '/get-involved/roles/',
    kind: 'structured',
    pages: { detail: true, archive: true },
    description: 'Volunteer roles at {siteName}: what each involves, how much time it asks and how to offer.',
    pageSize: 12,
    archiveSort: { field: 'title', direction: 'asc' },
    taxonomies: { categories: { label: 'Categories', terms: { outdoors: { label: 'Outdoors' }, workshop: { label: 'Workshop' } } } },
    fields: {
      commitment: { type: 'string', label: 'Time asked', default: '', maxLength: 120 },
      tasks: { type: 'richtext', label: 'What the role involves', default: [] },
      practical: {
        type: 'list',
        label: 'Practical information',
        itemLabel: 'Detail',
        titleField: 'label',
        fields: { label: { type: 'string', label: 'Label', default: '' }, value: { type: 'string', label: 'Value', default: '' } },
        default: []
      }
    }
  },
  entryLayout: 'charity-role',
  archiveLayout: 'charity-roles-index',
  entries: [
    entry('en_charityrolehost', {
      title: 'Garden day host',
      slug: 'garden-day-host',
      terms: { categories: ['outdoors'] },
      publishedAt: demoDate(-30),
      draft: false,
      excerpt: 'Welcome people to garden days, hand out tools and keep the break table going.',
      featuredImage: sampleRef('charity-hands'),
      body: 'A host is the first person someone meets at a garden day. You do not need to know about gardening. You do need to be happy to say hello, explain how the day works and point people to a job.',
      values: {
        commitment: 'One Saturday morning a month, 09:30 to 13:30',
        tasks: ['- Greet people and explain how the day works', '- Hand out the tools and put them away again', '- Keep the break table going', '- Pass on anything that needs the coordinator’s attention'],
        practical: rows(
          ['Where', 'At the community garden days. Their page says where to meet.'],
          ['What helps', 'Being friendly and organised. Gardening knowledge is not needed.'],
          ['Support', 'A welcome conversation, then your first session alongside an experienced host.'],
          ['Checks and references', NOT_SET]
        )
      }
    }),
    entry('en_charityrolefixer', {
      title: 'Repair workshop fixer',
      slug: 'repair-workshop-fixer',
      terms: { categories: ['workshop'] },
      publishedAt: demoDate(-31),
      draft: false,
      excerpt: 'Mend small household items beside the people who bring them, and show them how.',
      featuredImage: sampleRef('charity-bench'),
      body: 'Fixers look at what people bring, say honestly whether it can be mended and then mend it or guide the owner through doing it. You can be good at one kind of repair. You do not need to cover everything.',
      values: {
        commitment: 'One Thursday evening a month, 17:30 to 21:00',
        tasks: ['- Look over what people bring and say what is likely to be mendable', '- Mend it, or guide the owner while they do it', '- Say so when something cannot be mended safely', '- Keep the tools and spare parts tidy'],
        practical: rows(
          ['Where', 'At the repair workshop. Its page says where to meet.'],
          ['What helps', 'Skill in at least one kind of repair, and patience in explaining it.'],
          ['Support', 'A welcome conversation, then your first session alongside an experienced fixer.'],
          ['Checks and references', NOT_SET]
        )
      }
    })
  ]
};

/** Questions the volunteer and contact forms share: a name and a way to reach the person. */
const WHO = [
  { label: 'Your name', name: 'name', type: 'text', required: true, placeholder: '' },
  { label: 'Email address', name: 'email', type: 'email', required: true, placeholder: '' }
];

export const CHARITY_KIT: SiteKit = siteKit(
  {
    id: 'charity',
    name: 'Open Hands Initiative',
    description:
      'A community charity with a garden, a shared table and a repair workshop. Three picture bands lead to the weekly programmes. Visitors can find the hall, read volunteer stories, compare shifts on a clock and ask about helping or giving.',
    siteTypes: ['community'],
    tags: ['charity', 'nonprofit', 'volunteering', 'donations', 'community garden', 'food sharing', 'repair cafe', 'stories'],
    sampleSiteName: 'Open Hands Initiative',
    siteDescription: '{siteName} runs community garden days, a shared table and a repair workshop, and welcomes volunteers and donations.',
    pages: [
      kitPage({ key: 'home', title: 'Home', route: '/', description: '{siteName}: community garden days, a shared table and a repair workshop, run by neighbours.' }, (b) => [
        connectLists(b, b.place('hero.bands', {
          eyebrow: 'Community charity',
          heading: 'Join your neighbours at Millbrook Community Hall',
          primaryLabel: 'See the programmes',
          primaryLink: collectionLink('programmes'),
          secondaryLabel: '',
          secondaryLink: NO_LINK,
          bands: [
            { title: 'Grow food', day: 'Saturdays', time: '10:00 to 13:00', image: sampleImage('charity-garden'), link: entryLink(PROGRAMME.garden) },
            { title: 'Share meals', day: 'Wednesdays', time: '12:00 to 14:00', image: sampleImage('charity-meal'), link: entryLink(PROGRAMME.meal) },
            { title: 'Fix things', day: 'Thursdays', time: '18:00 to 20:30', image: sampleImage('charity-repair'), link: entryLink(PROGRAMME.repair) }
          ]
        }), {
          // In the collection's own order, which an owner sets by hand.
          bands: { query: { collectionId: 'programmes', where: [{ field: 'field.short', op: 'exists' }], limit: 5 }, fields: { title: 'field.short', day: 'field.day', time: 'field.time', image: 'featuredImage', link: 'entryLink' } }
        }),
        b.place(
          'routes.audience',
          {
            eyebrow: 'Programmes',
            heading: 'This week at the hall',
            lead: 'Three programmes, every week. Pick the one that sounds like you.',
            items: [
              {
                audience: 'For anyone who wants a meal',
                title: 'Shared table',
                day: 'Wednesdays',
                schedule: '12:00 to 14:00',
                joining: 'Email or call to say you are coming',
                description: 'A midweek meal at one long table in the hall. Telling us first means there is enough to go round.',
                link: entryLink(PROGRAMME.meal)
              },
              {
                audience: 'For people with something to mend',
                title: 'Repair workshop',
                day: 'Thursdays',
                schedule: '18:00 to 20:30',
                joining: 'Drop in with your item',
                description: 'Mend a broken household item beside a volunteer who can show you how.',
                link: entryLink(PROGRAMME.repair)
              },
              {
                audience: 'For people who like being outside',
                title: 'Community garden days',
                day: 'Saturdays',
                schedule: '10:00 to 13:00',
                joining: 'Drop in, no booking',
                description: 'Plant, weed and compost in the shared garden behind the hall. Tools are provided.',
                link: entryLink(PROGRAMME.garden)
              }
            ]
          },
          { anchor: 'weekly-programme', variant: { tone: 'muted', layout: 'week' } }
        ),
        b.place(
          'blog.featured',
          { eyebrow: 'From the programmes', heading: 'How the work gets done', collection: '@collection:stories', entry: STORY.crates, moreLabel: 'Read the story' },
          {
            variant: { layout: 'image-left', tone: 'inverse' },
            overrides: { card: { base: { 'var:pictureShare': 7 } } }
          }
        ),
        b.place(
          'routes.audience',
          {
            eyebrow: 'Ways to take part',
            heading: 'Help run it, or help pay for it',
            lead: 'Volunteers run every programme. Nobody needs to be an expert first.',
            items: [
              {
                audience: 'Give some time',
                title: 'Volunteer',
                schedule: 'One session a month, 3½ to 4 hours',
                joining: 'A short conversation first',
                description: 'Host a garden day or help fix things at the workshop, beside someone who has done it before.',
                linkLabel: 'See the roles',
                link: collectionLink('roles')
              },
              {
                audience: 'Give money',
                title: 'Donate',
                description: 'Gifts pay for tools, seeds, ingredients, repair parts and the hire of the hall.',
                linkLabel: 'How to give',
                link: pageLink('donate')
              }
            ]
          },
          { variant: { layout: 'rows' } }
        ),
        b.place(
          'info.panel',
          {
            eyebrow: 'Visit us',
            heading: 'Getting to the hall',
            lead: 'We meet in the hall and the garden behind it. Write or call if you have a question about access.',
            items: [
              { label: 'Where', value: HALL, link: NO_LINK },
              { label: 'Email', value: EMAIL, link: { type: 'email', target: EMAIL } },
              { label: 'Phone', value: PHONE, link: { type: 'tel', target: '+15550134' } },
              { label: 'Getting in', value: NOT_SET, link: NO_LINK }
            ],
            actionLabel: 'Plan your visit',
            actionLink: pageLink('visit')
          },
          { variant: { tone: 'muted', layout: 'beside' } }
        ),
        b.place(
          'cta.banner',
          {
            eyebrow: 'Get involved',
            heading: 'Try a volunteer session',
            lead: 'Say which programme you would like to help with. Your first session is always beside someone who has done it before.',
            primaryLabel: 'Offer to volunteer',
            primaryLink: { ...pageLink('get-involved'), anchor: 'volunteer-form' },
            secondaryLabel: '',
            secondaryLink: NO_LINK
          },
          { variant: { layout: 'default', tone: 'inverse' } }
        )
      ]),
      kitPage({ key: 'mission', title: 'Mission', route: '/mission/', description: 'What {siteName} is for, how it works and who is behind it.' }, (b) => [
        b.place('hero.handover', {
          eyebrow: 'Mission',
          heading: 'Neighbours',
          headingEnd: 'helping neighbours',
          image: sampleImage('charity-hands'),
          lead: 'Three open programmes. This is what they are for, and how we decide what to do.',
          facts: [
            { label: 'Open to', value: 'Anyone who lives or works nearby' },
            { label: 'Run by', value: 'Volunteers and a small coordinating group' }
          ]
        }),
        b.place('content.text', {
          eyebrow: 'What we do',
          heading: 'Useful things, done together',
          body: [
            'Our programmes share one idea: small, regular, practical things done together make a neighbourhood easier to live in.',
            'A garden gives people somewhere to grow food and spend time outside. A shared meal gives people a reason to sit down together. A repair workshop keeps things working and passes on a skill.',
            'All three are run by volunteers and open to anyone.'
          ]
        }),
        b.place(
          'info.panel',
          {
            eyebrow: 'Organisation profile',
            heading: 'Who we are',
            lead: 'The facts a donor or a new volunteer might want to check.',
            items: [
              { label: 'Name', value: '{siteName}', link: NO_LINK },
              { label: 'What we do', value: 'Community garden days, a shared table and a repair workshop', link: NO_LINK },
              { label: 'Where we work', value: HALL, link: pageLink('visit') },
              { label: 'Registration', value: NOT_SET, link: NO_LINK },
              { label: 'Reports', value: NOT_SET, link: NO_LINK },
              { label: 'Contact', value: EMAIL, link: { type: 'email', target: EMAIL } }
            ],
            actionLabel: 'Contact the team',
            actionLink: pageLink('contact')
          },
          { variant: { tone: 'muted', layout: 'beside' } }
        ),
        b.place('team.grid', {
          eyebrow: 'The team',
          heading: 'Who to talk to first',
          lead: '',
          people: [
            {
              portrait: sampleImage('charity-portrait'),
              name: 'Mara Ellison',
              role: 'Volunteer coordinator',
              bio: 'Welcomes new volunteers, keeps the rota and is the first person to talk to about getting involved.',
              link: NO_LINK
            }
          ]
        }),
        b.place(
          'faq.list',
          {
            eyebrow: 'Questions',
            heading: 'How we work',
            lead: '',
            items: [
              { question: 'Do I need to sign up before I come?', answer: 'For the shared table, please call or email so we can cook enough. Each programme’s page says how to take part.' },
              { question: 'Can children come?', answer: 'Children can join garden days with an adult who stays with them. Ask us about bringing children to the meal or the workshop.' },
              { question: 'How is the work paid for?', answer: 'Volunteers give their time. Donations cover the hire of the hall, tools for the garden and workshop, and ingredients for the meal.' },
              { question: 'Can a school or group help?', answer: 'Yes. Write to us with what your group could offer and a coordinator will reply.' }
            ]
          },
          { variant: { tone: 'muted' } }
        ),
        b.place(
          'cta.banner',
          { eyebrow: '', heading: 'See how it runs', lead: 'Come to a programme, or read how each one works.', primaryLabel: 'Read the stories', primaryLink: collectionLink('stories'), secondaryLabel: '' },
          { variant: { layout: 'band' } }
        )
      ]),
      kitPage({ key: 'get-involved', title: 'Get involved', route: '/get-involved/', description: 'Volunteer with {siteName}, come to a programme or give.' }, (b) => [
        b.place(
          'routes.audience',
          {
            eyebrow: 'Get involved',
            heading: 'Dig, cook or mend',
            headingLevel: 'h1',
            lead: 'Try one session to see how it feels. If you’d like a regular shift, we have roles in the garden and the workshop.',
            items: [
              { audience: '', title: 'Dig', description: 'Sow, weed and pick beside people who know the beds. Tools and gloves are there.', image: sampleImage('charity-planting'), linkLabel: 'Garden days', link: entryLink(PROGRAMME.garden) },
              { audience: '', title: 'Cook', description: 'Cook what the garden sends over, then sit down to eat it together. Tell us you are coming.', image: sampleImage('charity-hero'), linkLabel: 'Shared table', link: entryLink(PROGRAMME.meal) },
              { audience: '', title: 'Mend', description: 'Fix lamps, toasters and chairs beside the people who bring them in.', image: sampleImage('charity-repair'), linkLabel: 'Repair workshop', link: entryLink(PROGRAMME.repair) }
            ]
          },
          { variant: { tone: 'opening', layout: 'pictures' } }
        ),
        b.place(
          'blog.posts',
          { eyebrow: 'Volunteer roles', heading: 'Give a regular morning or evening', lead: 'Two roles keep the programmes running. Each says what it involves and how much time it asks.', collection: '@collection:roles', count: 4, columns: '2', showDate: false, showAuthor: false, showExcerpt: true, showCategories: true },
          { variant: { tone: 'muted', layout: 'grid' } }
        ),
        b.place('content.steps', {
          eyebrow: 'How volunteering starts',
          heading: 'Three steps, no pressure',
          lead: 'Talk it over with us before you decide.',
          steps: [
            { icon: 'mail', drawing: 'letter', title: 'Tell us what you could offer', description: 'Write to us by email or with the form below. A line or two is plenty.' },
            { icon: 'message-circle', drawing: 'talk', title: 'Have a short conversation', description: 'The volunteer coordinator gets in touch to talk about the roles and answer questions.' },
            { icon: 'users', drawing: 'cans', title: 'Try a session beside someone', description: 'Your first session is alongside an experienced volunteer, so you can see if it suits you.' }
          ],
          actionLabel: '',
          actionLink: NO_LINK
        }, { variant: { layout: 'drawn' } }),
        b.place(
          'contact.form',
          {
            eyebrow: 'Volunteer enquiry',
            heading: 'Offer to volunteer',
            lead: 'Tell us which role interests you and when you are usually free.',
            contacts: [
              { label: 'Or email', value: EMAIL, link: { type: 'email', target: EMAIL } },
              { label: 'Or call', value: PHONE, link: { type: 'tel', target: '+15550134' } }
            ],
            fields: [
              ...WHO,
              {
                label: 'Role you are interested in',
                name: 'role',
                type: 'select',
                required: true,
                options: ['Garden day host', 'Repair workshop fixer', 'Something else or not sure yet'].map((label, i) => ({ id: `role-${i + 1}`, label, value: label }))
              },
              { label: 'When are you usually free?', name: 'availability', type: 'textarea', required: false, placeholder: '', hint: 'For example, weekday evenings or Saturday mornings.' }
            ],
            endpoint: '',
            accessKey: '',
            formName: 'volunteer',
            submitLabel: 'Send my offer',
            privacyNotice: ['The volunteer team uses your contact details and availability to find a session that suits you.'],
            nextStep: 'We’ll email you to talk about the role before we agree a first session.'
          },
          { anchor: 'volunteer-form', variant: { tone: 'muted', layout: 'board' } }
        ),
        b.place(
          'cta.banner',
          {
            eyebrow: '',
            heading: 'Prefer to give money than time?',
            lead: 'The Donate page explains how giving works.',
            primaryLabel: 'How to give',
            primaryLink: pageLink('donate'),
            secondaryLabel: ''
          },
          { variant: { layout: 'band' } }
        )
      ]),
      kitPage({ key: 'donate', title: 'Donate', route: '/donate/', description: 'How to give to {siteName}, and what donations pay for.' }, (b) => [
        b.place('hero.shelves', {
          eyebrow: '',
          heading: 'Help pay for what the programmes use',
          lead: 'Volunteers give their time. Your money buys the things they run out of.',
          actionLabel: 'Ask about giving',
          actionLink: pageLink('contact'),
          shelves: [
            { title: 'In the garden', description: 'Seeds, compost and tools', drawing: 'garden' },
            { title: 'At the table', description: 'Ingredients and kitchen supplies', drawing: 'kitchen' },
            { title: 'In the workshop', description: 'Tools and spare parts', drawing: 'workshop' }
          ]
        }),
        b.place('content.text', {
          eyebrow: '',
          heading: 'It keeps the hall open too',
          body: [
            'A bag of compost or a box of screws is easy to spot. The rent is harder to see. It pays for the kitchen where we cook and the room where neighbours bring their repairs.'
          ]
        }),
        b.place(
          'info.panel',
          {
            eyebrow: 'Ways to give',
            heading: 'How giving works here',
            lead: '',
            items: [
              { label: 'How to give', value: 'Write or call, and we will tell you how to give and what your gift will pay for.', link: NO_LINK },
              { label: 'Other ways', value: NOT_SET, link: NO_LINK },
              { label: 'Receipts', value: 'Let us know if you need a receipt when you get in touch.', link: NO_LINK },
              { label: 'Questions', value: EMAIL, link: { type: 'email', target: EMAIL } }
            ],
            actionLabel: 'Ask about giving',
            actionLink: pageLink('contact')
          },
          { variant: { tone: 'muted', layout: 'beside' } }
        ),
        b.place('faq.list', {
          eyebrow: 'Questions',
          heading: 'Before you give',
          lead: '',
          items: [
            { question: 'Can I choose what my donation pays for?', answer: 'Ask us when you give, and we will tell you whether a gift can be set aside for one programme.' },
            { question: 'Is there a minimum?', answer: 'Write or call, and we will explain the ways to give and any amounts that apply.' },
            { question: 'Can I give time instead?', answer: 'Yes. The Get involved page lists the volunteer roles and how volunteering starts.' }
          ]
        }),
        b.place(
          'cta.banner',
          { eyebrow: '', heading: 'Give some time instead', lead: 'The volunteer roles page says what each role involves and how much time it asks.', primaryLabel: 'See the roles', primaryLink: collectionLink('roles'), secondaryLabel: '' },
          { variant: { layout: 'band' } }
        )
      ]),
      kitPage({ key: 'visit', title: 'Visit', route: '/visit/', description: 'Find Millbrook Community Hall, check session times and see which door to use for each programme.' }, (b) => [
        connectLists(b, b.place('contact.arrival', {
          eyebrow: 'Visit us',
          heading: 'Finding the hall',
          headingLevel: 'h1',
          lead: 'Here’s where to meet us for each programme.',
          venue: 'Millbrook Community Hall',
          address: '12 Cedar Lane',
          items: [
            { icon: 'utensils', title: 'The main hall, Millbrook Community Hall', detail: 'Come in from Cedar Lane and look for the long table. If you’re early to help cook, ask for the kitchen.', linkLabel: 'Shared table', link: entryLink(PROGRAMME.meal) },
            { icon: 'wrench', title: 'The workshop room, Millbrook Community Hall', detail: 'Bring your item in and ask for the repair team. A volunteer will take a look with you.', linkLabel: 'Repair workshop', link: entryLink(PROGRAMME.repair) },
            { icon: 'sprout', title: 'The garden behind Millbrook Community Hall', detail: 'Go round the back of the hall to the vegetable beds. The garden host will show you where we keep the tools.', linkLabel: 'Community garden days', link: entryLink(PROGRAMME.garden) }
          ]
        }, { variant: { size: 'page' } }), {
          items: { query: { collectionId: 'programmes', where: [{ field: 'field.directions', op: 'exists' }], sort: [{ field: 'title', direction: 'desc' }] }, fields: { icon: 'field.icon', title: 'field.location', detail: 'field.directions', linkLabel: 'title', link: 'entryLink' } }
        }),
        connectLists(b, b.place('contact.hours', {
          eyebrow: 'Programmes',
          heading: 'When to come',
          lead: 'Each programme’s page says how to take part. If you’re coming to the shared table, let us know so we can set you a place.',
          signTitle: 'Days and times',
          items: [
            { day: 'Wednesdays', weekday: 'wednesday', hours: '12:00 to 14:00', note: 'Shared table' },
            { day: 'Thursdays', weekday: 'thursday', hours: '18:00 to 20:30', note: 'Repair workshop' },
            { day: 'Saturdays', weekday: 'saturday', hours: '10:00 to 13:00', note: 'Community garden days' }
          ],
          actionLabel: 'Tell us you’re coming',
          actionLink: pageLink('contact')
        }, { anchor: 'session-times', variant: { tone: 'muted', layout: 'beside' } }), {
          // A list can't be sorted by weekday: this order gives the week's as the kit has it.
          items: { query: { collectionId: 'programmes', sort: [{ field: 'title', direction: 'desc' }] }, fields: { day: 'field.day', weekday: 'field.day', hours: 'field.time', note: 'title' } }
        }),
        b.place('cta.banner', {
          eyebrow: 'Access',
          heading: 'Need a hand finding your way in?',
          lead: 'Tell us which session you’re coming to and what would help.',
          primaryLabel: `Call ${PHONE}`,
          primaryLink: { type: 'tel', target: '+15550134' },
          secondaryLabel: 'Email the team',
          secondaryLink: { type: 'email', target: EMAIL }
        }, { variant: { layout: 'band' } })
      ]),
      kitPage({ key: 'contact', title: 'Contact', route: '/contact/', description: 'Email or call {siteName} to ask about visiting, volunteering or giving.' }, (b) => [
        b.place('contact.form', {
          eyebrow: 'Contact',
          heading: 'Write, call or come by',
          headingLevel: 'h1',
          lead: 'A question about a programme, an offer to help or a message for the team. We reply by email.',
          contacts: [
            { label: 'Email', value: EMAIL, link: { type: 'email', target: EMAIL } },
            { label: 'Phone', value: PHONE, link: { type: 'tel', target: '+15550134' } },
            { label: 'Address', value: HALL, link: pageLink('visit') },
            { label: 'Visiting', value: 'Weekly session times', link: { ...pageLink('visit'), anchor: 'session-times' } }
          ],
          fields: [
            ...WHO,
            {
              label: 'What is it about?',
              name: 'topic',
              type: 'select',
              required: true,
              options: ['Visiting a programme', 'Volunteering', 'Giving', 'Something else'].map((label, i) => ({ id: `topic-${i + 1}`, label, value: label }))
            },
            { label: 'Message', name: 'message', type: 'textarea', required: true, placeholder: '' }
          ],
          endpoint: '',
          accessKey: '',
          formName: 'contact',
          submitLabel: 'Send message',
          privacyNotice: ['We use your name and email to answer your question. Please leave out bank or card details.'],
          nextStep: 'Someone from the team will be in touch by email.'
        }, { variant: { tone: 'opening', layout: 'letterbox' } })
      ])
    ],
    collections: [PROGRAMMES, STORIES, ROLES]
  },
  {
    header: (b) => [
      b.place('shell.header', {
        siteName: '{siteName}',
        links: [
          { label: 'Mission', link: pageLink('mission'), sub: false },
          { label: 'Programmes', link: collectionLink('programmes'), sub: false },
          { label: 'Visit', link: pageLink('visit'), sub: false },
          { label: 'Stories', link: collectionLink('stories'), sub: false },
          { label: 'Donate', link: pageLink('donate'), sub: false },
          { label: 'Contact', link: pageLink('contact'), sub: false }
        ],
        ctaLabel: 'Get involved',
        ctaLink: pageLink('get-involved'),
        noticeTag: 'This week',
        notice: 'Shared meal. Tell us you’re coming.',
        noticeLabel: 'All times',
        noticeLink: { ...pageLink('visit'), anchor: 'session-times' }
      })
    ],
    footer: (b) => [
      b.place('shell.footer', {
        siteName: '{siteName}',
        tagline: 'Practical help, shared between neighbours.',
        contactHeading: 'Contact and location',
        contact: [
          { term: 'Where', label: 'Millbrook Community Hall, 12 Cedar Lane', link: pageLink('visit') },
          { term: 'Sessions', label: 'Days and times', link: { ...pageLink('visit'), anchor: 'session-times' } },
          { term: 'Phone', label: PHONE, link: { type: 'tel', target: '+15550134' } },
          { term: 'Email', label: EMAIL, link: { type: 'email', target: EMAIL } }
        ],
        linksHeading: 'Explore',
        links2Heading: 'Take part',
        links: [
          { label: 'Mission', link: pageLink('mission'), column: '1' },
          { label: 'Programmes', link: collectionLink('programmes'), column: '1' },
          { label: 'Visit', link: pageLink('visit'), column: '1' },
          { label: 'Stories', link: collectionLink('stories'), column: '1' },
          { label: 'Get involved', link: pageLink('get-involved'), column: '2' },
          { label: 'Volunteer roles', link: collectionLink('roles'), column: '2' },
          { label: 'Donate', link: pageLink('donate'), column: '2' },
          { label: 'Contact', link: pageLink('contact'), column: '2' }
        ],
        copyright: '© {year} {siteName}.'
      }, { variant: { drawing: 'tools' } })
    ]
  }
);
