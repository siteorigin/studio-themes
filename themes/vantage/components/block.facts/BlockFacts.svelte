<script>
	/**
	 * Vantage's key facts: a heading over a ruled description list, a 2 px rule at its head and a hairline under each
	 * pair. The labels are quiet and the values set in tabular figures, so times, prices and sizes line up down the
	 * list; a value links somewhere when it has a link and shows a dash when it is empty. Labels sit beside their values,
	 * above them, or as a grid of pairs; the soft and dark tones make it a padded panel of mist or charcoal.
	 */
	import { has } from '../runtime/util.js';
	import SoLink from '../runtime/Link.svelte';

	let {
		heading = 'Book printing at a glance',
		headingLevel = 'h3',
		items,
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
		<svelte:element this={headingLevel} data-so-text={so_text?.('heading')} class={['facts__heading', so_o?.heading]}>{heading}</svelte:element>
	{/if}
	{#if has(items)}
		<dl class={['facts__list', so_o?.list]}>
			{#each items as item (item.id)}
				<div class={['facts__row', so_o?.row, so_oi?.[item.id]?.row]}>
					<dt data-so-text={so_text?.('items.label', item.id)} class={['facts__label', so_o?.label, so_oi?.[item.id]?.label]}>{item.label}</dt>
					<!-- A value runs the way its own words do (dir="auto"): on a right-to-left page "09:00–17:00" or a phone number
					     reads as written, while an Arabic date still reads right to left. -->
					<dd class={['facts__value', so_o?.value, so_oi?.[item.id]?.value]}>
						{#if !has(item.value)}
							—
						{:else if has(item.link)}
							<SoLink data-so-text={so_text?.('items.value', item.id)} link={item.link} appearance="link" dir="auto">{item.value}</SoLink>
						{:else}
							<span data-so-text={so_text?.('items.value', item.id)} dir="auto">{item.value}</span>
						{/if}
					</dd>
				</div>
			{/each}
		</dl>
	{/if}
</div>

<style>
	.facts {
		--facts-rule: var(--so-color-border);
		--facts-quiet: var(--so-color-muted);
		display: flex;
		flex-direction: column;
		gap: var(--so-space-md);
		min-width: 0;
		container: facts / inline-size;
	}
	/* The block paints the page's own ground under it, so its links keep the page's colours inside a darker section. */
	.facts:where(.facts--tone-default) {
		background-color: var(--so-color-background);
		color: var(--so-color-text);
	}
	.facts:where(.facts--tone-muted) {
		--facts-rule: color-mix(in srgb, var(--so-color-text) 16%, transparent);
		padding: var(--so-space-lg);
		background-color: var(--so-color-surface-alt);
		color: var(--so-color-text);
	}
	.facts:where(.facts--tone-inverse) {
		--facts-rule: color-mix(in srgb, var(--so-color-on-inverse) 18%, transparent);
		--facts-quiet: color-mix(in srgb, currentColor 78%, transparent);
		padding: var(--so-space-lg);
		background-color: var(--so-color-inverse);
		color: var(--so-color-on-inverse);
	}

	.facts__heading {
		margin: 0;
		font-family: var(--so-text-h3-family);
		font-size: var(--so-text-h3-size);
		font-weight: var(--so-text-h3-weight);
		line-height: var(--so-text-h3-line-height);
		letter-spacing: var(--so-text-h3-tracking);
		text-wrap: balance;
	}
	.facts__list {
		margin: 0;
		border-block-start: 2px solid currentColor;
	}
	.facts__row {
		display: grid;
		grid-template-columns: minmax(0, 2fr) minmax(0, 3fr);
		column-gap: var(--so-space-md);
		row-gap: var(--so-space-2xs);
		align-items: baseline;
		padding-block: var(--so-space-sm);
		border-block-end: 1px solid var(--facts-rule);
	}
	.facts__label {
		color: var(--facts-quiet);
		font-size: var(--so-text-small-size);
		line-height: var(--so-text-small-line-height);
		overflow-wrap: anywhere;
	}
	.facts__value {
		margin: 0;
		font-family: var(--so-font-figures, var(--so-font-body));
		font-weight: var(--so-text-button-weight);
		font-variant-numeric: tabular-nums;
		overflow-wrap: anywhere;
		white-space: pre-line;
	}
	/* A narrow column, or Labels above values: each label over its value. */
	@container facts (width < 22rem) {
		.facts__row {
			grid-template-columns: minmax(0, 1fr);
		}
	}
	:where(.facts--layout-stacked) .facts__row {
		grid-template-columns: minmax(0, 1fr);
	}

	/* A grid of pairs: two or three to a row, each under a rule of its own. */
	:where(.facts--layout-grid) .facts__list {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(min(100%, 11rem), 1fr));
		column-gap: var(--so-space-lg);
		border-block-start: 0;
	}
	:where(.facts--layout-grid) .facts__row {
		grid-template-columns: minmax(0, 1fr);
		align-content: start;
		padding-block: var(--so-space-sm) var(--so-space-md);
		border-block-start: 2px solid currentColor;
		border-block-end: 0;
	}
	:where(.facts--layout-grid) .facts__value {
		font-size: var(--so-text-lead-size);
		line-height: var(--so-text-lead-line-height);
	}
</style>
