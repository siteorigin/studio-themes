# The themes, side by side

Compare audiences, materials, site kits and structural choices before deciding to make another theme.
[New-theme](../.agents/skills/new-theme/SKILL.md) records the intent here when the brief is approved
and updates it with the built design at handover. Keep entries short and update them as kits change.
A theme's `BRIEF.md` explains its original intent. The [research](research/README.md) traces the work
and [design decisions](research/decisions.md). Check the current pack for the actual offer.

```sh
node --import tsx .agents/skills/theme-design/scripts/examples.mjs
node --import tsx .agents/skills/theme-design/scripts/examples.mjs --component hero.split
```

A **look** is the theme's own token values or one of its style variations. Each kit ships in one, and any kit can be
switched to any other. A family an entry leaves out follows the theme's surface model with no move of its own.

The development fixture, `foundation-alt`, is not listed: it is Foundation's components with other tokens, kept only
so theme switching stays tested.

## Foundation (`foundation`)

Published, MIT-0, and one of the two releases committed to Studio for its tests. The first theme; its tokens and
classes are the theme contract (`shared/core-contract.ts`). Brief: `themes/foundation/BRIEF.md`.

- **Audience:** small service businesses, design practices and writers with photographs of their own and a few plain
  sentences.
- **Mood:** calm, warm and well made: rooms in real light, and things shown while they are still being worked out.
- **Signature:** one idea from the subject carried through a whole site. Business works in card, Studio by the hour of
  the day and Journal in a notebook, and each kit's openings, forms and footer are made from that idea. Pictures run to
  the window's edge with the words above or below them.
- **Fonts:** Fraunces for display and headings; Inter for text, labels and buttons. Harbour sets headings in Lora and
  Monochrome in Inter.
- **Colour:** ivory (`#f8f3ea`), two sands, mineral green for actions, a green-black dark ground.
- **Surface model:** space, then hairlines; facts as ruled ledgers on the section's own ground, not rows of boxed
  cards; small corners on pictures and pill buttons, squared in some looks. The other looks may hold a section's main
  picture in a **surround** with nested corners; Foundation's own has none.
