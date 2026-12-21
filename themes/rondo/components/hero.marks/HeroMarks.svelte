<script>
	/**
	 * Marks and picture: flat artwork climbing like a stair, each square larger than the last and every one standing on the
	 * same line, until the stair ends at one very large picture. The heading stands over the low steps, so the words, the
	 * marks and the picture make one block with no ground left over. Each mark can open a page. A solid strip under it all
	 * says what the business does and holds the one action. A phone keeps the stair whole, across the page under the
	 * heading, and the picture follows it. Standing, the picture is a cut-out on the stair's own line, its last and tallest
	 * step, at every width, and there is no strip: the link follows the heading. A photo fills that step. Without marks the
	 * opening is shorter, and the words stand level with the middle of the picture. A wordmark, or any mark its
	 * owner asks for whole, stands on a square of a quiet ground instead of filling it, so the stair keeps every step.
	 */
	import { has } from '../runtime/util.js';
	import SoImage from '../runtime/Image.svelte';
	import SoLink from '../runtime/Link.svelte';

	let {
		heading = 'Brands that look like who they are.',
		headingLevel = 'h1',
		marks = [],
		image = null,
		note = 'Brand strategy and identity',
		actionLabel = '',
		actionLink = { type: 'none', target: '' },
		variant_tone = 'default',
		variant_layout = 'default',
		so_text,
		so_oi,
		so_editing,
		so_o = undefined,
		so_id = undefined,
		so_appear = undefined,
		so_stagger = undefined,
		so_eager = false,
		class: className = ''
	} = $props();

	/** The editor keeps an empty picture's place, to be filled; the published page closes it. */
	const shown = $derived(marks.filter((mark) => so_editing === true || has(mark.image)));
	const pictured = $derived(so_editing === true || has(image));
	const ratio = $derived(image?.width > 0 && image?.height > 0 ? image.width / image.height : undefined);
	/** Standing, a picture narrower than 3:4 may be a cut-out and is kept whole, as tall as its frame. A wider one would leave
	 *  empty ground over it, and a JPEG has no see-through ground to keep, so those fill the frame. */
	const fills = $derived(has(image) && (ratio > 0.745 || /\.jpe?g$/i.test(image.src)));
	/** A long heading, or one with a long word, takes a smaller size so that it holds its column. */
	const long = $derived(String(heading ?? '').length > 44 || /\S{12,}/.test(String(heading ?? '')));
	const action = $derived(has(actionLabel));
	const strip = $derived(has(note) || (action && (so_editing === true || has(actionLink))));
	const words = $derived(has(heading) || shown.length > 0 || (strip && variant_layout === 'standing'));
	/** Standing, a wide photo is as tall as its frame before it is cropped, so it is drawn nearly as wide as the page. */
	const broad = $derived(variant_layout === 'standing' && fills && ratio > 1);
	const linkName = (mark) => has(mark.label) ? mark.label : mark.image?.decorative ? '' : mark.image?.alt;
</script>

