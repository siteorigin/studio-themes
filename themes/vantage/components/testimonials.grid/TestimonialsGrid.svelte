<script>
	import { has } from '../runtime/util.js';
	import SoImage from '../runtime/Image.svelte';

	let {
		eyebrow = '',
		heading = 'Why it’s done this way',
		headingLevel = 'h2',
		lead = '',
		items,
		variant_tone = 'muted',
		so_text,
		so_oi,
		so_o = undefined,
		so_id = undefined,
		so_appear = undefined,
		so_stagger = undefined,
		class: className = ''
	} = $props();
</script>

<section class={['testimonials', 'so-section', `testimonials--tone-${variant_tone}`, so_o?.root, className]} id={so_id} data-appear={so_appear} data-appear-stagger={so_stagger}>
	<div class={['testimonials__inner', so_o?.container]}>
		{#if has(eyebrow) || has(heading) || has(lead)}
			<div class={['testimonials__intro', so_o?.intro]}>
				{#if has(eyebrow)}<p data-so-text={so_text?.('eyebrow')} class="testimonials__eyebrow">{eyebrow}</p>{/if}
				{#if has(heading)}
					<svelte:element this={headingLevel} data-so-text={so_text?.('heading')} class={['testimonials__heading', so_o?.heading]}>{heading}</svelte:element>
				{/if}
				{#if has(lead)}<p data-so-text={so_text?.('lead')} class={['testimonials__lead', so_o?.lead]}>{lead}</p>{/if}
			</div>
		{/if}
		{#if has(items)}
			<ul class={['testimonials__grid', so_o?.grid]}>
				{#each items as item (item.id)}
					<li
						class={[
							'testimonials__card',
							item.featured && 'testimonials__card--featured',
							has(item.portrait) && 'testimonials__card--portrait',
							item.featured ? so_o?.featuredCard : so_o?.card,
							item.featured ? so_oi?.[item.id]?.featuredCard : so_oi?.[item.id]?.card
						]}
					>
						<blockquote class="testimonials__blockquote">
							<p
								data-so-text={so_text?.('items.quote', item.id)}
								class={[
									'testimonials__quote',
									item.featured ? so_o?.featuredQuote : so_o?.quote,
									item.featured ? so_oi?.[item.id]?.featuredQuote : so_oi?.[item.id]?.quote
								]}
							>{item.quote}</p>
						</blockquote>
						{#if has(item.portrait)}<SoImage image={item.portrait} sizes="6rem" class={['testimonials__portrait', so_o?.portrait, so_oi?.[item.id]?.portrait]} />{/if}
						{#if has(item.name)}<p data-so-text={so_text?.('items.name', item.id)} class="testimonials__name">{item.name}</p>{/if}
						{#if has(item.role)}<p data-so-text={so_text?.('items.role', item.id)} class="testimonials__role">{item.role}</p>{/if}
						{#if has(item.source)}<p data-so-text={so_text?.('items.source', item.id)} class="testimonials__source">{item.source}</p>{/if}
					</li>
				{/each}
			</ul>
		{/if}
	</div>
</section>

<style>
	.testimonials {
		--testimonials-ground: var(--so-color-background);
		padding-block: var(--so-space-section);
		align-content: center;
		background-color: var(--testimonials-ground);
		color: var(--so-color-text);
	}
	.testimonials:where(.testimonials--tone-muted) { --testimonials-ground: var(--so-color-surface-alt); }
	.testimonials:where(.testimonials--tone-inverse) { --testimonials-ground: var(--so-color-inverse); color: var(--so-color-on-inverse); }

	.testimonials__inner {
		display: flex;
		flex-direction: column;
		gap: var(--so-space-2xl);
		max-width: calc(var(--so-container-content) + 2 * var(--so-container-gutter));
		margin-inline: auto;
		padding-inline: var(--so-container-gutter);
	}

	/* The opening. */
	.testimonials__intro { max-width: var(--so-container-reading); }
	.testimonials__eyebrow { margin: 0 0 var(--so-space-xs); color: var(--so-surface-ink, var(--so-color-brand)); font-size: var(--so-text-eyebrow-size); font-weight: var(--so-text-eyebrow-weight); letter-spacing: var(--so-text-eyebrow-tracking); text-transform: var(--so-text-eyebrow-transform); }
	:where(.testimonials--tone-inverse) .testimonials__eyebrow { color: var(--so-color-accent); }
	.testimonials__heading { margin: 0; max-width: 18em; font-family: var(--so-text-h2-family); font-size: var(--so-text-h2-size); font-weight: var(--so-text-h2-weight); line-height: var(--so-text-h2-line-height); letter-spacing: var(--so-text-h2-tracking); text-wrap: balance; }
	.testimonials__lead { margin: var(--so-space-md) 0 0; max-width: 34em; font-size: var(--so-text-lead-size); line-height: var(--so-text-lead-line-height); text-wrap: pretty; }

	/* The quotes: one, two or three across, a set-large quote taking two. */
	.testimonials__grid {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: var(--so-space-2xl) var(--so-grid-gutter);
		margin: 0;
		padding: 0;
		list-style: none;
	}
	@media (min-width: 768px) {
		.testimonials__grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
	}
	@media (min-width: 1024px) {
		.testimonials__grid { grid-template-columns: repeat(3, minmax(0, 1fr)); }
		.testimonials__card:where(.testimonials__card--featured) { grid-column: span 2; }
	}

	.testimonials__card {
		display: flex;
		flex-direction: column;
		min-width: 0;
		padding-block-start: var(--so-space-lg);
		border-block-start: 2px solid currentColor;
	}
	:global(.testimonials__portrait) {
		order: -1;
		display: block;
		flex: none;
		width: 5rem; margin-block-end: var(--so-space-md);
		aspect-ratio: 1;
		object-fit: cover;
	}
	.testimonials__blockquote { margin: 0 0 var(--so-space-lg); }
	.testimonials__quote {
		margin: 0;
		max-width: 30em;
		font-family: var(--so-text-h3-family);
		font-size: var(--so-text-lead-size);
		font-weight: var(--so-text-display-weight);
		line-height: var(--so-text-lead-line-height);
		letter-spacing: var(--so-text-h3-tracking);
		text-wrap: pretty;
	}
	:where(.testimonials__card--featured) .testimonials__quote {
		max-width: 22em;
		font-size: calc(var(--so-text-h2-size) * 0.78);
		line-height: 1.25;
		letter-spacing: var(--so-text-h2-tracking);
	}
	.testimonials__name {
		margin: 0;
		font-size: var(--so-text-eyebrow-size);
		font-weight: var(--so-text-eyebrow-weight);
		line-height: var(--so-text-eyebrow-line-height);
		letter-spacing: var(--so-text-eyebrow-tracking);
	}
	.testimonials__role, .testimonials__source {
		margin: 0;
		color: var(--so-color-muted);
		font-size: var(--so-text-small-size);
		line-height: var(--so-text-small-line-height);
	}
	:where(.testimonials--tone-inverse) :is(.testimonials__role, .testimonials__source) { color: color-mix(in srgb, currentColor 76%, transparent); }
</style>
