<script>
	/**
	 * The menu, set like a printed one. Under the menu's own masthead (eyebrow, title, lead, the double rule) comes a
	 * line of course links, each marked with a small olive diamond between two dotted hairlines, like the contents of a
	 * printed menu. Each course is a group: its name with a hairline running on to the end of the column, then one
	 * reading unit per dish (its name, a dotted leader and the price on one line, its badges as quiet words beneath, the
	 * description after).
	 *
	 * How the courses are composed depends on the layout and on how much there is to read:
	 * - Default and Columns: two columns of whole courses on wide screens (from 1024 or 768 px), split here by how tall
	 *   each course sets so no course is cut across a column; a single course of six or more dishes flows into two
	 *   columns under its one heading. A short menu (fewer than six dishes), or one whose most even split would leave a
	 *   column less than half as tall as the other, stays one column at a reading measure.
	 * - Single: one column at a reading measure, whatever its length.
	 * - Set menu: one centred column, the course names between two hairlines and the dishes parted by short dotted
	 *   rules, as a set or sample menu is printed.
	 * - Spread: several set menus side by side on one sheet of paper, each category a menu of its own under its name,
	 *   parted by fine upright rules, so they are compared at a glance. Below 1024 px they follow one another as set menus.
	 * - Excerpt: a few dishes from a longer menu, as a home page shows them: the menu as a sheet of paper laid on the page,
	 *   its title centred over the double rule, the courses side by side and the links to the full menus at its foot. With
	 *   the optional plate picture, the dishes take one side of the sheet and the plate fills the other from 1280 px;
	 *   on a narrower screen the plate lies across the foot of the sheet.
	 * - Folio: a restaurant's menu laid open, two facing pages inside a double keyline with the fold between them. Each
	 *   price stands large in the margin before its dish and the course names hang over the dishes. A short menu is a
	 *   single leaf.
	 * - Cabinet: the counter of a bakery. Every item is a price card on a stand along a shelf, two abreast on a phone
	 *   and up to five on a wide screen; an item with badges has a card in the accent colour, so it is found at a glance.
	 * - Suite: each category is a menu card of its own, on its own stock, as a caterer sends several to choose from.
	 * - Board: an order board. Each category is a board under a dark bar, and each item a row between heavy lines that
	 *   ends in a solid block with the price; the boards stand side by side on a wide screen.
	 * On phones everything but the cabinet is one column, in the same order.
	 *
	 * Items that name the same category are listed together under it, in the order each is first named; items that name
	 * none come first, under the section's own heading. An item's badges are the words between the commas of its
	 * Badges field. A menu with no heading of its own gives its course names the heading level it was set to, Heading 2
	 * at the highest, so the outline skips no level under the page's title. Up to two optional links close the menu
	 * under its note, such as to the full menus page when one sample is set on another page (in an excerpt they are its
	 * foot).
	 */
	import { has } from '../runtime/util.js';
	import SoImage from '../runtime/Image.svelte';
	import SoLink from '../runtime/Link.svelte';

	let {
		eyebrow = 'Served from 5 pm',
		heading = 'Dinner menu',
		headingLevel = 'h2',
		lead = 'Cooked in small batches and changed with the market.',
		items,
		note = 'Please tell your server about any allergies before ordering.',
		linkLabel = '',
		link = { type: 'none', target: '' },
		secondaryLinkLabel = '',
		secondaryLink = { type: 'none', target: '' },
		image = { assetId: null, alt: '' },
		showNav = true,
		navLabel = 'Menu categories',
		customMarks = false,
		markColor = 'var(--so-color-brand)',
		showPrices = true,
		variant_tone = 'default',
		variant_layout = 'default',
		so_text,
		so_editing = false,
		so_o = undefined,
		so_id = undefined,
		so_appear = undefined,
		so_stagger = undefined,
		so_eager = false,
		class: className = ''
	} = $props();

	const uid = $props.id();

	/** The heading level the menu was given, as a number from 1 to 6. */
	const level = $derived(Number(/^h([1-6])$/.exec(headingLevel)?.[1] ?? 2));
	/**
	 * Course names sit one level below the menu's heading (Heading 6 at most), or at its level when it has none, never
	 * above Heading 2: with no heading of its own the menu follows the page's title.
	 */
	const courseHeading = $derived(`h${has(heading) ? Math.min(level + 1, 6) : Math.max(level, 2)}`);
	/** A value's words, a number a collection's field gives among them. */
	const words = (value) => (typeof value === 'string' || typeof value === 'number' ? String(value).trim() : '');
	/** A price in words rather than figures ("Market price"), or a long one, goes under the name on a phone. */
	const worded = (price) => has(price) && (String(price).trim().length > 12 || !/\p{N}/u.test(String(price)));
	// Isolate numeric ranges in reading order, including those written with Arabic-Indic digits.
	const numericRange = (value) => /\p{Nd}.*[–—-].*\p{Nd}/u.test(value) && !/\p{L}/u.test(value);
	const priced = (item) => showPrices && words(item?.price) !== '';
	/** An item's badges, each of the words between its commas (Arabic, Chinese and Japanese ones too). */
	const badges = (tags) => words(tags).split(/[,،，、]/).map(words).filter(Boolean);
	/**
	 * The items by category, each category once, in the order the items first name it and spelt as it is there ("Mains"
	 * and " mains" are one). Items that name none come first. An item with no words of its own shows nothing.
	 */
	const groups = $derived.by(() => {
		const named = [];
		const plain = { key: '', label: '', items: [] };
		for (const item of Array.isArray(items) ? items : []) {
			if (!has(item?.name) && !priced(item) && !has(item?.description) && !has(badges(item?.tags))) continue;
			const label = words(item.category);
			const key = label.toLowerCase();
			let group = key ? named.find((g) => g.key === key) : plain;
			if (!group) named.push((group = { key, label, id: item.id, items: [] }));
			group.items.push(item);
		}
		return [plain, ...named].filter((g) => g.items.length).map((g, i) => ({ ...g, anchor: g.label ? `${uid}-c${i}` : '' }));
	});
	const count = $derived(groups.reduce((sum, g) => sum + g.items.length, 0));
	/** Whether the layout may set the menu in two columns at all: a set menu and the Single layout never do. */
	const split = $derived(variant_layout === 'default' || variant_layout === 'columns' || variant_layout === 'folio');
	/** Fewer dishes than this read better as one column than as two short ones. */
	const SHORT = 6;
	/** How tall an item sets, in lines: its name (a long one wraps), its badges and its description. */
	const lines = (item) =>
		1.6 + (words(item.name).length > 32 ? 1 : 0) + (has(badges(item.tags)) ? 0.8 : 0) + Math.ceil(words(item.description).length / 58);
	/** How tall a course sets: its heading and its items. */
	const height = (g) => (g.label ? 2.2 : 0) + g.items.reduce((sum, item) => sum + lines(item), 0);
	/**
	 * The courses as two columns of whole courses, in order, split where the two come out most even; one column when
	 * the layout keeps one, when there is one course, when the menu is short, or when even the most even split would
	 * leave one column less than half as tall as the other (a long course beside a short one reads better in one).
	 */
	const columns = $derived.by(() => {
		if (!split || groups.length < 2 || count < SHORT) return [groups];
		const total = groups.reduce((sum, g) => sum + height(g), 0);
		let best = 1;
		let gap = Infinity;
		let first = 0;
		for (let k = 1; k < groups.length; k++) {
			first += height(groups[k - 1]);
			const diff = Math.abs(total - 2 * first);
			if (diff < gap) [best, gap] = [k, diff];
		}
		const shorter = (total - gap) / 2;
		const longer = (total + gap) / 2;
		return shorter < longer / 2 ? [groups] : [groups.slice(0, best), groups.slice(best)];
	});
	/** One long course flows into two columns inside itself, under its one heading. */
	const flows = $derived(split && variant_layout !== 'folio' && groups.length === 1 && count >= SHORT);
	const navGroups = $derived(groups.filter((g) => g.label));
	/** A lone category named as the section is (a "Weekend lunch" list under "Weekend lunch") would only repeat it. */
	const echoes = (group) => groups.length === 1 && words(group.label).toLowerCase() === words(heading).toLowerCase();
	const hasIntro = $derived(has(eyebrow) || has(heading) || has(lead));
	/** The links out, each shown only with both its label and its destination. */
	const routes = $derived(
		[
			{ key: 'linkLabel', label: linkLabel, link },
			{ key: 'secondaryLinkLabel', label: secondaryLinkLabel, link: secondaryLink }
		].filter((route) => has(route.label) && has(route.link))
	);
	const excerpt = $derived(variant_layout === 'excerpt');
	/** The layouts that keep a place of fixed width for the price, so a long figure is set smaller, never cut in two. */
	const sized = $derived(['folio', 'board', 'cabinet'].includes(variant_layout));
	/** The plate picture belongs to an excerpt; the full menu layouts are the dishes alone. */
	const pictured = $derived(excerpt && has(image));
	/** A full menu that comes out as one column of dishes is set as a card, centred at the dishes' measure (cardShape). */
	const card = $derived(!excerpt && !['set', 'spread', 'cabinet', 'suite', 'board'].includes(variant_layout) && columns.length === 1 && !flows);
