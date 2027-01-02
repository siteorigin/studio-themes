<script>
	import { has } from '../runtime/util.js';
	import SoLink from '../runtime/Link.svelte';
	import SoRichText from '../runtime/RichText.svelte';

	let {
		eyebrow = 'Trade accounts',
		heading = 'Print for the studio, billed as you prefer',
		headingLevel = 'h2',
		lead = 'For designers and small publishers who send work every month. Annual billing takes two months off.',
		monthlyLabel = 'Monthly',
		annualLabel = 'Annual',
		switchLabel = 'Billing period',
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

	/** The billing period whose prices show: 'monthly' or 'annual'. */
	let billing = $state('monthly');

	/** Each plan's name sits one level below the section's heading (Heading 6 at most), so the outline skips none. */
	const itemHeading = $derived(`h${Math.min(Number(/^h([1-6])$/.exec(headingLevel)?.[1] ?? 2) + 1, 6)}`);
	// A clock range in the text ("16:30–17:30", in any digits, a word written onto it or not) reads from its start time
	// whichever way the page runs: in right-to-left prose the Unicode bidi rules would otherwise show its end time first.
	const CLOCK_RANGE = /(?<![\p{N}:])(\p{Nd}{1,2}:\p{Nd}{2}[ \t  ]*[–—-][ \t  ]*\p{Nd}{1,2}:\p{Nd}{2})(?![\p{N}:])/u;
	const hasIntro = $derived(has(eyebrow) || has(heading) || has(lead));
</script>

{#snippet prose(copy)}{#if CLOCK_RANGE.test(copy)}{#each String(copy).split(CLOCK_RANGE) as part, i (i)}{#if i % 2}<bdo dir="ltr">{part}</bdo>{:else}{part}{/if}{/each}{:else}{copy}{/if}{/snippet}

{#snippet price(period, amount, note)}
	{#if has(amount) || has(note)}
		<p class={['billing__price-row', billing !== period && 'so-choice-off']}>
			{#if has(amount)}<span class="billing__price"><bdi>{amount}</bdi></span>{/if}
			{#if has(note)}<span class="billing__price-note">{note}</span>{/if}
		</p>
	{/if}
{/snippet}

<section
	class={['billing', 'so-section', `billing--tone-${variant_tone}`, so_o?.root, className]}
	id={so_id} data-appear={so_appear} data-appear-stagger={so_stagger}
>
	<div class={['billing__inner', so_o?.container]}>
		{#if hasIntro}
			<div class={['billing__intro', so_o?.intro]}>
				{#if has(eyebrow) || has(heading)}
					<div class="billing__intro-title">
						{#if has(eyebrow)}<p data-so-text={so_text?.('eyebrow')} class="billing__eyebrow">{eyebrow}</p>{/if}
						{#if has(heading)}
							<svelte:element this={headingLevel} data-so-text={so_text?.('heading')} class={['billing__heading', so_o?.heading]}>{heading}</svelte:element>
						{/if}
					</div>
				{/if}
				{#if has(lead)}<p data-so-text={so_text?.('lead')} class={['billing__lead', so_o?.lead]}>{lead}</p>{/if}
			</div>
		{/if}
		<div class={['billing__switch', 'so-choice-group', so_o?.switch]} hidden={!has(plans)} role="group" aria-label={has(switchLabel) ? switchLabel : 'Billing period'}>
			<SoLink
				data-so-text={so_text?.('monthlyLabel')}
				link={null}
				appearance="secondary"
				so_control
				aria-pressed={billing === 'monthly'}
				onclick={() => (billing = 'monthly')}
				class={['billing__option', so_o?.option]}>{has(monthlyLabel) ? monthlyLabel : 'Monthly'}</SoLink
			>
			<SoLink
				data-so-text={so_text?.('annualLabel')}
				link={null}
				appearance="secondary"
				so_control
				aria-pressed={billing === 'annual'}
				onclick={() => (billing = 'annual')}
				class={['billing__option', so_o?.option]}>{has(annualLabel) ? annualLabel : 'Annual'}</SoLink
			>
		</div>
		{#if has(plans)}
			<ul class={['billing__plans', so_o?.grid]}>
				{#each plans as plan (plan.id)}
					{@const featured = has(plan.badge)}
					<li class={['billing__plan', featured && 'billing__plan--featured', so_o?.plan, so_oi?.[plan.id]?.plan]}>
						<div class="billing__name">
							<svelte:element this={itemHeading} data-so-text={so_text?.('plans.name', plan.id)} class="billing__title">{plan.name}</svelte:element>
							{#if featured}<p data-so-text={so_text?.('plans.badge', plan.id)} class="billing__badge">{plan.badge}</p>{/if}
							{#if has(plan.description)}<p data-so-text={so_text?.('plans.description', plan.id)} class="billing__description">{@render prose(plan.description)}</p>{/if}
							{#if has(plan.monthlyPrice) || has(plan.annualPrice)}
								<div class="billing__prices">
									{@render price('monthly', plan.monthlyPrice, plan.monthlyNote)}
									{@render price('annual', plan.annualPrice, plan.annualNote)}
								</div>
							{/if}
						</div>
						{#if has(plan.features) || has(plan.actionLabel)}
							<div class="billing__body">
								{#if has(plan.features)}
									<div class="billing__includes">
										<SoRichText data-so-text={so_text?.('plans.features', plan.id)} value={plan.features} class="billing__features" />
									</div>
								{/if}
								{#if has(plan.actionLabel)}
									<SoLink data-so-text={so_text?.('plans.actionLabel', plan.id)} link={plan.actionLink} appearance={featured ? 'primary' : 'secondary'} class={['billing__action', so_o?.action, so_oi?.[plan.id]?.action]}>{plan.actionLabel}</SoLink>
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
	.billing {
		--billing-ground: var(--so-color-background);
		--billing-rule: var(--so-color-border);
		--billing-mark: var(--so-color-brand);
		--billing-mark-text: var(--so-color-on-brand);
		background-color: var(--billing-ground);
		color: var(--so-color-text);
		padding-block: var(--so-space-section);
	}
	.billing:where(.billing--tone-muted) { --billing-ground: var(--so-color-surface-alt); --billing-column: var(--so-color-background); }
	.billing:where(.billing--tone-inverse) {
		--billing-ground: var(--so-color-inverse);
		--billing-column: color-mix(in srgb, var(--so-color-on-inverse) 8%, var(--so-color-inverse));
		--billing-rule: color-mix(in srgb, var(--so-color-on-inverse) 18%, transparent);
		--billing-mark: var(--so-color-accent);
		--billing-mark-text: var(--so-color-inverse);
		color: var(--so-color-on-inverse);
	}
	.billing__inner {
		--billing-split: 4;
		max-width: calc(var(--so-container-content) + 2 * var(--so-container-gutter));
		margin-inline: auto;
		padding-inline: var(--so-container-gutter);
	}

	/* The opening: the heading at the start, a sentence beside it at the end of the row. */
	.billing__intro { display: grid; gap: var(--so-space-md) var(--so-grid-gutter); align-items: end; margin-block-end: var(--so-space-2xl); }
	.billing__eyebrow { margin: 0 0 var(--so-space-xs); color: var(--so-surface-ink, var(--so-color-brand)); font-size: var(--so-text-eyebrow-size); font-weight: var(--so-text-eyebrow-weight); letter-spacing: var(--so-text-eyebrow-tracking); text-transform: var(--so-text-eyebrow-transform); }
	.billing__heading { margin: 0; max-width: 18em; font-family: var(--so-text-h2-family); font-size: var(--so-text-h2-size); font-weight: var(--so-text-h2-weight); line-height: var(--so-text-h2-line-height); letter-spacing: var(--so-text-h2-tracking); text-wrap: balance; }
	.billing__lead { margin: 0; max-width: 34em; font-size: var(--so-text-lead-size); line-height: var(--so-text-lead-line-height); text-wrap: pretty; }
	@media (min-width: 768px) {
		.billing__intro { grid-template-columns: repeat(12, minmax(0, 1fr)); }
		.billing__intro-title { grid-column: span 7; }
		.billing__lead { grid-column: span 5; }
		:where(.billing__intro) > .billing__lead:where(:only-child) { grid-column: 1 / -1; }
	}

	/* The switch: two options in one track, the chosen one filled. */
	.billing__switch { display: inline-flex; gap: var(--so-space-2xs); margin-block-end: var(--so-space-xl); padding: var(--so-space-2xs); border: 1px solid var(--billing-rule); border-radius: var(--so-radius-md); }
	:global(.billing__option) { min-height: 2.75rem; border-radius: var(--so-radius-sm); }
	:where(.billing__intro + .billing__switch) { margin-block-start: calc(var(--so-space-2xl) * -1 + var(--so-space-lg)); }

	.billing__plans { margin: 0; padding: 0; list-style: none; }
	.billing__plan { display: grid; grid-template-columns: repeat(12,minmax(0,1fr)); gap: var(--so-grid-gutter); padding-block: var(--so-space-xl); border-block-start: 1px solid var(--billing-rule); }
	.billing__name { grid-column: span var(--billing-split); }
	.billing__body { grid-column: span calc(12 - var(--billing-split)); display: flex; align-items: flex-start; justify-content: space-between; gap: var(--so-space-lg); flex-wrap: wrap; }
	.billing__includes { flex: 1 1 18rem; }
	.billing__title { margin: 0; font: var(--so-text-trade-weight, 770) var(--so-text-trade-size, var(--so-text-h2-size))/1 var(--so-font-display); letter-spacing: var(--so-text-display-tracking); }
	.billing__badge, .billing__description, .billing__price-note { margin: var(--so-space-xs) 0; }
	.billing__badge { font-weight: var(--so-text-eyebrow-weight); }
	.billing__price-row { margin: var(--so-space-md) 0 0; display: flex; flex-wrap: wrap; align-items: baseline; gap: 0.3em; }
	.billing__price { font-size: var(--so-text-h3-size); font-weight: var(--so-text-eyebrow-weight); font-variant-numeric: tabular-nums; }
	:global(.billing__action) { min-height: 48px; }
	@media (max-width: 767.98px) {
		.billing__plan { display: flex; flex-direction: column; gap: var(--so-space-sm); }
	}
</style>
