# Solway — brief

Solway is the theme for care, wellbeing and appointment-led businesses: independent therapists, physiotherapy and
dental practices, yoga and Pilates studios, personal trainers and hair salons. It helps a visitor understand a service,
get comfortable with the people providing it, and take one clear next step. Human, calm, capable, welcoming; never a
spa, never a medical portal.

Source: the supplied specification (working name "Haven"; the real name is Solway, id `solway`), pre-approved by the
author for gates A1 (brief), A2 (foundations) and B (showcase and kits). Where the spec and the repository's source
disagree the source wins; where it names a font Studio does not bundle, its stated fallback is used.

## Audience and mood

- **Visitors:** someone choosing a person or a place to trust with their body, teeth, hair or worries, often on a
  phone, often a little anxious, sometimes older, sometimes in a hurry. They want to know who they will meet, what the
  first visit involves, what it costs, where it is and how to ask.
- **Site owners:** sole practitioners and small practices who are not designers, and do not want to look like a clinic
  template or a spa.
- **Mood:** conversational and capable. Quiet surfaces, a human scale, plain words. A serif voice that is warm without
  being literary, practical information that is easy to find and never buried under atmosphere.

## The protected signature

Each kit's Home opens on **one sentence only that practice would say**, set large on one coloured ground with the drawing
or picture it speaks of: a dentist's raised hand, a physiotherapist's "Show me how you get up.", a hairdresser's "How
much off?". Who the practice is, a short explanation and the first step share that screen, so the sentence never displaces
them. Inner pages carry the same idea on. After the opening, pages are paced the same way: **a person or a service to
choose → the practical details → one appointment action**, with moderate headings and approachable portraits.

A sentence that would suit another practice, or a picture that only decorates it, is not an opening. Nor does one kit
borrow another's: the trainer and the studio share `hero.sentence`, never its layout.

The structural moves, by family (each a way of arranging familiar structures, not novelty):

