<script>
	/**
	 * Compare a few listings from the register. The same fields that fill the picture
	 * cards fill these columns. A fact keeps its line even when a neighbour has no value.
	 * Each listing brings the labels for its own facts; one written on the section stands over them all.
	 * Put plans at the foot, so a missing drawing never pushes the facts out of step.
	 */
	import { onMount } from 'svelte';
	import { has } from '../runtime/util.js';
	import { rememberSearch } from '../runtime/search-history.js';
	import { fill, visitorText, visitorTextLang } from '../runtime/visitor-text.js';
	import SoAction from '../runtime/Action.svelte';
	import SoImage from '../runtime/Image.svelte';
	import SoLink from '../runtime/Link.svelte';
	import SoIcon from '../runtime/Icon.svelte';

	let {
		eyebrow = '',
		heading = 'Compare homes',
		headingLevel = 'h2',
		lead = 'See how the bedrooms, floor area and outside space differ from one home to the next.',
		items,
		factLabel1 = '',
		factLabel2 = '',
		factLabel3 = '',
		factLabel4 = '',
		chooseLabel = 'Choose homes to compare',
		enableShortlist = true,
		note = '',
		variant_layout = 'sheets',
		variant_tone = 'default',
		pictures = variant_layout === 'index' ? 'none' : 'plans',
		planLabel = '',
		imageLabel = '',
		openPictures = true,
		showSummary = variant_layout === 'sheets',
		so_text,
		so_editing,
		so_oi,
		so_o = undefined,
		so_id = undefined,
		so_appear = undefined,
		so_stagger = undefined,
		class: className = ''
	} = $props();

	const uid = $props.id();
	const text = visitorText();
	const textLang = visitorTextLang();
	const hasIntro = $derived(has(eyebrow) || has(heading) || has(lead));
	const listings = $derived((items ?? []).filter((item) => has(item.title)));
	const itemHeading = $derived(`h${Math.min(6, Math.max(2, Number(/^h([1-6])$/.exec(headingLevel)?.[1] ?? 2) + (has(heading) ? 1 : 0)))}`);

	// Use stable item IDs, including on Back from a home. Removing the last choice restores the full list.
	let ready = $state(false);
	let chosen = $state([]);
	onMount(() => { ready = true; });
	const filtering = $derived(enableShortlist && listings.length > 1);
	const picked = $derived(filtering && !so_editing ? listings.filter((item) => chosen.includes(item.id)) : []);
	const visible = $derived(picked.length ? picked : listings);
	const columns = $derived(visible.length < 2 || (variant_layout === 'index' && !picked.length) ? 1 : variant_layout === 'three' && visible.length >= 3 ? 3 : 2);
	function toggle(id) {
		chosen = chosen.includes(id) ? chosen.filter((key) => key !== id) : [...chosen, id];
	}
	function remember(bar) {
		return rememberSearch(bar, {
			capture: () => ({ ids: picked.map((item) => item.id) }),
			restore: (saved) => { chosen = Array.isArray(saved.ids) ? saved.ids : []; }
		});
	}

	// A line is kept for every listing once any of them shows a fact there, so each fact reads across the sheet.
	const lines = $derived(
		[
			['fact1', 'factLabel1', factLabel1],
			['fact2', 'factLabel2', factLabel2],
			['fact3', 'factLabel3', factLabel3],
			['fact4', 'factLabel4', factLabel4]
		].filter(([key, field, label]) => visible.some((item) => has(item[key]) && (has(label) || has(item[field]))))
	);
	// One listing's facts, each under the section's label or else its own, never one a neighbour gives.
	const factsOf = (item) =>
		lines
			.map(([key, field, label], i) => ({ key, field, own: !has(label), label: has(label) ? label : item[field], line: i + 1 }))
			.filter((fact) => has(fact.label) && has(item[fact.key]));
	const picture = (item) => pictures === 'plans' ? item.plan : pictures === 'photos' ? item.image : null;
	const illustrated = $derived(visible.length > 1 && visible.some((item) => has(picture(item))));
	const caption = $derived(pictures === 'plans' ? planLabel : imageLabel);

	const CLOSED = /^(?:(?:sold|withdrawn|fully booked|unavailable|not available|no availability)\b|let$)/i;
	const PENDING = /^(?:(?:under offer|sold subject to contract|sold stc|sstc|let agreed)\b|(?:reserved|pending)$)/i;
	const OPEN = /^(available|for sale|to let)$/i;
	const kindOf = (item) => {
		if (!has(item.status)) return '';
		if (['open', 'pending', 'closed', 'stage'].includes(item.statusKind)) return item.statusKind;
		const words = String(item.status).trim();
		return PENDING.test(words) ? 'pending' : CLOSED.test(words) ? 'closed' : OPEN.test(words) ? 'open' : 'stage';
	};
