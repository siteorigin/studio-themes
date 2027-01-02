/** Every text style the themes define, whose metrics the base stylesheet adjusts for other scripts. */
const TEXT_STYLES = ['display', 'h1', 'h2', 'h3', 'h4', 'lead', 'body', 'small', 'eyebrow', 'stat', 'button'];
/** A class ending in `suffix` anywhere in an element's class list (a component's scoped class may follow it). */
const ends = (suffix: string) => `:is([class$='${suffix}'], [class*='${suffix} '])`;

/**
 * Where a section paints a dark or brand ground, the colours drawn straight on it (focus rings, links, text buttons,
 * check marks and the primary button's fill) switch to the ground's own text colour, which the theme keeps readable
 * there. Sections and the light cards inside them start afresh, so a white card in a dark section keeps the theme's
 * colours. The cards are known by their list-item part names (features cards) or by so-surface (pricing plans,
 * contact methods), which a copy of the section keeps, in the part class the generator writes first; the sections'
 * transparent listing cards are not list items, and a code component's own list items keep the ground's colours.
 * A Call to action, whose tone paints its panel rather than its band, sets these on its own panel.
 * The ground's colour itself is the fill of a runtime table's pinned row headings (--so-table-pin-fill), which must
 * hide the values scrolling under them: a soft, dark or brand ground's own colour, and the page's elsewhere.
 * All four lists match with no specificity, in this order: light, soft, dark, brand.
 */
const SURFACES = `:root {
  --so-inverse-link-hover: color-mix(in srgb, var(--so-color-on-inverse) 75.3%, var(--so-color-accent));
  --so-link-hover: var(--so-color-brand-strong);
}
:where(
  [class*='--tone-'], .so-surface,
  .so-form, .so-overlay
) {
  --so-link-hover: var(--so-color-brand-strong);
  --so-surface-ink: initial; --so-surface-ink-text: initial; --so-surface-ink-hover: initial; --so-table-pin-fill: initial;
  --so-surface-ink-secondary: initial; --so-surface-ink-secondary-edge: initial;
}
:where(${ends('--tone-muted')}) { --so-table-pin-fill: var(--so-color-surface-alt); }
/* Use the accent on the inverse ground. */
:where(${ends('--tone-inverse')}) {
  --so-link-hover: var(--so-inverse-link-hover);
  --so-surface-ink: var(--so-color-accent);
  --so-surface-ink-text: var(--so-color-inverse);
  --so-surface-ink-hover: color-mix(in srgb, var(--so-color-accent) 84%, var(--so-color-on-inverse));
  --so-table-pin-fill: var(--so-color-inverse);
  --so-surface-ink-secondary: currentColor;
  --so-surface-ink-secondary-edge: color-mix(in srgb, currentColor 52%, transparent);
}
:where(${ends('--tone-brand')}) {
  --so-link-hover: var(--so-surface-ink-hover);
  --so-surface-ink: var(--so-color-on-brand);
  --so-surface-ink-text: var(--so-color-brand-strong);
  --so-surface-ink-hover: color-mix(in srgb, var(--so-color-on-brand) 88%, var(--so-color-brand));
  --so-table-pin-fill: var(--so-color-brand);
  --so-surface-ink-secondary: currentColor;
  /* A step stronger than on dark: a lighter brand colour (Terracotta's, Night's) leaves less room for the 3:1 edge. */
  --so-surface-ink-secondary-edge: color-mix(in srgb, currentColor 56%, transparent);
}`;

/**
 * A section's root (any component's, in any copy of it) whose tone paints the whole band, untouched by the placement's
 * own styles (which could give it another ground). A Call to action's tone colours its panel, not its band, so it is
 * never taken for a neighbour on the same ground. Signs own their lower edge.
 */
const SECTION_ROOT = `section.so-section:not([class*='so-o-'], .cta, .hero, .intro)`;
/**
 * Two neighbouring sections on the same tone, the second of which joins the first one's band, unless the first keeps no
 * padding or the second's author chose its room: a spacing or height option other than the standard one (a Section's
 * Compact, Spacious, Medium, Tall or Fills the screen, whose content is placed within that room), or padding of its own
 * (any style the placement sets on its root gives it an `so-o-` class, which SECTION_ROOT leaves out). The author's
 * choice is the one a reader of the inspector sees, so it is the one that holds.
 */
const EXPLICIT_SPACING = `:is([class*='--spacing-']:not(${ends('--spacing-default')}), [class*='--height-']:not(${ends('--height-default')}))`;
const SAME_TONE = ['default', 'muted', 'inverse', 'brand']
  .map((tone) => `${SECTION_ROOT}${ends(`--tone-${tone}`)}:not(${ends('--spacing-none')}) + ${SECTION_ROOT}${ends(`--tone-${tone}`)}:not(${EXPLICIT_SPACING})`)
  .concat(
    // A Call to action's band is always the page's ground, whatever its panel's tone, so it joins a default section
    // before it as a default section would.
    `${SECTION_ROOT}${ends('--tone-default')}:not(${ends('--spacing-none')}) + section.so-section.cta:not([class*='so-o-'], ${EXPLICIT_SPACING})`
  )
  .join(',\n');

/**
 * An edge-to-edge Call to action band on the same tone as the section before it continues that section's ground, so the
 * band's own top padding is dropped and the two read as one interval apart, as two joined sections do.
 */
// The muted invitation uses the sign colour, distinct from the paper of a muted section.
const BAND_AFTER_SAME_TONE = ['inverse']
  .map((tone) => `${SECTION_ROOT}${ends(`--tone-${tone}`)}:not(${ends('--spacing-none')}) + section.so-section.cta.cta--frame-band${ends(`--tone-${tone}`)}:not([class*='so-o-']) .cta__panel`)
  .join(',\n');

/**
 * Every tab's panel shown at once, each under its tab's label, without the row of tabs: in print, and on screen inside
 * `root` where no script runs. (Pricing's billing switch leaves itself out in both, in its own styles.)
 */
