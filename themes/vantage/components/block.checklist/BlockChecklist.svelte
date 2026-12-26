<script>
	/**
	 * Vantage's checklist: a heading and lead over a ruled list, each task a row with its box (a square with 3 px corners, filled
	 * with action blue and ticked when done; the real checkbox lies over it, as wide as a fingertip) and a quiet note under it, a ticked task struck through. The count of what is done, in
	 * tabular figures, and a way to clear the ticks follow once scripts run. The boxes work with or without scripts.
	 */
	import { has } from '../runtime/util.js';

	let {
		heading = 'Before you send a file',
		headingLevel = 'h3',
		lead = '',
		items,
		showProgress = true,
		progressLabel = 'Completed',
		completeLabel = 'All done',
		resetLabel = 'Clear checks',
		variant_tone = 'default',
		variant_layout = 'default',
		so_editing = false,
		so_text,
		so_oi,
		so_o = undefined,
		so_id = undefined,
		so_appear = undefined,
		so_stagger = undefined,
		class: className = ''
	} = $props();

	// Keep a tick with its task when the list is reordered. Ignore removed and empty tasks.
	const tasks = $derived((items ?? []).filter((item) => has(item.task) || has(item.note)));
	let checked = $state([]);
	const done = $derived(tasks.filter((item) => checked.includes(item.id)).length);
	let ready = $state(false);
	$effect(() => { ready = true; });
</script>

