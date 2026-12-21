<script>
	/**
	 * The campaign and its products share a single band. The split may carry a label on the
	 * photograph. On stage the words own the picture, and with tall bays the shelf owns it.
	 */
	import { has } from '../runtime/util.js';
	import SoImage from '../runtime/Image.svelte';
	import SoLink from '../runtime/Link.svelte';

	let {
		eyebrow = 'New in',
		heading = 'Work shirts and wool layers',
		headingLevel = 'h1',
		headingEntrance = 'none',
		lead = 'An overshirt in cotton twill, a fine merino crew and straight-leg trousers.',
		primaryLabel = '',
		primaryLink = null,
		secondaryLabel = '',
		secondaryLink = null,
		image = { src: null, alt: '' },
		phoneOrder = 'picture',
		wholePicture = false,
		fullShelf = false,
		mat = 'var(--so-color-surface-alt)',
		pictureLabel = '',
		pictureLink = null,
		variant_tone = 'muted',
		variant_layout = 'default',
		variant_height = 'default',
		slot_products = undefined,
		so_text,
		so_o = undefined,
		so_px = undefined,
		so_id = undefined,
		so_appear = undefined,
		so_stagger = undefined,
		so_eager = false,
		class: className = ''
	} = $props();

	const primary = $derived(has(primaryLabel) && has(primaryLink));
	const secondary = $derived(has(secondaryLabel) && has(secondaryLink));
	const hasActions = $derived(primary || secondary);
	// A second route is a text link. When it is the only route it takes the button's place.
	const secondaryAppearance = $derived(primary ? 'text' : 'primary');
	const ticket = $derived(has(image) && variant_layout !== 'stage' && variant_layout !== 'bays' && has(pictureLabel) && has(pictureLink));
	// What stands beside the copy from desktop up: the wall's shelf where it has one, else the picture.
	const shelfBeside = $derived(variant_layout === 'wall' && !!slot_products);
	const hasContent = $derived(has(eyebrow) || has(heading) || has(lead) || hasActions);
</script>

<section
	class={[
		'hero',
		'so-section',
		`hero--tone-${variant_tone}`,
		`hero--layout-${variant_layout}`,
		`hero--height-${variant_height}`,
		`hero--phone-${phoneOrder}`,
		fullShelf && hasContent && (variant_layout === 'default' || variant_layout === 'media-start') && 'hero--full-shelf',
		!has(image) && 'hero--no-picture',
		!hasContent && 'hero--no-copy',
		so_o?.root,
		className
	]}
	id={so_id} data-appear={so_appear} data-appear-stagger={so_stagger}
