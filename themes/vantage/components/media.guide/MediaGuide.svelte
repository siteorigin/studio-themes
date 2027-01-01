<script>

	import { activeItem, has, itemKey, stepItem, tabKey } from '../runtime/util.js';
	import { fill, visitorText } from '../runtime/visitor-text.js';
	import SoImage from '../runtime/Image.svelte';
	import SoLink from '../runtime/Link.svelte';

	let {
		eyebrow = '',
		heading = 'The parts of a sewn book',
		headingLevel = 'h2',
		lead = '',
		image = { src: null, alt: '' },
		caption = '',
		notes,
		controlsLabel = 'Picture details',
		placement = 'auto',
		startNote = 1,
		variant_tone = 'default',
		variant_layout = 'default',
		so_editing = false,
		so_text,
		so_o = undefined,
		so_oi,
		so_id = undefined,
		so_appear = undefined,
		so_stagger = undefined,
		so_eager = false,
		class: className = ''
	} = $props();

	const uid = $props.id();
	const text = visitorText();
	const itemHeading = $derived(`h${Math.min(Number(/^h([1-6])$/.exec(headingLevel)?.[1] ?? 2) + 1, 6)}`);
	const points = $derived((notes ?? []).filter((item) => has(item.title)));
	const interactive = $derived(has(image) && points.length > 1);
	const tabId = (item) => `${uid}-point-${itemKey(item.id)}`;
	const panelId = (item) => `${uid}-note-${itemKey(item.id)}`;
	let chosen = $state(null);
	const open = $derived(activeItem(points, chosen, Math.max(0, startNote - 1)));

	// Test the actual touch targets, including where a number pulls in from an edge. Positions describe the picture
	// itself and stay physical on right-to-left pages.
	let width = $state(0);
	let height = $state(0);
	const index = $derived(points.findIndex((item) => item.id === open));
	const selected = $derived(points[index]);
	const at = (percent, size) => Math.max(26, Math.min(size - 26, (size * percent) / 100));
	const below = $derived.by(() => {
		if (placement === 'below') return true;
		if (width < 160 || height < 100) return true;
		const centres = points.map((item) => ({ x: at(item.x, width), y: at(item.y, height) }));
		return centres.some((a, i) => centres.some((b, j) => i < j && Math.abs(a.x - b.x) < 56 && Math.abs(a.y - b.y) < 56));
	});
	/** How wide the picture is shown, for the browser to pick its file by. */
	const sizes = $derived(variant_layout === 'stack' ? 'auto, (min-width: 1280px) 1200px, 100vw' : 'auto, (min-width: 768px) 58vw, 100vw');
</script>

<section
	class={['guide', 'so-section', `guide--tone-${variant_tone}`, `guide--layout-${variant_layout}`, so_o?.root, className]}
	id={so_id} data-appear={so_appear} data-appear-stagger={so_stagger}
