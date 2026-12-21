<script>
	/** A specification sheet with a link on any value. Keep the labels with their own values at every width. */
	import { has } from '../runtime/util.js';
	import SoLink from '../runtime/Link.svelte';

	let {
		heading = 'Details',
		hideMissing = false,
		variant_finish = 'ruled',
		headingLevel = 'h3',
		items = [],
		variant_tone = 'default',
		variant_layout = 'default',
		so_editing,
		so_text,
		so_oi,
		so_o = undefined,
		so_id = undefined,
		so_appear = undefined,
		so_stagger = undefined,
		class: className = ''
	} = $props();
	const visible = (item) => has(item.label) && (!hideMissing || has(item.value));
	const filled = $derived(items.some(visible));
</script>

<!-- An owner can clear the heading and every row. Published, nothing is left, so a section that lays itself out
     around its details (an opening's Products area) closes up; in Edit the sheet stays, to be filled in again. -->
{#if filled || has(heading) || so_editing}
	<div class={['facts', `facts--tone-${variant_tone}`, `facts--layout-${variant_layout}`, variant_finish === 'plain' && 'facts--plain', so_o?.root, className]} id={so_id} data-appear={so_appear} data-appear-stagger={so_stagger}>
		{#if has(heading)}
			<svelte:element data-so-text={so_text?.('heading')} this={headingLevel} class={['facts__heading', so_o?.heading]}>{heading}</svelte:element>
		{/if}
		{#if filled}
			<!-- A part only as a grid: the other layouts have one column, with no gap between columns to set. -->
			<dl class={['facts__list', variant_layout === 'grid' && so_o?.list]}>
				{#each items as item (item.id)}
					{#if visible(item)}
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
					{/if}
				{/each}
			</dl>
		{/if}
	</div>
{/if}

<style>
	.facts {
		--facts-rail: 32;
		--facts-across: 3;
		--facts-rule: color-mix(in srgb, currentColor 18%, transparent);
		container: specifications / inline-size;
		display: flex;
		flex-direction: column;
		flex-grow: 1;
		gap: var(--so-space-sm);
		width: 100%;
		min-width: 0;
		overflow-wrap: anywhere;
		color: inherit;
	}
	.facts:where(.facts--tone-muted, .facts--tone-inverse) {
		padding: var(--so-space-lg);
		background: var(--so-color-surface-alt);
		color: var(--so-color-text);
	}
	.facts:where(.facts--tone-inverse) {
		background: var(--so-color-inverse);
		color: var(--so-color-on-inverse);
	}
	.facts__heading {
		font-family: var(--so-text-eyebrow-family);
		font-size: var(--so-text-eyebrow-size);
		line-height: var(--so-text-eyebrow-line-height);
		font-weight: var(--so-text-eyebrow-weight);
		letter-spacing: var(--so-text-eyebrow-tracking);
		text-transform: var(--so-text-eyebrow-transform, none);
		max-width: 32em;
		text-wrap: balance;
	}
	.facts__list {
		display: flex;
		flex-direction: column;
		border-block-end: 1px solid var(--facts-rule);
	}
	.facts__row {
		display: flex;
		flex-direction: column;
		min-width: 0;
		gap: var(--so-space-2xs);
		padding-block: var(--so-space-sm);
		border-block-start: 1px solid var(--facts-rule);
	}
	:where(.facts--layout-grid) .facts__list {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		column-gap: var(--so-space-lg);
		border-block-end: 0;
	}
	:where(.facts--plain) .facts__list,
	:where(.facts--plain) .facts__row {
		border: 0;
	}
	:where(.facts--plain) .facts__row {
		padding-block: var(--so-space-xs);
	}
	/* Labels on their own line in a narrow slot. A pair can share a row as soon as both sides fit. */
	@container specifications (min-width: 20rem) {
		:where(.facts--layout-default) .facts__row {
			display: grid;
			grid-template-columns: min(12rem, calc(var(--facts-rail) * 1%)) minmax(0, 1fr);
			column-gap: var(--so-space-sm);
		}
		:where(.facts--layout-end) .facts__row {
			display: grid;
			grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
			column-gap: var(--so-space-md);
			align-items: baseline;
		}
		:where(.facts--layout-end) .facts__value-cell {
			justify-self: end;
			text-align: end;
			font-variant-numeric: tabular-nums;
		}
	}
	/* Only as many columns as there are pairs, with shared baselines even for multi-line labels. */
	@container specifications (min-width: 28rem) {
		:where(.facts--layout-grid) .facts__list {
			grid-template-columns: repeat(auto-fit, minmax(max(12rem, (100% + var(--so-space-lg)) / var(--facts-across) - var(--so-space-lg) - 1px), 1fr));
		}
		:where(.facts--layout-grid) .facts__row {
			display: grid;
			grid-row: span 2;
			grid-template-columns: minmax(0, 1fr);
			grid-template-rows: subgrid;
		}
	}

	.facts__label {
		font-family: var(--so-text-small-family);
		font-size: var(--so-text-small-size);
		letter-spacing: var(--so-text-small-tracking);
		text-transform: var(--so-text-small-transform, none);
		min-width: 0;
		font-weight: var(--so-text-eyebrow-weight);
		line-height: var(--so-text-body-line-height);
	}
	.facts__label, .facts__empty {
		color: color-mix(in srgb, currentColor 84%, transparent);
	}
	.facts__value-cell {
		min-width: 0;
		max-width: 32em;
		margin: 0;
	}
	/* A model code, a telephone number or a time keeps its own direction inside an Arabic list. */
	.facts__value, .facts__empty,
	:where(.facts__value-cell) :global(.facts__value-link) {
		font-family: var(--so-text-body-family);
		font-size: var(--so-text-body-size);
		line-height: var(--so-text-body-line-height);
		font-weight: var(--so-text-body-weight);
		letter-spacing: var(--so-text-body-tracking);
		text-transform: var(--so-text-body-transform, none);
		white-space: pre-line;
		unicode-bidi: plaintext;
	}
	/* The link has its own hit area. A single line stays aligned with an unlinked value beside it. */
	:where(.facts__value-cell) :global(.facts__value-link) {
		--hit-room: max(0px, (44px - 1lh) / 2);
		display: inline-block;
		max-width: 100%;
		min-width: min(100%, 44px);
		min-height: 44px;
		margin-block: calc(-1 * var(--hit-room));
		padding-block: var(--hit-room);
		color: inherit;
		font-weight: var(--so-text-h3-weight);
		text-align: inherit;
		text-decoration: underline;
		text-underline-offset: 0.22em;
		text-decoration-thickness: 1px;
		text-decoration-color: color-mix(in srgb, currentColor 50%, transparent);
	}
	:where(.facts__value-cell) :global(.facts__value-link:where(:focus-visible)) {
		text-decoration-color: currentColor;
	}
	@media (hover: hover) {
		:where(.facts__value-cell) :global(.facts__value-link:where(:hover)) {
			text-decoration-color: currentColor;
			text-decoration-thickness: 2px;
		}
	}
</style>