| Family | Move |
| --- | --- |
| `hero` | Nine openings of one idea each: `hero.between` (a sentence between two faces in profile), `hero.quiet` (one of those faces), `hero.movement` (one movement in three drawings), `hero.watching` (two people and a question), `hero.harder` (three everyday things), `hero.hand` and `hero.hands` (a raised hand, or two), `hero.sentence` (an object beside the sentence, or a figure lying between its halves) and `hero.looks` (four pieces of work, each with its price). `hero.split` is the general opening, used by the page layouts and patterns: words, a picture and the practical facts in nine layouts, the facts on the **visit card** (a sheet of paper that crosses the picture's edge), as a ruled list, plain lines, heavy type, a caption or a ruled line. With no picture they stand beside the words. |
| `intro` | The general inner-page opening, for pages with no drawing of their own: a full-width band of the opening colour with a page title and one orienting sentence. A practical page gives two to four at-a-glance facts and its next step, on a small visit card that hangs from the band's foot or plainly in a line under the sentence; with no facts the next step is a text link. It takes a picture, in six layouts: words first, picture first, split, centred, headline and plate; each kit keeps to one or two. A page can also open on the thing it is for: a person's profile, a gallery, the contact details or the form on a visit card (their `h1` and the opening tone). |
| `features` | The **service guide**: each service says what it is, who it suits, how long it takes and its format, with plain line icons and no tinted tiles. Arrangements differ by kit: a list read across (title, words, practical details), two across naming the practitioner, a heading pinned beside its panels, pictured panels three across. The alternating variant gives each way to meet a photograph with its details on a visit card crossing it. Two kits choose by drawing instead: `features.places` goes down a spine by where it hurts (physiotherapy), and `features.locks` draws three appointments as locks of hair (salon). |
| `content` | `visit`: the **first visit**, told the practice's own way in six layouts: sheet (physiotherapy), phrase (therapist), aloud (dental), mat (yoga), questions (trainer) and mirror (salon); `steps`: numbered stages for anything else in order, set out like an itinerary: numbered stages on a hairline timeline, each with a short "when" ("Before you come", "On the day") and a "Good to know" note in a small tinted cell; where there is room the notes stand in their own column beside the stages, so reading down it is the list of what to prepare, and across the page's width the whens take a column of times before the line (an Across layout sets three or four short stages side by side, notes on one line at the foot); `media`: text beside a framed 3:2 picture; `schedule`: the **timetable**, as a seven-day grid that becomes a day-by-day list on a phone, a board, or class by class for choosing one to book; one level (beginners') can be marked with a tint. One-idea sections carry a Home's opening inside: `signal` and `pause` (dental), `letter` (therapist), `rest` (yoga), `growing` and `progress` (trainer). |
| `team` | The **practitioner**: a 4:5 portrait, name and role, a short biography, then what they see people for, their days and a named link. A person without a portrait starts with the name, never an empty frame. One person alone (the profile) repeats the opening's arrangement: a large portrait with the visit card crossing onto it. Teams vary by practice: cards (dental), a compact roster read across (physiotherapy), open portraits hung at different heights (salon), or round portraits with centred words (yoga). |
| `block.facts` | The **practical facts panel**: location, session format, duration, contact, each a line icon with a text label; absent fields omit cleanly. |
| `pricing` | The **fees / service menu**: dotted-leader rows with unit and qualifier kept beside the price (never separated on a phone); class passes as plain panels, not a SaaS plan table. Where length is what is paid for, fees are drawn to it (`pricing.walk`, `pricing.visits`), and a ten-class pass class by class (`pricing.pass`). |
| `faq` | A heading rail beside a hairline list, native disclosure. |
| `cta` | The **closing invitation**, one action and the real alternative (call, email), closed the practice's own way: a quiet line (therapist), a strip (physiotherapy), a large phone number (dental), a question (trainer) or the centred panel (yoga). The default is a panel of the opening colour with the visit card hanging below its foot (salon). |
| `contact` | Methods as a hairline list with line icons; hours on the visit card over a picture of the place; a one-column enquiry form with labels above, honest pending/error/success, never a pretend booking. Until a form is connected, its phone number and email lead at heading size and the reason follows in small type. On a phone a booking page shows its way to ask on the first screen: `contact.details` and `intro.page` can show their button there only. |
| `media` | A quiet gallery on one ratio with descriptive captions. |
| `shell` | A calm opaque header with a readable telephone route and one action, which hangs from the top of the page as a small visit card. Its links sit beside the name, in the middle, beside the action or on a row of their own, and its ground is the page's or the opening's. The footer is a dark practice directory: hours, place, contact, pages. |

## Materials

- **Faces:** Lora 500 for headings and figures, Source Sans 3 for reading (18px/1.65) and labels. Looks change the
  display face or weight: Source Serif 4, light Lora, heavy Source Sans. Eyebrows are sentence case in the label colour.
- **Colour:** the opening ground (`color.opening`, with its own text, supporting text and label colours) is the theme's
  large area of colour: the first screen, inner-page bands, step markers and closing panels. The rest of the page
  rests on a light ground and its soft tint. In Solway default: sage `#d1e0c9`, ivory, deep green. Every pair is in
  `contrast.ts`.
- **Shape:** 14 to 20px panels and pictures, 10px buttons, never pills. The visit card is the one raised object: paper,
  a fine edge and a soft layered shadow (`color.card`, `border.card`, `shadow.card`, `space.card-inset`).
- **Layout:** 1160px content, sections 96 to 112px on a desktop.
- **Motion:** quiet. A short (about 200ms) lift-in, off in reduced motion; no autoplay, no animated portraits.
- **Imagery:** natural window light, ordinary people of varied ages and bodies in believable rooms, a gently desaturated
  sage/warm-neutral grade; 4:5 portraits, 3:2 spaces and sessions, 1:1 small team entries. No stock-photo smiles, no
  tools-of-the-trade close-ups, no before/after comparisons. Drawings are flat shapes in the look's own colours, drawn in
  the component. Openings also use two cut-out pictures: a kettlebell of groceries and someone lying down.
- **Voice:** welcoming, specific, factual. "What to expect at your first appointment", "Find a class that suits your
  experience". No outcome promises, no scarcity, no clinical assessment.

## Research (Ask Google, December 2026) and what was adopted or rejected

Adopted:

- Above the fold: who the service is for, where and one named action. → the title, the explanation and the button under
  each opening's sentence, and the single header action. The therapist's opening also holds the portrait, and the dental
  practice's the address, access and length of a first visit.
- One primary action repeated, a tap-to-call secondary on mobile, a sticky header action rather than competing
  buttons. → the header has one action; `contact.details` carries the call link.
- First-visit predictability as its own section (steps, what to bring, duration, parking). → `content.visit`, in
  every kit.
- Fees stated openly (session lengths, cancellation, units and qualifiers). → `pricing.menu` rows keep the qualifier
  with the price; fees and practical pages exist for the therapist and physio kits.
- Minimal enquiry forms: name, contact method, format preference, optional message; a plain note not to send medical
  history through the form; a stated reply window only if the owner supplies one. → the enquiry forms.
- Practitioner profiles as the most visited page, with role, focus and approach; scope per clinician. → the
  practitioner collections and layouts.
- Timetables: single-day or day-grouped lists on a phone, no horizontal scrolling, level/duration visible, plain-text
  hours that survive a failed embed, sticky booking action. → the timetable.
- Service menu fields in a fixed order (name, duration, "from" price, one line), 4–6 categories, accordions on a phone.
  → the salon menu.
- Warm off-white canvases, desaturated sage/clay/sand, near-black text, one restrained accent; serif headings over a
  clean sans; rounded (not arched) frames; restrained entrance motion. → the whole token set.
- WCAG 2.2 AA: 24px minimum targets (44px on touch), focus not obscured by sticky bars, reflow at 320px, no
  `display:none` on table headers (day lists use headings and lists, not a collapsed table).

Rejected:

- Autoplay video or carousels as the introduction; heavy scroll animation; arched/organic blob frames (no evidence
  for them in this sector and they read as "spa"); gold script faces; a "Welcome to…" hero.
- Real-time slot pickers, patient portals and live capacity: those belong to a provider, not the theme.
- Review scores, before/after galleries and "transformation" proof: nothing is fabricated; proof areas are optional and
  empty states are designed.

## Design-trends package (supplied December 2026) — classification

Input to decisions; the spec and the one-way overlap contract win where they conflict.

| Recommendation | Class | What it became |
|---|---|---|
| Clinical competence plus human warmth (3.1) | Adopt | Clear Clinic puts practical facts first on very clear surfaces; Warm Studio and Track Day carry livelier photography; the same booking and service hierarchy in each. No pale text, no medical symbols, no cross/lozenge marks |
| One authored human detail, e.g. illustration (3.2) | Adopt | The drawings the openings and their inner pages are built on: faces, hands, figures, a spine, locks of hair. They come with their components, so a kit needs no picture for them |
| Organise by the visitor's service journey (3.3) | Adopt | Homes follow what is offered, then who, then how to start; detail pages carry scope, format, practitioner, practical arrangements, owner-supplied fees and one next step. Solo practices get no mega-menu (header stays 4-5 links) |
| Make the first visit less ambiguous (3.4) | Adopt | `content.visit` in every kit; all details are the fictional business's own, no advice copied |
| Service standards through useful detail (3.5) | Adopt | Consistent practical-facts module and service descriptions; promotions are optional and absent from the seeds; no hygiene, certification or efficacy claims |
| Honest appointment handoff (3.6) | Adopt | Action labels match the real destination ("Book an appointment" only where a provider destination exists, else "Request an appointment"/"Send an enquiry"); contact route stays on the page if a provider fails; timetables are informational, no capacity indicators; forms never claim success when unconnected |
| Reassurance through readability and control (3.7) | Adopt | Moderate headings after the opening, 18px body, visible focus, no scroll reveals or autoplay, timetables and menus become readable lists on phones, price/location/hours are in the page, never behind chat |
| Cross-theme: specificity, staged information, meaning-led colour roles, detail pages (3.1, 3.3, 3.4, 3.6) | Adopt | Collection detail layouts (service, practitioner) get the same attention as Home |
| Cross-theme: expressive type, bold motion | Type in the openings only; reject motion | One sentence is set large at the top of a Home and some inner pages; every heading after it stays moderate and content stays still |

Overlap check (trend brief section 6), applied in review captures: first screen (one sentence and its drawing on one coloured ground, not Foundation's editorial marketing hero), a service detail, and a menu/timetable. Solway must stay identifiable with photos removed and colours neutralised.

## Differentiation (Solway owns these)

| Against | Solway's move | Rejected if |
| --- | --- | --- |
| Foundation | Lora with an 18px Source Sans 3 body; a large sage ground with sentence-case eyebrows; squared 10px buttons not pills; an opening sentence only that practice would say, with the drawing it speaks of; explicit first-visit and appointment information | the default home is Foundation's warm-green serif business site with portraits swapped in |
| Bramwell (Ledger) | Practitioner introductions and personal guidance lead; softer geometry; slow conversational rhythm | it relies on executive team grids, abstract expertise statements and rigid advisory tables |
| Mullion (Gallery) | Service explained beside photography; portraits subordinate to understandable care information | above the fold is mainly a photographic portfolio with caption-sized labels |
| Rondo (Studio) | One large sentence in the opening, about the visitor; then moderate headings, predictable rhythm and quiet interaction, including for trainers and salons | fitness or beauty kits carry giant type past the opening, or adopt sticker graphics or stepped agency layouts |

## Looks

Seven looks, each a complete site of its own: the theme's own (Solway default) and six style variations. Six are each the look of one kit; Charcoal Room is a spare.

| Look | Opening | Headings | Edges |
| --- | --- | --- | --- |
| Solway default (the theme's own) | pale sage | Lora 500 | 20px, soft card |
| Morning Light | full marigold | firm Source Serif 4 | 14px, cream card |
| Clear Clinic | clear aqua under a white header | Source Serif 4 | 8px, finely edged card |
| First Light | lilac | large light Lora | 28px, floating card |
| Track Day | flamingo pink, wine-dark type | heaviest Source Sans 3 | 6px, pictures cut on a slant |
| Charcoal Room | charcoal | heavy Source Sans 3 | 4px, square card |
| Warm Studio | burnt sienna | light Lora | 24px, apricot-white card |

## Kits and routes

Each sitemap item is either a static kit page or a collection route, never both. Collection entries are drafts-off
(`draft: false`), reference collections are declared before their consumers. IDs 33–38 in the planning CSV map to the
kit ids below.

| CSV | Kit id | Business | Look and opening | Static pages | Collections (route) |
| --- | --- | --- | --- | --- | --- |
| 33 | `solway-therapist` | Willow Counselling | Solway default; `hero.between`, "Say as much or as little as you like." | Home `/`, First call `/first-call/`, Approach `/approach/`, About `/about/`, Fees and practical information `/fees/`, Contact `/contact/` | Areas of support `/support/` (4, archive + detail) |
| 34 | `solway-physiotherapist` | Move Well Practice | Morning Light; `hero.movement`, "Show me how you get up.", links by the action | Home `/`, About `/about/`, First appointment `/first-appointment/`, Fees `/fees/`, FAQs `/faqs/`, Location and booking `/location/` | Practitioners `/team/` (3), Services `/services/` (5, references practitioners); data-only Fees (4, feeds Home and `/fees/`) |
| 35 | `solway-dental` | Parkside Dental | Clear Clinic; `hero.hand`, "Raise a hand, and we stop." | Home `/`, New patients `/new-patients/`, Fees `/fees/`, FAQs `/faqs/`, Location and booking `/location/` | Treatments `/treatments/` (6), Team `/team/` (3) |
| 36 | `solway-yoga-pilates` | Open Form Studio | First Light; `hero.sentence` lying down, on dark plum, "Resting counts as joining in.", links in the middle | Home `/`, Timetable `/timetable/`, Pricing `/pricing/`, About `/about/`, FAQs `/faqs/`, Contact `/contact/`, Book `/book/` | Classes `/classes/` (5), Instructors `/instructors/` (3); data-only Sessions (8, feeds both timetables) and Passes (3) |
| 37 | `solway-personal-trainer` | Steady Strength | Track Day; `hero.sentence` beside an object, "Strong enough for the shopping." | Home `/`, Coaching `/coaching/`, About `/about/`, Example plan `/example-plan/`, Where we train `/where-we-train/`, FAQs `/faqs/`, Contact `/contact/` | Programmes `/programmes/` (4) |
| 38 | `solway-salon` | Kindred Salon | Warm Studio; `hero.looks`, "How much off?", links by the action | Home `/`, Services and prices `/services/`, First visit `/first-visit/`, Gallery `/gallery/`, Location and hours `/location/`, Book `/book/` | Stylists `/team/` (3), Chair notes `/notes/` (3); data-only Service menu (10, feeds Home and `/services/`) |

Each kit's inner pages carry its Home's idea on:

- **Therapist:** About and Fees open on one of the two faces; About ends on a letter to someone who doesn't know what to say.
- **Physiotherapist:** First appointment asks "Can you show me?", Practitioners "What has got harder?"; Fees and each service
  draw a visit to its length.
- **Dental:** New patients opens on two raised hands and has the count that stops; each treatment repeats the hand, with
  what is left to the patient.
- **Yoga and Pilates:** each class rests a line of reassurance on a line that lies flat; Pricing draws the ten-class pass.
- **Trainer:** About answers "Strong enough for what?" in lines that grow; each programme shows its week as a set.
- **Salon:** Book asks the questions a stylist would, then follows the visit to the mirror.

The other inner pages open with `intro.page` or on the thing they are for. Collection index and entry pages have a layout
for each practice (`collections/README.md`).

Where a kit needs a data source the theme's components can render (a timetable's sessions, a service menu's prices),
the kit's own report records how it is held. Each home follows the order in the spec; the first three sections must
hold up beside a well-designed current site in that industry.

## Sample media

Original, fictional, AI-generated pictures declared CC0-1.0, registered in `media/` with a licence notice
(`media/NOTICE.md`). Kits work without them (image fields empty, designed empty states).

## Progress

- Gate A1 (brief): approved by the supplied specification.
- Gate A2 (foundations): approved by the supplied specification; sheet drawn at `npm run foundations -- --theme solway`.
- Gate B (showcase and kits): approved by the supplied specification.
- Components (86): 62 redesigned from the contract and 24 of Solway's own. Additive
  contract changes are in each `component.json`; `features.grid` and `content.steps` gained `showIcons` (default off)
  because Studio refuses an empty icon in placed list items.
- Media: 65 original fictional CC0 pictures (portraits 4:5, places 3:2, salon gallery 1:1, two cut-outs), checked one by one.
- Content: 18 page layouts, 13 patterns, 6 variations (and the theme's own look), 20 collection layouts, assistant guidance and 23 executable examples.
- Kits: all six built with explicit route plans (table above); each kit's file says which figures it holds once and which it repeats.
- Trends package classified above.
- Owner edits, 2026-12-21 (#296, after the first visit's own in #327): each layout offers only the width controls it reads;
  two visits are drawn to scale from hours as well as minutes; a form that can't send yet still says what to leave out of
  a message; Move Well Practice's fees and Kindred Salon's menu are each one collection, listed on Home and on their own
  page; the Markdown copies follow what each section shows and hides, every fee list and timetable among them.
  Every section is reviewed for Make it my own: 20 offered, 36 kept in code, mostly for what they draw or work out.
- Still open: the physiotherapist's booking form comes last on a long page, and Rehabilitation shows the reception, not a person.
