<script>
	/**
	 * Vantage's table: a table property drawn by the site's runtime Table, with an optional caption and the first column
	 * naming each row. The column headings are small and semibold over a 2 px rule, the rows parted by hairlines, and
	 * figures (the columns aligned to the end) set in the figures face with tabular digits, so prices and times line up.
	 * Striped rows take a faint tint of the text, a mist on the page; Rows and columns add hairlines between columns; a
	 * total row is semibold under a 2 px rule. Nothing around it for the column, slot or design it is placed in.
	 *
	 * The table, its column headings, its row headings and its other cells are parts of their own: their classes go to
	 * the runtime Table, which gives each to its elements.
	 */
	import SoTable from '../runtime/Table.svelte';

	let {
		caption = '',
		table,
		rowHeaders = false,
		shortLabels = false,
		tableStyle = 'default',
		highlightLast = false,
		variant_density = 'default',
		so_o = undefined,
		so_id = undefined,
		so_appear = undefined,
		so_stagger = undefined,
		class: className = ''
	} = $props();
</script>

<div class={[
	'table-block',
	`table-block--density-${variant_density}`,
	`table-block--style-${tableStyle}`,
	shortLabels && rowHeaders && table?.columns?.length > 1 && 'table-block--short',
	highlightLast && 'table-block--total',
	so_o?.root,
	className
]} id={so_id} data-appear={so_appear} data-appear-stagger={so_stagger}>
	<SoTable {table} {caption} {rowHeaders} tableClass={so_o?.table} columnHeadClass={so_o?.columnHead} rowHeadClass={so_o?.rowHead} groupHeadClass={so_o?.columnHead} cellClass={so_o?.cell} />
</div>

<style>
	/* Inside a row, a grid cell or a design's flex column the block may shrink to its place: only the table's own region
	   scrolls, never the page. */
	.table-block {
		min-width: 0;
		max-width: 100%;
	}
	.table-block:where(.table-block--density-compact) {
		--so-table-cell-padding-block: var(--so-space-xs);
		--so-table-cell-padding-inline: var(--so-space-sm);
	}
	.table-block:where(.table-block--density-relaxed) {
		--so-table-cell-padding-block: var(--so-space-md);
		--so-table-cell-padding-inline: var(--so-space-lg);
	}
	.table-block :global(:is(th, td)) {
		overflow-wrap: anywhere;
	}
	/* The caption reads as the table's small heading. */
	.table-block :global(:where(caption)) {
		font-family: var(--so-text-h3-family);
		font-size: var(--so-text-h3-size);
		font-weight: var(--so-text-h3-weight);
		line-height: var(--so-text-h3-line-height);
		letter-spacing: var(--so-text-h3-tracking);
	}
	/* Column headings: a label's size and weight over the 2 px rule. */
	.table-block :global(:where(thead th)) {
		font-size: var(--so-text-small-size);
		font-weight: var(--so-text-button-weight);
		line-height: var(--so-text-small-line-height);
		vertical-align: bottom;
	}
	/* Prices, times and dates: Vantage's figures face, each digit the same width. */
	.table-block :global(:where(.so-table__cell--end)) {
		font-family: var(--so-font-figures, var(--so-font-body));
		font-variant-numeric: tabular-nums;
	}
	.table-block:where(.table-block--style-grid) :global(:where(th + th, td + td, th + td)) {
		border-inline-start: 1px solid color-mix(in srgb, currentColor 22%, transparent);
	}
	.table-block:where(.table-block--style-grid) :global(:where(tr > :first-child + *)) {
		padding-inline-start: var(--so-table-cell-padding-inline, 1em);
	}
	.table-block:where(.table-block--style-striped) :global(:where(tbody tr:nth-child(even of :has(td, th[scope="row"])) > *)) {
		box-shadow: inset 0 0 0 100vmax color-mix(in srgb, currentColor 6%, transparent);
	}
	.table-block:where(.table-block--style-striped) :global(:where(tr > :first-child)) {
		padding-inline-start: var(--so-space-sm);
	}
	.table-block:where(.table-block--total) :global(:where(tbody:last-child tr:last-child > :is(td, th[scope="row"]))) {
		font-weight: var(--so-text-button-weight);
		border-block-start: 2px solid currentColor;
	}

	/* A few letters or a number can give their space to the values. Follow the runtime's 40% limit at high zoom so the
	   pinned cell never covers them. Keep normal column widths for wide tables. */
	@media screen {
		@scope (.table-block--short) {
			:scope :global(:where([role="region"])) {
				scroll-padding-inline-start: min(4.25em, 40%);
			}
			:scope :global(:where(tr > th[scope="row"], tr > th[scope="col"]:first-child)) {
				width: min(4.25em, 40cqi);
				min-width: min(4.25em, 40cqi);
				padding-inline-end: min(0.4em, 2cqi);
			}
			:scope :global(:where(tr:has(> :last-child:nth-child(-n+3)) > :not(:first-child))) {
				min-width: min(5.5em, 60cqi);
				padding-inline: min(var(--so-table-cell-padding-inline, 1em), 2cqi);
			}
		}
	}

	@media print {
		/* On narrow paper let even a twelve-column row fit its largest letters. Preserve the reader's type size on wider
		   sheets. */
		.table-block :global(:where(table:has(thead th:nth-child(9)))) {
			font-size: min(1em, max(0.5em, 5cqi));
		}
		.table-block :global(:is(th, td)) {
			padding-inline: min(0.5em, 0.75vw);
		}
	}
</style>
