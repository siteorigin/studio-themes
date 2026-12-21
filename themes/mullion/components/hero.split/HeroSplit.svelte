<script>
	/**
	 * Split hero, Mullion's opener: the picture is the page. One large plate takes nine of twelve columns, and the
	 * words hang in the three beside it like a wall label: the title level with the picture's top edge, the statement
	 * and the actions standing on its bottom edge, the caption starting at the picture's own start edge. The copy can
	 * take more columns (its split), and stand at the end with Picture first.
	 *
	 * A second picture hangs beside the first as a pair: the first keeps the larger share, the second stands on the
	 * same line, smaller, with its own caption, its work's title a link of its own. An upright picture or a panorama alone keeps its own shape. On a mat,
	 * the work is shown whole in the middle of a field of the theme's mat colour, uncropped.
	 *
	 * Edge to edge, the plate leaves the page's margin on its own side and starts right under the header, the caption
	 * keeping the margin, and the title takes the display size.
	 *
	 * Centred on the wall hangs one work in the middle of the page at its own proportions, the title to its left and its
	 * label to its right, as a gallery hangs a single print; with a mat it wears a narrow one, like a framed sheet.
	 *
	 * Cut into the picture, one photograph takes the whole window under the header, and the words stand in a small piece
	 * of the page cut out of its bottom corner: the title and the action there, the caption and the statement under it.
	 *
	 * On a phone the picture opens the page edge to edge, its caption under it, and the copy follows; with a pair the
	 * title stands beside the second picture, which keeps to the end edge. An empty frame holds its place in the editor so the owner can drop a picture in. In Preview and on
	 * the published site the words alone open the page across the grid.
	 */
	import { has } from '../runtime/util.js';
	import SoImage from '../runtime/Image.svelte';
	import SoLink from '../runtime/Link.svelte';

	let {
		eyebrow = 'Recent project',
		heading = 'Corner House, a family home opened to its garden',
		headingLevel = 'h1',
		headingEntrance = 'none',
		lead = 'A brick terrace with a timber garden room added to the south.',
		primaryLabel = '',
		primaryLink = null,
		secondaryLabel = '',
		secondaryLink = null,
		image = { src: null, alt: '' },
		captionTitle = '',
		captionLink = null,
		caption = 'Corner House, garden elevation.',
		detail = { src: null, alt: '' },
		detailTitle = '',
		detailLink = null,
		detailCaption = '',
		variant_tone = 'default',
		variant_layout = 'default',
		variant_mat = 'none',
		variant_width = 'content',
		so_text,
		so_o = undefined,
		so_px = undefined,
		so_id = undefined,
		so_appear = undefined,
		so_stagger = undefined,
		so_eager = false,
		so_editing,
		class: className = ''
	} = $props();

	/**
	 * A picture cut to a slot is drawn larger than the slot: a panorama in a square one, three times as wide. So the
	 * width asked for is the whole picture's as it is drawn, from its own shape and the slot's (width over height).
	 */
	const cropped = (image, slot, sizes) => {
		const over = Number(image?.width) / Number(image?.height) / slot;
		return over > 1 ? sizes.replace(/^auto, /, '').replace(/[\d.]+(?=(?:px|vw|rem)(?:,|$))/g, (length) => String(Math.round(Number(length) * over))) : sizes;
	};

	const hasPlate = $derived(has(image) || so_editing === true);
	// A picture's width over its height. An upright one, or a panorama wider than 9:5, keeps its own shape rather than
	// being cut to the landscape slot (or shrunk inside it, when the placement shows it whole).
	const own = $derived(Number(image?.width) > 0 && Number(image?.height) > 0 ? Number(image.width) / Number(image.height) : undefined);
	const matted = $derived(variant_mat === 'mat');
	const wall = $derived(variant_layout === 'wall');
	const cover = $derived(variant_layout === 'cover');
	const paired = $derived(!wall && !cover && has(image) && has(detail));
	const upright = $derived(!wall && !cover && !matted && !paired && own !== undefined && own < 1);
	const panorama = $derived(!wall && !cover && !matted && !paired && own !== undefined && own > 1.8);

	// What the plate needs to know about the width its picture is drawn at: the slot's, and more where the slot cuts it.
	// Cut into the picture, the slot is nearly as tall as the window, so a wide window's picture follows its height.
	const sizes = $derived(
		cover
			? `(min-width: 768px) max(100vw, ${Math.round((own ?? 1.5) * 90)}vh), ${cropped(image, 4 / 5, '100vw')}`
			: paired
				? `${cropped(image, 4 / 5, '(min-width: 1024px) 560px, (min-width: 768px) 56vw')}, ${cropped(image, 1, '100vw')}`
				: wall || matted || upright
					? '(min-width: 1320px) 983px, (min-width: 1024px) 75vw, 100vw'
					: panorama
						? `(min-width: 1320px) 983px, (min-width: 1024px) 75vw, (min-width: 768px) 100vw, ${cropped(image, 3 / 2, '100vw')}`
						: `${cropped(image, 7 / 5, '(min-width: 1320px) 983px, (min-width: 1024px) 75vw, (min-width: 768px) 100vw')}, ${cropped(image, 5 / 4, '100vw')}`
	);

	const hasActions = $derived(has(primaryLabel) || has(secondaryLabel));
	const hasContent = $derived(has(eyebrow) || has(heading) || has(lead) || hasActions);
