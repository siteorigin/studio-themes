<script>
	/**
	 * Services index. The move: the services are numbered rows hung from one strong rule in the wide column, the
	 * heading group standing in a rail beside them (title, tag, summary, and an arrow when the whole row is a link).
	 * The other layouts keep the same rules and hairlines: two or three hairline-celled columns, or the heading
	 * pinned beside a single column of cells. A card's own picture is a thumbnail in the index and a mark in a cell.
	 * With `hideEmpty` (a list drawn from a collection, such as an entry's related records) the section is left out
	 * while the list has none, except in the editor's Edit, where it stays to be selected.
	 */
	import { has } from '../runtime/util.js';
	import SoIcon from '../runtime/Icon.svelte';
	import SoImage from '../runtime/Image.svelte';
	import SoLink from '../runtime/Link.svelte';

	let {
		eyebrow = 'What we do',
		heading = 'Advice built around how your business actually runs',
		headingLevel = 'h2',
		lead = 'Three kinds of engagement, each with a written scope and one named adviser. We begin with a conversation, not a proposal template.',
		items = [],
		hideEmpty = false,
		pinHeading = true,
		variant_tone = 'default',
		variant_layout = 'index',
		so_text,
		so_editing,
		so_oi,
		so_o = undefined,
		so_id = undefined,
		so_appear = undefined,
		so_stagger = undefined,
		class: className = ''
	} = $props();

	const hasIntro = $derived(has(eyebrow) || has(heading) || has(lead));
	/** Each row's title sits one level below the section's heading (Heading 6 at most), so the page's outline skips none. */
	const itemHeading = $derived(`h${Math.min(Number(/^h([1-6])$/.exec(headingLevel)?.[1] ?? 2) + 1, 6)}`);
	const index = $derived(variant_layout === 'index');
	const split = $derived(variant_layout === 'sticky-split');
	/** A row goes somewhere when its link has a destination, with or without words of its own (a collection's rows have none). */
	const goes = (link) => typeof link?.href === 'string' && /^(https?:|mailto:|tel:|#|\/)/i.test(link.href);
	// Cleared rows leave no empty numbers. Keep them available on the editing canvas.
	const rows = $derived(Array.isArray(items) ? items.filter((item) =>
		so_editing || has(item.title) || has(item.description) || has(item.tag) || has(item.image) || (has(item.linkLabel) && goes(item.link))
	) : []);
	/**
	 * How many columns a hairline-celled layout has on a wide screen (the compact one fits three); the default grid takes
	 * two for two or four cells, so none is left alone on a row of its own or beside an empty third.
	 */
	const count = $derived(rows.length);
	const columns = $derived(variant_layout === 'two-columns' || (variant_layout === 'default' && (count === 2 || count === 4)) ? 2 : variant_layout === 'four-columns' && count % 4 === 0 ? 4 : 3);
	/** Three cells (or six, or nine) go three across from a tablet, so the third never stands alone on a row of its own. */
	const threes = $derived(columns === 3 && count > 0 && count % 3 === 0);
	/** A cell's photo runs across it only when every cell has one, so the titles of a row start on one line. */
	const allWide = $derived(count > 0 && rows.every((item) => has(item.image) && wide(item.image)));
	/** Some cells have a photo and some do not: each photo stands as a small plate, and every cell keeps a mark box of its height. */
	const mixed = $derived(!allWide && rows.some((item) => has(item.image) && wide(item.image)));
	/** The cells keep a place for a mark only when one of them has a picture or an icon. */
	const marked = $derived(rows.some((item) => has(item.image) || has(item.icon)));
	/** The index reserves a column for thumbnails only when a row has a picture. */
	const hasPictures = $derived(index && rows.some((item) => has(item.image)));
	const pad = (n) => String(n).padStart(2, '0');
	// A clock range in the text ("16:30–17:30", in any digits, a word written onto it or not) reads from its start time
	// whichever way the page runs: in right-to-left prose the Unicode bidi rules would otherwise show its end time first.
	const CLOCK_RANGE = /(?<![\p{N}:])(\p{Nd}{1,2}:\p{Nd}{2}[ \t  ]*[–—-][ \t  ]*\p{Nd}{1,2}:\p{Nd}{2})(?![\p{N}:])/u;
	/**
	 * A picture of a photo's shape (from 4:3 to 5:2) runs across a cell at its own shape; any other (a square logo, a
	 * portrait, a wordmark) stands as a mark of one height in every cell.
	 */
	const wide = (image) => Number(image?.width) >= Number(image?.height) * 1.3 && Number(image?.width) <= Number(image?.height) * 2.5;
</script>

{#snippet prose(copy)}{#if CLOCK_RANGE.test(copy)}{#each String(copy).split(CLOCK_RANGE) as part, i (i)}{#if i % 2}<bdo dir="ltr">{part}</bdo>{:else}{part}{/if}{/each}{:else}{copy}{/if}{/snippet}

{#if !hideEmpty || count || so_editing}
<section
	class={['features', 'so-section', `features--tone-${variant_tone}`, `features--layout-${variant_layout}`, so_o?.root, className]}
	id={so_id} data-appear={so_appear} data-appear-stagger={so_stagger}
>
	<div class={['features__inner', so_o?.container]}>
		{#if hasIntro}
			<div class={['features__intro', pinHeading && 'features__intro--pinned', so_o?.intro]}>
				{#if has(eyebrow)}<p data-so-text={so_text?.('eyebrow')} class={['features__eyebrow', so_o?.eyebrow]}>{eyebrow}</p>{/if}
				{#if has(heading)}
					<svelte:element this={headingLevel} data-so-text={so_text?.('heading')} class={['features__heading', so_o?.heading]}>{heading}</svelte:element>
				{/if}
				{#if has(lead)}<p data-so-text={so_text?.('lead')} class={['features__lead', so_o?.lead]}>{lead}</p>{/if}
			</div>
		{/if}
		{#if count}
			<ul class={['features__grid', !index && !split && `features__grid--columns-${columns}`, !index && !split && threes && 'features__grid--threes', hasPictures && 'features__grid--pictures', !index && !split && mixed && 'features__grid--mixed', so_o?.grid]}>
				{#each items as item (item.id)}
					{#if rows.includes(item)}
						{@const linked = goes(item.link) && (has(item.title) || has(item.linkLabel))}
						{@const labelled = has(item.linkLabel) && (linked || so_editing)}
						<li class={['features__card', linked && 'features__card--linked', has(item.image) && wide(item.image) && (split || allWide) && 'features__card--wide', so_o?.card, so_oi?.[item.id]?.card]}>
							{#if index}
								<span class="features__num" aria-hidden="true">{pad(rows.indexOf(item) + 1)}</span>
								{#if has(item.image)}
									<SoImage image={item.image} sizes="auto, 6rem" class={['features__thumb', so_o?.cardImage, so_oi?.[item.id]?.cardImage]} />
								{/if}
							{:else if marked}
								<div class={['features__mark', has(item.image) && wide(item.image) && (split || allWide) && 'features__mark--wide', has(item.image) && wide(item.image) && (split || allWide) && so_o?.widePicture]}>
									{#if has(item.image)}
										{#if wide(item.image) && (split || allWide)}
											<SoImage image={item.image} sizes="auto, (min-width: 1024px) 400px, (min-width: 768px) 50vw, 100vw" class={['features__image', 'features__image--wide', so_o?.cardImage, so_oi?.[item.id]?.cardImage]} />
										{:else}
											<SoImage image={item.image} sizes="auto, 6rem" class={['features__image', wide(item.image) && 'features__image--plate', so_o?.cardImage, so_oi?.[item.id]?.cardImage]} />
										{/if}
									{:else if has(item.icon)}
										<SoIcon name={item.icon} class={['features__icon', so_o?.cardIcon]} />
									{/if}
								</div>
							{/if}
							{#if has(item.title)}
								<svelte:element this={itemHeading} data-so-text={so_text?.('items.title', item.id)} class={['features__title', so_o?.cardTitle, so_oi?.[item.id]?.cardTitle]}>
									{#if linked && !labelled}
										<SoLink link={item.link} appearance="plain" class="features__link features__link--title">{item.title}{#if !index}<span class="features__go" aria-hidden="true"></span>{/if}</SoLink>
									{:else}
										{item.title}
									{/if}
								</svelte:element>
							{/if}
							{#if has(item.tag)}<p data-so-text={so_text?.('items.tag', item.id)} class={['features__tag', so_o?.cardTag, so_oi?.[item.id]?.cardTag]}>{item.tag}</p>{/if}
							{#if has(item.description) || labelled}
								<div class="features__more">
									{#if has(item.description)}<p data-so-text={so_text?.('items.description', item.id)} class={['features__text', so_o?.cardText, so_oi?.[item.id]?.cardText]}>{@render prose(item.description)}</p>{/if}
									{#if labelled}
										<SoLink data-so-text={so_text?.('items.linkLabel', item.id)} link={item.link} appearance={index ? 'plain' : 'text'} class="features__link">{item.linkLabel}</SoLink>
									{/if}
								</div>
							{/if}
							{#if index && linked}<SoIcon name="arrow-right" class="features__arrow" />{/if}
						</li>
					{/if}
				{/each}
			</ul>
		{/if}
	</div>
</section>
{/if}

<style>
	/*
	 * Each tone paints its ground at no specificity. The quiet text colour (the muted ink, or a softer white on the
	 * dark band) and the rules are read from the section, so every tone draws the same hairlines.
	 */
	:where(.features--tone-default) {
		background-color: var(--so-color-background);
		color: var(--so-color-text);
	}
	:where(.features--tone-muted) {
		background-color: var(--so-color-surface-alt);
		color: var(--so-color-text);
	}
	:where(.features--tone-inverse) {
		background-color: var(--so-color-inverse);
		color: var(--so-color-on-inverse);
	}
	.features {
		--features-quiet: var(--so-color-muted);
		--features-rule: color-mix(in srgb, currentColor 14%, transparent);
		padding-block: var(--so-space-section);
		padding-inline: var(--so-container-gutter);
		/* A minimum height set on the section leaves room; the content sits in the middle of it. */
		align-content: center;
		/* Placed in a narrow column (one side of a split), the section keeps the phone's single column whatever the
		   screen: each size below that sets things side by side also asks for the section's own width. Measuring itself,
		   it has no width of its own content, so in a host that sizes it by its content (a row) it keeps a phone's width,
		   or the host's where that is narrower. */
		container: features / inline-size;
		min-inline-size: min(100%, 320px);
	}
	.features:where(.features--tone-inverse) {
		--features-quiet: color-mix(in srgb, var(--so-color-on-inverse) 82%, var(--so-color-inverse));
	}

	/* The Container part. Its split is how many of twelve columns the heading rail takes beside the rows (the index and
	   the pinned layout), from desktop up when the section is at least 720px wide. */
	.features__inner {
		--features-split: 4;
		display: flex;
		flex-direction: column;
		row-gap: var(--so-space-xl);
		width: 100%;
		max-width: var(--so-container-content);
		margin-inline: auto;
	}
	/* On a phone the list starts a step closer to its heading, as the numbered steps do; the full step from a tablet. */
	@media (min-width: 768px) {
		.features__inner {
			row-gap: var(--so-space-2xl);
		}
	}

	.features__intro {
		display: flex;
		flex-direction: column;
		gap: var(--so-space-xs);
		min-width: 0;
	}
	.features__eyebrow {
		display: flex;
		align-items: flex-start;
		gap: var(--so-space-xs);
		font-family: var(--so-text-eyebrow-family);
		font-size: var(--so-text-eyebrow-size);
		line-height: var(--so-text-eyebrow-line-height);
		font-weight: var(--so-text-eyebrow-weight);
		letter-spacing: var(--so-text-eyebrow-tracking);
		text-transform: var(--so-text-eyebrow-transform, none);
		color: var(--so-color-brand);
	}
	:where(.features--tone-inverse) .features__eyebrow {
		/* On a dark ground the words take the ground's own ink. */
		color: inherit;
	}
	.features__heading {
		max-width: 20em;
		font-family: var(--so-text-h2-family);
		font-size: var(--so-text-h2-size);
		line-height: var(--so-text-h2-line-height);
		font-weight: var(--so-text-h2-weight);
		letter-spacing: var(--so-text-h2-tracking);
		text-transform: var(--so-text-h2-transform, none);
	}
	.features__lead {
		max-width: 32em;
		margin-block-start: var(--so-space-xs);
		font-family: var(--so-text-lead-family);
		font-size: var(--so-text-lead-size);
		line-height: var(--so-text-lead-line-height);
		font-weight: var(--so-text-lead-weight);
		letter-spacing: var(--so-text-lead-tracking);
		text-transform: var(--so-text-lead-transform, none);
		color: var(--features-quiet);
	}

	/* The list hangs from one strong rule, the colour of the text, and each row ends on a hairline. */
	.features__grid {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		min-width: 0;
		border-block-start: 1px solid currentColor;
	}
	.features__card {
		position: relative;
		min-width: 0;
		border-block-end: 1px solid var(--features-rule);
	}
	.features__title {
		font-family: var(--so-text-h3-family);
		font-size: var(--so-text-h3-size);
		line-height: var(--so-text-h3-line-height);
		font-weight: var(--so-text-h3-weight);
		letter-spacing: var(--so-text-h3-tracking);
		text-transform: var(--so-text-h3-transform, none);
	}
	.features__tag {
		font-family: var(--so-text-small-family);
		font-size: var(--so-text-small-size);
		line-height: var(--so-text-small-line-height);
		font-weight: var(--so-text-small-weight);
		letter-spacing: var(--so-text-small-tracking);
		font-variant-numeric: tabular-nums;
		color: var(--features-quiet);
	}
	/* What a row says is what a reader decides on, so it reads near the ink, not in the quiet colour of tags and dates. */
	.features__text {
		max-width: 30em;
		color: color-mix(in srgb, currentColor 86%, transparent);
		font-family: var(--so-text-body-family);
		font-size: var(--so-text-body-size);
		line-height: var(--so-text-body-line-height);
		font-weight: var(--so-text-body-weight);
		letter-spacing: var(--so-text-body-tracking);
	}

	/* ---- The index: a number, the title and tag, the summary, an arrow ---- */
	:where(.features--layout-index) .features__grid {
		container: features-rows / inline-size;
	}
	:where(.features--layout-index) .features__card {
		display: grid;
		grid-template-areas:
			'num title arrow'
			'num tag arrow'
			'num more more'
			'num thumb thumb';
		grid-template-columns: minmax(1.5rem, max-content) minmax(0, 1fr) auto;
		column-gap: var(--so-space-md);
		align-items: start;
		padding-block: var(--so-space-lg);
	}
	.features__num {
		grid-area: num;
		white-space: nowrap;
		align-self: baseline;
		font-family: var(--so-text-numeral-family, var(--so-text-h3-family));
		font-size: var(--so-text-numeral-size, var(--so-text-lead-size));
		line-height: calc(var(--so-text-h3-size) * var(--so-text-h3-line-height));
		font-weight: var(--so-text-numeral-weight, var(--so-text-h3-weight));
		letter-spacing: var(--so-text-numeral-tracking, normal);
		font-variant-numeric: tabular-nums;
		color: var(--features-quiet);
	}
	:where(.features--layout-index) .features__title {
		grid-area: title;
		align-self: baseline;
	}
	:where(.features--layout-index) .features__tag {
		grid-area: tag;
		margin-block-start: var(--so-space-xs);
	}
	:where(.features--layout-index) .features__more {
		grid-area: more;
		margin-block-start: var(--so-space-md);
	}
	.features__more > * + * {
		margin-block-start: var(--so-space-xs);
	}
	:where(.features__card) :global(.features__thumb) {
		grid-area: thumb;
		width: 7.5rem;
		aspect-ratio: 3 / 2;
		margin-block-start: var(--so-space-md);
		border: 1px solid var(--features-rule);
		border-radius: var(--so-radius-sm);
		object-fit: cover;
	}
	:where(.features__card) :global(.features__arrow) {
		grid-area: arrow;
		align-self: start;
		margin-block-start: max(0px, (var(--so-text-h3-size) * var(--so-text-h3-line-height) - 1em) / 2);
		font-size: 1.25em;
		color: var(--so-surface-ink, var(--so-color-brand));
	}
	/* The whole row is the link: its label's box is stretched over the row, and the ring is drawn round the row. */
	:where(.features__card--linked) :global(.features__link) {
		display: flex;
		align-items: center;
		justify-content: start;
		width: fit-content;
		/* A 44px target that takes no more room than its label. */
		min-width: 44px;
		padding-block: var(--so-space-md);
		margin-block: calc(var(--so-space-xs) - var(--so-space-md)) calc(-1 * var(--so-space-md));
		font-family: var(--so-text-small-family);
		font-size: var(--so-text-small-size);
		line-height: var(--so-text-small-line-height);
		font-weight: var(--so-text-button-weight);
		color: var(--so-surface-ink, var(--so-color-brand));
	}
	/* The title link has a full touch target even without the stretched box. Its extra padding stays
	   inside the row's own breathing room, leaving the type and the baseline of its neighbours intact. */
	:where(.features__card--linked) :global(.features__link--title) {
		display: block;
		max-width: 100%;
		padding-block: max(0px, (44px - 1lh) / 2);
		margin-block: min(0px, (1lh - 44px) / 2);
		font: inherit;
		letter-spacing: inherit;
		color: inherit;
		text-decoration: inherit;
	}
	:where(.features__card--linked) :global(.features__link--title)::after,
	:where(.features--layout-index .features__card--linked) :global(.features__link)::after {
		content: '';
		position: absolute;
		inset: 0;
		z-index: 1;
	}
	:where(.features__card--linked) :global(.features__link--title:where(:focus-visible)),
	:where(.features--layout-index .features__card--linked) :global(.features__link:where(:focus-visible)) {
		outline: none;
	}
	:where(.features__card--linked) :global(.features__link--title:where(:focus-visible))::after,
	:where(.features--layout-index .features__card--linked) :global(.features__link:where(:focus-visible))::after {
		outline: 2px solid var(--so-surface-ink, var(--so-color-focus));
		outline-offset: 3px;
	}
	@media (hover: hover) {
		.features__title {
			text-decoration: underline 1px transparent;
			text-underline-offset: 0.25em;
			transition: text-decoration-color 160ms cubic-bezier(0.2, 0, 0, 1);
		}
		:where(.features--layout-index .features__card--linked:hover) .features__title {
			text-decoration-color: currentColor;
		}
		:where(.features--layout-index .features__card--linked:hover) .features__num {
			color: inherit;
		}
	}
	@media (hover: hover) and (prefers-reduced-motion: no-preference) {
		:where(.features__card) :global(.features__arrow) {
			transition: translate 160ms cubic-bezier(0.2, 0, 0, 1);
		}
		:where(.features--layout-index .features__card--linked:hover) :global(.features__arrow) {
			translate: 0.25rem 0;
		}
		:where(.features--layout-index .features__card--linked:hover:dir(rtl)) :global(.features__arrow) {
			translate: -0.25rem 0;
		}
	}
	:where(.features__card) :global(.features__arrow:where(:dir(rtl))) {
		transform: scaleX(-1);
	}

	/* ---- A cell: a mark, the title and tag, the text and a link (the hairline grids and the pinned layout) ---- */
	:where(.features--layout-default, .features--layout-two-columns, .features--layout-four-columns, .features--layout-sticky-split) .features__card {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		padding-block: var(--so-space-xl);
	}
	.features__mark {
		display: flex;
		align-items: center;
		margin-block-end: var(--so-space-md);
		font-size: 1.5em;
		color: var(--so-surface-ink, var(--so-color-brand));
	}
	/* A card's own picture keeps its colours: a mark stands 2.5rem tall at its own width, a wide picture runs the cell. */
	:where(.features__mark) :global(.features__image) {
		width: auto;
		max-width: 100%;
		height: 2.5rem;
		object-fit: contain;
	}
	/* Beside icons and logos, a photo is a small plate of the photo's own shape, not a smudge at a mark's height; every
	   cell of such a grid keeps a mark box that tall, so the titles of a row still start on one line. */
	:where(.features__grid--mixed) .features__mark {
		align-items: flex-start;
		min-height: 4rem;
	}
	:where(.features__mark) :global(.features__image--plate) {
		height: 4rem;
		aspect-ratio: 3 / 2;
		object-fit: cover;
		border: 1px solid var(--features-rule);
		border-radius: var(--so-radius-md);
	}
	/* The Wide picture part holds the shape and the picture takes it; its height is the picture's own. */
	.features__mark--wide {
		width: 100%;
		height: fit-content;
		aspect-ratio: 3 / 2;
	}
	:where(.features__mark) :global(.features__image--wide) {
		width: 100%;
		height: auto;
		aspect-ratio: inherit;
		object-fit: cover;
		border: 1px solid var(--features-rule);
		border-radius: var(--so-radius-md);
	}
	:where(.features--layout-default, .features--layout-two-columns, .features--layout-four-columns, .features--layout-sticky-split) .features__more {
		margin-block-start: var(--so-space-xs);
	}
	/* In the hairline grids the words take the cell's spare height, so the links of a row of cells end on one line
	   however long each title and text runs. */
	:where(.features--layout-default, .features--layout-two-columns, .features--layout-four-columns) .features__more {
		display: flex;
		flex: 1 1 auto;
		flex-direction: column;
		align-items: flex-start;
	}
	:where(.features--layout-default, .features--layout-two-columns, .features--layout-four-columns) .features__text {
		flex-grow: 1;
	}
	:where(.features--layout-default, .features--layout-two-columns, .features--layout-four-columns, .features--layout-sticky-split) :global(.features__link:where(:not(.features__link--title))) {
		min-height: 44px;
		margin-block-start: var(--so-space-xs);
	}
	:where(.features--layout-four-columns) .features__card {
		padding-block: var(--so-space-lg);
	}
	:where(.features--layout-four-columns) .features__text {
		font-family: var(--so-text-small-family);
		font-size: var(--so-text-small-size);
		line-height: var(--so-text-small-line-height);
	}

	/* ---- Sizes ---- */
	/* A lone cell keeps a reading measure rather than running the full width of the column. */
	.features__grid:where(.features__grid--columns-2, .features__grid--columns-3, .features__grid--columns-4):where(:has(> :only-child)) {
		max-width: 36em;
	}
	@media (min-width: 640px) {
		@container features (min-width: 480px) {
			/* Two cells across: the second of each pair takes a hairline on its start side. */
			.features__grid:where(.features__grid--columns-2, .features__grid--columns-3, .features__grid--columns-4) {
				grid-template-columns: repeat(2, minmax(0, 1fr));
			}
			:where(.features__grid--columns-2, .features__grid--columns-3, .features__grid--columns-4) .features__card:where(:nth-child(2n + 1)) {
				padding-inline-end: var(--so-space-lg);
			}
			:where(.features__grid--columns-2, .features__grid--columns-3, .features__grid--columns-4) .features__card:where(:nth-child(2n)) {
				padding-inline-start: var(--so-space-lg);
				border-inline-start: 1px solid var(--features-rule);
			}
			/* In a two-column grid an odd last cell takes the whole row, so no half-width rule closes the list. */
			:where(.features__grid--columns-2) .features__card:where(:nth-child(2n + 1):last-child:not(:only-child)) {
				grid-column: 1 / -1;
				padding-inline-end: 0;
			}
		}
	}
	/* Three, six or nine cells go three across from a tablet, so none is left beside an empty half. */
	@media (min-width: 768px) {
		@container features (min-width: 600px) {
			.features__grid:where(.features__grid--threes) {
				grid-template-columns: repeat(3, minmax(0, 1fr));
			}
			:where(.features__grid--threes) .features__card:where(:nth-child(n)) {
				padding-inline: var(--so-space-lg);
				border-inline-start: 1px solid var(--features-rule);
			}
			:where(.features__grid--threes) .features__card:where(:nth-child(3n + 1)) {
				padding-inline-start: 0;
				border-inline-start: 0;
			}
			:where(.features__grid--threes) .features__card:where(:nth-child(3n)) {
				padding-inline-end: 0;
			}
		}
	}
	/* Across a row of cells the marks, titles, tags and texts each start on one line, whatever the others hold. */
	@media (min-width: 640px) {
		@container features (min-width: 480px) {
			:where(.features--layout-default, .features--layout-two-columns, .features--layout-four-columns) .features__card {
				display: grid;
				grid-template-rows: subgrid;
				grid-row: span 4;
				grid-template-columns: minmax(0, 1fr);
				justify-items: start;
			}
			:where(.features--layout-default, .features--layout-two-columns, .features--layout-four-columns) .features__mark {
				grid-row: 1;
			}
			:where(.features--layout-default, .features--layout-two-columns, .features--layout-four-columns) .features__title {
				grid-row: 2;
			}
			:where(.features--layout-default, .features--layout-two-columns, .features--layout-four-columns) .features__tag {
				grid-row: 3;
			}
			:where(.features--layout-default, .features--layout-two-columns, .features--layout-four-columns) .features__more {
				grid-row: 4;
			}
		}
	}
	/* The service rail can be set as wide as half the page. Keep each summary under its title
	   until the actual row has room for the number, both columns and an optional picture. */
	@container features-rows (min-width: 26rem) and (width < 38rem) {
		:where(.features--layout-index .features__grid--pictures) .features__card {
			grid-template-columns: max-content minmax(0, 1fr) 5.5rem 1.5rem;
			grid-template-areas:
				'num title thumb arrow'
				'num tag thumb arrow'
				'num more thumb arrow';
		}
	}
	@container features-rows (min-width: 26rem) {
		:where(.features__card) :global(.features__thumb) {
			width: 5.5rem;
			margin-block-start: 0;
		}
	}
	@container features-rows (min-width: 38rem) {
		:where(.features--layout-index) .features__card {
			grid-template-columns: 2.75rem minmax(0, 1fr) minmax(0, 1.35fr) 1.5rem;
			grid-template-rows: auto 1fr;
			grid-template-areas:
				'num title more arrow'
				'num tag more arrow';
			column-gap: var(--so-space-lg);
			padding-block: var(--so-space-xl);
		}
		:where(.features--layout-index) .features__more {
			margin-block-start: 0;
			align-self: start;
		}
		:where(.features--layout-index .features__grid--pictures) .features__card {
			grid-template-columns: 2.75rem minmax(0, 1fr) minmax(0, 1.35fr) 5.5rem 1.5rem;
			grid-template-areas:
				'num title more thumb arrow'
				'num tag more thumb arrow';
		}
		:where(.features__card:not(:has(.features__title, .features__tag))) .features__more {
			grid-column-start: title-start;
		}
	}
	@media (min-width: 768px) {
		@container features (min-width: 480px) {
			:where(.features--layout-sticky-split) .features__card {
				display: grid;
				grid-template-columns: 3rem minmax(0, 1fr);
				column-gap: var(--so-space-lg);
				align-items: start;
			}
			:where(.features--layout-sticky-split) .features__mark {
				grid-row: 1 / span 3;
				grid-column: 1;
				margin-block-end: 0;
			}
			:where(.features--layout-sticky-split) .features__mark--wide {
				grid-row: auto;
				grid-column: 1 / -1;
				margin-block-end: var(--so-space-md);
			}
			:where(.features--layout-sticky-split) :is(.features__title, .features__tag, .features__more) {
				grid-column: 2;
			}
			:where(.features--layout-sticky-split .features__card--wide) :is(.features__title, .features__tag, .features__more) {
				grid-column: 1 / -1;
			}
		}
	}

	/* From desktop the heading is a rail beside the rows, on the site's grid: the rail takes its share of twelve columns
	   (four by default) rounded to whole columns, never all of them, and the rows start on the line after it. */
	@media (min-width: 1024px) {
		@container features (min-width: 720px) {
			:where(.features--layout-index, .features--layout-sticky-split) .features__inner {
				--features-columns: max(2, var(--so-grid-columns));
				--features-span: round(max(1, min(var(--features-columns) - 1, var(--features-columns) * var(--features-split) / 12)), 1);
				--features-line: calc(var(--features-span) + 1);
				display: grid;
				grid-template-columns: repeat(var(--features-columns), minmax(0, 1fr));
				align-items: start;
				column-gap: var(--so-grid-gutter);
			}
			:where(.features--layout-index, .features--layout-sticky-split) .features__intro {
				grid-column: 1 / var(--features-line);
			}
			:where(.features--layout-index, .features--layout-sticky-split) .features__grid {
				grid-column: var(--features-line) / -1;
			}
			/* With the heading cleared, the rows take the whole width. */
			:where(.features--layout-index, .features--layout-sticky-split) .features__grid:where(:only-child) {
				grid-column: 1 / -1;
			}
			/* The heading rides down its rail beside a long index or sticky split, so the rail is never a label over empty space. */
			:where(.features--layout-index, .features--layout-sticky-split) .features__intro--pinned {
				position: sticky;
				inset-block-start: calc(var(--so-header-offset, 4.5rem) + 1.5rem);
			}

			/* Three cells across in the default and the compact grid. */
			.features__grid:where(.features__grid--columns-3) {
				grid-template-columns: repeat(3, minmax(0, 1fr));
			}
			:where(.features__grid--columns-3) .features__card:where(:nth-child(n)) {
				padding-inline: var(--so-space-lg);
				border-inline-start: 1px solid var(--features-rule);
			}
			:where(.features__grid--columns-3) .features__card:where(:nth-child(3n + 1)) {
				padding-inline-start: 0;
				border-inline-start: 0;
			}
			:where(.features__grid--columns-3) .features__card:where(:nth-child(3n)) {
				padding-inline-end: 0;
			}
			/* The compact grid runs four across when its cells come in fours. */
			.features__grid:where(.features__grid--columns-4) {
				grid-template-columns: repeat(4, minmax(0, 1fr));
			}
			:where(.features__grid--columns-4) .features__card:where(:nth-child(n)) {
				padding-inline: var(--so-space-lg);
				border-inline-start: 1px solid var(--features-rule);
			}
			:where(.features__grid--columns-4) .features__card:where(:nth-child(4n + 1)) {
				padding-inline-start: 0;
				border-inline-start: 0;
			}
			:where(.features__grid--columns-4) .features__card:where(:nth-child(4n)) {
				padding-inline-end: 0;
			}
		}
	}

	/* A lone cell stands alone at every width: one track, no divider, no gutter kept for a neighbour. */
	@media (min-width: 640px) {
		.features__grid:where(.features__grid--columns-2, .features__grid--columns-3):where(:has(> :only-child)) {
			grid-template-columns: minmax(0, 1fr);
		}
		:where(.features__grid--columns-2, .features__grid--columns-3) .features__card:where(:only-child) {
			padding-inline: 0;
			border-inline-start: 0;
		}
	}

	/* Printed, the pinned heading takes its place above the rows. */
	@media print {
		:where(.features--layout-index, .features--layout-sticky-split) .features__intro--pinned {
			position: static;
		}
	}
	/* A cell that opens a page says so at rest, at the end of its title. The arrow is a box of its
	   own, so no underline reaches it. It counts no width, so it keeps to the last word's line, and
	   draws in the room the title keeps at its end. */
	:where(.features__card--linked) :global(.features__link--title:where(:has(.features__go))) {
		padding-inline-end: calc(0.3em + 1em);
	}
	.features__go::after {
		content: '→';
		display: inline-block;
		contain: inline-size;
		white-space: nowrap;
		text-indent: 0.3em;
		font-weight: var(--so-text-body-weight);
	}
	.features__go:where(:dir(rtl))::after {
		content: '←';
	}
</style>