{#snippet closing()}
	<div class={['marks__strip', so_o?.strip]}>
		{#if has(note)}<p data-so-text={so_text?.('note')} class={['marks__note', so_o?.note]}>{note}</p>{/if}
		{#if action}<SoLink data-so-text={so_text?.('actionLabel')} link={actionLink} appearance="text" class={['marks__action', so_o?.action]}>{actionLabel}</SoLink>{/if}
	</div>
{/snippet}

<section class={['marks', 'so-section', `marks--tone-${variant_tone}`, `marks--layout-${variant_layout}`, 'marks--spacing-none', so_o?.root, className]} id={so_id} data-appear={so_appear} data-appear-stagger={so_stagger}>
	<div class={['marks__container', pictured && words && 'marks__container--pictured', pictured && shown.length > 0 && 'marks__container--stair', so_o?.container]} style:--marks-count={shown.length || 1}>
		{#if words}
			<div class={['marks__words', so_o?.words]}>
				{#if has(heading)}
					<svelte:element this={headingLevel} data-so-text={so_text?.('heading')} class={['marks__heading', long && 'marks__heading--long', so_o?.heading]}>{heading}</svelte:element>
				{/if}
				{#if strip && variant_layout === 'standing'}{@render closing()}{/if}
				{#if shown.length}
					<ul class={['marks__stair', so_o?.stair]} role="list">
						{#each marks as mark (mark.id)}
							{#if so_editing === true || has(mark.image)}
								<li class={['marks__step', mark.whole === true && 'marks__step--whole']}>
									{#if has(mark.link) && has(linkName(mark))}
										<SoLink link={mark.link} appearance="plain" class="marks__link" aria-label={linkName(mark)}>
											<SoImage image={mark.image} eager={so_eager} sizes={shown.length === 1 ? '60vw' : '(min-width: 768px) 30vw, 50vw'} class={['marks__mark', so_o?.mark, so_oi?.[mark.id]?.mark]} />
										</SoLink>
									{:else}
										<SoImage image={mark.image} eager={so_eager} sizes={shown.length === 1 ? '60vw' : '(min-width: 768px) 30vw, 50vw'} class={['marks__mark', so_o?.mark, so_oi?.[mark.id]?.mark]} />
									{/if}
								</li>
							{/if}
						{/each}
					</ul>
				{/if}
			</div>
		{/if}
		{#if pictured}
			<div class={['marks__figure', fills && 'marks__figure--fills', so_o?.figure]} style:--marks-ratio={ratio}>
				<SoImage {image} eager={so_eager} sizes={words && !broad ? '(min-width: 768px) 67vw, 100vw' : '100vw'} class={['marks__picture', so_o?.picture]} />
			</div>
		{/if}
	</div>
	{#if strip && variant_layout !== 'standing'}{@render closing()}{/if}
</section>

<style>
	.marks {
		--marks-edge: max(var(--so-container-gutter), (100% - var(--so-container-content)) / 2);
		padding-block: 0;
		/* A minimum height taller than the block centres it in the band; with none set, this does nothing. */
		align-content: center;
		background: var(--so-color-background);
		color: var(--so-color-text);
	}
	.marks:where(.marks--tone-muted) {
		background: var(--so-color-surface-alt);
	}
	.marks:where(.marks--tone-inverse) {
		background: var(--so-color-inverse);
		color: var(--so-color-on-inverse);
	}
	.marks__container {
		container-type: inline-size;
		--marks-picture-split: 7;
		display: grid;
		grid-template-columns: minmax(0, 1fr);
	}
	.marks__words {
		display: flex;
		flex-direction: column;
		justify-content: space-between;
		gap: var(--so-space-xl);
		min-inline-size: 0;
		padding-block-start: var(--so-space-xl);
	}
	.marks__words:where(:not(:has(.marks__stair))) {
		padding-block-end: var(--so-space-xl);
	}
	.marks__words:where(:not(:has(.marks__heading, .marks__strip))) {
		padding-block-start: 0;
		justify-content: flex-end;
	}
	.marks__heading {
		padding-inline: var(--so-container-gutter);
		font-family: var(--so-text-display-family);
		font-size: var(--so-text-display-size);
		line-height: var(--so-text-display-line-height);
		font-weight: var(--so-text-display-weight);
		letter-spacing: var(--so-text-display-tracking);
		text-transform: var(--so-text-display-transform, none);
		text-wrap: balance;
		overflow-wrap: break-word;
	}

	/* The stair: every square stands on the same line, each about half as wide again as the one before. */
	.marks__stair {
		display: flex;
		align-items: flex-end;
		flex-wrap: wrap;
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.marks__step {
		flex: 1 1 0;
		min-inline-size: 0;
	}
	/* When links are present, share the first 44px of each step before dividing the rest. Ease that
	   allowance back to zero as the stair widens, returning to the original proportions. */
	:where(.marks__stair:has(:global(.marks__link))) .marks__step {
		flex-basis: max(0px, 88px - 100% / var(--marks-count));
		min-inline-size: min(44px, 100% / var(--marks-count));
	}
	.marks__step:where(:only-child) {
		max-inline-size: min(60cqi, 28rem);
		margin-inline-start: auto;
	}
	.marks__step:where(:nth-last-child(1)) {
		flex-grow: 5;
	}
	.marks__step:where(:nth-last-child(2)) {
		flex-grow: 3.1;
	}
	.marks__step:where(:nth-last-child(3)) {
		flex-grow: 2;
	}
	.marks__step:where(:nth-last-child(4)) {
		flex-grow: 1.4;
	}
	:where(.marks__step) :global(.marks__link) {
		display: block;
	}
	:where(.marks__step) :global(.marks__mark) {
		display: block;
		inline-size: 100%;
		aspect-ratio: 1;
		object-fit: cover;
	}
	/* The square a whole mark stands on: a tint of the words' own colour, on every tone, until the owner gives it the mark's. */
	:where(.marks__step--whole) :global(.marks__mark) {
		padding-inline: 8%;
		background: color-mix(in srgb, currentColor 8%, transparent);
		object-fit: contain;
	}
	:where(.marks__step) :global(.marks__link:where(:focus-visible)) {
		position: relative;
		z-index: 1;
		outline-offset: -3px;
	}
	/* Against any artwork, one of these two rings stays visible, including at the page edge. */
	:where(.marks__step) :global(.marks__link:where(:focus-visible))::after {
		content: '';
		position: absolute;
		inset: 3px;
		border: 3px solid var(--so-color-background);
		outline: 3px solid var(--so-color-text);
	}

	.marks__figure {
		position: relative;
		min-block-size: 18rem;
	}
	:where(.marks__figure) :global(.marks__picture) {
		position: absolute;
		inset: 0;
		inline-size: 100%;
		block-size: 100%;
		object-fit: cover;
	}

	/* Standing: the cut-out on the stair's line, uncropped, beside the last square. */
	.marks__container:where(.marks--layout-standing *) {
		row-gap: var(--so-space-lg);
	}
	/* Where a picture sits along each side of its frame. With room to spare it goes to that end, and cropped it keeps its
	   middle: a percentage is of the room left over, which is below zero for a cropped picture and turns the comparison round.
	   The lengths keep Chromium from comparing the percentages before it knows the room. */
	.marks__figure:where(.marks--layout-standing *) {
		--marks-to-start: min(0%, 50% - 0.01px);
		--marks-to-end: max(100%, 50% + 0.01px);
	}
	:where(.marks--layout-standing .marks__figure) :global(.marks__picture) {
		/* A hair over the last square, so no line of the ground shows between them. */
		inset-inline-start: -2px;
		inline-size: calc(100% + 2px);
		max-inline-size: none;
		object-fit: contain;
		object-position: var(--marks-to-start) var(--marks-to-end);
	}
	:where(:global([dir='rtl']) .marks--layout-standing .marks__figure) :global(.marks__picture) {
		object-position: var(--marks-to-end) var(--marks-to-end);
	}
	:where(.marks--layout-standing .marks__container:not(.marks__container--stair)) :global(.marks__picture) {
		inset-inline-start: 0;
		inline-size: 100%;
		object-position: 50% var(--marks-to-end);
	}
	:where(.marks--layout-standing .marks__figure--fills) :global(.marks__picture) {
		object-fit: cover;
	}
	:where(.marks:not(.marks--layout-standing)) .marks__strip {
		--so-surface-ink: var(--so-color-on-brand);
		--so-surface-ink-secondary: currentColor;
		--so-surface-ink-secondary-edge: color-mix(in srgb, currentColor 56%, transparent);
	}
	.marks__strip {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		column-gap: var(--so-space-xl);
		padding-block: var(--so-space-md);
		padding-inline: var(--marks-edge);
		background: var(--so-color-brand);
		color: var(--so-color-on-brand);
	}
	.marks__strip:where(.marks--layout-standing *) {
		row-gap: 0;
		margin-block: 0 auto;
		padding-block: 0;
		padding-inline: var(--so-container-gutter);
		background: none;
		color: inherit;
	}
	:where(.marks--layout-standing .marks__heading) + .marks__strip {
		margin-block-start: calc(-1 * var(--so-space-lg));
	}
	.marks__note {
		font-family: var(--so-text-body-family);
		font-size: var(--so-text-body-size);
		line-height: var(--so-text-body-line-height);
	}
	:where(.marks__strip) :global(.marks__action) {
		--so-btn-arrow-room: 0px;
		display: inline-flex;
		padding: 0;
		border: 0;
		letter-spacing: var(--so-text-h3-tracking);
		text-transform: var(--so-text-h3-transform, none);
		align-items: center;
		min-block-size: 44px;
		min-inline-size: 44px;
		max-inline-size: 100%;
		font-family: var(--so-text-h3-family);
		font-size: var(--so-text-lead-size);
		line-height: 1.2;
		font-weight: var(--so-text-h3-weight);
		color: inherit;
		text-decoration: underline;
		text-decoration-thickness: 0.08em;
		text-underline-offset: 0.25em;
	}
	:where(.marks__strip) :global(.marks__action)::after {
		display: none;
	}
	@media (hover: hover) {
		:where(.marks__strip) :global(.marks__action:where(:hover)) {
			text-decoration-thickness: 0.16em;
		}
	}

	/* A phone keeps the whole climb on one line: the squares, then the cut-out. */
	@media (max-width: 767.98px) {
		.marks__container:where(.marks--layout-standing .marks__container--stair) {
			grid-template-columns: var(--marks-stair-share, 59%) minmax(0, 1fr);
			padding-block-start: var(--so-space-lg);
		}
		.marks__container:where(.marks--layout-standing .marks__container--stair:has(:global(.marks__link))) {
			/* Leave enough room for five separate targets and a rise to the last square. */
			--marks-stair-share: clamp(59%, var(--marks-count) * 44px + var(--so-space-xl), 78%);
		}
		.marks__words:where(.marks--layout-standing .marks__container--stair *) {
			display: contents;
		}
		.marks__heading:where(.marks--layout-standing *),
		.marks__strip:where(.marks--layout-standing *) {
			grid-column: 1 / -1;
		}
		:where(.marks--layout-standing .marks__container--stair .marks__heading) + .marks__strip {
			margin-block: calc(-1 * var(--so-space-md)) 0;
		}
		.marks__stair:where(.marks--layout-standing *) {
			grid-column: 1;
			align-self: end;
		}
		.marks__figure:where(.marks--layout-standing .marks__container--stair *) {
			grid-column: 2;
			align-self: end;
			inline-size: 100%;
			min-block-size: 0;
			aspect-ratio: 0.73;
		}
		/* With no stair to finish, the picture takes the page's width in its own shape, up to most of the screen's height. */
		.marks__figure:where(.marks--layout-standing .marks__container:not(.marks__container--stair) *) {
			min-block-size: min(max(18rem, 60svh), 100cqi / var(--marks-ratio, 1.5));
		}
	}

	@media (min-width: 768px) {
		.marks__strip:where(.marks--layout-standing *) {
			padding-inline: max(var(--so-container-gutter), (100vw - var(--so-container-content)) / 2) var(--so-space-lg);
		}
		.marks__container:where(.marks__container--pictured) {
			grid-template-columns: minmax(0, 1fr) calc(100% * var(--marks-picture-split) / 12);
		}
		.marks__words:where(:has(.marks__heading, .marks__strip)) {
			padding-block-start: var(--so-space-2xl);
		}
		.marks__heading {
			padding-inline: max(var(--so-container-gutter), (100vw - var(--so-container-content)) / 2) var(--so-space-lg);
			font-size: min(var(--so-text-display-size), 5.6cqi);
		}
		.marks__heading:where(.marks__heading--long) {
			font-size: min(var(--so-text-h1-size), 3.8cqi);
		}
		.marks__figure {
			min-block-size: clamp(28rem, min(100svh - 10.5rem, 72vw), 46rem);
		}
		.marks__figure:where(.marks--layout-standing *) {
			min-block-size: clamp(24rem, min(100svh - var(--so-header-offset, 4.5rem), 56cqi), 50rem);
		}
		/* Without marks there is only the heading and its link beside the picture: a shorter opening, the words at its middle. */
		.marks__figure:where(.marks--layout-standing .marks__container--pictured:not(.marks__container--stair) *) {
			min-block-size: clamp(18rem, min(100svh - var(--so-header-offset, 4.5rem), 38cqi), 32rem);
		}
		.marks__words:where(.marks--layout-standing .marks__container--pictured:not(.marks__container--stair) *) {
			justify-content: center;
		}
		.marks__strip:where(.marks--layout-standing .marks__container--pictured:not(.marks__container--stair) *) {
			margin-block-end: 0;
		}
	}
	@media (min-width: 768px) and (hover: hover) and (prefers-reduced-motion: no-preference) {
		:where(.marks__step) :global(.marks__mark) {
			transform-origin: 50% 100%;
			transform: scale(var(--marks-scale, 1));
			transition: transform 180ms cubic-bezier(0.2, 0, 0, 1);
		}
		.marks__step:where(:has(:global(.marks__link:hover))) {
			--marks-scale: 1.06;
		}
	}
</style>