>
	<div class={['guide__inner', so_o?.container]}>
		{#if has(eyebrow) || has(heading) || has(lead)}
			<div class={['guide__intro', so_o?.intro]}>
				{#if has(eyebrow)}<p data-so-text={so_text?.('eyebrow')} class="guide__eyebrow">{eyebrow}</p>{/if}
				{#if has(heading)}
					<svelte:element this={headingLevel} data-so-text={so_text?.('heading')} class={['guide__heading', so_o?.heading]}>{heading}</svelte:element>
				{/if}
				{#if has(lead)}<p data-so-text={so_text?.('lead')} class={['guide__lead', so_o?.lead]}>{lead}</p>{/if}
			</div>
		{/if}
		{#if has(image) || points.length || so_editing}
			<div class={['guide__spread', so_o?.spread]}>
				{#if has(image) || so_editing}
					<div class={['guide__picture', so_o?.picture]}>
						<div class="guide__stage" data-below={below || undefined}>
							<div class={['guide__frame', so_o?.frame]} bind:clientWidth={width} bind:clientHeight={height}>
								<SoImage {image} eager={so_eager} {sizes} class="guide__image" />
								{#if selected && (below || !interactive)}
									<span class="guide__point" aria-hidden="true" style:--pin-x={selected.x + '%'} style:--pin-y={selected.y + '%'}></span>
								{/if}
							</div>
							{#if interactive}
								<div class={['guide__numbers', 'so-tablist', `guide__numbers--${placement}`]} role="tablist" aria-label={has(controlsLabel) ? controlsLabel : points[0].title}>
									{#each points as item, i (item.id)}
										<button
											type="button"
											role="tab"
											class="guide__pin"
											id={tabId(item)}
											aria-selected={open === item.id}
											aria-controls={panelId(item)}
											aria-label={`${i + 1}. ${item.title}`}
											tabindex={open === item.id ? 0 : -1}
											style:--pin-x={item.x + '%'}
											style:--pin-y={item.y + '%'}
											onclick={() => (chosen = item.id)}
											onkeydown={tabKey}
										>{i + 1}</button>
									{/each}
								</div>
							{/if}
						</div>
						{#if has(caption)}<p class={['guide__caption', so_o?.caption]} data-so-text={so_text?.('caption')}>{caption}</p>{/if}
					</div>
				{/if}
				{#if points.length}
					<div class={['guide__notebook', so_o?.notebook]}>
						{#if interactive}
							<div class="guide__controls">
								<button type="button" class="so-carousel__step" aria-label={text().carouselPrevious} aria-disabled={index === 0} onclick={() => (chosen = stepItem(points, open, -1, false))}>
									<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 18-6-6 6-6" /></svg>
								</button>
								<span class="so-carousel__status" role="status">{fill(text().imageCount, { index: index + 1, count: points.length })}</span>
								<button type="button" class="so-carousel__step" aria-label={text().carouselNext} aria-disabled={index === points.length - 1} onclick={() => (chosen = stepItem(points, open, 1, false))}>
									<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 18 6-6-6-6" /></svg>
								</button>
							</div>
						{/if}
						{#each points as item, i (item.id)}
							<!-- svelte-ignore a11y_no_noninteractive_tabindex (Only a tabpanel is a focus stop, and only when it has a tab.) -->
							<div
								class={['guide__note', interactive && open !== item.id && 'so-state-off', so_o?.note, so_oi?.[item.id]?.note]}
								id={panelId(item)}
								role={interactive ? 'tabpanel' : undefined}
								aria-labelledby={interactive ? tabId(item) : undefined}
								tabindex={interactive ? 0 : undefined}
							>
								<span class="guide__number" aria-hidden="true" dir="ltr">{i + 1} / {points.length}</span>
								<svelte:element this={itemHeading} class={['guide__title', so_o?.title, so_oi?.[item.id]?.title]} data-so-text={so_text?.('notes.title', item.id)}>{item.title}</svelte:element>
								{#if has(item.description)}<p class={['guide__description', so_o?.description, so_oi?.[item.id]?.description]} data-so-text={so_text?.('notes.description', item.id)}>{item.description}</p>{/if}
								{#if has(item.actionLabel) && (has(item.actionLink) || so_editing)}
									<SoLink link={item.actionLink} appearance="text" class={['guide__action', so_o?.action, so_oi?.[item.id]?.action]} data-so-text={so_text?.('notes.actionLabel', item.id)}>{item.actionLabel}</SoLink>
								{/if}
							</div>
						{/each}
					</div>
				{/if}
			</div>
		{/if}
	</div>
</section>

<style>
	/* Each tone paints its ground; the notes' hairlines and an empty frame take their colours from it. */
	.guide {
		--guide-empty: var(--so-color-surface-alt);
		--guide-rule: var(--so-color-border);
		--guide-pin: 2.75rem;
		background-color: var(--so-color-background);
		color: var(--so-color-text);
		padding-block: var(--so-space-section);
	}
	.guide:where(.guide--tone-muted) { --guide-empty: var(--so-color-background); background-color: var(--so-color-surface-alt); }
	.guide:where(.guide--tone-inverse) {
		--guide-empty: color-mix(in srgb, var(--so-color-on-inverse) 10%, var(--so-color-inverse));
		--guide-rule: color-mix(in srgb, var(--so-color-on-inverse) 18%, transparent);
		background-color: var(--so-color-inverse);
		color: var(--so-color-on-inverse);
	}
	.guide__inner {
		max-width: calc(var(--so-container-content) + 2 * var(--so-container-gutter));
		margin-inline: auto;
		padding-inline: var(--so-container-gutter);
	}

	.guide__intro { display: flex; flex-direction: column; gap: var(--so-space-md); max-width: 40rem; margin-block-end: var(--so-space-2xl); }
	.guide__eyebrow { margin: 0; color: var(--so-color-brand); font-size: var(--so-text-eyebrow-size); font-weight: var(--so-text-eyebrow-weight); letter-spacing: var(--so-text-eyebrow-tracking); text-transform: var(--so-text-eyebrow-transform); }
	:where(.guide--tone-inverse) .guide__eyebrow { color: var(--so-color-accent); }
	.guide__heading { margin: 0; max-width: 18em; font-family: var(--so-text-h2-family); font-size: var(--so-text-h2-size); font-weight: var(--so-text-h2-weight); line-height: var(--so-text-h2-line-height); letter-spacing: var(--so-text-h2-tracking); text-wrap: balance; }
	.guide__lead { margin: 0; max-width: 34em; font-size: var(--so-text-lead-size); line-height: var(--so-text-lead-line-height); text-wrap: pretty; }

	/* The picture and its notes: side by side from a tablet, the split the Picture and notes handle sets. */
	.guide__spread { --guide-split: 7; display: flex; flex-direction: column; gap: var(--so-space-lg) var(--so-grid-gutter); }
	@media (min-width: 768px) {
		.guide__spread:where(.guide--layout-default *, .guide--layout-end *) { flex-direction: row; align-items: start; }
		:where(.guide--layout-end) .guide__spread { flex-direction: row-reverse; }
	}
	.guide__picture { display: flex; flex: var(--guide-split) 1 0; flex-direction: column; gap: var(--so-space-xs); min-width: min(100%, 21rem); width: 100%; }
	.guide__stage { position: relative; isolation: isolate; }
	.guide__frame { position: relative; min-height: 8rem; overflow: clip; border-radius: var(--so-radius-picture, 0); background: var(--guide-empty); }
	:where(.guide__frame) :global(.guide__image) { display: block; width: 100%; height: auto; }

	.guide__numbers { display: flex; flex-wrap: wrap; gap: var(--so-space-xs); margin-block-start: var(--so-space-md); }
	:where(.guide__stage:not([data-below])) .guide__numbers { position: absolute; inset: 0; margin: 0; pointer-events: none; }
	.guide__pin {
		display: grid;
		place-content: center;
		flex: none;
		width: var(--guide-pin);
		min-width: 44px;
		aspect-ratio: 1;
		padding: 0;
		border: 1px solid var(--so-color-inverse);
		border-radius: var(--so-radius-button);
		background: var(--so-color-on-inverse);
		color: var(--so-color-inverse);
		font-family: var(--so-font-figures, var(--so-font-body));
		font-size: calc(1.25 * var(--so-text-button-size));
		font-weight: var(--so-text-button-weight);
		font-variant-numeric: tabular-nums;
		line-height: 1;
		cursor: pointer;
		pointer-events: auto;
		transition: background-color 150ms cubic-bezier(0.2, 0, 0, 1), color 150ms cubic-bezier(0.2, 0, 0, 1);
	}
	/* The marker belongs to the picture: only the row of numbers follows the reading direction. */
	:where(.guide__stage:not([data-below])) .guide__pin {
		position: absolute;
		/* design-lint-allow physical-direction: x measures the same picture from the left in every language */
		left: clamp(26px, var(--pin-x), 100% - 26px);
		top: clamp(26px, var(--pin-y), 100% - 26px);
		translate: -50% -50%;
	}

	.guide__pin:where([aria-selected='true']) { background: var(--so-color-accent); color: var(--so-color-sign-ink, var(--so-color-inverse)); }
	.guide__pin:where(:focus-visible) { outline: 2px solid var(--so-color-on-inverse); outline-offset: 1px; box-shadow: 0 0 0 4px var(--so-color-inverse); }
	@media (hover: hover) {
		.guide__pin:where(:not([aria-selected='true']):hover) { background: var(--so-color-inverse); color: var(--so-color-on-inverse); border-color: currentColor; }
	}
	@media (prefers-reduced-motion: reduce) {
		.guide__pin { transition: none; }
	}
	.guide__point {
		position: absolute;
		/* design-lint-allow physical-direction: x measures the same picture from the left in every language */
		left: clamp(12px, var(--pin-x), 100% - 12px);
		top: clamp(12px, var(--pin-y), 100% - 12px);
		width: 1.25rem;
		aspect-ratio: 1;
		translate: -50% -50%;
		border-radius: 0;
		background: var(--so-color-accent);
		border: 1px solid var(--so-color-inverse);
		pointer-events: none;
	}
	:where(:global(:root:not(.so-js))) .guide__point { display: none; }
	.guide__caption { margin: 0; max-width: 40em; color: var(--so-color-muted); font-size: var(--so-text-small-size); line-height: var(--so-text-small-line-height); text-wrap: pretty; }
	:where(.guide--tone-inverse) .guide__caption { color: color-mix(in srgb, currentColor 78%, transparent); }

	/* Only a single panel is visible on screen. Keep the numbers and rules when showing every detail. */
	.guide__controls { display: none; }

	.guide__notebook { display: grid; flex: calc(12 - var(--guide-split)) 1 0; grid-template-columns: minmax(0, 1fr); gap: var(--so-space-md); min-width: min(100%, 17rem); width: 100%; }
	.guide__notebook:where(:only-child) { grid-template-columns: repeat(auto-fit, minmax(min(100%, 22rem), 1fr)); column-gap: var(--so-grid-gutter); }
	.guide__note { display: flex; flex-direction: column; align-items: start; gap: var(--so-space-xs); padding-block: var(--so-space-md) var(--so-space-xs); border-block-start: 1px solid var(--guide-rule); break-inside: avoid; }
	.guide__number { color: var(--so-color-brand); font-family: var(--so-font-figures, var(--so-font-body)); font-size: var(--so-text-eyebrow-size); font-weight: var(--so-text-eyebrow-weight); font-variant-numeric: tabular-nums; }
	:where(.guide--tone-inverse) .guide__number { color: var(--so-color-accent); }
	.guide__title { margin: 0; font-family: var(--so-text-h3-family); font-size: var(--so-text-h3-size); font-weight: var(--so-text-h3-weight); line-height: var(--so-text-h3-line-height); letter-spacing: var(--so-text-h3-tracking); text-wrap: balance; }
	.guide__description { margin: 0; max-width: 36em; white-space: pre-line; text-wrap: pretty; }
	:where(.guide__note) :global(.guide__action) { min-height: 44px; max-width: 100%; }
	@media screen {
		:where(:global(.so-js)) .guide__controls { display: flex; align-items: center; gap: var(--so-media-nav-gap, 1.25rem); font-variant-numeric: tabular-nums; }
		:where(:global(.so-js)) .guide__notebook:where(:has(.guide__controls)) { gap: var(--so-space-lg); }
		:where(:global(.so-js)) .guide__note:where([role='tabpanel']) { border: 0; padding-block-start: 0; gap: var(--so-space-sm); }
		:where(:global(.so-js) .guide__note[role='tabpanel']) .guide__number { display: none; }
	}
	@media (forced-colors: active) {
		.guide__pin:where([aria-selected='true']) { outline: 3px solid Highlight; text-decoration: underline; }
		.guide__point { background: Highlight; }
	}
	@media print {
		.guide__spread { display: block; }
		.guide__point { display: none; }
	}
</style>
