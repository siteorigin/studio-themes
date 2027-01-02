<script>
	/**
	 * Vantage's figures: a continuous band of mist holding the figures side by side, each number large in the light
	 * display weight with tabular figures, its label under it and a line of context below, parted by hairlines inside
	 * the band (never boxed). Four or three across, or beside the heading; one under another on a phone.
	 */
	import { has } from '../runtime/util.js';

	let {
		eyebrow = 'Before you ask',
		heading = 'Short runs, quick answers',
		headingLevel = 'h2',
		lead = '',
		items,
		note = 'Times are working days, counted from when we have what we need.',
		variant_tone = 'default',
		variant_layout = 'default',
		so_text,
		so_oi,
		so_o = undefined,
		so_id = undefined,
		so_appear = undefined,
		so_stagger = undefined,
		class: className = ''
	} = $props();
</script>

<section
	class={['stats', 'so-section', `stats--tone-${variant_tone}`, `stats--layout-${variant_layout}`, so_o?.root, className]}
	id={so_id} data-appear={so_appear} data-appear-stagger={so_stagger}
>
	<div class={['stats__inner', so_o?.container]}>
		{#if has(eyebrow) || has(heading) || has(lead)}
			<div class={['stats__intro', so_o?.intro]}>
				{#if has(eyebrow)}<p data-so-text={so_text?.('eyebrow')} class="stats__eyebrow">{eyebrow}</p>{/if}
				{#if has(heading)}
					<svelte:element this={headingLevel} data-so-text={so_text?.('heading')} class={['stats__heading', so_o?.heading]}>{heading}</svelte:element>
				{/if}
				{#if has(lead)}<p data-so-text={so_text?.('lead')} class={['stats__lead', so_o?.lead]}>{lead}</p>{/if}
			</div>
		{/if}
		{#if has(items) || has(note)}
			<div class={['stats__body', so_o?.body]}>
				{#if has(items)}
					<dl class={['stats__grid', so_o?.grid]}>
						{#each items as item (item.id)}
							<div class={['stats__figure', so_o?.figure, so_oi?.[item.id]?.figure]}>
								<dt data-so-text={so_text?.('items.label', item.id)} class={['stats__label', so_o?.label, so_oi?.[item.id]?.label]}>{item.label}</dt>
								<dd class="stats__amount">
									<span data-so-text={so_text?.('items.value', item.id)} class={['stats__value', so_o?.value, so_oi?.[item.id]?.value]}>{item.value}</span>
									{#if has(item.unit)}<span data-so-text={so_text?.('items.unit', item.id)} class="stats__unit">{item.unit}</span>{/if}
								</dd>
								{#if has(item.context)}<dd data-so-text={so_text?.('items.context', item.id)} class="stats__context">{item.context}</dd>{/if}
							</div>
						{/each}
					</dl>
				{/if}
				{#if has(note)}<p data-so-text={so_text?.('note')} class={['stats__note', so_o?.note]}>{note}</p>{/if}
			</div>
		{/if}
	</div>
</section>

<style>
	.stats {
		--stats-band: var(--so-color-surface-alt);
		--stats-rule: color-mix(in srgb, var(--so-color-text) 14%, transparent);
		padding-block: var(--so-space-section);
		align-content: center;
		background-color: var(--so-color-background);
		color: var(--so-color-text);
	}
	.stats:where(.stats--tone-muted) { --stats-band: var(--so-color-background); background-color: var(--so-color-surface-alt); }
	.stats:where(.stats--tone-inverse) {
		--stats-band: color-mix(in srgb, var(--so-color-on-inverse) 8%, var(--so-color-inverse));
		--stats-rule: color-mix(in srgb, var(--so-color-on-inverse) 20%, transparent);
		background-color: var(--so-color-inverse);
		color: var(--so-color-on-inverse);
	}

	/* The Container part. Its split is how many of twelve columns the heading takes beside the figures when split. */
	.stats__inner {
		--stats-split: 4;
		display: flex;
		flex-direction: column;
		row-gap: var(--so-space-2xl);
		max-width: calc(var(--so-container-content) + 2 * var(--so-container-gutter));
		margin-inline: auto;
		padding-inline: var(--so-container-gutter);
	}

	/* The opening. */
	.stats__intro { min-width: 0; max-width: var(--so-container-reading); }
	.stats__eyebrow { margin: 0 0 var(--so-space-xs); color: var(--so-surface-ink, var(--so-color-brand)); font-size: var(--so-text-eyebrow-size); font-weight: var(--so-text-eyebrow-weight); letter-spacing: var(--so-text-eyebrow-tracking); text-transform: var(--so-text-eyebrow-transform); }
	:where(.stats--tone-inverse) .stats__eyebrow { color: var(--so-color-accent); }
	.stats__heading { margin: 0; max-width: 18em; font-family: var(--so-text-h2-family); font-size: var(--so-text-h2-size); font-weight: var(--so-text-h2-weight); line-height: var(--so-text-h2-line-height); letter-spacing: var(--so-text-h2-tracking); text-wrap: balance; }
	.stats__lead { margin: var(--so-space-md) 0 0; max-width: 34em; font-size: var(--so-text-lead-size); line-height: var(--so-text-lead-line-height); text-wrap: pretty; }

	/* The band: one ground the figures share, its hairlines inside it, clipped at its outer edges. */
	.stats__body { display: flex; flex-direction: column; gap: var(--so-space-md); min-width: 0; }
	.stats__grid {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		margin: 0;
		overflow: clip;
		background: var(--stats-band);
	}
	.stats__figure {
		display: flex;
		flex-direction: column;
		min-width: 0;
		margin-block-start: -1px;
		margin-inline-start: -1px;
		padding-block: var(--so-space-lg);
		padding-inline: var(--so-space-lg);
		border-block-start: 1px solid var(--stats-rule);
		border-inline-start: 1px solid var(--stats-rule);
	}
	.stats__amount {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		column-gap: var(--so-space-xs);
		margin: 0;
	}
	.stats__value {
		font-family: var(--so-text-stat-family);
		font-size: var(--so-text-stat-size);
		font-weight: var(--so-text-display-weight);
		line-height: var(--so-text-stat-line-height);
		letter-spacing: var(--so-text-stat-tracking);
		font-variant-numeric: tabular-nums lining-nums;
		overflow-wrap: break-word;
	}
	.stats__unit { font-family: var(--so-text-h3-family); font-size: var(--so-text-h3-size); font-weight: var(--so-text-display-weight); line-height: var(--so-text-h3-line-height); }
	.stats__label {
		order: 1;
		margin-block-start: var(--so-space-sm);
		font-size: var(--so-text-eyebrow-size);
		font-weight: var(--so-text-eyebrow-weight);
		line-height: var(--so-text-eyebrow-line-height);
		letter-spacing: var(--so-text-eyebrow-tracking);
		text-transform: var(--so-text-eyebrow-transform);
		text-wrap: balance;
	}
	.stats__context {
		order: 2;
		margin: var(--so-space-2xs) 0 0;
		color: var(--so-color-muted);
		font-size: var(--so-text-small-size);
		line-height: var(--so-text-small-line-height);
		text-wrap: pretty;
	}
	:where(.stats--tone-inverse) .stats__context { color: color-mix(in srgb, currentColor 76%, transparent); }
	.stats__note { margin: 0; max-width: 52em; color: var(--so-color-muted); font-size: var(--so-text-small-size); line-height: var(--so-text-small-line-height); }
	:where(.stats--tone-inverse) .stats__note { color: color-mix(in srgb, currentColor 76%, transparent); }

	@media (min-width: 768px) {
		/* Three figures or fewer share the row at every width from here; more wrap in twos, then fours or threes. */
		.stats__grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
		.stats__grid:where(:not(:has(> :nth-child(4)))) { grid-template-columns: none; grid-auto-flow: column; grid-auto-columns: minmax(0, 1fr); }
		:where(.stats--layout-three-columns) .stats__grid { grid-template-columns: repeat(3, minmax(0, 1fr)); }
		.stats__figure { padding-block: var(--so-space-2xl); padding-inline: var(--so-space-xl); }

		/* Heading beside figures: each side its share of the row after the gap between them. */
		:where(.stats--layout-split) .stats__inner { flex-direction: row; align-items: center; column-gap: var(--so-space-2xl); }
		:where(.stats--layout-split .stats__inner) > .stats__intro { flex: var(--stats-split) 1 0; }
		:where(.stats--layout-split .stats__inner) > .stats__body { flex: calc(12 - var(--stats-split)) 1 0; }
	}
	@media (min-width: 1024px) {
		:where(.stats--layout-default) .stats__grid:where(:has(> :nth-child(4))) { grid-template-columns: repeat(4, minmax(0, 1fr)); }
	}
</style>
