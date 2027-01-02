<script>
	/**
	 * Vantage's questions: rows with a hairline between them, each question at the start and a plus in a small square at
	 * the end that turns to a minus when it opens (or a chevron that turns), the answer under it at reading width. The
	 * heading sits beside the rows on wide screens, over them at reading width or centred, the rows run in two columns,
	 * or the questions are set as headlines.
	 *
	 * Each row is a native disclosure (`details` and `summary`), so it opens with the keyboard and reads correctly
	 * without any script. Whether the rows are offered to search engines as questions and answers (`structuredData`) is
	 * the placement's choice, which Studio reads from it: the markup is the same either way.
	 */
	import { has } from '../runtime/util.js';
	import SoRichText from '../runtime/RichText.svelte';

	let {
		eyebrow = '',
		heading = 'Before you send a file',
		headingLevel = 'h2',
		lead = 'What people ask before their first job, and the answers.',
		items,
		startOpen = 'none',
		oneAtATime = false,
		marker = 'plus',
		density = 'default',
		structuredData = true,
		variant_layout = 'default',
		so_editing = false,
		variant_tone = 'default',
		so_text,
		so_oi,
		so_o = undefined,
		so_id = undefined,
		so_appear = undefined,
		so_stagger = undefined,
		class: className = ''
	} = $props();

	// The browser groups disclosures by name across the entire page.
	const uid = $props.id();
	const group = $derived(oneAtATime && startOpen !== 'all' ? `faq-${uid}` : undefined);
	const hasIntro = $derived(has(eyebrow) || has(heading) || has(lead));
</script>

<section
	class={['faq', 'so-section', `faq--tone-${variant_tone}`, `faq--layout-${variant_layout}`, `faq--density-${density}`, `faq--marker-${marker}`, so_editing && 'faq--editing', so_o?.root, className]}
	id={so_id} data-appear={so_appear} data-appear-stagger={so_stagger}
