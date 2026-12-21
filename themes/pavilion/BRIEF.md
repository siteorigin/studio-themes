# Pavilion — brief

Pavilion is the theme for organisations that run things people come to: charities, community and faith groups, tutors
and coaches, preschools and daycares, small conferences and forums. Its signature: **a page opens on a thing from the
place itself**, drawn or photographed large (a stage, a supply cupboard, a ring of chairs, an exercise book), with when,
where and what it takes beside it. Each kit's footer shows its place after everyone has gone home. Joined boards, whose
cells stand edge against edge inside one outline, carry the practical information further down.

## Audience

A visitor may be a prospective parent, a learner, a volunteer, a donor, a neighbour, a first-time attendee or a
conference delegate. They arrive on a phone, usually with one question: what is this, is it for me, when and where, and
what do I do next. The owner is a small organisation with no designer, with real programmes, dates, people and a
handful of external destinations (a donation page, a registration provider, a scheduler).

Pavilion shows information and routes. It does not run member administration, learning delivery, child records,
donations or ticketing: those are connected services when configured, never something the template pretends to do.

## Mood

Warm, direct and confident: a well-run hall on a busy Saturday. Warmth comes from people, colour and plain language,
never from confetti, mascots or bounce. Colour is used in whole cells and whole grounds, and each holds real
information. A preschool page is spacious, a conference programme is compact.

## Materials