</script>

{#snippet routeLinks()}
	{#if routes.length}
		<ul class={['menu__routes', so_o?.links]} role="list">
			{#each routes as route (route.key)}
				<li class="menu__route"><SoLink data-so-text={so_text?.(route.key)} link={route.link} appearance="text" class="menu__link">{route.label}</SoLink></li>
			{/each}
		</ul>
	{/if}
{/snippet}

{#snippet courses(column)}
	<div class={['menu__column', so_o?.courseArray]}>
		{#each column as group (group.key)}
			<div class={['menu__group', so_o?.courseGroup]}>
				{#if has(group.label) && !echoes(group)}
					<svelte:element this={courseHeading} id={group.anchor} tabindex="-1" class={['menu__category', so_o?.category]}>
						<!-- A shared heading belongs to several rows. Only a single dish can rename it in place. -->
						{#if group.items.length === 1}
							<span class="menu__course" data-so-text={so_text?.('items.category', group.id)}>{group.label}</span>
						{:else}
							<span class="menu__course">{group.label}</span>
						{/if}
					</svelte:element>
				{/if}
				<ul class={['menu__items', flows && 'menu__items--flow']} role="list" aria-labelledby={has(group.label) && !echoes(group) ? group.anchor : undefined}>
					{#each group.items as item (item.id)}
						{@const labels = badges(item.tags)}
						{@const amount = priced(item) ? words(item.price) : ''}
						<li class={['menu__item', so_o?.item]}>
							<!-- A long figure can need the whole line even where a price in words still fits. -->
							<div class={['menu__line', amount && 'menu__line--priced', worded(amount) && 'menu__line--worded', amount.length > 7 && 'menu__line--long']}>
								{#if has(item.name)}<p class={['menu__name', so_o?.name]}><span class="menu__dish" data-so-text={so_text?.('items.name', item.id)}>{item.name}</span></p>{/if}
								<!-- A price reads in its own direction, so "$12–$15" never runs backwards in right-to-left text. -->
								{#if has(showPrices) && amount}
									<p class={['menu__price', amount.length > 18 && 'menu__price--detail', so_o?.price]}
										style:--menu-price-length={sized && !worded(amount) ? Math.max(3, amount.length) : undefined}>
										<bdi dir={numericRange(amount) ? 'ltr' : 'auto'} data-so-text={so_text?.('items.price', item.id)}>{amount}</bdi>
									</p>
								{/if}
								{#if has(labels)}
									<ul class="menu__badges" role="list">
										{#if labels.length === 1 && labels[0] === item.tags}
											<li class={['menu__badge', so_o?.badge]}><bdi data-so-text={so_text?.('items.tags', item.id)}>{item.tags}</bdi></li>
										{:else}
											{#each labels as badge, i (i)}<li class={['menu__badge', so_o?.badge]}><bdi>{badge}</bdi></li>{/each}
										{/if}
									</ul>
								{/if}
							</div>
							{#if has(item.description)}<p data-so-text={so_text?.('items.description', item.id)} class={['menu__description', so_o?.description]}>{item.description}</p>{/if}
						</li>
					{/each}
				</ul>
			</div>
		{/each}
	</div>
{/snippet}

{#snippet dishes()}
	{#if groups.length}
		<div class={['menu__columns', columns.length === 2 && 'menu__columns--two', flows && 'menu__columns--flow', so_o?.courseColumns]}>
			{#if columns.length === 2}
				<div class={['menu__page', so_o?.firstCourseColumn]}>{@render courses(columns[0])}</div>
				<div class={['menu__page', 'menu__page--second', so_o?.secondCourseColumn]}>{@render courses(columns[1])}</div>
			{:else}
				{@render courses(columns[0])}
			{/if}
		</div>
	{/if}
	{#if has(note)}<p data-so-text={so_text?.('note')} class={['menu__note', so_o?.note]}>{note}</p>{/if}
{/snippet}

<!-- A menu with no dishes, note or links has nothing to show a visitor, so it is left out (kept in the editor). -->
{#if count > 0 || has(note) || routes.length > 0 || so_editing}
	<section
		class={['menu', 'so-section', `menu--tone-${variant_tone}`, `menu--layout-${variant_layout}`, (variant_layout === 'spread' || variant_layout === 'suite') && 'menu--layout-set', excerpt && (pictured ? 'menu--pictured' : 'menu--bare'), card && 'menu--card', so_o?.root, className]}
		style:--menu-diamond={customMarks ? markColor : undefined}
		id={so_id} data-appear={so_appear} data-appear-stagger={so_stagger}
	>
		<div class={['menu__inner', so_o?.container]}>
			{#if hasIntro}
				<div class={['menu__intro', so_o?.intro]}>
					{#if has(eyebrow)}<p data-so-text={so_text?.('eyebrow')} class={['menu__eyebrow', so_o?.eyebrow]}>{eyebrow}</p>{/if}
					{#if has(heading)}
						<svelte:element this={headingLevel} id={`${uid}-h`} data-so-text={so_text?.('heading')} class={['menu__heading', so_o?.heading]}>{heading}</svelte:element>
					{/if}
					{#if has(lead)}<p data-so-text={so_text?.('lead')} class={['menu__lead', so_o?.lead]}>{lead}</p>{/if}
				</div>
			{/if}
			{#if showNav && !excerpt && navGroups.length > 1}
				<!-- The links are named by the menu's own heading, in its language; a menu with none falls back to plain words. -->
				<nav class={['menu__nav', so_o?.nav]} aria-labelledby={has(heading) ? `${uid}-h` : undefined} aria-label={has(heading) ? undefined : has(navLabel) ? navLabel : 'Menu categories'}>
					<ul class="menu__index" role="list">
						{#each navGroups as group (group.anchor)}
							<li class="menu__entry"><a class={['menu__jump', so_o?.jump]} href={`#${group.anchor}`}>{group.label}</a></li>
						{/each}
					</ul>
				</nav>
			{/if}
			{#if pictured}
				<div class={['menu__body', so_o?.body]}>{@render dishes()}{@render routeLinks()}</div>
			{:else}
				{@render dishes()}
			{/if}
			{#if !pictured}{@render routeLinks()}{/if}
			{#if pictured}
				<figure class={['menu__figure', so_o?.figure]}>
					<SoImage {image} eager={so_eager} sizes="(min-width: 80rem) 46rem, 100vw" class={['menu__image', so_o?.media]} />
				</figure>
			{/if}
		</div>
	</section>
{/if}

<style>
	.menu {
		container: menu-width / inline-size;
		min-inline-size: 0;
		align-content: center;
		padding-block: var(--so-space-section);
	}
	/* The colours the parts read, set at no weight so each tone below can restate them. */
	:where(.menu) {
		--menu-rule: color-mix(in srgb, currentColor 38%, transparent);
		/* A link's underline is a sign that it is one, so it clears 3:1 on every ground, unlike the decorative rules. */
		--menu-link: color-mix(in srgb, currentColor 60%, transparent);
		/* One column of dishes keeps to this measure, so no price sits far from its dish. */
		--menu-measure: min(var(--so-container-reading), 40rem);
		--menu-mark: var(--so-color-olive, var(--so-color-muted));
		--menu-quiet: var(--so-color-muted);
		--menu-label: var(--so-color-brand);
		--menu-gap: var(--so-space-xl);
		/* The space after the masthead and after the course links: tighter on phones, so the first dish comes sooner. */
		--menu-lead-gap: var(--so-space-lg);
		--menu-index-gap: var(--so-space-sm);
		/* The menu's own type (Cruet's, which keeps its order under any type scale). On a site whose theme has none, the
		   course names take Heading 3 and a dish name a step below it and, where there is room, above its description. */
		--menu-course-size: var(--so-text-menu-category-size, var(--so-text-h3-size));
		--menu-dish-size: var(
			--so-text-menu-item-size,
			max(var(--so-text-h3-size) * 0.85, min(var(--so-text-body-size) * 1.1, var(--so-text-h3-size) * 0.95))
		);
	}
	:where(.menu--tone-default) {
		background-color: var(--so-color-background);
		color: var(--so-color-text);
	}
	:where(.menu--tone-muted) {
		background-color: var(--so-color-surface-alt);
		color: var(--so-color-text);
	}
	:where(.menu--tone-inverse) {
		--menu-mark: var(--so-color-accent);
		--menu-quiet: color-mix(in srgb, var(--so-color-on-inverse) 90%, var(--so-color-inverse));
		--menu-label: var(--so-color-accent);
		background-color: var(--so-color-inverse);
		color: var(--so-color-on-inverse);
	}
	@container menu-width (min-width: 48rem) {
		:where(.menu) .menu__inner {
			--menu-gap: var(--so-space-2xl);
			--menu-lead-gap: var(--so-space-xl);
		}
	}

	/* The section keeps the page's start edge and its width, the same as the masthead rule over it. */
	/* The place kept for prices: the folio's margin and the board's column, in quarters of a rem. */
	/* The space between the cabinet's cards, in hundredths of its own. */
	.menu__inner {
		--menu-split: 6;
		--menu-folio-price-width: 17;
		--menu-board-price-width: 24;
		--menu-cabinet-gap-scale: 100;
		display: flex;
		flex-direction: column;
		inline-size: 100%;
		max-inline-size: calc(var(--so-container-content) + 2 * var(--so-container-gutter));
		margin-inline: auto;
		padding-inline: var(--so-container-gutter);
	}

	/* The menu's masthead: eyebrow, title, lead, kept to a reading measure and start aligned, under the double rule. */
	.menu__intro {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		margin-block-end: var(--menu-lead-gap);
		padding-block-start: var(--so-space-lg);
		/* The masthead rule: a heavy line over a light one, like the head of a printed menu. */
		border-block-start: 2px solid currentColor;
		background: linear-gradient(var(--menu-rule), var(--menu-rule)) 0 3px / 100% 1px no-repeat;
	}
	.menu__eyebrow {
		margin: 0 0 var(--so-space-xs);
		font-family: var(--so-text-eyebrow-family);
		font-size: var(--so-text-eyebrow-size);
		line-height: var(--so-text-eyebrow-line-height);
		font-weight: var(--so-text-eyebrow-weight);
		letter-spacing: var(--so-text-eyebrow-tracking);
		text-transform: var(--so-text-eyebrow-transform);
		color: var(--menu-label);
	}
	.menu__heading {
		margin: 0;
		font-family: var(--so-text-h2-family);
		font-size: var(--so-text-h2-size);
		line-height: var(--so-text-h2-line-height);
		font-weight: var(--so-text-h2-weight);
		letter-spacing: var(--so-text-h2-tracking);
		text-wrap: balance;
		max-inline-size: 22em;
	}
	.menu__lead {
		margin: var(--so-space-sm) 0 0;
		max-inline-size: 34em;
		font-family: var(--so-text-lead-family);
		font-size: var(--so-text-lead-size);
		line-height: var(--so-text-lead-line-height);
		font-weight: var(--so-text-lead-weight);
		color: var(--menu-quiet);
		text-wrap: pretty;
	}

	/* The course links: a line of contents between two dotted hairlines, each course marked with an olive diamond and
	   underlined as the link it is. Each target (the diamond with it) is at least 44 px square; a list too long for one
	   line wraps into balanced lines, as a line of text does, rather than leaving one link alone. */
	.menu__nav {
		margin-block-end: var(--menu-lead-gap);
		border-block: 1px dotted var(--menu-rule);
	}
	.menu__index {
		list-style: none;
		margin: 0;
		padding: 0;
		text-wrap: balance;
	}
	/* The space after each link (and, in a centred set menu, half of it either side, so the line centres true). Tight
	   on phones, so a few short courses keep to one line. */
	.menu__entry {
		display: inline-flex;
		max-inline-size: calc(100% - var(--menu-index-gap));
		margin-inline-end: var(--menu-index-gap);
	}
	.menu__jump {
		display: inline-flex;
		align-items: center;
		gap: var(--so-space-xs);
		min-block-size: 44px;
		min-inline-size: 44px;
		/* A course name that wraps keeps clear of the dotted rules above and below the links. */
		padding-block: var(--so-space-2xs);
		font-family: var(--so-text-body-family);
		font-size: var(--so-text-body-size);
		line-height: 1.3;
		font-weight: var(--so-text-button-weight);
		color: inherit;
		text-decoration-line: underline;
		text-decoration-thickness: 1px;
		text-decoration-color: var(--menu-link);
		text-underline-offset: 0.3em;
	}
	.menu__jump::before {
		content: '';
		flex: none;
		inline-size: var(--so-space-2xs);
		block-size: var(--so-space-2xs);
		rotate: 45deg;
		background-color: var(--menu-diamond, var(--menu-mark));
	}
	@container menu-width (min-width: 48rem) {
		:where(.menu) .menu__inner {
			--menu-index-gap: var(--so-space-lg);
		}
	}
	.menu__jump:where(:active) {
		text-decoration-color: currentColor;
	}
	@media (hover: hover) {
		.menu__jump:where(:hover) {
			text-decoration-color: currentColor;
		}
	}
	@media (prefers-reduced-motion: no-preference) {
		.menu__jump {
			transition: text-decoration-color 150ms cubic-bezier(0.2, 0, 0, 1);
		}
	}

	/* The courses: one column, or two of whole courses across the full width of the masthead rule, so the menu holds
	   one frame. A short menu, or the Single layout, keeps one column to a reading measure. */
	/* How many of twelve shares the first of two columns of courses takes. */
	.menu__columns {
		display: grid;
		gap: var(--menu-gap);
		max-inline-size: var(--menu-measure);
		--menu-course-share: 6;
	}
	.menu__page {
		min-inline-size: 0;
	}
	.menu__column {
		display: grid;
		align-content: start;
		gap: var(--menu-gap);
	}
	/* On a tablet two columns' worth of dishes stack, as wide as the masthead rule over them. */
	@container menu-width (min-width: 48rem) and (width < 64rem) {
		:where(.menu--layout-default) .menu__columns:where(.menu__columns--two, .menu__columns--flow) {
			max-inline-size: none;
		}
	}
	@container menu-width (min-width: 64rem) {
		:where(.menu--layout-default) .menu__columns:where(.menu__columns--two, .menu__columns--flow) {
			max-inline-size: none;
		}
		/* Under two columns the note closes both, over one hairline across the menu. */
		:where(.menu--layout-default .menu__columns--two, .menu--layout-default .menu__columns--flow) ~ .menu__note {
			--menu-note: none;
			padding-block-start: var(--so-space-sm);
			border-block-start: 1px dotted var(--menu-rule);
		}
		:where(.menu--layout-default) .menu__columns--two {
			grid-template-columns: calc((100% - (var(--so-space-2xl) + var(--so-space-lg))) * var(--menu-course-share) / 12) minmax(0, 1fr);
			column-gap: calc(var(--so-space-2xl) + var(--so-space-lg));
		}
	}
	@container menu-width (min-width: 48rem) {
		:where(.menu--layout-columns) .menu__columns:where(.menu__columns--two, .menu__columns--flow) {
			max-inline-size: none;
		}
		:where(.menu--layout-columns .menu__columns--two, .menu--layout-columns .menu__columns--flow) ~ .menu__note {
			--menu-note: none;
			padding-block-start: var(--so-space-sm);
			border-block-start: 1px dotted var(--menu-rule);
		}
		:where(.menu--layout-columns) .menu__columns--two {
			grid-template-columns: calc((100% - var(--so-space-2xl)) * var(--menu-course-share) / 12) minmax(0, 1fr);
			column-gap: var(--so-space-2xl);
		}
	}

	/* A course: its name in the menu's category style, with a hairline that runs on to the end of the column, level
	   with the middle of its last line (a long name wraps above it). The course a link just took the visitor to draws
	   that hairline heavier, so the arrival shows without colour. */
	.menu__category {
		display: flex;
		align-items: last baseline;
		gap: var(--so-space-md);
		margin: 0 0 var(--so-space-2xs);
		font-family: var(--so-text-menu-category-family, var(--so-text-h3-family));
		font-size: var(--menu-course-size);
		line-height: var(--so-text-menu-category-line-height, var(--so-text-h3-line-height));
		font-weight: var(--so-text-menu-category-weight, var(--so-text-h3-weight));
		letter-spacing: var(--so-text-menu-category-tracking, var(--so-text-h3-tracking));
		text-wrap: balance;
		scroll-margin-block-start: calc(var(--so-header-offset, 4.5rem) + var(--so-space-md));
	}
	/* A long name wraps within a measure, and the hairline beside it keeps a length that reads as a rule, never a dash. */
	.menu__course {
		max-inline-size: 24em;
	}
	/* Where the name and a rule's least length do not share the line (a long name in a phone's column), the name keeps
	   the line and its rule runs under it, the column's width. A set menu keeps its rules either side. */
	:where(.menu:not(.menu--layout-set)) .menu__category {
		flex-wrap: wrap;
		row-gap: var(--so-space-2xs);
	}
	.menu__category::before,
	.menu__category::after {
		content: '';
		flex: 1 1 3em;
		min-inline-size: 3em;
		margin-block-end: 0.32em;
		border-block-start: 1px solid var(--menu-rule);
	}
	.menu__category::before {
		display: none;
	}
	.menu__category:where(:target)::before,
	.menu__category:where(:target)::after {
		border-block-start: 2px solid currentColor;
	}

	.menu__items {
		list-style: none;
		margin: 0;
		padding: 0;
	}
	@container menu-width (min-width: 64rem) {
		:where(.menu--layout-default) .menu__items--flow {
			columns: 2;
			column-gap: calc(var(--so-space-2xl) + var(--so-space-lg));
		}
	}
	@container menu-width (min-width: 48rem) {
		:where(.menu--layout-columns) .menu__items--flow {
			columns: 2;
			column-gap: var(--so-space-2xl);
		}
	}

	/* One item is one reading unit, closed by a dotted hairline: the name and the price on a line, the badges and the
	   description beneath. */
	.menu__item {
		padding-block: var(--so-space-sm);
		break-inside: avoid;
	}
	/* The price takes at most two fifths of the row it is in, whatever the column's width, so the dish keeps the rest. */
	.menu__line--priced {
		display: grid;
		grid-template-columns: minmax(0, 1fr) fit-content(40%);
		align-items: baseline;
		column-gap: var(--so-space-sm);
	}
	/* In a priced row, a price that wraps ("Market price, ask your server") takes its lines beside the badges, not
	   above them. (A price is only ever in a priced row; outside a grid the badges' column means nothing.) */
	.menu__price {
		grid-row: span 2;
		grid-column: 2;
	}
	.menu__badges {
		grid-column: 1;
	}
	.menu__name {
		margin: 0;
		font-family: var(--so-text-menu-item-family, var(--so-text-h3-family));
		font-size: var(--menu-dish-size);
		line-height: var(--so-text-menu-item-line-height, var(--so-text-h3-line-height));
		font-weight: var(--so-text-menu-item-weight, var(--so-text-h3-weight));
		letter-spacing: var(--so-text-menu-item-tracking, var(--so-text-h3-tracking));
	}
	/* Dotted leaders carry the eye from a dish to its price, as a printed menu sets them; a dish with no price has none,
	   and neither has one whose price sits on a line of its own. */
	:where(.menu:not(.menu--layout-set) .menu__line--priced) .menu__name {
		display: flex;
		align-items: last baseline;
		gap: var(--so-space-sm);
	}
	:where(.menu:not(.menu--layout-set) .menu__line--priced) .menu__name::after {
		content: '';
		flex: 1 0 1.5em;
		block-size: 0;
		border-block-end: 2px dotted var(--menu-rule);
	}
	.menu__dish {
		min-inline-size: 0;
	}
	/* The price is the name's size, lighter, set in tabular figures; a long one ("Market price, ask your server") wraps
	   in its own cell. */
	.menu__price {
		margin: 0;
		text-align: end;
		font-family: var(--so-text-menu-item-family, var(--so-text-h3-family));
		font-size: var(--menu-dish-size);
		line-height: var(--so-text-menu-item-line-height, var(--so-text-h3-line-height));
		font-weight: var(--so-text-body-weight);
		font-variant-numeric: tabular-nums lining-nums;
		text-wrap: balance;
	}
	.menu__price :where(bdi[dir='ltr']) {
		unicode-bidi: isolate-override;
	}
	/* On a phone a price in words ("Market price, ask your server") goes under the dish's name rather than beside it,
	   so the name keeps the row; a price in figures keeps its place at the end. */
	@container menu-width (max-width: 30rem) {
		.menu__line--priced:where(.menu:not(.menu--layout-set) :is(.menu__line--worded, .menu__line--long)) {
			grid-template-columns: minmax(0, 1fr);
		}
		:where(.menu:not(.menu--layout-set) :is(.menu__line--worded, .menu__line--long)) .menu__name::after {
			content: none;
		}
		:where(.menu:not(.menu--layout-set) :is(.menu__line--worded, .menu__line--long)) .menu__price {
			grid-row: auto;
			grid-column: 1;
			margin-block-start: var(--so-space-2xs);
			text-align: start;
			font-family: var(--so-text-body-family);
			font-size: var(--so-text-body-size);
			line-height: var(--so-text-body-line-height);
		}
	}
	.menu__description {
		margin: var(--so-space-2xs) 0 0;
		max-inline-size: 30em;
		font-family: var(--so-text-body-family);
		font-size: var(--so-text-body-size);
		line-height: var(--so-text-body-line-height);
		color: var(--menu-quiet);
		text-wrap: pretty;
	}

	/* On a dark ground small type thins, so it stands a little further from the dish's name and is leaded more. */
	.menu__description:where(.menu--tone-inverse *) {
		margin-block-start: var(--so-space-xs);
		line-height: calc(var(--so-text-body-line-height) + 0.1);
	}

	/* Badges are words, set quietly under the dish's name and price, each after a small olive diamond: never a box, a
	   colour or an icon alone. */
	.menu__badges {
		display: flex;
		flex-wrap: wrap;
		gap: 0 var(--so-space-md);
		list-style: none;
		margin: var(--so-space-2xs) 0 0;
		padding: 0;
	}
	.menu__badge {
		display: inline-flex;
		max-inline-size: 100%;
		align-items: center;
		gap: var(--so-space-xs);
		font-family: var(--so-text-small-family);
		font-size: var(--so-text-small-size);
		line-height: var(--so-text-small-line-height);
		font-weight: var(--so-text-small-weight);
		color: var(--menu-quiet);
	}
	.menu__badge::before {
		content: '';
		flex: none;
		inline-size: var(--so-space-2xs);
		block-size: var(--so-space-2xs);
		rotate: 45deg;
		background-color: var(--menu-diamond, var(--menu-mark));
	}

	/* The note closes the menu under its last hairline; its words keep a reading measure. */
	.menu__note {
		margin: var(--so-space-lg) 0 0;
		max-inline-size: var(--menu-note, 34em);
		text-wrap: balance;
		font-family: var(--so-text-small-family);
		font-size: var(--so-text-small-size);
		line-height: var(--so-text-small-line-height);
		color: var(--menu-quiet);
	}

	/* The links out close the menu, a step under the note, at the menu's start edge (centred in a set menu): a line of
	   text links, each target at least 44 px tall. */
	.menu__routes {
		display: flex;
		flex-wrap: wrap;
		gap: 0 var(--so-space-xl);
		list-style: none;
		margin: var(--so-space-md) 0 0;
		padding: 0;
	}
	/* Each link a 44 px target with its words centred in it, between the dotted rules in the excerpt. */
	:where(.menu__routes) :global(.menu__link) {
		min-block-size: 44px;
		padding-block: max(0px, calc((44px - 1lh) / 2));
	}

	/* The set menu: one centred column, as a set or sample menu is printed. The masthead centres over it, each course
	   name sits between two hairlines, a dish's price (if it has one) follows its name on the same line, and the
	   dishes of a course are parted by a short dotted rule. */
	:where(.menu--layout-set) .menu__intro {
		align-items: center;
		text-align: center;
	}
	:where(.menu--layout-set) {
		--menu-gap: var(--so-space-lg);
	}
	@container menu-width (min-width: 48rem) {
		:where(.menu--layout-set) .menu__inner {
			--menu-gap: var(--so-space-xl);
		}
	}
	:where(.menu--layout-set) .menu__index {
		text-align: center;
	}
	:where(.menu--layout-set) .menu__entry {
		margin-inline: calc(var(--menu-index-gap) / 2);
	}
	:where(.menu--layout-set) .menu__columns {
		max-inline-size: 36rem;
		margin-inline: auto;
		text-align: center;
	}
	:where(.menu--layout-set) .menu__category {
		margin-block-end: var(--so-space-xs);
	}
	:where(.menu--layout-set) .menu__category::before {
		display: block;
	}
	/* On a phone a set menu's rules either side shorten to a mark, so a course name of a few words keeps its line. */
	@container menu-width (max-width: 30rem) {
		:where(.menu--layout-set) .menu__category {
			gap: var(--so-space-sm);
		}
		:where(.menu--layout-set) .menu__category::before,
		:where(.menu--layout-set) .menu__category::after {
			flex-basis: 1.25em;
			min-inline-size: 1.25em;
		}
	}
	/* Side by side set menus stack on a phone, so their dishes close up and the space goes between the menus. */
	@container menu-width (width < 48rem) {
		.menu__item:where(.menu--layout-spread *) {
			padding-block: var(--so-space-xs);
		}
		.menu__item:where(.menu--layout-spread *):where(:not(:first-child))::before {
			margin-block-end: var(--so-space-sm);
		}
	}
	:where(.menu--layout-set) .menu__item {
		padding-block: var(--so-space-sm);
		border-block-end: 0;
	}
	:where(.menu--layout-set) .menu__item:where(:not(:first-child))::before {
		content: '';
		display: block;
		inline-size: var(--so-space-2xl);
		margin: 0 auto var(--so-space-md);
		border-block-start: 1px dotted var(--menu-rule);
	}
	/* A priced dish in a set menu is one centred line of text: the name, then its price after it on the same baseline. */
	:where(.menu--layout-set) .menu__line--priced {
		display: block;
		text-wrap: balance;
	}
	:where(.menu--layout-set) .menu__name {
		display: inline;
	}
	/* The price is one unit: a short one stays with the name, a long phrase ("Market price, ask your server") moves to
	   a line of its own and wraps there, never split between the dish's line and the next. */
	:where(.menu--layout-set) .menu__price {
		display: inline-block;
		margin-inline-start: 0.5em;
		text-align: center;
	}
	:where(.menu--layout-set) .menu__badges {
		justify-content: center;
	}
	:where(.menu--layout-set) .menu__description {
		margin-inline: auto;
	}
	:where(.menu--layout-set) .menu__note {
		margin-inline: auto;
		margin-block-start: var(--menu-gap);
		text-align: center;
	}
	:where(.menu--layout-set) .menu__routes {
		justify-content: center;
	}

	/* A full menu of one column (a short menu, one course, or the Single layout) is set the same way, as a card: the
	   masthead rule ends where the dishes do, rather than running on over an empty half of the band. */
	:where(.menu--card) .menu__inner {
		max-inline-size: calc(var(--menu-measure) + 2 * var(--so-container-gutter));
	}
	/* Where a centred card would stand only a step in from the page's edge (a small tablet), it runs the container
	   instead, so its start lines up with the sections around it. */
	@container menu-width (max-width: 51.99rem) {
		:where(.menu--card) .menu__inner {
			max-inline-size: calc(var(--so-container-content) + 2 * var(--so-container-gutter));
		}
		:where(.menu--card) .menu__columns {
			max-inline-size: none;
		}
	}

	/*
	 * The excerpt is the menu itself, laid on the page: a sheet of paper with a keyline inside its edge, its title
	 * centred at the size of a page heading over the double rule, the courses side by side and the ways into the full
	 * menus at its foot. With a picture the title and the courses take one side of the sheet and the plate the other,
	 * from the sheet's top edge to its bottom.
	 */
	:where(.menu--layout-excerpt) {
		--sheet-inset: var(--so-space-xs);
		--sheet-pad: var(--so-space-lg);
	}
	:where(.menu--layout-excerpt) .menu__inner {
		position: relative;
		inline-size: calc(100% - 2 * var(--so-container-gutter));
		max-inline-size: var(--so-container-content);
		padding: calc(var(--sheet-pad) + var(--sheet-inset));
		border-radius: var(--so-radius-md);
		background-color: var(--so-color-surface);
		color: var(--so-color-text);
		box-shadow: var(--so-shadow-sm);
	}
	:where(.menu--layout-excerpt.menu--tone-inverse) .menu__inner {
		background-color: color-mix(in srgb, var(--so-color-on-inverse) 7%, var(--so-color-inverse));
		color: var(--so-color-on-inverse);
	}
	:where(.menu--layout-excerpt) .menu__inner::before {
		content: '';
		position: absolute;
		inset: var(--sheet-inset);
		border: 1px solid var(--menu-rule);
		border-radius: var(--so-radius-sm);
		pointer-events: none;
	}
	:where(.menu--layout-excerpt) .menu__intro {
		align-items: center;
		padding-block: var(--so-space-xs) calc(var(--so-space-lg) + 6px);
		border-block-start: 0;
		background:
			linear-gradient(currentColor, currentColor) 0 calc(100% - 4px) / 100% 2px no-repeat,
			linear-gradient(var(--menu-rule), var(--menu-rule)) 0 100% / 100% 1px no-repeat;
		text-align: center;
	}
	:where(.menu--layout-excerpt) .menu__heading {
		font-family: var(--so-text-h1-family);
		font-size: var(--so-text-h1-size);
		line-height: var(--so-text-h1-line-height);
		font-weight: var(--so-text-h1-weight);
		letter-spacing: var(--so-text-h1-tracking);
	}
	:where(.menu--layout-excerpt.menu--pictured) .menu__heading {
		font-family: var(--so-text-h2-family);
		font-size: var(--so-text-h2-size);
		line-height: var(--so-text-h2-line-height);
		font-weight: var(--so-text-h2-weight);
		letter-spacing: var(--so-text-h2-tracking);
	}
	:where(.menu--layout-excerpt) .menu__columns {
		max-inline-size: none;
	}
	:where(.menu--layout-excerpt) .menu__category {
		justify-content: center;
		text-align: center;
	}
	:where(.menu--layout-excerpt) .menu__category::after {
		content: none;
	}
	:where(.menu--layout-excerpt) .menu__category {
		color: var(--menu-label);
	}
	:where(.menu--layout-excerpt) .menu__note {
		margin-inline: auto;
		text-align: center;
	}
	:where(.menu--layout-excerpt) .menu__routes {
		justify-content: center;
		margin-block-start: var(--so-space-lg);
		padding-block-start: var(--so-space-sm);
		border-block-start: 1px dotted var(--menu-rule);
	}
	/*
	 * The spread: set menus side by side on a sheet with a keyline inside its edge, as a caterer lays out samples. Each
	 * menu's name stands at the size of a section heading over a short double rule; the course links serve the stacked
	 * menus of a narrow screen and go where the menus are all in view.
	 */
	:where(.menu--layout-spread) .menu__inner {
		position: relative;
		inline-size: calc(100% - 2 * var(--so-container-gutter));
		max-inline-size: var(--so-container-content);
		padding: var(--so-space-xl) var(--so-space-lg);
		border-radius: var(--so-radius-md);
		background-color: var(--so-color-surface);
		color: var(--so-color-text);
		box-shadow: var(--so-shadow-sm);
	}
	:where(.menu--layout-spread.menu--tone-inverse) .menu__inner {
		background-color: color-mix(in srgb, var(--so-color-on-inverse) 7%, var(--so-color-inverse));
		color: var(--so-color-on-inverse);
	}
	:where(.menu--layout-spread) .menu__inner::before {
		content: '';
		position: absolute;
		inset: var(--so-space-xs);
		border: 1px solid var(--menu-rule);
		border-radius: var(--so-radius-sm);
		pointer-events: none;
	}
	:where(.menu--layout-spread) .menu__columns {
		inline-size: 100%;
		max-inline-size: none;
	}
	:where(.menu--layout-spread) .menu__line:where(:not(.menu__line--priced)) {
		text-wrap: balance;
	}
	:where(.menu--layout-spread) .menu__column {
		gap: var(--so-space-2xl);
	}
	.menu__category:where(.menu--layout-spread *) {
		flex-direction: column;
		align-items: center;
		gap: var(--so-space-md);
		margin-block-end: var(--so-space-md);
		font-family: var(--so-text-h2-family);
		font-size: var(--so-text-h2-size);
		line-height: var(--so-text-h2-line-height);
		font-weight: var(--so-text-h2-weight);
		letter-spacing: var(--so-text-h2-tracking);
	}
	.menu__category:where(.menu--layout-spread *)::before {
		content: none;
	}
	.menu__category:where(.menu--layout-spread *)::after {
		flex: none;
		inline-size: var(--so-space-2xl);
		min-inline-size: 0;
		block-size: 4px;
		margin: 0;
		border-block: 2px solid currentColor;
		border-block-end: 1px solid var(--menu-rule);
	}
	@container menu-width (min-width: 64rem) {
		:where(.menu--layout-spread) .menu__inner {
			padding: var(--so-space-2xl) var(--so-space-xl);
		}
		:where(.menu--layout-spread) .menu__nav {
			display: none;
		}
		:where(.menu--layout-spread) .menu__column {
			grid-template-columns: repeat(auto-fit, minmax(min(100%, 17rem), 1fr));
			gap: var(--so-space-2xl) 0;
		}
		:where(.menu--layout-spread) .menu__group {
			padding-inline: var(--so-space-lg);
		}
		:where(.menu--layout-spread) .menu__group:where(:not(:first-child)) {
			border-inline-start: 1px solid var(--menu-rule);
		}
		/* Names of one line and of two end on the same rule, so the dishes start level. */
		.menu__category:where(.menu--layout-spread *) {
			justify-content: flex-end;
			min-block-size: calc(2lh + var(--so-space-md) + 4px);
		}
	}
	.menu__figure {
		position: relative;
		overflow: hidden;
		border-radius: var(--so-radius-sm);
		margin: var(--so-space-lg) 0 0;
		min-block-size: 0;
	}
	:where(.menu__figure) :global(.menu__image) {
		display: block;
		inline-size: 100%;
		block-size: auto;
		aspect-ratio: 4 / 3;
		object-fit: cover;
		border-radius: var(--so-radius-sm);
	}
	@container menu-width (min-width: 48rem) {
		:where(.menu--layout-excerpt) .menu__inner {
			--sheet-pad: var(--so-space-2xl);
			--sheet-inset: var(--so-space-sm);
		}
		:where(.menu--bare) .menu__column {
			grid-template-columns: repeat(auto-fit, minmax(min(100%, 17rem), 1fr));
			column-gap: var(--so-space-2xl);
		}
	}
	/* Too narrow for the plate beside the menu, where it would be a thin strip: the courses side by side over it. */
	@container menu-width (min-width: 64rem) and (width < 80rem) {
		:where(.menu--pictured) .menu__column {
			grid-template-columns: repeat(auto-fit, minmax(min(100%, 17rem), 1fr));
			column-gap: var(--so-space-2xl);
		}
		:where(.menu--pictured .menu__figure) :global(.menu__image) {
			aspect-ratio: 16 / 9;
		}
	}
	/* The plate beside the menu is cropped to the menu's height, so it loads by that height, not by its own width. */
	@container menu-width (min-width: 80rem) {
		:where(.menu--pictured) .menu__inner {
			--sheet-pad: var(--so-space-xl);
			display: grid;
			grid-template-columns: calc((100% - var(--so-space-2xl)) * var(--menu-split) / 10) minmax(0, 1fr);
			grid-template-areas: 'intro figure' 'body figure';
			grid-template-rows: auto 1fr;
			column-gap: var(--so-space-2xl);
			align-items: start;
		}
		:where(.menu--pictured) .menu__intro {
			grid-area: intro;
		}
		:where(.menu--pictured) .menu__body {
			grid-area: body;
			min-inline-size: 0;
		}
		/* The plate fills its side of the sheet to the keyline. */
		:where(.menu--pictured) .menu__figure {
			grid-area: figure;
			contain: size;
			align-self: stretch;
			margin-block: calc(var(--sheet-pad) * -1);
			margin-inline: 0 calc(var(--sheet-pad) * -1);
		}
		:where(.menu--pictured .menu__figure) :global(.menu__image) {
			block-size: 100%;
			aspect-ratio: auto;
		}
	}

	/*
	 * The folio: a restaurant's menu laid open on the page. A sheet with a double keyline, its title centred over the
	 * double rule; each price stands large in the margin before its dish, and the course names hang over the dishes.
	 */
	:where(.menu--layout-folio) .menu__inner {
		--folio-margin: calc(var(--menu-folio-price-width) * 0.25rem);
		--folio-pad: var(--so-space-md);
		position: relative;
		inline-size: calc(100% - 2 * var(--so-container-gutter));
		max-inline-size: var(--so-container-content);
		padding: var(--so-space-xl) var(--folio-pad);
		border: 1px solid currentColor;
		background-color: var(--so-color-surface);
		color: var(--so-color-text);
	}
	:where(.menu--layout-folio.menu--tone-inverse) .menu__inner {
		background-color: color-mix(in srgb, var(--so-color-on-inverse) 7%, var(--so-color-inverse));
		color: var(--so-color-on-inverse);
	}
	:where(.menu--layout-folio) .menu__inner::before {
		content: '';
		position: absolute;
		inset: 5px;
		border: 1px solid var(--menu-rule);
		pointer-events: none;
	}
	:where(.menu--layout-folio) .menu__intro {
		align-items: center;
		padding-block: 0 calc(var(--so-space-lg) + 6px);
		border-block-start: 0;
		background:
			linear-gradient(currentColor, currentColor) 0 calc(100% - 4px) / 100% 2px no-repeat,
			linear-gradient(var(--menu-rule), var(--menu-rule)) 0 100% / 100% 1px no-repeat;
		text-align: center;
	}
	:where(.menu--layout-folio) .menu__heading {
		font-family: var(--so-text-display-family);
		font-size: var(--so-text-display-size);
		line-height: var(--so-text-display-line-height);
		font-weight: var(--so-text-display-weight);
		letter-spacing: var(--so-text-display-tracking);
	}
	:where(.menu--layout-folio) .menu__columns,
	:where(.menu--layout-folio) .menu__nav {
		max-inline-size: none;
	}
	:where(.menu--layout-folio) .menu__index {
		text-align: center;
	}
	:where(.menu--layout-folio) .menu__category {
		margin-block-end: var(--so-space-sm);
		padding-inline-start: calc(var(--folio-margin) + var(--so-space-sm));
		color: var(--menu-label);
	}
	.menu__category:where(.menu--layout-folio *)::after {
		content: none;
	}
	.menu__category:where(.menu--layout-folio *):where(:target) {
		text-decoration: underline 2px;
		text-underline-offset: 0.2em;
	}
	/* The price in the margin, then everything about its dish in the one column after it. */
	.menu__item:where(.menu--layout-folio *) {
		display: grid;
		grid-template-columns: var(--folio-margin) minmax(0, 1fr);
		grid-template-rows: auto auto 1fr;
		align-items: baseline;
		column-gap: var(--so-space-sm);
		padding-block: var(--so-space-sm);
	}
	.menu__line:where(.menu--layout-folio *) {
		display: contents;
	}
	.menu__name:where(.menu--layout-folio *) {
		grid-column: 2;
		display: block;
	}
	.menu__name:where(.menu--layout-folio *)::after {
		content: none;
	}
	.menu__price:where(.menu--layout-folio *) {
		grid-column: 1;
		grid-row: 1 / span 3;
		color: var(--menu-label);
		font-size: max(var(--so-text-small-size), min(var(--menu-dish-size) * 1.55, var(--folio-margin) / (var(--menu-price-length, 3) * 0.59)));
		line-height: 1;
		overflow-wrap: anywhere;
		font-weight: var(--so-text-display-weight);
		letter-spacing: var(--so-text-display-tracking);
		font-variant-numeric: lining-nums;
	}
	.menu__price:where(.menu--layout-folio .menu__line--worded *) {
		margin: 0;
		font-family: var(--so-text-menu-item-family, var(--so-text-h3-family));
		font-size: var(--so-text-body-size);
		line-height: 1.15;
		letter-spacing: normal;
		white-space: normal;
		text-align: end;
		overflow-wrap: break-word;
	}
	.menu__badges:where(.menu--layout-folio *),
	.menu__description:where(.menu--layout-folio *) {
		grid-column: 2;
	}
	:where(.menu--layout-folio) .menu__note {
		max-inline-size: none;
		margin-block-start: var(--so-space-xl);
		padding-block-start: var(--so-space-md);
		border-block-start: 1px solid var(--menu-rule);
		text-align: center;
	}
	:where(.menu--layout-folio) .menu__routes {
		justify-content: center;
	}
	:where(.menu--layout-folio.menu--card) .menu__inner {
		max-inline-size: 44rem;
	}
	@container menu-width (min-width: 48rem) {
		:where(.menu--layout-folio) .menu__inner {
			--folio-margin: calc(var(--menu-folio-price-width) * 0.25rem * 22 / 17);
			--folio-pad: var(--so-space-2xl);
			padding-block: var(--so-space-2xl) var(--so-space-xl);
		}
	}
	@container menu-width (min-width: 64rem) {
		/* Two facing pages: the fold is a rule with a soft shade to each side of it. */
		:where(.menu--layout-folio) .menu__columns--two {
			grid-template-columns: calc((100% - 2 * var(--folio-pad)) * var(--menu-course-share) / 12) minmax(0, 1fr);
			column-gap: calc(2 * var(--folio-pad));
		}
		.menu__page--second:where(.menu--layout-folio *) {
			position: relative;
		}
		.menu__page--second:where(.menu--layout-folio *)::before {
			content: '';
			position: absolute;
			inset-block: 0;
			inset-inline-end: 100%;
			inline-size: calc(2 * var(--folio-pad));
			background:
				linear-gradient(var(--menu-rule), var(--menu-rule)) center / 1px 100% no-repeat,
				linear-gradient(to right, transparent, color-mix(in srgb, currentColor 7%, transparent), transparent);
		}
	}

	/* Give a long figure or a phrase its own line below the name. When the whole menu
	   is unpriced its names and category headings run all the way to the margin. */
	.menu__price:where(.menu--layout-folio .menu__line--long *) {
		grid-column: 2;
		grid-row: auto;
		margin-block-start: var(--so-space-2xs);
		font-size: var(--so-text-body-size);
		line-height: var(--so-text-body-line-height);
		text-align: start;
		text-wrap: pretty;
	}
	:where(.menu--layout-folio) .menu__inner:where(:not(:has(.menu__price))) {
		--folio-margin: 0px;
	}
	:where(.menu--layout-folio .menu__inner:not(:has(.menu__price))) .menu__item {
		column-gap: 0;
	}
	:where(.menu--layout-folio .menu__inner:not(:has(.menu__price))) .menu__category {
		padding-inline-start: 0;
	}

	/*
	 * The cabinet: price cards standing along the shelves of a counter. A card is as tall as its words need and has the
	 * fluted top of a tart case; its stand grips it from below. Each card draws the whole of the shelf under its row (the
	 * list clips it to its own width), so a row with one card still has its full shelf.
	 */
	:where(.menu--layout-cabinet) {
		--card-ground: var(--so-color-surface-alt);
		--card-ink: var(--so-color-text);
		--card-marked: var(--so-color-brand);
		--card-on-marked: var(--so-color-on-brand);
		--card-shelf: var(--so-color-brand);
		--card-count: 2;
		--card-space: var(--so-space-sm);
		--card-foot: 20px;
		--card-words: 1;
	}
	:where(.menu--layout-cabinet.menu--tone-muted) {
		--card-ground: var(--so-color-surface);
	}
	:where(.menu--layout-cabinet.menu--tone-inverse) {
		--card-ground: var(--so-color-on-inverse);
		--card-ink: var(--so-color-inverse);
		--card-marked: var(--so-color-accent);
		--card-on-marked: var(--so-color-inverse);
		--card-shelf: var(--so-color-accent);
	}
	@container menu-width (min-width: 40rem) {
		:where(.menu--layout-cabinet) .menu__inner {
			--card-count: 3;
			--card-space: var(--so-space-lg);
		}
	}
	@container menu-width (min-width: 64rem) {
		:where(.menu--layout-cabinet) .menu__inner {
			--card-count: 5;
			--card-words: 1.08;
		}
	}
	:where(.menu--layout-cabinet) .menu__intro {
		align-items: center;
		padding-block-start: 0;
		border-block-start: 0;
		background: none;
		text-align: center;
	}
	/* The title is painted as large as the counter allows. */
	:where(.menu--layout-cabinet) .menu__eyebrow {
		margin-block-end: max(var(--so-space-sm), 1.25cqi);
	}
	:where(.menu--layout-cabinet) .menu__heading {
		font-family: var(--so-text-display-family);
		font-size: min(calc(var(--so-text-display-size) * 1.9), 11.5cqi);
		line-height: 0.9;
		font-weight: var(--so-text-display-weight);
		letter-spacing: var(--so-text-display-tracking);
		overflow-wrap: anywhere;
	}
	:where(.menu--layout-cabinet) .menu__lead {
		margin-block-start: calc(var(--so-text-display-size) * 0.42);
		text-wrap: balance;
	}
	:where(.menu--layout-cabinet) .menu__index {
		text-align: center;
	}
	/* On a phone the first shelf is what the screen is for: the title, its line and the ways to each shelf keep close. */
	@media (width < 40rem) {
		.menu:where(.menu--layout-cabinet) {
			padding-block-start: var(--so-space-md);
		}
	}
	@container menu-width (width < 40rem) {
		:where(.menu--layout-cabinet) .menu__inner {
			--menu-lead-gap: var(--so-space-sm);
			--card-words: 1.06;
		}
		:where(.menu--layout-cabinet) .menu__heading {
			font-size: min(calc(var(--so-text-display-size) * 1.4), 16cqi);
		}
		:where(.menu--layout-cabinet) .menu__lead {
			margin-block-start: var(--so-space-xs);
		}
		:where(.menu--layout-cabinet) .menu__nav {
			border-block: 0;
		}
		:where(.menu--layout-cabinet) .menu__entry {
			margin-inline: var(--so-space-2xs);
		}
		.menu__jump:where(.menu--layout-cabinet *)::before {
			content: none;
		}
		:where(.menu--layout-cabinet) .menu__category {
			margin-block-end: var(--so-space-xs);
		}
	}
	:where(.menu--layout-cabinet) .menu__entry {
		margin-inline: calc(var(--menu-index-gap) / 2);
	}
	:where(.menu--layout-cabinet) .menu__columns {
		max-inline-size: none;
		text-align: center;
	}
	:where(.menu--layout-cabinet) .menu__category {
		justify-content: center;
		margin-block-end: var(--so-space-md);
		font-family: var(--so-text-h1-family);
		font-size: var(--so-text-h1-size);
		line-height: var(--so-text-h1-line-height);
		font-weight: var(--so-text-h1-weight);
		letter-spacing: var(--so-text-h1-tracking);
		color: var(--menu-label);
	}
	.menu__category:where(.menu--layout-cabinet *)::after {
		content: none;
	}
	.menu__category:where(.menu--layout-cabinet *):where(:target) {
		text-decoration: underline 2px;
		text-underline-offset: 0.16em;
	}
	.menu__items:where(.menu--layout-cabinet *) {
		--card-gap: min(5%, calc(var(--card-space) * var(--menu-cabinet-gap-scale) / 100));
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		align-items: flex-end;
		gap: calc(var(--so-space-lg) + var(--card-foot)) var(--card-gap);
		padding-block-end: calc(var(--card-foot) + 6px);
		overflow-x: clip;
	}
	/* The flutes are rounded to a whole number, so the last is never cut. */
	.menu__item:where(.menu--layout-cabinet *) {
		--card-paper: var(--card-ground);
		--menu-quiet: currentColor;
		--menu-mark: currentColor;
		position: relative;
		container-type: inline-size;
		box-sizing: border-box;
		display: flex;
		flex: none;
		flex-direction: column;
		inline-size: calc((100% - (var(--card-count) - 1) * var(--card-gap)) / var(--card-count));
		padding: calc(var(--so-space-sm) + 10px) var(--so-space-xs) var(--so-space-md);
		background:
			radial-gradient(ellipse at 50% 100%, var(--card-paper) 69%, transparent 71%) 0 0 / 24px 10px round no-repeat,
			linear-gradient(var(--card-paper), var(--card-paper)) 0 9px / 100% calc(100% - 9px) no-repeat;
		color: var(--card-ink);
	}
	.menu__item:where(.menu--layout-cabinet *):where(:has(.menu__badges)) {
		--card-paper: var(--card-marked);
		color: var(--card-on-marked);
	}
	/* The stand, its clip over the foot of the card, and the shelf. */
	.menu__item:where(.menu--layout-cabinet *)::before {
		content: '';
		position: absolute;
		inset-block-start: calc(100% - 6px);
		inset-inline-start: calc(50% - 1.5rem);
		inline-size: 3rem;
		block-size: calc(var(--card-foot) + 6px);
		background-color: var(--card-stand, color-mix(in srgb, var(--card-shelf) 66%, var(--so-color-inverse)));
		clip-path: polygon(20% 0, 80% 0, 80% 34%, 54% 34%, 54% 75%, 90% 83%, 100% 100%, 0 100%, 10% 83%, 46% 75%, 46% 34%, 20% 34%);
	}
	.menu__item:where(.menu--layout-cabinet *)::after {
		content: '';
		position: absolute;
		inset-block-start: calc(100% + var(--card-foot));
		inset-inline: -100vw;
		block-size: 6px;
		background-color: var(--card-shelf);
	}
	/* The name at the head of the card and the price at its foot, whatever is written between them. */
	.menu__line:where(.menu--layout-cabinet *) {
		display: contents;
	}
	.menu__name:where(.menu--layout-cabinet *) {
		display: block;
		line-height: 1.12;
		text-wrap: balance;
		overflow-wrap: anywhere;
	}
	.menu__name:where(.menu--layout-cabinet *)::after {
		content: none;
	}
	.menu__badges:where(.menu--layout-cabinet *) {
		order: 1;
		justify-content: center;
		margin-block-start: var(--so-space-xs);
		font-size: calc(var(--so-text-body-size) * var(--card-words) * 0.96);
	}
	.menu__description:where(.menu--layout-cabinet *) {
		margin: var(--so-space-xs) auto 0;
		font-size: calc(var(--so-text-body-size) * var(--card-words));
		line-height: 1.3;
		text-wrap: balance;
	}
	.menu__price:where(.menu--layout-cabinet *) {
		order: 2;
		padding-block-start: var(--so-space-sm);
		font-family: var(--so-text-display-family);
		font-size: clamp(var(--so-text-small-size), 154cqi / var(--menu-price-length, 3), min(var(--so-text-h1-size), 27cqi));
		line-height: 1;
		font-weight: var(--so-text-display-weight);
		letter-spacing: var(--so-text-display-tracking);
		text-align: center;
	}
	.menu__price:where(.menu--layout-cabinet .menu__line:not(.menu__line--worded) *) {
		margin-block-start: auto;
	}
	.menu__price:where(.menu--layout-cabinet .menu__line--worded *) {
		font-size: var(--menu-dish-size);
		line-height: 1.1;
	}
	:where(.menu--layout-cabinet) .menu__note {
		margin-inline: auto;
		text-align: center;
	}
	:where(.menu--layout-cabinet) .menu__routes {
		justify-content: center;
	}

	/*
	 * The suite: every category a menu card of its own, on its own stock: paper, the service colour, the opening's. The
	 * cards lie on the section's ground one after another on a phone and side by side, each at its own height, from 1024.
	 */
	:where(.menu--layout-suite) .menu__columns {
		inline-size: 100%;
		max-inline-size: 34rem;
	}
	:where(.menu--layout-suite) .menu__column {
		gap: var(--so-space-lg);
	}
	.menu__group:where(.menu--layout-suite *) {
		--menu-quiet: color-mix(in srgb, currentColor 84%, transparent);
		--menu-mark: currentColor;
		padding: var(--so-space-2xl) var(--so-space-lg);
		background-color: var(--so-color-surface);
		color: var(--so-color-text);
		scroll-margin-block-start: calc(var(--so-header-offset, 4.5rem) + var(--so-space-md));
	}
	.menu__group:where(.menu--layout-suite *):where(:nth-child(3n + 2)) {
		background-color: var(--so-color-service, var(--so-color-brand));
		color: var(--so-color-on-service, var(--so-color-on-brand));
	}
	.menu__group:where(.menu--layout-suite *):where(:nth-child(3n)) {
		background-color: var(--so-color-inverse);
		color: var(--so-color-on-inverse);
	}
	.menu__category:where(.menu--layout-suite *) {
		flex-direction: column;
		align-items: center;
		gap: var(--so-space-lg);
		margin-block-end: var(--so-space-lg);
		font-family: var(--so-text-h1-family);
		font-size: var(--so-text-h1-size);
		line-height: var(--so-text-h1-line-height);
		font-weight: var(--so-text-h1-weight);
		letter-spacing: var(--so-text-h1-tracking);
	}
	.menu__category:where(.menu--layout-suite *)::before {
		content: none;
	}
	.menu__category:where(.menu--layout-suite *)::after {
		flex: none;
		inline-size: 1px;
		min-inline-size: 0;
		block-size: var(--so-space-2xl);
		margin: 0;
		border-block-start: 0;
		background-color: currentColor;
	}
	.menu__item:where(.menu--layout-suite *) {
		padding-block: var(--so-space-sm);
	}
	.menu__name:where(.menu--layout-suite *) {
		display: block;
		text-wrap: balance;
	}
	.menu__price:where(.menu--layout-suite *) {
		display: block;
		margin-inline: 0;
	}
	.menu__item:where(.menu--layout-suite *)::before {
		content: none;
	}
	@container menu-width (min-width: 64rem) {
		:where(.menu--layout-suite) .menu__nav {
			display: none;
		}
		:where(.menu--layout-suite) .menu__columns {
			max-inline-size: none;
		}
		:where(.menu--layout-suite) .menu__column {
			grid-template-columns: repeat(auto-fit, minmax(min(100%, 17rem), 1fr));
			align-items: start;
		}
		/* Names of one line and of two end on the same rule. */
		.menu__category:where(.menu--layout-suite *) {
			justify-content: flex-end;
			min-block-size: calc(2lh + var(--so-space-lg) + var(--so-space-2xl));
			font-size: var(--so-text-h2-size);
		}
		.menu__group:where(.menu--layout-suite *):where(:nth-child(3n + 2)) {
			margin-block-start: var(--so-space-3xl);
		}
	}

	/*
	 * The board: the boards at a truck's hatch, read from a queue. A dark bar names each, heavy lines part its items, and
	 * the prices run down the end of it in one solid column. On a phone the boards run to the window's edges.
	 */
	:where(.menu--layout-board) .menu__columns {
		max-inline-size: none;
	}
	:where(.menu--layout-board) .menu__column {
		display: flex;
		flex-wrap: wrap;
		gap: var(--so-space-lg);
	}
	.menu__group:where(.menu--layout-board *) {
		flex: 1 1 min(100%, 19rem);
		min-inline-size: 0;
		--board-ink: var(--so-color-text);
		--board-price: calc(var(--menu-board-price-width) * 0.25rem);
		display: flex;
		flex-direction: column;
		border: 3px solid var(--board-ink);
		background-color: var(--so-color-surface);
		color: var(--so-color-text);
	}
	.menu__category:where(.menu--layout-board *) {
		margin: 0;
		padding: var(--so-space-sm) var(--so-space-md) calc(var(--so-space-sm) + 3px);
		background-color: var(--board-ink);
		color: var(--so-color-background);
	}
	.menu__category:where(.menu--layout-board *)::after {
		content: none;
	}
	.menu__items:where(.menu--layout-board *) {
		display: flex;
		flex: 1;
		flex-direction: column;
	}
	/* Keep the price in the row's flow. A long price, even on a dish with no description,
	   then makes the whole row taller and the rule always falls below it. */
	.menu__item:where(.menu--layout-board *) {
		display: grid;
		flex: 1 0 auto;
		grid-template-columns: minmax(0, 1fr);
		grid-template-rows: minmax(var(--so-space-sm), 1fr) repeat(3, auto) minmax(var(--so-space-sm), 1fr);
		min-block-size: 5rem;
		padding: 0;
		--menu-mark: var(--so-color-brand);
		--board-start: var(--so-space-md);
	}
	.menu__item:where(.menu--layout-board *):where(:has(.menu__price:not(.menu__price--detail))) {
		grid-template-columns: minmax(0, 1fr) min(42%, var(--board-price));
	}
	.menu__item:where(.menu--layout-board *):where(:not(:first-child)) {
		border-block-start: 3px solid var(--board-ink);
	}
	.menu__line:where(.menu--layout-board *) {
		display: contents;
	}
	.menu__name:where(.menu--layout-board *),
	.menu__badges:where(.menu--layout-board *),
	.menu__description:where(.menu--layout-board *) {
		grid-column: 1;
		margin-inline: var(--board-start) var(--so-space-md);
	}
	.menu__badges:where(.menu--layout-board *) {
		grid-row: 3;
	}
	.menu__description:where(.menu--layout-board *) {
		grid-row: 4;
	}
	.menu__name:where(.menu--layout-board *) {
		grid-row: 2;
		display: block;
		line-height: 1.1;
		text-wrap: balance;
	}
	.menu__name:where(.menu--layout-board *)::after {
		content: none;
	}
	.menu__price:where(.menu--layout-board *) {
		grid-column: 2;
		grid-row: 1 / -1;
		display: grid;
		place-items: center;
		min-inline-size: 0;
		margin: 0;
		padding: var(--so-space-sm) var(--so-space-2xs);
		border-inline-start: 3px solid var(--board-ink);
		background-color: var(--so-color-service, var(--so-color-brand));
		color: var(--so-color-on-service, var(--so-color-on-brand));
		font-family: var(--so-text-display-family);
		font-size: max(var(--so-text-small-size), min(var(--menu-dish-size) * 1.6, var(--board-price) / (var(--menu-price-length, 3) * 0.68)));
		line-height: 1;
		overflow-wrap: anywhere;
		font-weight: var(--so-text-display-weight);
		letter-spacing: var(--so-text-display-tracking);
		text-align: center;
	}
	.menu__price:where(.menu--layout-board .menu__line--worded *) {
		font-size: var(--so-text-body-size);
		line-height: 1.1;
		letter-spacing: normal;
		white-space: normal;
	}
	.menu__price--detail:where(.menu--layout-board *) {
		grid-column: 1;
		grid-row: 6;
		margin-block: 0;
		border-inline-start: 0;
		border-block-start: 3px solid var(--board-ink);
		padding-inline: var(--board-start) var(--so-space-md);
		font-weight: var(--so-text-button-weight);
		line-height: var(--so-text-body-line-height);
	}
	@container menu-width (width < 48rem) {
		:where(.menu--layout-board) .menu__columns {
			margin-inline: calc(var(--so-container-gutter) * -1);
		}
		.menu__group:where(.menu--layout-board *) {
			border-inline: 0;
		}
		:where(.menu--layout-board) .menu__column {
			gap: 0;
		}
		.menu__item:where(.menu--layout-board *) {
			--board-start: var(--so-container-gutter);
		}
		.menu__category:where(.menu--layout-board *) {
			padding-inline-start: var(--so-container-gutter);
		}
		/* Held in one hand in a queue: the words a size up, and in the board's own ink. */
		.menu__name:where(.menu--layout-board *) {
			font-size: calc(var(--menu-dish-size) * 1.06);
		}
		:where(.menu--layout-board) .menu__description,
		:where(.menu--layout-board) .menu__badges {
			font-size: var(--so-text-lead-size);
			line-height: 1.3;
			color: inherit;
		}
	}

	/* With no heading of its own the menu belongs to the opening above it, so it starts closer to it. */
	.menu:where(:not(:has(.menu__intro)):not(.menu--layout-spread, .menu--layout-suite)) {
		padding-block-start: var(--so-space-2xl);
	}
	/* On a phone the board hangs straight from the opening, edge to edge with it. */
	@media (width < 48rem) {
		.menu--layout-board:where(:not(:has(.menu__intro, .menu__nav))) {
			padding-block-start: 0;
		}
	}

	/* Printed, the menu is a sheet to read at the table. The course links only move about the screen, so they are left
	   out. A menu set in two columns on screen prints in two, whatever the paper's width: its courses become one
	   stream that fills the first column of a page and then the second before turning over, so a long menu still reads
	   in order and takes fewer sheets. Paper too narrow for two columns of a dish and its price (a column under 15rem)
	   keeps one. No dish is cut from its price, and no course name is left at the foot of a column. The folio's fold is
	   a rule between the columns. */
	@media print {
		.menu__nav {
			display: none;
		}
		.menu__columns:where(.menu__columns--two) {
			display: block;
			max-inline-size: none;
			columns: 2 15rem;
			column-gap: var(--so-space-2xl);
		}
		:where(.menu__columns--two) .menu__page,
		:where(.menu__columns--two) .menu__column {
			display: contents;
		}
		:where(.menu__columns--two) .menu__group {
			margin-block-end: var(--menu-gap);
		}
		:where(.menu__page--second) .menu__group:where(:last-child) {
			margin-block-end: 0;
		}
		.menu__page--second:where(.menu--layout-folio *)::before {
			content: none;
		}
		:where(.menu--layout-folio) .menu__columns:where(.menu__columns--two) {
			column-gap: calc(2 * var(--folio-pad));
			column-rule: 1px solid var(--menu-rule);
		}
		/* A column is a phone's width, so a price in words goes under its dish's name, as it does on a phone. */
		.menu__line--priced:where(:is(.menu--layout-default, .menu--layout-columns) :is(.menu__columns--two, .menu__items--flow) :is(.menu__line--worded, .menu__line--long)) {
			grid-template-columns: minmax(0, 1fr);
		}
		:where(:is(.menu--layout-default, .menu--layout-columns) :is(.menu__columns--two, .menu__items--flow) :is(.menu__line--worded, .menu__line--long)) .menu__name::after {
			content: none;
		}
		:where(:is(.menu--layout-default, .menu--layout-columns) :is(.menu__columns--two, .menu__items--flow) :is(.menu__line--worded, .menu__line--long)) .menu__price {
			grid-row: auto;
			grid-column: 1;
			margin-block-start: var(--so-space-2xs);
			text-align: start;
			font-family: var(--so-text-body-family);
			font-size: var(--so-text-body-size);
			line-height: var(--so-text-body-line-height);
		}
		:where(.menu--layout-default, .menu--layout-columns) .menu__items--flow {
			columns: 2 15rem;
			column-gap: var(--so-space-2xl);
		}
		.menu__category {
			break-after: avoid;
			break-inside: avoid;
		}
	}
</style>
