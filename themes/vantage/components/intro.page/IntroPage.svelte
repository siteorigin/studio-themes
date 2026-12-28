<script>
	import { page } from '$app/state';
	import { onMount, getContext } from 'svelte';
	import { resolve } from '$app/paths';
	import { has } from '../runtime/util.js';
	import SoImage from '../runtime/Image.svelte';
	import SoLink from '../runtime/Link.svelte';
	import { visitorText, visitorTextLang } from '../runtime/visitor-text.js';

	let {
		eyebrow = '',
		carryTitle = false,
		session = '',
		sessionLabel = 'When',
		feeLabel = 'Fee',
		fee = '',
		inverseEdge = false,
		otherLabel = '',
		otherLink = null,
		heading = 'Page title',
		turn = '',
		terms = '',
		priceBasis = '',
		subject = '',
		headingLevel = 'h1',
		lead = '',
		detail = { src: null, alt: '' },
		detailFact = '',
		pictureFit = 'auto',
		actionLabel = '',
		actionLink = null,
		showBreadcrumbs = false,
		slot_metadata = undefined,
		variant_tone = 'muted',
		variant_layout = 'default',
		titleSize = 'regular',
		headingEntrance = 'none',
		showRule = false,
		ruleColor = 'var(--so-color-accent)',
		so_text,
		so_o = undefined,
		so_px = undefined,
		so_id = undefined,
		so_appear = undefined,
		so_stagger = undefined,
		so_eager = false,
		so_editing = false,
		class: className = ''
	} = $props();

	// The trail the page hands down, from Home to the page itself ({ name, route }), as its structured data gives it to
	// search engines. Nothing on Home, or where no page hands one down.
	const trail = getContext('siteorigin:breadcrumb');
	const steps = $derived(showBreadcrumbs === true && Array.isArray(trail) && trail.length > 1 ? trail : []);
	const titled = $derived(has(heading) || has(turn));
	// The page's next step sits with its description, so the arrival answers and offers the way on in one screen.
	const alternative = $derived(has(otherLabel) && (has(otherLink) || so_editing));
	const acting = $derived(has(actionLabel) && (has(actionLink) || so_editing));
	const hasContent = $derived(steps.length > 0 || has(eyebrow) || titled || has(lead) || acting || alternative || factLine || slot_metadata);
	const pictured = $derived(!!detail?.src);
	const offer = $derived(variant_layout === 'offer' && !pictured);
	const whole = $derived(pictured && (pictureFit === 'contain' || (pictureFit === 'auto' && detail.width && detail.height && (detail.height > detail.width || detail.width > 2 * detail.height))));
	const long = $derived((heading?.length ?? 0) + (turn?.length ?? 0) > 48);
	const factLine = $derived(has(terms) || has(detailFact) || has(session) || has(fee));
	// The breadcrumb's name and Home's, in the language of the page.
	const text = visitorText();
	const textLang = visitorTextLang();
	const uid = $props.id();
	const nameId = `so-crumbs:${uid}`;

	let live = $state(false);
	onMount(() => { live = true; });

	// Only a local enquiry link receives a suggested subject. Keep the destination’s fragment.
	function enquiry(link, title) {
		if (!link?.href?.startsWith('/') || link.href.startsWith('//')) return link;
		const [path, hash] = link.href.split('#');
		// A visitor who landed at the top of the form page can still use its section link.
		const jumping = live && hash && path.replace(/\/$/, '') === page.route.id;
		const subject = carryTitle ? title : jumping && page.url.searchParams.get('enquiry')?.slice(0, 180);
		if (!subject) return link;
		const reminder = carryTitle && has(session) ? '&session=' + encodeURIComponent(session) : '';
		const separator = path.includes('?') ? '&' : '?';
		return { ...link, href: path + separator + 'enquiry=' + encodeURIComponent(subject) + reminder + (hash ? '#' + hash : '') };
	}
</script>

