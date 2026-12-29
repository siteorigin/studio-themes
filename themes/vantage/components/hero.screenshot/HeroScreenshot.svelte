<script>

	import { has } from '../runtime/util.js';
	import SoImage from '../runtime/Image.svelte';
	import SoLink from '../runtime/Link.svelte';

	let {
		eyebrow = 'Printed proofs',
		heading = 'See the book,',
		turn = 'before the run is made.',
		headingLevel = 'h1',
		headingEntrance = 'none',
		lead = 'Every book starts with one printed, bound copy for you to check: the paper, the margins and the cover, in your hands.',
		primaryLabel = '',
		primaryLink = null,
		secondaryLabel = '',
		secondaryLink = null,
		image = { src: null, alt: '' },
		frameTitle = 'Proof, A5, 120 pages',
		caption = 'A proof is printed on the paper you chose, from the file you sent.',
		imageCrop = 'adaptive',
		captionPosition = 'auto',
		variant_tone = 'default',
		variant_layout = 'default',
		variant_frame = 'window',
		so_text,
		so_o = undefined,
		so_id = undefined,
		so_appear = undefined,
		so_stagger = undefined,
		so_eager = false,
		so_editing = false,
		class: className = ''
	} = $props();

	const titled = $derived(has(heading) || has(turn));
	const hasActions = $derived(has(primaryLabel) || has(secondaryLabel));
</script>

<section
	class={[
		'hero',
		'so-section',
		`hero--tone-${variant_tone}`,
		`hero--layout-${variant_layout}`,
		`hero--frame-${variant_frame}`,
		`hero--crop-${imageCrop}`,
		`hero--caption-${captionPosition}`,
		so_o?.root,
		className
	]}
	id={so_id} data-appear={so_appear} data-appear-stagger={so_stagger}