- **Faces.** Nunito Sans for headings (760 in the theme's own look, sentence case, slightly tight) over Source Sans 3
  for reading at 18 px. The display size runs 36 to 64 px, a page title 34 to 56, a section title to 44. An opening made
  of words or dates goes well past that: the tutor's headline, the charity's bands, the conference's dates. Labels are
  15 to 16 px in sentence case. Learning sets headings in Plus Jakarta Sans, and Quiet in Source Sans 3.
- **Colour.** The theme's own look: mist `#e6efec`, white cells, ink `#12303f`, marine `#175576`, deep navy `#0e2f40`,
  and lime `#d3ec6a` for dates, marks and one ground at a time. Text on it takes `color.on-accent`. The opening, its
  board, the strip of detail cells, the header and the closing band each have tokens of their own (`color.opening`,
  `color.board`, `color.strip`, `color.header`, `color.closing` and their inks), so a look can colour whole areas of the
  first screen and every pair is checked in `contrast.ts`. A component reads them with a core fallback, so it draws in
  full on another theme's site.
- **Shape.** 14 px outer corners on a board (`radius.board`), hairlines between its cells, 8 px buttons, no shadows but
  an open menu's. Pictures fill their cell to the edge.
- **Rhythm.** Up to 80 px between sections, 20 to 48 px inside a board.
- **Motion.** Sections lift in once at the standard pace; after that, colour and underline feedback only.
- **Imagery.** Documentary photographs from inside the group: people doing the thing the page is about. The preschool
  kit uses gouache illustration of its rooms. Objects that carry a page are drawn in the look's own colours. All
  original, fictional and CC0 (`media/NOTICE.md`), with no words in the picture. Every component works with no picture.
- **Voice.** Plain, concrete, sentence case. A button says what happens. Where, when and what it takes stay beside it.

## The strong moves

1. **One object to a page.** A conference session is its slide, a speaker a badge, a volunteer role a clock showing its
   hours, a group its chairs seen from above, the age groups an acorn, a sapling and an oak. The object holds the page's
   real information; it is never decoration beside it, and no two kits share one. On a phone it stays large.
2. **The board** (`hero.split`): nine layouts of the same cells, from the title beside the picture to a picture over one
   band. A smaller size opens an inner page.
3. **Dates set large.** A date or a day is among the largest things on its page. It appears only when it is real; an
   empty day hides it.
4. **Open ground between boards.** Route rows, questions and a featured story stand on the section's own ground, so a
   page never becomes a run of white boxes.

### Moves by family

- `shell`: the header stands on its look's own ground with the name large; from laptops up its links are full-height
  cells on hairlines and the action is a filled cell that closes the bar at the page's edge; its notice is optional and
  carries one dated line. The footer leads with the name and the contact facts, open on its ground, the page lists
  beside them, and a drawing along its foot: boots, stacked chairs, passes, tools or books.
- `hero`, `intro`: fourteen openings of one object each (listed below); `hero.split` is the board; `intro.page` opens an
  inner page on the same ground with a large title.
- `routes.audience`: Panel (cells side by side), Rows (open ruled rows beside the heading), Week (a board led by a brand
  cell, each row led by its day; with five or more rows the brand cell runs across the top), Pictures (a tall photograph
  to each route), Things to pick up (a drawn object to each). Each follows its own width, so in a column of another
  section it reads as it does on a phone. `routes.doors` is a door to each gathering, two of them
  a morning and an evening; `routes.growing` stands age groups on one line, from an acorn to an oak.
- `info.panel`: Beside is a board of the title cell and the ruled facts; Stacked is the list alone under its heading.
- `content`: `content.steps` stands a drawing to each step on one line of ground, or is a staircase of joined cells, a
  rail beside the heading, or large words; `content.schedule` heads each day with a brand bar, joins days side by side,
  or is a picture book of one day; `content.worked` works a question down squared paper, `content.story` tells one
  person's story and `content.wall` hangs steps along a wall; `content.media` sets a large picture beside open copy.
- `blog`: cards with the picture to their edges, date rows with a chip, and a featured story with no box.
- `features`: cells in one board, pictures to the edge.
- `cta`: a board of the copy and its action; a closing band in the look's closing colour (charity, conference); an
  answer in the exercise book (tutor), open doors (community) or a free coat peg (preschool). A kit keeps its own.
- **Page opening** (a tone of `content.steps`, `content.schedule`, `faq.list`, `team.grid`, `routes.audience`,
  `blog.posts`, `contact.details` and `contact.form`): the section that is the point of a page opens it, on the look's
  opening ground with the page's title. A page of questions opens on the questions, a day on the day.
- `contact.form`: the ways to reach someone are ruled beside the form, so a form with no service still has an
  alternative. It can also be a joined board, a page of the exercise book, a pass on a lanyard or a note through a
  letterbox. One quiet line says when it is not connected.
- `testimonials`: the featured words fill the head of one joined board. `logos`: a joined strip, one cell to a name.
  `site.search`: one large bar, the box and its button joined.
- `team.grid`: a portrait grid, a row behind one long table with name cards, or frames on a toy shelf among the toys.
- `faq`, `contact`, `pricing`, `data`, `tabs`, `media`, `site`, `block`, `shop`: hairlines and white cells on the
  same tokens. `stats`, `testimonials` and `logos` make no claim until the owner supplies one.

## How Pavilion differs

- **Foundation.** Serif editorial, hairlines and open space, pill buttons, green. Pavilion is sans, drawn
  objects and whole bands of colour, and puts dates, routes and practical facts on the first screen.
- **Studio (Rondo).** Expressive scale and graphic asymmetry. Pavilion sets type very large only where the words
  or the date are the point of the page, its grid is stable, and a date or access detail is never overpowered by
  decoration.
- **Haven (Solway).** Practitioner-led reassurance and appointments. Pavilion is organisation, programme and group
  led, with several routes and shared information; swapping "treatment" for "programme" would still leave Haven's
  page, so Pavilion's pages are organised by routes and ruled panels, not by a person and a booking.
- **Journal (Octavo).** Masthead, topics and long reading. Pavilion's feeds are programmes, dates and places; news is a
  secondary strip, and no first screen is led by article cards.

Research (Ask Google, December 2026) that shaped the choices, and what was adopted or rejected:

| Finding | Decision |
| --- | --- |
| Charity sites: plain mission statement and next action within three seconds; direct-to-form donation links; real documentary imagery; WCAG 2.2 AA and visible focus; reduced motion | Adopted: concrete hero statement, one primary action, donation as a link to the provider, orange 2 px focus, no autoplay. Rejected: impact counters, donation amount pickers without a real provider. |
| Conference sites: date, place and registration in the first view; type-led heroes; agenda by time and track; single-column chronological schedule on phones; speakers linked to their sessions | Adopted: the dates as the largest thing in the opening, agenda grouped by day with track and room labels, speaker and session relations through collection references. Rejected: multi-track time matrix on phones, starred itineraries, countdowns. |
| Childcare sites: age groups, daily rhythm, admissions steps and a visit action above all else; warm neutrals with sage, ochre and terracotta rather than primary colours; real or illustrative rooms | Adopted: Learning variation (cream, teal action, warm yellow cue), gouache-style scenes, typical-day sequence, "Arrange a visit". Rejected: published ratios, inspection ratings and places (owner-supplied). |
| Community and faith sites: "Plan your visit" above the fold, literal navigation (Visit, About, Events, Groups, Give), list-style events rather than empty monthly grids, separate leaders from content | Adopted: newcomer information near the top, event date rows, group pages. Rejected: sliders, building-first photography, a calendar grid. |
| Tutors: subjects and levels routed up front, a named educator, diagnostic first lesson, formats stated, no guarantees, an enquiry form that qualifies the learner | Adopted: programme routes by level, teaching approach steps, delivery formats, a form asking subject, level and format only. Rejected: results claims, review stars. |
| Event lists: dates inline with spelled-out months and "to" for ranges, `<time datetime>`, past events separated, one clear date per event | Adopted: one large date on an event's page, small chips beside inline text in lists, past dates in muted ink. |
| Typography: humanist sans headings with slightly tight tracking; body 18 px at 1.6 to 1.65 | Adopted: Nunito Sans over Source Sans 3. Plus Jakarta Sans only in the Learning look. |
| Imagery: consistent grade, fixed aspect ratios, 8 to 12 px corners, typography-first fallbacks when pictures are missing | Adopted throughout. |
| Audience routing: task-based labels with verbs, two to four blocks stacked on phones, no mega-menus | Adopted as `routes.audience`; headers stay at five to seven items. |

## Trend research (December 2026 package) classified

Input from the supplied design-trends package (`COM-01` to `COM-07` and the cross-theme signals). The specification and
the one-way overlap contract win where they conflict. Evidence is cases, live examples and official guidance, not market
prevalence, and no outcome claim is used as a reason.

| Recommendation | Class | What Pavilion does |
| --- | --- | --- |
| Distinct routes for distinct reasons to visit (COM-01, COM-02) | Adopt | `routes.audience` on every kit's home; labels are plain destinations (For families, Volunteer); a solo tutor routes by level, not by persona. |
| A small modular vocabulary: date labels, programme tags, framed image areas (COM-03) | Adopt | The date cell or chip and the category label carry information; no decorative patch or badge, no per-card colour. |
| Accessibility and content simplification as design; a concise "Before you start" block (COM-01, COM-07) | Adopt | `info.panel` on the charity, community and tutor Home pages and on age-group and role pages; other entry pages carry the same facts in their own openings: who it is for, format, place, when, cost, what to bring; empty rows hide. |
| Programme and schedule information as the main content (COM-05) | Adopt | Programme cards carry audience, format, place and date in the feed excerpt; detail pages expand to participation steps; news stays a secondary strip. Available places stay owner-supplied or absent. |
| Reliable event structure: session and speaker relations, compact agenda and phone list mode, day, time zone, track, room not by colour alone (COM-06) | Adopt | Sessions and speakers are collections with references; the agenda is a ruled day list with the time first; track and room are text labels. Date refresh plan in `kits/dates.ts`. |
| Design the whole mobile participation path (COM-04) | Adopt | Header primary action per kit (Get involved, Plan your visit, Ask about lessons, Arrange a visit, Register); detail pages keep the facts beside the action; no unconnected amount selector or payment form; forms say honestly when not connected. |
| Dignity and verifiable detail; no invented evidence (COM-01, COM-02) | Adopt | No impact numbers, logos, testimonials or ratings; each kit is complete without proof; sample pictures are fictional, described as illustrative. |
| Three density modes (welcome, browsing, practical detail) | Adopt | Spacious home intros, compact ruled lists for browsing, panels for practical detail. |
| Expressive illustration or highlight variations for preschool and conference | Experiment | The preschool kit uses gouache-style illustration and the Learning variation; the conference kit is the Civic look with its two dates as the largest thing on the page. Drawn objects carry pages in every kit. |
| Oversized display type, scene-based motion, animated identity | Reject for this theme | Studio's territory; words or a date are very large only where they are the point of the page, and nothing moves on its own. |
| Disclosure for secondary detail only | Already satisfied | FAQ accordions only; fees, hours, venue and routes are always visible. |
| Payment wallets, recurring giving, account, LMS, membership, live availability | Defer | Provider features: kits link to a setup state, never imitate the provider. |
| Real impact evidence, accessibility conformance badges | Defer | Owner-supplied only. |

## Own components

- `routes.audience`, `routes.doors`, `routes.growing`, `info.panel`, `content.worked`, `content.story`, `content.wall`.
- Openings: `hero.activities`, `hero.bands`, `hero.circle`, `hero.clock`, `hero.credential`, `hero.footprints`,
  `hero.handover`, `hero.marked`, `hero.mobile`, `hero.notice`, `hero.passes`, `hero.shelves`, `hero.slide`,
  `hero.stage`.

Programme cards, date rows and session rows are layouts of the collection feeds (`blog.posts`, `blog.featured`); the
agenda is `content.schedule`.

## Looks

The tokens are the theme's own look, and four variations stand beside it. Each changes the opening's ground, the board's
cells, the header, the closing band, the heading voice and the corners. Every look maps every token any other sets.

| Look | Ground of the first screen | Board and date | Headings and shape |
| --- | --- | --- | --- |
| The theme's own | mist, white header | white title, marine details, lime date | Nunito Sans 760, 14 px |
| `gather` | cream, with a brick band under a wide photograph | cream title, brick details, apricot date, pill buttons | Nunito Sans 640, larger, 26 px |
| `quiet` | lavender, header and opening | white ruled list, indigo action | Source Sans 3 650, 4 px |
| `learning` | golden yellow, header and opening | cream title, deep teal details and action | Plus Jakarta Sans 720, 28 px |
| `civic` | deep civic blue, header and opening | lime date and action, white details | Nunito Sans 860, compact, 8 px |

## Kits

Each kit ships in a look of its own, with an opening composed for its purpose.

| Kit | Name | Look | Opening | Collections |
| --- | --- | --- | --- | --- |
| `charity` | Open Hands Initiative | the theme's own | Grow food, Share meals and Fix things as three full-width bands, each with its day, time and picture | programmes, stories, volunteer roles |
| `community-faith` | Cedar Community | `gather` | neighbours singing round a piano from edge to edge, the title and Sunday's time and place in one brick band under them | gatherings, events, groups, contacts, faqs |
| `tutor-coach` | Clear Path Learning | `quiet` | "I can't do fractions" on squared paper, with "yet" written in and a sum corrected | programmes, faqs |
| `preschool-daycare` | Little Oaks Early Learning | `learning` | painted blocks, a train and a knitted elephant across the top, the title, ages, groups and visits under them | age groups, team, routine, faqs |
| `conference` | Common Ground Forum | `civic` | the two dates as giant numbers on a stage, one being painted and one pushed upright, then the programme | sessions, speakers, faqs |

Past its Home each kit stays in its own place:

- **Charity:** a crate changing hands (Mission), Dig, Cook and Mend (Get involved), a supply cupboard (Donate), the hall
  door with a letterbox (Contact), a board of drawn jobs (programmes), a clock (roles).
- **Cedar Community:** a morning and an evening door (Gatherings), four things to pick up (Get involved), a calendar
  notice (an event), a circle of chairs (a group or gathering); About and Contact on photographs at the page's edge.
- **Clear Path:** squared paper and corrections: a worked question (Approach), a programme's own question,
  a bent pencil (FAQs), a page of the exercise book (Contact).
- **Little Oaks:** a hanging mobile (Learning and care), a picture book (Typical day), a toy shelf (Team), boot prints
  (Admissions), an acorn to an oak (Age groups).
- **Common Ground:** slides (sessions), a long table (speakers), a badge (a speaker), passes (Register, Contact), the
  hall (Venue).

Keep the tutor's corrections, the preschool's painted world, the team portraits, the typical day and the conference's
dates. Avoid a small label above a heading that needs none, a conventional form under an original opening, big step
numbers, panels of labels and values where the opening already says it, and one closing band for every kit.

**One place for each fact.** An owner who moves an event changes its entry, and every connected list follows: a
session's start (a date and time in Day, which `content.schedule` splits), a programme's `location`, `day`, `time` and
`directions` (Home's opening bands and Visit's directions and session times included), a role's `commitment`, a
gathering's `schedule`, an age group's `ageRange`. An entry's summary, text and practical rows leave its own times and
place to those fields. A page's own copy can't follow an entry (docs/studio-gaps.md), so weekly times are typed on
Home alone: Charity's week, on purpose, so its routes keep their own words and destinations there, and Community's
opening, with its address, and week. Charity's headline, its panel on finding the hall and Visit's map name the hall
itself. Its opening leaves out a programme with no short name, Visit's times one with no time and Visit's directions
one with no directions. A connected list keeps the example rows it was made with: disconnected, Preschool's age groups
go back to those, with their first ages.

Route plans are in each kit file's header comment. Demo dates anchor in `kits/dates.ts`; refresh them before a release.
