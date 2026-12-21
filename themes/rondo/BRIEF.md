# Rondo: brief

Rondo is the expressive, graphic theme: **large contemporary sans-serif type, deliberately stepped composition, solid colour fields and case-study storytelling**, for organisations whose customers buy judgement, taste and creative execution (branding and digital agencies, independent designers, film studios, event planners). The type and the composition must still say "Rondo" when every picture is replaced.

Traceability: this brief is the theme-level design intent from the supplied specification (working name "Studio", renamed Rondo, id `rondo`), recorded here. Gates A1 (brief), A2 (foundations) and B (showcase) were pre-authorised by that specification; they are recorded under Progress as approved by it.

## Audience

Small creative practices and the people who commission them. Visitors are deciding, in a few seconds, whether the practice has a point of view and whether the work is the right kind. The site has to show the work and the thinking, then make asking easy.

## Mood

Confident, graphic and exact. The drama is scale, one made thing and flat colour running off the page; everything around it stays plain. Moods from DESIGN.md §2: **Editorial** (display type, asymmetric openings) crossed with **Precision** (ruled lists, square corners); no Soft, no Material.

## The signature: one made thing, and a stair

A Home opens on one very large thing the trade makes, cut off by the screen or standing at its foot, with a large statement beside it, over it or on the same flat ground: a client's mark on a paper bag, a campaign's pear, a printed book, a film still, a dress seen from overhead. It is never a general picture of people at work. The stair carries on inside the pages: pictures beside text stand on a low step of the field colour, the stages of a process descend a drawn stair (a tread and a riser each), portraits alternate their height, and the stepped closing invitation is a full-width field with its first step cut from the corner, standing directly on the footer. The footer carries the site's name as large as the page allows, except where it runs as film credits.

What must survive in greyscale: the scale of the heading, the outline of the made thing, the drawn stair and the name at the foot.

1. **One step per look.** `space.step` sets how far a step drops: 24px in Mono, 72px in Warm.
2. **Fields run off the page.** A field touches at least one edge of the window; it is never a floating card. What stands on it keeps the page's columns.
3. **Small words are words.** Labels above headings are set in the display face, in sentence case, with no mark before them and no capitals. An item's number, where the order matters, is the same face.
4. **Ruled lists, not card grids.** Services, process, questions, contact and indexes are rows under a strong rule (`space.rule`).

## Materials

- **Faces.** Space Grotesk for display and headings (400 to 700 by look), DM Sans at 18px for text and controls, JetBrains Mono for code alone. Warm brings Fraunces, in its italic, for its headings: the one look that is not a sans. Statements are balanced so a short line never ends on one word.
- **Colour.** Each look is one ground, one field and one accent. The field is flat and large; the accent is small and never text on paper. No gradients, no blobs.
- **Surfaces and shape.** Square: 0 on panels, pictures and fields, 2px on buttons and inputs. Separation by space, then a rule, then a solid field; shadows are almost absent.
- **Motion.** 160-240ms colour and offset changes, and two moves with a meaning: the round picture turning into place as the page opens (`hero.turn`) and the focus passing from person to person as the page scrolls (`team.focus`); everything readable first; reduced motion removes movement, and neither section depends on it.
- **Imagery.** Finished work and real situations in strong light, never a planning table or a desk seen from above: a mark on the bag it was made for, a lit wheelhouse, a first dance. A client's mark is one drawing on every object. Every section works with no picture at all.
- **Voice.** Plain, specific, a wink at most. No growth promises, no awards, no client logos, no invented figures.

## The looks

Each is its own site, set entirely by tokens (`variations/index.ts`): ground, opening, header, footer, field, the action on it, step, rule weight, section spacing, and the size, weight and tracking of every heading.

| Look | Ground and field | Type | Rhythm |
| --- | --- | --- | --- |
| Rondo (base) | Bone paper `#F6F2E9`, violet field `#5222CA`, lime mark | Space Grotesk 500 | 48px step, 2px rules |
| `signal` | Violet header and opening, white type, lime action, pale lilac pages | Space Grotesk 550, tall and open | 60px step, 2px rules, the deepest climb into a picture |
| `volt` | Lime header, opening field and closing, black ink, cobalt bands, white pages | Space Grotesk 700, the largest | 32px step, 4px rules, the shallowest climb |
| `mono` | Black page, white ink, stone field, no colour but the pictures' | Space Grotesk 650, compact | 24px step, hairlines, the closest spacing |
| `proof` | White page, vermilion field, black bands | Space Grotesk 400, calmer sizes | 64px step, hairlines, the most air |
| `warm` | Rose page, emerald field and bands, a coral mark | Fraunces italic | 72px step, hairlines |

