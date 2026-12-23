<script>

	import SoLink from '../runtime/Link.svelte';
	import { has } from '../runtime/util.js';

	let {
		eyebrow = '',
		heading = 'Prices from',
		headingLevel = 'h2',
		lead = 'Each price is for the plainest version. Your job is quoted before anything is printed.',
		items,
		requestHeading = '',
		requestLabel = '',
		requestLink = null,
		requestDescription = '',
		previewCount = 0,
		moreLabel = '',
		moreLink = null,
		priceStyle = 'default',
		leader = 'none',
		note = 'Colour pages, cloth covers and special papers are quoted with the job.',
		variant_tone = 'default',
		variant_layout = 'default',
		so_text,
		so_editing = false,
		so_o = undefined,
		so_id = undefined,
		so_appear = undefined,
		so_stagger = undefined,
		class: className = ''
	} = $props();

	/** Each category's heading sits one level below the section's (Heading 6 at most), so the outline skips none. */
	const itemHeading = $derived(!has(heading) ? headingLevel : `h${Math.min(Number(/^h([1-6])$/.exec(headingLevel)?.[1] ?? 2) + 1, 6)}`);
	/** A value's words, a number a collection's field gives among them. */
	const words = (value) => (value && (typeof value === 'string' || typeof value === 'number') ? String(value).trim() : '');
	/** An item's badges, each of the words between its commas (Arabic, Chinese and Japanese ones too). */
	const badges = (tags) => words(tags).split(/[,،，、]/).map(words).filter(Boolean);
	// Count visible rows before grouping. Without a route to the full list, keep every row.
	const rows = $derived((Array.isArray(items) ? items : []).filter((item) =>
		has(item?.name) || has(item?.price) || item?.price === 0 || has(item?.description) || has(badges(item?.tags))
	));
	const shorten = $derived(previewCount > 0 && rows.length > previewCount && has(moreLabel) && has(moreLink));
	/**
	 * The items by category, each category once, in the order the items first name it and spelt as it is there ("Mains"
	 * and " mains" are one). Items that name none come first. An item with no words of its own shows nothing.
	 */
	const groups = $derived.by(() => {
		const named = [];
		const plain = { key: '', label: '', items: [] };
		for (const item of shorten ? rows.slice(0, previewCount) : rows) {
			const label = words(item.category);
			const key = label.toLowerCase();
			let group = key ? named.find((g) => g.key === key) : plain;
			if (!group) named.push((group = { key, label, items: [] }));
			group.items.push(item);
		}
		return [plain, ...named].filter((g) => g.items.length);
	});
	const request = $derived(has(requestLabel) && (has(requestLink) || so_editing));
	const hasIntro = $derived(has(eyebrow) || has(heading) || has(lead));
	/** One list of prices with no category sits beside the introduction when there is room, split by Heading width. */
	const beside = $derived(!request && hasIntro && groups.length === 1 && !has(groups[0].label));
</script>

<section
	class={['menu', 'so-section', `menu--tone-${variant_tone}`, `menu--layout-${variant_layout}`, `menu--style-${priceStyle}`, `menu--leader-${leader}`, variant_layout === 'default' && priceStyle === 'display' && 'menu--services', so_o?.root, className]}
	hidden={!so_editing && !hasIntro && !groups.length && !request}
	id={so_id} data-appear={so_appear} data-appear-stagger={so_stagger}
