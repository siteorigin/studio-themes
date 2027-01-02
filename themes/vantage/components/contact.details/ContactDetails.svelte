<script>

	import { has } from '../runtime/util.js';
	import SoIcon from '../runtime/Icon.svelte';
	import SoLink from '../runtime/Link.svelte';

	let {
		eyebrow = '',
		heading = 'Ways to reach us',
		headingLevel = 'h2',
		lead = 'Ring before you come with a large job, and we’ll have the papers out.',
		items,
		actionLabel = '',
		actionLink = null,
		iconPlacement = 'side',
		showRules = true,
		actionStyle = 'primary',
		variant_layout = 'default',
		variant_tone = 'default',
		so_text,
		so_oi,
		so_o = undefined,
		so_id = undefined,
		so_appear = undefined,
		so_stagger = undefined,
		class: className = ''
	} = $props();
</script>

<section
	class={[
		'contact', 'so-section',
		`contact--tone-${variant_tone}`,
		`contact--layout-${variant_layout}`,
		`contact--icons-${iconPlacement}`,
		showRules && 'contact--ruled',
		so_o?.root,
		className
	]}
	id={so_id}
	data-appear={so_appear}
	data-appear-stagger={so_stagger}
>
	<div class={['contact__inner', so_o?.container]}>
		{#if has(eyebrow) || has(heading) || has(lead) || has(actionLabel)}
			<div class={['contact__content', so_o?.content]}>
				{#if has(eyebrow) || has(heading) || has(lead)}
					<div class={['contact__intro', so_o?.intro]}>
						{#if has(eyebrow)}<p data-so-text={so_text?.('eyebrow')} class="contact__eyebrow">{eyebrow}</p>{/if}
						{#if has(heading)}
							<svelte:element this={headingLevel} data-so-text={so_text?.('heading')} class={['contact__heading', so_o?.heading]}>{heading}</svelte:element>
						{/if}
						{#if has(lead)}<p data-so-text={so_text?.('lead')} class={['contact__lead', so_o?.lead]}>{lead}</p>{/if}
					</div>
				{/if}
				{#if has(actionLabel)}
					<SoLink data-so-text={so_text?.('actionLabel')} link={actionLink} appearance={actionStyle} class={['contact__action', so_o?.action]}>{actionLabel}</SoLink>
				{/if}
			</div>
		{/if}
		{#if has(items)}
			<ul class={['contact__list', so_o?.list]}>
				{#each items as item (item.id)}
					{@const at = String(item.value).indexOf('@')}
					<li class={['contact__method', so_o?.method, so_oi?.[item.id]?.method]}>
						<div class="contact__name">
							{#if iconPlacement !== 'hidden' && has(item.icon)}<div class={['contact__icon', so_o?.icon, so_oi?.[item.id]?.icon]}><SoIcon name={item.icon} /></div>{/if}
							<span data-so-text={so_text?.('items.label', item.id)} class={['contact__label', so_o?.label, so_oi?.[item.id]?.label]}>{item.label}</span>
						</div>
						<SoLink data-so-text={so_text?.('items.value', item.id)} link={item.link} appearance="plain" class={['contact__value', at > 0 && 'contact__email', so_o?.value, so_oi?.[item.id]?.value]}>
							{#if at > 0}<span>{item.value.slice(0, at)}<wbr />{item.value.slice(at)}</span>{:else}{item.value}{/if}
						</SoLink>
					</li>
				{/each}
			</ul>
		{/if}
	</div>
</section>

<style>
	.contact {
		--contact-ground: var(--so-color-background);
		--contact-column: var(--so-color-surface-alt);
		--contact-rule: var(--so-color-border);
		--contact-quiet: var(--so-color-muted);
		background-color: var(--contact-ground);
		color: var(--so-color-text);
		padding-block: var(--so-space-section);
	}
	.contact:where(.contact--tone-muted) { --contact-ground: var(--so-color-surface-alt); --contact-column: var(--so-color-background); }
	.contact:where(.contact--tone-inverse) {
		--contact-ground: var(--so-color-inverse);
		--contact-column: color-mix(in srgb, var(--so-color-on-inverse) 8%, var(--so-color-inverse));
		--contact-rule: color-mix(in srgb, var(--so-color-on-inverse) 18%, transparent);
		--contact-quiet: color-mix(in srgb, var(--so-color-on-inverse) 78%, transparent);
		color: var(--so-color-on-inverse);
	}
	.contact__inner {
		--contact-split: 5;
		max-width: calc(var(--so-container-content) + 2 * var(--so-container-gutter));
		margin-inline: auto;
		padding-inline: var(--so-container-gutter);
	}

	/* The introduction and its action. */
	.contact__content { display: flex; flex-direction: column; align-items: flex-start; gap: var(--so-space-lg); min-width: 0; margin-block-end: var(--so-space-2xl); }
	.contact__intro { display: flex; flex-direction: column; gap: var(--so-space-sm); }
	.contact__eyebrow { margin: 0; color: var(--so-surface-ink, var(--so-color-brand)); font-size: var(--so-text-eyebrow-size); font-weight: var(--so-text-eyebrow-weight); line-height: var(--so-text-eyebrow-line-height); letter-spacing: var(--so-text-eyebrow-tracking); text-transform: var(--so-text-eyebrow-transform); }
	.contact__heading { margin: 0; max-width: 18em; font-family: var(--so-text-h2-family); font-size: var(--so-text-h2-size); font-weight: var(--so-text-h2-weight); line-height: var(--so-text-h2-line-height); letter-spacing: var(--so-text-h2-tracking); text-wrap: balance; }
	.contact__lead { margin: 0; max-width: 30em; font-size: var(--so-text-lead-size); line-height: var(--so-text-lead-line-height); text-wrap: pretty; }
	@media (min-width: 1024px) {
		:where(.contact--layout-default, .contact--layout-details-first) .contact__inner { display: grid; grid-template-columns: repeat(12, minmax(0, 1fr)); column-gap: var(--so-grid-gutter); align-items: start; }
		:where(.contact--layout-default, .contact--layout-details-first) .contact__content { grid-column: span var(--contact-split); margin-block-end: 0; padding-inline-end: var(--so-space-xl); }
		:where(.contact--layout-default, .contact--layout-details-first) .contact__list { grid-column: span calc(12 - var(--contact-split)); }
		:where(.contact--layout-details-first) .contact__content { order: 1; padding-inline: var(--so-space-xl) 0; }
		:where(.contact--layout-default, .contact--layout-details-first) :where(.contact__inner) > :only-child { grid-column: 1 / -1; }
	}

	.contact__list { display: grid; grid-template-columns: minmax(0, 1fr); margin: 0; padding: 0; list-style: none; min-width: 0; }
	.contact__method { display: grid; grid-template-columns: subgrid; min-width: 0; }
	@media (min-width: 768px) {
		:where(.contact--layout-default, .contact--layout-details-first, .contact--layout-stacked) .contact__list { grid-template-columns: fit-content(35%) minmax(0, 1fr); column-gap: var(--so-space-xl); }
		:where(.contact--layout-default, .contact--layout-details-first, .contact--layout-stacked) .contact__method { grid-column: 1 / -1; }
	}
	.contact__name { display: flex; align-items: center; gap: var(--so-space-sm); min-width: 0; padding-block: var(--so-space-lg); }
	:where(.contact--icons-above) .contact__name { flex-direction: column; align-items: flex-start; justify-content: center; gap: var(--so-space-xs); }
	.contact__icon { display: flex; flex: none; color: var(--so-surface-ink, var(--so-color-brand)); }
	.contact__icon :global(svg) { width: 1.5rem; height: 1.5rem; }
	.contact__label { min-width: 0; font-size: var(--so-text-eyebrow-size); font-weight: var(--so-text-eyebrow-weight); line-height: var(--so-text-eyebrow-line-height); letter-spacing: var(--so-text-eyebrow-tracking); overflow-wrap: anywhere; }
	:global(.contact__value) {
		--so-plain-link-line: none;
		transition: color 150ms cubic-bezier(0.2, 0, 0, 1);
		display: flex;
		align-items: center;
		min-width: 0;
		min-height: 2.75rem;
		padding-block: var(--so-space-lg);
		font-family: var(--so-text-h3-family);
		font-size: var(--so-text-h3-size);
		font-weight: var(--so-text-h3-weight);
		line-height: var(--so-text-h3-line-height);
		letter-spacing: var(--so-text-h3-tracking);
		overflow-wrap: anywhere;
		text-wrap: pretty;
	}
	:global(.contact__value:where([href^="tel:" i], [href^="mailto:" i])) {
		--so-plain-link-line: underline;
		text-decoration-thickness: 2px;
		text-underline-offset: 0.2em;
	}
	@media (hover: hover) {
		:global(.contact__value:where(a:hover:not([href^="tel:" i], [href^="mailto:" i]))) { color: var(--so-link-hover, var(--so-surface-ink-hover, var(--so-color-brand-strong))); }
	}
	:where(.contact--ruled .contact__method:not(:last-child)) > :global(.contact__value) { border-block-end: 1px solid var(--contact-rule); }

	@media (max-width: 767.98px) {
		:global(.contact__email) { font-size: calc(1.25 * var(--so-text-button-size)); text-wrap: wrap; }
	}

	/* Columns: each way under a rule, its label over its value. */
	@media (min-width: 768px) {
		:where(.contact--layout-columns) .contact__list { display: grid; grid-template-columns: repeat(auto-fit, minmax(12rem, 1fr)); gap: var(--so-space-xl) var(--so-grid-gutter); }
	}
	:where(.contact--layout-columns) .contact__method { display: flex; flex-direction: column; gap: var(--so-space-xs); padding-block-start: var(--so-space-md); border-block-start: 2px solid currentColor; }
	:where(.contact--layout-columns) .contact__name { padding: 0; background: none; }
	:where(.contact--layout-columns) :global(.contact__value) { padding: 0; border: 0; }

	@media (max-width: 767.98px) {
		:where(.contact--layout-default, .contact--layout-details-first, .contact--layout-stacked) .contact__name { flex-direction: row; align-items: center; padding-block: var(--so-space-md) 0; }
		.contact__icon :global(svg) { width: 1.25rem; height: 1.25rem; }
		:where(.contact--layout-default, .contact--layout-details-first, .contact--layout-stacked) :global(.contact__value) { padding-block: var(--so-space-xs) var(--so-space-lg); border: 0; }
	}
</style>