## Structural move by family

| Family | Move |
| --- | --- |
| `shell` | Opaque paper header: wordmark in display type, links in DM Sans 600 from half way along the bar with a heavy bar at its foot under the current page, the action a solid block filling the corner; its colours are the look's own (`color.header`); the phone menu opens from a solid block in the corner as a full-screen paper panel of large numbered links with the action kept at its foot. Footer: contact and links hung from a strong rule, and the site name set as large as the foot allows; or film credits down one centre line (`credits`), or a ribbon tied across the foot (`ribbon`). |
| `hero` | Four openings fill the first screen, each with one large picture. `hero.marks`: artwork climbing like a stair to a picture beside it or standing as the last step (`standing`). `hero.cutout`: a statement across a solid ground, over a cut-out standing at its foot. `hero.fold`: one print off the page, its edge folded over as a blade of the field. `hero.turn`: a round picture larger than its place. `hero.split`: the stair, with the picture on either side, hung above the statement (`cover`) or standing down the page's edge (`column`), or whole beside one panel of words (`advert`). Flooded (`brand`), the copy stands on a block of the dark ground and the picture drops out of the colour. `hero.centered`: a type-only statement (despite the ID, start-aligned); on the solid field its ask stands on a dark block at the foot. `hero.screenshot`: the work-first hero: a heading over one wide picture on the field, or (`full`) the picture edge to edge with the page stepping up into it. |
| `intro` | Seven openings, so a site's inner pages need not open alike: the title over a stepped lead, the title in a block of the field that runs off the page (`block`), beside a picture down the page's edge (`side`), over a full picture (`cover`), under one (`above`), title and lead in halves (`split`), and a name or one sentence centred over a wide picture, with an upright crop for phones (`named`). |
| `features` | `features.grid`: the services statement: ruled rows (index, display title, description, arrow), large type alone (`large`) or descending blocks (`stair`). `features.bento`: solid colour fields of different sizes, the featured one violet. `features.alternating`: pictures that step left and right with an index tile overlapping, all of one shape or each of its own (`mixed`); or `plates`, a specimen book: a large number in the margin, the words, and the picture on a sheet of the field running off the page. |
| `content` | Stepped splits; steps as a drawn stair, each stage a tread lower than the last, with a picture on it where the owner has one (on a phone, half the width with its title at the foot, sides changing); text in a rail beside the heading; schedule as a ruled timetable. |
| `stats` | Display-size figures under one 2px opening rule, separated by space (hairlines between rows on phones); labels small. Empty items are hidden. |
| `testimonials`, `team`, `logos` | Quotes set in display type (never stars); team portraits on one ratio with every second item stepped down, or one held picture whose focus moves (`team.focus`, from pictures taken from the same spot); logos as ruled names, static. |
| `pricing` | Ruled columns, price in display type, no shadow, the featured plan on an ink field only when the author marks one. `pricing.tiers`: packages as the tiers of a cake, names and prices always in view, each opening on what it includes. |
| `faq`, `data` | A start rail with the heading beside rows with display-size questions; tables under a 2px ink rule, which on a phone scroll or, where the owner chooses, read one row under another. |
| `blog` | The selected-work grid, opened by a heavy rule: each tile its index (the first on the accent tile), labels and arrow on one line, its display title and premise, then its 4:3 cover, the covers alone stepping down a row at a time on alternate sides and a short last row composed rather than left with a hole, the featured entry large, `alternating` as wide spreads (the picture eight columns, its words four, sides changing, a bar of the field colour stepping off its foot), and the `text` layout as a numbered, ruled project index with no thumbnails. On a phone the first cover keeps the full width and the others stand beside their titles. |
| `media` | A poster with a labelled square play action and a credits strip; galleries on mixed ratios with small captions; pictures cut edge to edge, each beside a time and a line (`media.sequence`); one shot with its other crops ruled on it (`media.frames`); a series changing in one fixed frame (`media.variants`). |
| `cta` | A full-width solid field with its first step cut from the top corner, standing on the footer; the same field with no step (`band`); a block of it in the page's end half (`block`); a rule and large words on the page's ground (`line`); a picture beside the field (`picture`); a wide picture seen whole with the field climbing a step into its foot (`still`); a compact band whose end is the action, a solid block (`strip`); or a letter's close, the action itself at display size on the field (`letter`). Display-size heading and one action. |
| `contact` | Ruled list of methods with the email set large; a form with square, strong-edged fields and labels above, arranged as a sheet, a panel on the field, form first or the direct routes first, or as the trade would ask: one question beside a picture (`brief`), a job ticket with a stub (`ticket`), required answers marked large (`marks`), an invitation to fill in (`invitation`). Not connected to a service, it says so in a quiet line under its buttons. |
| `layout`, `block`, `shop` | Same square, ruled, token-driven language, kept compact for columns and slots. |

