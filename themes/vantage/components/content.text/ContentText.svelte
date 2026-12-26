<script>
	/**
	 * Vantage's text section: prose on the reading width, with its heading beside it at the start of the row (or above
	 * it, or kept in view while the text scrolls). Reading column keeps the heading and text together on the reading
	 * width; Letter sets the text on a white sheet in a mist band, its greeting large and its sign-off under it. A
	 * WordPress import can supply the body alone.
	 */
	import SoLink from '../runtime/Link.svelte';
	import { has } from '../runtime/util.js';
	import SoRichText from '../runtime/RichText.svelte';

	let {
		eyebrow = 'Preparing a file',
		heading = 'Bleed, margins and the gutter',
		headingLevel = 'h2',
		opening = '',
		body = [],
		signature = '',
		actionLabel = '',
		actionLink = null,
		so_editing = false,
		variant_tone = 'default',
		variant_layout = 'default',
		so_text,
		so_o = undefined,
		so_id = undefined,
		so_appear = undefined,
		so_stagger = undefined,
		class: className = ''
	} = $props();

	const hasIntro = $derived(has(eyebrow) || has(heading) || has(opening));
	const hasContent = $derived(has(body) || has(signature) || (has(actionLabel) && (has(actionLink) || so_editing)));
</script>

<section
	hidden={!so_editing && !hasIntro && !hasContent}
	class={['text', 'so-section', `text--tone-${variant_tone}`, `text--layout-${variant_layout}`, so_o?.root, className]}
	id={so_id} data-appear={so_appear} data-appear-stagger={so_stagger}
>
	<div class={['text__inner', so_o?.container]}>
		{#if hasIntro}
			<div class={['text__intro', so_o?.intro]}>
				{#if has(eyebrow)}<p data-so-text={so_text?.('eyebrow')} class="text__eyebrow">{eyebrow}</p>{/if}
				{#if has(heading)}
					<svelte:element this={headingLevel} data-so-text={so_text?.('heading')} class={['text__heading', so_o?.heading]}>{heading}</svelte:element>
				{/if}
				{#if has(opening)}<p data-so-text={so_text?.('opening')} class={['text__opening', so_o?.opening]}>{opening}</p>{/if}
			</div>
		{/if}
		{#if hasContent}
			<div class={['text__content', so_o?.content]}>
				{#if has(body)}
					<SoRichText data-so-text={so_text?.('body')} value={body} class={['text__body', so_o?.body]} />
				{/if}
				{#if has(signature)}
					<p data-so-text={so_text?.('signature')} class={['text__signature', so_o?.signature]}>{signature}</p>
				{/if}
				{#if has(actionLabel) && (has(actionLink) || so_editing)}
					<SoLink data-so-text={so_text?.('actionLabel')} link={actionLink} appearance="text" class={['text__action', so_o?.action]}>{actionLabel}</SoLink>
				{/if}
			</div>
		{/if}
	</div>
</section>

<style>
	.text {
		padding-block: var(--so-space-section);
		background-color: var(--so-color-background);
		color: var(--so-color-text);
	}
	.text:where(.text--tone-muted, .text--tone-card) { background-color: var(--so-color-surface-alt); }
	.text:where(.text--tone-inverse) { background-color: var(--so-color-inverse); color: var(--so-color-on-inverse); }

	.text__inner {
		--text-split: 4;
		display: flex;
		flex-direction: column;
		gap: var(--so-space-lg) var(--so-space-2xl);
		max-width: calc(var(--so-container-content) + 2 * var(--so-container-gutter));
		margin-inline: auto;
		padding-inline: var(--so-container-gutter);
	}
	/* Paper: the column on a white sheet inside the mist band, square-cornered, no shadow. */
	.text__inner:where(.text--tone-card > *) {
		max-width: min(calc(var(--so-container-reading) + 2 * var(--so-space-2xl)), calc(100% - 2 * var(--so-container-gutter)));
		padding: var(--so-space-2xl);
		background-color: var(--so-color-surface);
	}
	@media (max-width: 767.98px) {
		.text__inner:where(.text--tone-card > *) { padding: var(--so-space-xl) var(--so-space-lg); }
	}

	.text__intro, .text__content { min-width: 0; }
	.text__content { display: flex; flex-direction: column; align-items: flex-start; gap: var(--so-space-lg); max-width: var(--so-container-reading); }
	.text__eyebrow {
		margin: 0 0 var(--so-space-xs);
		color: var(--so-surface-ink, var(--so-color-brand));
		font-size: var(--so-text-eyebrow-size);
		font-weight: var(--so-text-eyebrow-weight);
		line-height: var(--so-text-eyebrow-line-height);
		letter-spacing: var(--so-text-eyebrow-tracking);
		text-transform: var(--so-text-eyebrow-transform);
	}
	.text__heading {
		margin: 0;
		max-width: 16em;
		font-family: var(--so-text-h2-family);
		font-size: var(--so-text-h2-size);
		font-weight: var(--so-text-h2-weight);
		line-height: var(--so-text-h2-line-height);
		letter-spacing: var(--so-text-h2-tracking);
		text-wrap: balance;
		overflow-wrap: break-word;
	}
	.text__opening {
		margin: var(--so-space-md) 0 0;
		max-width: 34em;
		font-family: var(--so-text-lead-family);
		font-size: var(--so-text-lead-size);
		font-weight: var(--so-text-lead-weight);
		line-height: var(--so-text-lead-line-height);
		letter-spacing: var(--so-text-lead-tracking);
		text-wrap: pretty;
	}
	:global(.text__body) { width: 100%; }
	.text__signature { margin: 0; font-weight: 600; white-space: pre-line; }
	:global(.text__action)::after { content: ' \2192'; }

	/* Heading beside text, and kept in view: the heading takes its share of the row, the text the rest, up to the reading width. */
	@media (min-width: 768px) {
		.text__inner:where(.text--layout-default *, .text--layout-pinned *) { flex-direction: row; align-items: flex-start; }
		:where(.text--layout-default, .text--layout-pinned) .text__intro { flex: var(--text-split) 1 0; }
		:where(.text--layout-default, .text--layout-pinned) .text__content { flex: calc(12 - var(--text-split)) 1 0; }
		:where(.text--layout-pinned) .text__intro { position: sticky; inset-block-start: calc(var(--so-header-offset, 0px) + var(--so-space-xl)); }
	}

	/* Reading column: heading and text together on the reading width. */
	.text__intro:where(.text--layout-reading *) { max-width: var(--so-container-reading); }

	/* Letter: the greeting set large, the text under it, the sign-off at its foot. */
	.text__inner:where(.text--layout-letter:not(.text--tone-card) > *) { max-width: calc(var(--so-container-reading) + 2 * var(--so-container-gutter)); }
	:where(.text--layout-letter) .text__opening {
		margin-block-start: var(--so-space-lg);
		font-family: var(--so-text-h3-family);
		font-size: var(--so-text-h3-size);
		font-weight: var(--so-text-h3-weight);
		line-height: var(--so-text-h3-line-height);
		letter-spacing: var(--so-text-h3-tracking);
	}
	:where(.text--layout-letter) .text__signature { margin-block-start: var(--so-space-sm); }
</style>
