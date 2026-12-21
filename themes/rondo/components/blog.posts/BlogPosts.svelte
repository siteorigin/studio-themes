<script>
	/**
	 * Selected work: the newest entries of a collection, introduced by their words before their pictures. A 2 px ink rule
	 * opens the list; each tile reads a head line (its index, its labels, and the cue that it opens), its title in
	 * display type, its one-line premise, and then its cover. Across a row the head lines, titles and premises share
	 * their lines and only the covers step down, the drop changing sides from row to row, so the step is a move on the
	 * grid rather than a ragged edge. A last row with fewer entries than columns is composed rather than left with a
	 * hole: a pair takes half the width each, a single entry sets its words beside a cover one tile wide. The first
	 * entry's index sits on the accent tile: the place to start. Featured first runs the newest entry large across the
	 * columns, its cover beside its words; the side by side layouts set the words beside the cover; Text only is a
	 * numbered, ruled project index (number, display title, meta at the end, an arrow) with no thumbnails.
	 * Studio fills `items` from the collection, category, tag and count chosen (Full post aside: a placed list carries
	 * each entry's excerpt, not its text); the component only draws them. Every tile and row is one link, its title
	 * stretched over it: one tab stop, the keyboard's ring round the whole tile, and the title underlined while a pointer
	 * is anywhere over it. Entries with no covers at all are drawn as the index whatever the layout, so a site without
	 * pictures lists its work deliberately. A list with no entries at all (a collection emptied before the owner's own
	 * work is in) leaves the page, heading and all, everywhere but the editor's Edit view: a heading that promises work
	 * over an empty space reads as a broken page.
	 */
	import { has, isDate } from '../runtime/util.js';
	import SoImage from '../runtime/Image.svelte';
	import SoLink from '../runtime/Link.svelte';

	let {
		eyebrow = '',
		heading = 'Selected work',
		headingLevel = 'h2',
		lead = '',
		collection = '',
		category = '',
		tag = '',
		count = 3,
		columns = '3',
		imageShape = 'auto',
		showExcerpt = true,
		showDate = true,
		showAuthor = true,
		showCategories = true,
		showReadMore = false,
		readMoreLabel = 'Read more',
		items = [],
		variant_tone = 'default',
		variant_opening = 'stepped',
		variant_layout = 'grid',
		so_text,
		so_editing,
		so_o = undefined,
		so_id = undefined,
		so_appear = undefined,
		so_stagger = undefined,
		class: className = ''
	} = $props();

	/** The shape each layout crops its pictures to unless told otherwise. Masonry keeps each picture's own; Text only shows none. */
	const SHAPES = { standard: '16/9', 'image-left': '3/2', 'image-right': '3/2', alternating: '3/2', grid: '4/3', featured: '4/3', prints: '3/2' };
	const SHAPE_CHOICES = ['16/9', '3/2', '4/3', '1/1', '3/4'];
	/** The layouts in columns, and those that set the picture beside the text. */
	const IN_COLUMNS = ['grid', 'masonry', 'featured'];
	const BESIDE = ['image-left', 'image-right', 'alternating'];
	/** How wide each picture is shown, for the browser to pick its file by. */
	const SIZES = {
		lead: '(min-width: 768px) 60vw, 100vw',
		column: '(min-width: 768px) 720px, 100vw',
		side: '(min-width: 768px) 40vw, 100vw',
		2: '(min-width: 768px) 50vw, 100vw',
		3: '(min-width: 1024px) 33vw, (min-width: 768px) 50vw, 100vw',
		4: '(min-width: 1280px) 25vw, (min-width: 1024px) 33vw, (min-width: 768px) 50vw, 100vw'
	};

	const hasIntro = $derived(has(eyebrow) || has(heading) || has(lead));
	// The entries' titles sit a level under the section's heading; with no heading shown, they take the level it would
	// have had, so the page's outline skips none.
	const titleLevel = $derived(has(heading) ? `h${Math.min(6, Number(String(headingLevel).slice(1)) + 1 || 3)}` : /^h[1-6]$/.test(headingLevel) ? headingLevel : 'h2');
	const entries = $derived(items.filter((item) => has(item.pageLink) && has(item.title)));
	/**
	 * The layout drawn: the one chosen, except that a pictured layout whose entries have no covers at all (a site made
	 * without pictures, or a collection that has none yet) is drawn as the Text only index, whose ruled, numbered rows
	 * are made to stand without pictures. A pictured grid with its pictures taken out would keep offsets and gaps that
	 * only the pictures explained.
	 */
	const layout = $derived(variant_layout !== 'text' && entries.length > 0 && !entries.some((item) => has(item.image)) ? 'text' : variant_layout);
	const pictured = $derived(layout !== 'text');
	const beside = $derived(BESIDE.includes(layout));
	const chosen = $derived(['2', '3', '4'].includes(String(columns)) ? Number(columns) : 3);
	/**
	 * Fewer tiles than columns leave no empty column: Grid and Featured first (whose large entry takes a row of its own)
	 * lay out as many columns as they have tiles, two at least. Masonry keeps its columns, which fill down.
	 */
	const tiles = $derived(layout === 'featured' ? entries.length - 1 : entries.length);
	const across = $derived(
		!IN_COLUMNS.includes(layout) ? '3' : layout === 'masonry' || tiles >= chosen ? String(chosen) : String(Math.max(2, tiles))
	);
	const shape = $derived(Object.hasOwn(SHAPES, layout) ? (SHAPE_CHOICES.includes(imageShape) ? imageShape : SHAPES[layout]) : '');
	const more = $derived(showReadMore && has(readMoreLabel));
	const sizes = (first) => (first || layout === 'prints' ? SIZES.lead : beside ? SIZES.side : layout === 'standard' ? SIZES.column : SIZES[across]);
	/**
	 * How wide a letter of a heading can be, in em, whichever of the theme's fonts it is set in: narrow, wide, capital, any other.
	 * A monospaced font gives every letter 0.6.
	 */
	const LETTERS = [[/[ijlfrtI1]/, 0.39], [/[mwMW]/, 0.92], [/\p{Lu}/u, 0.78], [/./u, 0.63]];
	const MONOSPACED = 0.6;
	const wide = (word) => {
		const letters = [...word];
		return Math.max(letters.length * MONOSPACED, letters.reduce((width, letter) => width + LETTERS.find(([kind]) => kind.test(letter))[1], 0));
	};
	/**
	 * The width in em of a title's longest word, which its size in a narrow column is fitted to (a print's margin, a phone's half
	 * beside a picture), so a long name is set smaller and never cut in two. Chinese, Japanese and Korean break between letters,
	 * so they have no word to fit.
	 */
	const longest = (title) => {
		const words = String(title).match(/[^\s\-–—/\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}\u3000-\u303f\uff00-\uffef]+/gu) ?? [];
		return Math.max(1, ...words.map(wide)).toFixed(2);
	};
	/** The tile's index, in the label face: 01, 02 … */
	const ordinal = (index) => String(index + 1).padStart(2, '0');
</script>

