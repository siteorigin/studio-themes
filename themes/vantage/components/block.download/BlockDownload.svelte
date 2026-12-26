<script>
	/**
	 * Vantage's downloads: a heading over a ruled list of files. Each row is the file's format on a small square of mist
	 * at the start, its name (in action blue when it can be downloaded), its size in tabular figures at the end and a
	 * line about it under the name. A file with a document behind it is one link that downloads it under its own file
	 * name, through the site's runtime Link. The soft and dark tones make it a padded panel of mist or charcoal.
	 */
	import { has } from '../runtime/util.js';
	import SoLink from '../runtime/Link.svelte';

	let {
		heading = 'Guides and templates',
		headingLevel = 'h3',
		files,
		sheetTitle = '',
		showSheet = true,
		saveLabel = 'Download sheet (TXT)',
		sheet = '',
		variant_tone = 'default',
		so_text,
		so_o = undefined,
		so_id = undefined,
		so_appear = undefined,
		so_stagger = undefined,
		class: className = ''
	} = $props();
	// Generate the file from the visible text, so correcting a step also corrects the download.
	const filename = $derived(sheetTitle?.trim().toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '') || 'sheet');
	const documentText = $derived([sheetTitle, sheet].filter(has).join('\n\n') + '\n');

	// A clock range in the text ("16:30–17:30", in any digits, a word written onto it or not) reads from its start time
	// whichever way the page runs: in right-to-left prose the Unicode bidi rules would otherwise show its end time first.
	const CLOCK_RANGE = /(?<![\p{N}:])(\p{Nd}{1,2}:\p{Nd}{2}[ \t\u00a0\u202f]*[–—-][ \t\u00a0\u202f]*\p{Nd}{1,2}:\p{Nd}{2})(?![\p{N}:])/u;
</script>

