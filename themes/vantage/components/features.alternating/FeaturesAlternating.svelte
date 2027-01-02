<script>
	import { has } from '../runtime/util.js';
	import SoImage from '../runtime/Image.svelte';
	import SoLink from '../runtime/Link.svelte';

	let {
		eyebrow = '',
		heading = 'Three trades under one roof',
		headingLevel = 'h2',
		lead = 'Each one priced before anything is made, and checked by hand before it leaves.',
		items,
		variant_tone = 'default',
		variant_shape = 'default',
		variant_layout = 'default',
		pictureFrame = 'default',
		pictureFirst = false,
		linkStyle = 'text',
		so_editing = false,
		so_text,
		so_oi,
		so_o = undefined,
		so_id = undefined,
		so_appear = undefined,
		so_stagger = undefined,
		class: className = ''
	} = $props();

	/** Each row's title sits one level below the section's heading (Heading 6 at most), so the outline skips none. */
	const hasIntro = $derived(has(eyebrow) || has(heading) || has(lead));
	const itemHeading = $derived(`h${Math.min(Number(/^h([1-6])$/.exec(headingLevel)?.[1] ?? 2) + 1, 6)}`);
	function alignment(side) {
		if (variant_layout === 'default') return side || 'auto';
		return variant_layout === 'alternate' ? 'auto' : variant_layout;
	}

	// A clock range in the text ("16:30–17:30", in any digits, a word written onto it or not) reads from its start time
	// whichever way the page runs: in right-to-left prose the Unicode bidi rules would otherwise show its end time first.
	const CLOCK_RANGE = /(?<![\p{N}:])(\p{Nd}{1,2}:\p{Nd}{2}[ \t\u00a0\u202f]*[–—-][ \t\u00a0\u202f]*\p{Nd}{1,2}:\p{Nd}{2})(?![\p{N}:])/u;
</script>

