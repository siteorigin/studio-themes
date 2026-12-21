<script>
	/**
	 * Split hero, plain: an eyebrow, a heading, supporting copy, up to two actions and the Supporting block slot's one
	 * block under them, then a large image (before them with Image first). The copy takes the share of twelve columns
	 * its split sets beside the picture. It keeps the contract and carries no design: redesign it in the theme's own
	 * language.
	 */
	import { has } from '../runtime/util.js';
	import SoImage from '../runtime/Image.svelte';
	import SoLink from '../runtime/Link.svelte';

	let {
		eyebrow = 'Short label',
		heading = 'A headline that says what you offer',
		headingLevel = 'h1',
		headingEntrance = 'none',
		lead = 'A sentence or two on who it is for and what happens next.',
		primaryLabel = '',
		primaryLink = null,
		secondaryLabel = '',
		secondaryLink = null,
		image = { src: null, alt: '' },
		pictureFormat = 'edge',
		variant_tone = 'default',
		variant_layout = 'default',
		slot_supplement = undefined,
		so_text,
		so_o = undefined,
		so_px = undefined,
		so_id = undefined,
		so_appear = undefined,
		so_stagger = undefined,
		so_eager = false,
		class: className = ''
	} = $props();
</script>

{#snippet picture()}
	<figure class={['hero__figure', so_o?.figure]}>
		<SoImage {image} eager={so_eager} sizes="100vw" frame={so_px?.media} class={['hero__media', so_o?.media]} />
	</figure>
{/snippet}

<section
	class={[
		'hero',
		'so-section',
		`hero--tone-${variant_tone}`,
		`hero--layout-${variant_layout}`,
		`hero--format-${pictureFormat}`,
		so_o?.root,
		className
	]}
	id={so_id} data-appear={so_appear} data-appear-stagger={so_stagger}
>
	<div class={['hero__container', so_o?.container]}>
		{#if variant_layout === 'media-start'}{@render picture()}{/if}
		{#if has(eyebrow) || has(heading) || has(lead) || has(primaryLabel) || has(secondaryLabel) || slot_supplement}
			<div class={['hero__content', so_o?.content]}>
				{#if has(eyebrow)}<p data-so-text={so_text?.('eyebrow')} class={['hero__eyebrow', so_o?.eyebrow]}>{eyebrow}</p>{/if}
				{#if has(heading)}
					<svelte:element
						this={headingLevel}
						data-so-text={so_text?.('heading')}
						data-appear={headingEntrance === 'words' ? 'words' : undefined}
						class={['hero__heading', so_o?.heading]}
					>{heading}</svelte:element>
				{/if}
				{#if has(lead)}<p data-so-text={so_text?.('lead')} class={['hero__lead', so_o?.lead]}>{lead}</p>{/if}
				{#if has(primaryLabel) || has(secondaryLabel)}
					<div class={['hero__actions', so_o?.actions]}>
						{#if has(primaryLabel)}
							<SoLink data-so-text={so_text?.('primaryLabel')} link={primaryLink} appearance="primary" class={['hero__action', so_o?.action]}>{primaryLabel}</SoLink>
						{/if}
						{#if has(secondaryLabel)}
							<SoLink data-so-text={so_text?.('secondaryLabel')} link={secondaryLink} appearance="secondary" class={['hero__action', so_o?.secondaryAction]}>{secondaryLabel}</SoLink>
						{/if}
					</div>
				{/if}
				{#if slot_supplement}
					<div class="hero__supplement">{@render slot_supplement()}</div>
				{/if}
			</div>
		{/if}
		{#if variant_layout !== 'media-start'}{@render picture()}{/if}
	</div>
</section>

<style>
	/*
	 * Each tone option paints its ground, from the core tokens and at no specificity. The base stylesheet gives every
	 * tone class the link and button colours of its own ground (the default's is the page's), even inside a darker
	 * section, so the block paints that ground under them. Besides the split the contract
	 * declares (below), the only styles a plain template has: everything else is the theme's to design.
	 */
	:where(.hero--tone-default) {
		background-color: var(--so-color-background);
		color: var(--so-color-text);
	}
	:where(.hero--tone-muted) {
		background-color: var(--so-color-surface-alt);
		color: var(--so-color-text);
	}
	:where(.hero--tone-inverse) {
		background-color: var(--so-color-inverse);
		color: var(--so-color-on-inverse);
	}
	/*
	 * The Container's split: how many of twelve columns the copy takes beside the picture. Plainly: side by side from
	 * tablet up on twelve tracks, each across its share. Stacked below and in the panorama layout.
	 */
	:where(.hero__container) {
		--hero-split: 5;
	}
	@media (min-width: 768px) {
		:where(.hero--layout-wide-start .hero__content) {
			order: 1;
		}
		:where(.hero:not(.hero--format-panorama) .hero__container) {
			display: grid;
			grid-template-columns: repeat(12, minmax(0, 1fr));
		}
		:where(.hero__container > .hero__content) {
			grid-column: span var(--hero-split);
			min-width: 0;
		}
		:where(.hero__container > .hero__figure) {
			grid-column: span calc(12 - var(--hero-split));
			min-width: 0;
		}
	}
</style>
