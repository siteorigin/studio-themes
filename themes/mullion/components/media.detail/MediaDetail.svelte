<script>
	/**
	 * A complete plate and a set of observations. Each one can enlarge a
	 * different part of the plate or supply a separate photograph. The
	 * outline on the original and the enlargement share the same bounds.
	 * Printing and pages without scripts lay out all the notes together.
	 */
	import { activeItem, has, itemKey, tabKey } from '../runtime/util.js';
	import SoAction from '../runtime/Action.svelte';
	import SoImage from '../runtime/Image.svelte';
	import SoLink from '../runtime/Link.svelte';

	let {
		eyebrow = '',
		heading = 'A closer look',
		headingLevel = 'h2',
		lead = '',
		image,
		caption = '',
		openImage = true,
		linkLabel = '',
		link = null,
		details,
		guide = true,
		selector = 'numbers',
		start = 1,
		listLabel = 'Details',
		variant_layout = 'side',
		variant_shape = 'square',
		variant_tone = 'default',
		so_text,
		so_oi,
		so_o,
		so_id,
		so_editing,
		so_eager,
		so_appear,
		so_stagger,
		class: className = ''
	} = $props();

	const uid = $props.id();
	const intro = $derived(has(heading) || has(eyebrow) || has(lead));
	// One level below the section, as Studio writes it in the page outline.
	const itemHeading = $derived(`h${Math.min(Number(/^h([1-6])$/.exec(headingLevel)?.[1] ?? 2) + 1, 6)}`);
	const filled = (item) => has(item.title) || has(item.note) || has(item.image);
	const notes = $derived((details ?? []).filter(filled));
	const picture = $derived(has(image));
	const empty = $derived(!picture && !intro && !notes.length && !(has(linkLabel) && has(link)));
	const switchable = $derived(notes.length > 1 && variant_layout !== 'open' && (picture || notes.some((item) => has(item.image))));

	let chosen = $state(null);
	const active = $derived(activeItem(notes, chosen, Math.max(0, Math.floor(start) - 1)));
	const selected = $derived(notes.find((item) => item.id === active));
	const number = (item) => String(notes.indexOf(item) + 1).padStart(2, '0');
	const tabId = (item) => `${uid}-tab-${itemKey(item.id)}`;
	const panelId = (item) => `${uid}-panel-${itemKey(item.id)}`;

	// Photo coordinates always start at the top left of the image, including
	// on right-to-left pages. Fit the largest rectangle of the chosen shape
	// before applying the magnification, and stop at each edge of the picture.
	const clamp = (value, low, high) => Math.max(low, Math.min(high, value));
	const ratio = $derived(image?.width > 0 && image?.height > 0 ? image.width / image.height : 0);
	const shape = $derived(variant_shape === 'wide' ? 1.5 : variant_shape === 'portrait' ? 0.8 : 1);
	const area = (item) => {
		const zoom = clamp(Number(item.zoom) || 2, 1, 6);
		const width = Math.min(1, shape / (ratio || shape)) / zoom;
		const height = Math.min(1, (ratio || shape) / shape) / zoom;
		const x = clamp(Number(item.x ?? 50) / 100 - width / 2, 0, 1 - width);
		const y = clamp(Number(item.y ?? 50) / 100 - height / 2, 0, 1 - height);
		return { x, y, width, height };
	};
	const marker = $derived(guide && variant_layout !== 'open' && ratio && selected && !has(selected.image) ? area(selected) : null);

	// Ask for one large source for both the original and its enlargements.
	// Changing tabs can reuse the picture the visitor has already seen.
	const sizes = $derived(notes.some((item) => !has(item.image)) ? '1600px' : '(min-width: 1280px) 1200px, 100vw');
</script>

<section
	class={['study', 'so-section', `study--tone-${variant_tone}`, `study--layout-${variant_layout}`, `study--shape-${variant_shape}`, !switchable && 'study--static', so_o?.root, className]}
	id={so_id} hidden={empty && !so_editing} data-appear={so_appear} data-appear-stagger={so_stagger}