{#snippet prose(copy)}{#if CLOCK_RANGE.test(copy)}{#each String(copy).split(CLOCK_RANGE) as part, i (i)}{#if i % 2}<bdo dir="ltr">{part}</bdo>{:else}{part}{/if}{/each}{:else}{copy}{/if}{/snippet}

<div class={['download', `download--tone-${variant_tone}`, so_o?.root, className]} id={so_id} data-appear={so_appear} data-appear-stagger={so_stagger}>
	{#if has(heading)}
		<svelte:element this={headingLevel} data-so-text={so_text?.('heading')} class={['download__heading', so_o?.heading]}>{heading}</svelte:element>
	{/if}
	{#if has(sheet)}
		<div class="download__sheet">
			{#if showSheet}<p class="download__copy" data-so-text={so_text?.('sheet')}>{sheet}</p>{/if}
			{#if has(saveLabel)}
				<a class="so-btn so-btn--secondary" href={`data:text/plain;charset=utf-8,${encodeURIComponent(documentText)}`} download={`${filename}.txt`} data-so-text={so_text?.('saveLabel')}>{saveLabel}</a>
			{/if}
		</div>
	{/if}
	{#if has(files)}
		<ul class={['download__list', so_o?.list]}>
			{#each files as item (item.id)}
				<li class="download__item">
					<SoLink link={item.file} card="div" class={['download__row', so_o?.fileRow]}>
						{#if has(item.title)}<p data-so-text={so_text?.('files.title', item.id)} class={['download__title', so_o?.title]}>{item.title}</p>{/if}
						{#if has(item.format)}<p data-so-text={so_text?.('files.format', item.id)} class={['download__tile', so_o?.tile]}>{item.format}</p>{/if}
						{#if has(item.size)}<p data-so-text={so_text?.('files.size', item.id)} class="download__size">{item.size}</p>{/if}
						{#if has(item.description)}<p data-so-text={so_text?.('files.description', item.id)} class={['download__description', so_o?.description]}>{@render prose(item.description)}</p>{/if}
					</SoLink>
				</li>
			{/each}
		</ul>
	{/if}
</div>

<style>
	.download {
		--download-rule: var(--so-color-border);
		--download-quiet: var(--so-color-muted);
		--download-tile: var(--so-color-surface-alt);
		display: flex;
		flex-direction: column;
		gap: var(--so-space-md);
		min-width: 0;
	}
	/* The block paints the page's own ground under it, so its links keep the page's colours inside a darker section. */
	.download:where(.download--tone-default) {
		background-color: var(--so-color-background);
		color: var(--so-color-text);
	}
	.download:where(.download--tone-muted) {
		--download-rule: color-mix(in srgb, var(--so-color-text) 16%, transparent);
		--download-tile: var(--so-color-background);
		padding: var(--so-space-lg);
		background-color: var(--so-color-surface-alt);
		color: var(--so-color-text);
	}
	.download:where(.download--tone-inverse) {
		--download-rule: color-mix(in srgb, var(--so-color-on-inverse) 18%, transparent);
		--download-quiet: color-mix(in srgb, currentColor 78%, transparent);
		--download-tile: color-mix(in srgb, var(--so-color-on-inverse) 12%, var(--so-color-inverse));
		padding: var(--so-space-lg);
		background-color: var(--so-color-inverse);
		color: var(--so-color-on-inverse);
	}

	.download__heading {
		margin: 0;
		font-family: var(--so-text-h3-family);
		font-size: var(--so-text-h3-size);
		font-weight: var(--so-text-h3-weight);
		line-height: var(--so-text-h3-line-height);
		letter-spacing: var(--so-text-h3-tracking);
		text-wrap: balance;
	}
	.download__copy {
		white-space: pre-line;
		margin: 0 0 var(--so-space-md);
		overflow-wrap: anywhere;
	}
	.download__list {
		margin: 0;
		padding: 0;
		list-style: none;
		border-block-start: 2px solid currentColor;
	}
	.download__item {
		border-block-end: 1px solid var(--download-rule);
	}

	/* The format's square at the start; the name and its size on one line, the description under them. */
	:where(.download__item) :global(.download__row) {
		display: grid;
		grid-template-columns: 3rem minmax(0, 1fr) auto;
		grid-template-areas: 'tile title size' 'tile text text';
		column-gap: var(--so-space-md);
		row-gap: var(--so-space-2xs);
		align-items: baseline;
		min-height: 44px;
		padding-block: var(--so-space-md);
		color: inherit;
		text-decoration: none;
	}
	/* No format given: the name starts at the edge. */
	:where(.download__item) :global(.download__row:where(:not(:has(.download__tile)))) {
		grid-template-columns: minmax(0, 1fr) auto;
		grid-template-areas: 'title size' 'text text';
	}
	.download__tile {
		grid-area: tile;
		align-self: start;
		display: grid;
		place-items: center;
		width: 3rem;
		height: 3rem;
		margin: 0;
		overflow: hidden;
		border-radius: var(--so-radius-md);
		background: var(--download-tile);
		font-family: var(--so-font-figures, var(--so-font-body));
		font-size: var(--so-text-eyebrow-size);
		font-weight: var(--so-text-eyebrow-weight);
		letter-spacing: var(--so-text-eyebrow-tracking);
		overflow-wrap: anywhere;
		text-align: center;
	}
	.download__title {
		grid-area: title;
		min-width: 0;
		margin: 0;
		font-weight: var(--so-text-button-weight);
		overflow-wrap: anywhere;
		text-wrap: pretty;
	}
	/* A file that downloads: its name in the link colour, underlined under the pointer. */
	:where(:global(a.download__row)) .download__title {
		color: var(--so-surface-ink, var(--so-color-brand));
		text-decoration: underline;
		text-decoration-color: color-mix(in srgb, currentColor 40%, transparent);
		text-decoration-thickness: max(1px, 0.0625em);
		text-underline-offset: 0.2em;
	}
	@media (hover: hover) {
		:where(:global(a.download__row:hover)) .download__title {
			text-decoration-color: currentColor;
		}
	}
	.download__size {
		grid-area: size;
		margin: 0;
		color: var(--download-quiet);
		font-family: var(--so-font-figures, var(--so-font-body));
		font-size: var(--so-text-small-size);
		font-variant-numeric: tabular-nums;
		white-space: nowrap;
	}
	.download__description {
		grid-area: text;
		max-width: 38em;
		margin: 0;
		color: var(--download-quiet);
		font-size: var(--so-text-small-size);
		line-height: var(--so-text-small-line-height);
		text-wrap: pretty;
	}
</style>