## How Rondo differs from the others (checked against `docs/THEMES.md`)

- **Foundation:** serif display, pill buttons, calm editorial whitespace, bento with soft radii. Rondo: sans display at twice the scale, square corners, stepped columns and solid colour fields.
- **Bramwell, Mullion (planned siblings):** Rondo does not use aligned corporate evidence panels, and does not open on photographs of people at work with quiet captions: an opening's picture is the thing the trade makes, and type, solid fields and case narrative carry the pages after it. Greyscale test: the first three sections keep a different rhythm, scale and graphic-to-photographic balance.

## Research (design queries, generic; adopted / rejected)

Gathered 11 December 2026 for each starter's niche.

- **Branding studios.** Adopted: oversized display type with tight tracking, mono structural markers, hybrid asymmetry, saturated colour fields against warm neutral chrome, case studies that open inside the client's world and document problem, thinking and application rather than logo mockups, visible "Start a project" action, descriptive 5-7 item navigation, a footer that is a last conversion point. Rejected: glassmorphism and heavy WebGL, blob shapes, mega logo walls, animated counters, large rounded colour containers (kept square), stark pure-white pages.
- **Digital marketing agencies.** Adopted: positioning in the first headline before case studies, concrete channel services not "digital marketing", a low-friction CTA by the second screen and a full intake form lower, expectations stated beside the call button, one page per service with a fixed structure (outcome, deliverables, process, evidence, CTA), qualitative before-and-after and activity evidence when numbers are not supplied. Rejected: fake dashboards, counters, partner badges and awards (cannot be invented), "full-service / innovative" copy.
- **Freelance designers.** Adopted: discipline and sector in the first line, availability as a plain, owner-controlled sentence beside a direct email, three or four deep projects not a thumbnail wall, a human About page that names client types and working style, short forms (under six fields) with a timeframe, email always shown. Rejected: poetic taglines, tool-logo lists, "process" cliches, multi-page questionnaires.
- **Video production.** Adopted: still poster with labelled play (no autoplay), one-line context beside the reel, a consistent project page (synopsis, format, role, credits, transcript link), stages with what the client provides at each gate, a short brief form without uploads and a stated reply time, captions/transcript access, 16:9 and 9:16 aware grids. Rejected: autoplaying hero loops, scroll-jacking.
- **Wedding planners.** Adopted: place, service and next step in live text in the first screen, plainly named packages with a "from" or pricing-approach line and what moves the price, a qualifying enquiry (date or range, location, guest count, service), an FAQ answering practical friction, a saturated ground and a deep field (rose, emerald) with an expressive italic and off-centre layouts. Rejected: script faces, florals as ornament, cinematic image-only heroes, countdown urgency.

## Trends research overlay (`.tmp/trends/`, 11 December 2026): decisions

Classified against the spec, which wins where they conflict. Evidence classes are the package's own: all of it is commentary, case studies or live examples, none measures conversion.