{#snippet labels(item)}
	{#if showCategories && has(item.category)}<p class={['posts__category', so_o?.cardCategory]}>{item.category}</p>{/if}
	{#if (showDate && has(item.dateLabel)) || (showAuthor && has(item.byline))}
		<p class={['posts__meta', so_o?.cardMeta]}>
			{#if showDate && has(item.dateLabel)}
				<span>{#if isDate(item.date)}<time datetime={item.date}>{item.dateLabel}</time>{:else}{item.dateLabel}{/if}</span>
			{/if}
			{#if showAuthor && has(item.byline)}<span>{item.byline}</span>{/if}
		</p>
	{/if}
{/snippet}

{#if entries.length > 0 || so_editing === true}
<section
	class={['posts', 'so-section', `posts--tone-${variant_tone}`, `posts--opening-${variant_opening}`, `posts--layout-${layout}`, more && 'posts--more', shape && `posts--shape-${shape.replace('/', '-')}`, so_o?.root, className]}
	id={so_id}
	data-appear={so_appear}
	data-appear-stagger={so_stagger}
>
	<div class={['posts__inner', so_o?.container]}>
		{#if hasIntro}
			<div class={['posts__intro', so_o?.intro]}>
				{#if has(eyebrow)}<p data-so-text={so_text?.('eyebrow')} class="posts__eyebrow">{eyebrow}</p>{/if}
				{#if has(heading)}
					<svelte:element data-so-text={so_text?.('heading')} this={headingLevel} class={['posts__heading', so_o?.heading]}>{heading}</svelte:element>
				{/if}
				{#if has(lead)}<p data-so-text={so_text?.('lead')} class={['posts__lead', so_o?.lead]}>{lead}</p>{/if}
			</div>
		{/if}
		{#if entries.length > 0}
			<ul class={['posts__list', `posts__list--columns-${across}`, so_o?.list]} role="list">
				{#each entries as item, index (item.id)}
					{@const first = layout === 'featured' && index === 0}
					{@const image = pictured && has(item.image)}
					{@const credits = (showDate && has(item.dateLabel)) || (showAuthor && has(item.byline))}
					{@const meta = credits || (showCategories && has(item.category))}
					{@const paired = image && index > 0 && layout !== 'masonry'}
					{@const details = credits || (showCategories && String(item.category ?? '').length > 16)}
					<li class={['posts__item', first && 'posts__item--lead', pictured && !image && 'posts__item--bare', paired && 'posts__item--paired', paired && details && 'posts__item--details']} style:--posts-longest={pictured ? longest(item.title) : undefined}>
						<article
							class={[
								'posts__card',
								first && 'posts__card--lead',
								image && first && 'posts__card--split',
								image && beside && 'posts__card--side',
								image && layout === 'alternating' && index % 2 === 1 && 'posts__card--flip',
								meta && 'posts__card--meta',
								image && first && so_o?.leadCard,
								so_o?.card
							]}
						>
							{#if pictured}
								<!-- A tile reads its labels, its title and its premise before its picture, in that order here too. -->
								<div class={['posts__body', image && first && so_o?.leadCopy, so_o?.cardBody]}>
									<div class="posts__head">
										<span class="posts__index" aria-hidden="true">{ordinal(index)}</span>
										{#if meta}<div class="posts__labels">{@render labels(item)}</div>{/if}
										<span class="posts__go" aria-hidden="true">{#if more}<span class={['posts__more', so_o?.cardReadMore]}>{readMoreLabel}</span>{/if}<span class="posts__arrow"></span></span>
									</div>
									<svelte:element this={titleLevel} class="posts__title-heading"><SoLink link={item.pageLink} appearance="plain" class={['posts__title', 'so-stretched-link', so_o?.cardTitle]}>{item.title}</SoLink></svelte:element>
									{#if showExcerpt && has(item.excerpt)}<p class={['posts__text', so_o?.cardText]}>{item.excerpt}</p>{/if}
								</div>
								{#if image}
									<div class={['posts__media', image && first && so_o?.leadPicture]}>
										<div class="posts__crop">
											<SoImage image={item.image} sizes={sizes(first)} class={['posts__image', so_o?.cardImage]} />
										</div>
									</div>
								{/if}
							{:else}
								<!-- An index row reads title, text, then labels, in that order here too. -->
								<div class={['posts__body', so_o?.cardBody]}>
									<svelte:element this={titleLevel} class="posts__title-heading"><SoLink link={item.pageLink} appearance="plain" class={['posts__title', 'so-stretched-link', so_o?.cardTitle]}>{item.title}</SoLink></svelte:element>
									{#if showExcerpt && has(item.excerpt)}<p class={['posts__text', so_o?.cardText]}>{item.excerpt}</p>{/if}
									{@render labels(item)}
									{#if more}<span class={['posts__more', so_o?.cardReadMore]} aria-hidden="true">{readMoreLabel}</span>{/if}
								</div>
								<span class="posts__cue" aria-hidden="true"></span>
							{/if}
						</article>
					</li>
				{/each}
			</ul>
		{/if}
	</div>
</section>
{/if}

<style>
	.posts {
		padding-block: var(--so-space-section);
		padding-inline: var(--so-container-gutter);
		background: var(--so-color-background);
		color: var(--so-color-text);
		/* With a minimum height taller than the content, the content sits in the middle. */
		align-content: center;
	}
	/* The prints run to the page's edges and stop there. */
	.posts:where(.posts--layout-prints) {
		overflow-x: clip;
	}
	.posts:where(.posts--tone-muted) {
		background: var(--so-color-surface-alt);
	}
	.posts:where(.posts--tone-inverse) {
		background: var(--so-color-inverse);
		color: var(--so-color-on-inverse);
	}

	/* Measured by its own width, so a narrow column of a page lays the entries out as a phone does. */
	.posts__inner {
		container: posts / inline-size;
		display: flex;
		flex-direction: column;
		gap: var(--so-space-2xl);
		width: 100%;
		max-width: var(--so-container-content);
		margin-inline: auto;
	}

	.posts__intro {
		display: flex;
		flex-direction: column;
		gap: var(--so-space-xs);
	}
	/* The marker: the label above the heading. */
	.posts__eyebrow {
		font-family: var(--so-text-eyebrow-family);
		font-size: var(--so-text-eyebrow-size);
		line-height: var(--so-text-eyebrow-line-height);
		font-weight: var(--so-text-eyebrow-weight);
		letter-spacing: var(--so-text-eyebrow-tracking);
		text-transform: var(--so-text-eyebrow-transform, none);
		color: inherit;
	}
	.posts__heading {
		font-family: var(--so-text-h2-family);
		font-size: var(--so-text-h2-size);
		line-height: var(--so-text-h2-line-height);
		font-weight: var(--so-text-h2-weight);
		letter-spacing: var(--so-text-h2-tracking);
		text-transform: var(--so-text-h2-transform, none);
		text-wrap: balance;
		overflow-wrap: break-word;
	}
	.posts__lead {
		margin-block-start: var(--so-space-xs);
		max-width: 34rem;
		font-family: var(--so-text-lead-family);
		font-size: var(--so-text-lead-size);
		line-height: var(--so-text-lead-line-height);
		font-weight: var(--so-text-lead-weight);
		letter-spacing: var(--so-text-lead-tracking);
		text-transform: var(--so-text-lead-transform, none);
		color: var(--so-color-muted);
	}
	:where(.posts--tone-inverse) .posts__lead {
		color: var(--so-color-on-inverse);
		opacity: 0.8;
	}

	/*
	 * One column of entries, opened by a heavy ink rule (BRIEF.md: heavy rules open lists). Standard and the side by side
	 * layouts rule each entry off from the next with a hairline; Grid, Masonry and Featured first lay the tiles in
	 * columns (below), Featured first's large entry carrying the opening rule itself; Text only is the numbered index.
	 */
	.posts__list {
		--posts-picture-adjust: 0;
		display: flex;
		flex-direction: column;
		gap: var(--so-space-xl);
		counter-reset: posts;
	}
	:where(.posts:not(.posts--layout-text, .posts--layout-featured)) .posts__list {
		padding-block-start: var(--so-space-lg);
		border-block-start: var(--so-space-rule, 2px) solid currentColor;
	}
	:where(.posts--layout-standard) .posts__list {
		max-width: var(--so-container-reading);
	}
	:where(.posts--layout-standard, .posts--layout-image-left, .posts--layout-image-right, .posts--layout-alternating, .posts--layout-prints) .posts__item:where(:not(:first-child)) {
		padding-block-start: var(--so-space-xl);
		border-block-start: 1px solid color-mix(in srgb, currentColor 25%, transparent);
	}

	.posts__card {
		--posts-lead-share: 7;
		position: relative;
		display: flex;
		flex-direction: column;
		gap: var(--so-space-lg);
	}
	.posts__body {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		column-gap: var(--so-space-sm);
		row-gap: var(--so-space-xs);
		min-width: 0;
	}
	.posts__body > * {
		min-width: 0;
	}
	.posts__media {
		min-width: 0;
	}
	.posts__crop {
		overflow: clip;
	}
	/* Pictures are square-cornered prints at the layout's shape (4:3 for the tiles), cropped on purpose. */
	:where(.posts__card) :global(.posts__image) {
		display: block;
		width: 100%;
		height: auto;
		aspect-ratio: 4/3;
		object-fit: cover;
		border-radius: 0;
	}
	:where(.posts--shape-16-9 .posts__card) :global(.posts__image) {
		aspect-ratio: 16/9;
	}
	:where(.posts--shape-3-2 .posts__card) :global(.posts__image) {
		aspect-ratio: 3/2;
	}
	:where(.posts--shape-4-3 .posts__card) :global(.posts__image) {
		aspect-ratio: 4/3;
	}
	:where(.posts--shape-1-1 .posts__card) :global(.posts__image) {
		aspect-ratio: 1/1;
	}
	:where(.posts--shape-3-4 .posts__card) :global(.posts__image) {
		aspect-ratio: 3/4;
	}
	/* Masonry leaves each picture its own shape. */
	:where(.posts--layout-masonry .posts__card) :global(.posts__image) {
		aspect-ratio: auto;
	}

	/*
	 * A pictured tile's words: the head line, the title and the premise, one column, grouped tight (a step of space
	 * between the head and the title, less between the title and the premise), the picture a larger step below.
	 */
	:where(.posts:not(.posts--layout-text)) .posts__body {
		display: flex;
		flex-direction: column;
		flex-wrap: nowrap;
		align-items: stretch;
		gap: 0;
	}
	/* The head line: the index, the labels as written, and the cue that the tile opens, pushed to the line's end. */
	.posts__head {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		column-gap: var(--so-space-sm);
		min-width: 0;
	}
	.posts__index {
		flex: none;
		padding-inline: var(--so-space-xs);
		font-family: var(--so-text-eyebrow-family);
		font-size: var(--so-text-eyebrow-size);
		line-height: 1.8;
		font-weight: var(--so-text-eyebrow-weight);
		letter-spacing: var(--so-text-eyebrow-tracking);
		font-variant-numeric: tabular-nums;
		box-shadow: inset 0 0 0 1px currentColor;
	}
	/* The first entry's index is the one mark: an accent tile with ink on it, where the reading starts. */
	.posts__index:where(.posts__item:first-child *) {
		background: var(--so-color-accent);
		color: var(--so-color-inverse);
		box-shadow: none;
	}
	.posts__labels {
		/* Room for a longish word beside the cue; on the narrowest phones the cue takes the next line instead. */
		flex: 1 1 6.5em;
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		column-gap: var(--so-space-sm);
		min-width: 0;
	}
	/* The cue's words wrap within a bounded width rather than pushing the labels off the line; the arrow keeps its place. */
	.posts__go {
		flex: none;
		max-inline-size: min(12em, 100%);
		display: inline-flex;
		align-items: baseline;
		text-align: end;
		gap: var(--so-space-xs);
		margin-inline-start: auto;
		padding-inline-start: var(--so-space-sm);
		color: var(--so-color-brand);
	}
	:where(.posts--tone-inverse) .posts__go {
		color: var(--so-color-accent);
	}
	:where(.posts:not(.posts--layout-text)) .posts__text {
		margin-block-start: var(--so-space-xs);
	}

	/* The meta line: category, then date and author, in the label face. */
	.posts__category,
	.posts__meta {
		font-family: var(--so-text-eyebrow-family);
		font-size: var(--so-text-eyebrow-size);
		line-height: var(--so-text-eyebrow-line-height);
		font-weight: var(--so-text-eyebrow-weight);
		letter-spacing: var(--so-text-eyebrow-tracking);
		text-transform: var(--so-text-eyebrow-transform, none);
	}
	.posts__category {
		color: var(--so-color-brand);
	}
	/* On a pictured tile the category is a short line of words in the small text style, as written and in the quiet
	   text colour, so a long list of them ("Email and lifecycle, Search and content") reads as a phrase rather than a
	   shouted code and the brand colour is left to the cue; the index keeps the label face. */
	:where(.posts:not(.posts--layout-text)) .posts__category {
		font-family: var(--so-text-small-family);
		font-size: var(--so-text-small-size);
		line-height: var(--so-text-small-line-height);
		font-weight: var(--so-text-button-weight);
		letter-spacing: var(--so-text-small-tracking);
		text-transform: none;
		color: var(--so-color-muted);
	}
	.posts__meta {
		display: flex;
		flex-wrap: wrap;
		column-gap: var(--so-space-sm);
		color: var(--so-color-muted);
		font-variant-numeric: tabular-nums;
	}
	/* Each entry's title is a heading a level under the section's own (an h2 with no section heading), so a reader moving
	   by headings meets every entry. The heading is the item the layouts order and place; the one link inside it carries
	   the type and stretches over the card. */
	.posts__title-heading {
		flex: 1 0 100%;
		min-width: 0;
		margin: 0;
		font: inherit;
		letter-spacing: normal;
		text-transform: none;
		text-wrap: balance;
	}
	:where(.posts:not(.posts--layout-text)) .posts__title-heading {
		flex: none;
	}
	.posts__title-heading:where(.posts__head + *) {
		margin-block-start: var(--so-space-sm);
	}
	/* A tile's title: display type, a step under the section's heading, larger on a phone, where the tile has the width. */
	:where(.posts__card) :global(.posts__title) {
		font-family: var(--so-text-h2-family);
		font-size: calc(var(--so-text-h2-size) * 0.72);
		line-height: var(--so-text-h2-line-height);
		font-weight: var(--so-text-h2-weight);
		letter-spacing: var(--so-text-h2-tracking);
		text-transform: var(--so-text-h2-transform, none);
		text-wrap: balance;
		overflow-wrap: break-word;
		word-break: auto-phrase;
	}
	:where(.posts:not(.posts--layout-text) .posts__card) :global(.posts__title) {
		font-size: calc(var(--so-text-h2-size) * 0.88);
	}
	/* The cue: the Read more words when there are any, and an arrow pointing the way the page reads. */
	.posts__arrow {
		flex: none;
		display: inline-block;
		/* The glyph sits high on the line; set it on the optical middle of the cue's words. */
		position: relative;
		inset-block-start: 0.14em;
		font-family: var(--so-text-h3-family);
		font-size: var(--so-text-h3-size);
		line-height: 1;
	}
	.posts__arrow::before {
		content: '→';
	}
	.posts__arrow:where(:global([dir='rtl'] *))::before {
		content: '←';
	}
	.posts__text {
		flex: 1 0 100%;
		max-width: 34em;
		color: var(--so-color-muted);
	}
	.posts__more {
		flex: 1 0 100%;
		font-weight: var(--so-text-button-weight);
		color: var(--so-color-brand);
		text-decoration: underline;
		text-underline-offset: 0.2em;
	}
	.posts__more:where(.posts__go *) {
		flex: 0 1 auto;
		min-width: 0;
		text-wrap: balance;
		overflow-wrap: anywhere;
		font-family: var(--so-text-small-family);
		font-size: var(--so-text-small-size);
		line-height: var(--so-text-small-line-height);
		color: inherit;
		text-decoration: none;
	}

	:where(.posts--tone-inverse) .posts__category,
	:where(.posts--tone-inverse) .posts__more {
		color: var(--so-color-accent);
	}
	:where(.posts--tone-inverse) .posts__meta,
	:where(.posts--tone-inverse) .posts__text,
	:where(.posts--tone-inverse:not(.posts--layout-text)) .posts__category {
		color: var(--so-color-on-inverse);
		opacity: 0.78;
	}

	/*
	 * Text only: a numbered, ruled project index. A heavy rule opens it, a hairline closes each row, and each row is one
	 * link (its title, stretched over the row, below) reading number, title, excerpt, meta, arrow. The numbers are the
	 * list's own and count whatever the feed brings. On phones the number, the title and the arrow share the row's first
	 * line and the excerpt and meta run the full width beneath, in that order, so a row with no meta leaves no gap and a
	 * long index reads title first (the same row features.grid draws).
	 */
	:where(.posts--layout-text) .posts__list {
		gap: 0;
		border-block-start: var(--so-space-rule, 2px) solid currentColor;
	}
	:where(.posts--layout-text) .posts__card {
		display: grid;
		grid-template-columns: minmax(0, 1fr) auto;
		align-items: center;
		column-gap: var(--so-space-sm);
		row-gap: var(--so-space-xs);
		padding-block: var(--so-space-xl);
		border-block-end: 1px solid color-mix(in srgb, currentColor 25%, transparent);
		isolation: isolate;
	}
	:where(.posts--layout-text) .posts__card::before {
		counter-increment: posts;
		content: counter(posts, decimal-leading-zero);
		grid-column: 1;
		grid-row: 1;
		font-family: var(--so-text-eyebrow-family);
		font-size: var(--so-text-eyebrow-size);
		line-height: var(--so-text-eyebrow-line-height);
		font-weight: var(--so-text-eyebrow-weight);
		letter-spacing: var(--so-text-eyebrow-tracking);
		color: var(--so-color-muted);
		font-variant-numeric: tabular-nums;
	}
	:where(.posts--layout-text.posts--tone-inverse) .posts__card::before {
		color: var(--so-color-accent);
	}
	/* The row's arrow is a cue the title's link already covers, drawn in a hidden span so it is never read. */
	.posts__cue {
		grid-column: 2;
		grid-row: 1;
		justify-self: end;
		font-family: var(--so-text-h3-family);
		font-size: var(--so-text-h3-size);
		line-height: 1;
		color: var(--so-color-brand);
	}
	.posts__cue::before {
		content: '→';
	}
	.posts__cue:where(:global([dir='rtl'] *))::before {
		content: '←';
	}
	:where(.posts--tone-inverse) .posts__cue {
		color: var(--so-color-accent);
	}
	:where(.posts--layout-text) .posts__body {
		grid-column: 1 / -1;
		grid-row: 2;
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		column-gap: var(--so-space-sm);
		row-gap: var(--so-space-xs);
	}
	:where(.posts--layout-text) .posts__title-heading {
		order: 0;
	}
	:where(.posts--layout-text) .posts__text {
		order: 1;
	}
	:where(.posts--layout-text) .posts__category,
	:where(.posts--layout-text) .posts__meta {
		order: 2;
		flex: 0 1 auto;
	}
	/* In an index row the arrow at the row's end is the resting cue, so Read more is words alone, underlined only while
	   the row is pointed at or focused, as its title is: one cue for one destination. */
	:where(.posts--layout-text) .posts__more {
		order: 3;
		text-decoration: none;
	}
	:where(.posts--layout-text .posts__card:has(a:focus-visible)) .posts__more {
		text-decoration: underline;
	}
	@media (hover: hover) {
		:where(.posts--layout-text .posts__card:hover) .posts__more {
			text-decoration: underline;
		}
	}
	@container posts (max-width: 639.98px) {
		:where(.posts--layout-text) .posts__card {
			grid-template-columns: auto minmax(0, 1fr) auto;
			align-items: start;
		}
		/* A fingertip tall, the title's own minimum, so the number and the arrow sit on its first line. */
		:where(.posts--layout-text) .posts__card::before {
			line-height: 44px;
		}
		.posts__cue {
			grid-column: 3;
			line-height: 44px;
		}
		/* The body lays its words on the row's own three columns, beside the number and the arrow, so its padding and the
		   space between them are there to set. */
		:where(.posts--layout-text) .posts__body {
			grid-row: 1;
			display: grid;
			grid-template-columns: subgrid;
			align-items: start;
		}
		:where(.posts--layout-text) .posts__title-heading {
			grid-column: 2;
			grid-row: 1;
		}
		:where(.posts--layout-text) :is(.posts__text, .posts__category, .posts__meta, .posts__more) {
			grid-column: 1 / -1;
		}
	}

	/* Where there is no pointer to hover with and the cue is an arrow alone, the title carries a quiet underline at rest,
	   so a finger knows the words are the way in. */
	@media (hover: none) {
		:where(.posts:not(.posts--layout-text, .posts--more) .posts__card) :global(a.posts__title) {
			text-decoration: underline;
			text-decoration-thickness: 1px;
			text-decoration-color: color-mix(in srgb, currentColor 45%, transparent);
			text-underline-offset: 0.14em;
		}
	}
	/* Under a mouse the whole tile is the link, so the title underlines wherever the pointer is over it. */
	@media (hover: hover) {
		:where(.posts__card:hover) :global(a.posts__title) {
			text-decoration: underline;
			text-decoration-thickness: 2px;
			text-underline-offset: 0.12em;
		}
	}
	@media (hover: hover) and (prefers-reduced-motion: no-preference) {
		.posts__cue,
		.posts__arrow {
			transition: translate 200ms ease;
		}
		:where(.posts__card:hover) .posts__arrow {
			translate: var(--so-space-2xs) 0;
		}
		:where(.posts__card:hover) .posts__arrow:where(:global([dir='rtl'] *)) {
			translate: calc(var(--so-space-2xs) * -1) 0;
		}
		:where(.posts__card:hover) .posts__cue {
			translate: var(--so-space-xs) 0;
		}
		:where(.posts__card:hover) .posts__cue:where(:global([dir='rtl'] *)) {
			translate: calc(var(--so-space-xs) * -1) 0;
		}
	}
	/* The keyboard sends the cue on too. */
	@media (prefers-reduced-motion: no-preference) {
		:where(.posts__card:has(a:focus-visible)) .posts__arrow {
			translate: var(--so-space-2xs) 0;
		}
		:where(.posts__card:has(a:focus-visible)) .posts__arrow:where(:global([dir='rtl'] *)) {
			translate: calc(var(--so-space-2xs) * -1) 0;
		}
		:where(.posts__card:has(a:focus-visible)) .posts__cue {
			translate: var(--so-space-xs) 0;
		}
		:where(.posts__card:has(a:focus-visible)) .posts__cue:where(:global([dir='rtl'] *)) {
			translate: calc(var(--so-space-xs) * -1) 0;
		}
	}

	/*
	 * Grid and Featured first lay their tiles on twelve tracks (a tile spans six, four or three of them), and each tile is
	 * a subgrid of two of the list's rows: its words, which start level with every other tile's in the row and keep
	 * together however its labels or title wrap, and its cover, which starts on one line with the row's other covers
	 * (or a step below it). The rows keep no gap of their own; the space between one row of tiles and the next is the
	 * tile's end margin (the list hands the last row's back).
	 */
	:where(.posts--layout-grid, .posts--layout-featured) .posts__list {
		display: grid;
		grid-template-columns: repeat(12, minmax(0, 1fr));
		column-gap: var(--so-grid-gutter);
		row-gap: 0;
		margin-block-end: calc(var(--so-space-2xl) * -1);
	}
	.posts__item:where(.posts--layout-grid *, .posts--layout-featured *):where(:not(.posts__item--lead)) {
		grid-column: span 12;
		grid-row: span 2;
		display: grid;
		grid-template-columns: subgrid;
		grid-template-rows: subgrid;
		row-gap: 0;
		margin-block-end: var(--so-space-2xl);
	}
	.posts__card:where(.posts--layout-grid *, .posts--layout-featured *):where(:not(.posts__card--lead)) {
		grid-column: 1 / -1;
		grid-row: 1 / -1;
		/* A plain column instead where its row has no other cover to share a line with (below). */
		display: var(--posts-card-display, grid);
		flex-direction: column;
		grid-template-columns: subgrid;
		grid-template-rows: subgrid;
		row-gap: 0;
	}
	.posts__body:where(.posts--layout-grid *, .posts--layout-featured *):where(:not(.posts__card--lead *)) {
		grid-column: var(--posts-words, 1 / -1);
		grid-row: 1;
	}
	/* The cover: a step of space under the words, a further step down where the tile is a stepped one (below). */
	.posts__media:where(.posts--layout-grid *, .posts--layout-featured *):where(:not(.posts__card--lead *)) {
		grid-column: var(--posts-cover, 1 / -1);
		grid-row: var(--posts-cover-rows, 2);
		margin-block-start: var(--posts-alone-drop, var(--posts-cover-drop, var(--so-space-lg)));
	}
	/* A tile with no cover keeps its words on the row's line and ends there, so its link and focus ring end with them. */
	.posts__card:where(.posts__item--bare *) {
		grid-row: 1;
		align-self: start;
		display: block;
		min-height: 44px;
	}
	/* Masonry: columns of tiles of their own heights, filled down one column and then the next. */
	:where(.posts--layout-masonry) .posts__list {
		display: block;
		column-count: 1;
		column-gap: var(--so-grid-gutter);
	}
	:where(.posts--layout-masonry) .posts__item {
		break-inside: avoid;
		margin-block-end: var(--so-space-2xl);
	}
	/* Featured first: the newest entry large across every column under the heavy rule, its picture beside its words. */
	.posts__item--lead {
		grid-column: 1 / -1;
		margin-block-end: var(--so-space-2xl);
		padding-block-start: var(--so-space-lg);
		border-block-start: var(--so-space-rule, 2px) solid currentColor;
	}
	.posts__card--lead {
		gap: var(--so-space-lg);
	}
	/* The featured entry's title is a step up from the tiles', and a step below the page's own heading. */
	:where(.posts__card--lead) :global(.posts__title) {
		font-size: var(--so-text-h2-size);
	}

	/*
	 * Measured against the section's own width, at the widths a section across the page has on a 768 (whatever the
	 * page's side gutter), 1024 and 1280 px screen. Below the first, every layout is one column, each tile's words above
	 * its picture. In pixels, as the index's breakpoints are: the widest is the content width itself, which a larger
	 * default text size never reaches in rem.
	 */
	@container posts (min-width: 640px) {
		:where(.posts:not(.posts--layout-text) .posts__card) :global(.posts__title) {
			font-size: calc(var(--so-text-h2-size) * 0.72);
		}
		:where(.posts__card--lead) :global(.posts__title) {
			font-size: var(--so-text-h2-size);
		}
		:where(.posts--layout-masonry) .posts__list {
			column-count: 2;
		}
		/* The picture beside the text, on the reading side unless the layout says otherwise. */
		.posts__card--side {
			display: grid;
			grid-template-columns: calc((100% - var(--so-space-xl)) * (40 + var(--posts-picture-adjust)) / 100) minmax(0, 1fr);
			align-items: start;
			gap: var(--so-space-xl);
		}
		:where(.posts__card--side) .posts__media {
			grid-area: 1 / 1;
		}
		:where(.posts__card--side) .posts__body {
			grid-area: 1 / 2;
		}
		/* Image left and Image right keep their side of the screen whichever way the text runs; Alternating starts where reading starts. */
		.posts__card--flip,
		:where(.posts--layout-image-right) .posts__card--side:where(:not(:global([dir='rtl'] *))),
		:where(.posts--layout-image-left) .posts__card--side:where(:global([dir='rtl'] *)) {
			grid-template-columns: minmax(0, 1fr) calc((100% - var(--so-space-xl)) * (40 + var(--posts-picture-adjust)) / 100);
		}
		:where(.posts__card--flip) .posts__media,
		:where(.posts--layout-image-right .posts__card--side:not(:global([dir='rtl'] *))) .posts__media,
		:where(:global([dir='rtl']) .posts--layout-image-left .posts__card--side) .posts__media {
			grid-area: 1 / 2;
		}
		:where(.posts__card--flip) .posts__body,
		:where(.posts--layout-image-right .posts__card--side:not(:global([dir='rtl'] *))) .posts__body,
		:where(:global([dir='rtl']) .posts--layout-image-left .posts__card--side) .posts__body {
			grid-area: 1 / 1;
		}
		/* Alternating is the theme's wide project spreads: the picture two thirds of a wide page (half of a narrower one) and the words
		   beside it, a step lower each time the side changes, with a short bar of the field's colour stepping off the
		   picture's foot toward the next one. No rule between them; the space and the change of side part them. */
		.posts__list:where(.posts--layout-alternating *) {
			gap: var(--so-space-section);
		}
		.posts__item:where(.posts--layout-alternating *):where(:not(:first-child)) {
			padding-block-start: 0;
			border-block-start: 0;
		}
		.posts__card--side:where(.posts--layout-alternating *) {
			grid-template-columns: var(--posts-spread, calc((100% - var(--so-space-xl)) * (50 + var(--posts-picture-adjust)) / 100) minmax(0, 1fr));
			column-gap: var(--so-space-xl);
		}
		.posts__card--flip:where(.posts--layout-alternating *) {
			grid-template-columns: var(--posts-spread-flip, minmax(0, 1fr) calc((100% - var(--so-space-xl)) * (50 + var(--posts-picture-adjust)) / 100));
		}
		.posts__body:where(.posts--layout-alternating .posts__card--side *) {
			align-self: end;
		}
		.posts__body:where(.posts--layout-alternating .posts__card--flip *) {
			align-self: start;
			padding-block-start: var(--so-space-2xl);
		}
		.posts__media:where(.posts--layout-alternating *) {
			position: relative;
		}
		.posts__media:where(.posts--layout-alternating *)::after {
			content: '';
			position: absolute;
			inset-block-start: 100%;
			inset-inline: 50% 0;
			block-size: var(--so-space-xl);
			background: var(--so-color-field, var(--so-color-brand));
		}
		.posts__media:where(.posts--layout-alternating .posts__card--flip *)::after {
			inset-inline: 0 50%;
		}
		:where(.posts--layout-alternating .posts__card) :global(.posts__title) {
			font-size: var(--so-text-h2-size);
		}
		/*
		 * Prints is a designer's portfolio laid out on a table: one print across nine columns and off the page's edge, its
		 * words in the margin at its foot, then two smaller ones at different sizes and heights, the second on a sheet of
		 * the field's colour that runs off the page. Then again, for as many as there are.
		 */
		.posts__list:where(.posts--layout-prints *) {
			display: grid;
			grid-template-columns: repeat(12, minmax(0, 1fr));
			gap: var(--so-space-section) var(--so-grid-gutter);
		}
		.posts__item:where(.posts--layout-prints *) {
			/* The width its words have. */
			--posts-room: calc((100cqi * 5 - var(--so-grid-gutter) * 7) / 12);
			grid-column: 1 / span 5;
			align-self: end;
		}
		.posts__item:where(.posts--layout-prints *):where(:not(:first-child)) {
			padding-block-start: 0;
			border-block-start: 0;
		}
		.posts__item:where(.posts--layout-prints *):where(:nth-child(3n + 1)) {
			--posts-room: 100cqi;
			grid-column: 1 / -1;
		}
		.posts__item:where(.posts--layout-prints *):where(:nth-child(3n + 1):not(.posts__item--bare)) {
			--posts-room: calc((100cqi - var(--so-space-xl)) * (25 - var(--posts-picture-adjust)) / 100 + var(--so-space-xl) * 0.75);
		}
		.posts__item:where(.posts--layout-prints *):where(:nth-child(3n + 3)) {
			--posts-room: calc((100cqi - var(--so-grid-gutter)) / 2);
			grid-column: 7 / -1;
			margin-block-start: var(--so-space-2xl);
		}
		.posts__card:where(.posts--layout-prints .posts__item:not(:nth-child(3n + 1)) > *) {
			flex-direction: column-reverse;
		}
		.posts__card:where(.posts--layout-prints .posts__item:nth-child(3n + 1):not(.posts__item--bare) > *) {
			display: grid;
			grid-template-columns: minmax(0, 1fr) calc((100% - var(--so-space-xl)) * (75 + var(--posts-picture-adjust)) / 100);
			align-items: end;
			gap: var(--so-space-xl);
		}
		/* The margin is narrow, so a word too wide for it may take up to three quarters of the gap before its picture. */
		.posts__title-heading:where(.posts--layout-prints .posts__item:nth-child(3n + 1):not(.posts__item--bare) *) {
			inline-size: min-content;
			min-inline-size: 100%;
			max-inline-size: calc(100% + var(--so-space-xl) * 0.75);
			-webkit-hyphens: manual;
			hyphens: manual;
		}
		/* The margin holds the labels and the arrow on one line; the cue's words would not fit beside them. */
		.posts__more:where(.posts--layout-prints .posts__item:nth-child(3n + 1) .posts__head *) {
			display: none;
		}
		.posts__media:where(.posts--layout-prints .posts__item:nth-child(3n + 1) *) {
			margin-inline-end: calc(-1 * max(var(--so-container-gutter), (100vw - var(--so-container-content)) / 2));
		}
		.posts__media:where(.posts--layout-prints .posts__item:nth-child(3n + 3) *) {
			position: relative;
			isolation: isolate;
		}
		.posts__media:where(.posts--layout-prints .posts__item:nth-child(3n + 3) *)::before {
			content: '';
			position: absolute;
			z-index: -1;
			inset-block: calc(-1 * var(--so-space-xl)) var(--so-space-2xl);
			inset-inline: 50% calc(-1 * max(var(--so-container-gutter), (100vw - var(--so-container-content)) / 2));
			background: var(--so-color-field, var(--so-color-brand));
		}
		:where(.posts--layout-prints .posts__card) :global(.posts__title) {
			font-size: min(max(var(--so-text-body-size), var(--posts-room) / var(--posts-longest, 1)), var(--so-text-h2-size));
		}
		/* Featured first: the picture takes seven columns of twelve and the words start level with its top, one step in. */
		.posts__card--split {
			display: grid;
			grid-template-columns: calc((100% - var(--so-grid-gutter)) * var(--posts-lead-share) / 12) minmax(0, 1fr);
			align-items: start;
			gap: var(--so-grid-gutter);
		}
		:where(.posts__card--split) .posts__media {
			grid-area: 1 / 1;
		}
		:where(.posts__card--split) .posts__body {
			grid-area: 1 / 2;
		}
		/*
		 * Text only: number, body and arrow side by side on one row, the title, the excerpt and then the labels down the
		 * body's one column; from the widest step the labels move to a rail of their own beside the title (below).
		 */
		:where(.posts--layout-text) .posts__card {
			/* The number's track is features.grid's, so the titles of a ruled list of either kind start on one line. */
			grid-template-columns: 3.5rem minmax(0, 1fr) 2.5rem;
			align-items: start;
			column-gap: var(--so-grid-gutter);
		}
		:where(.posts--layout-text) .posts__card::before {
			grid-column: 1;
			padding-block-start: var(--so-space-xs);
		}
		.posts__cue {
			grid-column: 3;
			padding-block-start: var(--so-space-xs);
		}
		:where(.posts--layout-text) .posts__body {
			grid-column: 2;
			grid-row: 1;
			display: grid;
			grid-template-columns: minmax(0, 1fr);
			align-items: start;
		}
	}

	/*
	 * The columns, each width range drawing one count of them, the stepped covers dropping by a step that suits the
	 * width (a short one where two tiles share the row, so no cover drifts from its words). Two across (a tablet, or a
	 * list of two columns at any width): six tracks a tile, the cover stepping down on the right of the first row and
	 * the left of the next. Three across: four tracks a tile, the middle cover of each row a step down. Four across, once the section is wide enough
	 * for four tiles of a readable measure: three tracks a tile, the covers of the even tiles stepping down in one row
	 * and of the odd ones in the next. A short last row is composed rather than left with a hole: two or three tiles
	 * share its width; a tile alone sets its words across the start tracks beside a cover one tile wide, level with the
	 * words' top. Featured first counts its tiles from the second entry.
	 */
	@container posts (min-width: 640px) and (max-width: 943.98px) {
		/* A row of two whose other tile has no cover: the cover follows its own words. */
		.posts__item:where(.posts--layout-grid .posts__list > :nth-child(2n + 1):has(+ .posts__item--bare), .posts--layout-grid .posts__list > .posts__item--bare:nth-child(2n + 1) + *),
		.posts__item:where(.posts--layout-featured .posts__list > :nth-child(2n + 2):has(+ .posts__item--bare), .posts--layout-featured .posts__list > .posts__item--bare:nth-child(2n + 2) + *) {
			--posts-card-display: flex;
		}
		.posts__item:where(.posts--layout-grid .posts__list > :not(.posts__item--lead)) {
			grid-column: span 6;
		}
		.posts__item:where(.posts--layout-featured .posts__list > :not(.posts__item--lead)) {
			grid-column: span 6;
		}
		.posts__item:where(.posts--layout-grid .posts__list > :is(:nth-child(4n + 2), :nth-child(4n + 3))),
		.posts__item:where(.posts--layout-featured .posts__list > :is(:nth-child(4n + 3), :nth-child(4n + 4))) {
			--posts-cover-drop: calc(var(--so-space-lg) + min(var(--so-space-step, var(--so-space-xl)), var(--so-space-xl)));
		}
		.posts__item:where(.posts--layout-grid .posts__list > :nth-child(2n + 1):last-child),
		.posts__item:where(.posts--layout-featured .posts__list > :nth-child(2n + 2):last-child) {
			grid-column: 1 / -1;
			--posts-words: 1 / 7;
			--posts-cover: 7 / -1;
			--posts-cover-rows: 1 / -1;
			--posts-alone-drop: 0;
		}
	}
	@container posts (min-width: 944px) {
		/* A row of two whose other tile has no cover: the cover follows its own words. */
		.posts__item:where(.posts--layout-grid .posts__list--columns-2 > :nth-child(2n + 1):has(+ .posts__item--bare), .posts--layout-grid .posts__list--columns-2 > .posts__item--bare:nth-child(2n + 1) + *),
		.posts__item:where(.posts--layout-featured .posts__list--columns-2 > :nth-child(2n + 2):has(+ .posts__item--bare), .posts--layout-featured .posts__list--columns-2 > .posts__item--bare:nth-child(2n + 2) + *) {
			--posts-card-display: flex;
		}
		/* Text only: the labels, when the row has any, take a narrow rail at the body's end, beside the title, once the
		   title and excerpt keep a full measure beside it. */
		:where(.posts--layout-text .posts__card--meta) .posts__body {
			grid-template-columns: minmax(0, 1fr) minmax(8rem, 14rem);
			column-gap: var(--so-grid-gutter);
		}
		:where(.posts--layout-text .posts__card--meta) .posts__title-heading {
			grid-column: 1;
			grid-row: 1 / span 3;
		}
		:where(.posts--layout-text .posts__card--meta) .posts__category,
		:where(.posts--layout-text .posts__card--meta) .posts__meta {
			grid-column: 2;
			text-align: end;
		}
		/* The rail's first label sits level with the number and the arrow, on the title's first line. */
		:where(.posts--layout-text .posts__card--meta) .posts__category {
			grid-row: 1;
			padding-block-start: var(--so-space-xs);
		}
		:where(.posts--layout-text .posts__card--meta) .posts__meta {
			grid-row: 2;
			justify-content: end;
		}
		:where(.posts--layout-text .posts__card--meta .posts__body:not(:has(.posts__category))) .posts__meta {
			padding-block-start: var(--so-space-xs);
		}
		:where(.posts--layout-text .posts__card--meta) .posts__text,
		:where(.posts--layout-text .posts__card--meta) .posts__more {
			grid-column: 1;
		}
		/* With no labels, the title and its excerpt share the row as features.grid's statement and description do: the
		   title across the first half, the excerpt (and any Read more) beside it, so a ruled index of either kind uses
		   the width the same way rather than leaving the row's far half empty. */
		:where(.posts--layout-text .posts__card:not(.posts__card--meta)) .posts__body {
			grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
			column-gap: var(--so-grid-gutter);
		}
		:where(.posts--layout-text .posts__card:not(.posts__card--meta)) .posts__title-heading {
			grid-column: 1;
			grid-row: 1 / span 2;
		}
		:where(.posts--layout-text .posts__card:not(.posts__card--meta)) :is(.posts__text, .posts__more) {
			grid-column: 2;
		}
		/* A title with nothing beside it runs the whole row, in a closer list. */
		:where(.posts--layout-text .posts__card:not(.posts__card--meta)) .posts__title-heading:where(:only-child) {
			grid-column: 1 / -1;
		}
		/* The excerpt's first line sits level with the title's, as features.grid's description does. */
		:where(.posts--layout-text .posts__card:not(.posts__card--meta)) .posts__text {
			margin-block-start: var(--so-space-xs);
		}
		:where(.posts--layout-masonry) .posts__list:where(:not(.posts__list--columns-2)) {
			column-count: 3;
		}
		.posts__item:where(.posts--layout-grid .posts__list--columns-2 > :not(.posts__item--lead)) {
			grid-column: span 6;
		}
		.posts__item:where(.posts--layout-featured .posts__list--columns-2 > :not(.posts__item--lead)) {
			grid-column: span 6;
		}
		.posts__item:where(.posts--layout-grid .posts__list--columns-2 > :is(:nth-child(4n + 2), :nth-child(4n + 3))),
		.posts__item:where(.posts--layout-featured .posts__list--columns-2 > :is(:nth-child(4n + 3), :nth-child(4n + 4))) {
			--posts-cover-drop: calc(var(--so-space-lg) + min(var(--so-space-step, var(--so-space-xl)), var(--so-space-xl)));
		}
		.posts__item:where(.posts--layout-grid .posts__list--columns-2 > :nth-child(2n + 1):last-child),
		.posts__item:where(.posts--layout-featured .posts__list--columns-2 > :nth-child(2n + 2):last-child) {
			grid-column: 1 / -1;
			--posts-words: 1 / 7;
			--posts-cover: 7 / -1;
			--posts-cover-rows: 1 / -1;
			--posts-alone-drop: 0;
		}
	}
	@container posts (min-width: 944px) and (max-width: 1099.98px) {
		/* A row of two whose other tile has no cover: the cover follows its own words. */
		.posts__item:where(.posts--layout-grid :is(.posts__list--columns-3, .posts__list--columns-4) > :nth-child(3n + 1):nth-last-child(2):has(+ .posts__item--bare), .posts--layout-grid :is(.posts__list--columns-3, .posts__list--columns-4) > .posts__item--bare:nth-child(3n + 1):nth-last-child(2) + *),
		.posts__item:where(.posts--layout-featured :is(.posts__list--columns-3, .posts__list--columns-4) > :nth-child(3n + 2):nth-last-child(2):has(+ .posts__item--bare), .posts--layout-featured :is(.posts__list--columns-3, .posts__list--columns-4) > .posts__item--bare:nth-child(3n + 2):nth-last-child(2) + *) {
			--posts-card-display: flex;
		}
		.posts__item:where(.posts--layout-grid :is(.posts__list--columns-3, .posts__list--columns-4) > :not(.posts__item--lead)) {
			grid-column: span 4;
		}
		.posts__item:where(.posts--layout-featured :is(.posts__list--columns-3, .posts__list--columns-4) > :not(.posts__item--lead)) {
			grid-column: span 4;
		}
		.posts__item:where(.posts--layout-grid :is(.posts__list--columns-3, .posts__list--columns-4) > :is(:nth-child(3n + 2))),
		.posts__item:where(.posts--layout-featured :is(.posts__list--columns-3, .posts__list--columns-4) > :is(:nth-child(3n + 3))) {
			--posts-cover-drop: calc(var(--so-space-lg) + var(--so-space-step, var(--so-space-2xl)));
		}
		.posts__item:where(.posts--layout-grid :is(.posts__list--columns-3, .posts__list--columns-4) > :is(:nth-child(3n + 1):nth-last-child(2), :nth-child(3n + 2):nth-last-child(1))),
		.posts__item:where(.posts--layout-featured :is(.posts__list--columns-3, .posts__list--columns-4) > :is(:nth-child(3n + 2):nth-last-child(2), :nth-child(3n + 3):nth-last-child(1))) {
			grid-column: span 6;
		}
		.posts__item:where(.posts--layout-grid :is(.posts__list--columns-3, .posts__list--columns-4) > :nth-child(3n + 1):last-child),
		.posts__item:where(.posts--layout-featured :is(.posts__list--columns-3, .posts__list--columns-4) > :nth-child(3n + 2):last-child) {
			grid-column: 1 / -1;
			--posts-words: 1 / 9;
			--posts-cover: 9 / -1;
			--posts-cover-rows: 1 / -1;
			--posts-alone-drop: 0;
		}
	}
	@container posts (min-width: 1100px) {
		/* A row of two whose other tile has no cover: the cover follows its own words. */
		.posts__item:where(.posts--layout-grid .posts__list--columns-3 > :nth-child(3n + 1):nth-last-child(2):has(+ .posts__item--bare), .posts--layout-grid .posts__list--columns-3 > .posts__item--bare:nth-child(3n + 1):nth-last-child(2) + *),
		.posts__item:where(.posts--layout-featured .posts__list--columns-3 > :nth-child(3n + 2):nth-last-child(2):has(+ .posts__item--bare), .posts--layout-featured .posts__list--columns-3 > .posts__item--bare:nth-child(3n + 2):nth-last-child(2) + *) {
			--posts-card-display: flex;
		}
		/* A row of two whose other tile has no cover: the cover follows its own words. */
		.posts__item:where(.posts--layout-grid .posts__list--columns-4 > :nth-child(4n + 1):nth-last-child(2):has(+ .posts__item--bare), .posts--layout-grid .posts__list--columns-4 > .posts__item--bare:nth-child(4n + 1):nth-last-child(2) + *),
		.posts__item:where(.posts--layout-featured .posts__list--columns-4 > :nth-child(4n + 2):nth-last-child(2):has(+ .posts__item--bare), .posts--layout-featured .posts__list--columns-4 > .posts__item--bare:nth-child(4n + 2):nth-last-child(2) + *) {
			--posts-card-display: flex;
		}
		:where(.posts--layout-masonry) .posts__list:where(.posts__list--columns-4) {
			column-count: 4;
		}
		/* A quarter-width tile's title a step smaller, so a two-line title stays two lines. */
		:where(.posts__list--columns-4 .posts__card:not(.posts__card--lead)) :global(.posts__title) {
			font-size: calc(var(--so-text-h2-size) * 0.58);
		}
		.posts__item:where(.posts--layout-grid .posts__list--columns-3 > :not(.posts__item--lead)) {
			grid-column: span 4;
		}
		.posts__item:where(.posts--layout-featured .posts__list--columns-3 > :not(.posts__item--lead)) {
			grid-column: span 4;
		}
		.posts__item:where(.posts--layout-grid .posts__list--columns-3 > :is(:nth-child(3n + 2))),
		.posts__item:where(.posts--layout-featured .posts__list--columns-3 > :is(:nth-child(3n + 3))) {
			--posts-cover-drop: calc(var(--so-space-lg) + var(--so-space-step, var(--so-space-2xl)));
		}
		.posts__item:where(.posts--layout-grid .posts__list--columns-3 > :is(:nth-child(3n + 1):nth-last-child(2), :nth-child(3n + 2):nth-last-child(1))),
		.posts__item:where(.posts--layout-featured .posts__list--columns-3 > :is(:nth-child(3n + 2):nth-last-child(2), :nth-child(3n + 3):nth-last-child(1))) {
			grid-column: span 6;
		}
		.posts__item:where(.posts--layout-grid .posts__list--columns-3 > :nth-child(3n + 1):last-child),
		.posts__item:where(.posts--layout-featured .posts__list--columns-3 > :nth-child(3n + 2):last-child) {
			grid-column: 1 / -1;
			--posts-words: 1 / 9;
			--posts-cover: 9 / -1;
			--posts-cover-rows: 1 / -1;
			--posts-alone-drop: 0;
		}
		.posts__item:where(.posts--layout-grid .posts__list--columns-4 > :not(.posts__item--lead)) {
			grid-column: span 3;
		}
		.posts__item:where(.posts--layout-featured .posts__list--columns-4 > :not(.posts__item--lead)) {
			grid-column: span 3;
		}
		.posts__item:where(.posts--layout-grid .posts__list--columns-4 > :is(:nth-child(8n + 2), :nth-child(8n + 4), :nth-child(8n + 5), :nth-child(8n + 7))),
		.posts__item:where(.posts--layout-featured .posts__list--columns-4 > :is(:nth-child(8n + 3), :nth-child(8n + 5), :nth-child(8n + 6), :nth-child(8n + 8))) {
			--posts-cover-drop: calc(var(--so-space-lg) + var(--so-space-step, var(--so-space-2xl)));
		}
		.posts__item:where(.posts--layout-grid .posts__list--columns-4 > :is(:nth-child(4n + 1):nth-last-child(2), :nth-child(4n + 2):nth-last-child(1))),
		.posts__item:where(.posts--layout-featured .posts__list--columns-4 > :is(:nth-child(4n + 2):nth-last-child(2), :nth-child(4n + 3):nth-last-child(1))) {
			grid-column: span 6;
		}
		.posts__item:where(.posts--layout-grid .posts__list--columns-4 > :is(:nth-child(4n + 1):nth-last-child(3), :nth-child(4n + 2):nth-last-child(2), :nth-child(4n + 3):nth-last-child(1))),
		.posts__item:where(.posts--layout-featured .posts__list--columns-4 > :is(:nth-child(4n + 2):nth-last-child(3), :nth-child(4n + 3):nth-last-child(2), :nth-child(4n + 4):nth-last-child(1))) {
			grid-column: span 4;
		}
		.posts__item:where(.posts--layout-grid .posts__list--columns-4 > :nth-child(4n + 1):last-child),
		.posts__item:where(.posts--layout-featured .posts__list--columns-4 > :nth-child(4n + 2):last-child) {
			grid-column: 1 / -1;
			--posts-words: 1 / 10;
			--posts-cover: 10 / -1;
			--posts-cover-rows: 1 / -1;
			--posts-alone-drop: 0;
		}
	}
	/* Beside a tile with no cover the step has nothing to step against, so the cover keeps the plain gap. Here, after
	   the width ranges above, so it wins at the same specificity. */
	.posts__item:where(.posts__item--bare + *, :has(+ .posts__item--bare)) {
		--posts-cover-drop: var(--so-space-lg);
	}


	/*
	 * Each tile and each row of the Text only index is one link under any pointer: its title covers it (the picture, the
	 * meta, the excerpt and the cue, which the link covers), and the keyboard's ring goes round the tile rather than
	 * the title. Nothing else in a tile is a link, so nothing needs lifting above the cover. Keep a short title itself a
	 * fingertip tall too, even without the cover, so it works as an ordinary link in every layout.
	 */
	:where(.posts__card) :global(a.posts__title) {
		display: block;
		min-height: 44px;
		min-width: min(44px, 100%);
		align-content: center;
	}
	.posts__card {
		isolation: isolate;
	}
	:where(.posts__card) :global(a.posts__title:where(.so-stretched-link))::after {
		content: '';
		position: absolute;
		inset: 0;
		z-index: 1;
	}
	:where(.posts__card) :global(a.posts__title:where(:focus-visible)) {
		outline: none;
	}
	:where(.posts__card) :global(a.posts__title:where(:focus-visible))::after {
		outline: 3px solid var(--so-surface-ink, var(--so-color-focus));
		outline-offset: var(--so-space-2xs);
	}
	:where(.posts--tone-inverse .posts__card) :global(a.posts__title:where(:focus-visible))::after {
		outline-color: var(--so-color-on-inverse);
	}
	/* The opening (BRIEF.md, stepping). From a tablet the eyebrow, heading and standfirst sit on the site's columns and
	   share two lines with every other Rondo section: the start edge, and a step line (column 5 of twelve on a tablet,
	   the half-way column 7 from a desktop). The heading runs across the top and the standfirst drops below it from
	   the step line. Split sets the heading up to the step line and the standfirst beside it, level with the heading's
	   last line; inset starts the whole opening on the step line, the content beneath back at the start edge. */
	@media (min-width: 768px) {
		.posts__intro {
			--posts-tracks: max(2, var(--so-grid-columns));
			--posts-step: calc(round(down, var(--posts-tracks) / 3, 1) + 1);
			--posts-half: calc(round(down, var(--posts-tracks) / 2, 1) + 1);
			display: grid;
			grid-template-columns: repeat(var(--posts-tracks), minmax(0, 1fr));
			align-items: end;
			column-gap: min(var(--so-grid-gutter), 85% / var(--posts-tracks));
			row-gap: var(--so-space-xs);
			max-width: none;
		}
		.posts__eyebrow:where(.posts__intro > *),
		.posts__heading:where(.posts__intro > *) {
			grid-column: 1 / -1;
			min-width: 0;
		}
		.posts__lead:where(.posts__intro > *) {
			grid-column: var(--posts-step) / -1;
			max-width: 36rem;
			margin-block-start: var(--so-space-xs);
		}
		/* Without a heading the standfirst stays under its eyebrow at the start edge, unless the whole opening is inset. */
		.posts__lead:where(.posts:not(.posts--opening-inset) .posts__intro:not(:has(> .posts__heading)) > *) {
			grid-column: 1 / -1;
		}
		/* Split, from a tablet: the eyebrow and heading up to the half-way line, kept clear of it, and the standfirst
		   beside them from that line, level with the heading's first line, however long either runs. With no heading,
		   or no standfirst, the opening keeps its stepped shape. */
		.posts__eyebrow:where(.posts--opening-split .posts__intro:has(> .posts__heading + .posts__lead) > *) {
			grid-row: 1;
			grid-column: 1 / var(--posts-half);
		}
		.posts__heading:where(.posts--opening-split .posts__intro:has(> .posts__heading + .posts__lead) > *) {
			grid-row: 2;
			grid-column: 1 / var(--posts-half);
			align-self: start;
			padding-inline-end: var(--so-space-xl);
		}
		.posts__lead:where(.posts--opening-split .posts__intro:has(> .posts__heading + .posts__lead) > *) {
			grid-row: 2;
			grid-column: var(--posts-half) / -1;
			align-self: start;
			margin-block-start: 0;
			padding-block-start: var(--so-space-xs);
		}
		/* With no eyebrow the pair takes the first row. */
		.posts__heading:where(.posts--opening-split .posts__intro:has(> .posts__heading + .posts__lead):not(:has(> .posts__eyebrow)) > *),
		.posts__lead:where(.posts--opening-split .posts__intro:has(> .posts__heading + .posts__lead):not(:has(> .posts__eyebrow)) > *) {
			grid-row: 1;
		}
		:where(.posts--opening-inset) .posts__intro > * {
			grid-column: var(--posts-step) / -1;
		}
	}
	@media (min-width: 1024px) {
		.posts__intro {
			--posts-step: calc(round(down, var(--posts-tracks) / 2, 1) + 1);
		}
		.posts__heading:where(.posts__intro > *) {
			grid-column: 1 / min(calc(var(--posts-step) + 2), calc(var(--posts-tracks) + 1));
		}
		.posts__heading:where(.posts--opening-inset .posts__intro > *) {
			grid-column: var(--posts-step) / -1;
		}
		.posts__heading:where(.posts--opening-split .posts__intro:has(> .posts__heading + .posts__lead) > *) {
			grid-column: 1 / var(--posts-half);
		}
	}

	/* The full spread, once the words keep a comfortable line on their third. */
	@container posts (min-width: 900px) {
		.posts__card--side:where(.posts--layout-alternating *) {
			--posts-spread: calc((100% - var(--so-space-2xl)) * (200 / 3 + var(--posts-picture-adjust)) / 100) minmax(0, 1fr);
			--posts-spread-flip: minmax(0, 1fr) calc((100% - var(--so-space-2xl)) * (200 / 3 + var(--posts-picture-adjust)) / 100);
			column-gap: var(--so-space-2xl);
		}
	}

	/*
	 * On a phone the first entry keeps its full picture and the ones after it are set small: the picture beside the labels
	 * and the title, the premise across both, so three projects are read in two screens. Last, over each layout's own rules.
	 */
	@container posts (max-width: 479.98px) {
		.posts__item--paired {
			display: block;
			grid-column: 1 / -1;
			grid-row: auto;
		}
		.posts__card:where(.posts__item--paired *) {
			display: grid;
			grid-template-columns: repeat(2, minmax(0, 1fr));
			grid-template-rows: auto 1fr auto;
			gap: 0 var(--so-space-sm);
		}
		:where(.posts__item--paired) .posts__body {
			display: contents;
		}
		.posts__head:where(.posts__item--paired *),
		.posts__title-heading:where(.posts__item--paired *) {
			grid-column: 2;
		}
		/* The arrow keeps the labels' first line; a long list of labels wraps beside it. */
		.posts__head:where(.posts__item--paired *) {
			flex-wrap: nowrap;
			column-gap: var(--so-space-xs);
		}
		.posts__go:where(.posts__item--paired *) {
			padding-inline-start: 0;
		}
		.posts__labels:where(.posts__item--paired *) {
			flex-basis: 0;
		}
		.posts__media:where(.posts__item--paired *) {
			grid-column: 1;
			grid-row: 1 / span 2;
			margin-block-start: 0;
		}
		:where(.posts__item--paired) .posts__text {
			grid-column: 1 / -1;
			grid-row: 3;
			margin-block-start: var(--so-space-sm);
		}
		/* A credit, date or long category deserves the full line above a small picture. The title still
		   sits beside the picture, and the premise starts under both. */
		:where(.posts__item--details) .posts__head {
			grid-column: 1 / -1;
			margin-block-end: var(--so-space-sm);
		}
		:where(.posts__item--details) .posts__title-heading {
			margin-block-start: 0;
		}
		:where(.posts__item--details) .posts__media {
			grid-row: 2;
		}
		/* Beside its picture the cue is the arrow alone; the title is the link. */
		.posts__more:where(.posts__item--paired *) {
			display: none;
		}
		:where(.posts__item--paired) :global(.posts__title) {
			font-size: min(max(var(--so-text-body-size), (100cqi - var(--so-space-sm)) / 2 / var(--posts-longest, 1)), var(--so-text-h2-size) * 0.76, 7.2cqi);
		}
	}
	/* On the narrowest phones the labels need the arrow's place to keep their words whole. */
	@container posts (max-width: 329.98px) {
		.posts__go:where(.posts__item--paired:not(.posts__item--details) *) {
			display: none;
		}
	}
</style>