>
	<div class={['hero__container', so_o?.container]}>
		{#if has(eyebrow) || titled || has(lead) || hasActions}
			<div class={['hero__intro', so_o?.content]}>
				{#if has(eyebrow) || titled}
					<div class={['hero__title', so_o?.title]}>
						{#if has(eyebrow)}<p data-so-text={so_text?.('eyebrow')} class={['hero__eyebrow', so_o?.eyebrow]}>{eyebrow}</p>{/if}
						{#if titled}
							<svelte:element this={headingLevel} data-appear={headingEntrance === 'words' ? 'words' : undefined} class={['hero__heading', so_o?.heading]}>
								{#if has(heading)}<span data-so-text={so_text?.('heading')} class="hero__statement">{heading}</span>{/if}
								{#if has(turn)}<strong data-so-text={so_text?.('turn')} class={['hero__turn', so_o?.turn]}>{turn}</strong>{/if}
							</svelte:element>
						{/if}
					</div>
				{/if}
				{#if has(lead) || hasActions}
					<div class={['hero__copy', so_o?.copy]}>
						{#if has(lead)}<p data-so-text={so_text?.('lead')} class={['hero__lead', so_o?.lead]}>{lead}</p>{/if}
						{#if hasActions}
							<div class={['hero__actions', so_o?.actions]}>
								{#if has(primaryLabel)}
									<SoLink data-so-text={so_text?.('primaryLabel')} link={primaryLink} appearance="primary" class={['hero__action', so_o?.action]}>{primaryLabel}</SoLink>
								{/if}
								{#if has(secondaryLabel)}
									<SoLink data-so-text={so_text?.('secondaryLabel')} link={secondaryLink} appearance="secondary" class={['hero__action', so_o?.secondaryAction]}>{secondaryLabel}</SoLink>
								{/if}
							</div>
						{/if}
					</div>
				{/if}
			</div>
		{/if}
		{#if image?.src}
			<figure class={['hero__figure', so_o?.figure]}>
				<div class={['hero__frame', so_o?.frame]}>
					{#if variant_frame === 'window' && has(frameTitle)}
						<p data-so-text={so_text?.('frameTitle')} class={['hero__frame-title', so_o?.chrome]}>{frameTitle}</p>
					{/if}
					<SoImage {image} eager={so_eager} sizes={variant_frame === 'edge' ? '100vw' : '(min-width: 1280px) 1200px, 100vw'} class={['hero__media', so_o?.media]} />
				</div>
				{#if has(caption)}<figcaption data-so-text={so_text?.('caption')} class={['hero__caption', so_o?.caption]}>{caption}</figcaption>{/if}
			</figure>
		{:else if so_editing}
			<SoImage {image} class={['hero__empty', so_o?.media]} />
		{/if}
	</div>
</section>

<style>
	.hero {
		--hero-ground: var(--so-color-background);
		padding-block: var(--so-space-section);
		overflow-x: clip;
		background-color: var(--hero-ground);
		color: var(--so-color-text);
	}
	.hero:where(.hero--tone-muted) { --hero-ground: var(--so-color-surface-alt); }
	.hero:where(.hero--tone-inverse) { --hero-ground: var(--so-color-inverse); color: var(--so-color-on-inverse); }
	/* Edge to edge, the picture closes the section: the next one starts on its lower edge. */
	.hero:where(.hero--frame-edge:not(.hero--layout-below):has(.hero__figure)) { padding-block-end: 0; }

	.hero__container {
		display: flex;
		flex-direction: column;
		gap: var(--so-space-2xl);
		max-width: calc(var(--so-container-content) + 2 * var(--so-container-gutter));
		margin-inline: auto;
		padding-inline: var(--so-container-gutter);
	}

	/* The introduction: the heading at the start, the sentence and actions at the end of the row, their last lines level. */
	.hero__intro { --hero-split: 7; display: grid; gap: var(--so-space-lg) var(--so-grid-gutter); align-items: end; }
	.hero__title, .hero__copy { min-width: 0; }
	@media (min-width: 768px) {
		.hero__intro:where(.hero--layout-default *, .hero--layout-below *) { grid-template-columns: repeat(12, minmax(0, 1fr)); }
		:where(.hero--layout-default, .hero--layout-below) .hero__title { grid-column: span var(--hero-split); }
		:where(.hero--layout-default, .hero--layout-below) .hero__copy { grid-column: span calc(12 - var(--hero-split)); }
		:where(.hero--layout-default, .hero--layout-below) :where(.hero__intro) > .hero__copy:where(:only-child) { grid-column: 1 / -1; }
	}
	.hero__intro:where(.hero--layout-centered *) { justify-items: center; text-align: center; }
	:where(.hero--layout-centered) .hero__actions { justify-content: center; }
	:where(.hero--layout-centered) .hero__lead { margin-inline: auto; }

	.hero__eyebrow {
		margin: 0 0 var(--so-space-sm);
		color: var(--so-surface-ink, var(--so-color-brand));
		font-size: var(--so-text-eyebrow-size);
		font-weight: var(--so-text-eyebrow-weight);
		line-height: var(--so-text-eyebrow-line-height);
		letter-spacing: var(--so-text-eyebrow-tracking);
		text-transform: var(--so-text-eyebrow-transform);
	}
	.hero__heading {
		margin: 0;
		max-width: 14em;
		font-family: var(--so-text-display-family);
		font-size: var(--so-text-display-size);
		font-weight: var(--so-text-display-weight);
		line-height: var(--so-text-display-line-height);
		letter-spacing: var(--so-text-display-tracking);
		text-wrap: balance;
		overflow-wrap: break-word;
	}
	.hero__statement { display: block; }
	.hero__turn { display: block; font-weight: var(--so-text-turn-weight, 750); }
	.hero__lead {
		margin: 0;
		max-width: 34em;
		font-family: var(--so-text-lead-family);
		font-size: var(--so-text-lead-size);
		font-weight: var(--so-text-lead-weight);
		line-height: var(--so-text-lead-line-height);
		letter-spacing: var(--so-text-lead-tracking);
		text-wrap: pretty;
	}
	.hero__actions { display: flex; flex-wrap: wrap; align-items: center; gap: var(--so-space-sm) var(--so-space-md); margin-block-start: var(--so-space-xl); }
	.hero__actions:where(:first-child) { margin-block-start: 0; }

	/* Picture first: the picture, then the words under it. */
	:where(.hero--layout-below) .hero__figure { order: -1; }

	/* The picture and its frame. */
	:global(.hero__empty) { width: min(100%, 12rem); height: 6rem; margin-inline: auto; }
	.hero__figure { display: flex; flex-direction: column; gap: var(--so-space-sm); min-width: 0; margin: 0; }
	.hero__frame { min-width: 0; }
	:where(.hero--frame-window) .hero__frame { border: 1px solid var(--so-color-border); background: var(--so-color-background); }
	:where(.hero--tone-inverse.hero--frame-window) .hero__frame { border-color: color-mix(in srgb, var(--so-color-on-inverse) 24%, transparent); }

	.hero__frame-title {
		margin: 0;
		padding: var(--so-space-xs) var(--so-space-md);
		background: var(--so-color-inverse);
		color: var(--so-color-on-inverse);
		font-size: var(--so-text-small-size);
		font-weight: var(--so-text-button-weight);
		line-height: var(--so-text-small-line-height);
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}
	:global(.hero__media) { display: block; width: 100%; height: auto; aspect-ratio: 16 / 10; object-fit: cover; border-radius: var(--so-radius-picture, 0); }
	:where(.hero--crop-natural) :global(.hero__media) { aspect-ratio: auto; }
	:where(.hero--crop-panorama) :global(.hero__media) { aspect-ratio: 21 / 9; }
	:where(.hero--crop-landscape) :global(.hero__media) { aspect-ratio: 3 / 2; }
	:where(.hero--crop-square) :global(.hero__media) { aspect-ratio: 1; max-width: 40rem; }
	@media (max-width: 767.98px) {
		:where(.hero--crop-adaptive) :global(.hero__media) { aspect-ratio: 4 / 3; }
	}
	/* Edge to edge: the picture runs across the window, its caption kept within the content's width. */
	:where(.hero--frame-edge) .hero__frame { margin-inline: calc(50% - 50vw); }

	.hero__caption {
		max-width: 48em;
		color: var(--so-color-muted);
		font-size: calc(var(--so-text-small-size) - 0.0625rem);
		line-height: var(--so-text-small-line-height);
		text-wrap: pretty;
	}
	:where(.hero--tone-inverse) .hero__caption { color: color-mix(in srgb, currentColor 78%, transparent); }
	:where(.hero--caption-above) .hero__caption { order: -1; }
	@media (min-width: 768px) {
		:where(.hero--caption-auto.hero--frame-plain) .hero__caption { order: -1; }
	}
	:where(.hero--frame-edge:not(.hero--layout-below)) .hero__caption:where(:last-child) { padding-block-end: var(--so-space-md); }
</style>
