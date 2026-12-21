# Making the pictures for a theme

[Creation guide](CREATION.md) · [Placing content](CONTENT.md) · [Svelte components](SVELTE.md) · [Case studies](research/README.md)

A sample picture has two audiences. Someone choosing a kit wants to see what the business does. Someone
replacing the picture wants the page to keep working with the photo they have. Test both experiences while
there is still only one picture to change.

## Start with the claim

Describe the one thing the viewer must notice. “An interior” could mean any of a thousand rooms.
[Foundation](research/services.md#foundation) needs a hand adjusting a stool *in a model of a kitchen*.
The cut edge of the model tells the viewer what the business offers. If the phone crop loses that edge,
more pixels in the stool will do little good.

For each site, decide what is fixed across its pictures. Choose the subject, location, light direction,
viewpoint, palette, recurring shapes and any marks, people or products which have to match. Give the lead
picture a job and each supporting one a different question. Hunt for actual placements in the kit, layouts,
patterns, fixtures, collections, shop samples and gallery. Where a card opens an enlarged work, inspect
both the crop and the whole original.

### A working shot list

Here is a possible set for the [Pressroom exercise](CREATION.md#worked-spec-for-pressroom). These are
proposed IDs and directions, separate from the live catalogue. Keep the essential plan in the brief.
Put prompts, reference images, trials and rejects in `.tmp/new-theme/<id>/art/`. Check the source and rights
of each input before including it in a brief or sending it to a tool.

| ID and use | What has to read | Frame and safe area | If omitted or replaced |
| --- | --- | --- | --- |
| `two-pulls`, Home | Two ink colours meet in one print | Wide overhead view. Keep the overlap and a white paper corner within the central square. Words in the adjacent column | Facts and action start earlier. A single ordinary photo uses the same figure |
| `first-pull`, class step | The same blue arc before the red pass | Match camera, arc, paper edge, bench and shadows. Leave the opposite half plain | Order and step description stay in live text |
| `finished-print`, session and list | The thing a beginner takes home | Full sheet on detail. Central overlap alone works on a small square card | The list still names level, date and fee |
| `studio-entrance`, visit | Which entrance faces the courtyard | Horizontal photo, keep the door and threshold together | Directions and access information remain on the page |

Add columns for source, reference version, actual file, intrinsic dimensions, alt text, people accountable
for approvals, reuse sites and the state of each crop. Plot where copy, controls and masks *could* extend
under long text. A useful shot list also says **what can be lost**. Here a corner of the bench may go,
the intersection of the inks must stay.

### When the pictures tell one story

A kit can keep rendering after an owner swaps its pictures while the explanation stops making sense. One
replaced picture is easy to judge. A sequence fails between pictures: a before needs its after, a heading
sits on a wall painted to match, a caption names what the last frame proves. Plan the whole sequence the
way the shot list plans one picture, then try it with the photos an owner actually has.

For each sequence, write down four things before drawing the first frame.

1. **The visitor's question** the pictures answer together, and the next action they lead to.
2. **Which pictures depend on each other.** Name the shared camera, object, wall colour or position, and
   anything placed over a picture that only lines up with this one.
3. **What has to stay in the crop** at each width, including placement styles such as a focal point set
   for this subject.
4. **Which words, captions and links change** if the pictures go: copy that claims what the pictures
   show, an anchor others link to, a label printed over the picture.

Two published kits show both kinds of sequence. Millbrook Interiors
([Foundation Business](../themes/foundation/kits/business.ts)) builds its sequence from placed components
and plain elements. Northline Advisory ([Bramwell Consultant](../themes/bramwell/kits/consultant.ts))
builds its opening from plain elements alone, with a label laid over a photograph.

| | Millbrook Interiors | Northline Advisory |
| --- | --- | --- |
| Question and next action | Can I see a room before paying to build it? **Start a project**, then the fee list's **Request a call**, both to `/contact/` | Why does every quote wait for one person, and can that change? **Discuss your needs**, then **Read the installer’s story** |
| Pictures that depend on each other | `model` (a hand sets a stool in a card kitchen), `corner-square` and `corner-round` (the same card island before and after the cut, same camera), `green-kitchen` (that curve, built) | `queue-above` (plain wall in the queue's paint, behind the heading), `queue-door` (the queue at one yellow door), `queue-gone` (the same wall, one person left) |
| What stays in the crop | The hand, the stool and the cut card edge. A phone holds the model wall to wall (`objectPosition: 24% 50%`). Both corner shots keep the island's end | The door at the right edge, which both crops anchor at `100% 50%` (12:5, and square for the second scene on a phone), and calm wall on the left for the words |
| Words and links that depend on them | The lead (“Move a stool… It is still only card”), “This corner would have caught your hip”, “So we cut it off”, “Then, at full size”, “The curve you walk past is the one you tried”, the `#work` anchor | The **Owner** door plate, set in `vw` over the painted door; “Now only the exceptions wait”, set on the empty wall; the heading's contrast, which the paint supplies |

#### The same Home four ways

Each kit's Home was rendered with its shell, in its own look, at 360 and 1280 px, in four states: the
sample art; ordinary unrelated photos from the same theme (one of them a portrait) with every word
unchanged; no pictures and a longer first heading; and the owner fallback below. The pages were made with
`starterProject` and `renderCases` ([capture-project.ts](../scripts/capture-project.ts)). The ordinary
photos were substituted before rendering, with their own alt text and every visible word kept. The empty
and fallback states changed the Home page's values as an owner's edit does. Positions are the top of the
first action in a 900 px tall window. The sheets run through the sequence and the action after it.

![Millbrook Interiors Home at 1280 px in four states: sample art, ordinary photos, no pictures with a longer heading, and the owner fallback](images/replace-pictures-millbrook-desktop.webp)

![The same four states at 360 px](images/replace-pictures-millbrook-phone.webp)

- **Ordinary photos.** Nothing moves: **Start a project** stays at 704 px on the phone and 729 px on the
  desktop. Everything the page claims breaks. The desktop panorama keeps the focal point set for the model,
  so the portrait loses its lamp and shows a side table and an armchair. A desk and a staircase sit
  under “So we cut it off”. A dining room follows “The curve you walk past is the one you tried”.
- **No pictures, longer heading.** The Split hero collapses as designed. The four-line heading lifts
  **Start a project** to 460 px on the phone and 488 px on the desktop. The corner pair is plain elements, so clearing them
  publishes two empty placeholder frames beside the words about the cut. Clearing a plain picture does
  not remove it. In Edit, Studio still shows them so they can be selected.
- **Owner fallback.** One photo in the Split hero's **Picture layout → Inset portrait**, a heading and
  lead that no longer mention card, the **The corner** layer deleted as a whole (deleting one picture
  leaves the grid's reading order wrong), and the **Showcase hero** kept for one finished room, with words
  about that room. It keeps the `#work` anchor; if it goes, move the anchor to what replaces it. In each
  placement's Style → Part menu, reset every part the kit changed, at every size. For the Split hero
  that is **Image**, **Container**, **Heading** and **Supporting text**, set for the model. For the
  Showcase hero it is **Whole showcase hero** (its top padding, taken off because it followed the pair),
  **Heading** and **Picture crop**, which is square on a phone for the kitchen.
  **Start a project** sits at 797 px on the phone, inside the first 900 px screen, and 672 px on the
  desktop. **Request a call** follows in every state.

![Northline Advisory Home at 1280 px in the same four states](images/replace-pictures-northline-desktop.webp)

![The same four states at 360 px](images/replace-pictures-northline-phone.webp)

- **Ordinary photos.** **Discuss your needs** stays at 321 px on the phone and 227 px on the desktop.
  The white heading and lead lose their contrast over the bright parts of an office photo, and “Now only
  the exceptions wait” over a clock, with its link too on the desktop; on a phone the link sits below
  the picture on solid ground. The **Owner** plate floats over an empty desk.
- **No pictures, longer heading.** Bramwell hides an empty plain picture, so the queue's wall collapses
  and takes the plate with it. The heading falls back to the section's solid ground. The five-line phone
  heading moves **Discuss your needs** to 402 px, and 374 px on the desktop. This state clears every
  picture placed on Home, so the advisers' portraits fall back to their initials. The case study cards
  keep their pictures, because they come from the collection. **Read the installer’s story** stays below
  the result in every state.
- **Owner fallback.** Clear the three queue pictures instead of swapping them (the layers **The wall
  above**, **The queue → Picture** and **The same wall, afterwards → Picture**), keep the portraits, and
  make the result heading a statement that stands alone, such as “Estimators now send routine quotes
  themselves”. The installer link still fits, and the positions match the sample's. On a phone that heading keeps the half-width column set for
  sitting beside the door, so keep it short.

#### Give the owner a way to choose

A replacement needs a decision, not a better photo. Offer the simpler composition with what the theme
already has, and say when to choose it:

- **A variant that holds any photo.** Foundation's Split hero offers **Inset portrait** and **Original
  proportions**. Bramwell's **Framed picture hero** offers **Picture crop → Whole picture** and
  **Portrait**.
- **A designed empty state.** Both Split heroes drop the picture's space when it is empty. Clearing is the
  right edit for Northline's opening, because Bramwell's base styles hide an empty plain picture from
  visitors. Foundation's do not, so a plain picture there is deleted with its words.
- **An existing section or pattern.** Three unrelated photos become three examples, each with its own
  caption, as the fallback above does with one. To keep the process, insert Foundation's **Process and a
  call to action** in place of **The corner** and tell the steps in words. Check its button: it starts
  as **Book the first visit**, linked to Contact.

Write the help where Studio shows it. Read from the source of the pinned Studio
([`135299bf2`](https://github.com/siteorigin/studio/commit/135299bf2ab71601ab7fa6ff32865e2b47c8ea2a)):

| Where the help is written | What the owner sees |
| --- | --- |
| `description` of a text, single-choice, link or switch property | An info button beside the field's label ([`scalar-field.tsx`](https://github.com/siteorigin/studio/blob/135299bf2ab71601ab7fa6ff32865e2b47c8ea2a/src/renderer/src/panels/prop-editors/scalar-field.tsx#L174-L175)). Foundation's **Picture layout** already says “Choose Original proportions for a picture that must stay whole.” Its options show their labels alone, so the advice goes in the field's own description. A multiple-choice field shows its description under the choices |
| `description` of an image property, or of a collection's image field | Not on the image card, in the Inspector or the entry editor: the card gets the label alone. Only developer mode's **View source → Properties** shows a component's, and **Collection settings** a field's (as **Hint (optional)**). Write it anyway, and put the same advice in a visible choice and the handover. See [Studio gaps](studio-gaps.md#boundaries-that-still-matter) |
| A plain `b.image` element | No help text. Its `name` labels the layer in Layers and the Inspector, so name what it is for: “Before”, “After”, “The wall above” |
| The handover | The route, the layer names and what to do with unrelated photos |

Sample wording for each concern, to adapt to the field and the theme's own words:

- **Shape.** “A wide photo, about 3:2. A phone crops it square: check the subject stays in. For a tall
  photo choose Picture layout → Inset portrait.”
- **Focal area.** “Set Image focus on the detail to keep. The sample's focus was set for the sample: reset
  it after choosing another picture.”
- **Transparency.** “A transparent PNG or WebP of the object alone sits on the section colour. A photo with
  its own background belongs in an inset layout.”
- **Background.** “The heading sits on this picture. Choose one with calm, dark space on the left, or
  clear it to put the heading on the section's colour.”
- **A simpler composition.** “These two pictures show the same corner before and after. With unrelated
  photos, delete The corner section and describe the change in words.”

## Choose the medium

| Need | Make | Study |
| --- | --- | --- |
| Proof of scale, an object in use, a process or a particular place | An original fictional scene with one legible incident | [Waypost's listing](research/places.md#waypost), [Bramwell's queue](research/services.md#bramwell) |
| Art that changes silhouette with the layout | A cutout with real transparency and a safe alternate layout | [Cruet's fork](research/places.md#cruet), [Solway's openings](research/services.md#solway) |
| A controlled shape, mark, map or repeatable graphic | Draw it once, reuse the same source, keep destinations in live links | [Rondo](research/products.md#rondo), [Purlin](research/services.md#purlin) |
| Legible software, exact annotations or a consistent sequence | Render a specimen from structured data in the browser | [Stator](research/products.md#stator) |
| A selectable date, price, menu, heading or action | Use editable type, elements or a component with real state | [Tenure](research/services.md#tenure), [Pavilion](research/places.md#pavilion) |

### Direct a photograph

For a new fictional scene, use the available image generation skill. With Codex, use the built-in image tool
by default. Describe one deliverable per image. Generate the difficult shot first. Open the result, put it in
the actual frame, inspect, then change one variable at a time. Copy just the selected source into the theme.
If the tool is unavailable, keep the shot list, prove the empty state, record the missing art and follow
the tool's fallback instructions. Never put an unapproved substitute in the pack.

A prompt should specify the **picture**. Let the page provide its own type, framing and surrounding colour.
Here is a first direction.

> A single overhead photograph of an unbranded printmaker's bench. One warm white sheet, its deckled
> bottom edge visible, carries a cobalt arc crossed by a vermilion circle. A translucent dark crescent
> is visible exactly where the inks overlap. The print is freshly pulled. One small blue ink roller at the
> far right establishes scale. Soft daylight from the upper left, short shadows, a little paper fibre.
> Landscape framing. Keep the intersection and the near corner of the sheet inside the centre square.
> The bench continues out of frame. No lettering, logo, interface, border or collage.

Read the image at thumbnail size and again at full size. If the inks appear to be two opaque discs, adjust
that physical detail before changing the whole composition. Compare the drawing to the actual technique an
owner would describe.

### Make a companion shot

Use the approved image as an **edit reference** when identity matters. State what is invariant and which
part changes. Preserve a clean copy of the reference. An independent generation from the same words can
produce a different room, hand, product or mark.

> Keep this exact camera position, deckled sheet, blue arc, bench grain, roller, crop and lighting. Show
> the earlier step. Remove the vermilion pass and its dark intersection, leaving the blue arc uninterrupted
> and the paper beneath otherwise blank. Nothing else moves.

Alternate the two shots at the same size. Check the corners, shadows, scale, number of objects and geometry.
Where registration must be exact, draw the shapes once as separate layers and produce both states from
the same source. [Rondo](../themes/rondo/media/) corrected identities across applications and reconciled
the corresponding names, captions and descriptions ([`a82f3c196`](https://github.com/siteorigin/studio-themes/commit/a82f3c196969c2f9c3c338b7af4c72a2d1e7dd76)). Redrawing the mark from a description
for each mockup invites drift.

### Cutouts and illustrations

Ask for a transparent background explicitly and request transparency in the tool. Describe the silhouette,
direction of entry, where the shadow belongs, and the area that must stay clear. Preserve the alpha channel.
Inspect against white, black, the brand ground and a dark variation. Check for a solid rectangle, a painted
checkerboard, white fringe, clipped handle, missing contact shadow and transparent padding that displaces
the subject. Inspect actual pixels after the release conversion too.

[The forkful source](../themes/cruet/media/forkful.webp) measures 2124 × 708. The
[component](../themes/cruet/components/hero.split/HeroSplit.svelte) uses its roughly 3:1 shape as a signal
in the automatic treatment. Food occupies the first third and type fits under the handle. Another shape
sits above the words. A replacement panorama might also be 3:1, so try one **without** that clear space and
check the manual choice to separate the two. For a laid table the same component accepts a separate tall
`phoneImage`. Use a second composition when the story needs it and the inspector can explain it.

For an illustration, start with the essential contour. Reduce the number of shapes until the subject reads
in the smallest view. Compare [Broadsheet's bridge](../themes/broadsheet/media/crossings-bridge.png) with
[the finished phone opening](research/publications.md#broadsheet). An art direction for a companion could
specify one flat ink, no text, a single strong span and a boat far enough from the extremities to survive
the crop. Keep any title, link and dynamic label editable.

### Draw software as software

[Stator's screen sources](../themes/stator/media/screens/) share invented data and draw real type in HTML
and CSS. The same product needs different views for an opening, feature row, tab, phone and detail. Pick the
task, number of visible columns, one changed value, selected item and clipping boundary for each view.
At small sizes, show a smaller part of the task at readable scale.

```sh
mkdir -p .tmp/stator-proof
npx tsx --tsconfig tsconfig.json themes/stator/media/screens/render.ts timeline --out .tmp/stator-proof
```

Inspect `.tmp/stator-proof/taskline-timeline.jpg` beside
[the registered image](../themes/stator/media/taskline-timeline.jpg). The selector matches an ID suffix.
With no `--out` the renderer writes into the theme. Use the comparison folder when learning from it.
The [source](../themes/stator/media/screens/render.ts) waits for the fonts, renders at the intended CSS
size and captures a larger raster. Keep the same task names and counts on the surrounding pages. A picture
of a control should read as an example. A visitor action needs a working control outside the picture.

## Choose the crop

1. Measure the **frame** at the widths where the layout changes, including the narrowest column into
   which the component can be inserted. Record width, height, fit, focal point, overlay and breakpoint.
   A full-width section can contain a very narrow picture.
2. For `cover`, place a rectangle of the frame's shape over the source. Mark what gets cut on both axes.
   Aim first at the part that explains the claim. Use a placement's focal point for a specific shot. For
   a fixed work such as a print, plan or product interface, consider showing the whole image with space
   around it. A helpful [Foundation example](../themes/foundation/kits/business.ts) gives two images of
   a corner different phone positions.
3. **Estimate the pixels being painted.** For a source of width `W` and height `H` covering a frame
   `w` by `h`, the uncropped picture occupies `max(w, h × W / H)` CSS pixels across. Multiply that by
   device pixel ratio to estimate the ideal source width. A 3:1 panorama covering a 320 × 320 square
   paints 960 CSS pixels across. At 2× that asks for about 1920 source pixels, although the visible
   frame is only 320 wide. This estimate assumes uniform scaling and no additional zoom.
4. Inspect the generated `srcset`, `sizes` and `currentSrc` on a built site. Compare the **encoded
   dimensions of the selected file** with that estimate and what the original can supply. Check a fresh
   load at each width so the browser has a fair choice. Avoid both blurry crops and downloading a
   full-page photograph for a small uncropped thumbnail. [Mullion's hero](../themes/mullion/components/hero.split/HeroSplit.svelte)
   accounts for the extra width ([`74a47ffc6`](https://github.com/siteorigin/studio-themes/commit/74a47ffc6c10275b2708c5ef881d22f77a0184ce)). Its full artwork view also needed an original when
   the available copies were too small ([`7907222b9`](https://github.com/siteorigin/studio-themes/commit/7907222b9395ffe8535c3ade1983cef341081924)).
5. If the overlap, face or explanatory part still disappears, change the crop, art direction or layout.
   Let the phone use a different shot when a placement supports it. When the picture needs to say two
   different things, put the second detail on the next page. Do not assume the owner has a second file.

For Pressroom, mark the central intersection, arc end and paper corner in the first proof. Try it at the
catalogue size, as a full-width banner, in a square card and in a narrow column. If the step sequence
loses the blue arc, show each step whole. On the card the overlap alone may be enough.

## Put it in the pack

### Files and rights

Use original, fictional material cleared for redistribution and dedication under **CC0-1.0**. This is the
[Studio's first-party sample licence](https://github.com/siteorigin/studio/blob/e1977f9637ba997d76d75511ab215c828f57cc1a/src/catalogue/content.ts#L104), independent of the theme's
code licence and the fonts' licences. The files become assets people can publish and reuse elsewhere.

- Keep the theme self-contained. No real clients, people, products, locations, endorsements or borrowed
  logos. A reference for lighting does not give permission to redistribute the photograph. If rights or
  provenance are unresolved, keep that asset out and record the gap.
- Write `themes/<id>/media/NOTICE.md` to match the actual set. Identify original drawings, rendered screens
  and their source material accurately. See [Stator's notice](../themes/stator/media/NOTICE.md) and
  [Cruet's notice](../themes/cruet/media/NOTICE.md). A media notice covers the media it describes.
- Use a JPEG, PNG or WebP with the right extension. Keep transparency where needed. Set orientation
  correctly in the pixels, strip private metadata, keep enough resolution for the largest intended crop
  and avoid repeated lossy saves. Keep the useful source and any reproducible drawing code. Exclude
  alternates, large unused originals, private inputs and contact sheets.
- Use stable, unique IDs describing the subject. Prefer `finished-print` to `hero-3-final-new`. If replacing
  a file in place, find **every** use of the ID and reconsider alt text, visible captions and crop settings.

### Register once

An illustrative record for the finished sheet in `media/index.ts` follows. Add it to the scaffold's exported
media array. Resolve from the module so it works when built from another directory.

```ts
import { fileURLToPath } from 'node:url';
import type { PackMediaSource } from '@catalogue/pack';

export const PRESSROOM_MEDIA: PackMediaSource[] = [
  {
    id: 'finished-print',
    src: fileURLToPath(new URL('./finished-print.jpg', import.meta.url)),
    name: 'Two-colour print',
    alt: 'A cobalt arc and a vermilion circle meet in a dark crescent on white paper',
    license: 'CC0-1.0'
  }
];
```

Trace [Foundation's registry](../themes/foundation/media/index.ts) through
[content](../themes/foundation/content.ts) into [the pack](../themes/foundation/pack.ts).
Use the field's actual type.

| Context | Value |
| --- | --- |
| Image property in a kit, layout or pattern | `sampleImage('finished-print')` from `@catalogue/content-dsl` |
| A different meaning in this placement | `sampleImage('finished-print', 'The final print after the red pass')` |
| Field expecting an asset ID, such as an entry's featured image | `sampleRef('finished-print')` or `'@media:finished-print'` |
| Image property inside `fixtures.json` | `"image": { "assetId": "@media:finished-print", "alt": "The final print after the red pass" }` |
| A component just inserted into an empty project | A valid empty image value, with a considered empty arrangement |

Describe what the picture contributes here. A caption can name the work, year or price. Alt text might
describe what the viewer needs to compare. Check the result in the DOM. Studio's reference resolver
fills missing **or empty** placement alt text from the media record. Passing an empty string alone will
not make an informative sample decorative. Check that a genuinely decorative treatment contributes no
duplicate spoken label and a linked image still has an accessible destination.

Use `SoImage` and the [runtime contract](SVELTE.md). Supply an honest `sizes`, pass the placement's
`so_eager` where appropriate and bind `frame={so_px?.media}` for a compatible picture part named `media`.
Keep the part, actual visible frame and editor target together. Reserve a stable shape for loaded content.
Without an asset, release unnecessary space, restore the reading order and maintain contrast. A special
treatment must survive switching to an unrelated ordinary photo.

## Check the catalogue pictures

For [published themes](../themes/index.ts), reproduce the unsigned **Kit pictures** check before
waiting for a release. It draws first screens and full pages with the release renderer, using the
commit's UTC date. A session moving from upcoming to past can change the result on a later commit.
Run the selector on committed changes and use the theme and shard it reports. Omit `--shard` to
check a whole theme. The following runs the whole of Broadsheet.

```sh
npx tsx --tsconfig tsconfig.json scripts/kit-picture-themes.ts origin/develop
npm run kit-pictures -- --only broadsheet
```

- [Selection](../shared/theme-reach.ts) takes the theme folder and imports, new publications and
  shared rendering inputs into account. Studio pin, lockfile, tsconfig or drawing code can
  affect every theme. A green run with no selected themes has drawn nothing.
- [Shards](../shared/kit-pictures.ts) contain whole kits. To repeat a job, copy its exact `--shard i/n`
  after `--only <id>`. Check the failure's kit, page, style and screen. Keep the same inputs, inspect
  the named page with its shell and repeat the failed job. The reusable picture cache lives under
  `.tmp/kit-pictures/<id>/`.
- A successful draw says nothing about a chopped headline or a misleading crop. Compare the first
  screen with the rest of the page. For in-progress themes keep using the captures, Studio and
  preview checks below. Once listed, check the actual catalogue pictures too.

### A page longer than its preview

A full-length capture is a preview of the page, and can stop before the page does. Studio draws it at
2× and cuts it at 8,191 CSS pixels on a phone (390 wide) and 8,000 at desktop width (1280), where a
WebP picture ends, at the end of a section a little above that, or higher still to keep the picture
within 4 MB ([`CAPTURE_VIEWPORTS`](../studio/src/catalogue/content.ts)). Long phone pages reach the
limit first: a page's sections stack there, so the same Home that fits at desktop width can be cut on
a phone.

Studio records the cut in the picture's alt text, which the release's previews file publishes: "the top part
of the … page" for a cut capture, "the whole … page" for a complete one. The gallery reads that
sentence ([`renderExtent`](../catalogue/site/page.ts)), never the picture's height, and says
"Preview ends here. The page continues." under a cut one. A kit's Home with only a cover is said to
show only the first screen. The catalogue's picture records have no field of their own for the cut, so
the sentence is the only sign of it.

Keep the page's design independent of the limit. Don't shorten a page, or move its footer up, to fit
the preview. To see the whole page, render it from the source with its shell (each width photographed
whole), or check it as Studio exports it:

```sh
npm run capture -- --theme <id> --starter <kit> --shell --widths 390,1280
npm run studio:check -- <id>   # kit pages exported and photographed whole at 1280 and 390 px (40 a case by default)
```

## Inspect the delivered result

The quick capture uses [source dimensions and source files](../shared/media.ts). The
[Studio build](https://github.com/siteorigin/studio/blob/e1977f9637ba997d76d75511ab215c828f57cc1a/src/main/packs/build.ts#L132-L152) rotates as needed, fits inside 2400 × 2400 without
enlarging, then encodes `media/<id>.webp` at quality 80. Compare the shipped file too. Small type, brush
edges, transparent shadows, fine ink lines and cropped originals are particularly sensitive. A source
larger than 2400 or rotated by metadata can look different in these two paths.

```sh
npm run capture -- --theme cruet --component hero.split
npm run capture -- --theme cruet --starter juniper-table --shell
npm run capture -- --theme cruet --starter juniper-table --shell --no-variation
npm run audit -- --theme cruet --starter juniper-table
npm run build -- --only cruet
```

Then use [both Studio imports](STUDIO.md#checking-a-theme-agents-or-before-a-pull-request).
`studio:check` omits samples by default. Repeat with `--sample-images`, preserving the first report before
the next run. `--no-variation` changes tokens. It does **not** remove images. A shop's sample catalogue is
a separate [audit choice](../.agents/skills/theme-audit/SKILL.md).

Before accepting a set, compare the following at actual size, on a phone and as small thumbnails.

- **Physical plausibility.** Count hands and trace objects to their ends. Check mirrors, contact points,
  shadows, perspective and continuity. The Solway correction ([`9f8ea215f`](https://github.com/siteorigin/studio-themes/commit/9f8ea215f65912cbe7a38e238075bfaf71ebd714)) and Purlin's revisions
  ([`a429f558b`](https://github.com/siteorigin/studio-themes/commit/a429f558baf1894a0aa626a9ac0ffc0ddf5ff7e5), [`f12afa559`](https://github.com/siteorigin/studio-themes/commit/f12afa559992d176eade9d9fd8bd02e5eed78a57)) are reasons to zoom in even on secondary pictures.
- **Truth across pages.** Match the picture to the menu, dish, room, product, map, material, stated colour
  and opening hours. Compare the listing, gallery, entry, caption and alt text together ([`94eddee75`](https://github.com/siteorigin/studio-themes/commit/94eddee7558eacbc8a25e6f2f393a76b3f53639b)).
- **Reading and interaction.** Check every overlay on the darkest and lightest likely replacement. Try the
  actual viewer, next and previous items, close, keyboard focus, touch, a long caption and a missing one.
- **Import and export.** Test a new project twice. Replace a sample with a portrait and a wide image.
  Clear it. Look for a blank strip, stranded shadow, orphan caption, stale alt text or hidden action.
  Swap a whole sequence too, and read its words again ([the worked example](#when-the-pictures-tell-one-story)).
  Inspect network failures, the real generated file, the gallery cover and the full exported page.

Record the picture ID, placement, look, width and decision after a correction. That lets a future change
preserve what the viewer needs to see without preserving an accident of this particular crop.
