<script>
	import { has } from '../runtime/util.js';
	import SoLink from '../runtime/Link.svelte';
	import SoRichText from '../runtime/RichText.svelte';

	let {
		eyebrow = '',
		carryTitle = false,
		priceColumn = false,
		heading = 'Book printing',
		headingLevel = 'h2',
		lead = 'For a plain 120-page paperback, A5, on cream paper. Color, cloth and special papers are quoted.',
		plans,
		variant_tone = 'default',
		so_text,
		so_oi,
		so_o = undefined,
		so_id = undefined,
		so_appear = undefined,
		so_stagger = undefined,
		class: className = ''
	} = $props();

	/** Each plan's name sits one level below the section's heading (Heading 6 at most), so the outline skips none. */
	const itemHeading = $derived(`h${Math.min(Number(/^h([1-6])$/.exec(headingLevel)?.[1] ?? 2) + 1, 6)}`);
	// A clock range in the text ("16:30–17:30", in any digits, a word written onto it or not) reads from its start time
	// whichever way the page runs: in right-to-left prose the Unicode bidi rules would otherwise show its end time first.
	const CLOCK_RANGE = /(?<![\p{N}:])(\p{Nd}{1,2}:\p{Nd}{2}[ \t  ]*[–—-][ \t  ]*\p{Nd}{1,2}:\p{Nd}{2})(?![\p{N}:])/u;
	const hasIntro = $derived(has(eyebrow) || has(heading) || has(lead));
	// Only a local enquiry link receives a suggested subject. Keep the destination’s fragment.
	function enquiry(link, title) {
		if (!carryTitle || !has(title) || !link?.href?.startsWith('/') || link.href.startsWith('//')) return link;
		const [path, hash] = link.href.split('#');
		const separator = path.includes('?') ? '&' : '?';
		return { ...link, href: path + separator + 'enquiry=' + encodeURIComponent(title) + (hash ? '#' + hash : '') };
	}
</script>