</script>

{#snippet choices()}
	<div class="register__filters so-filter" role="group" aria-label={has(chooseLabel) ? chooseLabel : text().filterLabel} {@attach remember}>
		<button type="button" class="so-filter__pill" disabled={!ready || so_editing} aria-pressed={!picked.length} onclick={() => (chosen = [])} lang={textLang('filterAll')}>{text().filterAll}</button>
		{#each listings as home (home.id)}
			<button type="button" class="so-filter__pill" disabled={!ready || so_editing} aria-pressed={picked.includes(home)} onclick={() => toggle(home.id)}>{home.title}</button>
		{/each}
		<p class="so-visually-hidden" role="status" lang={textLang(visible.length === 1 ? 'filterOne' : 'filterMany')}>
			{fill(visible.length === 1 ? text().filterOne : text().filterMany, { count: visible.length })}
		</p>
	</div>
{/snippet}

{#if hasIntro || listings.length || has(note) || so_editing}
	<section
		class={['register', 'so-section', `register--layout-${variant_layout}`, `register--tone-${variant_tone}`, so_o?.root, className]}
		id={so_id} data-appear={so_appear} data-appear-stagger={so_stagger}
	>
		<div class={['register__inner', so_o?.container]}>
			{#if hasIntro}
				<div class={['register__intro', so_o?.intro]}>
					{#if has(eyebrow)}<p data-so-text={so_text?.('eyebrow')} class={['register__eyebrow', so_o?.eyebrow]}>{eyebrow}</p>{/if}
					{#if has(heading)}
						<svelte:element this={headingLevel} data-so-text={so_text?.('heading')} class={['register__heading', so_o?.heading]}>{heading}</svelte:element>
					{/if}
					{#if has(lead)}<p data-so-text={so_text?.('lead')} class={['register__lead', so_o?.lead]}>{lead}</p>{/if}
				</div>
			{/if}
			{#if filtering}
				<div class={['register__choose', so_o?.choose]}>
					{#if listings.length > 8 && has(chooseLabel)}
						<details class="register__drawer">
							<summary class={['register__prompt', so_o?.prompt]}>
								<span data-so-text={so_text?.('chooseLabel')}>{chooseLabel}</span>
								{#if picked.length}<span> ({picked.length})</span>{/if}
							</summary>
							{@render choices()}
						</details>
					{:else}
						{#if has(chooseLabel)}<p class={['register__prompt', so_o?.prompt]} data-so-text={so_text?.('chooseLabel')}>{chooseLabel}</p>{/if}
						{@render choices()}
					{/if}
				</div>
			{/if}
			{#if listings.length}
				<ul role="list"
					class={['register__list', `register__list--${columns}`, illustrated && 'register__list--illustrated', so_o?.list]}
					style:--register-rows={lines.length}
				>
					{#each items ?? [] as item (item.id)}
						{#if has(item.title)}
							{@const shown = visible.includes(item)}
							{@const image = picture(item)}
							{@const facts = factsOf(item)}
							<li class={['register__entry', !shown && 'so-choice-off', so_o?.entry, so_oi?.[item.id]?.entry]}>
								<div class={['register__about', so_o?.about, so_oi?.[item.id]?.about]}>
									{#if has(item.kicker)}<p class={['register__kicker', so_o?.kicker, so_oi?.[item.id]?.kicker]} data-so-text={so_text?.('items.kicker', item.id)}>{item.kicker}</p>{/if}
									<svelte:element this={itemHeading} class={['register__title', so_o?.title, so_oi?.[item.id]?.title]}>
										{#if has(item.link)}
											<SoLink link={item.link} appearance="plain" class="register__link"><span data-so-text={so_text?.('items.title', item.id)}>{item.title}</span><span class="register__arrow">&#8288;<SoIcon name="arrow-right" class="register__icon" /></span></SoLink>
										{:else}
											<span data-so-text={so_text?.('items.title', item.id)}>{item.title}</span>
										{/if}
									</svelte:element>
									{#if has(item.status)}
										<p class={['register__status', `register__status--${kindOf(item)}`, so_o?.status, so_oi?.[item.id]?.status]} data-so-text={so_text?.('items.status', item.id)}>{item.status}</p>
									{/if}
									{#if showSummary && has(item.summary)}
										<p class={['register__summary', so_o?.summary, so_oi?.[item.id]?.summary]} data-so-text={so_text?.('items.summary', item.id)}>{item.summary}</p>
									{/if}
								</div>
								{#if facts.length}
									<dl class={['register__facts', so_o?.facts, so_oi?.[item.id]?.facts]}>
										{#each facts as fact (fact.key)}
											<div class={['register__fact', so_o?.fact]} style:--register-line={fact.line}>
												<dt class={['register__label', so_o?.label]} data-so-text={fact.own ? so_text?.(`items.${fact.field}`, item.id) : so_text?.(fact.field)}>{fact.label}</dt>
												<dd class={['register__value', so_o?.value]}><bdi data-so-text={so_text?.(`items.${fact.key}`, item.id)}>{item[fact.key]}</bdi></dd>
											</div>
										{/each}
									</dl>
								{/if}
								{#if has(item.price)}
									<div class={['register__amount', so_o?.amount, so_oi?.[item.id]?.amount]}>
										<p class={['register__price', so_o?.price, so_oi?.[item.id]?.price]}><bdi data-so-text={so_text?.('items.price', item.id)}>{item.price}</bdi></p>
										{#if has(item.priceNote)}
											<p class={['register__basis', so_o?.basis, so_oi?.[item.id]?.basis]} data-so-text={so_text?.('items.priceNote', item.id)}>{item.priceNote}</p>
										{/if}
									</div>
								{/if}
								{#if has(image)}
									<figure class={['register__figure', pictures === 'plans' && 'register__figure--plan', so_o?.figure, so_oi?.[item.id]?.figure]}>
										<!-- A plan opens under its listing's name, never a replaced picture's old description. -->
										<SoAction mode={shown && openPictures ? 'image' : 'none'} image={pictures === 'plans' && has(item.title) ? { ...image, alt: item.title, decorative: false } : { ...image, fallbackAlt: item.title }} group={[uid, 'listings']}>
											<div class={['register__frame', pictures === 'plans' && 'register__frame--plan']}>
												<SoImage image={image} fallbackAlt={item.title} sizes="auto, 100vw" class={['register__image', so_o?.image, so_oi?.[item.id]?.image]} />
											</div>
										</SoAction>
										{#if has(caption)}
											<figcaption class={['register__caption', so_o?.caption]} data-so-text={so_text?.(pictures === 'plans' ? 'planLabel' : 'imageLabel')}>{caption}</figcaption>
										{/if}
									</figure>
								{/if}
							</li>
						{/if}
					{/each}
				</ul>
			{:else if so_editing && !hasIntro && !has(note)}
				<p class="register__empty">Give a listing a title to add it to the comparison.</p>
			{/if}
			{#if has(note)}<p data-so-text={so_text?.('note')} class={['register__note', so_o?.note]}>{note}</p>{/if}
		</div>
	</section>
{:else if so_id}
	<span id={so_id}></span>
{/if}

<style>
	.register {
		padding-block: var(--so-space-section);
		padding-inline: var(--so-container-gutter);
		align-content: center;
		background: var(--so-color-background);
		color: var(--so-color-text);
		overflow-wrap: anywhere;
		--register-rule: var(--so-color-border);
		--register-muted: var(--so-color-muted);
		--register-accent: var(--so-color-brand);
	}
	.register:where(.register--tone-muted) {
		background: var(--so-color-surface-alt);
		--register-rule: color-mix(in srgb, var(--so-color-text) 26%, transparent);
	}
	.register:where(.register--tone-inverse) {
		background: var(--so-color-inverse);
		color: var(--so-color-on-inverse);
		--register-rule: color-mix(in srgb, var(--so-color-on-inverse) 32%, transparent);
		--register-muted: var(--so-color-on-inverse);
		--register-accent: var(--so-color-accent);
	}
	.register__inner {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: var(--so-space-xl);
		width: 100%;
		max-width: var(--so-container-content);
		margin-inline: auto;
		container: register / inline-size;
	}
	.register__intro {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: var(--so-space-xs);
	}
	.register__eyebrow {
		font-family: var(--so-text-eyebrow-family);
		font-size: var(--so-text-eyebrow-size);
		line-height: var(--so-text-eyebrow-line-height);
		font-weight: var(--so-text-eyebrow-weight);
		letter-spacing: var(--so-text-eyebrow-tracking);
		text-transform: var(--so-text-eyebrow-transform, none);
		color: var(--register-accent);
	}
	.register__heading {
		font-family: var(--so-text-h2-family);
		font-size: var(--so-text-h2-size);
		line-height: var(--so-text-h2-line-height);
		font-weight: var(--so-text-h2-weight);
		letter-spacing: var(--so-text-h2-tracking);
		text-transform: var(--so-text-h2-transform, none);
		max-width: 22ch;
		text-wrap: balance;
	}
	.register__lead {
		font-family: var(--so-text-lead-family);
		font-size: var(--so-text-lead-size);
		line-height: var(--so-text-lead-line-height);
		font-weight: var(--so-text-lead-weight);
		letter-spacing: var(--so-text-lead-tracking);
		text-transform: var(--so-text-lead-transform, none);
		max-width: 48ch;
		color: var(--register-muted);
	}
	.register__lead:where(:not(:first-child)) {
		margin-block-start: var(--so-space-sm);
	}
	@container register (min-width: 52rem) {
		.register__intro:where(:has(.register__heading + .register__lead)) {
			grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
			column-gap: var(--so-grid-gutter, var(--so-space-lg));
		}
		.register__eyebrow {
			grid-column: 1 / -1;
		}
		.register__lead:where(.register__heading + *) {
			margin-block-start: 0;
			align-self: end;
		}
	}
	/* No controls on a printed comparison or without scripts. */
	.register__choose {
		display: none;
		gap: var(--so-space-sm);
	}
	@media screen {
		:global(:where(.so-js)) .register__choose {
			display: grid;
			grid-template-columns: minmax(0, 1fr);
		}
	}
	.register__drawer {
		border-block: 1px solid var(--register-rule);
		padding-block: var(--so-space-xs);
	}
	:where(.register__drawer) .register__prompt {
		cursor: pointer;
		min-block-size: 44px;
		align-content: center;
	}
	:where(.register__drawer) .register__filters {
		padding-block: var(--so-space-sm);
	}
	.register__filters {
		margin-block-end: 0;
	}
	.register__filters :where(button) {
		min-inline-size: min(44px, 100%);
		min-block-size: 44px;
		max-inline-size: 100%;
		white-space: normal;
		overflow-wrap: anywhere;
	}
	.register__prompt {
		font-family: var(--so-text-body-family);
		font-size: var(--so-text-body-size);
		line-height: var(--so-text-body-line-height);
		font-weight: var(--so-text-body-weight);
		letter-spacing: var(--so-text-body-tracking);
		text-transform: var(--so-text-body-transform, none);
	}
	.register__list {
		--register-share: 4;
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		column-gap: var(--so-grid-gutter, var(--so-space-lg));
		padding: 0;
		margin: 0;
		list-style: none;
	}
	.register__entry {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		border-block-start: 1px solid var(--register-muted);
		padding-block: var(--so-space-lg);
		align-content: start;
	}
	.register__about,
	.register__amount,
	.register__figure {
		min-width: 0;
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		align-content: start;
		gap: var(--so-space-xs);
	}
	.register__about {
		padding-block-end: var(--so-space-sm);
	}
	.register__kicker {
		font-family: var(--so-text-eyebrow-family);
		font-size: var(--so-text-eyebrow-size);
		line-height: var(--so-text-eyebrow-line-height);
		font-weight: var(--so-text-eyebrow-weight);
		letter-spacing: var(--so-text-eyebrow-tracking);
		text-transform: var(--so-text-eyebrow-transform, none);
		color: var(--register-accent);
	}
	.register__title,
	.register__price {
		font-family: var(--so-text-h3-family);
		font-size: var(--so-text-h3-size);
		line-height: var(--so-text-h3-line-height);
		font-weight: var(--so-text-h3-weight);
		letter-spacing: var(--so-text-h3-tracking);
		text-transform: var(--so-text-h3-transform, none);
	}
	:where(.register__title) :global(.register__link) {
		display: inline-block;
		align-content: center;
		min-block-size: 44px;
		min-inline-size: min(44px, 100%);
		max-inline-size: 100%;
	}
	.register__arrow {
		white-space: nowrap;
		color: var(--register-accent);
	}
	:where(.register__arrow) :global(.register__icon) {
		display: inline-block;
		width: 0.75em;
		height: 0.75em;
		margin-inline-start: var(--so-space-xs);
		vertical-align: -0.05em;
	}
	:where(.register__arrow:dir(rtl)) :global(.register__icon) {
		transform: scaleX(-1);
	}
	.register__status,
	.register__summary,
	.register__label,
	.register__basis,
	.register__caption,
	.register__note,
	.register__empty {
		font-family: var(--so-text-small-family);
		font-size: var(--so-text-small-size);
		line-height: var(--so-text-small-line-height);
		font-weight: var(--so-text-small-weight);
		letter-spacing: var(--so-text-small-tracking);
		text-transform: var(--so-text-small-transform, none);
		color: var(--register-muted);
	}
	.register__note {
		max-width: 72ch;
	}
	.register__status {
		display: flex;
		gap: var(--so-space-xs);
		color: inherit;
	}
	.register__status::before {
		content: '';
		flex: none;
		width: 0.6em;
		height: 0.6em;
		margin-block-start: calc((1lh - 0.6em) / 2);
		border: 1px solid currentColor;
		background: currentColor;
	}
	.register__status:where(.register__status--pending)::before {
		background: linear-gradient(135deg, currentColor 50%, transparent 50%);
	}
	.register__status:where(.register__status--closed)::before {
		background: transparent;
	}
	.register__status:where(.register__status--stage)::before {
		display: none;
	}
	.register__facts {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		min-width: 0;
		margin: 0;
	}
	.register__fact {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: var(--so-space-xs);
		align-content: start;
		border-block-start: 1px solid var(--register-rule);
		padding-block: var(--so-space-sm);
	}
	.register__value {
		font-family: var(--so-text-body-family);
		font-size: var(--so-text-body-size);
		line-height: var(--so-text-body-line-height);
		font-weight: var(--so-text-body-weight);
		letter-spacing: var(--so-text-body-tracking);
		text-transform: var(--so-text-body-transform, none);
		margin: 0;
		font-variant-numeric: tabular-nums;
	}
	.register__amount {
		border-block-start: 1px solid var(--register-rule);
		padding-block-start: var(--so-space-lg);
	}
	.register__price {
		font-variant-numeric: lining-nums tabular-nums;
		color: var(--register-accent);
	}
	.register__figure {
		margin: 0;
		padding-block-start: var(--so-space-lg);
	}
	.register__frame {
		aspect-ratio: 3 / 2;
		width: 100%;
	}
	:where(.register__frame) :global(.register__image) {
		display: block;
		width: 100%;
		height: 100%;
		object-fit: cover;
		border-radius: var(--so-radius-sm);
	}
	/* A drawing always has paper beneath it and space for the full-size control. */
	.register__frame:where(.register__frame--plan) {
		aspect-ratio: 4 / 3;
		padding: var(--so-space-xs);
		background-color: white;
	}
	:where(.register__frame--plan) :global(.register__image) {
		object-fit: contain;
	}
	:where(.register__figure--plan) :global(.so-action--image) {
		padding-block-start: max(48px, 3rem);
		background-color: white;
	}

	/* Keep two modest columns side by side on a phone. Each fact gets its own shared track. */
	@container register (min-width: 17.5rem) {
		.register__list:where(:not(.register__list--1)) {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
		.register__entry:where(:not(.register__list--1 *)) {
			grid-row: span calc(6 + var(--register-rows));
			grid-template-rows: subgrid;
		}
		.register__about:where(:not(.register__list--1 *)) {
			grid-row: 1 / span 4;
			grid-template-rows: subgrid;
		}
		.register__kicker {
			grid-row: 1;
		}
		.register__title {
			grid-row: 2;
			min-block-size: 44px;
			align-self: center;
			align-content: center;
		}
		.register__status {
			grid-row: 3;
		}
		.register__summary {
			grid-row: 4;
		}
		.register__facts:where(:not(.register__list--1 *)) {
			grid-row: 5 / span var(--register-rows);
			grid-template-rows: subgrid;
		}
		.register__fact:where(:not(.register__list--1 *)) {
			grid-row: var(--register-line);
		}
		.register__amount:where(:not(.register__list--1 *)) {
			grid-row: calc(5 + var(--register-rows));
		}
		.register__figure:where(:not(.register__list--1 *)) {
			grid-row: calc(6 + var(--register-rows));
		}
	}
	@container register (min-width: 44rem) {
		.register__fact {
			grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
			align-items: baseline;
		}
		.register__value {
			text-align: end;
		}
	}
	@container register (min-width: 64rem) {
		.register__list:where(.register__list--3) {
			grid-template-columns: repeat(3, minmax(0, 1fr));
		}
	}
	/* In the index, move the facts into the middle and read the prices down the end. */
	@container register (min-width: 50rem) {
		.register__entry:where(.register__list--1 *) {
			grid-template-columns: calc((100% - var(--so-space-xl)) * var(--register-share) / 12) minmax(0, 1fr) minmax(0, 22%);
			align-items: center;
			column-gap: var(--so-space-lg);
		}
		.register__about:where(.register__list--1 *) {
			padding-block-end: 0;
		}
		.register__facts:where(.register__list--1 *) {
			grid-column: 2;
		}
		.register__fact:where(.register__list--1 *):where(:first-child) {
			border-block-start: none;
		}
		.register__amount:where(.register__list--1 *) {
			grid-column: 3;
			padding-block-start: 0;
			border-block-start: none;
			text-align: end;
		}
		.register__figure:where(.register__list--1 *) {
			grid-column: 1 / -1;
			width: min(100%, 38rem);
			justify-self: center;
		}
	}
	@container register (min-width: 60rem) {
		.register__entry:where(.register__list--1.register__list--illustrated *) {
			grid-template-columns: minmax(0, 1fr) minmax(0, 28%) minmax(0, 17%) minmax(0, 21%);
		}
		.register__figure:where(.register__list--1.register__list--illustrated *) {
			grid-column: 4;
			padding-block-start: 0;
		}
	}
	@media print {
		.register__entry {
			break-inside: avoid;
		}
	}
</style>
