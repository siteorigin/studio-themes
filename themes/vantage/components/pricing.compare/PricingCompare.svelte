<script>
	/**
	 * Vantage's plan comparison: a clean ruled table. The plans' names and prices sit in a row of mist at its head, the
	 * prices in tabular figures; each feature is a row with a hairline under it, no stripes; a check, a dash or a short
	 * note in each plan's column; the plans' actions under them and a note after the table. The recommended plan's
	 * column is marked by an action-blue rule over its head, its label, a faint tint down the column and the primary
	 * button. On a phone each feature's name takes its own line over its values, so the plans keep their columns.
	 *
	 * The third and fourth plans each show only while they have a name. A check or a dash is an icon named for screen readers with the
	 * Included and Not included labels.
	 */
	import { has } from '../runtime/util.js';
	import SoIcon from '../runtime/Icon.svelte';
	import SoLink from '../runtime/Link.svelte';

	let {
		eyebrow = '',
		heading = 'Which binding?',
		headingLevel = 'h2',
		lead = 'Every binding comes with a printed proof and is checked by hand before it leaves.',
		planOne = { name: 'Plan one', price: '$20', period: 'per month', actionLabel: '', actionLink: null },
		planTwo = { name: 'Plan two', price: '$40', period: 'per month', actionLabel: '', actionLink: null },
		planThree = { name: 'Plan three', price: 'Custom', period: 'per month', actionLabel: '', actionLink: null },
		planFour = { name: '', price: '', period: '', actionLabel: '', actionLink: null },
		highlightLabel = 'Recommended',
		features,
		includedLabel = 'Included',
		excludedLabel = 'Not included',
		note = 'Prices are for 25 copies of an A5 book of 120 pages. Color pages and special papers are quoted.',
		variant_tone = 'default',
		variant_highlight = 'two',
		so_text,
		so_oi,
		so_o = undefined,
		so_id = undefined,
		so_appear = undefined,
		so_stagger = undefined,
		class: className = ''
	} = $props();

	/** The plans compared, each with the key its features' values go by (`one`, and `oneNote` for its note). */
	const plans = $derived(
		[
			{ ...planOne, key: 'one' },
			{ ...planTwo, key: 'two' },
			has(planThree?.name) && { ...planThree, key: 'three' },
			has(planFour?.name) && { ...planFour, key: 'four' }
		].filter(Boolean)
	);
	const actions = $derived(plans.some((plan) => has(plan.actionLabel)));
	const hasIntro = $derived(has(eyebrow) || has(heading) || has(lead));
</script>

<section
	class={['compare', 'so-section', `compare--tone-${variant_tone}`, `compare--highlight-${variant_highlight}`, so_o?.root, className]}
	id={so_id} data-appear={so_appear} data-appear-stagger={so_stagger}
