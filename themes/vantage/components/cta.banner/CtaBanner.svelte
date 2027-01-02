<script>
	import { has } from '../runtime/util.js';
	import SoLink from '../runtime/Link.svelte';

	let {
		eyebrow = '',
		heading = 'Not sure what you need?',
		turn = 'Bring the file.',
		headingLevel = 'h2',
		lead = 'Tell us what the book is for and who will read it. We’ll suggest a paper, a size and a binding, and price it before anything is printed.',
		fact = '',
		primaryLabel = '',
		primaryLink = null,
		secondaryLabel = '',
		secondaryLink = null,
		secondaryStyle = 'text',
		frame = 'band',
		variant_tone = 'muted',
		variant_layout = 'default',
		so_text,
		so_editing = false,
		so_o = undefined,
		so_px = undefined,
		so_id = undefined,
		so_appear = undefined,
		so_stagger = undefined,
		class: className = ''
	} = $props();

	const titled = $derived(has(heading) || has(turn));
	const primary = $derived(has(primaryLabel) && (has(primaryLink) || so_editing));
	const secondary = $derived(has(secondaryLabel) && (has(secondaryLink) || so_editing));
	const hasActions = $derived(primary || secondary);
	const hasFact = $derived(has(fact));
</script>

<section
	class={['cta', 'so-section', `cta--tone-${variant_tone}`, `cta--layout-${variant_layout}`, `cta--frame-${frame}`, hasFact && 'cta--fact', so_o?.root, className]}
	id={so_id} data-appear={so_appear} data-appear-stagger={so_stagger}