| Recommendation | Decision | What it became |
| --- | --- | --- |
| 2.1 Ownable typography and composition: one oversized statement, stepped alignment, a consistent way to introduce projects; keep Space Grotesk; allow long titles without manual breaks; enormous titles only for short propositions | **Adopt** | The signature in this brief. Headings use `text-wrap: balance` and `overflow-wrap`; the display token is a clamp that shrinks with the viewport; the wedding and freelance kits keep their service information and name in the first screen (no empty screens under a giant title). |
| 2.2 Signs of making (annotations, sketches, crop marks) in one controlled family | **Experiment, deferred out of the launch kits** | Rondo's one shared mark is the index, on an accent tile where a list begins; a printer's register mark appears only on the folded sheet (`hero.fold`). No fake handwriting, no simulated paper damage. The process pictures (`fs-process`, `gm-board`, `ar-commonground-flow`) are fictional demonstration stills, labelled so. |
| 2.3 Case studies that explain judgement: premise, scope, two or three decisions, honest outcome when supplied, role and credits, optional modules that vanish | **Adopt** | Every kit's detail layout hides each fact row and section when its field is empty; seeded entries are written as premise, scope and decisions in prose; outcome text is optional (empty in Good Measure's three cases; the case layout then states that no figures are published). A concept-project state is covered by the entries with no outcome. |
| 2.4 Motion expressing the work: one simple reveal of the system, paused in the editor, static meaning intact | **Experiment, not shipped as a pattern** | Motion stays at the spec's 160-240ms control transitions; the shared `data-appear` lift is the only reveal; a turning opening and a moving focus show the work itself (Motion, above). All respect reduced motion. No loader, cursor replacement, hover-only labels or scroll-jacking. |
| 2.5 Practical creative-business structure: short expressive opening, next section helps choose a service or project, a contact close that is a large invitation with compact practical details | **Adopt** | Every kit's second section is selected work or services; `cta.banner` is a large solid field with one action; contact pages keep the email and reply time with the form; the freelance kit works with one person, three projects and no testimonials. |
| 2.6 Controlled colour: keep paper/ink/violet, lime minor; coherent variations, not free decoration; a dark variation can suit a reel; a softer one a planner | **Adopt the discipline; accent already satisfied** | Five variations resolve every role, and each kit ships in a look of its own (above). |
| Cross-theme 3.3 staged information: summary leads to useful detail; disclosure only for secondary detail | **Adopt** | Service and project indexes lead to detail pages in every kit (collections); FAQs hold secondary detail only; prices and next steps are on the page, not behind disclosure; a package's list opens from its tier. |
| Cross-theme 3.6 spend effort on the second page and the decision point | **Adopt** | Each kit has entry layouts for its detail pages (project, case, celebration, service, sector) bound to the entry's own fields. |
| Cross-theme 5 baselines (contrast, reflow 320px, targets, no auto motion) | **Already satisfied / checked** | Contrast pairs for every variation (`contrast.ts`), 44px targets, captures at 360/390 and 1280, no autoplay. |
| Defer: custom page-transition engines, WebGL, specialised players, chat agents, simulated booking | **Defer** | None used. The video kit shows its films as stills, since no supported video asset exists; a film's Watch action appears only when it has a link. |
| Reject-for-this-theme | **Reject** | Hand-drawn texture across every section; a giant biography before work on the freelancer site; a wall of fictional client marks. |


## Kits

Five complete sites, each in its own look with an opening of its own, so that side by side they read as five businesses. All businesses and people are fictional demonstration material; no testimonials, logos, awards, ratings or performance figures are invented.

| Kit | For, and what the visitor came to do | Look | The first screen |
| --- | --- | --- | --- |
| `branding-agency` "Form & Signal" | An organisation choosing an identity studio; to judge its judgement | Base | Clients' marks climbing like a stair on bone, ending on a paper bag printed with the last (`hero.marks`, `standing`) |
| `digital-marketing` "Good Measure" | An owner whose finance team asks questions; to book a call | `volt` | One line across solid lime, over the same pear cut out on a phone, a poster and a bus (`hero.cutout`) |
| `freelance-designer` "Alex Rowan" | Someone with one project; to see finish and write | `proof` | White and light type beside a cut-paper hand that runs on across a printed book, the sheet's edge folded over in vermilion (`hero.fold`) |
| `video-production` "Frame Current" | A producer; to see footage and send a brief | `mono` | A film still from edge to edge, the black page stepping up into it |
| `wedding-planner` "Gathered Days" | A couple; to feel the day and ask about a date | `warm` | A large italic statement on rose beside a first dance seen from overhead, the skirt a circle running off the page (`hero.turn`) |

Past the Home each kit is arranged for its trade, and no two open, tell or close alike:

| Kit | Inner pages | Its indexes and entries |
| --- | --- | --- |
| Form & Signal | The studio argues its position, then shows what leaves with the client and its rules down a stair; Start marks its three required answers large, beside three questions on the field | Work sets each client's mark beside something it was put on; a case opens on one mark at three sizes, the largest half artwork and half the real object; services are joined sheets showing what each gave one fictional bakery, and a service opens on that example on violet |
| Good Measure | About opens on the campaign's printed pieces after a week outside and gives the reason for each; Contact sets the half hour out as 0:00, 0:10 and 0:20 before the form | Services are the words people click, and a service opens on an example in its own format (a search result, an advert, an email, an event); case studies are the path each client's customers took, and a case strikes out what was stopped over the one thing kept; industries are a row of pictures, each opening with a cobalt block climbing into its picture |
| Alex Rowan | First person, mostly type; services are the plates of a specimen book, About opens on one sentence and ends on a colophon, Contact is a job ticket with a stub | Each project is its whole series, edge to edge, over what changes between them; a project opens on the artwork in one frame, where choosing another changes it |
| Frame Current | Four films cut together by running time on the Home; Services is one shot with its other crops ruled on it; Team is one held picture whose focus moves; Contact opens on one question beside a picture; Film stills is a wall of frames | A cinema's programme: each title with its running time over a still; a film opens on its still and goes on as four shots in order, each beside what is heard |
| Gathered Days | Packages are the tiers of a cake; Process is four photographs down the stair of the year, then a calendar; About is the planner's name over the hall booked in case of rain, in the first person; Enquire is an invitation to fill in | Tall portraits three to a line, on a phone mounted in two album corners; a celebration opens on two pictures side by side and goes on among the guests to the close of the day |

