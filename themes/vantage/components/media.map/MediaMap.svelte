<script>
	/**
	 * Vantage's map: one place in a plain square-cornered frame across the content width, its address and a link to
	 * directions under it, and a short note in small print (where to park, which door). The heading sits at the start of
	 * the row above, a sentence at its end, as every Vantage section opens. Text beside map and Map beside text set the
	 * introduction in a column of its own; Padded frame mounts the map on a mist ground.
	 *
	 * The frame shows a placeholder with a Show map button that names the place and the provider, and loads the
	 * provider's map only when a visitor presses it; the directions link works without it. Settings that name no place
	 * show no map.
	 */
	import { has } from '../runtime/util.js';
	import MapFrame from '../runtime/MapFrame.svelte';
	import { readMap } from '../runtime/map.js';

	let {
		eyebrow = '',
		heading = 'Find us',
		headingLevel = 'h2',
		lead = '',
		provider = 'openstreetmap',
		address = '',
		latitude = '',
		longitude = '',
		title = '',
		caption = '',
		inset = false,
		align = 'center',
		variant_layout = 'default',
		variant_tone = 'default',
		so_text,
		so_editing = false,
		so_o = undefined,
		so_id = undefined,
		so_appear = undefined,
		so_stagger = undefined,
		class: className = ''
	} = $props();

	// Follow the map's own test. Keep a place to finish the settings in Edit.
	const shown = $derived(Boolean(so_editing || so_text || readMap({ provider, address, latitude, longitude })));
</script>

