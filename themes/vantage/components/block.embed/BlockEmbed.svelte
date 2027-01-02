<script>
	/**
	 * Vantage's embed: content from another site, square-cornered, and an optional caption in small quiet type below
	 * it, above it or beside it. Plain takes the colours around it; Card sets it on a padded panel of mist, Dark on
	 * charcoal.
	 *
	 * The site's runtime EmbedFrame does the framing: it accepts only an HTTPS address, sandboxes the content at the
	 * chosen size and, unless the placement turns click-to-load off, loads it only once a visitor presses Show. With no
	 * address it can use, nothing shows.
	 */
	import { has } from '../runtime/util.js';
	import EmbedFrame from '../runtime/EmbedFrame.svelte';
	import { parseEmbedUrl } from '../runtime/embed.js';

	let {
		url = '',
		title = '',
		size = '16:9',
		height = 480,
		clickToLoad = true,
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
	const empty = $derived(!parseEmbedUrl(url));
</script>

<figure
	class={[
		'embed-block',
		`embed-block--tone-${variant_tone}`,
		`embed-block--layout-${variant_layout}`,
		`embed-block--align-${captionAlign}`,
		empty && `embed-block--empty`,
		so_o?.root,
		className
	]}
	id={so_id}
	data-appear={so_appear}
	data-appear-stagger={so_stagger}
>
	<EmbedFrame {url} {title} {size} {height} {clickToLoad} class={['embed-block__object', so_o?.frame]} />
	{#if has(caption)}<figcaption data-so-text={so_text?.('caption')} class={['embed-block__caption', so_o?.caption]}>{caption}</figcaption>{/if}
</figure>

<style>
	/* Plain has no ground of its own: its caption takes the colour of the text around it, so it reads on a dark section
	   as on a light one. Card and Dark paint their own, square-cornered, and set their text. */
	.embed-block {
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
	.embed-block:where(.embed-block--tone-card) {
		padding: var(--so-space-md);
		background-color: var(--so-color-surface-alt);
		color: var(--so-color-text);
	}
	.embed-block:where(.embed-block--tone-inverse) {
		padding: var(--so-space-md);
		background-color: var(--so-color-inverse);
		color: var(--so-color-on-inverse);
	}
	:where(.embed-block) :global(.embed-block__object) {
		width: 100%;
		margin-inline: auto;
		border-radius: var(--so-radius-picture, 0);
	}
	/* Beside: the content takes three parts of the row and the caption one, stacking when the row is narrow. */
	.embed-block:where(.embed-block--layout-beside:has(> .embed-block__caption)) {
		flex-flow: row wrap;
		align-items: flex-end;
		gap: var(--so-space-lg);
	}
	:where(.embed-block--layout-beside:has(> .embed-block__caption)) :global(.embed-block__object) {
		flex: 3 1 min(100%, 24rem);
		width: auto;
	}
	:where(.embed-block--layout-above) .embed-block__caption {
		order: -1;
	}
	.embed-block__caption {
		max-width: 40em;
		color: color-mix(in srgb, currentColor 76%, transparent);
		font-size: var(--so-text-small-size);
		line-height: var(--so-text-small-line-height);
		letter-spacing: var(--so-text-small-tracking);
		text-wrap: pretty;
	}
	:where(.embed-block--layout-beside) .embed-block__caption {
		flex: 1 1 min(100%, 12rem);
		min-width: 0;
		padding-block-start: var(--so-space-sm);
		border-block-start: 2px solid currentColor;
	}
	:where(.embed-block--align-center) .embed-block__caption {
		margin-inline: auto;
		text-align: center;
	}
	:where(.embed-block--align-end) .embed-block__caption {
		margin-inline-start: auto;
		text-align: end;
	}
	/* Nothing to show: nothing at all outside Edit, where the box and its note stay for the author. Important, since a
	   placement's own layout would otherwise bring the box back. */
	:global(:where(html:not([data-so-editing]))) .embed-block--empty {
		display: none !important;
	}
</style>