Each kit has a closing it mostly uses: Form & Signal the violet field, stepped or straight; Good Measure a lime strip that says how long the call is and ends in its button; Alex Rowan the vermilion back cover, with the address to write to at display size; Frame Current a still seen whole with the ask climbing into it, or a plain line, over a credits footer; Gathered Days a photograph, the emerald field or a plain line, over a footer tied with a ribbon. A picture an owner removes takes its frame, number and offset with it: rows and openings become words under a rule.

An owner's edits hold the arrangement: at Form & Signal a project whose mark is a wordmark is set to **Show the whole mark**, and the mark stands whole on a tint of its own step, in the stair on Home, on Work and on its case, where a square one still fills its step to the edge. Fit, Background and Corners on the canvas are set for every mark of the stair together, since the projects fill it. The stair is the four oldest projects by date and Selected work the three newest, so a new project joins Selected work and Work, and takes a step only when it is dated before one of those four. The bag beside the stair is a picture of its own. **Credits** on a project run under its client, in the same column. A long project name takes a smaller size in a print's margin before it breaks a word.

Not to bring back: a contact form written as a letter, or a phone layout that drops the opening's idea. Add no more clock times at display size, small labels over headings that explain themselves, or pairs of matching buttons.

## Make it my own

What each section says Studio can rebuild as a design of the owner's own (`rebuildReview` in its `component.json`; `npm run check:rebuild -- dist/packs/rondo` lists them with the reasons). A design has no script and can't place an item by its order, so it can't keep a stair.

- **Offered, 8:** `content.media`, `content.text`, `tabs.showcase`, `data.table`, `portfolio.brief`, `media.map`, `media.embed`, `cta.banner`.
- **Kept in code, 38:** every opening (type sized to its words, a picture that turns or folds), everything that climbs or steps by its place in a list, what a visitor works (the ticker, the checklist, the comparison, the search), what is grouped or worked out from the owner's words, and `layout.section` and `layout.split`, which have more options than a design can.
- **Never offered by Studio, 30:** the shell, forms, players, store sections, blocks, and lists of pages and posts.

## Fonts

Space Grotesk, DM Sans, JetBrains Mono (code) and Fraunces (italic), with Inter and Plus Jakarta Sans offered in Site styles: all bundled variable WOFF2 under SIL OFL 1.1.

## Progress

- Gate A1 (brief): approved by the supplied specification, 2026-12-11.
- Gate A2 (foundations): approved by the supplied specification, 2026-12-11. Tokens, base stylesheet, fonts, contrast pairs (all pass in every variation) and the variations are in place; `npm run foundations -- --theme rondo` read at 360 and 1280.
- Gate B (showcase and kits): pre-authorised by the supplied specification. Five kits written, captured at 390 and 1280 (and Mono and Warm), the showcase and the mixed `foundation,rondo` showcase built and photographed.
- Components: all 62 of Foundation's component IDs redesigned in Rondo's language, and nine of its own (above) (families `shell`, `hero`, `intro`, `features`, `content`, `stats`, `testimonials`, `team`, `logos`, `pricing`, `faq`, `data`, `cta`, `contact`, `blog`, `media`, `tabs`, `site`, `layout`, `block`, `shop`), default copy rewritten to a fictional brand-and-web studio, `lint:design` 0 errors, portability and sample-default tests passing.
- Content: ten page layouts, eighteen patterns, five variations, seventeen collection layouts (an article page any new collection starts with, and the five kits' entry and archive pages), five kits, 112 sample pictures (CC0, original, fictional; `media/NOTICE.md`).
- SiteOrigin Studio: the five kits and the showcase are made into sites and published, 86 pages, none failed (13 December 2026). Not done: the dividers dragged in the editor, editing exercises with a model, and Studio's own redesign round trip.
