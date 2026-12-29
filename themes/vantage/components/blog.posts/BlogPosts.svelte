<script>
	import { has, isDate } from '../runtime/util.js';
	import SoImage from '../runtime/Image.svelte';
	import SoLink from '../runtime/Link.svelte';

	let {
		eyebrow = '',
		heading = 'Latest articles',
		headingLevel = 'h2',
		lead = '',
		collection = '',
		category = '',
		tag = '',
		count = 3,
		columns = '3',
		thumbnails = true,
		imageShape = 'auto',
		showExcerpt = true,
		showDate = true,
		showAuthor = true,
		showCategories = true,
		showReadMore = false,
		readMoreLabel = 'Read more',
		showEmpty = false,
		emptyMessage = 'There are no posts here yet.',
		items = [],
		variant_tone = 'default',
		variant_layout = 'grid',
		so_text,
		so_editing = false,
		so_o = undefined,
		so_id = undefined,
		so_appear = undefined,
		so_stagger = undefined,
		class: className = ''
	} = $props();

	/** The shape each layout crops its pictures to unless the placement chooses one. Masonry keeps each picture's own. */
	const SHAPES = { standard: '16/9', 'image-left': '4/3', 'image-right': '4/3', alternating: '4/3', grid: '3/2', featured: '16/9', masonry: 'original', index: '1/1' };
	const BESIDE = ['image-left', 'image-right', 'alternating'];
	/** How wide each picture is shown, for the browser to pick its file by. */
	const SIZES = {
		lead: '(min-width: 1024px) 760px, 100vw',
		column: '(min-width: 900px) 860px, 100vw',
		beside: '(min-width: 768px) 40vw, 100vw',
		thumb: '6rem',
		2: '(min-width: 768px) 50vw, 100vw',
		3: '(min-width: 1024px) 33vw, (min-width: 768px) 50vw, 100vw',
		4: '(min-width: 1024px) 25vw, (min-width: 768px) 50vw, 100vw'
	};

	const hasIntro = $derived(has(eyebrow) || has(heading) || has(lead));
	/** Each entry's title is a heading one level below the section's (Heading 6 at most), or at its level with none. */
	const itemHeading = $derived(has(heading) ? `h${Math.min(Number(/^h([1-6])$/.exec(headingLevel)?.[1] ?? 2) + 1, 6)}` : headingLevel);
	const entries = $derived((items ?? []).filter((item) => has(item?.pageLink) && has(item.title)));
	const empty = $derived(!entries.length && showEmpty);
	const shown = $derived(so_editing || entries.length || (empty && (hasIntro || has(emptyMessage))));
	// The featured layout sets the newest entry apart, the others beside it as a dated list.
	const apart = $derived(variant_layout === 'featured' && entries.length > 1);
	const listed = $derived(variant_layout === 'text' || variant_layout === 'index');
	const beside = $derived(BESIDE.includes(variant_layout));
	const across = $derived(['2', '3', '4'].includes(String(columns)) ? String(columns) : '3');
	const shape = $derived(imageShape !== 'auto' ? imageShape : (SHAPES[variant_layout] ?? '3/2'));
	const pictured = (item) => variant_layout !== 'text' && (variant_layout !== 'index' || thumbnails) && has(item.image);
	const thumbed = (item) => variant_layout === 'index' && thumbnails && has(item.image);
	const written = (item) => showDate && has(item.dateLabel);
	const authored = (item) => showAuthor && has(item.byline);
	const rowsOf = (list) => ({ dated: list.some((item) => written(item)), marked: list.some((item) => thumbed(item)) });
	const sizes = (first) => (first ? SIZES.lead : beside ? SIZES.beside : variant_layout === 'standard' ? SIZES.column : SIZES[across]);
</script>

