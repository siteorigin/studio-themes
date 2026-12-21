<script>
	/**
	 * Split hero: copy at the start, and at the end Stator's stage, a field of colour from the header to the foot of
	 * the opening that runs off the page's edge, with the product raised on it at its own proportions (so a square, a
	 * tall and a wide screenshot each show whole). Image first puts the stage on the other side. Stacked on a phone,
	 * the stage runs the width of the page under the copy.
	 */
	import { has } from '../runtime/util.js';
	import SoImage from '../runtime/Image.svelte';
	import SoLink from '../runtime/Link.svelte';

	let {
		eyebrow = 'Project coordination',
		heading = 'Every task has an owner and a next step',
		headingLevel = 'h1',
		headingEntrance = 'none',
		lead = 'Taskline is project coordination for small teams: plan the work, assign it, and review it in one place.',
		primaryLabel = '',
		primaryLink = null,
		secondaryLabel = '',
		secondaryLink = null,
		secondaryPlace = 'beside',
		image = { src: null, alt: '' },
		imagePhone = null,
		variant_tone = 'default',
		variant_layout = 'default',
		so_text,
		so_editing,
		so_o = undefined,
		so_px = undefined,
		so_id = undefined,
		so_appear = undefined,
		so_stagger = undefined,
		so_eager = false,
		class: className = ''
	} = $props();

	const primary = $derived(has(primaryLabel) && (so_editing || has(primaryLink)));
	const secondary = $derived(has(secondaryLabel) && (so_editing || has(secondaryLink)));
	const paired = $derived(has(image) && has(imagePhone));
	const screen = $derived(has(image) || !has(imagePhone) ? image : imagePhone);
	const framed = $derived(has(screen) || !!so_editing);
	const overPicture = $derived(secondaryPlace === 'picture' && secondary && framed);
	const hasActions = $derived(primary || (secondary && !overPicture));
	const copy = $derived(has(eyebrow) || has(heading) || has(lead) || hasActions);
</script>