<div class={['checklist', `checklist--tone-${variant_tone}`, `checklist--layout-${variant_layout}`, so_editing && 'checklist--editing', so_o?.root, className]} id={so_id} data-appear={so_appear} data-appear-stagger={so_stagger}>
	{#if has(heading)}
		<svelte:element data-so-text={so_text?.('heading')} this={headingLevel} class={['checklist__heading', so_o?.heading]}>{heading}</svelte:element>
	{/if}
	{#if has(lead)}<p class={['checklist__lead', so_o?.lead]} data-so-text={so_text?.('lead')}>{lead}</p>{/if}
	{#if tasks.length}
		<ul class="checklist__list">
			{#each tasks as item (item.id)}
				<li class="checklist__item">
					<label class={['checklist__row', so_o?.row, so_oi?.[item.id]?.row]}>
						<input class="checklist__box" type="checkbox" value={item.id} bind:group={checked} />
						<span class="checklist__mark" aria-hidden="true"></span>
						<span class="checklist__text">
							{#if has(item.task)}<span class={['checklist__task', so_o?.task, so_oi?.[item.id]?.task]} data-so-text={so_text?.('items.task', item.id)}>{item.task}</span>{/if}
							{#if has(item.note)}<span class={['checklist__note', so_o?.note, so_oi?.[item.id]?.note]} data-so-text={so_text?.('items.note', item.id)}>{item.note}</span>{/if}
						</span>
					</label>
				</li>
			{/each}
		</ul>
		{#if ready && showProgress}
			<div class="checklist__tools">
				<div class={['checklist__status', so_o?.progress]} role="status" aria-atomic="true">
					<span class="checklist__counter">
						{#if done === tasks.length && has(completeLabel)}
							{completeLabel}
						{:else if has(progressLabel)}
							{progressLabel}
						{/if}
						<bdi dir="ltr">{done} / {tasks.length}</bdi>
					</span>
				</div>
				{#if has(resetLabel)}
					<button class="checklist__reset so-plain-link" type="button" disabled={!done} onclick={() => (checked = [])}>{resetLabel}</button>
				{/if}
			</div>
		{/if}
	{/if}
</div>

<style>
	.checklist {
		--checklist-rule: var(--so-color-border);
		--checklist-quiet: var(--so-color-muted);
		--checklist-tick: var(--so-color-brand);
		--checklist-on-tick: var(--so-color-on-brand);
		display: flex;
		flex-direction: column;
		gap: var(--so-space-sm);
		min-width: 0;
		container: checklist / inline-size;
	}
	/* The block paints the page's own ground under it, so it keeps the page's colours inside a darker section. */
	.checklist:where(.checklist--tone-default) {
		background-color: var(--so-color-background);
		color: var(--so-color-text);
	}
	.checklist:where(.checklist--tone-muted) {
		--checklist-rule: color-mix(in srgb, var(--so-color-text) 16%, transparent);
		padding: var(--so-space-lg);
		background-color: var(--so-color-surface-alt);
		color: var(--so-color-text);
	}
	.checklist:where(.checklist--tone-inverse) {
		--checklist-rule: color-mix(in srgb, var(--so-color-on-inverse) 18%, transparent);
		--checklist-quiet: color-mix(in srgb, currentColor 78%, transparent);
		--checklist-tick: var(--so-color-accent);
		--checklist-on-tick: var(--so-color-inverse);
		padding: var(--so-space-lg);
		background-color: var(--so-color-inverse);
		color: var(--so-color-on-inverse);
		color-scheme: dark;
	}

	.checklist__heading {
		max-width: 28em;
		margin: 0;
		font-family: var(--so-text-h3-family);
		font-size: var(--so-text-h3-size);
		font-weight: var(--so-text-h3-weight);
		line-height: var(--so-text-h3-line-height);
		letter-spacing: var(--so-text-h3-tracking);
		text-wrap: balance;
	}
	.checklist__lead {
		max-width: 38em;
		margin: 0;
		color: var(--checklist-quiet);
		text-wrap: pretty;
	}
	.checklist__list {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		margin: var(--so-space-xs) 0 0;
		padding: 0;
		list-style: none;
		border-block-start: 2px solid currentColor;
	}
	@container checklist (min-width: 36rem) {
		:where(.checklist--layout-columns) .checklist__list {
			grid-template-columns: repeat(2, minmax(0, 1fr));
			column-gap: var(--so-space-xl);
		}
	}
	.checklist__item {
		border-block-end: 1px solid var(--checklist-rule);
		break-inside: avoid;
	}
	.checklist__row {
		position: relative;
		display: flex;
		align-items: flex-start;
		gap: var(--so-space-sm);
		min-height: 44px;
		padding-block: var(--so-space-sm);
		cursor: pointer;
	}
	:where(.checklist--layout-compact) .checklist__row {
		padding-block: var(--so-space-xs);
	}
	/* The real checkbox, unseen, over the start of the row and as tall as it, so a finger finds it. */
	.checklist__box {
		position: absolute;
		inset-block: 0;
		inset-inline-start: 0;
		width: 44px;
		height: 100%;
		margin: 0;
		opacity: 0;
		cursor: pointer;
	}
	/* The box it draws: a 3 px-cornered square on the first line, filled and ticked once done. */
	.checklist__mark {
		position: relative;
		flex: none;
		width: 1.25rem;
		height: 1.25rem;
		margin-block-start: calc((1lh - 1.25rem) / 2);
		border: 1.5px solid currentColor;
		border-radius: var(--so-radius-sm);
		pointer-events: none;
	}
	.checklist__mark::after {
		content: '';
		position: absolute;
		inset: 1px;
		background: var(--checklist-on-tick);
		mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16' fill='none' stroke='black' stroke-width='2.2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M3.5 8.5l3 3 6-7'/%3E%3C/svg%3E") center / contain no-repeat;
		opacity: 0;
	}
	:where(.checklist__box:checked) + .checklist__mark {
		border-color: var(--checklist-tick);
		background: var(--checklist-tick);
	}
	:where(.checklist__box:checked + .checklist__mark)::after {
		opacity: 1;
	}
	:where(.checklist__box:focus-visible) + .checklist__mark {
		outline: 2px solid var(--so-surface-ink, var(--so-color-focus));
		outline-offset: 2px;
	}
	@media (forced-colors: active) {
		:where(.checklist__box:checked) + .checklist__mark {
			background: CanvasText;
		}
		.checklist__mark::after {
			background: Canvas;
		}
	}
	.checklist__text {
		display: flex;
		flex-direction: column;
		gap: var(--so-space-2xs);
		min-width: 0;
	}
	.checklist__task {
		font-weight: var(--so-text-button-weight);
		overflow-wrap: anywhere;
	}
	:where(.checklist__row:has(.checklist__box:checked)) .checklist__task {
		color: var(--checklist-quiet);
		text-decoration: line-through;
		text-decoration-thickness: 1px;
	}
	.checklist__note {
		color: var(--checklist-quiet);
		font-size: var(--so-text-small-size);
		line-height: var(--so-text-small-line-height);
		white-space: pre-line;
	}

	.checklist__tools {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		justify-content: space-between;
		gap: var(--so-space-xs) var(--so-space-lg);
		padding-block-start: var(--so-space-xs);
	}
	.checklist__status {
		min-width: 0;
	}
	.checklist__counter {
		display: inline-flex;
		flex-wrap: wrap;
		gap: var(--so-space-xs);
		color: var(--checklist-quiet);
		font-size: var(--so-text-small-size);
	}
	:where(.checklist__counter) bdi {
		color: var(--so-surface-ink, var(--so-color-brand));
		font-family: var(--so-font-figures, var(--so-font-body));
		font-weight: var(--so-text-button-weight);
		font-variant-numeric: tabular-nums;
	}
	.checklist__reset {
		min-height: 44px;
		padding: 0;
		border: 0;
		background: none;
		color: var(--so-surface-ink, var(--so-color-brand));
		font: inherit;
		font-size: var(--so-text-small-size);
		text-decoration: underline;
		text-underline-offset: 0.2em;
		cursor: pointer;
	}
	.checklist__reset:where(:disabled) {
		color: var(--checklist-quiet);
		text-decoration: none;
		cursor: default;
	}
	@media print {
		.checklist__tools {
			display: none;
		}
	}
</style>
