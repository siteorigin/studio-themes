<script>
	import { has } from '../runtime/util.js';
	import { visitorTextLang } from '../runtime/visitor-text.js';
	import SoLink from '../runtime/Link.svelte';
	import SoRichText from '../runtime/RichText.svelte';

	let {
		headingLevel = 'h2',
		optionsHeading = '', prompt = '', note = '',
		items = [], linkChoices = false, relatedSlug = '', enquiryLink = null,
		services = [], selectedOnly = false, subject = '',
		servicePage = null, serviceDetails = [], secondPage = null, secondDetails = '',
		heading, body = [],
		rateHeading = '', rate = '', unit = '', terms = [],
		returnLabel = '', returnLink = null,
		variant_tone = 'default',
		so_editing = false, so_text, so_o = undefined, so_oi,
		so_id = undefined, so_appear = undefined, so_stagger = undefined,
		class: className = ''
	} = $props();

	// Each option can belong to two services. Match the resolved page even after a rename.
	const service = $derived(relatedSlug?.trim());
	const matches = (link) => link?.href?.split(/[?#]/, 1)[0].replace(/\/$/, '').endsWith('/' + service);
	const choices = $derived(items.filter((item) =>
		has(item.title) && (!service || matches(item.service) || matches(item.secondService)) &&
		(!linkChoices || has(item.link) || so_editing)
	));
	const showOptions = $derived(choices.length > 0 && (linkChoices || has(enquiryLink) || so_editing));
	// Match by page, so a withdrawn service cannot leave its copy under the other heading.
	const selected = $derived([servicePage?.href, secondPage?.href]);
	const offers = $derived(services.filter((item) => has(item.title) &&
		(!selectedOnly || (item.page?.href && selected.includes(item.page.href)))));
	const priceUnit = (text) => text.charAt(0).toLowerCase() + text.slice(1);
	const showRate = $derived(has(rate) || has(terms));
	const showReturn = $derived(has(returnLabel) && (has(returnLink) || so_editing));
	// Let the visitor's language supply commas and the final conjunction.
	const list = new Intl.ListFormat(visitorTextLang(), { type: 'disjunction' });
	const parts = $derived.by(() => {
		if (linkChoices) return choices.flatMap((item, i) => i ? [{ separator: '. ' }, { item }] : [{ item }]);
		let index = 0;
		return list.formatToParts(choices.map((item) => item.title)).map((part) =>
			part.type === 'element' ? { item: choices[index++] } : { separator: part.value }
		);
	});

	function enquiry(title, link = enquiryLink) {
		const href = link?.href;
		if (!has(title) || !href?.startsWith('/') || href.startsWith('//')) return link;
		const [path, fragment] = href.split('#');
		const [route, query] = path.split('?');
		const params = new URLSearchParams(query);
		params.set('enquiry', title);
		return { ...link, href: route + '?' + params.toString().replaceAll('+', '%20') + (fragment ? '#' + fragment : '') };
	}
</script>

<section class={['guide', 'so-section', 'guide--' + variant_tone, so_o?.root, className]}
	hidden={!so_editing && !showOptions && !offers.length && !has(body) && !showRate && !showReturn}
	id={so_id} data-appear={so_appear} data-appear-stagger={so_stagger}>
	<div class={['guide__inner', so_o?.container]}>
		{#if showOptions}
			<div class="guide__row">
				{#if has(optionsHeading)}<svelte:element this={headingLevel} class={['guide__heading', so_o?.optionsHeading]} data-so-text={so_text?.('optionsHeading')}>{optionsHeading}</svelte:element>{/if}
				<p class={['guide__choices', so_o?.choices]}>
					{#if has(prompt)}<span data-so-text={so_text?.('prompt')}>{prompt}</span>{' '}{/if}{#each parts as part, i (i)}
						{#if part.item}
							{@const item = part.item}
							{#if linkChoices && has(item.intro)}<span data-so-text={so_text?.('items.intro', item.id)}>{item.intro}</span>{' '}{/if}<SoLink link={linkChoices ? item.link : enquiry(item.title)} appearance="link" data-so-text={so_text?.('items.title', item.id)} class={['guide__choice', so_o?.choice, so_oi?.[item.id]?.choice]}><span class="guide__name">{item.title}</span></SoLink>
						{:else}{part.separator}{/if}
					{/each}.{#if has(note)}{' '}<span data-so-text={so_text?.('note')}>{note}</span>{/if}
				</p>
			</div>
		{/if}
		{#if offers.length}
			<div class={['guide__services', so_o?.services]}>
				{#each offers as offer (offer.id)}
					{@const match = offer.page?.href ? selected.indexOf(offer.page.href) : -1}
					<section class={['guide__service', so_o?.service, so_oi?.[offer.id]?.service]}>
						<svelte:element this={headingLevel} class={['guide__heading', so_o?.serviceTitle]} data-so-text={so_text?.('services.title', offer.id)}>{offer.title}</svelte:element>
						{#if match === 0 && has(serviceDetails)}
							<SoRichText value={serviceDetails} class="guide__summary" data-so-text={so_text?.('serviceDetails')} />
						{:else if match === 1 && has(secondDetails)}
							<p class="guide__summary" data-so-text={so_text?.('secondDetails')}>{secondDetails}</p>
						{:else if has(offer.summary)}
							<p class="guide__summary" data-so-text={so_text?.('services.summary', offer.id)}>{offer.summary}</p>
						{/if}
						<div class="guide__booking">
							{#if has(offer.rate)}
								<p class={['guide__price', so_o?.servicePrice]}>
									<span data-so-text={so_text?.('services.rate', offer.id)}>{offer.rate}</span>{#if has(offer.unit)}{' '}<span data-so-text={so_text?.('services.unit', offer.id)}>{priceUnit(offer.unit)}</span>{/if}
								</p>
							{/if}
							{#if has(offer.actionLabel) && (has(offer.actionLink) || so_editing)}
								<SoLink link={offer.carry ? enquiry(subject, offer.actionLink) : offer.actionLink} appearance="primary" class={['guide__action', so_o?.action]} data-so-text={so_text?.('services.actionLabel', offer.id)}>
									{offer.actionLabel}<svg aria-hidden="true" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M2 12H21M13 4L21 12 13 20"/></svg>
								</SoLink>
							{/if}
						</div>
					</section>
				{/each}
			</div>
		{/if}
		{#if has(body)}
			<div class="guide__row">
				{#if has(heading)}<svelte:element this={headingLevel} class={['guide__heading', so_o?.heading]} data-so-text={so_text?.('heading')}>{heading}</svelte:element>{/if}
				<SoRichText value={body} data-so-text={so_text?.('body')} class={['guide__text', so_o?.body]} />
			</div>
		{/if}
		{#if showRate}
			<div class="guide__row">
				{#if has(rateHeading)}<svelte:element this={headingLevel} class={['guide__heading', so_o?.rateHeading]} data-so-text={so_text?.('rateHeading')}>{rateHeading}</svelte:element>{/if}
				<div class="guide__cost">
					{#if has(rate)}
						<p class={['guide__price', so_o?.price]}>
							<span data-so-text={so_text?.('rate')}>{rate}</span>{#if has(unit)}{' '}<span data-so-text={so_text?.('unit')}>{priceUnit(unit)}</span>{/if}
						</p>
					{/if}
					{#if has(terms)}<SoRichText value={terms} data-so-text={so_text?.('terms')} class={['guide__text', so_o?.terms]} />{/if}
				</div>
			</div>
		{/if}
		{#if showReturn}
			<nav class="guide__nav" aria-label={returnLabel}>
				<SoLink link={returnLink} appearance="plain" class={['guide__return', so_o?.back]}>
					{#if selectedOnly}<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M22 12H3M11 4L3 12 11 20"/></svg>{/if}
					<span data-so-text={so_text?.('returnLabel')}>{returnLabel}</span>
				</SoLink>
			</nav>
		{/if}
	</div>
</section>

<style>
	.guide {
		--guide-space: var(--so-space-2xl);
		padding: var(--guide-space) var(--so-container-gutter);
		color: var(--so-color-text);
		background: var(--so-color-background);
	}
	.guide:where(.guide--muted) { background: var(--so-color-surface-alt); }
	.guide:where(.guide--inverse) { background: var(--so-color-inverse); color: var(--so-color-on-inverse); }
	.guide__inner { max-width: var(--so-container-content); margin-inline: auto; display: grid; grid-template-columns: minmax(0, 1fr); gap: var(--guide-space); }
	.guide__row { display: grid; grid-template-columns: minmax(0, 5fr) minmax(0, 7fr); gap: var(--so-space-lg); align-items: start; }
	.guide__row:where(:not(:first-child)), .guide__nav { border-block-start: var(--so-border-default); padding-block-start: var(--guide-space); }
	.guide__heading { margin: 0; font: var(--so-text-trade-weight, var(--so-text-h2-weight)) var(--so-text-trade-size, var(--so-text-h2-size))/var(--so-text-trade-line-height, var(--so-text-h2-line-height)) var(--so-text-trade-family, var(--so-text-h2-family)); letter-spacing: var(--so-text-trade-tracking, var(--so-text-h2-tracking)); }
	.guide__choices, :global(.guide__text), .guide__cost { grid-column: -2 / -1; max-width: 60ch; margin: 0; text-wrap: pretty; }
	:global(.guide__choice) { display: inline; color: inherit; overflow-wrap: anywhere; }
	/* Keep a short choice on one line. Longer names can wrap within the column. */
	.guide__name { display: inline-block; max-width: 100%; text-decoration: inherit; text-underline-offset: inherit; }
	.guide__price, :global(.guide__text h3) {
		font: var(--so-text-button-weight) var(--so-text-lead-size)/1.3 var(--so-font-body);
		letter-spacing: var(--so-text-lead-tracking);
		margin: 0 0 var(--so-space-2xs);
	}
	:global(.guide__text h3:where(:not(:first-child))) { margin-block-start: var(--so-space-lg); }
	:global(.guide__text h3 + p) { margin-block-start: 0; }
	:global(.guide__text a) { padding-block: 0; }
	:global(.guide__text p + p) { margin-block-start: var(--so-space-md); }
	.guide__services { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: var(--guide-space) 6%; }
	.guide__service { display: flex; flex-direction: column; min-width: 0; }
	.guide__service:where(:only-child) { grid-column: 1 / -1; }
	:where(.guide__service) .guide__heading { line-height: 1.08; text-wrap: balance; }
	:global(.guide__summary) { margin: var(--so-space-sm) 0 0; max-width: 48ch; text-wrap: pretty; }
	.guide__booking:where(:not(:empty)) { margin-block-start: auto; padding-block-start: var(--so-space-lg); display: grid; grid-template-columns: minmax(0, 1fr); gap: var(--so-space-sm); }
	:where(.guide__booking) .guide__price { margin: 0; }
	:global(.guide__action) { min-height: 52px; width: min(100%, 17rem); justify-content: space-between; gap: var(--so-space-md); }
	.guide__nav { padding-block-start: var(--so-space-md); }
	:global(.guide__return) { --so-plain-link-line: none; display: inline-flex; align-items: center; gap: .5em; min-height: 44px; color: inherit; font-weight: var(--so-text-button-weight); }
	:global(.guide__return)::before { content: '←' / ''; }
	:global(.guide__return:where(:dir(rtl)))::before { content: '→' / ''; }
	:global(.guide__return:where(:has(svg)))::before { content: none; }
	:global(.guide__return:where(:dir(rtl))) svg { transform: scaleX(-1); }
	@media (hover: hover) {
		:global(.guide__return:where(:hover)) span { text-decoration: underline; text-decoration-thickness: 2px; text-underline-offset: .2em; }
	}
	@media (min-width: 768px) {
		.guide__service:where(:only-child) { display: grid; grid-template-columns: minmax(0, 7fr) minmax(0, 5fr); column-gap: 5%; align-items: start; }
		:where(.guide__service:only-child) :global(.guide__summary) { grid-column: 1; max-width: 54ch; }
		:where(.guide__service:only-child) .guide__booking { grid-column: 2; grid-row: 1 / 3; margin: 0; padding: 0; }
	}
	@media (max-width: 767.98px) {
		.guide { --guide-space: var(--so-space-xl); }
		.guide__services { grid-template-columns: minmax(0, 1fr); }
		.guide__service:where(:not(:first-child)) { padding-block-start: var(--guide-space); border-block-start: var(--so-border-default); }
		.guide__row { grid-template-columns: minmax(0, 1fr); gap: var(--so-space-md); }
	}
</style>
