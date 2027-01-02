<script>
	/**
	 * Vantage's feature card: no box, a 2 px rule over it as on the directory's cards, then a square-cornered picture
	 * (or an icon in action blue when there is none), the badge as a label over a Heading 3 title, a short description and
	 * an optional text link. The soft and dark tones make it a padded panel of mist or charcoal, still square-cornered.
	 */
	import { has } from '../runtime/util.js';
	import SoIcon from '../runtime/Icon.svelte';
	import SoImage from '../runtime/Image.svelte';
	import SoLink from '../runtime/Link.svelte';

	let {
		icon = 'book',
		image = { src: null, alt: '' },
		title = 'Hand binding',
		headingLevel = 'h3',
		badge = 'From 1 copy',
		description = 'Single copies and small editions sewn and cased by hand: theses, journals, gifts and repairs.',
		linkLabel = '',
		link = null,
		variant_tone = 'default',
		so_text,
		so_o = undefined,
		so_id = undefined,
		so_appear = undefined,
		so_stagger = undefined,
		so_eager = false,
		class: className = ''
	} = $props();
	// A clock range in the text ("16:30–17:30", in any digits, a word written onto it or not) reads from its start time
	// whichever way the page runs: in right-to-left prose the Unicode bidi rules would otherwise show its end time first.
	const CLOCK_RANGE = /(?<![\p{N}:])(\p{Nd}{1,2}:\p{Nd}{2}[ \t\u00a0\u202f]*[–—-][ \t\u00a0\u202f]*\p{Nd}{1,2}:\p{Nd}{2})(?![\p{N}:])/u;
</script>

{#snippet prose(copy)}{#if CLOCK_RANGE.test(copy)}{#each String(copy).split(CLOCK_RANGE) as part, i (i)}{#if i % 2}<bdo dir="ltr">{part}</bdo>{:else}{part}{/if}{/each}{:else}{copy}{/if}{/snippet}

<div class={['feature', `feature--tone-${variant_tone}`, so_o?.root, className]} id={so_id} data-appear={so_appear} data-appear-stagger={so_stagger}>
	{#if has(image)}
		<SoImage {image} eager={so_eager} sizes="auto, 100vw" class={['feature__image', so_o?.image]} />
	{:else if has(icon)}
		<SoIcon name={icon} class={['feature__icon', so_o?.icon]} />
	{/if}
	{#if has(title)}
		<svelte:element this={headingLevel} data-so-text={so_text?.('title')} class={['feature__title', so_o?.title]}>{title}</svelte:element>
	{/if}
	{#if has(badge)}<p data-so-text={so_text?.('badge')} class={['feature__badge', so_o?.badge]}>{badge}</p>{/if}
	{#if has(description)}<p data-so-text={so_text?.('description')} class={['feature__description', so_o?.description]}>{@render prose(description)}</p>{/if}
	{#if has(link) && has(linkLabel)}
		<SoLink data-so-text={so_text?.('linkLabel')} {link} appearance="text" class={['feature__link', so_o?.link]}>{linkLabel}</SoLink>
	{/if}
</div>

<style>
	.feature {
		--feature-mark: var(--so-surface-ink, var(--so-color-brand));
		--feature-quiet: var(--so-color-muted);
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: var(--so-space-sm);
		min-width: 0;
		padding-block-start: var(--so-space-md);
		border-block-start: 2px solid currentColor;
	}
	/* The card paints the page's own ground under it, so its link keeps the page's colours inside a darker section. */
	.feature:where(.feature--tone-default) {
		background-color: var(--so-color-background);
		color: var(--so-color-text);
	}
	.feature:where(.feature--tone-muted) {
		padding: var(--so-space-lg);
		border-block-start: 0;
		background-color: var(--so-color-surface-alt);
		color: var(--so-color-text);
	}
	.feature:where(.feature--tone-inverse) {
		--feature-quiet: color-mix(in srgb, currentColor 80%, transparent);
		padding: var(--so-space-lg);
		border-block-start: 0;
		background-color: var(--so-color-inverse);
		color: var(--so-color-on-inverse);
	}
	/* A picture opens the card: the rule gives way to it. */
	.feature:where(.feature--tone-default:has(> :global(.feature__image))) {
		padding-block-start: 0;
		border-block-start: 0;
	}

	:where(.feature) :global(.feature__image) {
		order: -2;
		display: block;
		width: 100%;
		aspect-ratio: 4 / 3;
		margin-block-end: var(--so-space-xs);
		border-radius: var(--so-radius-picture, 0);
		object-fit: cover;
	}
	:where(.feature--tone-muted, .feature--tone-inverse) :global(.feature__image) {
		width: calc(100% + 2 * var(--so-space-lg));
		max-width: none;
		margin-block-start: calc(-1 * var(--so-space-lg));
		margin-inline: calc(-1 * var(--so-space-lg));
	}
	:where(.feature) :global(.feature__icon) {
		order: -2;
		width: 2rem;
		height: 2rem;
		margin-block-end: var(--so-space-2xs);
		color: var(--feature-mark);
	}
	.feature__badge {
		order: -1;
		margin: 0;
		color: var(--feature-mark);
		font-family: var(--so-text-eyebrow-family);
		font-size: var(--so-text-eyebrow-size);
		font-weight: var(--so-text-eyebrow-weight);
		line-height: var(--so-text-eyebrow-line-height);
		letter-spacing: var(--so-text-eyebrow-tracking);
		text-transform: var(--so-text-eyebrow-transform);
	}
	.feature__title {
		max-width: 22em;
		margin: 0;
		font-family: var(--so-text-h3-family);
		font-size: var(--so-text-h3-size);
		font-weight: var(--so-text-h3-weight);
		line-height: var(--so-text-h3-line-height);
		letter-spacing: var(--so-text-h3-tracking);
		text-wrap: balance;
	}
	.feature__description {
		max-width: 34em;
		margin: 0;
		color: var(--feature-quiet);
		text-wrap: pretty;
	}
	:where(.feature) :global(.feature__link) {
		margin-block-start: var(--so-space-2xs);
	}
</style>
