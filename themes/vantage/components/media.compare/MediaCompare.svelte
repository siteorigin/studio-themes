<script>

	import { has } from '../runtime/util.js';
	import SoImage from '../runtime/Image.svelte';
	import { visitorText } from '../runtime/visitor-text.js';

	let {
		eyebrow = '',
		heading = 'Glued or sewn',
		headingLevel = 'h2',
		lead = '',
		firstImage = { src: null, alt: '' },
		firstLabel = 'Glued',
		firstCaption = 'A glued spine is quicker and costs less, but the book will not stay open by itself.',
		secondImage = { src: null, alt: '' },
		secondLabel = 'Sewn',
		secondCaption = 'A sewn spine opens flat on the table and keeps its pages for a lifetime.',
		shape = 'landscape',
		imageFit = 'cover',
		startPosition = 50,
		dividerColor = 'var(--so-color-accent)',
		sliderLabel = 'Show more of the first picture',
		variant_tone = 'default',
		variant_layout = 'default',
		so_editing = false,
		so_text,
		so_o = undefined,
		so_id = undefined,
		so_appear = undefined,
		so_stagger = undefined,
		so_eager = false,
		class: className = ''
	} = $props();

	const text = visitorText();
	const first = $derived(has(firstImage) || has(firstLabel) || has(firstCaption));
	const second = $derived(has(secondImage) || has(secondLabel) || has(secondCaption));
	const reveal = $derived((variant_layout === 'default' || variant_layout === 'split') && has(firstImage) && has(secondImage));
	let position = $derived(Math.min(100, Math.max(0, startPosition)));
	/** How wide each picture is shown, for the browser to pick its file by. */
	const sizes = $derived(variant_layout === 'stack' ? 'auto, (min-width: 1280px) 1200px, 100vw' : variant_layout === 'default' && reveal ? 'auto, (min-width: 1280px) 1200px, 100vw' : 'auto, (min-width: 768px) 50vw, 100vw');
</script>