{#snippet prose(copy)}{#if CLOCK_RANGE.test(copy)}{#each String(copy).split(CLOCK_RANGE) as part, i (i)}{#if i % 2}<bdo dir="ltr">{part}</bdo>{:else}{part}{/if}{/each}{:else}{copy}{/if}{/snippet}

<section
	class={['pricing', 'so-section', priceColumn && 'pricing--rates', `pricing--tone-${variant_tone}`, so_o?.root, className]}
	id={so_id} data-appear={so_appear} data-appear-stagger={so_stagger}
>
	<div class={['pricing__inner', so_o?.container]}>
		{#if hasIntro}
			<div class={['pricing__intro', so_o?.intro]}>
				{#if has(eyebrow) || has(heading)}
					<div class="pricing__intro-title">
						{#if has(eyebrow)}<p data-so-text={so_text?.('eyebrow')} class="pricing__eyebrow">{eyebrow}</p>{/if}
						{#if has(heading)}
							<svelte:element this={headingLevel} data-so-text={so_text?.('heading')} class={['pricing__heading', so_o?.heading]}>{heading}</svelte:element>
						{/if}
					</div>
				{/if}
				{#if has(lead)}<p data-so-text={so_text?.('lead')} class={['pricing__lead', so_o?.lead]}>{lead}</p>{/if}
			</div>
		{/if}
		{#if has(plans)}
			<ul class={['pricing__plans', so_o?.grid]}>
				{#each plans as plan (plan.id)}
					{@const featured = has(plan.badge)}
					<li class={['pricing__plan', featured && 'pricing__plan--featured', so_o?.plan, so_oi?.[plan.id]?.plan]}>
						<div class="pricing__name">
							<svelte:element this={itemHeading} data-so-text={so_text?.('plans.name', plan.id)} class="pricing__title">{plan.name}</svelte:element>
							{#if featured}<p data-so-text={so_text?.('plans.badge', plan.id)} class="pricing__badge">{plan.badge}</p>{/if}
							{#if has(plan.description)}<p data-so-text={so_text?.('plans.description', plan.id)} class="pricing__description">{@render prose(plan.description)}</p>{/if}
							{#if has(plan.price)}
								<p class="pricing__price-row">
									{#if has(plan.pricePrefix)}<span data-so-text={so_text?.('plans.pricePrefix', plan.id)} class="pricing__prefix">{plan.pricePrefix}</span>{/if}
									<span class="pricing__rate">
										<span data-so-text={so_text?.('plans.price', plan.id)} class={['pricing__price', so_o?.price, so_oi?.[plan.id]?.price]}><bdi>{plan.price}</bdi></span>
										{#if has(plan.period)}<span data-so-text={so_text?.('plans.period', plan.id)} class="pricing__period">{plan.period}</span>{/if}
									</span>
								</p>
							{/if}
						</div>
						{#if has(plan.priceNote) || has(plan.features) || has(plan.actionLabel)}
							<div class="pricing__body">
								{#if has(plan.priceNote) || has(plan.features)}
									<div class="pricing__includes">
										{#if has(plan.priceNote)}<p data-so-text={so_text?.('plans.priceNote', plan.id)} class="pricing__price-note">{plan.priceNote}</p>{/if}
										{#if has(plan.features)}<SoRichText data-so-text={so_text?.('plans.features', plan.id)} value={plan.features} class="pricing__features" />{/if}
									</div>
								{/if}
								{#if has(plan.actionLabel)}
									<SoLink data-so-text={so_text?.('plans.actionLabel', plan.id)} link={enquiry(plan.actionLink, plan.name)} appearance={featured ? 'primary' : 'secondary'} class={['pricing__action', so_o?.action, so_oi?.[plan.id]?.action]}>{plan.actionLabel}</SoLink>
								{/if}
							</div>
						{/if}
					</li>
				{/each}
			</ul>
		{/if}
	</div>
</section>

<style>
	.pricing {
		--pricing-ground: var(--so-color-background);
		--pricing-rule: var(--so-color-border);
		background-color: var(--pricing-ground);
		color: var(--so-color-text);
		padding-block: var(--so-space-section);
	}
	.pricing:where(.pricing--tone-inverse) {
		--pricing-ground: var(--so-color-inverse);
		--pricing-rule: color-mix(in srgb, var(--so-color-on-inverse) 18%, transparent);
		color: var(--so-color-on-inverse);
	}
	.pricing__inner {
		--pricing-split: 4;
		max-width: calc(var(--so-container-content) + 2 * var(--so-container-gutter));
		margin-inline: auto;
		padding-inline: var(--so-container-gutter);
	}

	/* The opening: the heading at the start, a sentence beside it at the end of the row. */
	.pricing__intro { display: grid; gap: var(--so-space-md) var(--so-grid-gutter); align-items: end; margin-block-end: var(--so-space-2xl); }
	.pricing__eyebrow { margin: 0 0 var(--so-space-xs); color: var(--so-surface-ink, var(--so-color-brand)); font-size: var(--so-text-eyebrow-size); font-weight: var(--so-text-eyebrow-weight); letter-spacing: var(--so-text-eyebrow-tracking); text-transform: var(--so-text-eyebrow-transform); }
	.pricing__heading { margin: 0; max-width: 18em; font-family: var(--so-text-h2-family); font-size: var(--so-text-h2-size); font-weight: var(--so-text-h2-weight); line-height: var(--so-text-h2-line-height); letter-spacing: var(--so-text-h2-tracking); text-wrap: balance; }
	.pricing__lead { margin: 0; max-width: 34em; font-size: var(--so-text-lead-size); line-height: var(--so-text-lead-line-height); text-wrap: pretty; }
	@media (min-width: 768px) {
		.pricing__intro { grid-template-columns: repeat(12, minmax(0, 1fr)); }
		.pricing__intro-title { grid-column: span 7; }
		.pricing__lead { grid-column: span 5; }
		:where(.pricing__intro) > .pricing__lead:where(:only-child) { grid-column: 1 / -1; }
	}

	.pricing:where(.pricing--tone-muted) { --pricing-ground: var(--so-color-surface-alt); }
	.pricing__plans { margin: 0; padding: 0; list-style: none; }
	.pricing__plan { display: grid; grid-template-columns: repeat(12,minmax(0,1fr)); gap: var(--so-grid-gutter); padding-block: var(--so-space-xl); border-block-start: 1px solid var(--pricing-rule); }
	.pricing__name { grid-column: span var(--pricing-split); }
	.pricing__body { grid-column: span calc(12 - var(--pricing-split)); display: flex; align-items: flex-start; justify-content: space-between; gap: var(--so-space-lg); flex-wrap: wrap; }
	.pricing__includes { flex: 1 1 18rem; }
	.pricing__title { margin: 0; font: var(--so-text-trade-weight, 770) var(--so-text-trade-size, var(--so-text-h2-size))/1 var(--so-font-display); letter-spacing: var(--so-text-display-tracking); }
	.pricing__badge, .pricing__description, .pricing__price-note { margin: var(--so-space-xs) 0; }
	.pricing__badge { font-weight: var(--so-text-eyebrow-weight); }
	.pricing__price-row { margin: var(--so-space-md) 0 0; display: flex; flex-wrap: wrap; align-items: baseline; gap: 0.3em; }
	.pricing__price {
		font: var(--so-text-h3-weight) var(--so-text-h3-size)/1.1 var(--so-font-display);
		font-variant-numeric: tabular-nums;
		letter-spacing: var(--so-text-h3-tracking);
	}
	.pricing__rate { display: inline-flex; flex-wrap: wrap; align-items: baseline; column-gap: 0.3em; }
	.pricing__period { font-weight: var(--so-text-button-weight); }
	.pricing__intro:where(:has(> .pricing__lead:only-child)) { margin-block-end: var(--so-space-lg); }
	.pricing__lead:where(:only-child) { max-width: 58em; }
	/* Give day rates a common axis between the names and the included work. */
	:where(.pricing--rates) .pricing__title { font-size: var(--so-text-h3-size); letter-spacing: var(--so-text-h3-tracking); }
	:where(.pricing--rates) .pricing__price { font-size: calc(var(--so-text-trade-size, var(--so-text-h2-size)) * 0.82); color: var(--so-surface-ink, var(--so-color-brand)); }
	:where(.pricing--rates) .pricing__price-row { margin-block-start: var(--so-space-xs); }
	@media (min-width: 1152px) {
		:where(.pricing--rates) .pricing__plan { --pricing-split: 6; }
		:where(.pricing--rates) .pricing__name:where(:has(.pricing__rate)) {
			display: grid;
			grid-template-columns: minmax(0, 3fr) minmax(0, 2fr);
			column-gap: var(--so-grid-gutter);
			align-content: start;
		}
		:where(.pricing--rates) .pricing__price-row { grid-column: 2; grid-row: 1 / span 3; margin: 0; align-self: start; }
	}
	:global(.pricing__action) { min-height: 48px; }
	@media (max-width: 767.98px) {
		.pricing__plan { display: flex; flex-direction: column; gap: var(--so-space-sm); }
	}
</style>