{#if shown}
	<section
		class={[
			'map-section', 'so-section',
			`map-section--tone-${variant_tone}`,
			`map-section--layout-${variant_layout}`,
			`map-section--align-${align}`,
			inset && 'map-section--inset',
			so_o?.root,
			className
		]}
		id={so_id}
		data-appear={so_appear}
		data-appear-stagger={so_stagger}
	>
		<div class={['map-section__inner', so_o?.container]}>
			{#if has(eyebrow) || has(heading) || has(lead)}
				<div class={['map-section__intro', so_o?.intro]}>
					{#if has(eyebrow)}<p data-so-text={so_text?.('eyebrow')} class={['map-section__eyebrow', so_o?.eyebrow]}>{eyebrow}</p>{/if}
					{#if has(heading)}
						<svelte:element this={headingLevel} data-so-text={so_text?.('heading')} class={['map-section__heading', so_o?.heading]}>{heading}</svelte:element>
					{/if}
					{#if has(lead)}<p data-so-text={so_text?.('lead')} class={['map-section__lead', so_o?.lead]}>{lead}</p>{/if}
				</div>
			{/if}
			<figure class={['map-section__media', so_o?.media]}>
				<MapFrame {provider} {address} {latitude} {longitude} {title} class={['map-section__map', so_o?.frame]} />
				{#if has(caption)}<figcaption data-so-text={so_text?.('caption')} class={['map-section__caption', so_o?.caption]}>{caption}</figcaption>{/if}
			</figure>
		</div>
	</section>
{/if}

<style>
	/* Each tone paints its ground; a padded frame sits on the ground one step away from it. */
	.map-section {
		--map-ground: var(--so-color-background);
		--map-surround: var(--so-color-surface-alt);
		--map-quiet: var(--so-color-muted);
		--map-mark: var(--so-color-brand);
		background-color: var(--map-ground);
		color: var(--so-color-text);
		padding-block: var(--so-space-section);
	}
	.map-section:where(.map-section--tone-muted) { --map-ground: var(--so-color-surface-alt); --map-surround: var(--so-color-background); }
	.map-section:where(.map-section--tone-inverse) {
		--map-ground: var(--so-color-inverse);
		--map-surround: color-mix(in srgb, var(--so-color-on-inverse) 8%, var(--so-color-inverse));
		--map-quiet: color-mix(in srgb, var(--so-color-on-inverse) 78%, transparent);
		--map-mark: var(--so-color-accent);
		color: var(--so-color-on-inverse);
	}
	.map-section__inner {
		--map-split: 4;
		max-width: calc(var(--so-container-content) + 2 * var(--so-container-gutter));
		margin-inline: auto;
		padding-inline: var(--so-container-gutter);
	}
	:where(.map-section--layout-reading) .map-section__inner { max-width: calc(var(--so-container-reading) + 2 * var(--so-container-gutter)); }

	/* The opening: the heading at the start, a sentence at the end of the row. */
	.map-section__intro { margin-block-end: var(--so-space-2xl); }
	.map-section__eyebrow { margin: 0 0 var(--so-space-xs); color: var(--map-mark); font-size: var(--so-text-eyebrow-size); font-weight: var(--so-text-eyebrow-weight); line-height: var(--so-text-eyebrow-line-height); letter-spacing: var(--so-text-eyebrow-tracking); text-transform: var(--so-text-eyebrow-transform); }
	.map-section__heading { margin: 0; max-width: 18em; font-family: var(--so-text-h2-family); font-size: var(--so-text-h2-size); font-weight: var(--so-text-h2-weight); line-height: var(--so-text-h2-line-height); letter-spacing: var(--so-text-h2-tracking); text-wrap: balance; }
	.map-section__lead { margin: var(--so-space-md) 0 0; max-width: 34em; font-size: var(--so-text-lead-size); line-height: var(--so-text-lead-line-height); text-wrap: pretty; }
	.map-section__lead:where(:first-child) { margin-block-start: 0; }
	@media (min-width: 768px) {
		:where(.map-section--layout-default) .map-section__intro { display: grid; grid-template-columns: repeat(12, minmax(0, 1fr)); column-gap: var(--so-grid-gutter); align-items: end; }
		:where(.map-section--layout-default) .map-section__eyebrow { grid-column: 1 / span 7; }
		:where(.map-section--layout-default) .map-section__heading { grid-column: 1 / span 7; }
		:where(.map-section--layout-default) .map-section__lead { grid-column: 8 / -1; grid-row: 1 / span 2; margin-block-start: 0; }
		:where(.map-section--layout-default) .map-section__heading:where(:only-child) { grid-column: 1 / -1; }
		:where(.map-section--layout-default) .map-section__lead:where(:only-child) { grid-column: 1 / -1; grid-row: auto; }
	}
	:where(.map-section--layout-centered) .map-section__intro { max-width: 44em; margin-inline: auto; text-align: center; }
	:where(.map-section--layout-centered) .map-section__heading { margin-inline: auto; }
	:where(.map-section--layout-centered) .map-section__lead { margin-inline: auto; }

	/* The frame: square-cornered, its caption in small print under it. */
	.map-section__media { --so-radius-lg: var(--so-radius-picture, 0); min-width: 0; margin: 0; }
	:where(.map-section--inset) .map-section__media { padding: var(--so-space-md); background: var(--map-surround); }
	@media (min-width: 768px) {
		:where(.map-section--inset) .map-section__media { padding: var(--so-space-lg); }
	}
	:global(.map-section__map) { width: 100%; }
	.map-section__caption { margin-block-start: var(--so-space-sm); max-width: 44em; color: var(--map-quiet); font-size: var(--so-text-small-size); line-height: var(--so-text-small-line-height); text-wrap: pretty; }

	/* Beside: the introduction in its own column, at the top, middle or foot of the frame. */
	@media (min-width: 768px) {
		:where(.map-section--layout-split, .map-section--layout-media-first) .map-section__inner { display: flex; align-items: center; gap: var(--so-space-2xl); }
		:where(.map-section--align-start) .map-section__inner { align-items: flex-start; }
		:where(.map-section--align-end) .map-section__inner { align-items: flex-end; }
		/* Let a whole heading word widen the text column up to half the row. Longer words can still break. */
		:where(.map-section--layout-split, .map-section--layout-media-first) .map-section__heading { overflow-wrap: break-word; }
		:where(.map-section--layout-split, .map-section--layout-media-first) .map-section__intro { flex: var(--map-split) 1 0; max-width: 50%; margin-block-end: 0; }
		:where(.map-section--layout-split, .map-section--layout-media-first) .map-section__media { flex: calc(12 - var(--map-split)) 1 0; }
		:where(.map-section--layout-media-first) .map-section__intro { order: 1; }
	}
</style>