>
	<div class={['study__inner', so_o?.container]}>
		{#if intro}
			<div class={['study__intro', so_o?.intro]}>
				{#if has(eyebrow)}<p data-so-text={so_text?.('eyebrow')} class={['study__eyebrow', so_o?.eyebrow]}>{eyebrow}</p>{/if}
				{#if has(heading)}
					<svelte:element this={headingLevel} data-so-text={so_text?.('heading')} class={['study__heading', so_o?.heading]}>{heading}</svelte:element>
				{/if}
				{#if has(lead)}<p data-so-text={so_text?.('lead')} class={['study__lead', so_o?.lead]}>{lead}</p>{/if}
			</div>
		{/if}
		{#if picture || notes.length || so_editing}
			<div class={['study__pair', so_o?.pair]}>
				{#if picture || so_editing}
					<div class={['study__plate', so_o?.plate]} style:--picture-shape={ratio || undefined}>
						<SoAction mode={openImage ? 'image' : 'none'} {image} group={[uid, 'plate']}>
							<figure class="study__figure">
								<div class="study__mount">
									<div class="study__art" dir="ltr">
										<SoImage {image} {sizes} eager={so_eager} class={['study__original', so_o?.original]} />
										{#if marker}
											<span
												class="study__guide"
												aria-hidden="true"
												style:--from-start={marker.x}
												style:--from-top={marker.y}
												style:--extent={marker.width}
												style:--depth={marker.height}
											></span>
										{/if}
									</div>
								</div>
								{#if has(caption)}
									<figcaption class={['study__caption', so_o?.caption]} data-so-text={so_text?.('caption')}>{caption}</figcaption>
								{/if}
							</figure>
						</SoAction>
						<!-- Beside the picture's own link, never inside it: the picture opens at full size, this leads to the project. -->
						{#if has(linkLabel)}<SoLink data-so-text={so_text?.('linkLabel')} {link} appearance="text" class={['study__link', so_o?.link]}>{linkLabel}</SoLink>{/if}
					</div>
				{/if}
				{#if notes.length}
					<div class={['study__rail', so_o?.rail]} style:--detail-shape={shape}>
						{#if switchable}
							<div class={['study__list', 'so-tablist', so_o?.list]} role="tablist" aria-label={has(heading) ? heading : has(listLabel) ? listLabel : 'Details'}>
								{#each notes as item (item.id)}
									<SoLink
										so_control
										appearance="plain"
										class={['study__tab', so_o?.tab]}
										role="tab"
										id={tabId(item)}
										aria-label={selector === 'numbers' && has(item.title) ? number(item) + ' ' + item.title : undefined}
										aria-selected={active === item.id}
										aria-controls={panelId(item)}
										tabindex={active === item.id ? 0 : -1}
										onclick={() => (chosen = item.id)}
										onkeydown={tabKey}
									>{selector === 'titles' && has(item.title) ? item.title : number(item)}</SoLink>
								{/each}
							</div>
						{/if}
						<div class={['study__notes', so_o?.notes]}>
							{#each details as item (item.id)}
								{#if filled(item)}
									<div
										id={panelId(item)}
										class={['study__panel', switchable && active !== item.id && 'so-state-off', so_o?.panel, so_oi?.[item.id]?.panel]}
										role={switchable ? 'tabpanel' : undefined}
										aria-labelledby={switchable ? tabId(item) : undefined}
										tabindex={switchable ? 0 : undefined}
									>
										{#if has(item.image)}
											<div class="study__window">
												<SoImage image={item.image} eager={so_eager && !picture && item === selected} sizes="(min-width: 768px) 36vw, 100vw" class={['study__detail', so_o?.detail, so_oi?.[item.id]?.detail]} />
											</div>
										{:else if picture}
											{@const frame = area(item)}
											<div
												class="study__window"
												dir="ltr"
												aria-hidden="true"
												style:--x={frame.x}
												style:--y={frame.y}
												style:--wide={frame.width}
												style:--high={frame.height}
											>
												<SoImage image={{ ...image, decorative: true }} {sizes} class="study__detail study__enlargement" />
											</div>
										{/if}
										{#if has(item.title) || has(item.note)}
											<div class={['study__label', so_o?.label, so_oi?.[item.id]?.label]}>
												{#if has(item.title)}
													<svelte:element this={itemHeading} class={['study__title', so_o?.title, so_oi?.[item.id]?.title]} data-so-text={so_text?.('details.title', item.id)}>{item.title}</svelte:element>
												{/if}
												{#if has(item.note)}
													<p class={['study__text', so_o?.text, so_oi?.[item.id]?.text]} data-so-text={so_text?.('details.note', item.id)}>{item.note}</p>
												{/if}
											</div>
										{/if}
									</div>
								{/if}
							{/each}
						</div>
					</div>
				{/if}
			</div>
		{/if}
		<!-- With no picture to stand under, it follows the details. -->
		{#if !picture && !so_editing && has(linkLabel)}<SoLink data-so-text={so_text?.('linkLabel')} {link} appearance="text" class={['study__link', so_o?.link]}>{linkLabel}</SoLink>{/if}
	</div>
</section>

<style>
	.study {
		--study-quiet: var(--so-color-muted);
		--study-rule: var(--so-color-border);
		padding-block: var(--nested-band, var(--so-space-section));
		padding-inline: var(--nested-band, var(--so-container-gutter));
		background: var(--nested-ground, var(--so-color-background));
		color: var(--so-color-text);
		align-content: center;
		overflow-wrap: anywhere;
	}
	.study:where(.study--tone-muted) {
		background: var(--so-color-surface-alt);
	}
	.study:where(.study--tone-inverse) {
		--study-quiet: color-mix(in srgb, var(--so-color-on-inverse) 72%, var(--so-color-inverse));
		--study-rule: color-mix(in srgb, var(--so-color-on-inverse) 22%, transparent);
		background: var(--so-color-inverse);
		color: var(--so-color-on-inverse);
	}
	.study__inner {
		container: study / inline-size;
		display: flex;
		flex-direction: column;
		gap: var(--so-space-xl);
		width: 100%;
		max-width: var(--so-container-content);
		margin-inline: auto;
	}
	.study__intro {
		display: flex;
		flex-direction: column;
		gap: var(--so-space-xs);
	}
	.study__eyebrow {
		font-family: var(--so-text-eyebrow-family);
		font-size: var(--so-text-eyebrow-size);
		line-height: var(--so-text-eyebrow-line-height);
		font-weight: var(--so-text-eyebrow-weight);
		letter-spacing: var(--so-text-eyebrow-tracking);
		text-transform: var(--so-text-eyebrow-transform, none);
		color: var(--study-quiet);
	}
	.study__heading {
		max-width: 20em;
		font-family: var(--so-text-h2-family);
		font-size: var(--so-text-h2-size);
		line-height: var(--so-text-h2-line-height);
		font-weight: var(--so-text-h2-weight);
		letter-spacing: var(--so-text-h2-tracking);
		text-transform: var(--so-text-h2-transform, none);
		text-wrap: balance;
	}
	.study__lead {
		max-width: 38em;
		font-family: var(--so-text-lead-family);
		font-size: var(--so-text-lead-size);
		line-height: var(--so-text-lead-line-height);
		font-weight: var(--so-text-lead-weight);
		letter-spacing: var(--so-text-lead-tracking);
		color: var(--study-quiet);
	}

	/* The original image keeps its own ratio, including a very tall print.
	   Put the mat outside its coordinate system. */
	.study__pair {
		--study-share: 8;
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		align-items: start;
		gap: var(--so-space-lg) var(--so-grid-gutter);
	}
	.study__plate {
		min-width: 0;
		width: 100%;
		--study-limit: calc(80svh * var(--picture-shape, 2));
		max-width: max(18rem, var(--study-limit));
		margin: 0 auto;
	}
	.study__figure {
		margin: 0;
	}
	/* The mark sits below the plate, clear of any part of the picture a
	   note might enlarge, even when there is no caption. */
	:where(.study__plate) > :global(.so-action--image)::after {
		inset-block: auto 0.2em;
		inset-inline-end: 0;
		width: 0.875rem;
		height: 0.875rem;
		border-radius: 0;
		background: linear-gradient(currentColor, currentColor);
		mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='2' stroke-linecap='square'%3E%3Cpath d='M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7'/%3E%3C/svg%3E") center / contain no-repeat;
		opacity: 0.78;
	}
	:where(.study__plate > :global(.so-action--image)) .study__caption {
		padding-inline-end: var(--so-space-lg);
	}
	:where(.study__plate > :global(.so-action--image)) .study__figure:where(:not(:has(.study__caption))) {
		padding-block-end: var(--so-space-lg);
	}
	.study__mount {
		max-width: var(--study-limit);
		margin-inline: auto;
		padding: min(var(--so-space-mount, 0px), 2.75rem);
		background: var(--so-color-mount, transparent);
	}
	.study__art,
	.study__window {
		position: relative;
		--so-space-mount: 0px;
		--so-color-mount: transparent;
	}
	:where(.study__art) :global(.study__original) {
		display: block;
		width: 100%;
		height: auto;
	}
	.study__guide {
		position: absolute;
		inset-inline-start: calc(var(--from-start) * 100%);
		inset-block-start: calc(var(--from-top) * 100%);
		width: calc(var(--extent) * 100%);
		height: calc(var(--depth) * 100%);
		pointer-events: none;
		box-sizing: border-box;
		border: 1px solid var(--so-color-surface);
		outline: 1px solid var(--so-color-text);
		outline-offset: -2px;
	}
	.study__caption,
	:where(.study__list) :global(.study__tab) {
		font-family: var(--so-text-small-family);
		font-size: var(--so-text-small-size);
		line-height: var(--so-text-small-line-height);
		font-weight: var(--so-text-small-weight);
		letter-spacing: var(--so-text-small-tracking);
		color: var(--study-quiet);
	}
	.study__caption {
		max-width: 50em;
		margin-block-start: var(--so-space-sm);
	}

	:where(.study__plate) > :global(.study__link) {
		margin-block-start: var(--so-space-xs);
	}

	/* The index stays above the selected detail, so a longer explanation
	   cannot push its controls away. */
	.study__rail {
		container: observations / inline-size;
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		align-content: start;
		gap: var(--so-space-md);
		min-width: 0;
	}
	.study__list {
		display: flex;
		flex-wrap: wrap;
		align-items: stretch;
		border-block-start: 1px solid currentColor;
	}
	:where(.study__list) :global(.study__tab) {
		display: grid;
		place-items: center;
		min-height: 44px;
		min-width: 44px;
		max-width: 100%;
		text-align: start;
		font-variant-numeric: tabular-nums;
		white-space: normal;
		cursor: pointer;
	}
	.study__panel,
	.study__notes {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		align-content: start;
		align-items: start;
		gap: var(--so-space-lg);
		min-width: 0;
	}
	.study__panel {
		gap: var(--so-space-md);
		break-inside: avoid;
	}
	.study__window {
		width: 100%;
		aspect-ratio: var(--detail-shape);
		overflow: hidden;
	}
	:where(.study__window) :global(.study__detail) {
		position: absolute;
		inset: 0;
		display: block;
		width: 100%;
		height: 100%;
		object-fit: contain;
	}
	/* At x and y on the source, the enlargement starts exactly at the
	   opening's edge. The detail is decorative because the original plate
	   already carries its description and the note explains the selection. */
	:where(.study__window) :global(.study__enlargement) {
		inset: auto;
		inset-inline-start: calc(-100% * var(--x) / var(--wide));
		inset-block-start: calc(-100% * var(--y) / var(--high));
		width: calc(100% / var(--wide));
		max-width: none;
		height: calc(100% / var(--high));
		max-height: none;
		object-fit: cover;
	}
	.study__label {
		display: flex;
		flex-direction: column;
		gap: var(--so-space-xs);
	}
	.study__label:where(:only-child) {
		border-block-start: 1px solid var(--study-rule);
		padding-block-start: var(--so-space-md);
	}
	.study__title {
		font-family: var(--so-text-h3-family);
		font-size: var(--so-text-h3-size);
		line-height: var(--so-text-h3-line-height);
		font-weight: var(--so-text-h3-weight);
		letter-spacing: var(--so-text-h3-tracking);
		text-transform: var(--so-text-h3-transform, none);
	}
	.study__text {
		max-width: 40em;
		color: var(--study-quiet);
	}

	@container study (min-width: 46rem) {
		:where(.study--layout-side) .study__pair:where(:has(.study__plate):has(.study__rail)) {
			grid-template-columns: calc((100% - var(--so-grid-gutter)) * var(--study-share) / 12) minmax(0, 1fr);
		}
	}
	@container observations (min-width: 32rem) {
		.study__panel:where(:has(.study__window):has(.study__label)) {
			grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
			column-gap: var(--so-grid-gutter);
		}
		.study__window:where(:only-child) {
			max-width: 32rem;
		}
		:where(.study--layout-open) .study__notes,
		:where(.study--static .study__pair:not(:has(.study__plate))) .study__notes {
			grid-template-columns: repeat(auto-fit, minmax(min(100%, 19rem), 1fr));
			column-gap: var(--so-grid-gutter);
		}
		:where(.study--layout-open) .study__panel {
			grid-template-columns: minmax(0, 1fr);
		}
	}
	:where(:global(:root:not(.so-js))) .study__guide {
		display: none;
	}
	@media print {
		:where(.study__plate) > :global(.so-action--image)::after {
			display: none;
		}
		:where(.study__plate > :global(.so-action--image)) .study__figure:where(:not(:has(.study__caption))) {
			padding-block-end: 0;
		}
		.study__guide {
			display: none;
		}
		.study__pair {
			grid-template-columns: minmax(0, 1fr);
		}
		/* Keep a set of details on one sheet wherever possible. */
		.study__notes {
			break-inside: avoid;
		}
		@container observations (min-width: 32rem) {
			:where(.study:not(.study--layout-open)) .study__panel:where(:has(.study__window):has(.study__label)) {
				grid-template-columns: minmax(0, 1fr) minmax(0, 2fr);
			}
		}
	}
</style>