{#snippet breadcrumbs()}
	<!-- Named by a hidden element rather than aria-label, so the name can be marked as English when it is. -->
	<nav class={['intro__breadcrumb', so_o?.breadcrumb]} aria-labelledby={nameId}>
		<span id={nameId} hidden lang={textLang('breadcrumb')}>{text().breadcrumb}</span>
		<ol class="intro__crumbs">
			{#each steps as step, i (i)}
				<li class="intro__crumb">
					{#if i < steps.length - 1}
						{#if i > 0}<span aria-hidden="true" class="intro__separator">/</span>{/if}
						<a class="intro__crumb-link" href={resolve(step.route)} lang={step.name ? undefined : textLang('home')}>{step.name || text().home}</a>
					{:else}
						<!-- The page's own name follows as its title: said to a screen reader here, not shown twice. -->
						<span aria-current="page" class="so-visually-hidden">{step.name}</span>
					{/if}
				</li>
			{/each}
		</ol>
	</nav>
{/snippet}

<section
	class={['intro', 'so-section', `intro--tone-${variant_tone}`, `intro--layout-${variant_layout}`, `intro--size-${titleSize}`, inverseEdge && 'intro--inverse-edge', pictured && 'intro--pictured', whole && 'intro--whole', slot_metadata && 'intro--metadata', !pictured && !titled && !has(lead) && !has(eyebrow) && !factLine && !slot_metadata && !steps.length && acting && 'intro--action', long && 'intro--long', so_o?.root, className]}
	id={so_id}
	data-appear={so_appear}
	data-appear-stagger={so_stagger}
>
	<div class={['intro__container', so_o?.container]}>
		{#if hasContent}
			{#if offer && steps.length}{@render breadcrumbs()}{/if}
			<div class={['intro__content', so_o?.content]}>
				{#if steps.length || has(eyebrow) || titled || factLine || slot_metadata || (offer && has(lead))}
					<div class={['intro__title', so_o?.title]}>
						{#if !offer && steps.length}{@render breadcrumbs()}{/if}
						{#if has(eyebrow)}<p data-so-text={so_text?.('eyebrow')} class={['intro__eyebrow', so_o?.eyebrow]}>{eyebrow}</p>{/if}
						{#if titled}
							<svelte:element this={headingLevel} data-appear={headingEntrance === 'words' ? 'words' : undefined} class={['intro__heading', so_o?.heading]}>
								{#if has(heading)}<span data-so-text={so_text?.('heading')} class="intro__statement">{heading}</span>{/if}{' '}{#if has(turn)}<strong data-so-text={so_text?.('turn')} class={['intro__turn', so_o?.turn]}>{turn}</strong>{/if}
							</svelte:element>
						{/if}
						{@render slot_metadata?.()}
						{#if has(session) || has(fee)}
							<dl class="intro__session">
								{#if has(session)}
									<dt data-so-text={so_text?.('sessionLabel')}>{sessionLabel}</dt>
									<dd data-so-text={so_text?.('session')}>{session}</dd>
								{/if}
								{#if has(fee)}
									<dt data-so-text={so_text?.('feeLabel')}>{feeLabel}</dt>
									<dd>
										<span data-so-text={so_text?.('fee')}>{fee}</span>{#if has(priceBasis) && !(offer && has(terms))}{' '}<span data-so-text={so_text?.('priceBasis')}>{priceBasis}</span>{/if}
									</dd>
								{/if}
							</dl>
						{/if}
						{#if offer && has(lead)}
							<p data-so-text={so_text?.('lead')} class={['intro__lead', so_o?.lead]}>{lead}</p>
						{/if}
						{#if !offer && (has(terms) || has(detailFact))}
							<p class="intro__fact">
								{#if has(terms)}<strong data-so-text={so_text?.('terms')} class="intro__terms">{terms}</strong>{/if}
								{#if has(detailFact)}<span data-so-text={so_text?.('detailFact')}>{detailFact}</span>{/if}
							</p>
						{/if}
					</div>
				{/if}
				{#if (offer ? has(terms) || has(detailFact) : has(lead)) || acting || alternative}
					<div class={['intro__description', so_o?.description]}>
						{#if offer}
							<div>
								{#if has(terms)}
									<p class="intro__price">
										<strong data-so-text={so_text?.('terms')}>{terms}</strong>
										{#if has(priceBasis)}<span data-so-text={so_text?.('priceBasis')}>{priceBasis}</span>{/if}
									</p>
								{/if}
								{#if has(detailFact)}<p class="intro__timing" data-so-text={so_text?.('detailFact')}>{detailFact}</p>{/if}
							</div>
						{:else if has(lead)}<p data-so-text={so_text?.('lead')} class={['intro__lead', so_o?.lead]}>{lead}</p>{/if}
						{#if acting}
							<SoLink data-so-text={so_text?.('actionLabel')} link={enquiry(actionLink, has(subject) ? subject : heading)} appearance="primary" class={['intro__action', so_o?.action]}>{actionLabel}<svg aria-hidden="true" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M2 12H21M13 4L21 12 13 20"/></svg></SoLink>
						{/if}
						{#if alternative}
							<SoLink data-so-text={so_text?.('otherLabel')} link={otherLink} appearance="text" class="intro__action intro__action--text">{otherLabel}</SoLink>
						{/if}
					</div>
				{/if}
			</div>
		{/if}
		{#if showRule && hasContent}
			<hr class="intro__rule" aria-hidden="true" style:border-color={ruleColor} />
		{/if}
		{#if pictured}
			<figure class="intro__figure">
				<SoImage image={detail} eager={so_eager} sizes="(min-width: 768px) 59vw, 100vw" frame={so_px?.detail} class={['intro__media', so_o?.detail]} />
			</figure>
		{/if}
	</div>
</section>

<style>
	.intro {
		--paper: var(--so-color-accent);
		--ink: var(--so-color-sign-ink, var(--so-color-inverse));
		position: relative;
		container-type: inline-size;
		background: var(--paper);
		color: var(--ink);
	}
	.intro:where(.intro--tone-muted) { --so-link-hover: color-mix(in srgb, var(--ink) 82%, var(--paper)); }
	.intro:where(.intro--tone-default) { --paper: var(--so-color-background); --ink: var(--so-color-text); }
	.intro:where(.intro--tone-inverse) { --paper: var(--so-color-inverse); --ink: var(--so-color-on-inverse); }
	.intro__container {
		display: grid;
		position: relative;
		isolation: isolate;
		align-items: center;
		margin-inline: auto;
		max-width: calc(var(--so-container-content) + 2 * var(--so-container-gutter));
		padding: min(4.6cqw, 5rem) var(--so-container-gutter) min(8cqw, 8rem);
	}
	:where(.intro:not(.intro--pictured), .intro--whole)::after {
		content: '';
		position: absolute;
		inset-block-end: -1px;
		inset-inline-end: 0;
		background: var(--so-color-background);
		width: 29%;
		height: min(6vw, 6rem);
		clip-path: polygon(66% 0,100% 0,100% 100%,0 100%,0 66%,33% 66%,33% 33%,66% 33%);
	}
	.intro:where(.intro--inverse-edge)::after { background: var(--so-color-inverse); }
	.intro__session {
		display: grid;
		grid-template-columns: fit-content(36%) minmax(0, 1fr);
		gap: var(--so-space-xs) var(--so-space-lg);
		margin: var(--so-space-lg) 0 0;
		font-size: clamp(var(--so-text-button-size), 1.3cqw, calc(var(--so-text-button-size) * 1.125));
		line-height: 1.42;
		font-variant-numeric: tabular-nums;
		overflow-wrap: anywhere;
	}
	.intro__session dt { font-weight: var(--so-text-button-weight); }
	.intro__session dd { margin: 0; text-wrap: pretty; }
	@container (width < 480px) {
		.intro__session { column-gap: var(--so-space-md); margin-block-start: var(--so-space-md); }
	}
	.intro__content { --intro-share: 7; display: grid; align-items: center; gap: clamp(var(--so-space-md), 2cqw, var(--so-space-lg)) 5%; min-width: 0; }
	/* Only the two text boxes sit above the photograph. The open part of the grid stays selectable in Studio. */
	.intro__title, .intro__description { min-width: 0; z-index: 1; }
	.intro__heading {
		margin: 0;
		font: var(--so-text-display-weight) min(6.15cqw, 6.0em)/0.96 var(--so-font-display);
		letter-spacing: var(--so-text-display-tracking);
		word-spacing: 0.025em;
		font-variation-settings: 'wdth' 94;
		text-wrap: balance;
		hyphens: manual;
	}
	.intro__turn { font-weight: inherit; }
	:where(.intro:not(.intro--pictured)) .intro__turn { display: block; }
	.intro__eyebrow, .intro__fact { margin: 0; font-size: var(--so-text-small-size); font-weight: var(--so-text-button-weight); letter-spacing: calc(var(--so-text-body-tracking) * 3); }
	.intro__eyebrow { margin-block-end: var(--so-space-xs); }
	.intro__fact { display: flex; align-items: baseline; flex-wrap: wrap; gap: var(--so-space-xs) var(--so-space-md); margin-block-start: var(--so-space-md); }
	.intro__terms { font: var(--so-text-h3-weight) var(--so-text-wordmark-size, var(--so-text-h3-size))/1.12 var(--so-font-display); letter-spacing: var(--so-text-h3-tracking); font-variant-numeric: tabular-nums; }
	:where(.intro__terms) + span { font-size: var(--so-text-body-size); }
	.intro__description { display: flex; flex-direction: column; align-items: flex-start; gap: var(--so-space-lg); }
	.intro__lead { margin: 0; max-width: 42ch; font-size: clamp(var(--so-text-body-size), 1.45cqw, 1.3em); line-height: 1.45; font-weight: var(--so-text-body-weight); letter-spacing: calc(var(--so-text-body-tracking) * 4); text-wrap: pretty; }
	:where(.intro) :global(.intro__action) {
		--so-btn-bg: var(--ink);
		--so-btn-fg: var(--paper);
		--so-btn-bg-hover: var(--so-link-hover, color-mix(in srgb, var(--ink) 82%, var(--paper)));
		display: inline-flex;
		gap: clamp(1rem, 2.8cqw, 2.5rem);
		align-items: center;
		max-width: 100%;
		min-height: 52px;
		padding: 0.75em 1.25em;
		color: var(--so-btn-fg);
		background: var(--so-btn-bg);
	}
	:where(.intro) :global(.intro__action:where(:focus-visible)) { outline: 3px solid var(--ink); outline-offset: 3px; }
	:where(.intro) :global(.intro__action--text) {
		--so-btn-arrow-room: 0px;
		--so-btn-fg: var(--ink);
		--so-btn-bg: transparent;
		min-height: 44px;
		padding: 0;
		font-weight: var(--so-text-button-weight);
		text-decoration: none;
	}
	.intro__description:where(:has(:global(.intro__action--text[href^="tel:"]))) { gap: var(--so-space-sm); }
	:where(.intro) :global(.intro__action--text:where([href^="tel:"])) { font-size: var(--so-text-lead-size); display: inline-flex; align-items: center; }
	:global(.intro__action--text)::after { content: none; }
	.intro__figure { min-width: 0; margin: 0; }
	:global(.intro__media) { display: block; width: 100%; height: 100%; object-fit: cover; object-position: left center; }
	:where(.intro--whole) :global(.intro__media) { height: auto; max-height: min(46rem, 65svh); object-fit: contain; object-position: center; }
	:where(.intro--whole) .intro__container { gap: var(--so-grid-gutter); padding-block: clamp(1.5rem, 4cqw, 4rem) clamp(2.75rem, 7cqw, 7rem); }
	:where(.intro--size-compact) .intro__heading { font-size: min(5cqw, 4.941em); }
	:where(.intro--size-large) .intro__heading { font-size: min(9.75cqw, 9.355em); line-height: 0.9; }
	:where(.intro--long) .intro__heading { font-size: min(4.6cqw, 4.706em); line-height: 1; }
	:where(.intro--long.intro--size-large) .intro__heading { font-size: min(5.2cqw, 5.177em); }
	:where(.intro--long.intro--size-compact) .intro__heading { font-size: min(3.65cqw, 3.765em); font-variation-settings: 'wdth' 87; }

	@container (min-width: 768px) {
		:where(.intro:not(.intro--pictured):is(.intro--layout-split, .intro--layout-offer)) .intro__content:where(:has(.intro__description:not(:empty))) {
			grid-template-columns: minmax(0, calc(95% * var(--intro-share, 7) / 12)) minmax(0, 1fr);
		}
		/* Use the same five columns and gutter as an adjoining enquiry form. */
		:where(.intro:not(.intro--pictured).intro--layout-split:has(+ :global(.so-form))) .intro__content {
			grid-template-columns: minmax(0, calc((100% + var(--so-grid-gutter)) * 5 / 12 - var(--so-grid-gutter))) minmax(0, 1fr);
			column-gap: var(--so-grid-gutter);
		}
		:where(.intro--whole) .intro__container {
			grid-template-columns: repeat(12, minmax(0, 1fr));
		}
		:where(.intro--whole) .intro__content { grid-column: span 6; }
		:where(.intro--whole) .intro__figure { grid-column: span calc(12 - 6); }
		/* The photograph alone is clipped. The title keeps a solid ground as it grows. */
		:where(.intro--pictured:not(.intro--whole, .intro--long)) .intro__container {
			min-height: min(42cqw, 43rem);
			padding-block-end: min(5cqw, 5rem);
		}
		:where(.intro--pictured:not(.intro--whole, .intro--long)) .intro__figure {
			position: absolute;
			z-index: 0;
			inset-block: 0;
			inset-inline-end: 0;
			width: 59%;
			clip-path: polygon(42% 0,100% 0,100% 100%,0 100%,0 76%,14% 76%,14% 58%,24% 58%,24% 26%,42% 26%);
		}
		:where(.intro--pictured:not(.intro--whole, .intro--long)) .intro__title { max-width: 52%; background: var(--paper); }
		:where(.intro--pictured:not(.intro--whole, .intro--long)) .intro__description { max-width: 37.4%; }
		:where(.intro--long.intro--pictured:not(.intro--whole)) .intro__content { grid-template-columns: 56% minmax(0, 1fr); }
		:where(.intro--long.intro--pictured:not(.intro--whole)) .intro__container { padding-block-end: 0; gap: var(--so-space-lg); }
		:where(.intro--long.intro--pictured:not(.intro--whole)) .intro__figure { height: 32cqw; clip-path: polygon(78% 0,100% 0,100% 100%,0 100%,0 21%,26% 21%,26% 14%,52% 14%,52% 7%,78% 7%); }
	}
	@container (max-width: 767.98px) {
		.intro__container { padding-block: var(--so-space-xl) var(--so-space-2xl); }
		:where(.intro--pictured:not(.intro--whole)) .intro__container { padding-block-end: 0; }
		:where(.intro--metadata.intro--pictured:not(.intro--whole)) .intro__container { gap: var(--so-space-md); }
		.intro__heading { font-size: min(11.6cqw, 4.235em); }
		:where(.intro--size-large) .intro__heading { font-size: min(17.8cqw, 6.024em); }
		:where(.intro--size-compact, .intro--long) .intro__heading { font-size: min(10cqw, 3.765em); line-height: 1; }
		:where(.intro--long.intro--size-large) .intro__heading { font-size: min(11.2cqw, 4.235em); }
		:where(.intro--long.intro--size-compact) .intro__heading { font-size: min(8.4cqw, 3.177em); font-variation-settings: 'wdth' 87; }
		.intro__eyebrow { font-size: var(--so-text-eyebrow-size); }
		.intro__lead { font-size: var(--so-text-button-size); max-width: 38ch; }
		:where(.intro) :global(.intro__action) { min-height: 48px; font-size: var(--so-text-small-size); }
		:where(.intro:not(.intro--whole)) .intro__figure { height: 48cqw; margin-inline: calc(-1 * var(--so-container-gutter)); }
		:where(.intro--whole) .intro__figure { width: 100%; margin-inline: auto; }
	}
	@container (max-width: 767.98px) {
		:where(.intro:not(.intro--whole)) .intro__figure { clip-path: polygon(78% 0,100% 0,100% 100%,0 100%,0 33%,26% 33%,26% 22%,52% 22%,52% 11%,78% 11%); }
	}

	.intro:where(.intro--action)::after { content: none; }
	:where(.intro--action) .intro__container { padding: 0; }
	:where(.intro--action) .intro__description { flex-flow: row wrap; align-items: center; row-gap: var(--so-space-xs); }
	.intro__crumbs { display: flex; flex-wrap: wrap; list-style: none; margin: 0 0 var(--so-space-sm); padding: 0; }
	.intro__crumb-link { display: inline-flex; align-items: center; min-height: 44px; min-width: 44px; color: inherit; font-size: var(--so-text-small-size); text-decoration: none; text-underline-offset: 4px; }
	@media (hover: hover) {
		.intro__crumb-link:where(:hover) { text-decoration: underline; }
	}
	.intro__crumb { display: flex; align-items: center; }
	.intro__separator { margin-inline: var(--so-space-sm); }
	.intro__rule { margin: 0; border: 0; border-block-start: 2px solid; }
	:where(.intro--layout-centered:not(.intro--pictured)) .intro__content { text-align: center; justify-items: center; }
	:where(.intro--layout-centered:not(.intro--pictured)) .intro__description { align-items: center; }
	:where(.intro--layout-reading:not(.intro--pictured)) .intro__content { max-width: var(--so-container-reading); margin-inline: auto; }
	:where(.intro--layout-default) .intro__heading { max-width: 19ch; }
	@container (min-width: 768px) {
		:where(.intro--pictured:not(.intro--whole, .intro--long):dir(rtl)) .intro__figure {
			clip-path: polygon(0 0,58% 0,58% 26%,76% 26%,76% 58%,86% 58%,86% 76%,100% 76%,100% 100%,0 100%);
		}
	}

	/* A picture against a dark step leaves the lower half of its leading edge in view. */
	:where(.intro--inverse-edge.intro--pictured:not(.intro--whole)) :global(.intro__media) { object-position: center top; }
	@container (min-width: 768px) {
		:where(.intro--inverse-edge.intro--pictured:not(.intro--whole, .intro--long)) .intro__container { min-height: min(34cqw, 34rem); padding-block: min(3.6cqw, 4rem); }
		:where(.intro--inverse-edge.intro--pictured:not(.intro--whole, .intro--long)) .intro__figure {
			width: calc(50% + max(0px, 50cqw - 50%));
			inset-inline-end: min(0px, 50% - 50cqw);
			clip-path: polygon(25% 0, 100% 0, 100% 100%, 0 100%, 0 43%, 5% 43%, 5% 33%, 14% 33%, 14% 17%, 25% 17%);
		}
		:where(.intro--inverse-edge.intro--pictured:not(.intro--whole, .intro--long):dir(rtl)) .intro__figure {
			clip-path: polygon(75% 0, 0 0, 0 100%, 100% 100%, 100% 43%, 95% 43%, 95% 33%, 86% 33%, 86% 17%, 75% 17%);
		}
		:where(.intro--inverse-edge.intro--pictured:not(.intro--whole, .intro--long)) :global(.intro__media) { object-position: left top; }
		:where(.intro--inverse-edge.intro--pictured:not(.intro--whole, .intro--long)) .intro__title { max-width: 50%; }
		:where(.intro--inverse-edge.intro--pictured:not(.intro--whole, .intro--long)) .intro__description { max-width: 44%; }
		:where(.intro--inverse-edge.intro--pictured) .intro__lead { text-wrap: balance; }
	}

	/* Keep an offer's price, basis and turnaround beside the action, even with a long title. */
	:where(.intro--layout-offer:not(.intro--pictured)) .intro__heading { font-size: clamp(1.9em, 5.95cqw, 5.4em); }
	:where(.intro--layout-offer:not(.intro--pictured)) .intro__lead { margin-block-start: clamp(1rem, 1.5cqw, 1.5rem); max-width: 44ch; text-wrap: pretty; }
	.intro__price { display: flex; flex-wrap: wrap; align-items: baseline; gap: 0.65rem; margin: 0; font-weight: var(--so-text-button-weight); }
	.intro__price strong { font: var(--so-text-h2-weight) clamp(2.6em, 4.1cqw, 4.25em)/1 var(--so-font-display); letter-spacing: var(--so-text-h2-tracking); }
	.intro__timing { margin: var(--so-space-xs) 0 0; text-wrap: balance; }
	@container (min-width: 768px) {
		:where(.intro--layout-offer:not(.intro--pictured)) .intro__content { align-items: start; }
		:where(.intro--layout-offer:not(.intro--pictured)) .intro__container { padding-block-end: calc(min(6cqw, 6rem) + clamp(2.25rem, 3cqw, 3rem)); }
		:where(.intro--layout-offer:not(.intro--pictured)) .intro__description { padding-block-start: 0.26cqw; }
	}
	@container (width < 768px) {
		:where(.intro--layout-offer:not(.intro--pictured)) .intro__heading { font-size: min(11.3cqw, 4.235em); }
		:where(.intro--layout-offer:not(.intro--pictured)) .intro__description { gap: 1.25rem; }
		:where(.intro--layout-offer:not(.intro--pictured)) .intro__content { row-gap: 1.4rem; }
		.intro__price strong { font-size: 2.12em; }
		.intro__timing { font-size: var(--so-text-button-size); margin-block-start: 5px; }
	}
</style>
