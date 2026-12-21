# Mullion

Mullion is a theme for people whose work is the thing being sold: photographers, architects, interior designers and
artists. The pictures lead, the interface steps back, and a visitor leaves having looked at the work for a minute
before reading a word. The name is the bar between panes of a window: a thin, structural line that holds a view in
place without competing with it. Mullion is that line, in the page.

Licence: MIT-0.

## Audience

- The sites: a portrait and commercial photographer's studio; a small residential architecture practice; an interior
  design studio; an illustrator or artist who takes commissions and sells originals and prints.
- Their visitors: prospective clients deciding in a minute whether this person's eye is theirs (a family planning a
  session, a homeowner commissioning a house or a room, an editor or gallery looking for an artist), then looking for
  how to start a conversation.
- What the owner types in: a handful of projects or series, each with a title, a place and a year, five to twenty
  pictures and a short note; a few services; a profile; a contact address. Nothing long, nothing technical.

## The idea

A photographic monograph. One large, uncrowded picture opens the page with a caption placed as a museum places a label.
The title stands level with the picture's top edge, the statement and the one action stand on its foot, and the caption
begins at the picture's own edge. One axis runs through the theme: three columns of words, nine of picture.

**The signature move** is that opening. It exhibits one named work: the caption's first words are the work's title, which an
owner can link to that work's page, and the page needs a single button. Below it, work can be hung by the shape
of each picture: a panorama takes the whole measure, a lone landscape nine columns with its label in the margin, and an
upright and a landscape stand as a pair on one line, large and small changing sides down the page.

Inside, each kit shows work by a measure of its own: prints at one scale, rooms by the amount of each finish, houses in
the weather of their site, and a portrait session by the moment after the pose.

Mood: quiet, exact, matte, emotionally direct. The interface has almost no colour of its own; the ground and the
pictures carry it. No frame, no shadow, and no type set straight on a picture: where words meet one, they stand on a
piece of the page cut into it or on a sheet laid over it.

## Four exhibitions

Each kit hangs its work differently, in a look of its own, and keeps that hang on its inner pages.

| Kit | Look | Ground and ink | The hang | Type |
| --- | --- | --- | --- | --- |
| Photographer | the theme's own values | warm grey paper `#f3f1ec`, charcoal green | three laughing swimmers filling the window under the header, the title on a corner of the page cut out of it | Plus Jakarta Sans 500, display size |
| Architect | `bright` | pure white `#ffffff`, near-black | one line of large type over a black brick house in snow, from edge to edge; its index a sequence of plates, each with its building's front drawn at one scale | Manrope 550, tight |
| Interior designer | `clay` | deep umber `#492d26`, ivory, apricot action | a large blue room with a red stair, and a clearly smaller pink one with a green armchair, standing on one line; on a phone the title stands beside the second | Plus Jakarta Sans 450 |
| Artist | `ochre` | painted wall `#dba63f`, midnight ink | one print of a moonlit greenhouse in a cream mat, centred on the wall, its label to the right on the line the print ends on | Plus Jakarta Sans 600 |

`paper` (mounting-board grey `#e1dbcd`, umber ink, light 400 headings) is a fifth look, for anyone: every picture is set in
a pale window mount (`space.mount`, `color.mount`), an even margin of board round the photograph, full on the picture a page opens on and a third of that where
pictures hang many to a page. Ochre keeps its wall for pictures: sections of words stand on a paler sheet (`color.sheet`).

Each inner page opens on a picture made for what that page says, and no picture appears twice on a page:

- **Photographer:** Services opens on a contact sheet of one session, one frame three times the size of the rest, and
  shows each kind of job arriving at the same hallway. About opens on a portrait printed as a test strip.
- **Architect:** Practice opens on the two architects looking into a model; Services on a section drawn in hard rain,
  over the question "How far should the roof go?"; Process on a model with its roof off, then one house in four stages.
- **Interior designer:** Services looks through three rooms, then sets seven sample trays, one tray and one sample on one
  worktop. Approach opens on one blue on two walls, then takes one wall through its four steps.
- **Artist:** Commissions opens close on the paint, then takes one print through four states. About opens on a print
  held up to the shore it shows.

No two Contact pages are one page. The photographer's starts over tea, the fields in two columns; the architect's is
pegged out with string on an empty site; the interior designer's asks what has to stay, beside a worn armchair; the
artist's keeps a place in masking tape beside a framed print.

## Materials

- **Faces:** Plus Jakarta Sans for everything. Display 500 at up to 52px, -0.028em; titles 31 to 44px; body 17px on 1.65;
  captions and labels 14px, a work's title 15px. Manrope is the Bright look's face. DM Sans, Inter and Lora are offered
  in Site styles.
- **Colour:** paper `#f3f1ec`, surface `#fbfaf7`, alternate band `#e8e5dc`, ink `#23271f`, quiet ink `#5b6056`, charcoal
  green `#3c4338` for the one filled button. `color.mat` is the mat round a contained work.
- **Space:** 128px between sections on a desktop, 24px from the header to the first picture, 20px between two pictures
  of a pair. Each look sets its own margins, gutters and mat (`container.gutter`, `grid.gutter`, `space.picture`,
  `space.mat`, `space.mount`, `space.opening`).
- **Shape:** pictures are square and unframed (`radius.picture`); buttons and fields 2px, or 0 in Bright and Paper. Bright's fields are
  single lines to write on (`space.field-edge`).
