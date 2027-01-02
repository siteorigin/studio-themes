<script>
	import { has } from '../runtime/util.js';
	import SoImage from '../runtime/Image.svelte';
	import SoLink from '../runtime/Link.svelte';

	let {
		eyebrow = 'Printers and bookbinders',
		heading = 'Twenty-five copies,',
		turn = 'or a thousand.',
		headingLevel = 'h1',
		headingEntrance = 'none',
		lead = 'Paperbacks, hardbacks and hand-sewn editions, printed from your file and checked by a person before a sheet is run.',
		primaryLabel = '',
		primaryLink = null,
		secondaryLabel = '',
		secondaryLink = null,
		note = 'Every job is priced before anything is printed. Open weekdays 8 to 5.',
		image = { src: null, alt: '' },
		variant_tone = 'default',
		variant_layout = 'default',
		so_text,
		so_o = undefined,
		so_px = undefined,
		so_id = undefined,
		so_appear = undefined,
		so_stagger = undefined,
		so_eager = false,
		class: className = ''
	} = $props();

	const titled = $derived(has(heading) || has(turn));
	const hasActions = $derived(has(primaryLabel) || has(secondaryLabel));
	const hasContent = $derived(has(eyebrow) || titled || has(lead) || hasActions || has(note));
	const pictured = $derived(!!image?.src);
</script>

<section
	class={['hero', 'so-section', `hero--tone-${variant_tone}`, `hero--layout-${variant_layout}`, pictured && 'hero--pictured', so_px?.root && 'so-px', so_o?.root, className]}
	id={so_id} data-appear={so_appear} data-appear-stagger={so_stagger}
