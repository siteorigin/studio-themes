<script>
	/**
	 * Key facts: a card of label and value pairs (opening hours, fees, what to bring) as a description list. Each pair
	 * is a hairline row, the label beside its value once the card is wide enough; stacked puts every label above its
	 * value, and grid sets the pairs out in columns. A value can link somewhere, such as a phone number or a map.
	 */
	import { has } from '../runtime/util.js';
	import SoLink from '../runtime/Link.svelte';

	let {
		heading = 'A consultation at a glance',
		headingLevel = 'h3',
		items = [],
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

<div class={['facts', `facts--tone-${variant_tone}`, `facts--layout-${variant_layout}`, so_o?.root, className]} id={so_id} data-appear={so_appear} data-appear-stagger={so_stagger}>
	{#if has(heading)}
		<svelte:element data-so-text={so_text?.('heading')} this={headingLevel} class={['facts__heading', so_o?.heading]}>{heading}</svelte:element>
	{/if}
	{#if has(items)}
		<dl class={['facts__list', variant_layout === 'grid' && so_o?.list]}>
			{#each items as item (item.id)}
				<div class={['facts__row', so_o?.row, so_oi?.[item.id]?.row]}>
					<dt data-so-text={so_text?.('items.label', item.id)} class={['facts__label', so_o?.label, so_oi?.[item.id]?.label]}>{item.label}</dt>
					<dd class="facts__value-cell">
						{#if !has(item.value)}
							<span class="facts__empty">—</span>
						{:else if has(item.link)}
							<SoLink data-so-text={so_text?.('items.value', item.id)} link={item.link} appearance="link" class={['facts__value-link', so_o?.value, so_oi?.[item.id]?.value]}>{item.value}</SoLink>
						{:else}
							<span data-so-text={so_text?.('items.value', item.id)} class={['facts__value', so_o?.value, so_oi?.[item.id]?.value]}>{item.value}</span>
						{/if}
					</dd>
				</div>
			{/each}
		</dl>
	{/if}
</div>

<style>
	.facts {
		display: flex;
		flex-direction: column;
		flex-grow: 1;
		gap: var(--so-space-md);
		container-type: inline-size;
		width: 100%;
		padding: var(--so-space-lg);
		border: var(--so-border-default);
		border-radius: var(--so-radius-lg);
		background: var(--so-color-surface);
		color: var(--so-color-text);
	}
	.facts:where(.facts--tone-muted) {
		border: 0;
		background: var(--so-color-surface-alt);
	}
	.facts:where(.facts--tone-inverse) {
		border: 0;
		background: var(--so-color-inverse);
		color: var(--so-color-on-inverse);
	}

	.facts__heading {
		max-width: 32em;
		font-family: var(--so-text-h3-family);
		font-size: var(--so-text-h3-size);
		line-height: var(--so-text-h3-line-height);
		font-weight: var(--so-text-h3-weight);
		letter-spacing: var(--so-text-h3-tracking);
		text-transform: var(--so-text-h3-transform, none);
		text-wrap: balance;
	}

	/* Rows ruled off by hairlines, closed by one below the last. */
	.facts__list {
		display: flex;
		flex-direction: column;
		border-block-end: 1px solid color-mix(in srgb, currentColor 14%, transparent);
	}
	.facts__row {
		display: flex;
		flex-direction: column;
		gap: var(--so-space-2xs);
		padding-block: var(--so-space-sm);
		border-block-start: 1px solid color-mix(in srgb, currentColor 14%, transparent);
	}
	/* Grid: pairs in columns, each under its own hairline, with no closing rule. */
	:where(.facts--layout-grid) .facts__list {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		column-gap: var(--so-space-xl);
		border-block-end: 0;
	}

	/* From a medium card the label sits beside its value; a grid's pairs share their rows' lines across columns. */
	@container (min-width: 480px) {
		:where(.facts--layout-default) .facts__row {
			display: grid;
			grid-template-columns: 10rem minmax(0, 1fr);
			gap: 0 var(--so-space-lg);
		}
		:where(.facts--layout-grid) .facts__list {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
		:where(.facts--layout-grid) .facts__row {
			display: grid;
			grid-row: span 2;
			grid-template-columns: minmax(0, 1fr);
			grid-template-rows: subgrid;
			row-gap: var(--so-space-2xs);
		}
	}
	@container (min-width: 720px) {
		:where(.facts--layout-grid) .facts__list {
			grid-template-columns: repeat(3, minmax(0, 1fr));
		}
	}

	.facts__label {
		min-width: 0;
		color: var(--so-color-muted);
		font-family: var(--so-text-body-family);
		font-size: var(--so-text-body-size);
		line-height: var(--so-text-body-line-height);
		font-weight: var(--so-text-body-weight);
		letter-spacing: var(--so-text-body-tracking);
		text-transform: var(--so-text-body-transform, none);
	}
	/* A value runs the way its own words do, not the page: on a right-to-left page "1,250 R", "TOUR-42", "09:00–17:00"
	   and a phone number read as written, while an Arabic date still reads right to left. The cell keeps the page's
	   direction, so every value starts on the same edge. */
	.facts__value-cell {
		min-width: 0;
		max-width: 30em;
	}
	.facts__value {
		min-width: 0;
		font-family: var(--so-text-body-family);
		font-size: var(--so-text-body-size);
		line-height: var(--so-text-body-line-height);
		font-weight: var(--so-text-body-weight);
		letter-spacing: var(--so-text-body-tracking);
		text-transform: var(--so-text-body-transform, none);
		font-variant-numeric: tabular-nums;
		white-space: pre-line;
		unicode-bidi: plaintext;
	}
	/* Padded to a comfortable target without moving the line. */
	:where(.facts__value-cell) :global(.facts__value-link) {
		min-width: 0;
		padding-block: var(--so-space-sm);
		font-family: var(--so-text-body-family);
		font-size: var(--so-text-body-size);
		line-height: var(--so-text-body-line-height);
		font-weight: var(--so-text-body-weight);
		letter-spacing: var(--so-text-body-tracking);
		text-transform: var(--so-text-body-transform, none);
		text-align: start;
		font-variant-numeric: tabular-nums;
		white-space: pre-line;
		unicode-bidi: plaintext;
	}
	.facts__empty {
		color: var(--so-color-muted);
		font-family: var(--so-text-body-family);
		font-size: var(--so-text-body-size);
		line-height: var(--so-text-body-line-height);
		font-weight: var(--so-text-body-weight);
		letter-spacing: var(--so-text-body-tracking);
		text-transform: var(--so-text-body-transform, none);
	}
	:where(.facts--tone-inverse) .facts__label,
	:where(.facts--tone-inverse) .facts__empty {
		color: color-mix(in srgb, var(--so-color-on-inverse) 78%, var(--so-color-inverse));
	}
</style>