<!-- The second action: a button beside the first, or a link where the picture begins. -->
{#snippet second()}
	<SoLink data-so-text={so_text?.('secondaryLabel')} link={secondaryLink} appearance={secondaryPlace === 'beside' ? 'secondary' : 'link'} class={[secondaryPlace === 'beside' ? 'hero__action' : 'hero__second', so_o?.secondaryAction]}>{secondaryLabel}</SoLink>
{/snippet}

<!-- No picture: a published hero is its copy alone; the empty frame stays in Edit, to be filled. -->
{#snippet picture()}
	{#if framed}
		<figure class={['hero__figure', so_o?.figure]}>
			{#if overPicture}<p class="hero__into">{@render second()}</p>{/if}
			<SoImage image={screen} eager={so_eager && !paired} sizes="(min-width: 1024px) 60vw, 100vw" frame={so_px?.media} class={['hero__media', paired && 'hero__media--wide', so_o?.media]} />
			{#if paired}<SoImage image={imagePhone} sizes="100vw" fallbackAlt={image?.alt ?? ''} class={['hero__media', 'hero__media--phone', so_o?.media]} />{/if}
		</figure>
	{/if}
{/snippet}

<section
	class={[
		'hero',
		'so-section',
		`hero--tone-${variant_tone}`,
		`hero--layout-${variant_layout}`,
		!framed && 'hero--bare',
		framed && !copy && 'hero--picture',
		framed && variant_layout !== 'above' && 'hero--ends-on-stage',
		so_o?.root,
		className
	]}
	id={so_id} data-appear={so_appear} data-appear-stagger={so_stagger}
>
	<div class={['hero__container', so_o?.container]}>
		{#if copy}
			<div class={['hero__content', so_o?.content]}>
				{#if has(eyebrow)}<p data-so-text={so_text?.('eyebrow')} class={['hero__eyebrow', so_o?.eyebrow]}>{eyebrow}</p>{/if}
				{#if has(heading)}
					<svelte:element
						this={headingLevel}
						data-so-text={so_text?.('heading')}
						data-appear={headingEntrance === 'words' ? 'words' : undefined}
						class={['hero__heading', so_o?.heading]}
					>{heading}</svelte:element>
				{/if}
				{#if has(lead)}<p data-so-text={so_text?.('lead')} class={['hero__lead', so_o?.lead]}>{lead}</p>{/if}
				{#if hasActions}
					<div class={['hero__actions', so_o?.actions]}>
						{#if primary}
							<SoLink data-so-text={so_text?.('primaryLabel')} link={primaryLink} appearance="primary" class={['hero__action', so_o?.action]}>{primaryLabel}</SoLink>
						{/if}
						{#if secondary && !overPicture}
							{@render second()}
						{/if}
					</div>
				{/if}
			</div>
		{/if}
		{@render picture()}
	</div>
</section>

<style>
	:where(.hero--tone-default) {
		background-color: var(--so-color-background);
		color: var(--so-color-text);
	}
	:where(.hero--tone-muted) {
		background-color: var(--so-color-surface-alt);
		color: var(--so-color-text);
	}
	:where(.hero--tone-inverse) {
		background-color: var(--so-color-inverse);
		color: var(--so-color-on-inverse);
	}
	.hero {
		align-content: center;
		/* How far the frame runs past the container's edge to the page's own: the page gutter plus the margin the
		   content width leaves. The section clips what is beyond, so the viewport crops the picture. */
		--hero-bleed: max(var(--so-container-gutter), calc((100vw - var(--so-container-content)) / 2));
		padding-block-start: min(var(--so-space-section), var(--so-space-3xl));
		overflow-x: clip;
	}
	.hero__container {
		--hero-split: 5;
		display: grid;
		gap: var(--so-space-2xl);
		align-items: center;
		width: 100%;
		max-width: calc(var(--so-container-content) + 2 * var(--so-container-gutter));
		margin-inline: auto;
		padding-inline: var(--so-container-gutter);
	}

	/* Copy */
	.hero__content {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: var(--so-space-xs);
		min-width: 0;
	}
	.hero__eyebrow {
		margin: 0;
		font-family: var(--so-text-eyebrow-family);
		font-size: var(--so-text-eyebrow-size);
		line-height: var(--so-text-eyebrow-line-height);
		font-weight: var(--so-text-eyebrow-weight);
		letter-spacing: var(--so-text-eyebrow-tracking);
		text-transform: var(--so-text-eyebrow-transform);
		color: var(--so-color-muted);
	}
	:where(.hero--tone-inverse) .hero__eyebrow {
		color: var(--so-color-accent);
	}
	.hero__heading {
		margin: 0 0 var(--so-space-sm);
		font-family: var(--so-text-display-family);
		font-size: var(--so-text-display-size);
		line-height: var(--so-text-display-line-height);
		font-weight: var(--so-text-display-weight);
		letter-spacing: var(--so-text-display-tracking);
		text-wrap: balance;
	}
	.hero__lead {
		margin: 0 0 var(--so-space-lg);
		max-width: 30em;
		font-family: var(--so-text-lead-family);
		font-size: var(--so-text-lead-size);
		line-height: var(--so-text-lead-line-height);
		font-weight: var(--so-text-lead-weight);
		letter-spacing: var(--so-text-lead-tracking);
		color: var(--so-color-muted);
	}
	:where(.hero--tone-inverse) .hero__lead {
		color: color-mix(in srgb, var(--so-color-on-inverse) 78%, transparent);
	}
	/* With no lead the heading keeps its own room above the buttons. */
	.hero__heading:where(:last-child) {
		margin-block-end: 0;
	}
	.hero__actions {
		max-width: 100%;
		display: flex;
		flex-wrap: wrap;
		gap: var(--so-space-sm);
	}

	/* A second action that is a link: a fingertip tall, its words on the buttons' middle. */
	:where(.hero) :global(.hero__second) {
		display: inline-block;
		min-height: 44px;
		max-width: 100%;
		align-self: center;
		padding-block: max(0.2em, calc((2.75rem - 1lh) / 2));
	}
	.hero__into {
		min-width: 0;
		margin: 0;
		text-align: end;
	}

	/* The stage: from tablet down it lies under the copy, the page's full width. */
	.hero__figure {
		--hero-frame-inset: 100;
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		align-content: center;
		align-items: center;
		min-width: 0;
		margin: 0;
		margin-inline: calc(-1 * var(--hero-bleed));
		padding-block: var(--so-space-2xl);
		padding-inline: var(--hero-bleed);
		background-color: var(--so-color-stage, var(--so-color-brand));
		background-image: repeating-radial-gradient(
			circle at 50% 120%,
			transparent 0 calc(var(--so-space-stage-ring, 72px) - 1.5px),
			var(--so-color-stage-line, transparent) calc(var(--so-space-stage-ring, 72px) - 1px) var(--so-space-stage-ring, 72px)
		);
		color: var(--so-color-on-stage, var(--so-color-on-brand));
	}
	/* A link above the product stands on the stage even when the words stand on the page. */
	:where(.hero:not(.hero--layout-above)) .hero__figure {
		--so-surface-link: var(--so-color-on-stage, var(--so-color-on-brand));
		--so-surface-ink: var(--so-color-stage-action, var(--so-color-on-brand));
		--so-surface-ink-secondary: currentColor;
		--so-surface-ink-secondary-edge: color-mix(in srgb, currentColor 60%, transparent);
	}
	@media (max-width: 479.98px) {
		.hero__figure {
			padding-block: var(--so-space-lg);
		}
	}
	/* The product: ruled, lifted and whole, at its own proportions until it outgrows the stage, then cropped from its
	   top-left corner. */
	:where(.hero__figure) :global(.hero__media) {
		display: block;
		width: 100%;
		height: auto;
		min-width: 0;
		/* A shape set on the stage is the picture's own. */
		aspect-ratio: inherit;
		max-height: 44rem;
		border: 1px solid var(--so-color-frame-edge, var(--so-color-border));
		border-radius: var(--so-radius-frame, var(--so-radius-lg));
		background: var(--so-color-surface);
		box-shadow: var(--so-shadow-frame, var(--so-shadow-md));
		object-fit: cover;
		object-position: left top;
	}
	/* The runtime's empty picture, kept quiet inside the frame: a mono label and no border of its own. */
	/* design-lint-allow selector-weight: restyles the runtime's own placeholder, which sets its box with one class */
	:where(.hero__figure) :global(.hero__media.so-img--placeholder) {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: var(--so-space-sm);
		aspect-ratio: 4 / 3;
		min-height: 0;
		background: var(--so-color-surface);
		color: var(--so-color-muted);
	}
	/* design-lint-allow selector-weight: the placeholder's label, the same rule as above */
	:where(.hero__figure) :global(.hero__media.so-img--placeholder)::after {
		content: 'Image';
		font-family: var(--so-font-mono, ui-monospace, monospace);
		font-size: var(--so-text-eyebrow-size);
		letter-spacing: var(--so-text-eyebrow-tracking);
		text-transform: uppercase;
	}

	/* Desktop: the site's twelve columns, the copy keeping its share, the frame taking the rest and the bleed. */
	@media (min-width: 1024px) {
		.hero__container {
			--hero-columns: max(2, var(--so-grid-columns));
			--hero-span: round(max(1, min(var(--hero-columns) - 1, var(--hero-columns) * var(--hero-split) / 12)), 1);
			--hero-line: calc(var(--hero-span) + 1);
			grid-template-columns: repeat(var(--hero-columns), minmax(0, 1fr));
			column-gap: var(--so-grid-gutter);
		}
		.hero:where(:not(.hero--bare)) {
			padding-block: 0;
		}
		.hero__container:where(:not(.hero--bare *)) {
			align-items: stretch;
			min-height: 46rem;
		}
		/* A dragged column can be narrower than the display size expects. Allow room for a whole word. */
		.hero__content:where(:not(.hero--layout-above *)) {
			container-type: inline-size;
		}
		.hero__heading:where(:not(.hero--layout-above *)) {
			font-size: clamp(calc(var(--so-text-h2-size) * 0.8), 13cqi, var(--so-text-display-size));
		}
		.hero__content {
			grid-row: 1;
			grid-column: 1 / var(--hero-line);
			align-self: center;
			padding-block: var(--so-space-2xl);
			padding-inline-end: var(--so-space-lg);
		}
		.hero__figure {
			--hero-inset: calc((var(--so-space-stage-inset, 2rem) + var(--so-space-xs)) * var(--hero-frame-inset) / 100);
			grid-row: 1;
			grid-column: var(--hero-line) / -1;
			/* The stage fills its side whatever shape is set on it: the shape is the picture's. */
			place-self: stretch;
			margin-inline: 0 calc(-1 * var(--hero-bleed));
			padding-block: var(--hero-inset);
			padding-inline: var(--hero-inset) var(--hero-bleed);
		}
		/* The picture first: the copy keeps its columns, at the end. */
		:where(.hero--layout-media-start) .hero__container {
			--hero-line: calc(var(--hero-columns) - var(--hero-span) + 1);
		}
		:where(.hero--layout-media-start) .hero__content {
			grid-column: var(--hero-line) / -1;
			padding-inline: var(--so-space-lg) 0;
		}
		:where(.hero--layout-media-start) .hero__figure {
			grid-column: 1 / var(--hero-line);
			margin-inline: calc(-1 * var(--hero-bleed)) 0;
			padding-inline: var(--hero-bleed) var(--hero-inset);
		}
		/* No picture in a published page: the copy takes two thirds of the row from the start, so a long heading keeps
		   a display measure instead of stacking in the picture's empty half. */
		.hero__content:where(.hero--bare *) {
			grid-column: 1 / span min(var(--hero-columns), 8);
			padding: 0;
		}
	}

	/* Phone: stacked, the frame held to the gutters, the actions at the full width. */
	@media (max-width: 767.98px) {
		/* Two buttons share a row where their words fit, else each takes one. */
		:where(.hero__actions) :global(.hero__action) {
			flex: 1 1 auto;
			padding-inline: var(--so-space-sm);
		}
		.hero__content {
			align-items: stretch;
		}
	}
	/* Phones: the copy sits close, so the product is on the first screen. */
	@media (max-width: 479.98px) {
		.hero {
			padding-block-start: var(--so-space-xl);
		}
		.hero__container {
			gap: var(--so-space-lg);
		}
		.hero__heading {
			margin-block-end: var(--so-space-xs);
		}
		.hero__lead {
			margin-block-end: var(--so-space-sm);
		}
	}

	/* A picture of its own for phones, shown whole at its own proportions in place of the wide one. */
	@media (max-width: 767.98px) {
		:where(.hero__figure) :global(.hero__media--wide) {
			display: none;
		}
		:where(.hero__figure) :global(.hero__media--phone) {
			height: auto;
			max-height: 52rem;
		}
	}
	@media (min-width: 768px) {
		:where(.hero__figure) :global(.hero__media--phone) {
			display: none;
		}
	}

	/* Above: the words centred over a sheet the width of the container, which stands on the opening's foot. No stage here:
	   the opening keeps its tone's own ground, so the only colour on it is what the picture marks. */
	.hero:where(.hero--layout-above) {
		padding-block: var(--so-space-2xl) 0;
	}
	.hero__container:where(.hero--layout-above *) {
		grid-template-columns: minmax(0, 1fr);
		gap: var(--so-space-xl);
		min-height: 0;
	}
	.hero__content:where(.hero--layout-above *) {
		grid-column: 1 / -1;
		grid-row: auto;
		padding: 0;
	}
	/* The way into the picture stands on its top edge. */
	.hero__container:where(.hero--layout-above *):where(:has(.hero__into)) {
		row-gap: var(--so-space-sm);
	}
	.hero__figure:where(.hero--layout-above *) {
		grid-column: 1 / -1;
		grid-row: auto;
		margin: 0;
		padding: 0;
		color: inherit;
		background: none;
	}
	:where(.hero--layout-above .hero__figure) :global(.hero__media) {
		max-height: 52rem;
		border-block-end: 0;
		border-end-start-radius: 0;
		border-end-end-radius: 0;
		box-shadow: none;
	}
	@media (min-width: 768px) {
		.hero__content:where(.hero--layout-above *) {
			flex-flow: row wrap;
			align-items: center;
			justify-content: center;
			gap: var(--so-space-sm) var(--so-space-xl);
			text-align: center;
		}
		.hero__heading:where(.hero--layout-above *) {
			flex: 1 0 100%;
			margin: 0;
			font-size: calc(var(--so-text-display-size) * 0.82);
		}
		.hero__eyebrow:where(.hero--layout-above *) {
			flex: 1 0 100%;
		}
		.hero__lead:where(.hero--layout-above *) {
			margin: 0;
			text-align: start;
		}
	}

	/* With no buttons beside it, the lead is centred like the heading it stands under. */
	.hero__lead:where(.hero--layout-above *):where(:last-child) {
		text-align: center;
	}
	/* With no copy the product uses the full measure, regardless of which side it started on. */
	.hero:where(.hero--picture:not(.hero--layout-above)) {
		padding-block: 0;
	}
	.hero__container:where(.hero--picture *) {
		min-height: 0;
	}
	.hero__figure:where(.hero--picture:not(.hero--layout-above) *) {
		grid-column: 1 / -1;
		margin-inline: calc(-1 * var(--hero-bleed));
		padding-inline: var(--hero-bleed);
	}

	/* No picture: the stage ends under the words, so it keeps a full section's room above and below them. */
	.hero:where(.hero--bare) {
		padding-block: var(--so-space-section);
	}
</style>