>
	<div class={['faq__inner', so_o?.container]}>
		{#if hasIntro}
			<div class={['faq__intro', so_o?.intro]}>
				{#if has(eyebrow)}<p data-so-text={so_text?.('eyebrow')} class="faq__eyebrow">{eyebrow}</p>{/if}
				{#if has(heading)}
					<svelte:element this={headingLevel} data-so-text={so_text?.('heading')} class={['faq__heading', so_o?.heading]}>{heading}</svelte:element>
				{/if}
				{#if has(lead)}<p data-so-text={so_text?.('lead')} class={['faq__lead', so_o?.lead]}>{lead}</p>{/if}
			</div>
		{/if}
		{#if has(items)}
			<div class={['faq__list', so_o?.list]}>
				{#each items as item, i (item.id)}
					{#if so_editing || (has(item.question) && has(item.answer))}
						<details
							name={group}
							open={startOpen === 'all' || (startOpen === 'first' && i === 0)}
							class={['faq__item', so_o?.item, so_oi?.[item.id]?.item]}
						>
							<summary class={['faq__summary', so_o?.summary, so_oi?.[item.id]?.summary]}>
								<span data-so-text={so_text?.('items.question', item.id)} class={['faq__question', so_o?.question, so_oi?.[item.id]?.question]}>{item.question}</span>
								<span class="faq__mark" aria-hidden="true"></span>
							</summary>
							<div class={['faq__answer', so_o?.answer, so_oi?.[item.id]?.answer]}>
								<SoRichText data-so-text={so_text?.('items.answer', item.id)} value={item.answer} />
							</div>
						</details>
					{/if}
				{/each}
			</div>
		{/if}
	</div>
</section>

<style>
	.faq {
		--faq-ground: var(--so-color-background);
		--faq-rule: var(--so-color-border);
		--faq-quiet: var(--so-color-muted);
		--faq-row: var(--so-space-lg);
		background-color: var(--faq-ground);
		color: var(--so-color-text);
		padding-block: var(--so-space-section);
	}
	.faq:where(.faq--tone-muted) { --faq-ground: var(--so-color-surface-alt); --faq-rule: color-mix(in srgb, var(--so-color-text) 18%, transparent); }
	.faq:where(.faq--tone-inverse) {
		--faq-ground: var(--so-color-inverse);
		--faq-rule: color-mix(in srgb, var(--so-color-on-inverse) 20%, transparent);
		--faq-quiet: color-mix(in srgb, var(--so-color-on-inverse) 80%, transparent);
		color: var(--so-color-on-inverse);
	}
	.faq:where(.faq--density-compact) { --faq-row: var(--so-space-md); }
	.faq:where(.faq--density-roomy) { --faq-row: var(--so-space-xl); }
	.faq:where(:not(.faq--editing):not(:has(.faq__intro, .faq__item))) { display: none; }
	.faq__inner {
		--faq-split: 4;
		max-width: calc(var(--so-container-content) + 2 * var(--so-container-gutter));
		margin-inline: auto;
		padding-inline: var(--so-container-gutter);
	}
	:where(.faq--layout-reading, .faq--layout-centered) .faq__inner { max-width: calc(var(--so-container-reading) + 2 * var(--so-container-gutter)); }

	/* The heading: beside the rows from a tablet up (pinned while they scroll), over them otherwise. */
	.faq__intro { display: flex; flex-direction: column; gap: var(--so-space-sm); min-width: 0; margin-block-end: var(--so-space-2xl); }
	:where(.faq--layout-centered) .faq__intro { align-items: center; text-align: center; }
	.faq__eyebrow { margin: 0; color: var(--so-surface-ink, var(--so-color-brand)); font-size: var(--so-text-eyebrow-size); font-weight: var(--so-text-eyebrow-weight); line-height: var(--so-text-eyebrow-line-height); letter-spacing: var(--so-text-eyebrow-tracking); text-transform: var(--so-text-eyebrow-transform); }
	.faq__heading { margin: 0; max-width: 18em; font-family: var(--so-text-h2-family); font-size: var(--so-text-trade-size, var(--so-text-h2-size)); font-weight: var(--so-text-h2-weight); line-height: var(--so-text-h2-line-height); letter-spacing: var(--so-text-h2-tracking); text-wrap: balance; }
	.faq__lead { margin: 0; max-width: 34em; font-size: var(--so-text-lead-size); line-height: var(--so-text-lead-line-height); text-wrap: pretty; }
	@media (min-width: 768px) {
		:where(.faq--layout-default) .faq__inner { display: grid; grid-template-columns: repeat(12, minmax(0, 1fr)); column-gap: var(--so-grid-gutter); align-items: start; }
		:where(.faq--layout-default) .faq__intro { position: sticky; inset-block-start: calc(var(--so-header-offset, 0px) + var(--so-space-xl)); grid-column: span var(--faq-split); margin-block-end: 0; }
		:where(.faq--layout-default) .faq__list { grid-column: span calc(12 - var(--faq-split)); }
		:where(.faq--layout-default .faq__inner) > .faq__list:where(:only-child) { grid-column: 1 / -1; }
		:where(.faq--layout-columns) .faq__list { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); column-gap: var(--so-space-3xl); align-items: start; }
	}

	/* The rows: a hairline between them, the question at the start, its mark in a small square at the end. */
	.faq__list { min-width: 0; border-block-start: 1px solid var(--faq-rule); }
	:where(.faq--layout-columns) .faq__list { border-block-start: 0; }
	.faq__item { min-width: 0; border-block-end: 1px solid var(--faq-rule); }
	:where(.faq--layout-columns) .faq__item { border-block-start: 1px solid var(--faq-rule); margin-block-start: -1px; }
	.faq__summary {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: var(--so-space-lg);
		min-height: 3rem;
		padding-block: var(--faq-row);
		cursor: pointer;
		list-style: none;
	}
	.faq__summary::-webkit-details-marker { display: none; }
	.faq__question { min-width: 0; font-size: var(--so-text-lead-size); font-weight: var(--so-text-button-weight); line-height: var(--so-text-body-line-height); text-wrap: pretty; overflow-wrap: anywhere; }
	:where(.faq--layout-headlines) .faq__question { font-family: var(--so-text-h3-family); font-size: var(--so-text-h3-size); font-weight: var(--so-text-h3-weight); line-height: var(--so-text-h3-line-height); letter-spacing: var(--so-text-h3-tracking); }
	@media (hover: hover) {
		.faq__question:where(.faq__summary:hover > *) { color: var(--so-surface-ink, var(--so-color-brand)); }
	}

	/* The mark: a plus that loses its upright when the answer opens, or a chevron that turns. */
	.faq__mark {
		position: relative;
		flex: none;
		width: 1.75rem;
		height: 1.75rem;
		color: var(--so-surface-ink, var(--so-color-brand));
	}
	.faq__mark::before, .faq__mark::after { content: ''; position: absolute; inset: 0; margin: auto; background: currentColor; }
	.faq__mark::before { width: 1rem; height: 2px; }
	.faq__mark::after { width: 2px; height: 1rem; }
	.faq__mark:where(.faq__item[open] *)::after { scale: 1 0; }
	.faq__mark:where(.faq--marker-chevron *)::before, .faq__mark:where(.faq--marker-chevron *)::after { width: 2px; height: 0.6rem; }
	.faq__mark:where(.faq--marker-chevron *)::before { translate: -0.2rem 0; rotate: -45deg; }
	.faq__mark:where(.faq--marker-chevron *)::after { translate: 0.2rem 0; rotate: 45deg; }
	.faq__mark:where(.faq--marker-chevron .faq__item[open] *)::before { rotate: 45deg; }
	.faq__mark:where(.faq--marker-chevron .faq__item[open] *)::after { scale: 1; rotate: -45deg; }
	@media (prefers-reduced-motion: no-preference) {
		.faq__mark::before, .faq__mark::after { transition: scale 150ms cubic-bezier(0.2, 0, 0, 1), rotate 150ms cubic-bezier(0.2, 0, 0, 1), translate 150ms cubic-bezier(0.2, 0, 0, 1); }
	}

	/* The answer, at reading width under its question. */
	.faq__answer { max-width: var(--so-container-reading); padding-block-end: calc(var(--faq-row) + var(--so-space-2xs)); padding-inline-end: calc(1.75rem + var(--so-space-lg)); }
	:where(.faq--tone-inverse) .faq__answer { color: var(--faq-quiet); }
</style>
