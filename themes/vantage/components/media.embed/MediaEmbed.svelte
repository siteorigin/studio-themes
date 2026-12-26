<script>
	/**
	 * Vantage's embed: content from another site (a booking calendar, an audio player, a newsletter form) in a plain
	 * square-cornered frame across the content width, with a short note in small print under it. The heading sits at the
	 * start of the row above, a sentence at its end, as every Vantage section opens. Text beside frame and Frame beside
	 * text set the introduction in a column of its own; Padded frame mounts the content on a mist ground.
	 *
	 * The frame is sandboxed and takes only the HTTPS address of the content, read from a pasted address or embed code.
	 * Unless the placement turns it off (`clickToLoad`), it loads only when a visitor presses Show. An empty or unusable
	 * address shows nothing.
	 */
	import { has } from '../runtime/util.js';
	import EmbedFrame from '../runtime/EmbedFrame.svelte';
	import { parseEmbedUrl } from '../runtime/embed.js';

	let {
		eyebrow = '',
		heading = '',
		headingLevel = 'h2',
		lead = '',
		url = '',
		title = '',
		size = '16:9',
		height = 480,
		clickToLoad = true,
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

	// Follow the frame's own test. Keep a place to finish the settings in Edit.
	const shown = $derived(Boolean(so_editing || so_text || parseEmbedUrl(url)));
</script>

{#if shown}
	<section
		class={[
			'embed-section', 'so-section',
			`embed-section--tone-${variant_tone}`,
			`embed-section--layout-${variant_layout}`,
			`embed-section--align-${align}`,
			inset && 'embed-section--inset',
			so_o?.root,
			className
		]}
		id={so_id}
		data-appear={so_appear}
		data-appear-stagger={so_stagger}
	>
		<div class={['embed-section__inner', so_o?.container]}>
			{#if has(eyebrow) || has(heading) || has(lead)}
				<div class={['embed-section__intro', so_o?.intro]}>
					{#if has(eyebrow)}<p data-so-text={so_text?.('eyebrow')} class={['embed-section__eyebrow', so_o?.eyebrow]}>{eyebrow}</p>{/if}
					{#if has(heading)}
						<svelte:element this={headingLevel} data-so-text={so_text?.('heading')} class={['embed-section__heading', so_o?.heading]}>{heading}</svelte:element>
					{/if}
					{#if has(lead)}<p data-so-text={so_text?.('lead')} class={['embed-section__lead', so_o?.lead]}>{lead}</p>{/if}
				</div>
			{/if}
			<figure class={['embed-section__media', so_o?.media]}>
				<EmbedFrame {url} {title} {size} {height} {clickToLoad} class={['embed-section__frame', so_o?.frame]} />
				{#if has(caption)}<figcaption data-so-text={so_text?.('caption')} class={['embed-section__caption', so_o?.caption]}>{caption}</figcaption>{/if}
			</figure>
		</div>
	</section>
{/if}

<style>
	/* Each tone paints its ground; a padded frame sits on the ground one step away from it. */
	.embed-section {
		--embed-ground: var(--so-color-background);
		--embed-surround: var(--so-color-surface-alt);
		--embed-quiet: var(--so-color-muted);
		--embed-mark: var(--so-color-brand);
		background-color: var(--embed-ground);
		color: var(--so-color-text);
		padding-block: var(--so-space-section);
	}
	.embed-section:where(.embed-section--tone-muted) { --embed-ground: var(--so-color-surface-alt); --embed-surround: var(--so-color-background); }
	.embed-section:where(.embed-section--tone-inverse) {
		--embed-ground: var(--so-color-inverse);
		--embed-surround: color-mix(in srgb, var(--so-color-on-inverse) 8%, var(--so-color-inverse));
		--embed-quiet: color-mix(in srgb, var(--so-color-on-inverse) 78%, transparent);
		--embed-mark: var(--so-color-accent);
		color: var(--so-color-on-inverse);
	}
	.embed-section__inner {
		--embed-split: 4;
		max-width: calc(var(--so-container-content) + 2 * var(--so-container-gutter));
		margin-inline: auto;
		padding-inline: var(--so-container-gutter);
	}
	:where(.embed-section--layout-reading) .embed-section__inner { max-width: calc(var(--so-container-reading) + 2 * var(--so-container-gutter)); }

	/* The opening: the heading at the start, a sentence at the end of the row. */
	.embed-section__intro { margin-block-end: var(--so-space-2xl); }
	.embed-section__eyebrow { margin: 0 0 var(--so-space-xs); color: var(--embed-mark); font-size: var(--so-text-eyebrow-size); font-weight: var(--so-text-eyebrow-weight); line-height: var(--so-text-eyebrow-line-height); letter-spacing: var(--so-text-eyebrow-tracking); text-transform: var(--so-text-eyebrow-transform); }
	.embed-section__heading { margin: 0; max-width: 18em; font-family: var(--so-text-h2-family); font-size: var(--so-text-h2-size); font-weight: var(--so-text-h2-weight); line-height: var(--so-text-h2-line-height); letter-spacing: var(--so-text-h2-tracking); text-wrap: balance; }
	.embed-section__lead { margin: var(--so-space-md) 0 0; max-width: 34em; font-size: var(--so-text-lead-size); line-height: var(--so-text-lead-line-height); text-wrap: pretty; }
	.embed-section__lead:where(:first-child) { margin-block-start: 0; }
	@media (min-width: 768px) {
		:where(.embed-section--layout-default) .embed-section__intro { display: grid; grid-template-columns: repeat(12, minmax(0, 1fr)); column-gap: var(--so-grid-gutter); align-items: end; }
		:where(.embed-section--layout-default) .embed-section__eyebrow { grid-column: 1 / span 7; }
		:where(.embed-section--layout-default) .embed-section__heading { grid-column: 1 / span 7; }
		:where(.embed-section--layout-default) .embed-section__lead { grid-column: 8 / -1; grid-row: 1 / span 2; margin-block-start: 0; }
		:where(.embed-section--layout-default) .embed-section__heading:where(:only-child) { grid-column: 1 / -1; }
		:where(.embed-section--layout-default) .embed-section__lead:where(:only-child) { grid-column: 1 / -1; grid-row: auto; }
	}
	:where(.embed-section--layout-centered) .embed-section__intro { max-width: 44em; margin-inline: auto; text-align: center; }
	:where(.embed-section--layout-centered) .embed-section__heading { margin-inline: auto; }
	:where(.embed-section--layout-centered) .embed-section__lead { margin-inline: auto; }

	/* The frame: square-cornered, its caption in small print under it. */
	.embed-section__media { --so-radius-lg: var(--so-radius-picture, 0); min-width: 0; margin: 0; }
	:where(.embed-section--inset) .embed-section__media { padding: var(--so-space-md); background: var(--embed-surround); }
	@media (min-width: 768px) {
		:where(.embed-section--inset) .embed-section__media { padding: var(--so-space-lg); }
	}
	:global(.embed-section__frame) { width: 100%; }
	.embed-section__caption { margin-block-start: var(--so-space-sm); max-width: 44em; color: var(--embed-quiet); font-size: var(--so-text-small-size); line-height: var(--so-text-small-line-height); text-wrap: pretty; }

	/* Beside: the introduction in its own column, at the top, middle or foot of the frame. */
	@media (min-width: 768px) {
		:where(.embed-section--layout-split, .embed-section--layout-media-first) .embed-section__inner { display: flex; align-items: center; gap: var(--so-space-2xl); }
		:where(.embed-section--align-start) .embed-section__inner { align-items: flex-start; }
		:where(.embed-section--align-end) .embed-section__inner { align-items: flex-end; }
		:where(.embed-section--layout-split, .embed-section--layout-media-first) .embed-section__intro { flex: var(--embed-split) 1 0; min-width: 0; margin-block-end: 0; }
		:where(.embed-section--layout-split, .embed-section--layout-media-first) .embed-section__media { flex: calc(12 - var(--embed-split)) 1 0; }
		:where(.embed-section--layout-media-first) .embed-section__intro { order: 1; }
	}
</style>