>
	<div class={['hero__inner', so_o?.container]}>
		{#if hasContent}
			<div class={['hero__content', so_o?.content]}>
				{#if has(eyebrow)}<p data-so-text={so_text?.('eyebrow')} class={['hero__eyebrow', so_o?.eyebrow]}>{eyebrow}</p>{/if}
				{#if has(heading)}
					<svelte:element
						data-so-text={so_text?.('heading')}
						this={headingLevel}
						class={['hero__heading', so_o?.heading]}
						data-appear={headingEntrance === 'words' ? 'words' : undefined}
					>{heading}</svelte:element>
				{/if}
				{#if has(lead)}<p data-so-text={so_text?.('lead')} class={['hero__lead', so_o?.lead]}>{lead}</p>{/if}
				{#if hasActions}
					<div class={['hero__actions', so_o?.actions]}>
						{#if primary}
							<SoLink data-so-text={so_text?.('primaryLabel')} link={primaryLink} appearance="primary" class={['hero__primary', so_o?.action]}>{primaryLabel}</SoLink>
						{/if}
						{#if secondary}
							<SoLink data-so-text={so_text?.('secondaryLabel')} link={secondaryLink} appearance={secondaryAppearance} class={['hero__secondary', so_o?.secondaryAction]}>{secondaryLabel}</SoLink>
						{/if}
					</div>
				{/if}
			</div>
		{/if}
		{#if slot_products}<div class={['hero__products', shelfBeside && so_o?.companionColumn, so_o?.products]}>{@render slot_products()}</div>{/if}
		<figure class={['hero__figure', shelfBeside ? so_o?.wallPicture : so_o?.companionColumn, so_o?.figure]} style:--hero-mat={wholePicture ? mat : undefined} style:--hero-fit={wholePicture ? 'contain' : undefined}>
			<SoImage {image} eager={so_eager} sizes="100vw" frame={so_px?.media} class={['hero__media', so_o?.media]} />
			{#if ticket}
				<figcaption class="hero__caption so-surface">
					<SoLink link={pictureLink} appearance="text" class={['hero__ticket', so_o?.ticket]} data-so-text={so_text?.('pictureLabel')}>{pictureLabel}</SoLink>
				</figcaption>
			{/if}
		</figure>
	</div>
</section>

<style>
	/* The panel's ground and ink, which the stage's fade is drawn in as well. */
	.hero {
		container: storefront / inline-size;
		overflow-wrap: anywhere;
		min-width: 0;
		--hero-ground: var(--so-color-background);
		padding: 0;
		/* A minimum height taller than the content centres it in the band; with none set, this does nothing. */
		align-content: center;
		background: var(--hero-ground);
		color: var(--so-color-text);
		/* A site whose campaigns stand in from the screen's edges: the band is cut to a panel on the page's ground. */
		/* A pixel past the foot, so a band that ends between two pixels shows no hairline there. */
		clip-path: inset(var(--so-space-campaign-inset, 0px) var(--so-space-campaign-inset, 0px) -1px);
	}
	.hero:where(.hero--tone-muted) {
		--hero-ground: var(--so-color-campaign, var(--so-color-surface-alt));
	}
	.hero:where(.hero--tone-inverse) {
		--hero-ground: var(--so-color-inverse);
		color: var(--so-color-on-inverse);
	}

	/* The Container part: the copy, the products and the picture, stacked on a phone with the picture first. Its split is
	   how many of twelve columns the copy takes beside the picture from desktop up: the owner drags it between the two. */
	.hero__inner {
		--hero-split: 5;
		--hero-wall-tablet-split: 5;
		--hero-edge: max(var(--so-container-gutter), calc((100cqi - var(--so-container-content)) / 2));
		position: relative;
		display: flex;
		flex-direction: column;
		/* A minimum height taller than what it holds leaves the room around it. */
		justify-content: center;
		gap: var(--so-space-md);
		width: 100%;
		margin-inline: auto;
	}

	/* The Copy part: as wide as its place, whatever the container aligns, until a maximum width narrows it. */
	/* Grid honours the minimum height of the picture link inside a preferred aspect ratio. */
	.hero__inner:where(:has(.hero__caption)) {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		align-items: start;
	}

	.hero__content {
		min-width: 0;
		display: flex;
		flex-direction: column;
		align-items: start;
		gap: var(--so-space-sm);
		width: 100%;
		padding-inline: var(--so-container-gutter);
		padding-block-end: var(--so-space-lg);
	}
	.hero__eyebrow {
		font-family: var(--so-text-eyebrow-family);
		font-size: var(--so-text-eyebrow-size);
		line-height: var(--so-text-eyebrow-line-height);
		font-weight: var(--so-text-eyebrow-weight);
		letter-spacing: var(--so-text-eyebrow-tracking);
		text-transform: var(--so-text-eyebrow-transform, none);
		color: var(--so-color-brand);
	}
	:where(.hero--tone-inverse) .hero__eyebrow {
		color: var(--so-color-accent);
	}
	.hero__heading {
		max-width: var(--so-container-headline, 13ch);
		font-family: var(--so-text-display-family);
		font-size: var(--so-text-display-size);
		line-height: var(--so-text-display-line-height);
		font-weight: var(--so-text-display-weight);
		letter-spacing: var(--so-text-display-tracking);
		text-transform: var(--so-text-display-transform, none);
		text-wrap: balance;
	}
	.hero__lead {
		max-width: 25em;
		font-family: var(--so-text-lead-family);
		font-size: var(--so-text-lead-size);
		line-height: var(--so-text-lead-line-height);
		font-weight: var(--so-text-lead-weight);
		letter-spacing: var(--so-text-lead-tracking);
		text-transform: var(--so-text-lead-transform, none);
		color: var(--so-color-muted);
		text-wrap: pretty;
	}
	/* On the campaign panel, whatever its colour, the words keep the ink's own hue. */
	:where(.hero--tone-muted) .hero__lead {
		color: color-mix(in srgb, currentColor 86%, transparent);
	}
	/* A story further down the page: a quieter voice than the opening's. */
	.hero__heading:where(.hero--height-story *) {
		max-width: 16ch;
		font-size: var(--so-text-h1-size);
		line-height: var(--so-text-h1-line-height);
		letter-spacing: var(--so-text-h1-tracking);
	}
	:where(.hero--tone-inverse) .hero__lead {
		color: color-mix(in srgb, var(--so-color-on-inverse) 84%, var(--so-color-inverse));
	}

	/* Stacked full width on a phone; from tablet up, a row. */
	.hero__actions {
		min-width: 0;
		max-width: 100%;
		display: flex;
		flex-direction: column;
		align-items: stretch;
		gap: var(--so-space-sm);
		width: 100%;
		margin-block-start: var(--so-space-sm);
	}
	:where(.hero__actions) :global(.hero__primary),
	:where(.hero__actions) :global(.hero__secondary) {
		width: 100%;
		max-width: 100%;
	}

	/* The Image container part: its width, height and aspect ratio are the picture's, which fills it and runs to the
	   screen's edge, square and flat. On stage, how far in it starts and how much of the ground's fade
	   lies over it are the owner's to set, 100 being as drawn. */
	.hero__figure {
		--hero-stage-inset: 100;
		--hero-stage-fade: 100;
		position: relative;
		min-width: 0;
		overflow: hidden;
		order: -1;
		width: 100%;
		max-width: 100%;
		aspect-ratio: 5 / 3;
		object-fit: var(--hero-fit, cover);
	}
	:where(.hero__figure) :global(.hero__media) {
		width: 100%;
		height: 100%;
		min-height: 0;
		aspect-ratio: inherit;
		object-fit: inherit;
		object-position: inherit;
	}
	:where(.hero__figure) :global(.hero__media:where(:not(.so-img--placeholder))) {
		background: var(--hero-mat, color-mix(in srgb, currentColor 4%, transparent));
	}
	/* Leave room for the picture link to wrap when the visitor enlarges the text. */
	.hero__figure:where(:has(.hero__caption)) {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		overflow: clip;
	}
	:where(.hero__figure:has(.hero__caption)) :global(.hero__media) {
		position: absolute;
		inset: 0;
	}
	.hero__caption {
		position: relative;
		align-self: end;
		justify-self: end;
		margin-inline-end: max(var(--so-space-sm), var(--so-space-campaign-inset, 0px));
		margin-block: var(--so-space-sm);
		max-width: min(22rem, calc(100% - 2 * var(--so-container-gutter)));
	}
	:where(.hero__caption) :global(.hero__ticket) {
		--so-btn-fg: var(--so-color-text);
		/* The arrow's room, and the ticket's inset past it. */
		--so-btn-arrow-room: calc(1.4em + var(--so-space-sm));
		max-width: 100%;
		min-height: 44px;
		padding: var(--so-space-sm);
		background: var(--so-color-background);
		color: var(--so-color-text);
		font-size: var(--so-text-small-size);
		line-height: var(--so-text-small-line-height);
		border-radius: var(--so-radius-md);
		text-align: start;
	}
	:where(.hero__caption) :global(.hero__ticket:where(:focus-visible)) {
		outline-color: currentColor;
		outline-offset: -4px;
	}
	/* The Products slot: what is placed there sits flush under the copy, on the panel's own ground. The rules below that
	   ask whether it holds anything pass over a component that draws nothing: the editor's Preview keeps its wrapper. */
	.hero__products {
		--shelf-end: 0px;
		--shelf-inset: 0px;
		min-width: 0;
	}
	/* Facts in the products' place, such as what is in each or how to care for it, start on the copy's own edges. In
	   the editor they stand one wrapper further in (the placement's own), and take the same edges there. */
	.hero__products:where(:has(> :global(.facts), > :global([data-so-node]) > :global(.facts))) {
		padding: 0 var(--so-container-gutter) var(--so-space-xl);
	}
	/* The wall opens with the copy: then the picture, then the products it belongs to. */
	.hero__content:where(.hero--layout-wall *) {
		padding-block: var(--so-space-xl) var(--so-space-sm);
	}
	.hero__figure:where(.hero--layout-wall *) {
		order: 0;
		aspect-ratio: 16 / 9;
	}
	.hero__products:where(.hero--layout-wall *) {
		order: 1;
		margin-block-start: calc(-1 * var(--so-space-md));
	}

	/* Over tall bays: the title runs across the band, and under it the products stand in their bays. The opening's own
	   picture is what shows in their place while the shop has none to show. */
	.hero__content:where(.hero--layout-bays *) {
		padding-block: var(--so-space-xl) var(--so-space-sm);
	}
	.hero__heading:where(.hero--layout-bays *) {
		max-width: none;
	}
	.hero__figure:where(.hero--layout-bays *) {
		order: 0;
		aspect-ratio: 5 / 4;
	}
	.hero__products:where(.hero--layout-bays *) {
		order: 1;
	}
	.hero__figure:where(.hero--layout-bays .hero__inner:has(:global([data-shop-bays] li)) *) {
		display: none;
	}

	@container storefront (min-width: 768px) {
		.hero__content:where(.hero--layout-bays *) {
			flex-flow: row wrap;
			align-items: center;
			justify-content: space-between;
			gap: var(--so-space-sm) var(--so-space-xl);
			/* A band cut in from the screen's top edge keeps its room over the title. */
			padding-block: calc(var(--so-space-opening, var(--so-space-lg)) + var(--so-space-campaign-inset, 0px)) var(--so-space-opening, var(--so-space-lg));
			padding-inline: var(--hero-edge);
		}
		:where(.hero__content:where(.hero--layout-bays *)) > :where(.hero__eyebrow, .hero__heading) {
			flex: 0 0 100%;
		}
		.hero__actions:where(.hero--layout-bays *) {
			width: auto;
			margin: 0;
		}
	}

	@container storefront (min-width: 768px) {
		.hero__actions {
			flex-direction: row;
			flex-wrap: wrap;
			align-items: center;
			column-gap: var(--so-space-lg);
		}
		:where(.hero__actions) :global(.hero__primary),
		:where(.hero__actions) :global(.hero__secondary) {
			width: fit-content;
		}
		/* A tablet stacks like a phone, picture first, in a wider crop. */
		.hero__figure {
			aspect-ratio: 2 / 1;
		}
	}

	/* On stage: one picture across the whole band, the copy on its start side over the section's own ground, which fades
	   out before the picture's subject. The ground stays near solid behind the words, so they read on any photograph. */
	@container storefront (min-width: 768px) {
		.hero__inner:where(.hero--layout-stage *) {
			min-height: 26rem;
			justify-content: center;
		}
		.hero__content:where(.hero--layout-stage *) {
			position: relative;
			z-index: 1;
			padding-block: var(--so-space-2xl);
			padding-inline: var(--hero-edge) var(--so-space-lg);
			box-sizing: content-box;
			width: min(44%, 40rem);
		}
		.hero__figure:where(.hero--layout-stage *) {
			position: absolute;
			inset: 0;
			aspect-ratio: auto;
			height: 100%;
		}
		/* In a band the picture starts a quarter in, so its subject keeps its size, out of the ground's solid side. */
		.hero__figure:where(.hero--layout-stage.hero--height-default:has(.hero__content) *) {
			inset-inline-start: calc(25% * var(--hero-stage-inset) / 100);
			width: calc(100% - 25% * var(--hero-stage-inset) / 100);
		}
		/* At a whole screen it stands a little in from the copy's edge and on the band's foot, with air over its subject. */
		.hero__figure:where(.hero--layout-stage.hero--height-screen:has(.hero__content) *) {
			inset-inline-start: auto;
			inset-inline-end: 0;
			width: calc(100% - 5.5% * var(--hero-stage-inset) / 100);
			justify-self: end;
		}
		.hero__figure:where(.hero--layout-stage:has(.hero__content) *)::after {
			--hero-fade: to right;
			content: '';
			position: absolute;
			inset: 0;
			background: linear-gradient(
				var(--hero-fade),
				var(--hero-ground) 0%,
				color-mix(in srgb, var(--hero-ground) 90%, transparent) 8%,
				color-mix(in srgb, var(--hero-ground) 90%, transparent) 46%,
				transparent 68%
			);
			opacity: calc(var(--hero-stage-fade) / 100);
			pointer-events: none;
		}
		.hero__figure:where(.hero--layout-stage.hero--height-default:has(.hero__content) *)::after {
			/* A reduced inset puts more of the photograph under the copy. Keep the ground behind it. */
			--hero-stop: clamp(20%, calc(49% - 0.16% * var(--hero-stage-inset)), 49%);
			background: linear-gradient(var(--hero-fade), var(--hero-ground), color-mix(in srgb, var(--hero-ground) 92%, transparent) var(--hero-stop), transparent calc(var(--hero-stop) + 22%));
		}
		.hero__figure:where(.hero--layout-stage:has(.hero__content) *):where(:dir(rtl))::after {
			--hero-fade: to left;
		}
		/* The products follow the copy here; from desktop they sit on the picture's foot. */
		.hero__products:where(.hero--layout-stage *) {
			position: relative;
			max-width: calc(100% - 2 * var(--hero-edge));
			z-index: 1;
			width: fit-content;
			margin-block: calc(-1 * var(--so-space-2xl)) var(--so-space-xl);
			margin-inline-start: var(--hero-edge);
		}
		/* Facts, such as how to look after what is shown, have no width of their own: they keep to the copy's column, under
		   the copy. They bring the section's ground with them, whichever it is set to, from the band's edge to its foot, so
		   they read on any photograph, and with the fade behind the copy turned off. */
		.hero__inner:where(.hero--layout-stage *):where(:has(.hero__products > :global(.facts), .hero__products > :global([data-so-node]) > :global(.facts))) {
			background-color: inherit;
		}
		.hero__products:where(.hero--layout-stage *):where(:has(> :global(.facts), > :global([data-so-node]) > :global(.facts))) {
			box-sizing: content-box;
			width: min(44%, 40rem);
			max-width: none;
			margin-block: auto 0;
			margin-inline-start: 0;
			padding-block: var(--so-space-lg);
			padding-inline: var(--hero-edge) var(--so-space-lg);
			background: linear-gradient(var(--hero-ground), var(--hero-ground));
			background-color: inherit;
		}
		/* The section's colour over its tone's: one the owner makes see-through is still solid here. */
		.hero__products:where(.hero--layout-stage *):where(:has(> :global(.facts), > :global([data-so-node]) > :global(.facts)))::before {
			content: '';
			position: absolute;
			inset: 0;
			z-index: -1;
			background-color: inherit;
		}
	}

	/* A tablet's copy takes more of the band, so the ground holds further across before it gives way to the picture. */
	@container storefront (min-width: 768px) and (max-width: 1023.98px) {
		.hero__content:where(.hero--layout-stage *),
		.hero__products:where(.hero--layout-stage *):where(:has(> :global(.facts), > :global([data-so-node]) > :global(.facts))) {
			width: 39%;
		}
		.hero__heading:where(.hero--layout-stage *) {
			font-size: calc(var(--so-text-h1-size) * 0.9);
		}
	}

	/* From desktop the copy and the picture share the width across whole columns, the copy's share of twelve scaled to the
	   site's column count and rounded once: the picture fills the band's height to the screen's edge. */
	@container storefront (min-width: 1024px) {
		/* A campaign band: never so tall that a six-product shelf placed under it leaves the first screen. */
		.hero__inner {
			--hero-columns: max(2, var(--so-grid-columns));
			--hero-span: round(max(1, min(var(--hero-columns) - 1, var(--hero-columns) * var(--hero-split) / 12)), 1);
			--hero-line: calc(var(--hero-span) + 1);
			display: grid;
			grid-template-columns: repeat(var(--hero-columns), minmax(0, 1fr));
			grid-template-rows: minmax(0, 1fr);
			align-items: center;
			gap: 0;
			min-height: var(--band-height);
			--band-height: clamp(24rem, min(31.6cqi, calc(100svh - 8.4rem - 20.84cqi)), 44rem);
		}
		.hero__inner:where(.hero--height-screen *) {
			--band-height: clamp(32rem, min(57.4cqi, calc(100svh - 4.0625rem)), 60rem);
		}
		.hero__inner:where(.hero--height-story *) {
			--band-height: clamp(28rem, 41cqi, 38rem);
		}
		.hero__content {
			grid-row: 1;
			grid-column: 1 / var(--hero-line);
			padding-block: var(--so-space-xl);
			padding-inline: var(--hero-edge) var(--so-space-xl);
		}
		.hero__figure {
			order: 0;
			grid-row: 1 / -1;
			grid-column: var(--hero-line) / -1;
			align-self: stretch;
			aspect-ratio: auto;
			height: 100%;
			/* The picture's own proportions never size the band: it fills whatever height the band and the copy give it. */
			contain: size;
		}
		.hero__figure:where(:only-child) {
			grid-column: 1 / -1;
		}
		.hero__inner:where(.hero--layout-media-start *) {
			--hero-line: calc(var(--hero-columns) - var(--hero-span) + 1);
		}
		.hero__content:where(.hero--layout-media-start *) {
			grid-column: var(--hero-line) / -1;
			padding-inline: var(--so-space-2xl) var(--hero-edge);
		}
		.hero__figure:where(.hero--layout-media-start *) {
			grid-column: 1 / var(--hero-line);
		}
		/* Over a shelf the copy starts where the first product's name does. */
		.hero__content:where(.hero--layout-media-start .hero__inner:has(.hero__products > :global(:not([data-so-node]:empty))) *) {
			padding-inline-start: var(--so-container-gutter);
		}

		/* Products beside the picture: the copy above them, the shelf on the band's foot, the picture as tall as both. */
		.hero__inner:where(:has(.hero__products > :global(:not([data-so-node]:empty)))) {
			grid-template-rows: minmax(0, 1fr) auto;
		}
		.hero__figure:where(.hero__inner:has(.hero__products > :global(:not([data-so-node]:empty))) *) {
			grid-row: 1 / 3;
		}
		.hero__products {
			grid-row: 2;
			grid-column: 1 / var(--hero-line);
		}
		.hero__products:where(.hero--layout-media-start *) {
			grid-column: var(--hero-line) / -1;
		}

		/* On a full-width shelf the band keeps its height independently of the products. */
		:where(.hero--full-shelf:not(.hero--no-picture)) .hero__figure {
			grid-row: 1;
			min-height: var(--band-height);
		}
		:where(.hero--full-shelf) .hero__products {
			grid-column: 1 / -1;
		}

		/* The wall: the shelf takes the far columns and the band's whole height, two rows deep; the copy and the picture
		   share the near ones, parted where the shelf's second row starts. With no products the picture takes their place. */
		.hero__inner:where(.hero--layout-wall *):where(:has(.hero__products > :global(:not([data-so-node]:empty)))) {
			grid-template-rows: repeat(2, minmax(0, 1fr));
		}
		.hero__products:where(.hero--layout-wall *) {
			/* A shade shorter than 4:5, so two rows with their names and prices end with the first screen. */
			--shelf-picture: 5 / 6;
			grid-row: 1 / -1;
			grid-column: var(--hero-line) / -1;
			display: grid;
			align-self: stretch;
			margin: 0;
		}
		.hero__content:where(.hero--layout-wall *) {
			padding-block: var(--so-space-lg);
		}
		.hero__figure:where(.hero--layout-wall .hero__inner:has(.hero__products > :global(:not([data-so-node]:empty))) *) {
			grid-row: 2;
			grid-column: 1 / var(--hero-line);
		}

		/* The products on stage keep a row of their own at the picture's foot, however far the copy above it runs. */
		.hero__products:where(.hero--layout-stage *) {
			grid-column: 1 / -1;
			margin-block: 0 var(--so-space-2xl);
		}
		.hero__products:where(.hero--layout-stage *):where(:has(> :global(.facts), > :global([data-so-node]) > :global(.facts))) {
			margin-block: 0;
		}
		.hero__inner:where(.hero--layout-bays *) {
			grid-template-columns: minmax(0, 1fr);
			grid-template-rows: auto auto;
			align-items: start;
			min-height: 0;
		}
		.hero__content:where(.hero--layout-bays *) {
			grid-column: 1;
			/* A band cut in from the screen's top edge keeps its room over the title. */
			padding-block: calc(var(--so-space-opening, var(--so-space-lg)) + var(--so-space-campaign-inset, 0px)) var(--so-space-opening, var(--so-space-lg));
			padding-inline: var(--hero-edge);
		}
		.hero__figure:where(.hero--layout-bays *) {
			grid-row: 2;
			grid-column: 1;
			aspect-ratio: 21 / 9;
			height: auto;
		}
		.hero__products:where(.hero--layout-bays *) {
			grid-row: 3;
			grid-column: 1;
		}

		/* On stage: the copy and the picture in the same cell. */
		.hero__inner:where(.hero--layout-stage *):where(:not(:has(.hero__products > :global(:not([data-so-node]:empty))))) {
			grid-template-rows: minmax(0, 1fr);
		}
		.hero__content:where(.hero--layout-stage *) {
			grid-column: 1 / -1;
		}
		.hero__content:where(.hero--layout-stage.hero--height-screen *) {
			align-self: start;
			padding-block-start: clamp(3rem, 6cqi, 6rem);
		}
		.hero__figure:where(.hero--layout-stage *) {
			grid-column: 1 / -1;
		}
	}

	/* A whole first screen with products keeps its halves on a tablet: the copy over the products, the picture beside both. */
	@container storefront (min-width: 768px) and (max-width: 1023.98px) {
		.hero__inner:where(:is(.hero--layout-default, .hero--layout-media-start).hero--height-screen *):where(:has(.hero__products > :global(:not([data-so-node]:empty)))) {
			/* Six columns the owner's split falls on, the two in the middle narrower: five and six twelfths are both half the
			   screen, and each column has a width, so the divider has lines to stand on. */
			--hero-take: round(6 * var(--hero-split) / 12, 1);
			--hero-line: calc(var(--hero-take) + 1);
			display: grid;
			grid-template-columns: repeat(2, minmax(0, 2fr)) repeat(2, minmax(0, 1fr)) repeat(2, minmax(0, 2fr));
			grid-template-rows: minmax(0, 1fr) auto;
			align-items: center;
			gap: 0;
			min-height: 38rem;
		}
		.hero__content:where(:is(.hero--layout-default, .hero--layout-media-start).hero--height-screen .hero__inner:has(.hero__products > :global(:not([data-so-node]:empty))) *) {
			grid-column: 1 / var(--hero-line);
			padding-block: var(--so-space-xl);
			padding-inline: var(--hero-edge) var(--so-space-lg);
		}
		.hero__products:where(.hero--layout-default.hero--height-screen *) {
			grid-column: 1 / var(--hero-line);
		}
		.hero__figure:where(:is(.hero--layout-default, .hero--layout-media-start).hero--height-screen .hero__inner:has(.hero__products > :global(:not([data-so-node]:empty))) *) {
			order: 0;
			grid-row: 1 / 3;
			grid-column: var(--hero-line) / -1;
			align-self: stretch;
			aspect-ratio: auto;
			height: 100%;
			contain: size;
		}
		/* Picture first: the halves change places. */
		.hero__inner:where(.hero--layout-media-start.hero--height-screen *):where(:has(.hero__products > :global(:not([data-so-node]:empty)))) {
			--hero-line: calc(7 - var(--hero-take));
		}
		.hero__figure:where(.hero--layout-media-start.hero--height-screen .hero__inner:has(.hero__products > :global(:not([data-so-node]:empty))) *) {
			grid-column: 1 / var(--hero-line);
		}
		.hero__content:where(.hero--layout-media-start.hero--height-screen .hero__inner:has(.hero__products > :global(:not([data-so-node]:empty))) *),
		.hero__products:where(.hero--layout-media-start.hero--height-screen *) {
			grid-column: var(--hero-line) / -1;
		}

		/* The wall on a tablet: the copy and the picture share a row, the shelf runs the full width under both. */
		.hero__inner:where(.hero--layout-wall *):where(:has(.hero__content):has(.hero__products > :global(:not([data-so-node]:empty)))) {
			display: grid;
			/* Twelve columns for the owner's split, drawn so that the five the copy starts with are half the screen. */
			--hero-line: calc(var(--hero-wall-tablet-split) + 1);
			grid-template-columns: repeat(5, minmax(0, 7fr)) repeat(7, minmax(0, 5fr));
			grid-template-rows: minmax(21rem, auto) auto;
			gap: 0;
		}
		.hero__content:where(.hero--layout-wall .hero__inner:has(.hero__products > :global(:not([data-so-node]:empty))) *) {
			grid-column: 1 / var(--hero-line);
		}
		.hero__content:where(.hero--layout-wall *) {
			align-self: center;
			padding-block: var(--so-space-xl);
			padding-inline: var(--hero-edge) var(--so-space-lg);
		}
		.hero__figure:where(.hero--layout-wall .hero__inner:has(.hero__content):has(.hero__products > :global(:not([data-so-node]:empty))) *) {
			grid-column: var(--hero-line) / -1;
			align-self: stretch;
			aspect-ratio: auto;
			height: 100%;
			contain: size;
		}
		.hero__products:where(.hero--layout-wall *) {
			grid-column: 1 / -1;
			margin: 0;
		}
	}

	/* The mobile order affects only the picture. Keep the introduction before the merchandise. */
	@container storefront (max-width: 767.98px) {
		:where(.hero--phone-picture) .hero__figure {
			order: -1;
		}
		:where(.hero--phone-title, .hero--phone-products) .hero__content {
			padding-block: var(--so-space-xl) var(--so-space-sm);
		}
		:where(.hero--phone-title) .hero__figure {
			order: 0;
		}
		:where(.hero--phone-title) .hero__products {
			order: 1;
		}
		:where(.hero--phone-products) .hero__figure {
			order: 2;
		}
		:where(.hero--phone-products.hero--layout-wall .hero__inner:has(.hero__products > :global(:not([data-so-node]:empty)))) .hero__figure {
			margin-block-start: calc(-1 * var(--so-space-md));
		}
	}
	/* A product wall made of instructions has no second row of merchandise. */
	@container storefront (min-width: 1024px) {
		:where(.hero--layout-wall) .hero__products:where(:has(> :global(.facts), > :global([data-so-node]) > :global(.facts))) {
			align-content: center;
			padding-block: var(--so-space-xl);
		}
		:where(.hero--layout-wall) .hero__inner:where(:has(.hero__products > :global(.facts), .hero__products > :global([data-so-node]) > :global(.facts))) {
			grid-template-rows: auto minmax(14rem, 1fr);
		}
	}

	:global(:where(html:not([data-so-editing]))) .hero__products:where(:not(:has(> :global(:not([data-so-node]:empty))))) {
		display: none;
	}
	/* With the words gone, a wall uses the full height on both sides. A picture
	   without merchandise stands alone at the width of the page. */
	@container storefront (min-width: 1024px) {
		:where(.hero--no-copy:is(.hero--layout-wall, .hero--layout-default, .hero--layout-media-start)) .hero__inner {
			grid-template-rows: minmax(0, 1fr);
		}
		:where(.hero--no-copy:is(.hero--layout-wall, .hero--layout-default, .hero--layout-media-start)) .hero__figure,
		:where(.hero--no-copy:is(.hero--layout-wall, .hero--layout-default, .hero--layout-media-start)) .hero__products {
			grid-row: 1;
		}
	}
	@container storefront (min-width: 48rem) {
		:where(.hero--no-copy) .hero__inner:where(:not(:has(.hero__products > :global(:not([data-so-node]:empty))))) {
			display: grid;
			grid-template-columns: minmax(0, 1fr);
			grid-template-rows: auto;
		}
		:where(.hero--no-copy .hero__inner:not(:has(.hero__products > :global(:not([data-so-node]:empty))))) .hero__figure {
			grid-column: 1 / -1;
			grid-row: 1;
		}
	}
	/* No picture yet: in the editor the frame stays, to be filled; on the published site the band is the copy alone, with
	   a section's room above it. With neither copy, products nor a picture there is nothing to show. */
	:global(:where(html:not([data-so-editing]))) :where(.hero--no-picture) .hero__figure {
		display: none;
	}
	:global(:where(html:not([data-so-editing]))) :where(.hero--no-picture) .hero__content {
		grid-column: 1 / -1;
		padding-block: var(--so-space-section);
		padding-inline: var(--hero-edge);
		width: 100%;
		box-sizing: border-box;
	}
	/* The words start on the page's own edge whichever side the picture was to stand, and any products follow at full
	   width, so no half of the band is left empty. */
	:global(:where(html:not([data-so-editing]))) :where(.hero--no-picture) .hero__inner {
		display: flex;
		flex-direction: column;
		align-items: stretch;
		justify-content: center;
		gap: 0;
		min-height: 0;
	}
	:global(:where(html:not([data-so-editing]))) :where(.hero--no-picture) .hero__products {
		width: 100%;
		max-width: 100%;
		margin: 0;
	}
	/* Facts keep the copy's edges here too, however Stage set them beside a picture. */
	:global(:where(html:not([data-so-editing]))) :where(.hero--no-picture) .hero__products:where(:has(> :global(.facts), > :global([data-so-node]) > :global(.facts))) {
		box-sizing: border-box;
		max-width: 56rem;
		padding-inline: var(--so-container-gutter);
	}
	:global(:where(html:not([data-so-editing]))) :where(.hero--no-picture .hero__inner:has(.hero__products > :global(:not([data-so-node]:empty)))) .hero__content {
		padding-block: var(--so-space-xl) var(--so-space-lg);
	}
	/* The wall keeps its two sides from desktop: the words beside the products, over both rows. */
	@container storefront (min-width: 1024px) {
		:global(:where(html:not([data-so-editing]))) :where(.hero--no-picture.hero--layout-wall:not(.hero--no-copy)) .hero__inner:where(:has(.hero__products > :global(:not([data-so-node]:empty)))) {
			display: grid;
		}
		:global(:where(html:not([data-so-editing]))) :where(.hero--no-picture.hero--layout-wall:not(.hero--no-copy) .hero__inner:has(.hero__products > :global(:not([data-so-node]:empty)))) .hero__content {
			grid-row: 1 / -1;
			grid-column: 1 / var(--hero-line);
		}
	}
	:global(:where(html:not([data-so-editing]))) .hero:where(.hero--no-picture:not(:has(.hero__content, .hero__products > :global(:not([data-so-node]:empty))))) {
		display: none;
	}
</style>