- **Motion:** sections lift in at the presets' standard pace.
- **Kits:**
  - Business (the default; the theme's own look): a hand setting a stool into a card model of a kitchen, across the
    whole page, with "Try the room before we build it" under it.
  - Studio (Dusk): one corner of a room twice, in the morning and at night, under "Every room has its hour".
  - Journal (Harbour): an open notebook, the newest note's drawing and crossed-out first thought facing its title, with
    three earlier notes below.
- **Looks:** its own; Night (botanical green-black, mint edges); Dusk (the blue of a window at the end of the day, with
  lamplight yellow); Terracotta (plaster pink, fired clay); Monochrome (white, ink and concrete, square, no shadows);
  Harbour (pale blue and navy). Night, Terracotta and Monochrome are no kit's.
- **Layouts worth knowing:** Contact: visit us, Contact: a letter and About: a letter; for a collection, an Index with
  its titles hung from the page's edge, a Notebook page with a working margin, and an Open notebook of two notes to a
  spread.
- **Moves by family:**
  - `hero`: a picture to the window's edge on one side, or across the page over its title, with an optional Supporting
    block (Key facts or a Feature card) under the words (`hero.split`); title and
    words on one line over a wide picture (`hero.screenshot`); type alone (`hero.centered`).
  - `features` and `content`: hairline columns with a small mark; alternating rows; a picture beside words; steps as a
    ledger.
  - `media`: galleries of unequal cells, the wide pictures in the surround where the look has one.
  - `blog`: a large lead story beside a ruled index with small square pictures; opening a page, the story is a
    notebook page.
  - `team`, `contact`: large portraits that become a compact directory on a phone; one ruled list of methods; a form
    question whose answers stand on one wide picture.
  - `cta`: a panel in the brand colour, or the surround's colour from edge to edge with nothing boxed in.
  - `shell`: a quiet header with one outlined action; a footer that sets the name or one closing line large.

## Broadsheet (`broadsheet`)

Published, MIT-0. Brief and the author's decisions: `themes/broadsheet/BRIEF.md`, `themes/broadsheet/REVIEW.md`.

- **Audience:** sites whose product is writing: an essay quarterly, a one-writer weekly newsletter, a small research
  group, a local weekly paper.
- **Mood:** edited and upright, ink on paper. Headlines lead, bylines and datelines are held close under them, and
  there are almost no containers.
- **Signature:** a two-tier masthead over a Home that opens on one flat drawing or print in the look's own inks, or on
  type alone in the quiet Weekly; under it, newspaper columns of type parted by thin vertical rules.
- **Fonts:** Newsreader (optical sizes) for headlines and text; Libre Franklin in tracked capitals for every label.
  Newsprint sets headlines in Source Serif 4 and Ink only in Libre Franklin.
- **Colour:** cool off-white paper, cool ink, one masthead red for the cover, kickers, numerals and the current
  section; an ink dark ground for the footer.
- **Surface model:** space first, then vertical column rules in the gutter between columns of text; horizontal
  hairlines under the masthead navigation, in tables and between the rows of lists; no cards; square buttons; gallery
  pictures whole on a mat with a caption under it, drawings and prints with no frame.
- **Motion:** none.
- **Kits:**
  - Review (the default; the theme's own look): the lead essay's headline on red, over a red bridge of five arches
    across the page with a sculler under the widest.
  - Newsletter (Newsprint): "Dear gardener" and an email field beside a cream print of fennel, on one navy sheet with
    the masthead.
  - Institute (Late edition): the city's rents as half rings around the port on salmon, the dearest in the dark centre.
  - Weekly (base, the quiet option): the week's front-page story in type beside a note from the desk, as Broadsheet was
    first published, with nothing drawn.
- **Looks:** its own; Late edition (near-black, coral); Newsprint (buff paper, one navy ink); Ink only (black on
  white, heavy sans headlines, thick rules), which is no kit's.
- **Its own components:** `data.bars` (a few amounts as solid bars, with their source), `blog.issues` (back issues, as
  covers or large numerals), `content.pullquote`.
- **Layouts worth knowing:** for collections, Contents page, Findings, Index with pictures, Letter with a print and
  Report; a form as a postcard or as a sentence to finish.
- **Moves by family:**
  - `shell`: a masthead with the nameplate on its own line and the current section underlined; a dark footer in
    columns, or led by one closing line or a sign-off.
  - `hero`: a centred statement; one headline across the page with its words and actions under it; a headline beside
    a picture, which can print in the look's two inks; a title over a captioned plate.
  - `intro`: a section front: kicker, title, italic standfirst.
  - `features` and `content`: numbered text columns parted by rules; dispatches with a grey department and a headline
    beside their text; an article on the reading measure with a drop cap; steps in ruled columns.
  - `tabs`, `stats`, `testimonials`, `team`: centred section tabs marked by a red line; large serif figures; letters
    to the editor in ruled columns; a staff box, or a sentence about each person.
  - `pricing`, `data`, `faq`: plans in ruled columns or as headline-sized lines; a rate sheet; tables with one row or
    column set large; questions parted by hairlines, or run into their answers as a printed notice.
  - `blog`, `media`: the lead story as a cover over a drawing; issues by giant numeral; galleries showing every
    picture whole on its mat; players that load only on a click.
  - `cta`, `contact`, `block`: a ruleless notice split headline and action; desks in columns or as large addresses; a
    sign-up that can carry a picture printed in the look's own two inks.
  - `shop`: a bookshop read top to bottom on one edge, the shelves as a row of capitals over the covers.

## Octavo (`octavo`)

Published, MIT-0. Brief: `themes/octavo/BRIEF.md`.

- **Audience:** independent magazines and blogs, newsletter writers, authors with books and readings, interview
  podcasts.
- **Mood:** bold on the cover, calm in the text: flat, square and printed.
- **Signature:** the opening is a printed thing. The magazine's is the theme's own: a cut-paper illustration over a flat
  field of ink with a heavy headline, beside a rail of more to read. Others: a book's cover, an airmail envelope, an old
  form.
- **Fonts:** Source Sans 3 at its heaviest for headlines and labels; Source Serif 4 for everything read. Paper sets
  labels in Libre Franklin and its large headings in the reading serif; Modern sets headlines in Sora.
- **Colour:** ivory and charcoal, with three **cover inks** (vermilion, petrol, marigold) as the printed fields behind
  openings, the recommended plan and closing calls, never behind long reading text.
- **Surface model:** space, then a 1 px rule, then a ground; square corners, no resting shadows on sections; the
  masthead's rule is the strongest line on any page.
- **Motion:** a tone change on controls and links, nothing else.
- **Kits:**
  - Field Notes Quarterly (`niche-publication`, the default; the theme's own look): a bus shelter at dusk over a
    vermilion headline field, with a rail of four more stories.
  - Useful on Fridays (`newsletter-creator`, Modern): the promise in very large cobalt type over an open airmail
    envelope of useful things, with a past edition beside it.
  - Mara Linden (`author`, Paper): the new novel's cover spread across the page, its title very large in the sky.
  - The Open Notebook (`podcast`, Evening): the new episode's numeral, waveform and title beside two
    microphones at a table, earlier episodes in a row under it.
  - [Quay Row Press](../themes/octavo/kits/small-press.ts) (small press, Almanac) puts three jackets on a
    publisher's counter. Browse the list, read a sample or enquire about trade orders.
- **Looks:** its own; Paper (salmon and burgundy); Modern (cream letter paper and cobalt); Evening (aubergine-black,
  apricot links). Almanac has pale green pages, petrol ink, a double rule and Libre Franklin titles.
- **Its own components:** `nav.topics` (a row of topic links with a selected state), `book.feature` (a cover with its
  facts and retailers), `edition.preview` (a sample edition shown before the ask).
- **Layouts worth knowing:** entry layouts for an episode (its waveform runs into the artwork), an edition (a sheet on
  cover ink), a book, an appearance, an essay and a person.
- **Moves by family:**
  - `shell`: name and strapline, routes and one action, closed by the masthead's rule; a compact directory foot.
  - `hero`, `intro`: a statement beside a picture; on a cover ink the picture runs off the edge; or a scene
    across the page under the words.
  - `blog`: the signature: Lead, Feature and rail, Chequerboard, Rows, Ledger, Grid and Headlines only.
  - `content`: a typeset passage, a letter, a conversation; the back of a printed form; one date across the page.
  - `features`, `pricing`: ruled columns, numbered rows and a ruled mosaic, never icon cards.
  - `team`, `contact`, `faq`: a line for each person; departments; a letter to write on; answers set large.
  - `cta`, `block.signup`: the ask on a cover ink, a coupon to cut out, an index card.

## Cruet (`cruet`)

Published, MIT-0. Brief: `themes/cruet/BRIEF.md`.

- **Audience:** independent restaurants, cafés and bakeries, caterers and food trucks, and people looking them up on a
  phone.
- **Mood:** appetising, confident and quick to scan: a good menu's restraint, with no script lettering.
- **Signature:** the food or the place itself carries the words. A title sits under a fork's handle, on a table's bare
  cloth, on a building's corner or beside the truck, on a full ground of the look's colour. Each kit has a menu only its
  kitchen would print. Prices on a Home run along **dotted leaders**.
- **Fonts:** Source Sans 3 for reading and labels in every look. The display face belongs to the look: Fraunces
  (Cruet default, and heavier in Neighbourhood Bakery), EB Garamond (Evening Service, Garden Party) or Bricolage
  Grotesque (Street Corner).
- **Colour:** paper and warm ink, with one opening colour, one strip colour and one action colour to a look.
- **Surface model:** flat paper and cut-out pictures standing on plain colour; a double masthead rule over key heads
  only, dotted hairlines between rows; corners from square to a few pixels, never pills.
- **Motion:** colour and fade changes; on a phone, a line under a gallery's long picture follows the swipe.
- **Kits:**
  - Juniper Table (restaurant, the default; Cruet default): a fork of pappardelle coming in from the window's edge
    over the heading and the priced dish, then a tomato strip of hours, address and phone.
  - Morning Crumb (café and bakery; Neighbourhood Bakery): a centred heading and the hours, address and phone on gold,
    over a torn bun and loaves across the whole width.
  - Gather Catering (caterer; Garden Party): a laid table from above, the heading, quote button and three menus on its
    bare green cloth.
  - Rolling Ember (food truck; Street Corner): the truck on mustard beside "Find the truck", standing on the week's
    stops and times, with a flatbread held out beside them.
- **Looks:** Cruet default (cream and tomato, the theme's own values); Evening Service (espresso and oxblood, no
  kit's); Neighbourhood Bakery (gold and deep olive); Garden Party (garden green and plum); Street Corner (truck red and
  mustard).
- **Its own components:** `visit.strip` (address, hours and the next action; also a bread bag, a counter, a flower stall
  or a laid cloth), `services.compare` (kinds of event line by line, or on a stack of plates).
- **Moves by family:**
  - `shell`: the name in the display face, the menu and one action over the masthead rule; a footer centred, as a
    letterhead or with the name across the page.
  - `hero`, `intro`: words under a fork or on a laid table; one chair pulled out of the picture, an address on a
    building's corner, the truck's hatch, back doors and wing mirror.
  - `pricing`: an open folio with prices in the margin, price cards on shelves, a card for each menu, an order board.
  - `content`, `features`: a truck's week as a painted sign or by street; an order told as a story; a loaf overnight.
  - `media`: a window on the lane with pictures as its panes; photographs longer than a phone, followed sideways.
  - `cta`, `contact`: a band across the window; a form as a reservation slip, an order tag, an event brief, a poster or
    a long table with a chair for each guest.

## Tenure (`tenure`)

Published, MIT-0. Brief: `themes/tenure/BRIEF.md`.

- **Audience:** private-client firms: financial planners, wealth managers and family offices, insurance brokers, wills
  and estate practices.
- **Mood:** established, warm and unhurried, like a well-kept private office.
- **Signature:** a plain sentence set very large on a deep ground, with the one thing it is about shown whole: a
  violin, shoes on a path, a year of pay. The plaque, a solid panel, names the principals on their portraits and
  closes most pages.
- **Fonts:** EB Garamond for headings, names and figures, in sentence case; Source Sans 3 for reading and labels.
  Spruce speaks in Newsreader and Graphite in Source Serif 4. Italic is mostly a person speaking.
- **Colour:** ivory and linen, warm ink, oxblood for actions and a deeper oxblood for deep grounds. No navy.
- **Surface model:** paper and linen in turn; facts ruled under one ink line; solid blocks only where they draw
  something (a month, a job, a fee band); 2 px corners; shadows only on what floats.
- **Motion:** small hovers; an optional crossfade in `hero.split`, with a pause button, which no kit uses.
- **Kits:**
  - Financial planner (the default; Claret): "Where do you want to get to?" over four pairs of shoes on a stone path,
    each a way in.
  - Private office (Graphite): type alone, what one family has to keep track of, then "One office for all of it."
  - Insurance broker (Spruce): "When sick pay stops": pay as a line that drops, and a span of cover across the gap.
  - Wills and estates practice (Oxford ink): "The violin goes to Ruth.", under a line saying what the practice does and
    over the violin itself, then two choices: planning ahead, or after a death.
- **Looks:** its own (oxblood); Claret (garnet on cream); Spruce (grey-green and sage); Graphite (dark, with brass);
  Oxford ink (lilac-grey and aubergine). The theme's own is no kit's.
- **Its own components:** openings `hero.routes`, `hero.holdings`, `hero.year`, `hero.jobs`, `hero.lines` and
  `hero.amended`; drawings `data.months` and `data.levels`; `features.braced`, `content.cycle` and
  `content.checklist`; people `team.directory`, `team.profile` and `team.introduction`; notices `block.disclosure` and
  `block.registration`.
- **Layouts worth knowing:** collection layouts for cover in an example year, services by the question each settles or
  gathered by a brace, people round a table, and an article as a letter.
- **Moves by family:**
  - `shell`: an information row over the practice's name; a footer as a front door, a letterhead, an open book or
    blocks.
  - `hero`, `intro`: one sentence and its subject; a plaque on a photograph opens some inner pages.
  - `stats`: serif figures on hairlines, each leading to the page that explains it.
  - `team`: principals large with a nameplate, or one strip of portraits on a phone; colleagues as a ruled roster.
  - `features`, `content`: services naming who advises on each; steps led by when they happen, without numerals.
  - `pricing`, `data`: a ruled fee schedule with a worked bill, or a fee drawn in steps, never plan cards.
  - `cta`, `contact`: a closing plaque or a signed letter; a form whose first answers can be doors.

## Bramwell (`bramwell`)

Published, MIT-0. Brief: `themes/bramwell/BRIEF.md`.

- **Audience:** professional and business-to-business firms: consultants, accountants, law firms, recruiters,
  engineers, financial advisers and IT providers.
- **Mood:** capable, precise and sure of itself, with a dry eye for an ordinary working day.
- **Signature:** the problem the client arrives with, shown as one thing on a large flat ground under a plain headline:
  a queue at one door, a tin of receipts, a note to ring a solicitor. Below it, numbered rows hang from a narrow rail.
- **Fonts:** IBM Plex Sans for everything, its weight set by the look and its headings narrowed in Signal. Figures are
  tabular.
- **Colour:** each look is a set of large grounds (the field, a plate, a door, an inner page's opening and the closing
  band). The theme's own is mineral grey and petroleum with a small gold mark.
- **Surface model:** one strong rule to a section, hairlines between numbered rows, square 2 px controls, no cards and
  no resting shadow. Evergreen softens its corners.
- **Motion:** a fade on entrance; colour and underline changes after that.
- **Kits:**
  - Consultant (the default; the theme's own look): staff queueing with papers at a door marked Owner, then the same
    door with one person at it.
  - Accountant (Ledger): a biscuit tin bursting with receipts, on yellow.
  - Law firm (Paper): a note on a fridge, "Ring Helen about the lease", then the three solicitors by name.
  - Recruitment (Signal): two doors that fill the opening, "I'm hiring" and "I'm looking".
  - Engineering (Charcoal): one part, half dimensioned drawing and half machined metal, on pale paper.
  - Financial adviser (Evergreen): a couple carrying a canoe above an example plan that steps down from 58 to 75.
  - IT services (Slate): somebody's legs under a desk and a looped yellow cable.
- **Looks:** its own; Paper (stone and walnut); Slate (ice blue and navy); Charcoal (graphite and silver); Ledger
  (white and legal-pad yellow); Signal (persimmon and near-black); Evergreen (bottle green to mint).
- **Layouts worth knowing:** thirty-one collection layouts: an article, and an entry and an archive for each kit's
  services, cases, people, vacancies, capabilities, projects and resources.
- **Moves by family:**
  - `shell`: a compact bar with one square enquiry button; a dark footer hung from a strong rule.
  - `hero`, `intro`: ten arrangements of headline, picture and field, with eight kinds of evidence, such as two doors,
    before and after or a plan in stages; an inner page opens as a title band, a statement, or with its picture at one
    side, across the top or under a plate.
  - `features`: numbered service rows, the whole row a link, hung from the rail.
  - `content`: numbered steps in the rail, side by side with large numerals, or as full-width stages; long text set in
    ruled rows, columns, stages or under large headings.
  - `team`, `faq`: portraits beside the heading, across the page or one to a row; questions as a ruled list or large
    on the strong field.
  - `data`, `pricing`: ruled tables that read whole on a phone; one featured plan on the dark ground.
  - `contact`: a form beside its heading, after the ways to call, after one large question, as a specification sheet or
    with a cable run to its last step.
  - `cta`: a coloured closing band with a headline as large as a page title.

## Rondo (`rondo`)

Published, MIT-0. Brief: `themes/rondo/BRIEF.md`.

- **Audience:** creative businesses that sell judgement and craft: branding and marketing agencies, freelance
  designers, film studios, wedding planners.
- **Mood:** confident, graphic and exact: the drama is scale and flat colour; everything around it stays plain.
- **Signature:** one very large thing made by the trade, cut off by the screen or standing at its foot, under a large
  statement. Inside, the stair: pictures, process steps and closing fields step down, and a field runs off its side.
- **Fonts:** Space Grotesk for headings, light to heavy by look; DM Sans for text. Warm sets headings in Fraunces
  italic.
- **Colour:** one ground, one field and one small accent to a look: bone, violet and lime in the theme's own.
- **Surface model:** square panels, pictures and fields; fields that touch an edge of the window; ruled lists in place
  of card grids; almost no shadow.
- **Motion:** sections lift in at the standard pace; the round picture turns into place; a held picture changes focus.
- **Kits:**
  - Form & Signal (`branding-agency`, the default; the theme's own look): clients' marks climbing like a stair on bone,
    ending on a paper bag printed with the last (`hero.marks`).
  - Good Measure (`digital-marketing`, Volt): one line across solid lime, over the same pear cut out on a phone, a
    poster and a bus (`hero.cutout`).
  - Alex Rowan (`freelance-designer`, Proof): light type on white beside a cut-paper hand that runs across a real book,
    the sheet's edge folded over in vermilion (`hero.fold`).
  - Frame Current (`video-production`, Mono): a film still from edge to edge, the black page stepping up into it.
  - Gathered Days (`wedding-planner`, Warm): an italic statement on rose beside a first dance seen from overhead, the
    skirt a circle running off the page (`hero.turn`).
- **Looks:** its own; Signal (violet opening, lilac paper, no kit's); Volt (lime and cobalt on white); Mono (black and
  white); Proof (white and vermilion); Warm (rose, emerald and coral).
- **Layouts worth knowing:** seventeen collection layouts: an article, and entry and index pages for each kit's work,
  services, cases, sectors, films and celebrations.
- **Moves by family:**
  - `shell`: the action as a block filling the bar's corner; the name across the foot, film credits or a tied ribbon.
  - `hero`, `intro`: the four openings above, and `hero.split` in five layouts; seven inner openings.
  - `features`: ruled rows, large titles alone or descending blocks of colour; plates with large numbers.
  - `content`, `blog`: steps as a drawn stair; work as wide spreads, one wide over two, or a numbered index.
  - `media`: films cut together by time (`media.sequence`), one shot in three shapes (`media.frames`), a series changing
    in one frame (`media.variants`).
  - `team`, `pricing`: one picture whose focus moves between people (`team.focus`); tiers of a cake (`pricing.tiers`).
  - `cta`: eight closes, from a stepped field to a plain line or the address at display size.
  - `contact`: nine forms, among them a job ticket, an invitation and one question beside a picture.

## Barrow (`barrow`)

Published, MIT-0. Brief: `themes/barrow/BRIEF.md`.

- **Audience:** small shops with a connected Shopify store: clothing, homeware, skin care, coffee and audio.
- **Mood:** direct, confident and current: large photographs, and a flat, quiet interface around them.
- **Signature:** the campaign and the shelf: one photograph joined to priced products in the first screen, showing what
  the shelf sells. Each product page then opens on the one fact its trade sells by. Until a store is connected the
  campaign stands without its shelf, a category goes on to one thing worth knowing about what it sells, and a product
  page keeps its picture, facts and answers.
- **Fonts:** Manrope for everything, its weight set by the look. Warm goods is set in DM Sans and Cool goods in
  Archivo capitals. Prices are tabular.
- **Colour:** a white shop floor, a campaign ground of its own and one deep action colour: mineral green in Barrow default.
- **Surface model:** flat; product pictures at 4:5 that meet on a shelf; square to softly rounded pictures by look; no
  resting shadows. Only Cool goods sets its products on tiles.
- **Motion:** none on entrance.
- **Kits:**
  - Alder Thread (clothing, the default; Barrow default): a red scarf blown out across charcoal, over a shelf of garments.
  - Form & Grain (homeware; Warm goods): the title over one shop window: a shelf, a stool and a lamp, each priced.
  - Kindred Form (skin care; Fresh goods): three products with their ingredients on the labels, beside the same three
    priced.
  - Ember Parcel Coffee (coffee; Bright goods): orange over a pour-over, beside a wall of six bags.
  - [Relay Sound](../themes/barrow/kits/relay-sound.ts) (audio, Cool goods) pairs headphones and players
    on a midnight shelf with the connectors and accessories that fit them.
- **Looks:** Barrow default (the theme's own values); Warm goods (sand and walnut); Fresh goods (mineral blue, pill buttons);
  Bright goods (ember orange, square); Cool goods (dark denim and ice blue).
- **Its own components:** `content.guide` (an article as plain text, a room, a counter or a landscape).
- **Layouts worth knowing:** four more category pages (title on a picture, in a side column, beside a picture or over a
  wall); Stories, Titles, Windows and Column for the index of a collection.
- **Moves by family:**
  - `hero`: one opening with an area for products: beside the picture, on it, around a product wall or over tall bays.
  - `shop`: products in columns, as a shelf, a wall, bays, a pair on the picture or one leading the rest. A product page
    leads with the order, a measurement, the ingredients or the tasting notes. Sold out offers the nearest in stock.
  - `intro`: a title beside a picture, on it, over a panorama, across the page or in a side column.
  - `contact`: an answer before a form; cards, ruled lines or the first address as a sign.
  - `data`, `block`: sizes, ratios and ingredients as sheets that fit a phone, or a grid marked with discs.
  - `shell`: the categories and a search box that looks like one; a footer that can start with a long picture.

## Stator (`stator`)

Published, MIT-0. Brief: `themes/stator/BRIEF.md`.

- **Audience:** software product sites: SaaS apps, AI tools, mobile apps and developer tools.
- **Mood:** confident, current and exact: the product is the picture; the rest is quiet.
- **Signature:** the product caught doing its one job, large enough to read: a task mid-drag, a draft with one line
  marked, a command's answer. It stands on or against one saturated field of colour, the product stage.
- **Fonts:** Sora for headings, Inter for text and JetBrains Mono for commands, versions and labels. Marker and Clear
  set headings in Inter, Field in DM Sans, Neutral in IBM Plex Sans and Console in JetBrains Mono.
- **Colour:** periwinkle pages, electric blue as both stage and action, navy ink, a restrained mint.
- **Surface model:** a hairline first; the product frame is the one raised surface; plans and features as joined cells
  on shared rules; corners from square (Marker, Console) to pills (Field).
- **Motion:** short state changes on controls; the theme sets no entrance of its own.
- **Kits:**
  - SaaS product (the default; the theme's own look): a blue band over a four-stage board the width of the page, one
    task dragged from This week to In review.
  - AI product (Marker): a short brief beside its first draft, two white sheets on black, one added line in yellow.
  - Mobile app (Field): the download buttons beside two large phones on forest green, one cut by the fold.
  - Developer tool (Console): the install command over a mint stage, where status prints a huge `2 safe to tidy`.
- **Looks:** its own; Clear (white and sharp); Midnight (spacious navy); Neutral (a dense fog-grey manual); Marker
  (white and highlighter yellow); Field (forest green and trail orange); Console (near-black and mint). Clear,
  Midnight and Neutral are no kit's.
- **Its own components:** `hero.install`, `hero.device`, `demo.example` (a static example that says it is one),
  `code.block` and `block.stores` (app store buttons).
- **Layouts worth knowing:** a release read as a diff, a use case that opens on its brief, an example traced to its
  brief, and a guide that opens on its command's output.
- **Moves by family:**
  - `shell`: a short bar with a filled mark and one action; five phone menus, from a list to a command-line picker.
  - `intro`: a title on a quiet ground, on the stage or highlighted.
  - `features`, `tabs`: rows that alternate frame and copy, colour panels for phone screens; tabs over a wide picture.
  - `pricing`: plans as one joined panel or a written offer; a slider that prices the team's size.
  - `content`, `faq`: steps on one rail or against the stage; questions beside a heading or already open.
  - `blog`: ruled rows with a date column, or a grid that becomes one sideways row on a phone.
  - `media`: screens as rows, a strip, or a trail of numbered stops.
  - `contact`, `cta`: a form handed over to its reply on the stage, or asked a line at a time.

## Mullion (`mullion`)

Published, MIT-0. Brief: `themes/mullion/BRIEF.md`.

- **Audience:** people whose work is what is sold: photographers, architects, interior designers, artists and
  illustrators.
- **Mood:** quiet, exact, matte and direct: the pictures lead and the interface steps back.
- **Signature:** a hung exhibition. One large picture opens a Home, with a short title, one action and a caption set
  like a wall label. Inside, prints hang at one scale, rooms by the amount of each finish, and portrait sessions by the
  moment after the pose.
- **Fonts:** Plus Jakarta Sans for everything, at modest sizes; Bright is set in Manrope.
- **Colour:** almost none of the interface's own. The ground changes with the exhibition: warm grey, white, umber or a
  painted wall.
- **Surface model:** square, unframed pictures with no shadow and words beside, under or cut into them; rows on
  hairlines. Paper and Ochre give the work a mount or a mat.
- **Motion:** a fade on entrance; a picture's tone lowers under a pointer.
- **Kits:**
  - Photographer (the default; the theme's own look): three laughing swimmers fill the window, the title on a corner of
    the page cut out of the picture.
  - Architect (Bright): one line of large type over a black brick house in snow, from edge to edge.
  - Interior designer (Clay): a large blue room with a red stair, and a smaller pink one with a green armchair.
  - Artist or illustrator (Ochre): one print of a moonlit greenhouse in a cream mat, its label beside it.
- **Looks:** its own (warm grey, charcoal green); Paper (mounting board, every picture in a window mount, no kit's);
  Bright (pure white); Clay (deep umber, ivory and apricot); Ochre (painted ochre, midnight ink).
- **Layouts worth knowing:** collection entries that open on a weather drawing (`study`), a room's finishes (`palette`)
  or a print over a table (`artwork`); indexes at one scale (`scale-index`) or of two moments (`sequel-index`).
- **Moves by family:**
  - `shell`: one near-invisible line with the enquiry as a text link; a footer signed like a print.
  - `hero`: `hero.split` on the wall, to the window's edge, filling the window or paired; its own `hero.strip`, a test
    strip.
  - `blog`: the work index: Sequence hangs pictures by shape, Masonry stands a row at one height, Text is a ruled list.
  - `media`: plates and pairs, a captioned story, or a contact sheet with one frame large; its own `media.finishes`,
    `media.room`, `media.sequel`, `media.wall` and `media.work`.
  - `content`, `features`: a picture with its words on its foot; lists as ruled rows; stages along one line.
  - `testimonials`, `stats`: proof hung like work, with its speaker as the label.
  - `pricing`, `faq`: services as ruled rows or under pictures; questions that open row by row, or open answers in
    columns or on cards.
  - `contact`: a title in a rail, two columns of fields, beside a picture, a sheet on the wall, or pegged out on a site.

## Solway (`solway`)

Published, MIT-0. Brief: `themes/solway/BRIEF.md`.

- **Audience:** appointment-led care and wellbeing: counsellors, physiotherapy and dental practices, yoga and Pilates
  studios, personal trainers, hair salons.
- **Mood:** human, calm, capable and welcoming; never a spa, never a medical portal.
- **Signature:** each Home opens on a sentence only that practice would say, set large on one coloured ground with the
  drawing or picture it speaks of; inner pages carry the idea on. The **visit card**, a sheet of paper for the
  practical facts, returns on some inner pages.
- **Fonts:** Lora for headings, Source Sans 3 for reading. Clear Clinic and Morning Light set headings in Source Serif
  4; Track Day and Charcoal Room in heavy Source Sans 3.
- **Colour:** one opening ground to a look, then a light page: sage, ivory and deep green in Solway default.
- **Surface model:** flat grounds and drawings, soft panels, corners set by the look, buttons rounded but never pills;
  the visit card is the one raised object.
- **Motion:** a short, brisk lift on entrance.
- **Kits:**
  - Willow Counselling (therapist, the default; Solway default): "Say as much or as little as you like." between two
    faces in profile, over the counsellor's portrait and name (`hero.between`). About and Fees open on one of the faces
    (`hero.quiet`); About has `content.letter`.
  - Move Well Practice (physiotherapist; Morning Light): "Show me how you get up." under three drawings of someone
    rising from a chair (`hero.movement`), then a spine to choose from (`features.places`). Inside: `hero.watching`,
    `hero.harder`, `pricing.walk` and `pricing.visits`.
  - Parkside Dental (Clear Clinic): "Raise a hand, and we stop." around a raised hand, with the address, the step-free
    entrance and the length of a first visit under it (`hero.hand`). Inside: `hero.hands`, `content.pause`, and
    `content.signal` on every treatment.
  - Open Form Studio (yoga and Pilates; First Light): "Resting counts as joining in." above and below someone lying
    flat, on dark plum (`hero.sentence`). Inside: `pricing.pass`, and `content.rest` on every class.
  - Steady Strength (personal trainer; Track Day): "Strong enough for the shopping." beside a kettlebell of groceries
    (`hero.sentence`), then twelve weeks drawn as columns (`content.progress`). About has `content.growing`.
  - Kindred Salon (Warm Studio): "How much off?" among four hair lengths, each priced (`hero.looks`), then three
    appointments as locks of hair (`features.locks`).
- **Looks:** Solway default (the theme's own values), Clear Clinic, Warm Studio (burnt sienna), Morning Light, First
  Light, Track Day (flamingo pink) and Charcoal Room (charcoal and coral), which is no kit's.
- **Layouts worth knowing:** the service and the person have entry and index layouts as picture-first, centred and
  headline entries; lists, cards, wide rows, rosters, round and tall portraits.
- **Moves by family:**
  - `shell`: a telephone route and one action, which hangs from the page's top as a small card; a dark directory.
  - `hero`, `intro`: nine openings of one idea each; `hero.split` and `intro.page` arrange words, picture and facts.
  - `features`: the service guide: what it is, who it suits, how long it takes and its format.
  - `content`: the first visit told six ways (`content.visit`); a timetable by week, board or class.
  - `team`: practitioners as cards, a roster read across, tall portraits at different heights or round ones.
  - `pricing`: fees on dotted leaders, or drawn: to their length, or class by class.
  - `cta`, `contact`: a question, a large phone number, a strip or a quiet line to close.

## Pavilion (`pavilion`)

Published, MIT-0. Brief: `themes/pavilion/BRIEF.md`.

- **Audience:** organisations that run things people come to: charities, community and faith groups, tutors,
  preschools, small conferences.
- **Mood:** warm, direct and confident: a well-run hall on a busy Saturday.
- **Signature:** a page opens on a thing from the place itself, drawn or photographed large: a stage, a supply cupboard,
  a ring of chairs, an exercise book. When, where and what it takes stand beside it, and each kit's footer shows its
  place after everyone has gone home.
- **Fonts:** Nunito Sans for headings over Source Sans 3. Learning sets headings in Plus Jakarta Sans and Quiet in
  Source Sans 3.
- **Colour:** whole bands and whole grounds: mist, white and marine, with lime for dates, marks and one band at a time.
- **Surface model:** full-width grounds, joined boards with hairlines between their cells, and open ground with ruled
  rows; no shadows but an open menu's.
- **Motion:** sections lift in at the standard pace.
- **Kits:**
  - Open Hands Initiative (charity, the default; the theme's own look): Grow food, Share meals and Fix things as three
    full-width bands, each with its day, time and picture.
  - Cedar Community (community and faith; Gather): neighbours singing round a piano from edge to edge, over one brick
    band with the title and Sunday's time and place.
  - Clear Path Learning (tutor; Quiet): "I can't do fractions" on squared paper, with "yet" written in and a sum
    corrected.
  - Little Oaks Early Learning (preschool; Learning): painted blocks, a train and a knitted elephant over the title and
    details.
  - Common Ground Forum (conference; Civic): 18 and 19 as giant numbers on a stage, one being painted, one pushed
    upright.
- **Looks:** its own; Civic (deep blue and lime); Gather (cream, brick and apricot, pill buttons); Learning (golden
  yellow and teal, the roundest corners); Quiet (lavender and indigo, near-square corners).
- **Its own components:** `routes.audience`, `routes.doors`, `routes.growing`, `info.panel`, `content.worked`,
  `content.story`, `content.wall`, and fourteen openings: `hero.activities`, `hero.bands`, `hero.circle`, `hero.clock`,
  `hero.credential`, `hero.footprints`, `hero.handover`, `hero.marked`, `hero.mobile`, `hero.notice`, `hero.passes`,
  `hero.shelves`, `hero.slide`, `hero.stage`.
- **Layouts worth knowing:** twenty-one collection layouts, entries and indexes for programmes, stories, roles,
  gatherings, groups, events, age groups, sessions and speakers.
- **Moves by family:**
  - `shell`: full-height link cells and a filled action that closes the bar; a footer with a drawing along its foot.
  - `hero`: one object to a page, or `hero.split` in nine layouts, from a joined board to a picture over one band.
  - `content`: steps as drawings on one line of ground; a day as a picture book; sessions listed as slides.
  - `team`: portraits behind a long table with name cards, or on a toy shelf.
  - `cta`, `contact`: a closing band, an exercise-book answer, open doors or a free coat peg; a form as a board, an
    exercise page, a pass or a note through a letterbox.

## Purlin (`purlin`)

Published, MIT-0. Brief: `themes/purlin/BRIEF.md`.

- **Audience:** local trades and home services: plumbers, electricians, heating and cooling, builders, gardeners,
  cleaners, garages, groomers.
- **Mood:** plain, sturdy and quick: something fixed to a wall or a van rather than a web page.
- **Signature:** one large object from the trade, such as a pipe, a car or a dial, is the sign, under a short
  headline in heavy lettering. The services hang on it, join it or stand below. Every header has the phone number.
- **Fonts:** Archivo for lettering, its width and weight part of each look, from extra-condensed capitals to wide;
  Source Sans 3 for reading. Neighbourhood sets headlines in Libre Franklin.
- **Colour:** one sign, one mark and one call colour to a look: evergreen and amber in the theme's own.
- **Surface model:** flat colour and large cut-out pictures, ruled rows with a square marker; square to slightly soft
  corners; no shadows on sections.
- **Motion:** colour changes on controls; a dial and valves turn in two request forms; no entrance of its own.
- **Kits:**
  - Harbour Plumbing (the default; the theme's own look): a yellow pipe running to each of four services.
  - Circuit & Co (electrician; Workshop): hands fitting a socket, cables running down to it.
  - Northwind Heating & Cooling (Blue Service): a thermostat wider than the page, rising from its foot.
  - Oakline Build (builder; Site Board): a house that goes from drawing to frame to brick.
  - Fieldline Gardens (Hedgerow): one garden in four seasons, a service under each.
  - Clear Day Cleaning (Daylight): a soapy window with one yellow stroke wiped across it.
  - Westside Workshop (garage; Forecourt): a car from underneath, three jobs named at their parts.
  - Paw & Comb (groomer; Neighbourhood): a large dog, half of it groomed.
- **Looks:** its own; Workshop (ink and amber, dark); Blue Service; Neighbourhood (sandstone and brick); Site Board
  (concrete and orange); Hedgerow (leaf green); Daylight (lemon and deep blue); Forecourt (signal red and black).
- **Its own components:** `content.routes` (a choice of two or more ways in), `content.scope` (what the work covers),
  `contact.areas` (the places served).
- **Layouts worth knowing:** collection layouts for a service (four: plain, steps beside, booking first, picture first),
  a project (two) and a note; an index of jobs, and an index of notes in rows or on plant labels.
- **Moves by family:**
  - `shell`: six headers, the number above or below the bar, at its end, under the name, beside a plate or a centred
    name; first again in the footer.
  - `hero`, `intro`: the trade's object, whole or cut out; inner titles on a van's doors, wet-floor signs or ceiling
    panels.
  - `features`, `blog`, `content`: lists on things: keys on a board, wall switches, a roller door, a fruit tree.
  - `contact`: service areas as a chart, fields or strokes through soap; eight drawn request forms.
  - `cta`: a full-width quotation board standing on the footer.

## Waypost (`waypost`)

Published, MIT-0. Brief: `themes/waypost/BRIEF.md`.

- **Audience:** places people stay in, tour or buy: boutique hotels, holiday cottages, tour operators, estate agents,
  property developments.
- **Mood:** composed, spacious, practical and architectural.
- **Signature:** the place, opened up and labelled. One large picture, map, cutaway or plan, with its rooms, routes or
  prices named where they are, and the title on plain ground or a solid panel, never on a busy photograph.
- **Fonts:** Playfair Display for headings and figures; Inter for facts, labels and text, in every look.
- **Colour:** limestone canvas and panel with a deep green action; each look colours the header, the panel and the key
  column as large areas.
- **Surface model:** space and hairlines; a 3:2 picture over a ruled ledger instead of a boxed card; near-square
  corners; no shadows.
- **Motion:** sections fade in at the standard pace.
- **Kits:**
  - Alder House (hotel, the default; Countryside): a bedroom on a sloping floor, over "The floors slope a little".
  - Seaward Cottage (holiday cottage; Coastal): the cottage cut open on sea-glass, each room named under it.
  - Open Trail Experiences (tours; Headland): five numbered routes on one map, beside a lichen column that is its key.
  - Harbour & Hill Property (estate agent; City Residence): a harbour town with a price standing over each home.
  - Stonewater Residences (development; Slate): the building, with one apartment's plan laid into its corner.
  - [Tern Quay](../themes/waypost/kits/tern-quay.ts) (residential watercolour course, the theme's
    own look) pairs a view and a sketch of the same boat. Compare tuition alone with a stay.
- **Looks:** its own (limestone); Coastal; Countryside (linen and olive); Headland (white, pine and lichen);
  City Residence (navy over mineral white); Slate (dark, with limestone lettering).
- **Its own components:** `hero.panorama`, `hero.town`, `hero.inset`, `hero.plans`, `hero.ground`, `stay.cutaway`,
  `stay.beds`, `stay.shelf`, `stay.welcome`, `listing.cards`, `listing.room`, `listing.house`, `listing.unit`,
  `trip.route`, `trip.itinerary`, `place.arrival`, `area.guide`, `floorplan.sheet`, `facts.band`, `notice.status` and
  `booking.panel`.
- **Layouts worth knowing:** entry layouts for a stay, a rental, a tour, a property, a unit and an update; a Progress
  log stacked like storeys, from the ground up.
- **Moves by family:**
  - `shell`: a header in the look's own colour with one full-height action; a dark footer hung from one rule.
  - `hero`, `intro`: ten arrangements of panorama, panel, facts and map; a town's homes priced where they stand, or in a
    row under an ordinary photograph; an inner title with its summary beside it, on a key column or in a ruled line.
  - `listing`: rooms, tours and homes compared on up to four labelled facts, with status in words and a price with its
    basis; homes for sale as low rows, three to a screen.
  - `trip`, `area`, `floorplan`: a tour's stops numbered on its own map; nearby places with their distances; plans at
    their natural ratio.
  - `media`: a large first picture over a ruled mosaic, or beside its heading on a panel of colour.
  - `contact`, `booking`: an enquiry beside a panel of colour or a key column; a band saying a request is no booking.

## Vantage (`vantage`)

In progress, MIT-0. Brief: `themes/vantage/BRIEF.md`. The spiritual successor to SiteOrigin's Vantage WordPress theme.

- **Audience:** small businesses that do several things at once: a printer that binds and sells, a hire firm with
  packages, a bike shop with a workshop and rides, a school with classes and fees. The people who once chose a broad
  WordPress theme and a page builder, who now want the same breadth calm and finished without a designer.
- **Mood:** calm, credible and broad: a well-run high-street business, not a startup or a magazine.
- **Signature:** a wide photograph of the work with one detail of it brought close in a circle that sits on the edge
  between two grounds; the same circle recurs on a directory's edge holding a picture, a short fact, a price or a date.
  Headings are light and turn bold for their second part ("Your PDF. **A real book.**").
- **Fonts:** Libre Franklin for headings (light, with a heavy turn); DM Sans for reading; Inter for figures. Each look
  brings its own display face.
- **Colour:** white and mist grounds, charcoal for the navigation band, footer and discs, and one action colour to a
  look (action blue in the theme's own).
- **Surface model:** flat grounds and hairlines; directories with a mist name column; square-cornered pictures, 4 px
  controls, true circles for details; no shadows on sections.
- **Motion:** none by default; colour changes on controls.
- **Kits:**
  - Foldwell Press (printers and bookbinders, the default; the theme's own look): the bench of cloth-bound books with
    the sewn spine in the circle; each trade its own section with prices.
  - Common Tongue (evening language school; Copybook): no photographs; the levels taught in a disc on the opening's
    edge, courses by level, the timetable with the fees.
  - Kestrel Event Hire (staging, sound and lighting; After Hours): dark, the stage beside the words with the faders
    in the circle; packages with prices in discs.
  - Morrow Cycle Co. (bikes, workshop and rides; Spoke): the workshop wall with the hub in the circle; a price menu
    and dated rides.
  - The Saturday School (art and garden classes; Orchard): the art room's table with a thumbprinted pot; classes by
    age, class times and a free first session.
- **Looks:** its own (white, mist and action blue); Copybook (cream, Fraunces, teal); After Hours (dark, Space
  Grotesk); Spoke (Plus Jakarta Sans, green); Orchard (Lora, clay).
- **Layouts worth knowing:** Timetable and Events page layouts beside the six Studio asks for; entry layouts for an
  article and an offer.
- **Moves by family:**
  - `shell`: an identity row with a practical line and one action over a charcoal band, the current page a white tab
    and only the band pinned; one charcoal bar on phones; a charcoal directory footer signed off with a bold turn.
  - `hero`, `intro`: the picture across the window (horizon) or beside the words, the detail circle on its edge; inner
    titles on mist with an optional circle on the lower edge.
  - `features`, `pricing`, `content`, `contact`, `team`: directories on a mist name column with a circle on the column
    edge; prices, step numbers and dates in discs.
  - `cta`: a statement band, light then bold, the action beside it.