{#snippet when(item)}
	{#if isDate(item.date)}<time datetime={item.date}>{item.dateLabel}</time>{:else}<span>{item.dateLabel}</span>{/if}
{/snippet}

{#snippet words(item)}
	{#if showCategories && has(item.category)}<p class={['posts__category', so_o?.cardCategory]}>{item.category}</p>{/if}
	<svelte:element this={itemHeading} class="posts__title-heading">
		<SoLink link={item.pageLink} appearance="plain" class={['posts__title', so_o?.cardTitle]}>{item.title}</SoLink>
	</svelte:element>
	{#if (written(item)) || authored(item)}
		<p class={['posts__meta', so_o?.cardMeta]}>
			{#if written(item)}<span class="posts__when">{@render when(item)}</span>{/if}
			{#if authored(item)}<span class="posts__byline">{item.byline}</span>{/if}
		</p>
	{/if}
	{#if showExcerpt && has(item.excerpt)}<p class={['posts__text', so_o?.cardText]}>{item.excerpt}</p>{/if}
	{#if showReadMore && has(readMoreLabel)}
		<SoLink link={item.pageLink} appearance="text" tabindex="-1" aria-hidden="true" class={['posts__more', so_o?.cardReadMore]}>{readMoreLabel}</SoLink>
	{/if}
{/snippet}

{#snippet card(item, first)}
	{@const picture = pictured(item)}
	<article class={['posts__card', !picture && 'posts__card--bare', first && 'posts__card--lead', so_o?.card]}>
		{#if picture}
			<div class="posts__figure">
				<SoImage image={item.image} sizes={sizes(first)} class={['posts__image', so_o?.cardImage]} />

			</div>
		{/if}
		<div class={['posts__body', so_o?.cardBody]}>
			{@render words(item)}
		</div>
	</article>
{/snippet}

{#snippet rows(list)}
	{@const kind = rowsOf(list)}
	<ul class={['posts__rows', kind.dated && 'posts__rows--dated', kind.marked && 'posts__rows--marked', so_o?.list]}>
		{#each list as item (item.id)}
			<li class="posts__item">
				<article class={['posts__row', so_o?.card]}>
					{#if kind.marked}
						<div class="posts__date">
							{#if thumbed(item)}
								<div class="posts__thumb">
									<SoImage image={item.image} sizes={SIZES.thumb} class={['posts__thumb-image', so_o?.cardImage]} />
								</div>
							{/if}
						</div>
					{/if}
					<div class={['posts__body', so_o?.cardBody]}>
						{@render words(item)}
					</div>
				</article>
			</li>
		{/each}
	</ul>
{/snippet}

{#snippet cards(list)}
	<ul class={['posts__list', so_o?.list]}>
		{#each list as item (item.id)}
			<li class="posts__item">{@render card(item, false)}</li>
		{/each}
	</ul>
{/snippet}

{#if shown}
	<section
		class={[
			'posts',
			'so-section',
			`posts--tone-${variant_tone}`,
			`posts--layout-${variant_layout}`,
			`posts--columns-${across}`,
			`posts--shape-${String(shape).replace('/', '-')}`,
			so_o?.root,
			className
		]}
		id={so_id} data-appear={so_appear} data-appear-stagger={so_stagger}
	>
		<div class={['posts__inner', so_o?.container]}>
			{#if hasIntro}
				<div class="posts__intro">
					{#if has(eyebrow) || has(heading)}
						<div class="posts__intro-title">
							{#if has(eyebrow)}<p data-so-text={so_text?.('eyebrow')} class="posts__eyebrow">{eyebrow}</p>{/if}
							{#if has(heading)}
								<svelte:element this={headingLevel} data-so-text={so_text?.('heading')} class={['posts__heading', so_o?.heading]}>{heading}</svelte:element>
							{/if}
						</div>
					{/if}
					{#if has(lead)}<p data-so-text={so_text?.('lead')} class={['posts__lead', so_o?.lead]}>{lead}</p>{/if}
				</div>
			{/if}
			{#if entries.length > 0}
				{#if apart}
					<div class={['posts__spread', so_o?.spread]}>
						<div class={['posts__lead-story', so_o?.leadStory]}>{@render card(entries[0], true)}</div>
						<div class={['posts__index-side', so_o?.indexSide]}>{@render rows(entries.slice(1))}</div>
					</div>
				{:else if listed}
					{@render rows(entries)}
				{:else}
					{@render cards(entries)}
				{/if}
			{/if}
			{#if empty && has(emptyMessage)}
				<p data-so-text={so_text?.('emptyMessage')} class={['posts__notice', so_o?.notice]}>{emptyMessage}</p>
			{/if}
		</div>
	</section>
{/if}

<style>
	.posts {
		--posts-ground: var(--so-color-background);
		--posts-rule: var(--so-color-border);
		--posts-ratio: 3 / 2;
		background-color: var(--posts-ground);
		color: var(--so-color-text);
		padding-block: var(--so-space-section);
	}
	.posts:where(.posts--tone-muted) { --posts-ground: var(--so-color-surface-alt);  }
	.posts:where(.posts--tone-inverse) {
		--posts-ground: var(--so-color-inverse);
		--posts-rule: color-mix(in srgb, var(--so-color-on-inverse) 18%, transparent);
		color: var(--so-color-on-inverse);
	}
	.posts:where(.posts--shape-16-9) { --posts-ratio: 16 / 9; }
	.posts:where(.posts--shape-4-3) { --posts-ratio: 4 / 3; }
	.posts:where(.posts--shape-1-1) { --posts-ratio: 1; }
	.posts:where(.posts--shape-3-4) { --posts-ratio: 3 / 4; }
	.posts__inner {
		max-width: calc(var(--so-container-content) + 2 * var(--so-container-gutter));
		margin-inline: auto;
		padding-inline: var(--so-container-gutter);
	}

	/* The opening: the heading at the start, a sentence beside it at the end of the row. */
	.posts__intro { display: grid; gap: var(--so-space-md) var(--so-grid-gutter); align-items: end; margin-block-end: var(--so-space-2xl); }
	.posts__eyebrow { margin: 0 0 var(--so-space-xs); color: var(--so-surface-ink, var(--so-color-brand)); font-size: var(--so-text-eyebrow-size); font-weight: var(--so-text-eyebrow-weight); letter-spacing: var(--so-text-eyebrow-tracking); text-transform: var(--so-text-eyebrow-transform); }
	:where(.posts--tone-inverse) .posts__eyebrow { color: var(--so-color-accent); }
	.posts__heading { margin: 0; max-width: 18em; font-family: var(--so-text-h2-family); font-size: var(--so-text-h2-size); font-weight: var(--so-text-h2-weight); line-height: var(--so-text-h2-line-height); letter-spacing: var(--so-text-h2-tracking); text-wrap: balance; }
	.posts__lead { margin: 0; max-width: 34em; font-size: var(--so-text-lead-size); line-height: var(--so-text-lead-line-height); text-wrap: pretty; }
	@media (min-width: 768px) {
		.posts__intro { grid-template-columns: repeat(12, minmax(0, 1fr)); }
		:where(.posts__intro) > .posts__intro-title { grid-column: span 7; }
		:where(.posts__intro) > .posts__lead { grid-column: span 5; }
		:where(.posts__intro) > :only-child { grid-column: 1 / -1; }
	}

	/* The words of an entry. */
	.posts__list, .posts__rows { margin: 0; padding: 0; list-style: none; }
	.posts__item { min-width: 0; }
	.posts__card { --posts-card-split: 4; position: relative; display: flex; flex-direction: column; gap: var(--so-space-md); min-width: 0; height: 100%; }
	.posts__body { display: flex; flex-direction: column; align-items: flex-start; gap: var(--so-space-xs); min-width: 0; }
	.posts__category { margin: 0; color: var(--so-color-muted); font-size: var(--so-text-eyebrow-size); font-weight: var(--so-text-eyebrow-weight); line-height: var(--so-text-eyebrow-line-height); letter-spacing: var(--so-text-eyebrow-tracking); text-transform: var(--so-text-eyebrow-transform); }
	:where(.posts--tone-inverse) .posts__category { color: color-mix(in srgb, currentColor 78%, transparent); }
	.posts__title-heading { margin: 0; font-family: var(--so-text-h3-family); font-size: var(--so-text-h3-size); font-weight: var(--so-text-h3-weight); line-height: var(--so-text-h3-line-height); letter-spacing: var(--so-text-h3-tracking); text-wrap: balance; overflow-wrap: break-word; }
	/* The whole card answers to the title's link, so a visitor need not aim at the words. */
	:global(.posts__title) { --so-plain-link-line: none; transition: color 150ms cubic-bezier(0.2, 0, 0, 1); display: block; min-height: 44px; color: inherit; }
	@media (hover: hover) {
		:global(.posts__title:where(a:hover)) { color: var(--so-link-hover, var(--so-surface-ink-hover, var(--so-color-brand-strong))); }
	}
	:global(.posts__title)::after { content: ''; position: absolute; z-index: 2; inset: 0; }
	.posts__meta { display: flex; flex-wrap: wrap; gap: 0 var(--so-space-md); margin: 0; color: var(--so-color-muted); font-size: var(--so-text-small-size); line-height: var(--so-text-small-line-height); }
	:where(.posts--tone-inverse) .posts__meta { color: color-mix(in srgb, currentColor 78%, transparent); }
	.posts__when { font-family: var(--so-font-figures, var(--so-font-body)); font-variant-numeric: tabular-nums; }
	.posts__text { margin: 0; max-width: 36em; text-wrap: pretty; }
	:global(.posts__more) { margin-block-start: var(--so-space-2xs); }

	.posts__figure { position: relative; }
	:global(.posts__image) { display: block; width: 100%; aspect-ratio: var(--posts-ratio); object-fit: cover; border-radius: var(--so-radius-picture, 0); }
	:where(.posts--shape-original) :global(.posts__image) { aspect-ratio: auto; height: auto; }
	.posts__card:where(.posts__card--bare) { padding-block-start: var(--so-space-md); border-block-start: 2px solid currentColor; }

	/* Grid: the cards in two, three or four columns. */
	:where(.posts--layout-grid) .posts__list { display: grid; grid-template-columns: minmax(0, 1fr); gap: var(--so-space-2xl) var(--so-grid-gutter); }
	@media (min-width: 768px) {
		:where(.posts--layout-grid) .posts__list { grid-template-columns: repeat(2, minmax(0, 1fr)); }
	}
	@media (min-width: 1024px) {
		:where(.posts--layout-grid.posts--columns-3) .posts__list { grid-template-columns: repeat(3, minmax(0, 1fr)); }
		:where(.posts--layout-grid.posts--columns-4) .posts__list { grid-template-columns: repeat(4, minmax(0, 1fr)); }
	}

	/* Masonry: each picture its own shape, the cards running down the columns. */
	:where(.posts--layout-masonry) .posts__list { column-gap: var(--so-grid-gutter); }
	:where(.posts--layout-masonry) .posts__item { break-inside: avoid; margin-block-end: var(--so-space-2xl); }
	@media (min-width: 768px) {
		:where(.posts--layout-masonry) .posts__list { columns: 2; }
	}
	@media (min-width: 1024px) {
		:where(.posts--layout-masonry.posts--columns-3) .posts__list { columns: 3; }
		:where(.posts--layout-masonry.posts--columns-4) .posts__list { columns: 4; }
	}

	/* Standard: one story after another down a single, wider column. */
	:where(.posts--layout-standard) .posts__list { display: grid; gap: var(--so-space-3xl); max-width: calc(var(--so-container-reading) + 14rem); }
	:where(.posts--layout-standard) .posts__title-heading { font-family: var(--so-text-h2-family); font-size: calc(var(--so-text-h2-size) * 0.8); font-weight: var(--so-text-h2-weight); line-height: var(--so-text-h2-line-height); letter-spacing: var(--so-text-h2-tracking); }

	:where(.posts--layout-image-left, .posts--layout-image-right, .posts--layout-alternating) .posts__list { display: grid; gap: var(--so-space-3xl); }
	@media (min-width: 768px) {
		:where(.posts--layout-image-left, .posts--layout-image-right, .posts--layout-alternating) .posts__card { flex-direction: row; align-items: center; gap: 0; }
		:where(.posts--layout-image-left, .posts--layout-image-right, .posts--layout-alternating) .posts__figure { flex: 0 0 calc(100% * var(--posts-card-split) / 10); min-width: 0; }
		:where(.posts--layout-image-left, .posts--layout-image-right, .posts--layout-alternating) .posts__body { flex: 1 1 0; padding-inline-start: var(--so-space-2xl); }
		/* The picture at the end: every card in Image right, every second one in Alternating. */
		:where(.posts--layout-image-right, .posts--layout-alternating .posts__item:nth-child(even)) .posts__card { flex-direction: row-reverse; }
		:where(.posts--layout-image-right, .posts--layout-alternating .posts__item:nth-child(even)) .posts__body { padding-inline: 0 var(--so-space-2xl); }
		:where(.posts--layout-image-left, .posts--layout-image-right, .posts--layout-alternating) .posts__card:where(.posts__card--bare) { padding-block-start: var(--so-space-lg); }
		:where(.posts--layout-image-left, .posts--layout-image-right, .posts--layout-alternating) :where(.posts__card--bare) > .posts__body { padding-inline: 0; }
	}

	/* Featured first: the newest story on the start side, the dated list beside it. */
	.posts__spread { --posts-split: 6; display: grid; gap: var(--so-space-2xl) 4%; }
	.posts__lead-story, .posts__index-side { min-width: 0; }
	:where(.posts__card--lead) .posts__title-heading { font-family: var(--so-text-h2-family); font-size: calc(var(--so-text-h2-size) * 0.8); font-weight: var(--so-text-h2-weight); line-height: var(--so-text-h2-line-height); letter-spacing: var(--so-text-h2-tracking); }
	:where(.posts__card--lead) .posts__text { font-size: var(--so-text-lead-size); line-height: var(--so-text-lead-line-height); }
	@media (min-width: 768px) {
		.posts__spread { grid-template-columns: repeat(12, minmax(0, 1fr)); }
		:where(.posts__spread) > .posts__lead-story { grid-column: span var(--posts-split); }
		:where(.posts__spread) > .posts__index-side { grid-column: span calc(12 - var(--posts-split)); }
	}
	@media (min-width: 768px) and (max-width: 1023.98px) {
		:where(.posts__spread) > :is(.posts__lead-story, .posts__index-side) { grid-column: 1 / -1; }
	}
	/* Featured with only one entry: the story alone, at the lead's width. */
	:where(.posts--layout-featured) .posts__list { display: grid; max-width: calc(var(--so-container-reading) + 14rem); }

	.posts__meta { order: -1; font-weight: var(--so-text-button-weight); }
	.posts__row { --posts-card-split: 4; display: flex; gap: var(--so-space-lg); position: relative; border-block-start: 2px solid; padding-block: var(--so-space-lg); }
	/* Separate stories in reading order. Beside the lead photo, the first date starts level with it. */
	:where(.posts__index-side) .posts__rows { display: grid; gap: var(--so-space-lg); }
	:where(.posts__index-side) .posts__row { border-block-start: 1px solid var(--posts-rule); padding-block-end: 0; }
	@media (min-width: 1024px) {
		:where(.posts__index-side .posts__item:first-child) .posts__row { border-block-start: 0; padding-block-start: 0; }
	}
	.posts__date:where(:empty) { display: none; }
	.posts__thumb { width: clamp(4rem, 12vw, 11rem); }
	:global(.posts__thumb-image) { display: block; width: 100%; aspect-ratio: 1.2; object-fit: cover; }
	:where(.posts--layout-featured, .posts--layout-index) .posts__title-heading {
		font: var(--so-text-h2-weight) calc(var(--so-text-h3-size) * 1.25)/1.05 var(--so-font-display);
		letter-spacing: var(--so-text-display-tracking);
		text-wrap: pretty;
	}
	:where(.posts--layout-featured) :global(.posts__image) { aspect-ratio: 2.25; object-position: center 64%; }
	:global(.posts__title)::before { content: '↗' / ''; float: inline-end; margin-inline-start: 0.5em; font: 450 0.8em var(--so-font-body); }
	.posts__notice { margin: 0; max-width: 36em; color: var(--so-color-muted); }
	:where(.posts--tone-inverse) .posts__notice { color: color-mix(in srgb, currentColor 78%, transparent); }
</style>