>
	<div class={['cta__inner', so_o?.container]}>
		<div class={['cta__panel', so_px?.panel && 'so-px', so_o?.panel]}>
			{#if so_px?.panel}<span class="so-px-layer" aria-hidden="true"></span>{/if}
			{#if has(eyebrow) || titled}
				<div class={['cta__copy', so_o?.content]}>
					{#if has(eyebrow)}<p data-so-text={so_text?.('eyebrow')} class="cta__eyebrow">{eyebrow}</p>{/if}
					{#if titled}
						<svelte:element this={headingLevel} class={['cta__heading', so_o?.heading]}>
							{#if has(heading)}<span data-so-text={so_text?.('heading')} class="cta__statement">{heading}</span>{/if}{' '}{#if has(turn)}<strong data-so-text={so_text?.('turn')} class={['cta__turn', so_o?.turn]}>{turn}</strong>{/if}
						</svelte:element>
					{/if}
				</div>
			{/if}
			{#if has(lead) || hasActions || hasFact}
				<div class="cta__aside">
					{#if has(lead)}<p data-so-text={so_text?.('lead')} class={['cta__lead', so_o?.lead]}>{lead}</p>{/if}
					{#if hasActions}
						<div class={['cta__actions', so_o?.actions]}>
							{#if primary}
								<SoLink data-so-text={so_text?.('primaryLabel')} link={primaryLink} appearance="primary" class={['cta__action', so_o?.action]}>{primaryLabel}<svg aria-hidden="true" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M2 12H21M13 4L21 12 13 20"/></svg></SoLink>
							{/if}
							{#if secondary}
								<SoLink data-so-text={so_text?.('secondaryLabel')} link={secondaryLink} appearance={secondaryStyle} class={['cta__link', `cta__link--${secondaryStyle}`, so_o?.link]}>{secondaryLabel}</SoLink>
							{/if}
						</div>
					{/if}
					{#if hasFact}
						<p data-so-text={so_text?.('fact')} class={['cta__fact', so_o?.fact]}>{fact}</p>
					{/if}
				</div>
			{/if}
		</div>
	</div>
</section>

<style>

	.cta {
		--cta-ground: var(--so-color-accent);
		--cta-pad: clamp(3.25rem, 6vw, 7rem);
		padding-block: var(--so-space-section);
		background-color: var(--so-color-background);
		color: var(--so-color-text);
	}
	.cta:where(.cta--tone-default) { --cta-ground: var(--so-color-background); }
	/* An edge-to-edge band in a colour is the section's ground: no white room above or below it, so it meets its neighbours
	   as any coloured section does and the next one keeps its own single gap. */
	.cta:where(.cta--frame-band:not(.cta--tone-default)) { padding-block: 0; }
	.cta:where(.cta--tone-inverse) { --cta-ground: var(--so-color-inverse); }
	.cta:where(.cta--frame-panel) { --cta-pad: var(--so-space-3xl); }
	.cta:where(.cta--layout-compact) { --cta-pad: var(--so-space-2xl); }

	.cta__inner {
		max-width: calc(var(--so-container-content) + 2 * var(--so-container-gutter));
		margin-inline: auto;
		padding-inline: var(--so-container-gutter);
	}
	/* Edge to edge: the band runs across the window; its words keep to the content's width. */
	.cta__inner:where(.cta--frame-band > *) { max-width: none; padding-inline: 0; }

	.cta__panel {
		--cta-edge: var(--so-space-2xl);
		position: relative;
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: var(--so-space-xl) var(--so-grid-gutter);
		padding-block: var(--cta-pad);
		padding-inline: var(--cta-edge);
		background-color: var(--cta-ground);
		color: var(--so-color-text);
	}
	.cta__panel:where(.cta--frame-band *) { --cta-edge: max(var(--so-container-gutter), calc((100% - var(--so-container-content)) / 2)); }
	.cta__panel:where(.cta--tone-inverse *) { color: var(--so-color-on-inverse); }
	/* On the page's own ground the band's edges are hairlines. */
	.cta__panel:where(.cta--tone-default *) { border-block: 1px solid var(--so-color-border); }
	@media (max-width: 767.98px) {
		.cta__panel:where(.cta--frame-panel *) { --cta-edge: var(--so-space-lg); }
	}

	.cta__copy { min-width: 0; }
	.cta__eyebrow {
		margin: 0 0 var(--so-space-sm);
		color: var(--so-surface-ink, var(--so-color-brand));
		font-size: var(--so-text-eyebrow-size);
		font-weight: var(--so-text-eyebrow-weight);
		line-height: var(--so-text-eyebrow-line-height);
		letter-spacing: var(--so-text-eyebrow-tracking);
		text-transform: var(--so-text-eyebrow-transform);
	}
	.cta__heading {
		margin: 0;
		max-width: 15em;
		font-family: var(--so-text-h2-family);
		font-size: var(--so-text-h2-size);
		font-weight: var(--so-text-h2-weight);
		line-height: var(--so-text-h2-line-height);
		letter-spacing: var(--so-text-h2-tracking);
		text-wrap: balance;
		overflow-wrap: break-word;
	}
	:where(.cta--layout-compact) .cta__heading {
		font-family: var(--so-text-h2-family);
		font-size: var(--so-text-h2-size);
		font-weight: var(--so-text-h2-weight);
		line-height: var(--so-text-h2-line-height);
		letter-spacing: var(--so-text-h2-tracking);
	}
	.cta__statement { display: inline; }
	.cta__turn { font-weight: inherit; }

	.cta__aside { display: flex; flex-direction: column; align-items: flex-start; gap: var(--so-space-md); min-width: 0; }
	.cta__lead {
		margin: 0;
		max-width: 32em;
		font-family: var(--so-text-lead-family);
		font-size: var(--so-text-lead-size);
		font-weight: var(--so-text-lead-weight);
		line-height: var(--so-text-lead-line-height);
		letter-spacing: var(--so-text-lead-tracking);
		text-wrap: pretty;
	}
	.cta__actions { display: flex; flex-wrap: wrap; align-items: center; gap: var(--so-space-sm) var(--so-space-xl); }
	:global(.cta__link--text)::after { content: ' \2192'; }

	@media (min-width: 768px) {
		/* Statement beside: the headline at the start, the sentence and the action at the end, their last lines level. */
		.cta__panel:where(.cta--layout-default *) { grid-template-columns: repeat(12, minmax(0, 1fr)); align-items: start; }
		:where(.cta--layout-default) .cta__copy { grid-column: 1 / span 7; }
		:where(.cta--layout-default) .cta__aside { grid-column: 8 / -1; }
		:where(.cta--layout-default) .cta__aside:where(:only-child) { grid-column: 1 / -1; }

		/* Actions beside and the compact strip: the words at the start, the buttons alone at the end. */
		.cta__panel:where(.cta--layout-start *, .cta--layout-compact *) { grid-template-columns: minmax(0, 1fr) fit-content(46%); align-items: center; column-gap: var(--so-space-2xl); }
		:where(.cta--layout-start, .cta--layout-compact) .cta__aside { display: contents; }
		:where(.cta--layout-start, .cta--layout-compact) .cta__copy { grid-column: 1; }
		:where(.cta--layout-start, .cta--layout-compact) .cta__lead { grid-column: 1; }
		:where(.cta--layout-start, .cta--layout-compact) .cta__actions { grid-column: 2; grid-row: 1 / span 2; justify-content: flex-end; }
		:where(.cta--layout-start, .cta--layout-compact) .cta__fact { grid-column: 2; justify-self: end; }
	}
	:where(.cta--layout-start, .cta--layout-compact) .cta__panel { row-gap: var(--so-space-md); }

	.cta__fact { margin: 0; text-wrap: balance; font: 650 var(--so-text-lead-size)/1.35 var(--so-font-body); }
	:where(.cta--tone-muted) .cta__panel {
		--so-surface-ink: var(--so-color-sign-ink, var(--so-color-inverse));
		--so-surface-ink-text: var(--so-color-accent);
		--so-link-hover: var(--so-surface-ink-hover);
		--so-surface-ink-hover: color-mix(in srgb, var(--so-surface-ink) 82%, var(--so-surface-ink-text));
		--so-surface-ink-secondary: currentColor;
		--so-surface-ink-secondary-edge: color-mix(in srgb, currentColor 56%, transparent);
		color: var(--so-surface-ink);
	}
	:where(.cta--tone-muted) :global(.cta__action:where(:focus-visible)),
	:where(.cta--tone-muted) :global(.cta__link:where(:focus-visible)) { outline: 3px solid var(--so-surface-ink); outline-offset: 3px; }
	:global(.cta__action) { min-height: 52px; gap: 1.8em; }
</style>
