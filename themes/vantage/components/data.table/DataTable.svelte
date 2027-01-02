<script>
	/**
	 * Vantage's table: a clean ruled table drawn by the site's runtime Table. Its column headings sit in a row of mist,
	 * a hairline runs under each row and nothing is striped unless the owner asks; figures in end-aligned columns are
	 * set in tabular figures so they line up on their last digit. The introduction sits above it, centred, at reading
	 * width with the table, or beside it.
	 *
	 * The runtime Table gives every column heading its scope, scrolls a wide table inside its own focusable region (named
	 * by the caption, else the heading) and prints every column.
	 */
	import { has } from '../runtime/util.js';
	import SoTable from '../runtime/Table.svelte';

	let {
		eyebrow = '',
		heading = 'Prices and times',
		headingLevel = 'h2',
		lead = '',
		caption = 'Prices from, and how long each job takes',
		table,
		rowHeaders = false,
		shortLabels = false,
		density = 'default',
		tableStyle = 'default',
		highlightLast = false,
		variant_layout = 'default',
		variant_tone = 'default',
		so_text,
		so_o = undefined,
		so_id = undefined,
		so_appear = undefined,
		so_stagger = undefined,
		class: className = ''
	} = $props();

	const hasIntro = $derived(has(eyebrow) || has(heading) || has(lead));
</script>

<section
	class={[
		'data-table', 'so-section',
		`data-table--tone-${variant_tone}`,
		`data-table--layout-${variant_layout}`,
		`data-table--style-${tableStyle}`,
		`data-table--density-${density}`,
		shortLabels && rowHeaders && table?.columns?.length > 1 && 'data-table--short',
		highlightLast && 'data-table--total',
		so_o?.root,
		className
	]}
	id={so_id}
	data-appear={so_appear}
	data-appear-stagger={so_stagger}
