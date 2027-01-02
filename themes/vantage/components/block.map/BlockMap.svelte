<script>
	/**
	 * Vantage's map: one place on a square-cornered map and an optional caption in small quiet type below it, above
	 * it or beside it. Plain takes the colours around it; Card sets it on a padded panel of mist, Dark on charcoal.
	 *
	 * The site's runtime MapFrame does the mapping: it loads the OpenStreetMap or Google Maps frame only once a visitor
	 * presses Show map, and gives the address and a directions link before then too. With no place named, nothing
	 * shows.
	 */
	import { has } from '../runtime/util.js';
	import MapFrame from '../runtime/MapFrame.svelte';
	import { readMap } from '../runtime/map.js';

	let {
		provider = 'openstreetmap',
		address = '',
		latitude = '',
		longitude = '',
		title = '',
		caption = '',
		captionAlign = 'start',
		variant_layout = 'default',
		variant_tone = 'default',
		so_text,
		so_o = undefined,
		so_id = undefined,
		so_appear = undefined,
		so_stagger = undefined,
		class: className = ''
	} = $props();

	// Settings with nothing to load show nothing to visitors, caption and tone's box included; Edit keeps the box and its note.
	const empty = $derived(!readMap({ provider, address, latitude, longitude }));
</script>

<figure
	class={[
		'map-block',
		`map-block--tone-${variant_tone}`,
		`map-block--layout-${variant_layout}`,
		`map-block--align-${captionAlign}`,
		empty && `map-block--empty`,
		so_o?.root,
		className
	]}
	id={so_id}
	data-appear={so_appear}
	data-appear-stagger={so_stagger}
>
	<MapFrame {provider} {address} {latitude} {longitude} {title} class={['map-block__object', so_o?.frame]} />
	{#if has(caption)}<figcaption data-so-text={so_text?.('caption')} class={['map-block__caption', so_o?.caption]}>{caption}</figcaption>{/if}
</figure>

<style>
	/* Plain has no ground of its own: its caption takes the colour of the text around it, so it reads on a dark section
	   as on a light one. Card and Dark paint their own, square-cornered, and set their text. */
	.map-block {
		/* The runtime's frame draws its corners with Large; here they are a photograph's, square. */
		--so-radius-lg: var(--so-radius-picture, 0px);
		display: flex;
		flex-direction: column;
		gap: var(--so-space-sm);
		width: 100%;
		min-width: 0;
		max-width: 100%;
		margin: 0;
	}
	.map-block:where(.map-block--tone-card) {
		padding: var(--so-space-md);
		background-color: var(--so-color-surface-alt);
		color: var(--so-color-text);
	}
	.map-block:where(.map-block--tone-inverse) {
		padding: var(--so-space-md);
		background-color: var(--so-color-inverse);
		color: var(--so-color-on-inverse);
	}
	:where(.map-block) :global(.map-block__object) {
		width: 100%;
		margin-inline: auto;
		border-radius: var(--so-radius-picture, 0);
	}
	/* Beside: the map takes three parts of the row and the caption one, stacking when the row is narrow. */
	.map-block:where(.map-block--layout-beside:has(> .map-block__caption)) {
		flex-flow: row wrap;
		align-items: flex-end;
		gap: var(--so-space-lg);
	}
	:where(.map-block--layout-beside:has(> .map-block__caption)) :global(.map-block__object) {
		flex: 3 1 min(100%, 24rem);
		width: auto;
	}
	:where(.map-block--layout-above) .map-block__caption {
		order: -1;
	}
	.map-block__caption {
		max-width: 40em;
		color: color-mix(in srgb, currentColor 76%, transparent);
		font-size: var(--so-text-small-size);
		line-height: var(--so-text-small-line-height);
		letter-spacing: var(--so-text-small-tracking);
		text-wrap: pretty;
	}
	:where(.map-block--layout-beside) .map-block__caption {
		flex: 1 1 min(100%, 12rem);
		min-width: 0;
		padding-block-start: var(--so-space-sm);
		border-block-start: 2px solid currentColor;
	}
	:where(.map-block--align-center) .map-block__caption {
		margin-inline: auto;
		text-align: center;
	}
	:where(.map-block--align-end) .map-block__caption {
		margin-inline-start: auto;
		text-align: end;
	}
	/* Nothing to show: nothing at all outside Edit, where the box and its note stay for the author. Important, since a
	   placement's own layout would otherwise bring the box back. */
	:global(:where(html:not([data-so-editing]))) .map-block--empty {
		display: none !important;
	}
</style>