>
	{#if so_px?.root}<span class="so-px-layer" aria-hidden="true"></span>{/if}
	<div class={['hero__container', so_o?.container]}>
		{#if hasContent}
			<div class={['hero__content', so_o?.content]}>
				{#if has(eyebrow)}<p data-so-text={so_text?.('eyebrow')} class={['hero__eyebrow', so_o?.eyebrow]}>{eyebrow}</p>{/if}
				{#if titled}
					<svelte:element this={headingLevel} data-appear={headingEntrance === 'words' ? 'words' : undefined} class={['hero__heading', so_o?.heading]}>
						{#if has(heading)}<span data-so-text={so_text?.('heading')} class="hero__statement">{heading}</span>{/if}
						{#if has(turn)}<strong data-so-text={so_text?.('turn')} class={['hero__turn', so_o?.turn]}>{turn}</strong>{/if}
					</svelte:element>
				{/if}
				{#if has(lead)}<p data-so-text={so_text?.('lead')} class={['hero__lead', so_o?.lead]}>{lead}</p>{/if}
				{#if hasActions}
					<div class={['hero__actions', so_o?.actions]}>
						{#if has(primaryLabel)}
							<SoLink data-so-text={so_text?.('primaryLabel')} link={primaryLink} appearance="primary" class={['hero__action', so_o?.action]}>{primaryLabel}</SoLink>
						{/if}
						{#if has(secondaryLabel)}
							<SoLink data-so-text={so_text?.('secondaryLabel')} link={secondaryLink} appearance="secondary" class={['hero__action', so_o?.secondaryAction]}>{secondaryLabel}</SoLink>
						{/if}
					</div>
				{/if}
				{#if has(note)}<p data-so-text={so_text?.('note')} class={['hero__note', so_o?.note]}>{note}</p>{/if}
			</div>
		{/if}
	</div>
	{#if pictured}
		<figure class={['hero__figure', so_o?.figure]}>
			<SoImage {image} eager={so_eager} sizes="100vw" frame={so_px?.media} class={['hero__media', so_o?.media]} />
		</figure>
	{/if}
</section>

<style>
	.hero {
		--hero-ground: var(--so-color-background);
		--hero-edge: max(var(--so-container-gutter), calc((100% - var(--so-container-content)) / 2));
		position: relative;
		padding-block: var(--so-space-section);
		background-color: var(--hero-ground);
		color: var(--so-color-text);
	}
	.hero:where(.hero--tone-muted) { --hero-ground: var(--so-color-surface-alt); }
	.hero:where(.hero--tone-inverse) { --hero-ground: var(--so-color-inverse); color: var(--so-color-on-inverse); }
	.hero:where(.hero--tone-brand) { --hero-ground: var(--so-color-brand); color: var(--so-color-on-brand); }
	/* A wide picture ends the section: the next one starts on its lower edge. */
	.hero:where(.hero--pictured) { padding-block-end: 0; }

	.hero__container {
		max-width: calc(var(--so-container-content) + 2 * var(--so-container-gutter));
		margin-inline: auto;
		padding-inline: var(--so-container-gutter);
	}
	.hero__container:where(.hero--pictured > *) { padding-block-end: var(--so-space-2xl); }

	/* The words: centred on the page, or at its start edge. */
	.hero__content { display: flex; flex-direction: column; align-items: center; text-align: center; }
	:where(.hero--layout-start) .hero__content { align-items: flex-start; max-width: 52rem; text-align: start; }
	.hero__eyebrow {
		margin: 0 0 var(--so-space-sm);
		color: var(--so-surface-ink, var(--so-color-brand));
		font-size: var(--so-text-eyebrow-size);
		font-weight: var(--so-text-eyebrow-weight);
		line-height: var(--so-text-eyebrow-line-height);
		letter-spacing: var(--so-text-eyebrow-tracking);
		text-transform: var(--so-text-eyebrow-transform);
	}
	:where(.hero--tone-brand) .hero__eyebrow { color: inherit; }
	.hero__heading {
		margin: 0;
		max-width: 14em;
		font-family: var(--so-text-display-family);
		font-size: var(--so-text-display-size);
		font-weight: var(--so-text-display-weight);
		line-height: var(--so-text-display-line-height);
		letter-spacing: var(--so-text-display-tracking);
		text-wrap: balance;
		overflow-wrap: break-word;
	}
	:where(.hero--layout-default) .hero__heading {
		max-width: min(100%, 14em);
		font-size: max(3rem, var(--so-text-display-size) * 0.8);
	}
	.hero__statement { display: block; }
	.hero__turn { display: block; font-weight: var(--so-text-turn-weight, 750); }
	.hero__lead {
		max-width: 34em;
		margin: var(--so-space-lg) 0 0;
		font-family: var(--so-text-lead-family);
		font-size: var(--so-text-lead-size);
		font-weight: var(--so-text-lead-weight);
		line-height: var(--so-text-lead-line-height);
		letter-spacing: var(--so-text-lead-tracking);
		text-wrap: pretty;
	}
	.hero__actions { display: flex; flex-wrap: wrap; justify-content: center; align-items: center; gap: var(--so-space-sm) var(--so-space-md); margin-block-start: var(--so-space-xl); }
	:where(.hero--layout-start) .hero__actions { justify-content: flex-start; }
	.hero__note {
		max-width: 40em;
		margin: var(--so-space-md) 0 0;
		color: var(--so-color-muted);
		font-size: var(--so-text-small-size);
		line-height: var(--so-text-small-line-height);
		text-wrap: pretty;
	}
	:where(.hero--layout-default) .hero__note { font-size: calc(var(--so-text-small-size) - 0.0625rem); }
	:where(.hero--tone-inverse, .hero--tone-brand) .hero__note { color: color-mix(in srgb, currentColor 80%, transparent); }

	/* The wide picture across the window, short enough to leave the words on the first screen. */
	.hero__figure { position: relative; margin: 0; height: clamp(15rem, 34vw, min(32rem, 54vh)); }
	:global(.hero__media) { display: block; width: 100%; height: 100%; object-fit: cover; border-radius: var(--so-radius-picture, 0); }
	@media (max-width: 480px) {
		:where(.hero--layout-default) .hero__note { max-width: 18em; }
	}
	@media (max-width: 767.98px) {
		.hero__figure { height: auto; aspect-ratio: 4 / 3; }
	}

</style>