>
	<div class={['data-table__inner', so_o?.container]}>
		{#if hasIntro}
			<div class={['data-table__intro', so_o?.intro]}>
				{#if has(eyebrow)}<p data-so-text={so_text?.('eyebrow')} class="data-table__eyebrow">{eyebrow}</p>{/if}
				{#if has(heading)}
					<svelte:element this={headingLevel} data-so-text={so_text?.('heading')} class={['data-table__heading', so_o?.heading]}>{heading}</svelte:element>
				{/if}
				{#if has(lead)}<p data-so-text={so_text?.('lead')} class={['data-table__lead', so_o?.lead]}>{lead}</p>{/if}
			</div>
		{/if}
		<div class={['data-table__body', so_o?.body]}>
			<SoTable
				{table} {caption} {rowHeaders}
				label={String(heading ?? '').trim()}
				tableClass={so_o?.table}
				columnHeadClass={so_o?.columnHead}
				rowHeadClass={so_o?.rowHead}
				groupHeadClass={so_o?.groupHead}
				cellClass={so_o?.cell}
			/>
		</div>
	</div>
</section>

<style>
	.data-table {
		--table-ground: var(--so-color-background);
		--table-head: var(--so-color-surface-alt);
		--table-rule: var(--so-color-border);
		--table-quiet: var(--so-color-muted);
		--so-table-pin-fill: var(--table-ground);
		--so-table-pin-text: var(--so-color-text);
		background-color: var(--table-ground);
		color: var(--so-color-text);
		padding-block: var(--so-space-section);
	}
	.data-table:where(.data-table--tone-muted) { --table-ground: var(--so-color-surface-alt); --table-head: var(--so-color-background); }
	.data-table:where(.data-table--tone-inverse) {
		--table-ground: var(--so-color-inverse);
		--table-head: color-mix(in srgb, var(--so-color-on-inverse) 10%, var(--so-color-inverse));
		--table-rule: color-mix(in srgb, var(--so-color-on-inverse) 20%, transparent);
		--table-quiet: color-mix(in srgb, var(--so-color-on-inverse) 78%, transparent);
		--so-table-pin-text: var(--so-color-on-inverse);
		color: var(--so-color-on-inverse);
	}
	.data-table__inner {
		--table-split: 4;
		max-width: calc(var(--so-container-content) + 2 * var(--so-container-gutter));
		margin-inline: auto;
		padding-inline: var(--so-container-gutter);
	}
	:where(.data-table--layout-reading) .data-table__inner { max-width: calc(var(--so-container-reading) + 2 * var(--so-container-gutter)); }

	.data-table__intro { display: flex; flex-direction: column; gap: var(--so-space-sm); max-width: 40rem; margin-block-end: var(--so-space-2xl); }
	:where(.data-table--layout-centered) .data-table__intro { align-items: center; margin-inline: auto; text-align: center; }
	.data-table__eyebrow { margin: 0; color: var(--so-surface-ink, var(--so-color-brand)); font-size: var(--so-text-eyebrow-size); font-weight: var(--so-text-eyebrow-weight); line-height: var(--so-text-eyebrow-line-height); letter-spacing: var(--so-text-eyebrow-tracking); text-transform: var(--so-text-eyebrow-transform); }
	.data-table__heading { margin: 0; font-family: var(--so-text-h2-family); font-size: var(--so-text-h2-size); font-weight: var(--so-text-h2-weight); line-height: var(--so-text-h2-line-height); letter-spacing: var(--so-text-h2-tracking); text-wrap: balance; }
	.data-table__lead { margin: 0; max-width: 34em; font-size: var(--so-text-lead-size); line-height: var(--so-text-lead-line-height); text-wrap: pretty; }
	.data-table__body { min-width: 0; }
	@media (min-width: 1024px) {
		:where(.data-table--layout-split) .data-table__inner:where(:has(> .data-table__intro + .data-table__body)) {
			display: grid;
			grid-template-columns: repeat(12, minmax(0, 1fr));
			column-gap: var(--so-grid-gutter);
			align-items: start;
		}
		:where(.data-table--layout-split) .data-table__intro { grid-column: span var(--table-split); margin-block-end: 0; }
		:where(.data-table--layout-split) .data-table__body { grid-column: span calc(12 - var(--table-split)); }
	}

	/* The table: column headings on a row of mist, a hairline under each row, figures that line up. */
	.data-table__body { --so-table-cell-padding-block: var(--so-space-md); --so-table-cell-padding-inline: var(--so-space-md); }
	:where(.data-table--density-compact) .data-table__body { --so-table-cell-padding-block: var(--so-space-xs); --so-table-cell-padding-inline: var(--so-space-sm); }
	:where(.data-table--density-relaxed) .data-table__body { --so-table-cell-padding-block: var(--so-space-lg); --so-table-cell-padding-inline: var(--so-space-lg); }
	.data-table__body :global(:where(.so-table__caption)) { padding-block-end: var(--so-space-sm); color: var(--table-quiet); font-size: var(--so-text-small-size); font-weight: var(--so-text-button-weight); line-height: var(--so-text-small-line-height); }
	.data-table__body :global(:is(th, td)) { border-block-end: 1px solid var(--table-rule); overflow-wrap: anywhere; }
	.data-table__body :global(tr > :where(:first-child)) { padding-inline-start: var(--so-table-cell-padding-inline); }
	.data-table__body :global(thead th) {
		--so-table-pin-fill: var(--table-head);
		border-block-end: 0;
		background: var(--table-head);
		font-size: var(--so-text-small-size);
		font-weight: var(--so-text-button-weight);
		line-height: var(--so-text-small-line-height);
		vertical-align: bottom;
	}
	.data-table__body :global(:where(.so-table__row-head)) { font-weight: var(--so-text-button-weight); }
	.data-table__body :global(:where(.so-table__group-head)) { border-block-end: 2px solid currentColor; font-family: var(--so-text-h3-family); font-size: var(--so-text-h3-size); font-weight: var(--so-text-h3-weight); letter-spacing: var(--so-text-h3-tracking); }
	.data-table__body :global(:where(.so-table__cell--end)) { font-family: var(--so-font-figures, var(--so-font-body)); font-variant-numeric: tabular-nums lining-nums; }
	.data-table__body :global(thead :where(.so-table__cell--end)) { font-family: inherit; }
	:where(.data-table--style-grid) .data-table__body :global(:where(th + th, td + td, th + td)) { border-inline-start: 1px solid var(--table-rule); }
	:where(.data-table--style-striped) .data-table__body :global(:where(tbody tr:nth-child(even of :has(td, th[scope="row"])) > *)) { box-shadow: inset 0 0 0 100vmax color-mix(in srgb, var(--table-head) 60%, transparent); }
	:where(.data-table--total) .data-table__body :global(:where(tbody:last-child tr:last-child > :is(td, th[scope="row"]))) { border-block: 2px solid currentColor; font-weight: var(--so-text-button-weight); }

	/* Short row labels (a code, a size) give their space to the values. */
	@media screen {
		:where(.data-table--short) .data-table__body :global(:where(tr > th[scope="row"], tr > th[scope="col"]:first-child)) { width: min(5em, 40cqi); min-width: min(5em, 40cqi); }
	}
</style>