{#snippet prose(copy)}{#if CLOCK_RANGE.test(copy)}{#each String(copy).split(CLOCK_RANGE) as part, i (i)}{#if i % 2}<bdo dir="ltr">{part}</bdo>{:else}{part}{/if}{/each}{:else}{copy}{/if}{/snippet}

<section
	class={[
		'alternating', 'so-section', `alternating--tone-${variant_tone}`, `alternating--shape-${variant_shape}`,
		`alternating--layout-${variant_layout}`, `alternating--mount-${pictureFrame}`, pictureFirst && 'alternating--picture-first',
		headingLevel === 'h1' && 'alternating--opening', !so_editing && 'alternating--site', so_o?.root, className
	]}
	hidden={!so_editing && !hasIntro && !has(items)}
	id={so_id} data-appear={so_appear} data-appear-stagger={so_stagger}
>
	<div class={['alternating__inner', so_o?.container]}>
		{#if hasIntro}
			<div class={['alternating__intro', so_o?.intro]}>
				{#if has(eyebrow)}<p data-so-text={so_text?.('eyebrow')} class="alternating__eyebrow">{eyebrow}</p>{/if}
				{#if has(heading)}
					<svelte:element this={headingLevel} data-so-text={so_text?.('heading')} class={['alternating__heading', so_o?.heading]}>{heading}</svelte:element>
				{/if}
				{#if has(lead)}<p data-so-text={so_text?.('lead')} class={['alternating__lead', so_o?.lead]}>{lead}</p>{/if}
			</div>
		{/if}
		{#if has(items)}
			<ul class={['alternating__rows', so_o?.rows]}>
				{#each items as item (item.id)}
					{#if so_editing || has(item.image) || has(item.title) || has(item.eyebrow) || has(item.text) || (has(item.linkLabel) && has(item.link))}
						{@const pictured = has(item.image) || so_editing}
						<li class={[
							'alternating__row',
							`alternating__row--frame-${alignment(item.side)}`,
							so_o?.row, so_oi?.[item.id]?.row
						]}>
							{#if has(item.title) || has(item.eyebrow) || has(item.text) || (has(item.linkLabel) && (has(item.link) || so_editing))}
								<div class={['alternating__copy', so_o?.rowCopy, so_oi?.[item.id]?.rowCopy]}>
									{#if has(item.eyebrow)}
										<p data-so-text={so_text?.('items.eyebrow', item.id)} class={['alternating__row-eyebrow', so_o?.rowEyebrow, so_oi?.[item.id]?.rowEyebrow]}>{item.eyebrow}</p>
									{/if}
									{#if has(item.title)}
										<svelte:element this={itemHeading} data-so-text={so_text?.('items.title', item.id)} class={['alternating__title', so_o?.rowTitle, so_oi?.[item.id]?.rowTitle]}>{item.title}</svelte:element>
									{/if}
									{#if has(item.text)}
										<p data-so-text={so_text?.('items.text', item.id)} class={['alternating__text', so_o?.rowText, so_oi?.[item.id]?.rowText]}>{@render prose(item.text)}</p>
									{/if}
									{#if has(item.linkLabel) && (has(item.link) || so_editing)}
										<SoLink data-so-text={so_text?.('items.linkLabel', item.id)} link={item.link} appearance={linkStyle} class={['alternating__link', so_o?.rowLink, so_oi?.[item.id]?.rowLink]}>{item.linkLabel}</SoLink>
									{/if}
								</div>
							{/if}
							{#if pictured}
								<figure class={['alternating__frame', so_o?.rowFrame, so_oi?.[item.id]?.rowFrame]}>
									<div class="alternating__crop">
										<SoImage image={item.image} sizes={variant_layout === 'stack' ? '100vw' : 'auto, (min-width: 1280px) 760px, (min-width: 768px) 62vw, 100vw'} fallbackAlt=""
											class={['alternating__picture', so_o?.rowImage, so_oi?.[item.id]?.rowImage]} />
									</div>
									{#if has(item.caption)}
										<figcaption class={['alternating__caption', so_o?.rowCaption, so_oi?.[item.id]?.rowCaption]} data-so-text={so_text?.('items.caption', item.id)}>{item.caption}</figcaption>
									{/if}
								</figure>
							{/if}
						</li>
					{/if}
				{/each}
			</ul>
		{/if}
	</div>
</section>

<style>

	.alternating {
		--alternating-ground: var(--so-color-background);
		--alternating-mount: var(--so-color-surface-alt);
		--alternating-edge: max(var(--so-container-gutter), calc((100cqi - var(--so-container-content)) / 2));
		container: alternating / inline-size;
		align-content: center;
		padding-block: var(--so-space-section);
		background-color: var(--alternating-ground);
		color: var(--so-color-text);
	}
	.alternating:where(.alternating--tone-muted) { --alternating-ground: var(--so-color-surface-alt); --alternating-mount: var(--so-color-background); }
	.alternating:where(.alternating--tone-inverse) {
		--alternating-ground: var(--so-color-inverse);
		--alternating-mount: color-mix(in srgb, var(--so-color-on-inverse) 8%, var(--so-color-inverse));
		color: var(--so-color-on-inverse);
	}
	.alternating__inner {
		display: flex;
		flex-direction: column;
		gap: var(--so-space-2xl);
		max-width: calc(var(--so-container-content) + 2 * var(--so-container-gutter));
		margin-inline: auto;
		padding-inline: var(--so-container-gutter);
	}
	:where(.alternating--opening) .alternating__inner { gap: var(--so-space-xl); }

	/* The opening: label, heading and a sentence on the reading measure. */
	.alternating__intro { display: flex; flex-direction: column; gap: var(--so-space-md); max-width: var(--so-container-reading); }
	.alternating__eyebrow, .alternating__row-eyebrow {
		margin: 0;
		color: var(--so-surface-ink, var(--so-color-brand));
		font-family: var(--so-text-eyebrow-family);
		font-size: var(--so-text-eyebrow-size);
		font-weight: var(--so-text-eyebrow-weight);
		line-height: var(--so-text-eyebrow-line-height);
		letter-spacing: var(--so-text-eyebrow-tracking);
		text-transform: var(--so-text-eyebrow-transform);
	}
	:where(.alternating--tone-inverse) :is(.alternating__eyebrow, .alternating__row-eyebrow) { color: var(--so-color-accent); }
	.alternating__eyebrow { margin-block-end: calc(-1 * var(--so-space-xs)); }
	.alternating__heading {
		margin: 0;
		max-width: 18em;
		font-family: var(--so-text-h2-family);
		font-size: var(--so-text-h2-size);
		font-weight: var(--so-text-h2-weight);
		line-height: var(--so-text-h2-line-height);
		letter-spacing: var(--so-text-h2-tracking);
		text-wrap: balance;
	}
	:where(.alternating--opening) .alternating__heading {
		font-family: var(--so-text-h1-family);
		font-size: var(--so-text-h1-size);
		font-weight: var(--so-text-h1-weight);
		line-height: var(--so-text-h1-line-height);
		letter-spacing: var(--so-text-h1-tracking);
	}
	.alternating__lead {
		margin: 0;
		max-width: 34em;
		font-family: var(--so-text-lead-family);
		font-size: var(--so-text-lead-size);
		line-height: var(--so-text-lead-line-height);
		text-wrap: pretty;
	}

	/* The rows. */
	.alternating__rows {
		--alternating-split: 5;
		display: flex;
		flex-direction: column;
		gap: var(--so-space-3xl);
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.alternating__row {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		align-items: center;
		row-gap: var(--so-space-xl);
	}
	.alternating__copy { display: flex; flex-direction: column; align-items: flex-start; gap: var(--so-space-sm); min-width: 0; }
	.alternating__row-eyebrow { margin-block-end: calc(-1 * var(--so-space-2xs)); }
	.alternating__title {
		margin: 0;
		max-width: 20em;
		font-family: var(--so-text-h3-family);
		font-size: calc(var(--so-text-h3-size) * 1.25);
		font-weight: var(--so-text-h2-weight);
		line-height: var(--so-text-h3-line-height);
		letter-spacing: var(--so-text-h2-tracking);
		text-wrap: balance;
	}
	.alternating__text { margin: 0; max-width: 34em; text-wrap: pretty; }
	:global(.alternating__link) { margin-block-start: var(--so-space-xs); }

	/* The picture: square-cornered, out to the window's edge; stacked, across the window. */
	.alternating__frame {
		position: relative;
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		min-width: 0;
		margin: 0;
		margin-inline: calc(-1 * var(--alternating-edge));
	}
	.alternating__frame:where(.alternating--picture-first *) { order: -1; }
	.alternating__crop { grid-area: 1 / 1; overflow: hidden; border-radius: var(--so-radius-picture, 0); }
	:where(.alternating__crop) :global(.alternating__picture) { display: block; width: 100%; height: auto; aspect-ratio: 4 / 3; object-fit: cover; }
	:where(.alternating--shape-square .alternating__crop) :global(.alternating__picture) { aspect-ratio: 1; }
	:where(.alternating--shape-wide .alternating__crop) :global(.alternating__picture) { aspect-ratio: 16 / 9; }
	:where(.alternating--shape-portrait .alternating__crop) :global(.alternating__picture) { aspect-ratio: 4 / 5; }
	:where(.alternating--shape-natural .alternating__crop) :global(.alternating__picture) { aspect-ratio: auto; object-fit: contain; }
	:where(.alternating--layout-stack.alternating--shape-default .alternating__crop) :global(.alternating__picture) { aspect-ratio: 21 / 9; }

	.alternating__frame:where(.alternating--mount-all *) { padding: var(--so-space-xl); background: var(--alternating-mount); }
	.alternating__frame:where(.alternating--mount-plain *) { margin-inline: 0; }
	.alternating__caption {
		grid-area: 2 / 1;
		margin-block-start: var(--so-space-xs);
		padding-inline: var(--alternating-edge);
		color: var(--so-color-muted);
		font-family: var(--so-text-small-family);
		font-size: var(--so-text-small-size);
		line-height: var(--so-text-small-line-height);
		letter-spacing: var(--so-text-small-tracking);
	}
	:where(.alternating--tone-inverse) .alternating__caption { color: color-mix(in srgb, currentColor 78%, transparent); }
	.alternating__caption:where(.alternating--mount-all *, .alternating--mount-plain *) { padding-inline: 0; }

	:where(.alternating--layout-stack) .alternating__copy { max-width: var(--so-container-reading); }

	/* Side by side, from tablet: the words on their share of twelve columns, the picture across the rest and on out to
	   the window's edge. A flipped row puts the picture at the start. */
	@container alternating (min-width: 768px) {
		.alternating__row:where(:not(.alternating--layout-stack *)) { grid-template-columns: repeat(12, minmax(0, 1fr)); column-gap: var(--so-grid-gutter); }
		.alternating__copy:where(:not(.alternating--layout-stack *)) { grid-row: 1; grid-column: 1 / span var(--alternating-split); padding-inline-end: var(--so-space-xl); }
		.alternating__frame:where(:not(.alternating--layout-stack *)) { grid-row: 1; grid-column: calc(var(--alternating-split) + 1) / -1; margin-inline: 0 calc(-1 * var(--alternating-edge)); }
		.alternating__copy:where(.alternating__row--frame-start > *, .alternating__row--frame-auto:nth-child(even of :has(.alternating__frame)) > *) { grid-column: calc(13 - var(--alternating-split)) / -1; padding-inline: var(--so-space-xl) 0; }
		.alternating__frame:where(.alternating__row--frame-start > *, .alternating__row--frame-auto:nth-child(even of :has(.alternating__frame)) > *) { grid-column: 1 / calc(13 - var(--alternating-split)); margin-inline: calc(-1 * var(--alternating-edge)) 0; }
		.alternating__frame:where(.alternating--mount-plain *) { margin-inline: 0; }
		.alternating__copy:where(:only-child) { grid-column: 1 / -1; padding-inline: 0; }
		.alternating__frame:where(:only-child) { grid-column: 1 / -1; }
		.alternating__frame:where(.alternating--mount-all:not(.alternating--layout-stack) *) { align-self: stretch; align-content: center; }
		.alternating__caption:where(.alternating:not(.alternating--layout-stack, .alternating--mount-all, .alternating--mount-plain) *) { padding-inline: 0 var(--alternating-edge); }
		.alternating__caption:where(.alternating__row--frame-start *, .alternating__row--frame-auto:nth-child(even of :has(.alternating__frame)) *) { padding-inline: var(--alternating-edge) 0; }
	}
</style>
