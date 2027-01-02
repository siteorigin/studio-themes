<script>
	/**
	 * Vantage's figure: a description list whose term says what is counted and whose description is the figure with its
	 * unit. The figure reads first, large and light in the display face with tabular figures, so a row of them lines up;
	 * the label follows under it, then a quiet footnote on where the figure comes from. A 2 px rule over it, as on the
	 * directory's cards; the soft and dark tones make it a padded panel of mist or charcoal.
	 */
	import { has } from '../runtime/util.js';

	let {
		value = '3',
		unit = 'days',
		label = 'To price a job',
		footnote = 'Working days from the day we have the details.',
		variant_tone = 'default',
		so_text,
		so_o = undefined,
		so_id = undefined,
		so_appear = undefined,
		so_stagger = undefined,
		class: className = ''
	} = $props();
</script>

<div class={['stat', `stat--tone-${variant_tone}`, so_o?.root, className]} id={so_id} data-appear={so_appear} data-appear-stagger={so_stagger}>
	<!-- A figure with a label is a term and its description; without one, the figure stands alone. The value and unit
	     are written out in each (not a snippet), so the assistant finds their text from a selected part. -->
	{#if has(label)}
		<dl class={['stat__figure', so_o?.figure]}>
			<dt data-so-text={so_text?.('label')} class={['stat__label', so_o?.label]}>{label}</dt>
			<dd class="stat__reading">
				<span data-so-text={so_text?.('value')} class={['stat__value', so_o?.value]}>{value}</span>
				{#if has(unit)}<span data-so-text={so_text?.('unit')} class={['stat__unit', so_o?.unit]}>{unit}</span>{/if}
			</dd>
		</dl>
	{:else}
		<p class={['stat__figure', 'stat__reading', so_o?.figure]}>
			<span data-so-text={so_text?.('value')} class={['stat__value', so_o?.value]}>{value}</span>
			{#if has(unit)}<span data-so-text={so_text?.('unit')} class={['stat__unit', so_o?.unit]}>{unit}</span>{/if}
		</p>
	{/if}
	{#if has(footnote)}<p data-so-text={so_text?.('footnote')} class={['stat__footnote', so_o?.footnote]}>{footnote}</p>{/if}
</div>

<style>
	.stat {
		--stat-quiet: var(--so-color-muted);
		display: flex;
		flex-direction: column;
		gap: var(--so-space-sm);
		min-width: 0;
		padding-block-start: var(--so-space-md);
		border-block-start: 2px solid currentColor;
	}
	/* The block paints the page's own ground under it, so it keeps the page's colours inside a darker section. */
	.stat:where(.stat--tone-default) {
		background-color: var(--so-color-background);
		color: var(--so-color-text);
	}
	.stat:where(.stat--tone-muted) {
		padding: var(--so-space-lg);
		border-block-start: 0;
		background-color: var(--so-color-surface-alt);
		color: var(--so-color-text);
	}
	.stat:where(.stat--tone-inverse) {
		--stat-quiet: color-mix(in srgb, currentColor 80%, transparent);
		padding: var(--so-space-lg);
		border-block-start: 0;
		background-color: var(--so-color-inverse);
		color: var(--so-color-on-inverse);
	}

	.stat__figure {
		display: flex;
		flex-direction: column;
		gap: var(--so-space-xs);
		margin: 0;
	}
	/* The figure reads first; the term that names it follows. */
	.stat__reading {
		order: -1;
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		column-gap: var(--so-space-xs);
		margin: 0;
	}
	.stat__value {
		font-family: var(--so-text-stat-family);
		font-size: var(--so-text-stat-size);
		font-weight: var(--so-text-display-weight);
		line-height: var(--so-text-stat-line-height);
		letter-spacing: var(--so-text-stat-tracking);
		font-variant-numeric: tabular-nums lining-nums;
	}
	.stat__unit {
		font-family: var(--so-text-h3-family);
		font-size: var(--so-text-h3-size);
		font-weight: var(--so-text-turn-weight, 750);
		line-height: var(--so-text-h3-line-height);
		letter-spacing: var(--so-text-h3-tracking);
	}
	.stat__label {
		max-width: 24em;
		font-weight: var(--so-text-button-weight);
		text-wrap: pretty;
	}
	.stat__footnote {
		max-width: 34em;
		margin: 0;
		color: var(--stat-quiet);
		font-size: var(--so-text-small-size);
		line-height: var(--so-text-small-line-height);
		letter-spacing: var(--so-text-small-tracking);
	}
</style>