>
	<div class={['compare__inner', so_o?.container]}>
		{#if hasIntro}
			<div class={['compare__intro', so_o?.intro]}>
				{#if has(eyebrow) || has(heading)}
					<div class="compare__intro-title">
						{#if has(eyebrow)}<p data-so-text={so_text?.('eyebrow')} class="compare__eyebrow">{eyebrow}</p>{/if}
						{#if has(heading)}
							<svelte:element this={headingLevel} data-so-text={so_text?.('heading')} class={['compare__heading', so_o?.heading]}>{heading}</svelte:element>
						{/if}
					</div>
				{/if}
				{#if has(lead)}<p data-so-text={so_text?.('lead')} class={['compare__lead', so_o?.lead]}>{lead}</p>{/if}
			</div>
		{/if}
		<table class="compare__table" style:--compare-count={plans.length}>
			<thead>
				<tr class={['compare__plans', so_o?.plans]}>
					<td class="compare__corner"></td>
					{#each plans as plan (plan.key)}
						<th scope="col" class={['compare__plan', plan.key === variant_highlight && 'compare__plan--highlight', so_o?.plan]}>
							{#if plan.key === variant_highlight && has(highlightLabel)}<p data-so-text={so_text?.('highlightLabel')} class="compare__flag">{highlightLabel}</p>{/if}
							{#if has(plan.name)}<p class="compare__plan-name">{plan.name}</p>{/if}
							{#if has(plan.price)}<p class={['compare__price', so_o?.price]}><bdi>{plan.price}</bdi></p>{/if}
							{#if has(plan.period)}<p class="compare__period">{plan.period}</p>{/if}
						</th>
					{/each}
				</tr>
			</thead>
			{#if has(features)}
				<tbody>
					{#each features as row (row.id)}
						<tr class="compare__row">
							<th scope="row" class="compare__feature">
								<p data-so-text={so_text?.('features.feature', row.id)} class={['compare__feature-name', so_o?.feature, so_oi?.[row.id]?.feature]}>{row.feature}</p>
								{#if has(row.detail)}<p data-so-text={so_text?.('features.detail', row.id)} class="compare__detail">{row.detail}</p>{/if}
							</th>
							{#each plans as plan (plan.key)}
								{@const value = row[plan.key]}
								{@const valueNote = row[`${plan.key}Note`]}
								<td class={['compare__cell', plan.key === variant_highlight && 'compare__cell--highlight', so_o?.cell]}>
									{#if value === 'included'}
										<SoIcon name="check" label={has(includedLabel) ? includedLabel : 'Included'} class="compare__yes" />
									{:else if value === 'excluded'}
										<SoIcon name="minus" label={has(excludedLabel) ? excludedLabel : 'Not included'} class="compare__no" />
									{/if}
									{#if has(valueNote)}<span class="compare__value-note">{valueNote}</span>{/if}
								</td>
							{/each}
						</tr>
					{/each}
				</tbody>
			{/if}
			{#if actions}
				<tfoot>
					<tr class="compare__actions">
						<td class="compare__corner"></td>
						{#each plans as plan (plan.key)}
							<td class={['compare__action-cell', plan.key === variant_highlight && 'compare__cell--highlight']}>
								{#if has(plan.actionLabel)}
									<SoLink link={plan.actionLink} appearance={plan.key === variant_highlight ? 'primary' : 'secondary'} class={['compare__action', so_o?.action]}>{plan.actionLabel}</SoLink>
								{/if}
							</td>
						{/each}
					</tr>
				</tfoot>
			{/if}
		</table>
		{#if has(note)}<p data-so-text={so_text?.('note')} class={['compare__note', so_o?.note]}>{note}</p>{/if}
	</div>
</section>

<style>
	.compare {
		--compare-ground: var(--so-color-background);
		--compare-head: var(--so-color-surface-alt);
		--compare-rule: var(--so-color-border);
		--compare-mark: var(--so-color-brand);
		--compare-quiet: var(--so-color-muted);
		background-color: var(--compare-ground);
		color: var(--so-color-text);
		padding-block: var(--so-space-section);
	}
	.compare:where(.compare--tone-muted) { --compare-ground: var(--so-color-surface-alt); --compare-head: var(--so-color-background); }
	.compare:where(.compare--tone-inverse) {
		--compare-ground: var(--so-color-inverse);
		--compare-head: color-mix(in srgb, var(--so-color-on-inverse) 8%, var(--so-color-inverse));
		--compare-rule: color-mix(in srgb, var(--so-color-on-inverse) 18%, transparent);
		--compare-mark: var(--so-color-accent);
		--compare-quiet: color-mix(in srgb, var(--so-color-on-inverse) 78%, transparent);
		color: var(--so-color-on-inverse);
	}
	.compare__inner {
		max-width: calc(var(--so-container-content) + 2 * var(--so-container-gutter));
		margin-inline: auto;
		padding-inline: var(--so-container-gutter);
	}

	/* The opening: the heading at the start, a sentence beside it at the end of the row. */
	.compare__intro { display: grid; gap: var(--so-space-md) var(--so-grid-gutter); align-items: end; margin-block-end: var(--so-space-2xl); }
	.compare__eyebrow { margin: 0 0 var(--so-space-xs); color: var(--so-surface-ink, var(--so-color-brand)); font-size: var(--so-text-eyebrow-size); font-weight: var(--so-text-eyebrow-weight); letter-spacing: var(--so-text-eyebrow-tracking); text-transform: var(--so-text-eyebrow-transform); }
	.compare__heading { margin: 0; max-width: 18em; font-family: var(--so-text-h2-family); font-size: var(--so-text-h2-size); font-weight: var(--so-text-h2-weight); line-height: var(--so-text-h2-line-height); letter-spacing: var(--so-text-h2-tracking); text-wrap: balance; }
	.compare__lead { margin: 0; max-width: 34em; font-size: var(--so-text-lead-size); line-height: var(--so-text-lead-line-height); text-wrap: pretty; }
	@media (min-width: 768px) {
		.compare__intro { grid-template-columns: repeat(12, minmax(0, 1fr)); }
		.compare__intro-title { grid-column: span 7; }
		.compare__lead { grid-column: span 5; }
		:where(.compare__intro) > .compare__lead:where(:only-child) { grid-column: 1 / -1; }
	}

	/* The table: a head of mist, a hairline under each row, figures that line up. */
	.compare__table { width: 100%; border-collapse: collapse; table-layout: fixed; }
	.compare__corner { width: 34%; padding: 0; background: var(--compare-head); }
	.compare__plan {
		padding-block: var(--so-space-lg);
		padding-inline: var(--so-space-sm);
		border-block-start: 3px solid transparent;
		background: var(--compare-head);
		font-weight: inherit;
		text-align: center;
		vertical-align: bottom;
	}
	.compare__plan:where(.compare__plan--highlight) { border-block-start-color: var(--compare-mark); }
	.compare__flag { margin: 0 0 var(--so-space-xs); color: var(--so-surface-ink, var(--so-color-brand)); font-size: var(--so-text-eyebrow-size); font-weight: var(--so-text-eyebrow-weight); line-height: var(--so-text-eyebrow-line-height); letter-spacing: var(--so-text-eyebrow-tracking); }
	.compare__plan-name { margin: 0; font-family: var(--so-text-h3-family); font-size: var(--so-text-h3-size); font-weight: var(--so-text-h3-weight); line-height: var(--so-text-h3-line-height); letter-spacing: var(--so-text-h3-tracking); overflow-wrap: anywhere; }
	.compare__price { margin: var(--so-space-xs) 0 0; font-family: var(--so-font-figures, var(--so-font-body)); font-size: var(--so-text-h3-size); font-variant-numeric: tabular-nums lining-nums; font-weight: var(--so-text-turn-weight, 750); line-height: 1.1; }
	.compare__period { margin: var(--so-space-2xs) 0 0; color: var(--compare-quiet); font-size: var(--so-text-small-size); line-height: var(--so-text-small-line-height); }

	.compare__feature { padding-block: var(--so-space-md); padding-inline: 0 var(--so-space-md); border-block-end: 1px solid var(--compare-rule); font-weight: inherit; text-align: start; vertical-align: middle; }
	.compare__feature-name { margin: 0; font-weight: var(--so-text-button-weight); }
	.compare__detail { margin: var(--so-space-2xs) 0 0; color: var(--compare-quiet); font-size: var(--so-text-small-size); line-height: var(--so-text-small-line-height); }
	.compare__cell { padding-block: var(--so-space-md); padding-inline: var(--so-space-sm); border-block-end: 1px solid var(--compare-rule); text-align: center; vertical-align: middle; }
	.compare__cell:where(.compare__cell--highlight) { background: color-mix(in srgb, var(--compare-mark) 6%, transparent); }
	:global(.compare__yes) { display: block; width: 1.25rem; height: 1.25rem; margin-inline: auto; color: var(--so-surface-ink, var(--so-color-brand)); }
	:global(.compare__no) { display: block; width: 1.125rem; height: 1.125rem; margin-inline: auto; color: var(--compare-quiet); }
	.compare__value-note { display: block; color: var(--compare-quiet); font-family: var(--so-font-figures, var(--so-font-body)); font-size: var(--so-text-small-size); font-variant-numeric: tabular-nums; line-height: var(--so-text-small-line-height); }
	.compare__value-note:where(:not(:first-child)) { margin-block-start: var(--so-space-2xs); }
	.compare__action-cell { padding-block: var(--so-space-lg) 0; padding-inline: var(--so-space-sm); text-align: center; vertical-align: top; }
	:where(.compare__actions) > .compare__corner { background: none; }
	:global(.compare__action) { max-width: 100%; }
	.compare__note { margin: var(--so-space-lg) 0 0; max-width: 44em; color: var(--compare-quiet); font-size: var(--so-text-small-size); line-height: var(--so-text-small-line-height); }

	@media (max-width: 767.98px) {
		/* On a phone each feature's name takes its own line, its values under it in the plans' columns. */
		.compare__table { display: block; }
		:where(.compare__table) > :is(thead, tbody, tfoot) { display: block; }
		:where(.compare__table) :is(.compare__plans, .compare__row, .compare__actions) { display: grid; grid-template-columns: repeat(var(--compare-count, 3), minmax(0, 1fr)); }
		.compare__corner { display: none; }
		.compare__plan { padding-block: var(--so-space-md); padding-inline: var(--so-space-xs); }
		.compare__plan-name { font-size: var(--so-text-body-size); line-height: var(--so-text-body-line-height); }
		.compare__price { font-size: var(--so-text-body-size); }
		.compare__feature { grid-column: 1 / -1; padding-block: var(--so-space-md) var(--so-space-2xs); padding-inline: 0; border-block-end: 0; }
		.compare__cell { padding-block: var(--so-space-xs) var(--so-space-md); padding-inline: var(--so-space-xs); }
		.compare__action-cell { padding-inline: var(--so-space-2xs); }
		:global(.compare__action) { width: 100%; padding-inline: var(--so-space-xs); }
	}
</style>