<section class={['compare', 'so-section', `compare--tone-${variant_tone}`, `compare--layout-${variant_layout}`, `compare--shape-${shape}`, `compare--fit-${imageFit}`, so_o?.root, className]} id={so_id} data-appear={so_appear} data-appear-stagger={so_stagger}>
	<div class={['compare__inner', so_o?.container]}>
		{#if has(eyebrow) || has(heading) || has(lead)}
			<div class={['compare__intro', so_o?.intro]}>
				{#if has(eyebrow)}<p data-so-text={so_text?.('eyebrow')} class="compare__eyebrow">{eyebrow}</p>{/if}
				{#if has(heading)}
					<svelte:element this={headingLevel} data-so-text={so_text?.('heading')} class={['compare__heading', so_o?.heading]}>{heading}</svelte:element>
				{/if}
				{#if has(lead)}<p data-so-text={so_text?.('lead')} class={['compare__lead', so_o?.lead]}>{lead}</p>{/if}
			</div>
		{/if}
		{#if first || second || so_editing}
			<div class={['compare__pair', so_o?.pair]} data-reveal={reveal || undefined} style:--compare-position={position + '%'}>
				{#if first || so_editing}
					<div class="compare__item">
						{#if has(firstImage) || so_editing}
							<div class={['compare__frame', 'compare__frame--first', so_o?.frame]}>
								<SoImage image={firstImage} eager={so_eager} {sizes} class={['compare__picture', so_o?.firstImage]} />
							</div>
						{/if}
						{#if has(firstLabel) || has(firstCaption)}
							<div class="compare__note compare__note--first">
								{#if has(firstLabel)}<p class={['compare__label', so_o?.firstLabel]} data-so-text={so_text?.('firstLabel')}>{firstLabel}</p>{/if}
								{#if has(firstCaption)}<p class={['compare__caption', so_o?.firstCaption]} data-so-text={so_text?.('firstCaption')}>{firstCaption}</p>{/if}
							</div>
						{/if}
					</div>
				{/if}
				{#if second || so_editing}
					<div class="compare__item">
						{#if has(secondImage) || so_editing}
							<div class={['compare__frame', 'compare__frame--second', so_o?.frame]}>
								<SoImage image={secondImage} eager={so_eager} {sizes} class={['compare__picture', so_o?.secondImage]} />
							</div>
						{/if}
						{#if has(secondLabel) || has(secondCaption)}
							<div class="compare__note compare__note--second">
								{#if has(secondLabel)}<p class={['compare__label', so_o?.secondLabel]} data-so-text={so_text?.('secondLabel')}>{secondLabel}</p>{/if}
								{#if has(secondCaption)}<p class={['compare__caption', so_o?.secondCaption]} data-so-text={so_text?.('secondCaption')}>{secondCaption}</p>{/if}
							</div>
						{/if}
					</div>
				{/if}
				{#if reveal}
					<div class="compare__slider" style:--compare-color={dividerColor}>
						<span class="compare__seam" aria-hidden="true"></span>
						<span class="compare__handle" aria-hidden="true">
							<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
								<path d="M9 7l-5 5 5 5m6-10 5 5-5 5" />
							</svg>
						</span>
						<input
							class="compare__range"
							type="range"
							aria-label={has(sliderLabel) ? sliderLabel : text().imagePrevious}
							min="0"
							max="100"
							step="1"
							aria-valuetext={position + '%'}
							value={position}
							oninput={(event) => (position = event.currentTarget.valueAsNumber)}
						/>
					</div>
				{/if}
			</div>
		{/if}
	</div>
</section>

<style>
	/* Each tone paints its ground; the handle's ring and an empty frame take their colours from it. */
	.compare {
		--compare-ground: var(--so-color-background);
		--compare-empty: var(--so-color-surface-alt);
		--compare-rule: var(--so-color-border);
		--compare-handle: 3.5rem;
		background-color: var(--compare-ground);
		color: var(--so-color-text);
		padding-block: var(--so-space-section);
	}
	.compare:where(.compare--tone-muted) { --compare-ground: var(--so-color-surface-alt); --compare-empty: var(--so-color-background); }
	.compare:where(.compare--tone-inverse) {
		--compare-ground: var(--so-color-inverse);
		--compare-empty: color-mix(in srgb, var(--so-color-on-inverse) 10%, var(--so-color-inverse));
		--compare-rule: color-mix(in srgb, var(--so-color-on-inverse) 18%, transparent);
		color: var(--so-color-on-inverse);
	}
	.compare:where(:not(:has(.compare__intro, .compare__pair))) { display: none; }
	.compare__inner {
		--compare-share: 6;
		container: comparison / inline-size;
		display: flex;
		flex-direction: column;
		row-gap: var(--so-space-2xl);
		max-width: calc(var(--so-container-content) + 2 * var(--so-container-gutter));
		margin-inline: auto;
		padding-inline: var(--so-container-gutter);
	}

	.compare__intro { display: flex; flex-direction: column; gap: var(--so-space-md); max-width: 40rem; }
	.compare__eyebrow { margin: 0; color: var(--so-color-brand); font-size: var(--so-text-eyebrow-size); font-weight: var(--so-text-eyebrow-weight); letter-spacing: var(--so-text-eyebrow-tracking); text-transform: var(--so-text-eyebrow-transform); }
	:where(.compare--tone-inverse) .compare__eyebrow { color: var(--so-color-accent); }
	.compare__heading { margin: 0; max-width: 18em; font-family: var(--so-text-h2-family); font-size: var(--so-text-h2-size); font-weight: var(--so-text-h2-weight); line-height: var(--so-text-h2-line-height); letter-spacing: var(--so-text-h2-tracking); text-wrap: balance; }
	.compare__lead { margin: 0; max-width: 34em; font-size: var(--so-text-lead-size); line-height: var(--so-text-lead-line-height); text-wrap: pretty; }

	/* The pictures: one column, or two once the section has the room. */
	.compare__pair { display: grid; grid-template-columns: minmax(0, 1fr); align-items: start; gap: var(--so-space-xl) var(--so-grid-gutter); }
	@container comparison (min-width: 36rem) {
		:where(.compare--layout-default, .compare--layout-split, .compare--layout-pair) .compare__pair:where(:has(.compare__item + .compare__item)) { grid-template-columns: repeat(2, minmax(0, 1fr)); }
	}
	/* Slider beside text: the introduction in a column, the comparison beside it. */
	:where(.compare--layout-split) .compare__inner:where(:has(> .compare__intro + .compare__pair)) {
		--compare-columns: max(2, var(--so-grid-columns));
		--compare-span: round(max(1, min(var(--compare-columns) - 1, var(--compare-columns) * var(--compare-share) / 12)), 1);
		display: grid;
		grid-auto-columns: minmax(0, 1fr);
		column-gap: var(--so-grid-gutter);
		align-items: center;
	}
	@container comparison (min-width: 52rem) {
		:where(.compare--layout-split) .compare__intro:where(:has(+ .compare__pair)) { grid-column: 1 / span var(--compare-span); padding-inline-end: var(--so-space-xl); }
		:where(.compare--layout-split .compare__intro) + .compare__pair { grid-column: calc(1 + var(--compare-span)) / span calc(var(--compare-columns) - var(--compare-span)); }
	}
	.compare__item { display: grid; grid-template-columns: minmax(0, 1fr); gap: var(--so-space-md); }
	.compare__frame {
		aspect-ratio: 3 / 2;
		overflow: clip;
		border-radius: var(--so-radius-picture, 0);
		background: var(--compare-empty);
	}
	:where(.compare--shape-square) .compare__frame { aspect-ratio: 1; }
	:where(.compare--shape-wide) .compare__frame { aspect-ratio: 16 / 9; }
	:where(.compare--shape-portrait) .compare__frame { aspect-ratio: 4 / 5; }
	:where(.compare__frame) :global(.compare__picture) { display: block; width: 100%; height: 100%; object-fit: cover; }

	:where(.compare--fit-contain) .compare__frame {
		display: grid;
		place-items: center;
		background: var(--so-color-product-image, var(--so-color-background));
	}
	:where(.compare--fit-contain .compare__frame) :global(.compare__picture) {
		width: 90%;
		height: 90%;
		object-fit: contain;
	}

	/* In paired views the picture and its caption read together without a rule. */
	.compare__note { display: grid; grid-template-columns: minmax(0, 1fr); gap: var(--so-space-2xs); max-width: 36em; padding-block-start: var(--so-space-md); border-block-start: 1px solid var(--compare-rule); }
	:where(.compare--layout-pair .compare__frame) + .compare__note { padding-block-start: 0; border-block-start: 0; }
	.compare__label { margin: 0; font-size: var(--so-text-eyebrow-size); font-weight: var(--so-text-eyebrow-weight); line-height: var(--so-text-eyebrow-line-height); letter-spacing: var(--so-text-eyebrow-tracking); text-transform: var(--so-text-eyebrow-transform); }
	.compare__caption { margin: 0; color: var(--so-color-muted); text-wrap: pretty; }
	:where(.compare--tone-inverse) .compare__caption { color: color-mix(in srgb, currentColor 78%, transparent); }
	.compare__slider { display: none; }

	/* With the page's script, the two frames lie one over the other and the first is cut at the seam. Both have the same
	   shape, so a move changes only where the cut falls, never the crop. */
	@media screen {
		:where(:global(.so-js)) .compare__pair:where([data-reveal]) { position: relative; isolation: isolate; row-gap: var(--so-space-md); }
		:where(:global(.so-js) .compare__pair[data-reveal]) .compare__item { display: contents; }
		:where(:global(.so-js) .compare__pair[data-reveal]) .compare__frame { grid-area: 1 / 1 / 2 / -1; width: 100%; }
		:where(:global(.so-js) .compare__pair[data-reveal]) .compare__frame--first { z-index: 1; clip-path: inset(0 calc(100% - var(--compare-position)) 0 0); }
		:where(:global(.so-js) .compare__pair[data-reveal]) .compare__frame--first:where(:dir(rtl)) { clip-path: inset(0 0 0 calc(100% - var(--compare-position))); }
		:where(:global(.so-js)) .compare__slider { display: block; position: relative; grid-area: 1 / 1 / 2 / -1; align-self: stretch; z-index: 2; }
		@container comparison (min-width: 36rem) {
			:where(:global(.so-js) .compare__pair[data-reveal]) .compare__note--second { grid-column: 2; }
		}
	}
	.compare__range {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		margin: 0;
		opacity: 0;
		cursor: ew-resize;
		touch-action: pan-y pinch-zoom;
	}
	.compare__seam {
		position: absolute;
		inset-block: 0;
		inset-inline-start: clamp(1px, var(--compare-position), 100% - 1px);
		width: 2px;
		margin-inline-start: -1px;
		background: var(--compare-color, var(--so-color-accent));
	}

	.compare__handle {
		position: absolute;
		inset-block-start: 50%;
		inset-inline-start: clamp(calc(var(--compare-handle) * 0.3), var(--compare-position), 100% - var(--compare-handle) * 0.3);
		display: grid;
		place-content: center;
		width: calc(var(--compare-handle) * 0.6);
		aspect-ratio: 1;
		translate: -50% -50%;
		border-radius: 0;
		background: var(--so-color-inverse);
		color: var(--so-color-on-inverse);
		box-shadow: 0 0 0 3px var(--compare-ground);
	}
	.compare__handle:where(:dir(rtl)) { translate: 50% -50%; }
	:where(.compare--tone-inverse) .compare__handle { background: var(--so-color-accent); color: var(--so-color-inverse); }
	:where(.compare__handle) svg { display: block; width: 1.25rem; height: 1.25rem; }
	:where(.compare__slider:has(:focus-visible)) .compare__handle { outline: 2px solid var(--so-color-focus); outline-offset: calc(3px + 2px); }
	:where(.compare--tone-inverse .compare__slider:has(:focus-visible)) .compare__handle { outline-color: var(--so-color-accent); }
	@media (forced-colors: active) {
		:where(.compare__slider:has(:focus-visible)) .compare__handle { outline-color: Highlight; }
	}
</style>