- **Pictures:** original, fictional, CC0 (`media/NOTICE.md`). Native proportions are protected: 3:2, 4:5, 3:1 and tall
  works are all first-class, and an artwork is never cropped.
- **Motion:** a fade on entrance; a picture's tone lowers under a pointer. Nothing moves.
- **Voice:** plain and specific. A label says what, then medium or place, then when.

## Moves by family

- `shell`: one near-invisible line, the name at the start, a short list of links and the enquiry as a text link, no rule
  under it. The footer is signed like a print: name and discipline in the rail, a one-line prompt and its text link on
  the picture's axis, then the links and the email, under a single rule.
- `hero`: `hero.split` is the opening described above, with axes for the side, the wall, the mat and an edge-to-edge
  plate, a picture that fills the window with the title cut into its corner, and an optional second picture, which stays
  clearly second. `hero.strip` is a portrait in steps of exposure, its title and words under it. `hero.screenshot` opens
  on one wide picture, on the page or edge to edge. `hero.centered` is type alone, set large, its statement beginning on
  the picture's axis.
- `intro`: a page title at the start and its line at the end of one row, over a hairline; used on an index and a
  project's title, and under an opening picture that carries no words.
- `blog`: `blog.posts` is the work index. Sequence hangs pictures by their shape as above; Masonry stands a row of works
  at one height, uncropped, captions on one line; Text is a ruled index. `blog.featured` is one large entry.
- `media`: `media.gallery` runs a project's pictures as plates and pairs, staggered, or in a grid, cropped or whole; as
  a story, each caption before its picture; or as a contact sheet from edge to edge, with a frame set large or none.
  `media.carousel` is a strip of one height.
- `content` and `features`: `content.media` sets a picture beside its words, which stand on its foot in a narrow rail and
  follow the heading in a wide one. Lists are ruled rows, never boxes.
- `contact`: `contact.form` has five arrangements (a title in a rail; two columns of fields under a large title; beside
  a picture; a sheet on the wall; pegged out on a picture of the ground), each with one line for a visitor who would
  rather write directly.
- Proof is hung like work: a featured quote at a title's size across nine columns with its speaker as the label in the
  other three, figures large under firm rules, names in the ink.
- `pricing.plans` lists services as ruled rows or hangs each under an upright picture. `features.grid` sets stages along one
  measured line, ticked like a drawing's dimension. `faq.list` opens row by row, beside a picture or alone, or shows every
  answer at once, in columns or on cards hung unevenly like wall labels.
- `data`, `stats`, `testimonials`, `cta`, `team`, `shop`, `block`: rows on hairlines, square
  corners, no card chrome. Proof appears only where an owner supplies it.
- **Collections:** a photographer's session runs frame by frame, each caption before its picture, and closes on the
  photographer's note. An architect's study opens on an ink drawing of its weather, then the building and the decisions
  behind it. A room opens on its finishes, edge to edge in the amounts it uses. An artwork hangs at its true size over a
  table, then is shown whole. An essay opens on one object. Indexes, and their category pages, hang the same way: two
  moments of each session, plates with their fronts drawn at one scale, rooms as bands of finishes, prints at one scale.
  A plain project still opens with its title and one line close above its pictures, the notes and facts after them.

Without pictures the theme is set type on hairlines: an opening keeps its full margins and its title, a work index
becomes a ruled list of titles at a heading's size, an opening's title half as large again, steps take the whole width, and a gallery with nothing in it is not shown.

## Its own components

Six, each for a job no shared component does. Everything else is an axis of a shared component: the work index is
`blog.posts` fed from a collection, and the gallery's extra layouts are axes of `media.gallery`.

- `hero.strip`: one photograph as a printer's test strip, too pale to too dark, one step right.
- `media.finishes`: a room's finishes edge to edge, each taking its share of the board.
- `media.room`: a room as a band, its picture beside up to three finishes, for an index.
- `media.sequel`: two whole pictures from one story at one height, the pose and the moment after.
- `media.wall`: a work at its true size over furniture of a known width.
- `media.work`: a work whose width is its share of the wall, so several in a row keep their scale.

## Kits

All four kits are fictional businesses with fictional work, sample pictures generated for the theme, and no invented
awards, clients, testimonials, ratings or counts. Each is for the `portfolio` and `business` site types.

- `mullion-photographer`: **Mira Field Photography**. Home, Work (the Projects archive), Project detail, Services (with
  the FAQ), About, Contact. Eight projects in three categories; three services; six questions.
- `mullion-architect`: **Fieldline Architecture**. Home, Projects, Project detail, Practice, Services, Process, Journal,
  Article detail, Contact. Seven explicitly fictional concept projects; two people; four process stages; three articles.
- `mullion-interiors`: **Stillform Interiors**. Home, Projects, Project detail, Services, Service detail, Approach,
  About, Contact. Seven concept interiors in three categories; three services; a four-step
  approach.
- `mullion-artist`: **Rowan Vale Studio**. Home, Work, Work detail, Commissions, About, Contact. Eight concept works
  in three series; one profile; commission process; the Work index has filters with a recovery state.

## How it differs

- **Foundation:** Foundation leads with a serif proposition beside a rounded, framed picture, and organises a page as
  services in cards. Mullion leads with one exhibited picture and its label, uses one sans at modest sizes, square
  corners, no frames, and organises by projects in sequence.
- **Ledger (Bramwell):** Ledger is a professional-services brochure. In Mullion the work is the navigation surface;
  explanation lives on the project and service pages, and the home page is a sequence of pictures with captions, not
  a list of offers.