const ALL_PANELS = (root = '') => {
  const r = root ? `${root} ` : '';
  return `  ${r}.so-tablist:not(#so-print) { display: none !important; }
  ${r}[role='tabpanel'][data-tab-label]:not([data-tab-label=''])::before {
    content: attr(data-tab-label); display: block; grid-column: 1 / -1; flex-basis: 100%;
    margin-block-end: 0.5em; font-weight: 600;
  }
  ${r}[role='tabpanel'] + [role='tabpanel'] { margin-block-start: 1.5em; }`;
};

/**
 * The reset, document defaults and primitive styles every built-in theme shares: the buttons, links and check lists,
 * the colours drawn on dark and brand grounds, the image viewer, the carousel controls, reduced motion and print.
 * A theme's stylesheet starts with its own title line, then this, then any rules of its own.
 */
export const SHARED_BASE_CSS = `*, *::before, *::after { box-sizing: border-box; }
html { -webkit-text-size-adjust: 100%; text-size-adjust: 100%; scroll-behavior: smooth; }
/* A placement's styles for a code component are important; ":not(#so-motion)" (an id no element has) gives the
   reduced-motion rule an id's weight, so it still wins over them. A duration alone would set every property of every
   element moving, its type size among them, and a page could be drawn for a moment at a size it was leaving: so only
   an element that names what it moves has anything to move. */
@media (prefers-reduced-motion: reduce) { html { scroll-behavior: auto; } *, ::before, ::after { transition-property: none; } :not(#so-motion), :not(#so-motion)::before, :not(#so-motion)::after { transition-duration: 0.01ms !important; animation-duration: 0.01ms !important; } }
body {
  margin: 0;
  background: var(--so-color-background);
  color: var(--so-color-text);
  /* The Body text style whole, so a change to it in Site styles reaches every passage that inherits it. */
  font-family: var(--so-text-body-family);
  font-size: var(--so-text-body-size);
  font-weight: var(--so-text-body-weight);
  line-height: var(--so-text-body-line-height);
  letter-spacing: var(--so-text-body-tracking);
  /* A word wider than its box (a display heading or an email address at a visitor's enlarged text size) breaks
     instead of pushing the page sideways. Unlike break-word, anywhere also lets flex and fit-content boxes
     shrink below that word. Text that fits wraps exactly as before. */
  overflow-wrap: anywhere;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
  text-rendering: optimizeLegibility;
}
/* A passage never ends on a word alone, where the browser can help it. */
:where(p, li, dd, figcaption, blockquote) { text-wrap: pretty; }
h1, h2, h3, h4, h5, h6, p, figure, blockquote, dl, dd { margin: 0; }
/* A word too long for its line (a German compound in a display heading) hyphenates where the page's language allows,
   in browsers with a dictionary for it. Only words of 12 letters or more, at least 5 from either end, so a shorter
   word still moves to the next line whole; the body's overflow-wrap stays the last resort. */
h1, h2, h3, h4, h5, h6 { font-weight: inherit; font-size: inherit; text-wrap: balance; hyphens: auto; hyphenate-limit-chars: 12 5 5; }
/* Narrow boxes that hold a word or two, a submenu link or a table cell, hyphenate long words on the same terms. */
nav, th, td { hyphens: auto; hyphenate-limit-chars: 12 5 5; }
/* WebKit (the only engine with the prefixed hyphenation limits) breaks at a word's first hyphenation point even when
   the letters before it are wider than the line, and never wraps those letters, so at an enlarged text size a heading
   ran past the page's edge. Its headings, navigation and table cells wrap long words by the body's overflow-wrap alone. */
@supports (-webkit-hyphenate-limit-before: 5) {
  h1, h2, h3, h4, h5, h6 { -webkit-hyphens: manual; hyphens: manual; }
  nav, th, td { -webkit-hyphens: manual; hyphens: manual; }
}
p { text-wrap: pretty; }
/* What a component's own state hides (a tab's panel while another is chosen, a step that is not open, the other
   billing period), while scripts run: without them its buttons do nothing, so everything shows. Hidden on screen
   only, so printing shows each panel; an id no element has (#so-print) outweighs a placement's own styles. */
@media not print { .so-js .so-state-off:not(#so-print) { display: none !important; } }
.so-js .so-choice-off:not(#so-print) { display: none !important; }
/* Arabic, Hebrew and other right-to-left scripts join their letters: tracking pulls them apart and capitals mean
   nothing, so every text style drops both. Chinese, Japanese and Korean take no Latin tracking either, and their
   eyebrows step up a size, since those glyphs are small at 12px. Set on the text tokens, so every component follows. */
:root:is(:dir(rtl), :lang(zh), :lang(ja), :lang(ko)) {
  ${TEXT_STYLES.map((t) => `--so-text-${t}-tracking: 0;`).join(' ')}
}
:root:dir(rtl) { ${TEXT_STYLES.map((t) => `--so-text-${t}-transform: none;`).join(' ')} }
:root:is(:dir(rtl), :lang(zh), :lang(ja), :lang(ko)) { --so-text-eyebrow-size: 0.8125rem; }
/* Headings in Chinese, Japanese and Korean break only where a line may; Korean keeps its words whole. */
:is(:lang(zh), :lang(ja), :lang(ko)) :is(h1, h2, h3, h4, h5, h6) { line-break: strict; }
:lang(ko) :is(h1, h2, h3, h4, h5, h6, p) { word-break: keep-all; }
/* Arabic letterforms run taller and deeper than Latin, and CJK text reads better a little looser: reading text
   opens its leading for both. */
:root:is(:lang(ar), :lang(fa), :lang(ur)) { --so-text-body-line-height: 1.8; --so-text-lead-line-height: 1.8; }
:root:is(:lang(zh), :lang(ja), :lang(ko)) { --so-text-body-line-height: 1.75; --so-text-lead-line-height: 1.75; }
:is(:lang(zh), :lang(ja), :lang(ko)) p { line-break: strict; }
/* Japanese headings break between phrases where the browser can find them, so a particle never starts a line. */
:lang(ja) :is(h1, h2, h3, h4, h5, h6, p) { word-break: auto-phrase; }
ul, ol { margin: 0; padding: 0; list-style: none; }
img, svg { display: block; max-width: 100%; }
a { color: inherit; }
/* A phone number or email address keeps its own order inside right-to-left text: what the link says decides which
   way it runs, so "+1 555 0134" reads left to right while an Arabic "Call us" still reads right to left. */
a:is([href^='tel:' i], [href^='mailto:' i]) { unicode-bidi: plaintext; }
address, cite { font-style: normal; }
/* Jump links land 1rem below the sticky site header instead of under it. The header publishes the height it
   occupies (0 when it does not stick); before it has, the default assumes one 72px row. */
[id] { scroll-margin-top: calc(var(--so-header-offset, 4.5rem) + 1rem); }
/* So does whatever takes focus, even when it is already on screen behind the header. The header's own controls are
   left out, so moving through them never moves the page (which is why this is a margin on the target: scroll
   padding on the page would move it for them too), and so is a dialog's content, which the header never covers. */
:where(:focus:not(.so-header *, dialog *)) { scroll-margin-top: calc(var(--so-header-offset, 4.5rem) + 1rem); }
/* Dark and brand sections supply the ink for links, buttons and focus outlines. */
${SURFACES}
/* Let the outline follow the actual corners of a pill, picture or field, including corners the site changed. */
/* A ground that cannot hold the ring outside a control (a tab joined to the band) sets the offset it needs. */
:focus-visible { outline: 2px solid var(--so-surface-ink, var(--so-color-focus)); outline-offset: var(--so-focus-offset, 2px); }
::selection { background: color-mix(in srgb, var(--so-color-brand) 22%, transparent); }

/* Moved up by its own height, so it stays out of sight at any text size until it is focused. */
.so-skip-link { position: absolute; inset-inline-start: var(--so-space-sm); top: var(--so-space-sm); transform: translateY(calc(-100% - 2 * var(--so-space-sm))); z-index: 100; max-width: calc(100% - 2 * var(--so-space-sm)); padding: var(--so-space-sm) var(--so-space-md); border-radius: var(--so-radius-sm); background: var(--so-color-text); color: var(--so-color-background); text-decoration: none; }
.so-skip-link:focus { transform: none; outline-color: var(--so-color-background); outline-offset: -5px; box-shadow: 0 0 0 2px var(--so-color-background), 0 0 0 4px var(--so-color-text); }

/* An article's category and tags are links a word long: their room above and below takes a finger, and moves nothing. */
:where(article .so-rich:not(.so-article-body)) a { padding-block: 0.9rem; }

.so-rich > * + * { margin-top: 1em; }
/* Inline links take the surrounding text colour, so they stay readable on every section tone. */
/* A paragraph link has a full line to press, even at the small print size. */
.so-rich :where(p) > a:where(:only-child:not(article *)) { display: inline-flex; min-height: 44px; align-items: center; max-width: 100%; overflow-wrap: anywhere; }
.so-rich > :where(p + p:has(> a:only-child)) { margin-block-start: 0; }
.so-rich a { color: inherit; text-decoration: underline; text-decoration-thickness: max(1px, 0.0625em); text-underline-offset: 0.2em; text-decoration-color: color-mix(in srgb, currentColor 45%, transparent); transition: text-decoration-color 150ms cubic-bezier(0.2, 0, 0, 1); }
@media (hover: hover) { .so-rich a:hover, a:is(.so-map__directions, .so-embed__open):hover { text-decoration-color: currentColor; text-decoration-thickness: max(2px, 0.125em); } }
.so-rich h2 { font-size: calc(var(--so-text-h3-size) * 1.2); line-height: 1.2; }
/* A heading inside an article marks a passage, so it stays well under the title. The site's own rule for an article's
   headings gives them a section's size; so it is outweighed here. */
body .so-rich.so-article-body h2 { margin-top: 1.5em; font-size: calc(var(--so-text-h3-size) * 1.16); line-height: 1.2; letter-spacing: var(--so-text-h3-tracking); }
@media (min-width: 768px) { body .so-rich.so-article-body h2 { font-size: calc(var(--so-text-h3-size) * 1.36); } }
.so-rich h3 { font-family: var(--so-text-h3-family); font-size: var(--so-text-h3-size); line-height: var(--so-text-h3-line-height); font-weight: var(--so-text-h3-weight); letter-spacing: var(--so-text-h3-tracking); }
.so-rich h4 { font-family: var(--so-text-h4-family); font-size: var(--so-text-h4-size); line-height: var(--so-text-h4-line-height); font-weight: var(--so-text-h4-weight); letter-spacing: var(--so-text-h4-tracking); text-transform: var(--so-text-h4-transform); }
.so-rich blockquote { padding-inline-start: 1em; border-inline-start: 3px solid color-mix(in srgb, currentColor 28%, transparent); }
.so-rich--number { padding-inline-start: 1.5em; list-style: decimal; display: grid; gap: 0.65em; }
.so-rich--number > * + * { margin-top: 0; }

.so-link { color: var(--so-surface-ink, var(--so-color-brand)); background: var(--so-btn-bg, none); text-decoration: underline; text-decoration-thickness: max(1px, 0.0625em); text-underline-offset: 0.2em; text-decoration-color: color-mix(in srgb, currentColor 45%, transparent); transition: text-decoration-color 150ms cubic-bezier(0.2, 0, 0, 1); }
/* A text link answers the pointer with a fuller, thicker underline, scaled with the text it sits in. */
@media (hover: hover) { :is(a, button).so-link:hover { text-decoration-color: currentColor; text-decoration-thickness: max(2px, 0.125em); } }

/* Set the default offset before hover so a menu's own underline never moves. */
:where(.so-plain-link) { text-underline-offset: 3px; }
.so-plain-link { background: var(--so-btn-bg, none); text-decoration: none; }
@media (hover: hover) { :where(a, button).so-plain-link:hover { text-decoration-line: var(--so-plain-link-line, underline); } }
/* A button that changes what a component shows (a tab, a disclosure) while looking like a link. */
:where(button:is(.so-link, .so-plain-link)) { padding: 0; border: 0; font: inherit; text-align: inherit; cursor: pointer; }
:where(button.so-plain-link) { color: inherit; }
/* A link's icon beside its label. Buttons space it with their own gap; text links (and a link left without a
   destination, shown as plain text) sit it on the line with a margin. */
:not(.so-btn) > .so-link__icon { display: inline-block; vertical-align: -0.18em; }
:not(.so-btn) > .so-link__icon--start { margin-inline-end: 0.35em; }
:not(.so-btn) > .so-link__icon--end { margin-inline-start: 0.35em; }
/* A whole card as one link: it keeps the card's own layout and colours (any rule on the card wins). */
:where(.so-card-link) { display: block; color: inherit; text-decoration: none; }
.so-entry-nav.so-card-link { transition: color 150ms cubic-bezier(0.2, 0, 0, 1); }
@media (hover: hover) { .so-entry-nav.so-card-link:hover { color: var(--so-link-hover); } }
/* A thumbnail that opens full size (a gallery photo): a badge in its corner says so, on touch screens too. */
.so-action--image { position: relative; cursor: zoom-in; }
.so-action--image::after {
  content: ''; position: absolute; inset-block-start: 0.875rem; inset-inline-end: 0.875rem; width: 2.125rem; height: 2.125rem; border-radius: 50%;
  background: rgb(255 253 248 / 0.94) url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%2317332c' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7'/%3E%3C/svg%3E") center / 0.95rem no-repeat;
  pointer-events: none; transition: opacity 150ms cubic-bezier(0.2, 0, 0, 1);
}
/* With a mouse the picture is left alone until it is pointed at or focused; on a touch screen the badge always shows. */
@media (hover: hover) and (pointer: fine) {
  .so-action--image:not(:hover, :focus-visible)::after { opacity: 0; }
}

/* A component's dialog or drawer (where each one sits is the generated components stylesheet's): the page's own
   colours and type on a raised surface over a dimmed page, whatever section it sits in (see SURFACES). A drawer runs to
   the screen's edge, so only a dialog is rounded. A component's own styles for it win. */
.so-overlay {
  padding: var(--so-space-lg); border: 0; border-radius: var(--so-radius-md);
  background: var(--so-color-background); color: var(--so-color-text); box-shadow: var(--so-shadow-lg);
}
.so-overlay:where(.so-overlay--drawer-start, .so-overlay--drawer-end, .so-overlay--drawer-bottom) { border-radius: 0; }
.so-overlay::backdrop { background: rgb(12 12 14 / 0.55); }

:root { --so-media-nav-gap: 1.25rem; }

/* The full-size image viewer: the whole screen, the image as large as it fits, and Close and the arrows in easy reach.
   The page behind it does not scroll while it is open. */
html:has(.so-viewer[open]) { overflow: hidden; }
.so-viewer {
  /* Close and the arrows keep a 44 px target but stop growing with the visitor's text size once the screen is small,
     and the padding stays put, so enlarged text leaves the photo its room. */
  --so-viewer-control: max(44px, min(2.75rem, 12vmin)); --so-viewer-figure-gap: 0.75rem;
  width: 100%; max-width: none; height: 100%; height: 100dvh; max-height: none; margin: 0; padding: min(0.75rem, 12px);
  border: 0; background: rgb(12 12 14 / 0.94); color: #f4f4f5; font-family: var(--so-font-body);
}
/* One column no wider than the screen: nothing inside can widen the viewer and make it pan sideways. */
.so-viewer[open] { display: grid; grid-template-columns: minmax(0, 1fr); grid-template-rows: auto minmax(0, 1fr) auto; gap: 0.5rem; }
.so-viewer::backdrop { background: rgb(0 0 0 / 0.5); }
.so-viewer__close, .so-viewer__step {
  display: grid; place-items: center; width: var(--so-viewer-control); height: var(--so-viewer-control); padding: 0; border: 0; border-radius: var(--so-radius-button);
  background: rgb(255 255 255 / 0.12); color: inherit; cursor: pointer;
}
.so-viewer__close { justify-self: end; }
@media (hover: hover) { .so-viewer__close:hover, .so-viewer__step:hover { background: rgb(255 255 255 / 0.24); } }
.so-viewer svg, .so-section button.so-carousel__step svg { width: min(1.4rem, 28px); height: min(1.4rem, 28px); fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }
.so-viewer :focus-visible { outline-color: #fff; }
/* The caption takes at most half the figure and scrolls within it, so a long caption never squeezes the photo away. */
.so-viewer__figure {
  display: grid; grid-template-columns: minmax(0, 1fr); grid-template-rows: minmax(0, 1fr) fit-content(max(0px, 50% - var(--so-viewer-figure-gap)));
  place-items: center; gap: var(--so-viewer-figure-gap); min-height: 0;
}
.so-viewer__img { width: auto; height: auto; max-width: 100%; max-height: 100%; object-fit: contain; }
.so-viewer__caption { align-self: stretch; max-width: min(60ch, 100%); max-height: 25vh; overflow-y: auto; text-align: center; font-size: 0.95rem; line-height: 1.5; color: rgb(244 244 245 / 0.86); }
.so-viewer__caption:focus-visible { outline-offset: 2px; }
.so-viewer__nav { display: flex; align-items: center; justify-content: center; gap: var(--so-media-nav-gap); }
.so-viewer__step { flex: none; }
/* Previous sits at the start of the row: right to left, its arrow and Next's point the other way. */
.so-viewer__step:dir(rtl) svg { transform: scaleX(-1); }
.so-viewer__count { min-width: clamp(0px, calc(100% - 2 * (var(--so-viewer-control) + var(--so-media-nav-gap))), 4.5em); text-align: center; font-size: 0.9rem; font-variant-numeric: tabular-nums; }
@media (min-width: 768px) { .so-viewer { padding: min(1.5rem, 24px); } }

/* Carousel and picture details share the viewer’s chevrons, sized for a 44 px control. */
.so-carousel__status { font-size: var(--so-text-small-size); line-height: var(--so-text-small-line-height); }
.so-carousel__step {
  display: grid; place-items: center; width: max(44px, 2.75rem); height: max(44px, 2.75rem); padding: 0; border-radius: var(--so-radius-button);
  border: 1px solid currentColor; background: none; color: var(--so-surface-ink, currentColor); cursor: pointer;
  transition: background-color 150ms cubic-bezier(0.2, 0, 0, 1);
}
.so-carousel__step[aria-disabled='true'] { cursor: default; opacity: 0.4; }
.so-carousel__step:dir(rtl) svg { transform: scaleX(-1); }
@media (hover: hover) { .so-carousel__step:not([aria-disabled='true']):hover { background: color-mix(in srgb, currentColor 8%, transparent); } }

/* A list's category filter: a row of pills above its items, the one chosen filled in. Disabled until the page's script
   runs, they look the same, so nothing moves when they start working. */
.so-filter { display: flex; flex-wrap: wrap; gap: var(--so-space-xs); margin-block-end: var(--so-space-lg); }
.so-filter__pill {
  display: inline-flex; align-items: center; justify-content: center; min-width: 44px; max-width: 100%; min-height: max(44px, 2.5rem); padding: 0.35em 1.1em; border-radius: var(--so-radius-button);
  border: 1px solid color-mix(in srgb, currentColor 56%, transparent); background: none; color: inherit;
  font-family: var(--so-text-small-family); font-size: var(--so-text-small-size); line-height: var(--so-text-small-line-height);
  font-weight: var(--so-text-small-weight); letter-spacing: var(--so-text-small-tracking); text-transform: var(--so-text-small-transform, none);
  overflow-wrap: anywhere; text-wrap: balance; cursor: pointer;
  transition: border-color 150ms cubic-bezier(0.2, 0, 0, 1), background-color 150ms cubic-bezier(0.2, 0, 0, 1), color 150ms cubic-bezier(0.2, 0, 0, 1);
}
.so-filter__pill:disabled { cursor: default; }
@media (hover: hover) { .so-filter__pill:not([aria-pressed='true']):not(:disabled):hover { border-color: currentColor; } }
.so-filter__pill[aria-pressed='true'] {
  border-color: var(--so-surface-ink, var(--so-color-brand)); background: var(--so-surface-ink, var(--so-color-brand)); color: var(--so-surface-ink-text, var(--so-color-on-brand));
}

.so-btn {
  /* None of a secondary button's heavier edge to give, unless it is one: never inherited from a button around it. */
  --so-btn-edge-give: 0px;
  display: inline-flex; align-items: center; justify-content: center; gap: 0.5em;
  min-height: 48px; min-width: min(44px, 100%); max-width: 100%; padding: 0.7em 1.35em;
  border: 1px solid transparent; border-radius: var(--so-radius-button);
  /* Site styles > Buttons: the label's type, and with its size the padding, which is in em. */
  font-family: var(--so-text-button-family); font-size: var(--so-text-button-size); font-weight: var(--so-text-button-weight);
  line-height: var(--so-text-button-line-height); letter-spacing: var(--so-text-button-tracking); text-transform: var(--so-text-button-transform);
  text-align: center; text-decoration: none; overflow-wrap: anywhere; text-wrap: balance; cursor: pointer;
  background: var(--so-btn-bg, transparent); color: var(--so-btn-fg, currentColor);
  /* Tone changes settle quickly and decelerate; a press (below) is quicker still. */
  transition: background-color 150ms cubic-bezier(0.2, 0, 0, 1), color 150ms cubic-bezier(0.2, 0, 0, 1), border-color 150ms cubic-bezier(0.2, 0, 0, 1), transform 150ms cubic-bezier(0.2, 0, 0, 1), box-shadow 150ms cubic-bezier(0.2, 0, 0, 1);
}
/* A button is as wide as its label and padding. Left to stretch, a button placed straight into a stack, a section or a
   grid fills the whole row. Only the width is set, so a parent's centring or end alignment still places it. Zero
   specificity: any Width the page sets, at any size, wins wherever it sits in the cascade. The header's call to
   action is left to its own menu layout, which stretches it across the phone menu. */
:where(.so-btn:not(.so-header__cta)) { width: fit-content; }
/* Colours come from --so-btn-bg / --so-btn-fg, which the generator sets wherever a button's colours are styled
   (resetting --so-btn-bg-hover), so the hover state follows the colour actually shown. */
.so-btn:where(:disabled, [aria-disabled='true']) { cursor: default; }
@media (prefers-reduced-motion: no-preference) {
  :is(a, button).so-btn:active:where(:not(:disabled, [aria-disabled='true'])) { transform: scale(0.98); transition-duration: 80ms; }
}
.so-btn--primary {
  --so-btn-bg: var(--so-surface-ink, var(--so-color-brand)); --so-btn-fg: var(--so-surface-ink-text, var(--so-color-on-brand));
  --so-btn-bg-hover: var(--so-surface-ink-hover, var(--so-color-brand-strong));
}
@media (hover: hover) { :is(a, button).so-btn--primary:hover:where(:not(:disabled, [aria-disabled='true'])) { background: var(--so-btn-bg-hover, color-mix(in srgb, var(--so-btn-bg) 84%, #000)); } }
/* Site styles > Buttons: the secondary button's text, edge and edge width. Untouched, its text is the text around it and
   its edge a softer shade of that (about 3:1 against the page), quieter than the label. On a dark or brand ground the
   colours drawn on it (--so-surface-ink-secondary and its edge) follow the text there instead, so a colour chosen for
   the light page never goes unread. Inspector colours (--so-btn-fg) win over both. A heavier edge takes its extra width
   out of the padding (--so-btn-edge-give, which a component with padding of its own subtracts too, and a secondary
   button drawn filled sets to 0px), so the button stays the size of a primary one beside it. Without the site's
   stylesheet of styles, it is drawn as these styles' defaults draw it. */
.so-btn--secondary {
  --so-btn-edge-give: calc(var(--so-space-button-secondary-edge, 1px) - 1px);
  color: var(--so-btn-fg, var(--so-surface-ink-secondary, var(--so-color-button-secondary, currentColor)));
  border-width: var(--so-space-button-secondary-edge, 1px);
  border-color: var(--so-surface-ink-secondary-edge, var(--so-color-button-secondary-edge, color-mix(in srgb, currentColor 52%, transparent)));
  padding: max(0px, calc(0.7em - var(--so-btn-edge-give))) max(0px, calc(1.35em - var(--so-btn-edge-give)));
}
/* The whole button the pointer is over takes a faint tint, so the hover shows the surface a click lands on. */
@media (hover: hover) { :is(a, button).so-btn--secondary:hover:where(:not(:disabled, [aria-disabled='true'])) { border-color: currentColor; background: color-mix(in srgb, currentColor 6%, var(--so-btn-bg, transparent)); } }
.so-btn--text { min-height: 44px; padding: 0.2em 0; border-radius: 0; --so-btn-fg: var(--so-surface-ink, var(--so-color-brand)); background: none; }
/* Laid out inline rather than as a flex row, so a label that wraps keeps its arrow on its last word instead of
   leaving it at the far edge. The arrow is an inline block that counts no width of its own (contain: inline-size),
   its glyph indented past its gap into room kept at the end for it (the gap and up to 1em of glyph). As a box of its
   own it takes no underline from the label, and counting no width it always fits on the last word's line, however
   the label wraps or balances. A component that takes the arrow away gives the room back with --so-btn-arrow-room:
   0px. */
.so-btn--text:not(:has(.so-link__icon)) { display: inline-block; padding-inline-end: var(--so-btn-arrow-room, 1.4em); text-align: start; align-content: center; }
@media (any-pointer: coarse), (max-width: 767.98px) { .so-btn--text { min-height: 44px; min-width: 44px; } }
.so-btn--text::after { content: '→'; content: '→' / ''; display: inline-block; contain: inline-size; text-indent: 0.4em; white-space: nowrap; transition: text-indent 150ms cubic-bezier(0.2, 0, 0, 1); }
@media (hover: hover) { :is(a, button).so-btn--text:hover:where(:not(:disabled, [aria-disabled='true'])) { color: var(--so-link-hover); } }
@media (hover: hover) and (prefers-reduced-motion: no-preference) { :is(a, button).so-btn--text:hover:where(:not(:disabled, [aria-disabled='true']))::after { text-indent: calc(0.4em + 3px); } }
/* Right to left, the arrow points the way the text runs and moves that way. */
.so-btn--text:dir(rtl)::after { content: '←'; content: '←' / ''; }
.so-btn--text:has(.so-link__icon)::after { content: none; }
/* A phone number or address takes its own direction (above), which in right-to-left text can run against the
   arrow's: there it has none, and none of its room. Matched by the dir attribute, which sets the direction, as a
   site's build keeps it (it rewrites :dir() as a list of languages). */
[dir='rtl'] a:is([href^='tel:' i], [href^='mailto:' i]).so-btn--text:where(:not([dir='rtl'] [dir='ltr'] *)) { --so-btn-arrow-room: 0px; }
[dir='rtl'] a:is([href^='tel:' i], [href^='mailto:' i]).so-btn--text:where(:not([dir='rtl'] [dir='ltr'] *))::after { content: none; }
.so-btn--light { --so-btn-bg: var(--so-color-on-brand); --so-btn-fg: var(--so-color-brand-strong); --so-btn-bg-hover: color-mix(in srgb, var(--so-color-on-brand) 88%, var(--so-color-brand)); }
@media (hover: hover) { :is(a, button).so-btn--light:hover:where(:not(:disabled, [aria-disabled='true'])) { background: var(--so-btn-bg-hover, color-mix(in srgb, var(--so-btn-bg) 88%, var(--so-btn-fg))); } }
/* The tab chosen, or a choice that is on, is marked by more than its state: its border, an inner ring on a filled
   button, a heavier underline on a text button or link. After the buttons' own rules, which they
   would otherwise lose to; a component's own styles for it still win. */
.so-btn--secondary:where([aria-selected='true'], [aria-pressed='true']) { border-color: currentColor; background: color-mix(in srgb, currentColor 10%, var(--so-btn-bg, transparent)); }
:is(.so-btn--primary, .so-btn--light):where([aria-selected='true'], [aria-pressed='true']) { box-shadow: inset 0 0 0 2px color-mix(in srgb, var(--so-btn-fg, currentColor) 72%, transparent); }
:is(.so-btn--text, .so-link, .so-plain-link):where([aria-selected='true'], [aria-pressed='true']) { text-decoration: underline; text-decoration-thickness: 2px; text-underline-offset: 5px; }

.so-img { width: 100%; height: auto; object-fit: cover; }
.so-img--placeholder {
  display: grid; place-items: center; width: 100%; min-height: 160px; aspect-ratio: 4 / 3;
  /* A quiet frame with its own ground and ink: muted on the soft ground (a checked pair), or on a dark or brand section
     that section's ink on its own ground, lightly tinted, so it neither vanishes nor outshines the section. */
  border: 1px solid color-mix(in srgb, currentColor 18%, transparent);
  background: color-mix(in srgb, var(--so-surface-ink, var(--so-color-surface-alt)) 8%, var(--so-surface-ink-text, var(--so-color-surface-alt)));
  color: var(--so-surface-ink, var(--so-color-muted));
}
.so-img--placeholder svg { width: 36px; height: 36px; }

.so-icon { width: 1.25em; height: 1.25em; flex: none; }
.so-divider { border: 0; border-top: 1px solid var(--so-color-border); margin: 0; width: 100%; }

.so-rich--check, .so-rich--bullet { display: grid; gap: 0.65em; }
.so-rich--check > * + *, .so-rich--bullet > * + * { margin-top: 0; }
.so-rich--check li { position: relative; padding-inline-start: 1.75em; }
.so-rich--check li::before {
  content: ''; position: absolute; inset-inline-start: 0; top: 0.32em; width: 1.05em; height: 1.05em; border-radius: var(--so-radius-sm);
  background: color-mix(in srgb, var(--so-surface-ink, var(--so-color-brand)) 14%, transparent);
  -webkit-mask: none;
}
.so-rich--check li::after {
  content: ''; position: absolute; inset-inline-start: 0.33em; top: 0.52em; width: 0.38em; height: 0.6em;
  border: solid var(--so-surface-ink, var(--so-color-brand)); border-width: 0 2px 2px 0; transform: rotate(45deg);
}
.so-rich--bullet li { position: relative; padding-inline-start: 1.25em; }
.so-rich--bullet li::before { content: ''; position: absolute; inset-inline-start: 0.2em; top: 0.7em; width: 6px; height: 6px; border-radius: 50%; background: currentColor; opacity: 0.6; }

details > summary { list-style: none; cursor: pointer; }
details > summary::-webkit-details-marker { display: none; }
details > summary .so-icon { transition: transform 200ms cubic-bezier(0.2, 0, 0, 1); }
details[open] > summary .so-icon { transform: rotate(45deg); }

.so-visually-hidden { position: absolute !important; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip: rect(0, 0, 0, 0); white-space: nowrap; border: 0; }

.so-container { width: 100%; max-width: calc(var(--so-container-content) + 2 * var(--so-container-gutter)); margin-inline: auto; padding-inline: var(--so-container-gutter); }
/*
 * A connected list that finds nothing says so in one line, which Studio writes in a container of its own after the
 * list's section. The line stands where the rows would: just under the section's heading (the section gives up its
 * lower room to it), or, when the section has nothing else to show and hides itself, in a section's room of its own.
 * The next section's own top room follows it.
 */
/* Weighed to outrun a component's own padding (one class and its scope), as the joins above do. */
.so-section:has(+ .so-container > .so-collection-empty:only-child) { padding-block-end: 0; }
/* Room on both sides, so the line never sits against the section after it. */
:where(.so-container:has(> .so-collection-empty:only-child)) { padding-block: var(--so-space-xl); }
:where(.so-section[hidden] + .so-container:has(> .so-collection-empty:only-child)) { padding-block-start: var(--so-space-section); }
:where(.so-container > .so-collection-empty:only-child) { margin: 0; max-width: 50ch; font-size: var(--so-text-lead-size); overflow-wrap: anywhere; text-wrap: pretty; }
.so-section:is(.features, .menu):has(+ .so-container > .so-collection-empty:only-child) :is(.features__intro, .menu__intro) { margin-block-end: 0; }
.so-section:is(.features, .menu):not([hidden]):has(+ .so-container > .so-collection-empty:only-child) + .so-container { padding-block: var(--so-space-md) var(--so-space-2xl); }
@media (max-width: 767.98px) {
  .so-container > .so-collection-empty:only-child { font-size: var(--so-text-body-size); }
}
/* After a contrasting section the line stays on the band: its ground runs on to the page's edges under it. */
:where(.so-section${ends('--tone-muted')}:not([hidden]) + .so-container:has(> .so-collection-empty:only-child)) {
  padding-block-end: var(--so-space-section);
  border-image: conic-gradient(var(--so-color-surface-alt) 0 0) fill 0 // 0 100vw;
}
:where(.so-section${ends('--tone-inverse')}:not([hidden]) + .so-container:has(> .so-collection-empty:only-child)) {
  padding-block-end: var(--so-space-section);
  color: var(--so-color-on-inverse);
  border-image: conic-gradient(var(--so-color-inverse) 0 0) fill 0 // 0 100vw;
}

/* Where scripts never run, a component's tabs would do nothing. The generator then shows every tab's panel (its rules
   hide them only under <html class="so-js">, which a script of the page's own sets), laid out as printed, and the tabs
   are left out. */
@media not print {
${ALL_PANELS(':root:not(.so-js)')}
}

/* Printed, a page is a handout. */
@media print {
  /* Colours print as designed. Without their backgrounds, light text on a dark band (the footer, a dark section,
     a button) would print pale grey on white. */
  html { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  /* Every disclosure prints its content without being opened, so the questions a visitor opened are still the
     ones open after printing, or after cancelling the print dialog. */
  details::details-content { content-visibility: visible; display: block; }
  /* The FAQ's open/close icon, in any copy of it (whose classes start differently). An icon of an author's own
     that tells something stays. */
  details > summary :is([class$='__toggle-icon'], [class*='__toggle-icon ']) { display: none; }
  /* Controls and ways around the site that only work on screen: submit and reset buttons (a button whose label is
     content, such as an address it copies, stays), the skip link, the menu button and phone menu, the header's search
     link, an entry's links to the entries beside it, and the contact form's actions and service messages. Components'
     own (scoped) styles show some of them, hence !important, and a placement's styles for a code component are
     important too, hence the weight of an id no element has (":not(#so-print)"). */
  :is(:is(button, input):is([type='submit'], [type='reset']), form button:not([type]),
  .so-skip-link, .so-header__menu, .so-header__toggle, .so-header__nav, .so-header__search, .so-entry-nav, .so-form__actions, .so-form__messages, .so-form__trap, .so-viewer):not(#so-print) { display: none !important; }
  .so-action--image::after { display: none; }
  .so-header:not(#so-print) { position: static !important; }
  /* A component's tabs print every panel (the generated rule hiding the others applies on screen only), each under
     its tab's label, so the row of tabs is left out. A group of buttons prints, since its labels may say what the
     page does not, unless its component leaves it out (Pricing's billing switch: the price printed names its period). */
${ALL_PANELS()}
  /* Where the sheet has room: a heading, or a section's heading group (eyebrow, heading and lead, in any copy of
     the section), stays with what follows it, and short units (a plan, a contact method, a question and its
     answer, a gallery image and its caption, the contact form) stay whole. */
  h1, h2, h3, h4, h5, h6, summary, :is([class$='__intro'], [class*='__intro ']) { break-after: avoid; break-inside: avoid; }
  li, details, figure, .so-form__inner, .so-form__form, .so-form__field { break-inside: avoid; }
}

/* A group of choice buttons (Pricing's billing switch) is one segmented control: inside the group's own track its
   secondary buttons drop their resting edge, so the track is the one outline, and the one that is on is filled like a
   primary button in the ground's colours (the selected state is the brand colour's job), on hover too. An edge still
   arrives under the pointer on the others. */
.so-choice-group > .so-btn--secondary { border-color: transparent; }
.so-choice-group > .so-btn--secondary[aria-pressed='true'] {
  --so-btn-bg: var(--so-surface-ink, var(--so-color-brand)); --so-btn-fg: var(--so-surface-ink-text, var(--so-color-on-brand));
  border-color: transparent; background: var(--so-btn-bg); color: var(--so-btn-fg);
}

/* Rich text's rhythm (from PageSugar's rich-text display, with the Text section): a heading inside the text takes
   more space above than below, so it belongs to what follows it rather than to what came before. Kept apart from the
   shared rules above, which it only adjusts. */
.so-rich > * + :is(h2, h3, h4) { margin-top: 1.6em; }
.so-rich > :is(h2, h3, h4) + * { margin-top: 0.6em; }
/* Japanese prose, like its headings, breaks between phrases where the browser can find them. */
:lang(ja) .so-rich :is(p, li, blockquote) { word-break: auto-phrase; }

/* A row of tabs that look like links (from PageSugar's content tabs, with the Tabbed showcase). Each tab is padded by
   the small space on both sides, and a 2px bar spans its label at its foot, where a component sets the row's hairline.
   The tab chosen takes the ground's ink (whatever quieter tone its component rests it in) and its bar in the brand
   colour, or the ground's ink on dark and brand grounds, so it is marked by more than colour; under the pointer the
   others take the ink and a faint bar, and darker while pressed, instead of an underline, so nothing moves. The focus
   ring sits inside the tab, clear of the bar, where a row that scrolls sideways cannot clip it. */
.so-tablist > .so-plain-link[role='tab'] { position: relative; padding-inline: var(--so-space-xs); text-decoration: none; }
.so-tablist > .so-plain-link[role='tab']::after {
  content: ''; position: absolute; inset-inline: var(--so-space-xs); inset-block-end: 0; border-block-end: 2px solid transparent;
  pointer-events: none; transition: border-color 150ms cubic-bezier(0.2, 0, 0, 1);
}
@media (hover: hover) {
  .so-tablist > .so-plain-link[role='tab']:hover { color: inherit; }
  .so-tablist > .so-plain-link[role='tab']:hover::after { border-color: color-mix(in srgb, currentColor 22%, transparent); }
}
.so-tablist > .so-plain-link[role='tab']:active::after { border-color: color-mix(in srgb, currentColor 40%, transparent); transition-duration: 80ms; }
.so-tablist > .so-plain-link[role='tab'][aria-selected='true'] { color: inherit; text-decoration: none; }
.so-tablist > .so-plain-link[role='tab'][aria-selected='true']::after { border-color: var(--so-surface-ink, var(--so-color-brand)); }
.so-tablist > .so-plain-link[role='tab'][aria-selected='true']:active::after { border-color: var(--so-surface-ink-hover, var(--so-color-brand-strong)); }
.so-tablist > .so-plain-link[role='tab']:focus-visible { outline-offset: -4px; }
/* With forced colours every bar and fill takes the same system colour, so the chosen tab and the choice that is on
   are marked by shape instead (#1911): only the chosen tab keeps its bar, and the choice that is on gains one inside
   its foot, clear of the focus ring outside it. */
@media (forced-colors: active) {
  .so-filter__pill[aria-pressed='true'] { text-decoration: underline; text-decoration-thickness: 2px; text-underline-offset: 0.25em; }
  .so-tablist > .so-plain-link[role='tab']:not([aria-selected='true'])::after { display: none; }
  .so-tablist > .so-plain-link[role='tab'][aria-selected='true']::after,
  .so-tablist > .so-plain-link[role='tab'][aria-selected='true']:active::after { border-block-end-color: CanvasText; }
  .so-choice-group > .so-btn--secondary[aria-pressed='true'] { position: relative; }
  .so-choice-group > .so-btn--secondary[aria-pressed='true']::after {
    content: ''; position: absolute; inset-inline: 25%; inset-block-end: 4px; border-block-end: 2px solid ButtonText; pointer-events: none;
  }
}

.so-not-found.so-not-found.so-not-found {
  padding-block: var(--so-space-section);
  background: var(--so-color-background);
}
.so-not-found .so-not-found__inner.so-not-found__inner { max-width: calc(var(--so-container-reading) + 2 * var(--so-container-gutter)); margin-inline: auto; }
.so-not-found .so-not-found__inner > .so-not-found__message { max-inline-size: 34em; text-wrap: pretty; }

/* Two neighbouring sections on the same tone read as one band (from PageSugar's section wrapper, with the Section
   component): the second drops its top padding, so the space between their content is one section's padding rather
   than two. A jump to the second stops a little further below the sticky header, since its heading now sits at its
   top edge. Neighbours on different tones, a section whose ground or padding the page has restyled, and one whose
   author chose its spacing, keep both paddings. */
${SAME_TONE} { padding-block-start: 0; scroll-margin-top: calc(var(--so-header-offset, 4.5rem) + 2rem); }
:where(.hero, .intro) + section.so-section:is(.features, .menu, .pricing):not(.features--icon-shortcuts, [class*='so-o-']) { padding-block-start: clamp(2.5rem, 4.2vw, 5rem); }
${BAND_AFTER_SAME_TONE} { padding-block-start: 0; }
/* A final sign meets the stepped footer without a third colour between them. */
main > .cta--frame-band.cta--tone-muted:last-child { padding-block-end: 6vw; background: var(--so-color-accent); }
main > :is(.faq--tone-muted, .visit--tone-muted, .so-form--tone-muted):last-child { padding-block-end: max(7vw, var(--so-space-section)); }
main:has(> :is(.cta--frame-band.cta--tone-muted, .faq--tone-muted, .visit--tone-muted, .so-form--tone-muted):last-child) + .footer { margin-block-start: 0; }
/* With the last feed gone the sign meets the footer directly. */
main > .intro:last-child::after { content: none; }
main:has(> .intro:last-child) + .footer { margin-block-start: 0; }
`;

const VANTAGE_RULES = `:is(h1, h2, h3) :is(strong, b) { font-weight: var(--so-text-turn-weight, 750); }`;

/** Vantage base stylesheet: reset, document defaults, shared primitive styles and the heading turn. */
export const VANTAGE_BASE_CSS = `/* Vantage theme base styles */
${SHARED_BASE_CSS}
${VANTAGE_RULES}`;