>
	<div class={['menu__inner', so_o?.container]}>
		<div class={['menu__ledger', beside && 'menu__ledger--beside', beside && variant_layout === 'default' && priceStyle === 'compact' && previewCount > 0 && 'menu__ledger--preview', so_o?.ledger]}>
			{#if hasIntro}
				<div class={['menu__side', so_o?.introSide]}>
					<div class={['menu__intro', so_o?.intro]}>
						{#if has(eyebrow) || has(heading)}
							<div class="menu__intro-title">
								{#if has(eyebrow)}<p data-so-text={so_text?.('eyebrow')} class="menu__eyebrow">{eyebrow}</p>{/if}
								{#if has(heading)}
									<svelte:element this={headingLevel} data-so-text={so_text?.('heading')} class={['menu__heading', so_o?.heading]}>{heading}</svelte:element>
								{/if}
							</div>
						{/if}
						{#if has(lead)}<p data-so-text={so_text?.('lead')} class={['menu__lead', so_o?.lead]}>{lead}</p>{/if}
					</div>
				</div>
			{/if}
			<div class={['menu__groups', so_o?.rates]}>
				{#each groups as group (group.key)}
					<div class={['menu__group', has(group.label) && 'menu__group--named']}>
						{#if has(group.label)}
							<svelte:element this={itemHeading} class={['menu__category', so_o?.category]}>{group.label}</svelte:element>
						{/if}
						<ul class="menu__items">
							{#each group.items as item (item.id)}
								<li class={['menu__item', so_o?.item]}>
									{#if has(item.name)}<p class={['menu__name', so_o?.name]}>{#if has(item.actionLink) && !has(item.actionLabel) && !so_editing}<SoLink link={item.actionLink} appearance="plain" class="menu__name-link" data-so-text={so_text?.('items.name', item.id)}>{item.name}</SoLink>{:else}<span data-so-text={so_text?.('items.name', item.id)}>{item.name}</span>{/if}</p>{/if}
									<!-- A price reads in its own direction, so "$12–$15" never runs backwards in right-to-left text. -->
									{#if has(item.price) || item.price === 0}<p class={['menu__price', so_o?.price]}><bdi data-so-text={so_text?.('items.price', item.id)}>{item.price}</bdi></p>{/if}
									{#if has(item.description)}<p data-so-text={so_text?.('items.description', item.id)} class={['menu__description', so_o?.description]}>{item.description}</p>{/if}
									{#if has(badges(item.tags))}
										<ul class="menu__badges">
											{#each badges(item.tags) as badge, i (i)}<li class="menu__badge"><bdi>{badge}</bdi></li>{/each}
										</ul>
									{/if}
									{#if has(item.actionLabel) && (has(item.actionLink) || so_editing)}
										<SoLink link={item.actionLink} appearance="text" class={['menu__action', so_o?.action]} data-so-text={so_text?.('items.actionLabel', item.id)}>{item.actionLabel}</SoLink>
									{/if}
								</li>
							{/each}
						</ul>
					</div>
				{/each}
				{#if request}
					<div class={['menu__group', has(requestHeading) && 'menu__group--named']}>
						{#if has(requestHeading)}
							<svelte:element this={itemHeading} class={['menu__category', so_o?.category]} data-so-text={so_text?.('requestHeading')}>{requestHeading}</svelte:element>
						{/if}
						<div class="menu__items">
							<div class={['menu__item', 'menu__request', so_o?.item]}>
								<p class={['menu__name', so_o?.name]}>
									<SoLink link={requestLink} appearance="plain" class="menu__name-link" data-so-text={so_text?.('requestLabel')}>{requestLabel}<svg aria-hidden="true" width="0.8em" height="0.8em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12h18m-7-7 7 7-7 7"/></svg></SoLink>
								</p>
								{#if has(requestDescription)}<p class={['menu__description', so_o?.description]} data-so-text={so_text?.('requestDescription')}>{requestDescription}</p>{/if}
							</div>
						</div>
					</div>
				{/if}
			</div>
			{#if shorten}
				<div class="menu__more">
					<SoLink link={moreLink} appearance="text" data-so-text={so_text?.('moreLabel')}>{moreLabel}</SoLink>
				</div>
			{/if}
			<!-- The note qualifies the prices: with none listed (a connected menu whose entries are all withdrawn) it goes too. -->
			{#if has(note) && (groups.length || so_editing)}<p data-so-text={so_text?.('note')} class={['menu__note', so_o?.note]}>{note}</p>{/if}
		</div>
	</div>
</section>

<style>
	.menu {
		--menu-ground: var(--so-color-background);
		--menu-column: var(--so-color-surface-alt);
		--menu-rule: var(--so-color-border);
		--menu-quiet: var(--so-color-muted);
		background-color: var(--menu-ground);
		color: var(--so-color-text);
		padding-block: var(--so-space-section);
	}
	.menu:where(.menu--tone-muted) { --menu-ground: var(--so-color-surface-alt); --menu-column: var(--so-color-background); }
	.menu:where(.menu--tone-inverse) {
		--menu-ground: var(--so-color-inverse);
		--menu-column: color-mix(in srgb, var(--so-color-on-inverse) 8%, var(--so-color-inverse));
		--menu-rule: color-mix(in srgb, var(--so-color-on-inverse) 18%, transparent);
		--menu-quiet: color-mix(in srgb, var(--so-color-on-inverse) 78%, transparent);
		color: var(--so-color-on-inverse);
	}
	.menu__inner {
		max-width: calc(var(--so-container-content) + 2 * var(--so-container-gutter));
		margin-inline: auto;
		padding-inline: var(--so-container-gutter);
	}
	/*
	 * The ledger: the introduction, the prices and the note, one under the other; one list of prices with no category
	 * goes beside the introduction from 768 px in the standard and two-column layouts, the introduction taking
	 * --menu-split of twelve columns (Heading width) and the prices the rest.
	 */
	.menu__ledger { --menu-split: 5; display: grid; grid-template-columns: minmax(0, 1fr); row-gap: 0; }
	@media (min-width: 768px) {
		.menu__ledger:where(.menu__ledger--beside):where(:not(.menu--layout-reading *)) {
			grid-template-columns: repeat(12, minmax(0, 1fr));
			column-gap: var(--so-grid-gutter);
			align-items: start;
		}
		:where(.menu__ledger--beside:not(.menu--layout-reading *)) > .menu__side { grid-column: 1 / span var(--menu-split); }
		:where(.menu__ledger--beside:not(.menu--layout-reading *)) > .menu__groups { grid-column: calc(var(--menu-split) + 1) / -1; }
		:where(.menu__ledger--beside:not(.menu--layout-reading *)) > :is(.menu__note, .menu__more) { grid-column: calc(var(--menu-split) + 1) / -1; }
	}
	/* How many of twelve columns each category's name takes beside its items. */
	.menu__groups { --menu-category-split: 3; display: grid; gap: var(--so-space-xl); }
	:where(.menu--layout-reading) .menu__ledger { max-width: var(--so-container-reading); margin-inline: auto; }

	/* The opening: the heading at the start, a sentence beside it at the end of the row. */
	.menu__intro { display: grid; gap: var(--so-space-md) var(--so-grid-gutter); align-items: end; margin-block-end: var(--so-space-2xl); }
	.menu__eyebrow { margin: 0 0 var(--so-space-xs); color: var(--so-surface-ink, var(--so-color-brand)); font-size: var(--so-text-eyebrow-size); font-weight: var(--so-text-eyebrow-weight); letter-spacing: var(--so-text-eyebrow-tracking); text-transform: var(--so-text-eyebrow-transform); }
	.menu__heading { margin: 0; max-width: 18em; font-family: var(--so-text-h2-family); font-size: var(--so-text-trade-size, var(--so-text-h2-size)); font-weight: var(--so-text-h2-weight); line-height: var(--so-text-h2-line-height); letter-spacing: var(--so-text-h2-tracking); text-wrap: balance; }
	.menu__lead { margin: 0; max-width: 34em; font-size: var(--so-text-lead-size); line-height: var(--so-text-lead-line-height); text-wrap: pretty; }
	:where(.menu--layout-reading) .menu__intro { justify-items: center; text-align: center; }
	@media (min-width: 768px) {
		.menu__intro:where(:not(.menu--layout-reading *)) { grid-template-columns: repeat(12, minmax(0, 1fr)); }
		:where(.menu--layout-default, .menu--layout-columns) .menu__intro-title { grid-column: span 7; }
		:where(.menu--layout-default, .menu--layout-columns) .menu__lead { grid-column: span 5; }
		:where(.menu--layout-default, .menu--layout-columns) :where(.menu__intro) > .menu__lead:where(:only-child) { grid-column: 1 / -1; }
	}
	/* Beside one list of prices, the introduction stacks in its own columns. */
	@media (min-width: 768px) {
		:where(.menu__ledger--beside:not(.menu--layout-reading *)) .menu__intro { grid-template-columns: minmax(0, 1fr); margin-block-end: 0; }
		:where(.menu__ledger--beside:not(.menu--layout-reading *)) .menu__intro-title,
		:where(.menu__ledger--beside:not(.menu--layout-reading *)) .menu__lead { grid-column: 1 / -1; }
	}

	.menu__group { min-width: 0; }
	.menu__items { margin: 0; padding: 0; list-style: none; }
	.menu__category { margin: 0; font-family: var(--so-text-h3-family); font-size: var(--so-text-h3-size); font-weight: var(--so-text-h3-weight); line-height: var(--so-text-h3-line-height); letter-spacing: var(--so-text-h3-tracking); text-wrap: balance; }
	:where(.menu--layout-columns, .menu--layout-reading) .menu__category { padding-block: var(--so-space-md) var(--so-space-xs); border-block-start: 2px solid currentColor; }
	@media (min-width: 768px) {
		:where(.menu--layout-default) .menu__groups { gap: 0; }
		:where(.menu--layout-default) .menu__group:where(.menu__group--named) { display: grid; grid-template-columns: repeat(12, minmax(0, 1fr)); }
		:where(.menu--layout-default) .menu__category { grid-column: 1 / span var(--menu-category-split); padding-block: var(--so-space-md); font: var(--so-text-h3-weight) var(--so-text-h3-size)/1.04 var(--so-font-display); letter-spacing: var(--so-text-h3-tracking); }
		:where(.menu--layout-default .menu__group--named) .menu__items { grid-column: calc(var(--menu-category-split) + 1) / -1; padding-inline-start: var(--so-space-xl); }
		:where(.menu--layout-default .menu__group--named + .menu__group--named) .menu__category { border-block-start: 1px solid var(--menu-ground); }
		:where(.menu--layout-columns) .menu__groups { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: var(--so-space-2xl) var(--so-space-3xl); align-items: start; }
	}
	@media (max-width: 767.98px) {
		:where(.menu--layout-default) .menu__category { padding-block: var(--so-space-sm); border-block-start: 2px solid; }
	}

	/* Let a short price comparison start directly under its heading on a phone. */
	@media (max-width: 767.98px) {
		.menu:where(.menu--style-compact) { padding-block: var(--so-space-lg); }
		:where(.menu--style-compact) .menu__intro { margin-block-end: var(--so-space-md); }
	}

	/* The rows: name at the start, price at the end, a hairline under each. */
	.menu__item {
		display: grid;
		grid-template-columns: minmax(0, 1fr) auto;
		align-items: baseline;
		column-gap: var(--so-space-lg);
		padding-block: var(--so-space-md);
		border-block-end: 1px solid var(--menu-rule);
	}
	:where(.menu--style-compact) .menu__item { padding-block: var(--so-space-xs); }
	:where(.menu--style-compact) .menu__item:where(:has(.menu__name-link)) { padding-block-start: max(var(--so-space-xs), calc(44px - 1lh)); }
	:where(.menu--style-display) .menu__item { padding-block: var(--so-space-md); }
	:where(.menu--style-display, .menu--style-compact) .menu__items { max-width: 34rem; }
	:where(.menu--style-display) .menu__ledger:where(:has(.menu__category)) { max-width: 52rem; margin-inline: auto; }
	:where(.menu--style-display .menu__group--named) .menu__items { padding-inline-start: 0; }
	:where(.menu--style-display .menu__group--named) .menu__category { padding-inline-end: var(--so-space-md); }
	:where(.menu--style-display, .menu--style-compact) .menu__item { border-block-end-color: var(--menu-rule); }
	.menu__item:where(:last-child:not(.menu--style-display *, .menu--style-compact *)) { border-block-end-color: transparent; }
	:where(.menu__item > :not(.menu__name, .menu__price)) { grid-column: 1; }
	/* An item that leads somewhere but names no link of its own (a menu read from a collection) links its name. */
	/* A target at least 44 px each way, reaching up into the room above the line, never over the words under it. */
	:global(.menu__name-link) {
		display: inline-block;
		min-width: 44px;
		padding-block-start: max(0px, calc(44px - 1lh));
		margin-block-start: min(0px, calc(1lh - 44px));
		color: inherit;
		--so-plain-link-line: none;
		transition: color 150ms cubic-bezier(0.2, 0, 0, 1);
	}
	@media (hover: hover) {
		:global(.menu__name-link:where(a:hover)) { color: var(--so-link-hover, var(--so-surface-ink-hover, var(--so-color-brand-strong))); }
	}
	.menu__name { display: flex; align-items: baseline; gap: var(--so-space-sm); grid-column: 1; margin: 0; font-weight: var(--so-text-button-weight); overflow-wrap: anywhere; }
	:where(.menu--style-display, .menu--style-compact) .menu__name { font-family: var(--so-text-h3-family); font-size: var(--so-text-h3-size); font-weight: var(--so-text-h3-weight); line-height: 1.16; letter-spacing: var(--so-text-h3-tracking); }
	/* A line to the price only when asked for: dotted or solid, filling the name's column. */
	.menu__name:where(.menu--leader-default *, .menu--leader-solid *)::after { content: ''; flex: 1 1 var(--so-space-lg); min-width: var(--so-space-lg); border-block-end: 1px solid var(--menu-rule); translate: 0 -0.3em; }
	.menu__name:where(.menu--leader-solid *)::after { border-block-end-style: solid; border-block-end-color: var(--menu-rule); }
	.menu__price { grid-column: 2; grid-row: 1; margin: 0; font-family: var(--so-font-figures, var(--so-font-body)); font-variant-numeric: tabular-nums lining-nums; font-weight: var(--so-text-button-weight); text-align: end; white-space: nowrap; }
	:where(.menu--style-display, .menu--style-compact) .menu__price { font-size: var(--so-text-h3-size); line-height: 1.16; font-weight: var(--so-text-turn-weight, 750); }
	.menu__description { margin: var(--so-space-2xs) 0 0; max-width: 36em; color: var(--menu-quiet); font-size: var(--so-text-small-size); line-height: var(--so-text-small-line-height); text-wrap: pretty; }
	:where(.menu--style-compact) .menu__description { margin-block-start: 0; }
	.menu__badges { display: flex; flex-wrap: wrap; gap: var(--so-space-2xs); margin: var(--so-space-xs) 0 0; padding: 0; list-style: none; }
	.menu__badge { padding: 0; color: var(--menu-quiet); font-size: var(--so-text-small-size); line-height: var(--so-text-small-line-height); }
	:global(.menu__action) { justify-self: start; margin-block-start: var(--so-space-xs); }
	.menu__more { margin-block-start: var(--so-space-md); }
	.menu__note { margin: var(--so-space-xl) 0 0; max-width: 44em; color: var(--menu-quiet); font-size: var(--so-text-small-size); line-height: var(--so-text-small-line-height); }
	:where(.menu--layout-reading) .menu__note { text-align: center; margin-inline: auto; }

	/* A short comparison puts the full list link opposite the heading and the prices below both. */
	:where(.menu__ledger--preview) .menu__lead { max-width: none; font-size: var(--so-text-body-size); line-height: var(--so-text-body-line-height); }
	:where(.menu__ledger--preview) .menu__items { max-width: none; }
	@media (width >= 768px) {
		.menu__ledger:where(.menu__ledger--preview) { grid-template-columns: minmax(0, 1fr) auto; gap: clamp(2rem, 3.2vw, 3.5rem) 1.5rem; }
		:where(.menu__ledger--preview) > .menu__side { grid-area: 1 / 1; }
		:where(.menu__ledger--preview) > .menu__more { grid-area: 1 / 2; align-self: center; justify-self: end; margin: 0; }
		:where(.menu__ledger--preview) > .menu__groups { grid-column: 1 / -1; grid-row: 2; }
		:where(.menu__ledger--preview) > .menu__note { grid-column: 1 / -1; margin: 0; }
		:where(.menu__ledger--preview) .menu__lead { max-width: 65ch; text-wrap: balance; }
		:where(.menu__ledger--preview) .menu__items { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); column-gap: clamp(2rem, 6vw, 6rem); }
		:where(.menu__ledger--preview) .menu__item { padding-block: 1.35rem; border-block-end: 0; border-block-start: 1px solid var(--menu-rule); }
	}
	@media (width < 768px) {
		.menu:where(:has(.menu__ledger--preview)) { padding-block: 3rem 2.25rem; }
	}

	/* Keep the request outside the connected rows, so owners can add or withdraw jobs independently. */
	:where(.menu__request) :global(.menu__name-link) { display: inline-flex; align-items: baseline; gap: 0.45em; }
	:where(.menu__request) :is(.menu__description, .menu__name) { grid-column: 1 / -1; }
	:where(.menu__request) .menu__description { max-width: 52ch; }
	:where(.menu__request) svg:dir(rtl) { transform: scaleX(-1); }
	.menu:where(.menu--services) { padding-block: clamp(3rem, 6vw, 6.75rem); scroll-margin-top: var(--so-header-offset, 5.5rem); }
	:where(.menu--services) :is(.menu__ledger, .menu__items) { max-width: none; }
	:where(.menu--services) .menu__intro { grid-template-columns: minmax(0, 1fr); gap: var(--so-space-sm); margin-block-end: clamp(1.5rem, 3vw, 3rem); }
	:where(.menu--services) :is(.menu__intro-title, .menu__lead) { grid-column: 1 / -1; }
	:where(.menu--services) .menu__lead { max-width: none; text-wrap: pretty; font-size: var(--so-text-body-size); }
	:where(.menu--services) :is(.menu__description, .menu__badge) { font-size: var(--so-text-body-size); }
	:where(.menu--services) .menu__description { margin-block-start: var(--so-space-xs); }
	:where(.menu--services) .menu__item:where(:last-child) { border-block-end: none; }
	@media (min-width: 768px) {
		:where(.menu--services) .menu__category { line-height: 1.16; }
		:where(.menu--services) .menu__group { border-block-start: 1px solid var(--menu-rule); }
		:where(.menu--services) :is(.menu__item, .menu__category) { padding-block: clamp(1.25rem, 1.8vw, 2rem); }
	}
	@media (min-width: 1024px) {
		:where(.menu--services) .menu__item { grid-template-columns: minmax(0, 1fr) minmax(0, 0.4fr) minmax(5rem, auto); column-gap: clamp(1.5rem, 3vw, 3rem); }
		:where(.menu--services) .menu__price { grid-column: 3; white-space: normal; overflow-wrap: anywhere; }
		:where(.menu--services) .menu__badges { grid-column: 2; grid-row: 1; margin: 0; }
	}
	@media (width < 768px) {
		:where(.menu--services) .menu__groups { gap: 1.25rem; }
		:where(.menu--services) .menu__category { font-size: var(--so-text-body-size); padding-block: 1rem 0.25rem; }
		:where(.menu--services) :is(.menu__description, .menu__badges) { grid-column: 1 / -1; }
	}
</style>
