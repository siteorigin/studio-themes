<script>
	/**
	 * Vantage's callout: one note set apart on a square-cornered panel of mist (white on a mist band, charcoal when dark)
	 * with a 4 px rule of action blue down its start edge. The icon stands at the start in action blue, the eyebrow,
	 * a Heading 3, a sentence or two and an optional button beside it.
	 */
	import { has } from '../runtime/util.js';
	import SoIcon from '../runtime/Icon.svelte';
	import SoLink from '../runtime/Link.svelte';

	let {
		icon = 'info',
		eyebrow = '',
		heading = 'Not sure about the file?',
		headingLevel = 'h3',
		text = 'Send it as it is. Every file is checked by hand, and we’ll tell you what to change before a sheet is run.',
		actionLabel = '',
		actionLink = null,
		variant_tone = 'default',
		so_text,
		so_o = undefined,
		so_id = undefined,
		so_appear = undefined,
		so_stagger = undefined,
		class: className = ''
	} = $props();
	// A clock range in the text ("16:30–17:30", in any digits, a word written onto it or not) reads from its start time
	// whichever way the page runs: in right-to-left prose the Unicode bidi rules would otherwise show its end time first.
	const CLOCK_RANGE = /(?<![\p{N}:])(\p{Nd}{1,2}:\p{Nd}{2}[ \t\u00a0\u202f]*[–—-][ \t\u00a0\u202f]*\p{Nd}{1,2}:\p{Nd}{2})(?![\p{N}:])/u;
</script>

{#snippet prose(copy)}{#if CLOCK_RANGE.test(copy)}{#each String(copy).split(CLOCK_RANGE) as part, i (i)}{#if i % 2}<bdo dir="ltr">{part}</bdo>{:else}{part}{/if}{/each}{:else}{copy}{/if}{/snippet}

<div class={['callout', `callout--tone-${variant_tone}`, so_o?.root, className]} id={so_id} data-appear={so_appear} data-appear-stagger={so_stagger}>
	{#if has(icon)}<SoIcon name={icon} class={['callout__icon', so_o?.icon]} />{/if}
	{#if has(eyebrow)}<p data-so-text={so_text?.('eyebrow')} class="callout__eyebrow">{eyebrow}</p>{/if}
	{#if has(heading) || has(text) || has(actionLabel)}
		<div class={['callout__content', so_o?.content]}>
			{#if has(heading)}
				<svelte:element this={headingLevel} data-so-text={so_text?.('heading')} class={['callout__heading', so_o?.heading]}>{heading}</svelte:element>
			{/if}
			{#if has(text)}<p data-so-text={so_text?.('text')} class={['callout__text', so_o?.text]}>{@render prose(text)}</p>{/if}
			{#if has(actionLabel)}
				<SoLink data-so-text={so_text?.('actionLabel')} link={actionLink} appearance="primary" class={['callout__action', so_o?.action]}>{actionLabel}</SoLink>
			{/if}
		</div>
	{/if}
</div>

<style>
	.callout {
		--callout-rule: var(--so-surface-ink, var(--so-color-brand));
		--callout-quiet: var(--so-color-muted);
		display: grid;
		grid-template-columns: auto minmax(0, 1fr);
		column-gap: var(--so-space-md);
		align-items: start;
		min-width: 0;
		padding-block: var(--so-space-lg);
		padding-inline: calc(var(--so-space-lg) - 4px) var(--so-space-lg);
		border-inline-start: 4px solid var(--callout-rule);
	}
	/* Tinted: the theme's mist. */
	.callout:where(.callout--tone-default) {
		background-color: var(--so-color-surface-alt);
		color: var(--so-color-text);
	}
	/* White, for a note on a mist band. */
	.callout:where(.callout--tone-muted) {
		background-color: var(--so-color-background);
		color: var(--so-color-text);
	}
	.callout:where(.callout--tone-inverse) {
		--callout-quiet: color-mix(in srgb, currentColor 80%, transparent);
		background-color: var(--so-color-inverse);
		color: var(--so-color-on-inverse);
	}
	/* Everything but the icon in the last column; with no icon there is only one. */
	.callout:where(:not(:has(> :global(.callout__icon)))) {
		grid-template-columns: minmax(0, 1fr);
	}
	:where(.callout) > :global(*) {
		grid-column: -2 / -1;
	}
	:where(.callout) > :global(.callout__icon) {
		grid-column: 1;
		grid-row: 1 / span 2;
		width: 1.5rem;
		height: 1.5rem;
		margin-block-start: 0.125rem;
		color: var(--callout-rule);
	}
	.callout__eyebrow {
		margin: 0 0 var(--so-space-xs);
		color: var(--callout-quiet);
		font-family: var(--so-text-eyebrow-family);
		font-size: var(--so-text-eyebrow-size);
		font-weight: var(--so-text-eyebrow-weight);
		line-height: var(--so-text-eyebrow-line-height);
		letter-spacing: var(--so-text-eyebrow-tracking);
		text-transform: var(--so-text-eyebrow-transform);
	}
	.callout__content {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: var(--so-space-xs);
		min-width: 0;
	}
	.callout__heading {
		max-width: 24em;
		margin: 0;
		font-family: var(--so-text-h3-family);
		font-size: var(--so-text-h3-size);
		font-weight: var(--so-text-h3-weight);
		line-height: var(--so-text-h3-line-height);
		letter-spacing: var(--so-text-h3-tracking);
		text-wrap: balance;
	}
	.callout__text {
		max-width: 38em;
		margin: 0;
		text-wrap: pretty;
	}
	:where(.callout__content) :global(.callout__action) {
		margin-block-start: var(--so-space-sm);
	}
</style>
