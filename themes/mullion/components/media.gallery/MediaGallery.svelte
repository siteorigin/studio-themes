<script>
	/**
	 * One body of work. Grid and Staggered have fixed slots. A sequence follows the proportions of the files, a story
	 * puts the words before each picture after the opener, and a contact sheet lets the owner pick out one exposure.
	 * The runtime viewer takes its caption from the figure, including when the sheet leaves it off the small frame.
	 */
	import { has, thumbnail } from '../runtime/util.js';
	import SoAction from '../runtime/Action.svelte';
	import SoImage from '../runtime/Image.svelte';

	let {
		eyebrow = '',
		heading = '',
		headingLevel = 'h2',
		lead = '',
		images = [],
		imageEntrance = 'none',
		sheetCaptions = 'below',
		variant_tone = 'default',
		variant_layout = 'staggered',
		variant_fit = 'crop',
		so_text,
		so_eager = false,
		so_oi,
		so_o = undefined,
		so_id = undefined,
		so_appear = undefined,
		so_stagger = undefined,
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

	const uid = $props.id();
	// A picture not chosen yet holds its place while the page is edited; on the site it is left out (with its caption),
	// so the rest pair among themselves. Keep a page's title when it starts without sample pictures.
	const shown = $derived((Array.isArray(images) ? images : []).filter((item) => so_editing === true || has(item?.image)));
	const settle = $derived(imageEntrance === 'settle');
	// Whether a picture is upright, from the dimensions the runtime gives it; unknown counts as not.
	const tall = (image) => Number(image?.height) > Number(image?.width) && Number(image?.width) > 0;
	// Its width over its height, so a picture held to the screen's height is sized from the full file, not from the
	// smaller copy a lightbox picture shows in the page.
	const ratio = (image) => (Number(image?.width) > 0 && Number(image?.height) > 0 ? Number(image.width) / Number(image.height) : undefined);
	// A sequence's rows: each picture's place (a plate across the row, or one of a pair) and, in a pair, its share of
	// the row. A pair shares one height, so each picture's share is its ratio over the pair's, and neither is cropped.
	// Two pictures pair only while each keeps at least 28% of the row (a portrait beside a panorama would shrink to a
	// sliver) and neither is a panorama (wider than 11:5), which takes its whole row: otherwise the first becomes a plate
	// and the second tries the next.
	const rows = $derived.by(() => {
		const list = shown;
		const out = new Map();
		const own = (item) => ratio(item?.image) ?? 3 / 2;
		const shareOf = (a, b) => own(a) / (own(a) + own(b));
		const pairs = (a, b) => !!b && own(a) <= 2.2 && own(b) <= 2.2 && shareOf(a, b) >= 0.28 && shareOf(a, b) <= 0.72;
		let i = 0;
		// A landscape opener is a plate; an upright one pairs with the picture after it, and so does any opener of a
		// set of two (a room and its detail), so the second is never left alone in a row of its own.
		if (list.length && !((tall(list[0].image) || list.length === 2) && pairs(list[0], list[1]))) {
			out.set(list[0].id, { pair: false });
			i = 1;
		}
		while (i < list.length) {
			if (i + 1 < list.length && pairs(list[i], list[i + 1])) {
				const share = shareOf(list[i], list[i + 1]);
				out.set(list[i].id, { pair: true, share, opens: true });
				out.set(list[i + 1].id, { pair: true, share: 1 - share });
				i += 2;
			} else {
				out.set(list[i].id, { pair: false });
				i += 1;
			}
		}
		return out;
	});
	const sequence = $derived(variant_layout === 'sequence');
	const story = $derived(variant_layout === 'story');
	const sheet = $derived(variant_layout === 'contact');
	const inViewer = (item) => sheet && sheetCaptions === 'viewer' && item.action === 'image';
	const labelled = $derived(sheet && shown.some((item) => has(item.caption) && !inViewer(item)));
	// A frame of a contact sheet set three frames wide and three high. The choice is the picture's own, so it stays with
	// its picture when the sheet is reordered.
	const picked = (item) => sheet && item?.large === true;
	// A contact sheet's chosen frame is its large picture. Give that one
	// a head start when this gallery opens a page, the first otherwise.
	const opening = $derived(so_eager && (shown.find(picked) ?? shown[0]));
	// A story's uprights take turns at the two sides.
	const uprights = $derived(shown.slice(1).filter((item) => tall(item.image)));
	const hasIntro = $derived(has(eyebrow) || has(heading) || has(lead));
	// With a title and a lead, the lead takes the second half of the row; alone it starts the row.
	const split = $derived((has(eyebrow) || has(heading)) && has(lead));
	// What the picture needs to know about the width it is drawn at, by layout.
	const sizesOf = (image, index) => {
		if (shown.length === 1) return variant_fit === 'contain' || sequence ? '100vw' : cropped(image, 3 / 2, '100vw');
		if (story) return index ? (tall(image) ? '(min-width: 1320px) 728px, (min-width: 768px) 57vw, 100vw' : '(min-width: 1320px) 1256px, 100vw') : cropped(image, 2, '100vw');
		// A sheet's frames are a fifth of the window, a quarter on a phone; an owner may set them larger.
		// A picked one is three frames wide, which is all of a sheet of three or fewer.
		if (sheet) {
			const width = picked(shown[index]) ? (shown.length > 3 ? '(min-width: 768px) 65vw, 100vw' : '100vw') : labelled ? '(min-width: 768px) 34vw, 55vw' : '(min-width: 768px) 25vw, 34vw';
			return variant_fit === 'contain' ? width : cropped(image, 3 / 2, width);
		}
		if (variant_layout === 'grid' && shown.length === 2) return '(min-width: 768px) 50vw, 100vw';
		if (variant_layout === 'sequence' || variant_fit === 'contain') return sizes;
		// Staggered, every other picture is smaller and may be cut to an upright slot.
		if (variant_layout === 'staggered' && index % 2) return cropped(image, 4 / 5, '(min-width: 768px) 50vw, 72vw');
		return cropped(image, 3 / 2, sizes);
	};
	// The copy shown in the page of a picture that opens full size. One whose copies all stop short of 960px would be
	// enlarged to fill its place, so it is drawn from the original.
	const shownCopy = (image) => {
		const small = thumbnail(image);
		const widest = Math.max(0, ...(small?.srcset ?? '').split(', ').map((candidate) => parseInt(candidate.split(' ')[1], 10) || 0));
		return widest < 960 ? image : small;
	};
	const sizes = $derived(
		variant_layout === 'sequence'
			? '100vw'
			: variant_layout === 'grid'
				? '(min-width: 1024px) 33vw, (min-width: 768px) 50vw, 100vw'
				: '(min-width: 1024px) 58vw, (min-width: 768px) 60vw, 100vw'
	);
</script>

{#if has(shown) || so_editing === true || (headingLevel === 'h1' && has(heading))}
<section
	class={[
		'gallery',
		'so-section',
		`gallery--tone-${variant_tone}`,
		`gallery--layout-${variant_layout}`,
		`gallery--fit-${variant_fit}`,
		so_o?.root,
		className
	]}
	id={so_id} data-appear={so_appear} data-appear-stagger={so_stagger}
>
	<div class={['gallery__inner', so_o?.container]}>
		{#if hasIntro}
			<div class={['gallery__intro', split && 'gallery__intro--split', has(eyebrow) && 'gallery__intro--eyebrow', so_o?.intro]}>
				{#if has(eyebrow)}<p data-so-text={so_text?.('eyebrow')} class={['gallery__eyebrow', so_o?.eyebrow]}>{eyebrow}</p>{/if}
				{#if has(heading)}
					<svelte:element this={headingLevel} data-so-text={so_text?.('heading')} class={['gallery__heading', so_o?.heading]}>{heading}</svelte:element>
				{/if}
				{#if has(lead)}<p data-so-text={so_text?.('lead')} class={['gallery__lead', so_o?.lead]}>{lead}</p>{/if}
			</div>
		{/if}
		{#if has(shown)}
			<ul
				class={['gallery__grid', sheet ? 'gallery__sheet' : 'gallery__columns', labelled && 'gallery__sheet--labelled', so_o?.grid, sheet && so_o?.sheetGrid]}
				style:--gallery-count={sheet ? shown.length : undefined}
			>
				{#each images ?? [] as item (item.id)}
					{#if has(item.image) || so_editing === true}
						{@const row = sequence ? rows.get(item.id) : undefined}
						<!-- In a sequence each picture is a plate or one of a pair; a pair's share of the row and shown ratio ride along. -->
						<li
							class={['gallery__item', tall(item.image) && 'gallery__item--tall', picked(item) && 'gallery__item--picked', row && (row.pair ? 'gallery__item--pair' : 'gallery__item--plate'), row?.opens && 'gallery__item--opens', story && uprights.indexOf(item) % 2 === 1 && 'gallery__item--far', so_o?.tile, so_oi?.[item.id]?.tile]}
							style:--gallery-own={ratio(item.image)}
							style:--gallery-share={row?.pair ? row.share : undefined}
						>
							<SoAction mode={item.action} link={item.link} image={item.image} group={[uid, 'photos']}>
								<figure class={['gallery__figure', so_o?.item, so_oi?.[item.id]?.item]}>
									<!-- A picture that opens full size shows a smaller copy here where it has one large enough, so the full one loads only when opened. -->
									<SoImage
										image={item.action === 'image' ? shownCopy(item.image) : item.image}
										eager={item === opening}
										sizes={sizesOf(item.image, shown.indexOf(item))}
										class={['gallery__image', so_o?.image, so_oi?.[item.id]?.image]}
										data-appear={settle ? 'settle' : undefined}
										data-appear-stagger={settle ? `${uid} ${item.id}` : undefined}
									/>
									{#if has(item.caption)}
										<figcaption data-so-text={so_text?.('images.caption', item.id)} class={['gallery__caption', inViewer(item) && 'so-visually-hidden', so_o?.caption, so_oi?.[item.id]?.caption]}>{item.caption}</figcaption>
									{:else if item.action === 'link' && has(item.link) && (item.image?.decorative || !has(item.image?.alt))}
										<figcaption class="so-visually-hidden">{item.link.href}</figcaption>
									{/if}
								</figure>
							</SoAction>
						</li>
					{/if}
				{/each}
			</ul>
		{/if}
	</div>
</section>
{/if}

<style>
	/* Each tone paints its own ground from the core tokens, at no specificity. */
	:where(.gallery--tone-default) {
		background-color: var(--so-color-background);
		color: var(--so-color-text);
	}
	:where(.gallery--tone-muted) {
		background-color: var(--so-color-surface-alt);
		color: var(--so-color-text);
	}
	:where(.gallery--tone-inverse) {
		/* The quiet ink on the dark ground: mixed from the inverse ink, so captions and labels keep their contrast. */
		--gallery-quiet: color-mix(in srgb, var(--so-color-on-inverse) 78%, var(--so-color-inverse));
		background-color: var(--so-color-inverse);
		color: var(--so-color-on-inverse);
	}

	/* In a column of Mullion's split the split owns the band, and sets --nested-band to 0 so this section adds none. */
	.gallery {
		/* Pictures hung many to a page wear a narrower mount than the one a page opens on. */
		--mount-share: 0.35;
		padding-block: var(--nested-band, var(--so-space-section));
		padding-inline: var(--nested-band, var(--so-container-gutter));
		/* A placement's min height leaves room above and below: the content sits in the middle of it. */
		align-content: center;
	}
	.gallery__inner {
		display: flex;
		flex-direction: column;
		gap: var(--so-space-2xl);
		width: 100%;
		max-width: var(--so-container-content);
		margin-inline: auto;
	}

	/* The intro hangs from a hairline: the title in the first columns, the lead in the second half of the row. */
	.gallery__intro {
		display: flex;
		flex-direction: column;
		gap: var(--so-space-xs);
		padding-block-start: var(--so-space-lg);
		border-block-start: 1px solid var(--so-color-border);
	}
	:where(.gallery--tone-inverse) .gallery__intro {
		border-color: color-mix(in srgb, currentColor 24%, transparent);
	}
	.gallery__eyebrow {
		font-family: var(--so-text-eyebrow-family);
		font-size: var(--so-text-eyebrow-size);
		line-height: var(--so-text-eyebrow-line-height);
		font-weight: var(--so-text-eyebrow-weight);
		letter-spacing: var(--so-text-eyebrow-tracking);
		text-transform: var(--so-text-eyebrow-transform, none);
		color: var(--gallery-quiet, var(--so-color-muted));
	}
	.gallery__heading {
		text-wrap: balance;
		max-width: 22ch;
		font-family: var(--so-text-h2-family);
		font-size: var(--so-text-h2-size);
		line-height: var(--so-text-h2-line-height);
		font-weight: var(--so-text-h2-weight);
		letter-spacing: var(--so-text-h2-tracking);
	}
	.gallery__lead {
		max-width: 56ch;
		font-family: var(--so-text-lead-family);
		font-size: var(--so-text-lead-size);
		line-height: var(--so-text-lead-line-height);
		font-weight: var(--so-text-lead-weight);
		letter-spacing: var(--so-text-lead-tracking);
		color: var(--gallery-quiet, var(--so-color-muted));
	}

	/* The pictures: a list, one column on a phone. */
	.gallery__grid {
		--gallery-picture-split: 7;
		--gallery-sheet-across: 5;
		--gallery-sheet-across-phone: 4;
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		row-gap: var(--so-space-2xl);
		margin: 0;
		padding: 0;
		list-style: none;
	}
	/* The site grid's gutter between the columns, except on a contact sheet, whose frames stand close. */
	.gallery__columns {
		column-gap: var(--so-grid-gutter);
	}
	.gallery__item {
		min-width: 0;
	}
	/* The link an action draws wraps the figure; the figure keeps the caption inside it. */
	.gallery__figure {
		display: flex;
		flex-direction: column;
		gap: var(--so-space-xs);
		min-width: 0;
	}

	/* The slot: a fixed ratio, so nothing shifts as files load. Crop fills it; contain shows the work whole. */
	:where(.gallery__figure) :global(.gallery__image) {
		aspect-ratio: var(--gallery-ratio, 3 / 2);
		object-fit: cover;
		object-position: 50% 30%;
		border-radius: var(--so-radius-picture, var(--so-radius-sm));
	}
	:where(.gallery--fit-contain .gallery__figure) :global(.gallery__image) {
		object-fit: contain;
		background: var(--so-color-surface-alt);
	}
	/* In a sequence nothing is cropped to a house ratio. A plate shows at its own proportions: a landscape fills its row
	   edge to edge, an upright picture is held to the screen's height and as wide as that makes it, so a tall print is
	   not pillarboxed into a landscape frame. A picture in a pair shows at its own ratio too, so a pair shares one height. */
	:where(.gallery--layout-sequence .gallery__item--plate, .gallery--layout-sequence .gallery__item--pair) :global(.gallery__image) {
		aspect-ratio: var(--gallery-own, auto);
		width: 100%;
		height: auto;
	}
	:where(.gallery--layout-sequence .gallery__item--plate.gallery__item--tall) :global(.gallery__image) {
		width: min(100%, calc(min(80vh, 52rem) * var(--gallery-own, 1)));
		max-height: min(80vh, 52rem);
	}
	/* An upright plate (one with no partner) stands in the middle of its row, as a work hangs in its bay, rather than
	   at the start edge with the rest of the row left empty; its caption starts at the picture's edge, as every other
	   caption does, and wraps to its width. */
	:where(.gallery--layout-sequence .gallery__item--plate.gallery__item--tall) .gallery__figure {
		width: min(100%, calc(min(80vh, 52rem) * var(--gallery-own, 1)));
		margin-inline: auto;
	}
	/* The link or button around such a picture is as wide as the picture (a long caption wraps inside it), so its
	   badge sits on the picture's corner. */
	:where(.gallery--layout-sequence .gallery__item--plate.gallery__item--tall) > :global(.so-action--image) {
		display: block;
		width: min(100%, calc(min(80vh, 52rem) * var(--gallery-own, 1)));
		margin-inline: auto;
	}
	:where(.gallery--fit-contain.gallery--tone-muted .gallery__figure) :global(.gallery__image) {
		background: var(--so-color-background);
	}
	:where(.gallery--fit-contain.gallery--tone-inverse .gallery__figure) :global(.gallery__image) {
		background: color-mix(in srgb, currentColor 8%, transparent);
	}

	/* Work shown whole is never larger than the screen can hold: a square one keeps to the height an upright does. */
	:where(.gallery--layout-sequence.gallery--fit-contain .gallery__item--plate:not(.gallery__item--tall)) .gallery__figure,
	:where(.gallery--layout-sequence.gallery--fit-contain .gallery__item--plate:not(.gallery__item--tall)) > :global(.so-action--image) {
		width: min(100%, calc(min(80vh, 52rem) * var(--gallery-own, 10)));
		margin-inline: auto;
	}

	.gallery__caption {
		max-width: 60ch;
		font-family: var(--so-text-small-family);
		font-size: var(--so-text-small-size);
		line-height: var(--so-text-small-line-height);
		font-weight: var(--so-text-small-weight);
		letter-spacing: var(--so-text-small-tracking);
		color: var(--gallery-quiet, var(--so-color-muted));
	}

	/* A captioned picture that opens full size says so at the end of its caption, never over the picture. */
	:where(.gallery__item) > :global(.so-action--image:has(figcaption))::after {
		inset-block: auto 0.2em;
		inset-inline-end: 0;
		width: 0.875rem;
		height: 0.875rem;
		border-radius: 0;
		background: linear-gradient(currentColor, currentColor);
		mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='2' stroke-linecap='square'%3E%3Cpath d='M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7'/%3E%3C/svg%3E") center / contain no-repeat;
		opacity: 0.7;
	}
	:where(.gallery__item > :global(.so-action--image)) .gallery__caption:where(:not(.so-visually-hidden)) {
		padding-inline-end: var(--so-space-lg);
	}

	/* A project link and a picture that opens full size have different marks. */
	:where(.gallery__item > :global(a.so-action:not(.so-action--image))) .gallery__caption:where(:not(.so-visually-hidden))::after {
		content: ' →';
		content: ' →' / '';
	}
	:where(.gallery__item > :global(a.so-action:not(.so-action--image))) .gallery__caption:where(:not(.so-visually-hidden):dir(rtl))::after {
		content: ' ←';
		content: ' ←' / '';
	}

	/* Staggered on a phone: the pictures alternate in width, every other one set in from the start. */
	:where(.gallery--layout-staggered) .gallery__item:where(:nth-child(even)) {
		--gallery-ratio: 4 / 5;
		width: 72%;
		justify-self: end;
	}

	/* A picture that opens or links lowers its tone under a pointer; nothing moves. */
	@media (hover: hover) {
		:where(.gallery__item > :global(:is(a, button)):hover) :global(.gallery__image) {
			filter: brightness(0.92);
		}
	}
	@media (prefers-reduced-motion: no-preference) {
		:where(.gallery__figure) :global(.gallery__image) {
			transition: filter 200ms ease;
		}
	}

	/* In a column of a split, a lone upright work stands at the column's end, next to the words about it. */
	@media (min-width: 1024px) {
		:where(.gallery--layout-sequence .gallery__item--plate.gallery__item--tall) .gallery__figure,
		:where(.gallery--layout-sequence .gallery__item--plate.gallery__item--tall) > :global(.so-action--image) {
			margin-inline-end: var(--nested-band, auto);
		}
	}

	@media (min-width: 768px) {
		.gallery__grid {
			grid-template-columns: repeat(12, minmax(0, 1fr));
		}
		/* Grid: two across on a tablet. */
		:where(.gallery--layout-grid) .gallery__item {
			grid-column: span 6;
		}
		/* Staggered on a tablet: large and small pictures alternate, the small ones pushed to the far side. */
		:where(.gallery--layout-staggered) .gallery__item {
			grid-column: 1 / span 7;
			align-self: end;
		}
		:where(.gallery--layout-staggered) .gallery__item:where(:nth-child(even)) {
			--gallery-ratio: 4 / 5;
			width: auto;
			grid-column: 8 / -1;
			justify-self: stretch;
		}
	}

	@media (min-width: 1024px) {
		.gallery__intro {
			display: grid;
			grid-template-columns: repeat(12, minmax(0, 1fr));
			column-gap: var(--so-grid-gutter);
			row-gap: var(--so-space-xs);
			align-items: start;
		}
		.gallery__eyebrow,
		.gallery__heading {
			grid-column: 1 / span 5;
		}
		.gallery__lead {
			grid-column: 1 / span 6;
		}
		:where(.gallery__intro--split) .gallery__lead {
			grid-column: 7 / -1;
			grid-row: 1;
			align-self: end;
		}
		:where(.gallery__intro--eyebrow) .gallery__lead {
			grid-row: 1 / span 2;
		}

		/* Grid: three across. */
		:where(.gallery--layout-grid) .gallery__item {
			grid-column: span 4;
		}

		/* Staggered: a four-picture rhythm of large and small, set on twelve columns. */
		:where(.gallery--layout-staggered) .gallery__item:where(:nth-child(4n + 1)) {
			--gallery-ratio: 3 / 2;
			grid-column: 1 / span 7;
		}
		:where(.gallery--layout-staggered) .gallery__item:where(:nth-child(4n + 2)) {
			/* Square, so it stands clearly shorter than the 3:2 picture beside it rather than nearly level with it. */
			--gallery-ratio: 1 / 1;
			grid-column: 9 / span 4;
		}
		:where(.gallery--layout-staggered) .gallery__item:where(:nth-child(4n + 3)) {
			--gallery-ratio: 4 / 5;
			grid-column: 2 / span 4;
		}
		:where(.gallery--layout-staggered) .gallery__item:where(:nth-child(4n + 4)) {
			--gallery-ratio: 3 / 2;
			grid-column: 7 / span 6;
		}
		/* A third picture that ends the set has no partner beside it, so it takes the opener's size on the other
		   side, and the set zigzags (large, small, large) rather than ending on a small picture in an empty row. */
		:where(.gallery--layout-staggered) .gallery__item:where(:nth-child(4n + 3):last-child) {
			--gallery-ratio: 3 / 2;
			grid-column: 6 / span 7;
		}
	}

	/* Sequence from tablet up: plates across the row, pairs side by side at one height, each as wide as its share. */
	@media (min-width: 768px) {
		:where(.gallery--layout-sequence) .gallery__grid {
			display: flex;
			flex-wrap: wrap;
			align-items: start;
		}
		:where(.gallery--layout-sequence) .gallery__item {
			flex: 0 0 100%;
		}
		/* A pair's bases leave a fifth of the row over, and each grows and shrinks by its share, so the two divide
		   whatever the gap leaves exactly in proportion (one height, none cropped) for any gap the owner sets up to a
		   fifth of the row, while the next picture (whose basis is never under 22% of it) never fits on their line,
		   however narrow the column the gallery stands in. */
		:where(.gallery--layout-sequence) .gallery__item:where(.gallery__item--pair) {
			flex: var(--gallery-share, 0.5) 1 calc(80% * var(--gallery-share, 0.5));
		}
		/* A pair fills its row from edge to edge, on the title's own axis, held only where two very narrow pictures would
		   stand more than 64rem tall: both then stop at that height and close up to the gutter between them. */
		:where(.gallery--layout-sequence .gallery__item--pair) .gallery__figure,
		:where(.gallery--layout-sequence .gallery__item--pair) > :global(.so-action--image) {
			width: min(100%, calc(64rem * var(--gallery-own, 10)));
		}
		:where(.gallery--layout-sequence .gallery__item--pair) > :global(.so-action--image) {
			display: block;
		}
		:where(.gallery--layout-sequence .gallery__item--opens) .gallery__figure,
		:where(.gallery--layout-sequence .gallery__item--opens) > :global(.so-action--image) {
			margin-inline-start: auto;
		}
	}

	/* Two pictures share a grid row. */
	@media (min-width: 768px) {
		:where(.gallery--layout-grid) .gallery__item:where(:first-child:nth-last-child(2), :last-child:nth-child(2)) {
			grid-column: span 6;
		}
	}

	/* A contact sheet runs edge to edge. The set comes first and the heading goes under it. */
	.gallery:where(.gallery--layout-contact) {
		padding-block-start: 0;
		padding-inline: 0;
	}
	.gallery:where(.gallery--layout-contact:not(:has(.gallery__grid))) {
		padding-block-start: var(--nested-band, var(--so-space-2xl));
	}
	.gallery__inner:where(.gallery--layout-contact *) {
		container-type: inline-size;
		flex-direction: column-reverse;
		gap: var(--so-space-lg);
		max-width: none;
	}
	.gallery__intro:where(.gallery--layout-contact *) {
		width: 100%;
		max-width: calc(var(--so-container-content) + 2 * var(--so-container-gutter));
		margin-inline: auto;
		padding-block-start: 0;
		padding-inline: var(--so-container-gutter);
		border-block-start: 0;
	}
	.gallery__heading:where(.gallery--layout-contact *) {
		font-family: var(--so-text-display-family);
		font-size: var(--so-text-display-size);
		line-height: var(--so-text-display-line-height);
		font-weight: var(--so-text-display-weight);
		letter-spacing: var(--so-text-display-tracking);
	}
	.gallery__grid:where(.gallery--layout-contact *) {
		grid-template-columns: repeat(min(var(--gallery-count), var(--gallery-sheet-across-phone)), minmax(0, 1fr));
	}
	.gallery__sheet {
		gap: calc(var(--so-space-2xs) / 2);
	}
	/* One picked out of the sheet, as a photographer rings the frame to print: three frames wide and three high, the
	   others closing up round it. */
	.gallery__grid:where(.gallery--layout-contact *):where(:has(> .gallery__item--picked)) {
		grid-auto-flow: dense;
	}
	.gallery__item--picked {
		grid-column: span min(3, var(--gallery-count), var(--gallery-sheet-across-phone));
		grid-row: span 3;
	}
	/* Every frame fills its cell, so the rows stay even round the large one whatever the gaps. */
	:where(.gallery__sheet:not(.gallery__sheet--labelled):has(> .gallery__item--picked)) :is(.gallery__figure, :global(.so-action)) {
		height: 100%;
	}
	:where(.gallery__sheet:not(.gallery__sheet--labelled):has(> .gallery__item--picked) .gallery__figure) :global(.gallery__image) {
		height: 100%;
	}
	/* The frames are too small to carry a badge each: it would lie over the faces. */
	:where(.gallery--layout-contact .gallery__item) > :global(.so-action--image)::after {
		content: none;
	}
	:where(.gallery--layout-contact .gallery__figure) :global(.gallery__image) {
		border-radius: 0;
	}
	@media (min-width: 768px) {
		.gallery__grid:where(.gallery--layout-contact *) {
			grid-template-columns: repeat(min(var(--gallery-count), var(--gallery-sheet-across)), minmax(0, 1fr));
		}
		.gallery__sheet {
			gap: var(--so-space-2xs);
		}
		.gallery__item--picked {
			grid-column: span min(3, var(--gallery-count), var(--gallery-sheet-across));
		}
		/* A shade shallower than the frames themselves, so twenty leave room for the title in a laptop's first screen. */
		.gallery__item:where(.gallery--layout-contact *) {
			--gallery-ratio: 8 / 5;
		}
	}

	/* On a labelled sheet the words need more width than a proof. A picked frame spans at most two columns
	   and its height follows its width, so a long caption next door cannot stretch it out of shape. */
	.gallery__sheet:where(.gallery__sheet--labelled) {
		--labelled-across: 1;
		grid-template-columns: repeat(var(--labelled-across), minmax(0, 1fr));
		row-gap: var(--so-space-lg);
	}
	:where(.gallery__sheet--labelled) .gallery__item--picked {
		grid-column: span min(2, var(--labelled-across));
		grid-row: auto;
	}
	:where(.gallery__sheet--labelled .gallery__figure) .gallery__caption:where(:not(.so-visually-hidden)) {
		padding-inline: var(--so-space-xs);
	}
	@container (min-width: 18rem) {
		.gallery__sheet:where(.gallery__sheet--labelled) {
			--labelled-across: 2;
		}
	}
	@container (min-width: 48rem) {
		.gallery__sheet:where(.gallery__sheet--labelled) {
			--labelled-across: min(4, var(--gallery-count), var(--gallery-sheet-across));
		}
		:where(.gallery__sheet--labelled) .gallery__item--picked {
			grid-row: span 2;
		}
	}

	/* A lone file stays substantial when the other pictures have been removed. */
	:where(.gallery--layout-grid, .gallery--layout-contact, .gallery--layout-staggered) .gallery__item:where(:only-child) {
		grid-column: 1 / -1;
		grid-row: auto;
		width: min(100%, 108svh);
		justify-self: center;
	}
	/* Keep a visible two-colour ring inside the frame, even against a picture on the edge of the screen. */
	:where(.gallery__item) > :global(.so-action:where(:focus-visible)) {
		position: relative;
		outline-offset: -4px;
	}
	:where(.gallery__item) > :global(.so-action:where(:focus-visible))::before {
		content: '';
		position: absolute;
		inset: 2px;
		z-index: 1;
		border: 2px solid var(--so-color-text);
		outline: 2px solid var(--so-color-background);
		pointer-events: none;
	}

	/* A story. The opener runs to the window's edges, close under the header and no taller than the screen can hold with the
	   title under it; a set that opens on an upright keeps it whole, in the middle. */
	.gallery:where(.gallery--layout-story) {
		padding-block-start: 0;
		container-type: inline-size;
	}
	.gallery__inner:where(.gallery--layout-story *) {
		gap: var(--so-space-xl);
	}
	.gallery__intro:where(.gallery--layout-story *) {
		padding-block-start: 0;
		border-block-start: 0;
	}
	.gallery__intro:where(.gallery--layout-story *):where(:has(+ .gallery__grid .gallery__item:nth-child(2))) {
		margin-block-end: var(--so-space-2xl);
	}
	.gallery__heading:where(.gallery--layout-story *) {
		font-family: var(--so-text-display-family);
		font-size: var(--so-text-display-size);
		line-height: var(--so-text-display-line-height);
		font-weight: var(--so-text-display-weight);
		letter-spacing: var(--so-text-display-tracking);
	}
	/* The list's pictures and the title share one column, so the opener can stand over the title. */
	.gallery__grid:where(.gallery--layout-story *) {
		display: contents;
	}
	:where(.gallery--layout-story) .gallery__item:where(:first-child) {
		order: -1;
	}
	:where(.gallery--layout-story) .gallery__item:where(:not(:first-child):not(:last-child)) {
		margin-block-end: calc(var(--so-space-section) - var(--so-space-xl));
	}
	:where(.gallery--layout-story) .gallery__item:where(:first-child:not(.gallery__item--tall)) {
		margin-inline: calc(-1 * (var(--nested-band, var(--so-container-gutter)) + max(0px, (100cqi - var(--so-container-content)) / 2)));
	}
	:where(.gallery--layout-story .gallery__figure) :global(.gallery__image) {
		width: 100%;
		height: auto;
		aspect-ratio: var(--gallery-own, auto);
	}
	:where(.gallery--layout-story .gallery__item:first-child:not(.gallery__item--tall)) :global(.gallery__image) {
		max-height: max(22rem, calc(100svh - 12rem));
		object-position: 50% 12%;
		border-radius: 0;
	}
	:where(.gallery--layout-story .gallery__item:first-child:not(.gallery__item--tall)) .gallery__caption {
		padding-inline: var(--so-container-gutter);
	}
	:where(.gallery--layout-story .gallery__item--tall:first-child) .gallery__figure {
		width: min(100%, calc(min(80vh, 52rem) * var(--gallery-own, 1)));
		margin-inline: auto;
		padding-block-start: var(--so-space-lg);
	}
	/* Every later caption comes before its frame, at a heading's size: the line that takes you from one to the next. */
	:where(.gallery--layout-story .gallery__item:not(:first-child)) .gallery__figure {
		gap: var(--so-space-lg);
	}
	.gallery__caption:where(.gallery--layout-story .gallery__item:not(:first-child) *) {
		order: -1;
		max-width: 20em;
		padding-inline-end: 0;
		font-family: var(--so-text-h1-family);
		font-size: var(--so-text-h1-size);
		line-height: var(--so-text-h1-line-height);
		font-weight: var(--so-text-h1-weight);
		letter-spacing: var(--so-text-h1-tracking);
		text-wrap: balance;
		color: inherit;
	}
	/* Keep the full-size mark off the story's large captions. */
	:where(.gallery--layout-story .gallery__grid .gallery__item) > :global(.so-action--image:has(figcaption))::after {
		content: none;
	}
	@media (min-width: 768px) {
		:where(.gallery--layout-story .gallery__item--tall:not(:first-child)) .gallery__figure {
			display: grid;
			grid-template-columns: repeat(12, minmax(0, 1fr));
			column-gap: var(--so-space-lg);
			align-items: end;
		}
		:where(.gallery--layout-story .gallery__item--tall:not(:first-child) .gallery__figure) > :global(*) {
			grid-row: 1;
			grid-column: calc(13 - var(--gallery-picture-split)) / -1;
		}
		.gallery__caption:where(.gallery--layout-story .gallery__item--tall:not(:first-child) *) {
			grid-row: 1;
			grid-column: 1 / span calc(12 - var(--gallery-picture-split));
		}
		:where(.gallery--layout-story .gallery__item--far .gallery__figure) > :global(*) {
			grid-column: 1 / span var(--gallery-picture-split);
		}
		.gallery__caption:where(.gallery--layout-story .gallery__item--far.gallery__item--tall *) {
			grid-column: calc(var(--gallery-picture-split) + 1) / -1;
		}
	}
</style>