</script>

<section
	class={[
		'hero',
		'so-section',
		`hero--tone-${variant_tone}`,
		`hero--layout-${variant_layout}`,
		`hero--mat-${variant_mat}`,
		`hero--width-${variant_width}`,
		so_o?.root,
		className
	]}
	id={so_id} data-appear={so_appear} data-appear-stagger={so_stagger}
>
	<div class={['hero__measure', so_o?.measure]}>
		<div class={['hero__container', so_o?.container]}>
			{#if hasContent}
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
							{#if has(primaryLabel)}
								<SoLink data-so-text={so_text?.('primaryLabel')} link={primaryLink} appearance="primary" class={['hero__action', so_o?.action]}>{primaryLabel}</SoLink>
							{/if}
							{#if has(secondaryLabel)}
								<SoLink data-so-text={so_text?.('secondaryLabel')} link={secondaryLink} appearance="text" class={['hero__action', so_o?.secondaryAction]}>{secondaryLabel}</SoLink>
							{/if}
						</div>
					{/if}
				</div>
			{/if}
			{#if hasPlate}
				<div class={['hero__plate', upright && 'hero__plate--upright', panorama && 'hero__plate--panorama', paired && 'hero__plate--pair', so_o?.plate]} style:--hero-own={wall || upright || panorama ? own : undefined}>
					<figure class="hero__print">
						<div class={['hero__figure', so_o?.figure]}>
							<!-- Nine of twelve columns from desktop up at the default split. On phones it runs edge to edge. -->
							<SoImage {image} eager={so_eager} {sizes} frame={so_px?.media} class={['hero__media', so_o?.media]} />
						</div>
						{#if has(image) && (has(captionTitle) || has(caption))}
							<figcaption class={['hero__caption', so_o?.label]}>
								{#if has(captionTitle)}<SoLink data-so-text={so_text?.('captionTitle')} link={captionLink} appearance="plain" class={['hero__work', so_o?.captionTitle]}>{captionTitle}</SoLink>{/if}
								{#if has(caption)}<span data-so-text={so_text?.('caption')} class={['hero__note', so_o?.caption]}>{caption}</span>{/if}
							</figcaption>
						{/if}
					</figure>
					{#if paired}
						<figure class="hero__print">
							<div class={['hero__figure', 'hero__figure--detail', so_o?.detailFigure]}>
								<SoImage image={detail} eager={so_eager} sizes={`${cropped(detail, 5 / 6, '(min-width: 1024px) 440px, (min-width: 768px) 42vw')}, ${cropped(detail, 5 / 6, '50vw')}`} class={['hero__media', so_o?.detailMedia]} />
							</div>
							{#if has(detailTitle) || has(detailCaption)}
								<figcaption class={['hero__caption', 'hero__caption--detail', so_o?.detailLabel]}>
									{#if has(detailTitle)}<SoLink data-so-text={so_text?.('detailTitle')} link={detailLink} appearance="plain" class={['hero__work', so_o?.detailTitle]}>{detailTitle}</SoLink>{/if}
									{#if has(detailCaption)}<span data-so-text={so_text?.('detailCaption')} class={['hero__detail-note', so_o?.detailCaption]}>{detailCaption}</span>{/if}
								</figcaption>
							{/if}
						</figure>
					{/if}
				</div>
			{/if}
		</div>
	</div>
</section>

<style>
	.hero {
		container: opening / inline-size;
		--hero-rule: color-mix(in srgb, currentColor 20%, transparent);
		--hero-muted: var(--so-color-muted);
		padding-block: var(--so-space-section);
		padding-inline: var(--so-container-gutter);
		/* A minimum height taller than the content centres it in the band; with none set, this does nothing. */
		align-content: center;
		background: var(--so-color-background);
		color: var(--so-color-text);
	}
	.hero:where(.hero--tone-muted) {
		background: var(--so-color-surface-alt);
	}
	.hero:where(.hero--tone-inverse) {
		--hero-muted: color-mix(in srgb, var(--so-color-on-inverse) 72%, var(--so-color-inverse));
		background: var(--so-color-inverse);
		color: var(--so-color-on-inverse);
	}

	/* The Container part, a column on a phone: the picture first, then the copy. From desktop up it is the site grid. Its
	   split is how many of twelve columns the copy takes beside the picture. */
	.hero__measure {
		width: 100%;
		max-width: var(--so-container-content);
		margin-inline: auto;
	}

	/* A width chosen in the inspector can be narrower than the site grid. Edge-to-edge pictures
	   and covers measure the outer section so they still reach the edge on a wide window. */
	:where(.hero:not(.hero--layout-cover, .hero--width-full), .hero--layout-wall) .hero__measure {
		container: opening / inline-size;
	}
	.hero__container {
		--hero-split: 3;
		--hero-cover-panel: 26;
		display: flex;
		flex-direction: column;
		gap: var(--so-space-xl);
	}
	.hero__content {
		display: flex;
		flex-direction: column;
		align-items: start;
		gap: var(--so-space-xs);
		order: 1;
		min-width: 0;
	}
	.hero__eyebrow {
		font-family: var(--so-text-eyebrow-family);
		font-size: var(--so-text-eyebrow-size);
		line-height: var(--so-text-eyebrow-line-height);
		font-weight: var(--so-text-eyebrow-weight);
		letter-spacing: var(--so-text-eyebrow-tracking);
		text-transform: var(--so-text-eyebrow-transform, none);
		color: var(--hero-muted);
	}
	.hero__heading {
		text-wrap: balance;
		max-width: 16em;
		font-family: var(--so-text-h1-family);
		font-size: var(--so-text-h1-size);
		line-height: var(--so-text-h1-line-height);
		font-weight: var(--so-text-h1-weight);
		letter-spacing: var(--so-text-h1-tracking);
		text-transform: var(--so-text-h1-transform, none);
	}
	.hero__lead {
		max-width: 30em;
		font-family: var(--so-text-body-family);
		font-size: var(--so-text-body-size);
		line-height: var(--so-text-body-line-height);
		font-weight: var(--so-text-body-weight);
		letter-spacing: var(--so-text-body-tracking);
		color: var(--hero-muted);
	}
	.hero__actions {
		min-width: 0;
		max-width: 100%;
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--so-space-xs) var(--so-space-lg);
		margin-block-start: var(--so-space-md);
	}

	/* A text link keeps a 44px target without drawing a taller line. */
	:where(.hero__actions) :global(.hero__action:where(.so-btn--text)) {
		padding-block: calc((44px - 1em * var(--so-text-button-line-height)) / 2);
	}

	/* The Picture and caption part. Two pictures share nine parts, the first taking five of them; on a phone the second
	   stands in by a share of the page. On the wall the picture takes ten of thirteen parts, its label the rest. */
	.hero__plate {
		--hero-pair-share: 5;
		--hero-detail-inset: 54;
		--hero-wall-share: 10;
		order: 0;
		min-width: 0;
	}
	/* Give each picture its own caption while both figures take their alignment from the same grid. */
	.hero__print {
		display: contents;
	}
	/* The Image container part: the slot the picture fills, a fixed shape so nothing shifts as it loads. */
	.hero__figure {
		width: 100%;
		aspect-ratio: 7 / 5;
		object-fit: cover;
		object-position: 50% 30%;
		background: var(--so-color-surface-alt);
		border-radius: var(--so-radius-picture, var(--so-radius-sm));
	}
	:where(.hero__figure) :global(.hero__media) {
		width: 100%;
		height: 100%;
		min-height: 0;
		aspect-ratio: inherit;
		object-fit: inherit;
		object-position: inherit;
		border-radius: inherit;
	}
	/* An upright picture keeps its own shape, held to the screen's height; a panorama keeps its shape too, across the
	   column. */
	:where(.hero__plate--upright) .hero__figure,
	:where(.hero__plate--upright) .hero__caption {
		max-width: calc(min(80vh, 52rem) * var(--hero-own, 1));
	}
	:where(.hero__plate--upright, .hero__plate--panorama) .hero__figure {
		aspect-ratio: var(--hero-own, 3 / 2);
	}
	:where(.hero--mat-mat) .hero__figure {
		--so-space-mount: 0px;
	}
	/* On a mat: the work whole, in the middle of the mat, with the same generous margin on its tightest sides. */
	:where(.hero--mat-mat) .hero__figure {
		padding: clamp(1.75rem, 5vw, var(--so-space-mat, 4rem));
		background: var(--so-color-mat, var(--so-color-surface-alt));
		object-fit: contain;
		object-position: 50% 50%;
	}
	:where(.hero--mat-mat .hero__figure) :global(.hero__media) {
		aspect-ratio: auto;
		border-radius: 0;
	}
	/* Where the owner has not chosen a picture, the plate stays a quiet hairline field of the same shape. */
	:where(.hero__figure) :global(.so-img--placeholder) {
		border-color: var(--hero-rule);
		color: var(--hero-muted);
	}
	/* The label: the work's name in the page's ink, a link when it leads somewhere, then what it is in the quiet one. */
	.hero__caption {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 0 var(--so-space-md);
		margin-block-start: var(--so-space-xs);
		font-family: var(--so-text-small-family);
		font-size: var(--so-text-small-size);
		line-height: var(--so-text-small-line-height);
		font-weight: var(--so-text-small-weight);
		letter-spacing: var(--so-text-small-tracking);
		color: var(--hero-muted);
	}
	:where(.hero__caption) :global(.hero__work) {
		font-size: 1.0714em;
		font-weight: var(--so-text-button-weight);
		color: var(--so-surface-ink, var(--so-color-text));
	}
	:where(.hero--tone-inverse .hero__caption) :global(.hero__work) {
		color: var(--so-color-on-inverse);
	}
	/* The arrow stays with the work's name even if the name wraps: a box of its own after the last word,
	   so the hover underline stays on the words. It counts no width, and draws in the room the link keeps
	   at its end. */
	:where(.hero__caption) :global(.hero__work:where(a)) {
		display: inline-block;
		align-content: center;
		min-width: min(100%, 44px);
		min-height: 44px;
		max-width: 100%;
		padding-inline-end: calc(var(--so-space-xs) + 1em);
	}
	:where(.hero__caption) :global(.hero__work:where(a))::after {
		content: '→';
		content: '→' / '';
		display: inline-block;
		contain: inline-size;
		white-space: nowrap;
		text-indent: var(--so-space-xs);
	}
	:where(.hero__caption) :global(.hero__work:where(a:dir(rtl)))::after {
		content: '←';
		content: '←' / '';
	}
	@media (hover: hover) {
		:where(.hero__caption) :global(.hero__work:where(a:hover)) {
			text-decoration: underline;
			text-decoration-thickness: 1px;
			text-underline-offset: 0.25em;
		}
	}
	.hero__caption:where(:has(:global(a.hero__work))) {
		margin-block-start: 0;
	}
	.hero__note {
		max-width: 40em;
		white-space: pre-line;
	}

	/* A pair: two unequal uprights standing on one line, each over its own caption. */
	.hero__plate:where(.hero__plate--pair) {
		display: grid;
		--hero-pair-gap: var(--so-space-picture, var(--so-grid-gutter));
		grid-template-columns: calc((100% - var(--hero-pair-gap)) * var(--hero-pair-share) / 9) minmax(0, 1fr);
		column-gap: var(--hero-pair-gap);
		align-items: end;
	}
	:where(.hero__plate--pair) .hero__figure {
		grid-row: 1;
		aspect-ratio: 4 / 5;
	}
	:where(.hero__plate--pair) .hero__figure--detail {
		aspect-ratio: 5 / 6;
	}
	:where(.hero__plate--pair) .hero__caption {
		grid-row: 2;
		align-self: start;
	}

	:where(.hero__plate--pair) .hero__caption--detail {
		grid-column: 2;
	}

	/* Centred on the wall: the work keeps its own shape, held to the screen's height, and a mat is a narrow, even one. */
	.hero:where(.hero--layout-wall:has(.hero__plate)) {
		padding-block-start: var(--so-space-lg);
	}
	:where(.hero--layout-wall) .hero__figure {
		max-width: calc(min(88vh, 51rem) * var(--hero-own, 1));
		margin-inline: auto;
		aspect-ratio: var(--hero-own, 1);
	}
	:where(.hero--layout-wall.hero--mat-mat) .hero__figure {
		padding: clamp(0.75rem, 4vw, var(--so-space-mat, 2.5rem));
	}

	/* A phone: the picture opens the page edge to edge, close under the header. */
	@media (max-width: 767.98px) {
		.hero:where(:not(.hero--layout-wall):has(.hero__plate)) {
			padding-block-start: 0;
		}
		.hero__container {
			gap: var(--so-space-lg);
		}
		/* A work on the wall keeps its action on the first screen: close under the header, the print a little smaller. */
		.hero:where(.hero--layout-wall:has(.hero__plate)) {
			padding-block-start: var(--so-space-xs);
		}
		.hero__container:where(.hero--layout-wall *) {
			gap: var(--so-space-md);
		}
		:where(.hero--layout-wall) .hero__figure {
			max-width: calc(46vh * var(--hero-own, 1));
			margin-inline: 0;
		}
		.hero__figure:where(:not(.hero__figure--detail, .hero--layout-wall *)) {
			width: auto;
			max-width: none;
			margin-inline: calc(-1 * var(--so-container-gutter));
			aspect-ratio: 5 / 4;
			border-radius: 0;
		}
		:where(.hero__plate--panorama) .hero__figure {
			aspect-ratio: 3 / 2;
		}
		:where(.hero__plate--upright) .hero__figure {
			aspect-ratio: max(var(--hero-own, 1), 0.8);
		}
		:where(.hero__plate--upright) .hero__caption {
			max-width: none;
		}
		/* A pair: the first picture edge to edge with its caption, then the title beside the second, so the words start on
		   the first screen and no ground is left empty. The title, and under it the second picture's caption, stand on
		   the near side; the statement and the actions follow across the page. */
		.hero__container:where(:has(.hero__plate--pair)) {
			display: grid;
			/* The second picture gives way to a long word in the title, down to 5rem and its run to the edge. What spans
			   both columns is kept out of their sizing. */
			grid-template-columns: minmax(min-content, 1fr) auto;
			grid-template-rows: auto auto auto 1fr;
			gap: 0 var(--so-space-md);
		}
		:where(.hero__container:has(.hero__plate--pair)) .hero__content,
		.hero__plate:where(.hero__plate--pair) {
			display: contents;
		}
		:where(.hero__container:has(.hero__plate--pair)) .hero__eyebrow {
			grid-area: 3 / 1;
			margin-block-end: var(--so-space-xs);
		}
		:where(.hero__container:has(.hero__plate--pair)) .hero__heading {
			grid-area: 4 / 1;
			max-width: calc(100cqi - 5rem - var(--so-space-md));
			overflow-wrap: break-word;
		}
		:where(.hero__container:has(.hero__plate--pair)) .hero__lead {
			grid-area: 6 / 1 / auto / -1;
			contain: inline-size;
			margin-block-start: var(--so-space-md);
		}
		:where(.hero__container:has(.hero__plate--pair)) .hero__actions {
			grid-area: 7 / 1 / auto / -1;
			contain: inline-size;
			margin-block-start: var(--so-space-md);
		}
		:where(.hero__plate--pair) .hero__figure {
			grid-area: 1 / 1 / auto / -1;
			width: 0;
			min-width: calc(100% + 2 * var(--so-container-gutter));
			aspect-ratio: 8 / 7;
		}
		:where(.hero__plate--pair .hero__print:where(:not(:has(.hero__caption)))) .hero__figure:where(:not(.hero__figure--detail)) {
			margin-block-end: var(--so-space-md);
		}
		:where(.hero__plate--pair) .hero__caption {
			grid-area: 2 / 1 / auto / -1;
			contain: inline-size;
			margin-block: var(--so-space-xs) var(--so-space-md);
		}
		:where(.hero__plate--pair) .hero__figure--detail {
			grid-area: 3 / 2 / span 3 / auto;
			position: relative;
			align-self: start;
			width: auto;
			min-width: calc(5rem + var(--so-container-gutter));
			margin-inline-end: calc(-1 * var(--so-container-gutter));
			overflow: clip;
			border-radius: 0;
			aspect-ratio: 5 / 6;
		}
		/* The width it asks for, which its column grants as far as the title's longest word leaves room. */
		:where(.hero__plate--pair) .hero__figure--detail::before {
			content: '';
			display: block;
			width: calc((100 - var(--hero-detail-inset)) * (100cqi + 2 * var(--so-container-gutter)) / 100);
		}
		:where(.hero__plate--pair .hero__figure--detail) :global(.hero__media) {
			position: absolute;
			inset: 0;
		}
		:where(.hero__plate--pair) .hero__caption--detail {
			grid-area: 5 / 1;
			align-self: end;
			margin-block: var(--so-space-xs) 0;
		}
		/* At large text sizes give the title a full line and set just the label beside the detail. */
		@container opening (width < 16rem) {
			.hero__container:where(:has(.hero__plate--pair)) {
				grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
				grid-template-rows: auto;
			}
			:where(.hero__container:has(.hero__plate--pair)) .hero__eyebrow,
			:where(.hero__container:has(.hero__plate--pair)) .hero__heading {
				grid-column: 1 / -1;
				max-width: none;
				overflow-wrap: anywhere;
			}
			:where(.hero__plate--pair) .hero__figure--detail {
				grid-area: 5 / 2;
				min-width: 0;
				margin-block-start: var(--so-space-md);
			}
			:where(.hero__plate--pair) .hero__figure--detail::before {
				content: none;
			}
		}
	}
	/* A tablet: the plate across the page, then the title and the statement side by side under it. */
	@media (min-width: 768px) {
		.hero:where(:not(.hero--layout-wall):has(.hero__plate)) {
			padding-block-start: var(--so-space-opening, var(--so-space-lg));
		}
		@container opening (37rem <= width < 59rem) {
			.hero__content {
				display: grid;
				grid-template-columns: repeat(2, minmax(0, 1fr));
				column-gap: var(--so-grid-gutter);
				align-items: start;
				width: 100%;
			}
			.hero__content > * {
				grid-column: 2;
			}
			.hero__eyebrow,
			.hero__heading {
				grid-column: 1;
			}
			.hero__heading {
				grid-row: 2 / span 3;
			}
			.hero__lead {
				grid-row: 2;
			}
			.hero__actions {
				grid-row: 3;
			}
		}
	}

	/* From desktop up: the label beside the plate. The grid's first row is the picture's height, its second the
	   caption's, so the words can stand on the picture's own bottom edge. */
	@media (min-width: 1024px) {
		.hero:where(.hero--layout-wall:has(.hero__plate)) {
			padding-block-start: var(--so-space-lg);
		}
		.hero:where(.hero--width-full:not(.hero--layout-wall):has(.hero__plate)) {
			padding-block-start: 0;
		}
	}
	@container opening (width >= 59rem) {
		.hero__container {
			--hero-columns: max(2, var(--so-grid-columns));
			/* On a five-column site, rounding a quarter down to one column splits ordinary words. */
			--hero-min: round(up, (var(--hero-columns) - 0.5) / 4, 1);
			--hero-span: clamp(var(--hero-min), round(var(--hero-columns) * var(--hero-split) / 12, 1), var(--hero-columns) - 1);
			--hero-line: calc(var(--hero-span) + 1);
			display: grid;
			grid-template-columns: repeat(var(--hero-columns), minmax(0, 1fr));
			grid-template-rows: auto auto;
			gap: 0 var(--so-grid-gutter);
			align-items: start;
		}
		.hero__content {
			grid-row: 1;
			grid-column: 1 / var(--hero-line);
			align-self: stretch;
			order: 0;
		}
		/* The title's capitals sit on the picture's top edge, the last line or the button on its bottom one. */
		.hero__eyebrow,
		.hero__heading:where(:first-child) {
			text-box: trim-start cap alphabetic;
		}
		:where(.hero__container:has(.hero__plate)) .hero__lead,
		:where(.hero__container:has(.hero__plate)) .hero__actions:where(:not(.hero__lead + *)) {
			margin-block-start: auto;
			padding-block-start: var(--so-space-xl);
		}
		/* In a narrow rail the second action stands under the first, close to it. */
		:where(.hero__container:has(.hero__plate)) .hero__actions {
			column-gap: var(--so-space-lg);
			row-gap: 0;
		}
		.hero__plate {
			grid-row: 1 / span 2;
			grid-column: var(--hero-line) / -1;
			display: grid;
			grid-template-columns: minmax(0, 1fr);
			grid-template-rows: subgrid;
		}
		/* Copy longer than the picture is tall: the picture grows with it, so the caption never leaves it. */
		:where(.hero__plate:not(.hero__plate--upright, .hero__plate--panorama, .hero__plate--pair)) .hero__figure {
			align-self: stretch;
		}
		.hero__plate:where(.hero__plate--pair) {
			grid-template-columns: calc((100% - var(--hero-pair-gap)) * var(--hero-pair-share) / 9) minmax(0, 1fr);
		}
		/* The picture first: the copy keeps its columns, at the end. */
		:where(.hero--layout-media-start) .hero__container {
			--hero-line: calc(var(--hero-columns) - var(--hero-span) + 1);
		}
		:where(.hero--layout-media-start) .hero__content {
			grid-column: var(--hero-line) / -1;
		}
		:where(.hero--layout-media-start) .hero__plate {
			grid-column: 1 / var(--hero-line);
		}
		/* On the wall the label stands beyond the print. */
		:where(.hero--layout-wall) .hero__plate {
			grid-template-columns: calc((100% - var(--so-space-md)) * var(--hero-wall-share) / 13) minmax(0, 1fr);
			column-gap: var(--so-space-md);
			grid-row: 1;
			grid-template-rows: auto;
		}
		:where(.hero--layout-wall) .hero__caption {
			align-self: end;
			flex-direction: column;
			max-width: 18em;
			text-box: trim-end cap alphabetic;
			font-size: var(--so-text-body-size);
		}
		/* With a mat, the label stands on the line the print itself ends on. */
		:where(.hero--layout-wall.hero--mat-mat) .hero__caption {
			margin-block-end: clamp(0.75rem, 4vw, var(--so-space-mat, 2.5rem));
		}
		/* Edge to edge: the plate runs out to the window on its own side, straight under the header. */
		:where(.hero--width-full:not(.hero--layout-wall)) .hero__container {
			--hero-bleed: calc(-1 * (var(--so-container-gutter) + max(0px, (100cqi - var(--so-container-content)) / 2)));
		}
		:where(.hero--width-full:not(.hero--layout-wall, .hero--mat-mat) .hero__plate:not(.hero__plate--pair)) .hero__figure {
			aspect-ratio: 29 / 20;
			border-radius: 0;
		}
		/* An upright picture runs to the edge whole, at its own shape, as wide as the columns it is given. */
		:where(.hero--width-full:not(.hero--layout-wall, .hero--mat-mat) .hero__plate--upright) .hero__figure:where(:not(.hero__figure--detail)) {
			aspect-ratio: max(var(--hero-own, 1), 0.8);
			max-height: 52rem;
		}
		/* Bound the width even when a tall passage of text stretches the grid row. Only the outer picture bleeds. */
		:where(.hero--width-full.hero--layout-media-start) .hero__figure:where(:not(.hero__figure--detail)) {
			width: calc(100% - var(--hero-bleed));
			max-width: none;
			margin-inline-start: var(--hero-bleed);
		}
		:where(.hero--width-full.hero--layout-default .hero__plate:not(.hero__plate--pair)) .hero__figure,
		:where(.hero--width-full.hero--layout-default) .hero__figure--detail {
			width: calc(100% - var(--hero-bleed));
			max-width: none;
			margin-inline-end: var(--hero-bleed);
		}
		:where(.hero--width-full:not(.hero--layout-wall)) .hero__content {
			padding-block-start: var(--so-space-opening, var(--so-space-lg));
		}
		:where(.hero--width-full:not(.hero--layout-wall)) .hero__heading {
			font-size: var(--so-text-display-size);
			line-height: var(--so-text-display-line-height);
			letter-spacing: var(--so-text-display-tracking);
		}
		/* A picture with no copy beside it takes the whole width; copy with no picture takes the grid as a type-only opener. */
		:where(.hero__container:not(:has(.hero__eyebrow, .hero__heading, .hero__lead, :global(.hero__action)))) .hero__plate {
			grid-column: 1 / -1;
		}
		/* Words alone: the title carries the page, at half as large again as a title beside a picture. */
		.hero__heading:where(.hero__container:not(:has(.hero__plate)) *) {
			max-width: 12em;
			font-size: calc(var(--so-text-display-size) * 1.5);
			line-height: 1;
			letter-spacing: var(--so-text-display-tracking);
		}
		/* The statement stands clear of the title, as it does beside a picture. */
		.hero__lead:where(.hero__container:not(:has(.hero__plate)) .hero__heading + *) {
			margin-block-start: var(--so-space-md);
		}
		:where(.hero__container:not(:has(.hero__plate))) .hero__content {
			grid-column: 1 / -1;
		}
	}

	/* Cut into the picture: the photograph runs the window's width and nearly its height; the words take a corner out
	   of it, on the page's own ground, flush with the picture's foot and the window's edge. */
	:where(.hero--layout-cover) .hero__figure {
		--so-space-mount: 0px;
		border-radius: 0;
	}
	@media (min-width: 768px) {
		.hero:where(.hero--layout-cover:has(.hero__plate)) {
			padding-block-start: 0;
		}
		.hero__container:where(.hero--layout-cover:has(.hero__plate) *) {
			--hero-edge: calc(-1 * (var(--so-container-gutter) + max(0px, (100cqi - var(--so-container-content)) / 2)));
			display: grid;
			grid-template-columns: minmax(0, 1fr) minmax(0, min(65%, var(--hero-cover-panel) * 1rem));
			grid-template-rows: minmax(0, 1fr) auto auto;
			gap: 0;
		}
		.hero__plate:where(.hero--layout-cover *) {
			display: contents;
		}
		.hero__figure:where(.hero--layout-cover *) {
			grid-column: 1 / -1;
			grid-row: 1 / 3;
			width: auto;
			--hero-cover-height: clamp(30rem, calc(100svh - 8.5rem), 56rem);
			display: grid;
			grid-template: minmax(0, 1fr) / minmax(0, 1fr);
			min-height: 0;
			margin-inline: var(--hero-edge);
			aspect-ratio: auto;
			object-position: 50% 40%;
		}
		/* The window gives the picture its height until the owner gives it a shape: then the shape does. */
		.hero__figure:where(.hero--layout-cover *)::before {
			content: '';
			grid-area: 1 / 1;
			height: var(--hero-cover-height);
		}
		:where(.hero--layout-cover .hero__figure) :global(.hero__media) {
			grid-area: 1 / 1;
			height: 0;
			min-height: 100%;
		}
		/* Whole, on a mat, the work is never cut, so the words never stand on it either: the picture keeps to the first
		   column, wherever the opening's width puts its end. The mat is laid under the whole plate first, edge to edge,
		   so it runs on past the picture above the panel and the words still stand in a corner cut out of it. */
		.hero__figure:where(.hero--layout-cover.hero--mat-mat:has(.hero__content :is(.hero__eyebrow, .hero__heading, .hero__lead, :global(.hero__action))) *) {
			grid-column: 1;
			margin-inline-end: 0;
		}
		.hero__container:where(.hero--layout-cover.hero--mat-mat:has(.hero__plate):has(.hero__content :is(.hero__eyebrow, .hero__heading, .hero__lead, :global(.hero__action))) *)::after {
			content: '';
			order: -1;
			grid-column: 1 / -1;
			grid-row: 1 / 3;
			align-self: stretch;
			margin-inline: var(--hero-edge);
			background: var(--so-color-mat, var(--so-color-surface-alt));
		}
		.hero__content:where(.hero--layout-cover:has(.hero__plate) *) {
			display: flex;
			position: relative;
			grid-column: 2;
			grid-row: 2;
			align-self: end;
			width: auto;
			margin-inline-end: var(--hero-edge);
			gap: var(--so-space-md);
			padding-block: var(--so-space-lg) 0;
			padding-inline: var(--so-space-lg) var(--so-container-gutter);
			background: var(--so-color-background);
		}
		.hero__heading:where(.hero--layout-cover:has(.hero__plate) *) {
			font-size: var(--so-text-display-size);
			line-height: var(--so-text-display-line-height);
			letter-spacing: var(--so-text-display-tracking);
		}
		.hero__content:where(.hero--layout-cover.hero--tone-muted:has(.hero__plate) *) {
			background: var(--so-color-surface-alt);
		}
		.hero__content:where(.hero--layout-cover.hero--tone-inverse:has(.hero__plate) *) {
			background: var(--so-color-inverse);
		}
		.hero__content:where(.hero--layout-cover:has(.hero__plate) *) > *,
		.hero__lead:where(.hero--layout-cover:has(.hero__plate) *),
		.hero__actions:where(.hero--layout-cover:has(.hero__plate) *) {
			margin-block-start: 0;
			padding-block-start: 0;
		}
		.hero__caption:where(.hero--layout-cover *) {
			grid-column: 1;
			grid-row: 3;
		}
	}
	/* On a wide window the picture is no taller than it can be and still end, with its title and action, on the first screen. */
	@media (min-width: 1200px) {
		.hero__figure:where(.hero--layout-cover *) {
			--hero-cover-height: clamp(30rem, min(100svh - 8.5rem, 54cqi), 56rem);
		}
	}
	@media (max-width: 767.98px) {
		.hero__figure:where(.hero--layout-cover *) {
			aspect-ratio: 4 / 5;
			max-height: 64svh;
		}
	}
	/* One print with a wall to itself is seen from further back, so where there is room its title is a step larger. */
	@container opening (width >= 70rem) {
		:where(.hero--layout-wall) .hero__heading {
			font-size: calc(var(--so-text-h1-size) * 1.14);
		}
	}
	/* SoLink omits an action without a destination. Leave no gap for its empty group. */
	.hero__actions:where(:not(:has(:global(.hero__action)))) {
		display: none;
	}
	.hero__content:where(:not(:has(.hero__eyebrow, .hero__heading, .hero__lead, :global(.hero__action)))),
	.hero:where(:not(:has(.hero__eyebrow, .hero__heading, .hero__lead, .hero__plate, :global(.hero__action)))) {
		display: none;
	}
	@media print {
		/* Leave enough of the first sheet for the title beneath an upright.
		   Its label starts on the same line as the edge of the picture. */
		:where(.hero__plate--upright) .hero__figure,
		:where(.hero__plate--upright) .hero__caption {
			width: 100%;
			margin-inline: auto;
		}
		:where(.hero__plate--upright) .hero__caption {
			max-width: max(12rem, calc(54vh * var(--hero-own, 1)));
		}
		:where(.hero__plate--upright) .hero__figure {
			max-width: calc(54vh * var(--hero-own, 1));
			aspect-ratio: var(--hero-own, 1);
		}
		.hero__content {
			break-inside: avoid;
		}
	}
</style>
