<script>
	/**
	 * Audience routes: one to seven ways in for different visitors, drawn as one ruled panel. Each route is a label for
	 * who it is for, a title, optional practical lines (when it runs, how to join, in tabular figures so routes
	 * compare at a glance), one sentence and an arrow, and the whole route is its link (a route with no link still
	 * shows, as text). Wide screens set the routes side by side in the panel; a phone, and the Rows layout at any width,
	 * stack them as ruled rows in a clear order with the sentence kept.
	 *
	 * The Week layout is a timetable of regular routes (a weekly gathering, the groups that meet midweek): each row
	 * leads with its day and time on a rail down the start edge, so the week reads down one column, then who it is for,
	 * the title, the sentence and how to join. On a phone the day and time are the row's first line.
	 *
	 * The Pictures layout is for a few things to do: each route is a tall photograph over a foot of its own colour, with
	 * the title as large as the page's heading, the routes joined edge to edge. On a phone each is a row, its picture
	 * beside its words.
	 *
	 * Things to pick up draws each route as what a visitor would take hold of (a cup, a chair, a tea towel, a pencil), large
	 * and straight on the section's ground with no panel round it: two across on a phone, four on a desktop.
	 */
	import { has } from '../runtime/util.js';
	import SoImage from '../runtime/Image.svelte';
	import SoLink from '../runtime/Link.svelte';

	let {
		eyebrow = '',
		heading = 'Find your way in',
		headingLevel = 'h2',
		lead = 'Visit the hall, lend a hand at a session or help pay for the next one.',
		missingPicture = 'text',
		pairRoutes = false,
		items = [],
		variant_tone = 'default',
		variant_layout = 'panel',
		so_text,
		so_editing,
		so_oi,
		so_o = undefined,
		so_id = undefined,
		so_appear = undefined,
		so_stagger = undefined,
		class: className = ''
	} = $props();

	/**
	 * Each route's title sits one level below the section's heading (Heading 6 at most), so the outline skips none; with
	 * no heading shown, the titles take the heading's own level.
	 */
	const hasIntro = $derived(has(eyebrow) || has(heading) || has(lead));
	const itemHeading = $derived(has(heading) ? `h${Math.min(Number(/^h([1-6])$/.exec(headingLevel)?.[1] ?? 2) + 1, 6)}` : headingLevel);
	// Blank entries must not take a grid cell or turn an empty arrow into a link.
	const visible = (item) => has(item.audience) || has(item.title) || has(item.day) || has(item.schedule) ||
		has(item.joining) || has(item.description) || (has(item.link) && has(item.linkLabel));
	const routes = $derived((items ?? []).filter(visible));
	const pairs = $derived(pairRoutes && variant_layout !== 'week' && variant_layout !== 'rows');
	const count = $derived(Math.min(routes.length, pairs ? 2 : 4));
	const timed = $derived(routes.some((item) => has(item.day) || has(item.schedule)));
	const labelled = $derived(routes.some((item) => has(item.audience)));
	/** Use two rows of three for a full set of six. */
	const threes = $derived(!pairs && routes.length === 6);
	/** Five routes as three over two when there is room, seven as four over three, so no route has a row alone. */
	const balanced = $derived(pairs ? 'routes__list--paired' : routes.length === 5 ? 'routes__list--five' : routes.length === 7 ? 'routes__list--seven' : false);
	/** The Week layout reads the day and time first, on the rail; the others read them under the title. */
	const week = $derived(variant_layout === 'week');
	/** The picture belongs to the Pictures layout; the others are words alone. */
	const pictures = $derived(variant_layout === 'pictures');
	const things = $derived(variant_layout === 'things');
	/** A section with nothing in it is left off the published page; the editor still shows it, to be filled. */
	const shown = $derived(hasIntro || routes.length || !!so_editing);
	const CLOCK_RANGE = /(?<![\p{N}:])(\p{Nd}{1,2}:\p{Nd}{2}[ \t\u00a0\u202f]*[–—-][ \t\u00a0\u202f]*\p{Nd}{1,2}:\p{Nd}{2})(?![\p{N}:])/u;
</script>

{#snippet time(copy)}
	{#if CLOCK_RANGE.test(copy)}
		{#each String(copy).split(CLOCK_RANGE) as run, i (i)}{#if i % 2}<bdo dir="ltr">{run}</bdo>{:else}{run}{/if}{/each}
	{:else}
		{copy}
	{/if}
{/snippet}

{#snippet thing(drawing)}
	<svg class="routes__thing" viewBox="0 0 200 200" aria-hidden="true" focusable="false">
		{#if drawing === 'chair'}
			<path class="routes__stroke routes__stroke--thick" d="M62 78v34M138 78v34M50 128l-12 66M150 128l12 66M78 130l-6 46M122 130l6 46" />
			<rect class="routes__fill--brand routes__stroke" x="44" y="12" width="112" height="72" rx="18" />
			<path class="routes__fill--brand routes__stroke" d="M52 104h96l16 26H36Z" />
		{:else if drawing === 'towel'}
			<path class="routes__fill--paper routes__stroke" d="M46 36h108v150H46Z" />
			<path class="routes__fill--brand" d="M49 138h102v12H49ZM49 158h102v12H49Z" />
			<path class="routes__fill--paper routes__stroke" d="M34 36h96v96H34Z" />
			<path class="routes__fill--brand" d="M37 90h90v12H37ZM37 110h90v8H37Z" />
			<path class="routes__stroke routes__stroke--thick" d="M10 34h180M10 18v32M190 18v32" />
		{:else if drawing === 'pencil'}
			<path class="routes__fill--paper routes__stroke" d="M24 34l112-18 24 150-112 18Z" />
			<path class="routes__stroke" d="M50 62l68-11M55 90l68-11M60 118l40-6" />
			<path class="routes__fill--brand routes__stroke" d="M176 46l18 18-78 78-28 10 10-28Z" />
			<path class="routes__stroke" d="M98 124l18 18M162 60l18 18" />
		{:else}
			<path class="routes__stroke" d="M70 48c-12-14 12-22 0-38M98 48c-12-14 12-22 0-38M126 48c-12-14 12-22 0-38" />
			<path class="routes__stroke routes__stroke--handle" d="M148 88h14a24 24 0 0 1 0 60h-18" />
			<path class="routes__fill--paper routes__stroke" d="M40 66h116v84a36 36 0 0 1-36 36H76a36 36 0 0 1-36-36Z" />
			<path class="routes__fill--brand" d="M43 104h110v28H43Z" />
		{/if}
	</svg>
{/snippet}

{#if shown}
<section
	class={['routes', 'so-section', `routes--tone-${variant_tone}`, `routes--layout-${variant_layout}`, so_o?.root, className]}
	id={so_id} data-appear={so_appear} data-appear-stagger={so_stagger}
>
	<div class={['routes__inner', so_o?.container]}>
		{#if hasIntro}
			<div class={['routes__intro-column', so_o?.introColumn]}>
				<div class={['routes__intro', so_o?.intro]}>
					{#if has(eyebrow)}<p data-so-text={so_text?.('eyebrow')} class={['routes__eyebrow', so_o?.eyebrow]}>{eyebrow}</p>{/if}
					{#if has(heading)}
						<svelte:element this={headingLevel} data-so-text={so_text?.('heading')} class={['routes__heading', so_o?.heading]}>{heading}</svelte:element>
					{/if}
					{#if has(lead)}<p data-so-text={so_text?.('lead')} class={['routes__lead', so_o?.lead]}>{lead}</p>{/if}
				</div>
			</div>
		{/if}
		{#if routes.length}
			<ul role="list" class={['routes__list', `routes__list--count-${count}`, threes && 'routes__list--threes', !timed && 'routes__list--untimed', !labelled && 'routes__list--no-audience', balanced, so_o?.list, variant_layout === 'things' && so_o?.thingsList]}>
				{#each items as item (item.id)}
					{#if visible(item)}
						{@const drawing = things || (pictures && !item.image?.src && missingPicture === 'drawing')}
						<li class={['routes__item', pictures && !drawing && !item.image?.src && 'routes__item--words', !has(item.title) && 'routes__item--untitled', has(item.link) && 'routes__item--linked', has(item.link) && has(item.linkLabel) && 'routes__item--labelled']}>
							<SoLink card="div" link={item.link} class={['routes__route', so_o?.route, so_oi?.[item.id]?.route]}>
								{#if pictures && item.image?.src}
									<div class={['routes__figure', so_o?.routeFrame, so_oi?.[item.id]?.routeFrame]}><SoImage image={item.image} sizes="(min-width: 768px) 34vw, 110vw" fallbackAlt="" class={['routes__image', so_o?.routeImage, so_oi?.[item.id]?.routeImage]} /></div>
								{/if}
								{#if drawing}
									<div class={['routes__object', so_o?.routeFrame, so_oi?.[item.id]?.routeFrame]}>{@render thing(item.drawing)}</div>
								{/if}
								<div class="routes__text">
									{#if has(item.audience)}<p data-so-text={so_text?.('items.audience', item.id)} class={['routes__audience', so_o?.routeAudience, so_oi?.[item.id]?.routeAudience]}>{item.audience}</p>{/if}
									{#if has(item.title)}<svelte:element this={itemHeading} data-so-text={so_text?.('items.title', item.id)} class={['routes__title', so_o?.routeTitle, so_oi?.[item.id]?.routeTitle]}>{item.title}</svelte:element>{/if}
									{#if has(item.day) || has(item.schedule) || has(item.joining)}
										<p class={['routes__facts', so_o?.routeFacts, so_oi?.[item.id]?.routeFacts]}>
											{#if has(item.day) || has(item.schedule)}
												<!-- The day and its time. In the Week layout it is the rail the row is read by, shown first. -->
												<span class={['routes__schedule', so_o?.routeWhen, so_oi?.[item.id]?.routeWhen]}>
													{#if has(item.day)}<span data-so-text={so_text?.('items.day', item.id)} class="routes__day">{item.day}</span>{/if}{#if has(item.day) && has(item.schedule)}<span class={['routes__comma', (week || pictures) && 'so-visually-hidden']}>,{' '}</span>{/if}{#if has(item.schedule)}<span data-so-text={so_text?.('items.schedule', item.id)} class="routes__time">{@render time(item.schedule)}</span>{/if}
												</span>
											{/if}
											{#if has(item.joining)}<span data-so-text={so_text?.('items.joining', item.id)} class="routes__joining">{item.joining}</span>{/if}
										</p>
									{/if}
									{#if has(item.description)}<div class="routes__description"><p data-so-text={so_text?.('items.description', item.id)} class={['routes__sentence', so_o?.routeText, so_oi?.[item.id]?.routeText]}>{item.description}</p></div>{/if}
								</div>
								<!-- The action is a cue to the route's link: with nowhere to go, neither its words nor its arrow show. -->
								{#if has(item.link)}
									<div class="routes__go">
										{#if has(item.linkLabel)}<span data-so-text={so_text?.('items.linkLabel', item.id)} class={['routes__action', so_o?.routeAction, so_oi?.[item.id]?.routeAction]}>{item.linkLabel}</span>{/if}
										<span class="routes__arrow" aria-hidden="true"></span>
									</div>
								{/if}
							</SoLink>
						</li>
					{/if}
				{/each}
			</ul>
		{/if}
	</div>
</section>
{/if}

<style>
	/* The band: its own ground, from the core tokens. */
	.routes {
		/* The layouts follow the section's own width, inside its gutters, so a narrow column on a wide screen reads as a
		   phone does. The full width keeps it from collapsing where its neighbours sit in a row. */
		container-type: inline-size;
		width: 100%;
		align-content: center;
		overflow-wrap: anywhere;
		/* The panel's lines and cells: opaque on every tone, since the lines are the gaps between the cells. */
		--routes-cell: var(--so-color-surface);
		--routes-rule: var(--so-color-border);
		--routes-cell-hover: color-mix(in srgb, var(--so-color-brand) 7%, var(--so-color-surface));
		--routes-label: var(--so-surface-ink, var(--so-color-brand));
		padding-block: var(--so-space-section);
		padding-inline: var(--so-container-gutter);
		background-color: var(--so-color-background);
		color: var(--so-color-text);
	}
	.routes:where(.routes--tone-muted) {
		background-color: var(--so-color-surface-alt);
	}
	.routes:where(.routes--tone-inverse) {
		background-color: var(--so-color-inverse);
		color: var(--so-color-on-inverse);
		--routes-cell: color-mix(in srgb, var(--so-color-on-inverse) 5%, var(--so-color-inverse));
		--routes-rule: color-mix(in srgb, var(--so-color-on-inverse) 20%, var(--so-color-inverse));
		--routes-cell-hover: color-mix(in srgb, var(--so-color-on-inverse) 10%, var(--so-color-inverse));
		--routes-label: var(--so-color-accent);
	}

	/* The Container's split: how many of twelve columns the introduction takes beside the rows or the week. */
	.routes__inner {
		--routes-intro-share: 4;
		display: flex;
		flex-direction: column;
		gap: var(--so-space-xl);
		max-width: var(--so-container-content);
		margin-inline: auto;
	}

	.routes__intro-column {
		min-width: 0;
	}
	/* The eyebrow close over the heading, the lead a step further, as the theme's other section intros. */
	.routes__intro {
		display: flex;
		flex-direction: column;
		gap: var(--so-space-xs);
		max-width: 44em;
	}
	.routes__eyebrow {
		font-family: var(--so-text-eyebrow-family);
		font-size: var(--so-text-eyebrow-size);
		line-height: var(--so-text-eyebrow-line-height);
		font-weight: var(--so-text-eyebrow-weight);
		letter-spacing: var(--so-text-eyebrow-tracking);
		text-transform: var(--so-text-eyebrow-transform);
		color: var(--routes-label);
	}
	.routes__heading {
		font-family: var(--so-text-h2-family);
		font-size: var(--so-text-h2-size);
		line-height: var(--so-text-h2-line-height);
		font-weight: var(--so-text-h2-weight);
		letter-spacing: var(--so-text-h2-tracking);
		text-transform: var(--so-text-h2-transform);
		overflow-wrap: anywhere;
		max-width: 22em;
	}
	.routes__lead:where(:not(:first-child)) {
		margin-block-start: var(--so-space-xs);
	}
	.routes__lead {
		font-family: var(--so-text-lead-family);
		font-size: var(--so-text-lead-size);
		line-height: var(--so-text-lead-line-height);
		letter-spacing: var(--so-text-lead-tracking);
		color: var(--so-color-muted);
		max-width: 34em;
	}
	:where(.routes--tone-inverse) .routes__lead {
		color: var(--so-color-on-inverse);
	}

	/* The panel: hairline-ruled, the rules being the 1px between the cells. */
	.routes__list {
		--routes-phone-picture: 40;
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 1px;
		background: var(--routes-rule);
		border: 1px solid var(--routes-rule);
		border-radius: var(--so-radius-board, var(--so-radius-lg));
		overflow: hidden;
	}
	.routes__item {
		display: flex;
		background: var(--routes-cell);
	}
	/* Beside each other, unless the Rows layout stacks them: two or four routes make two columns from 700px, three wait
	   for 820px to sit in a row, and four take a row of their own from 1096px (screens of about 768, 900 and 1200px). */
	@container (min-width: 700px) {
		:where(.routes--layout-panel) .routes__list--count-2 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
		:where(.routes--layout-panel) .routes__list--count-4 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
	}
	@container (min-width: 820px) {
		:where(.routes--layout-panel) .routes__list--count-3 { grid-template-columns: repeat(3, minmax(0, 1fr)); }
	}
	@container (min-width: 1096px) {
		:where(.routes--layout-panel) .routes__list--count-4 { grid-template-columns: repeat(4, minmax(0, 1fr)); }
		:where(.routes--layout-panel) .routes__list--threes { grid-template-columns: repeat(3, minmax(0, 1fr)); }
	}
	/* More than four routes: a last row that would leave a cell in the rule's colour is closed by its last route. */
	@container (min-width: 700px) and (max-width: 1095.98px) {
		:where(.routes--layout-panel .routes__list--count-4) .routes__item:where(:last-child:nth-child(odd)) { grid-column: 1 / -1; }
	}
	@container (min-width: 1096px) {
		:where(.routes--layout-panel .routes__list--count-4:not(.routes__list--threes)) .routes__item:where(:last-child:nth-child(4n + 1)) { grid-column: 1 / -1; }
		:where(.routes--layout-panel .routes__list--count-4:not(.routes__list--threes)) .routes__item:where(:last-child:nth-child(4n + 2), :nth-last-child(2):nth-child(4n + 1)) { grid-column: span 2; }
		:where(.routes--layout-panel .routes__list--count-4:not(.routes__list--threes)) .routes__item:where(:last-child:nth-child(4n + 3)) { grid-column: span 2; }
	}
	/* Five routes: three over two, on six tracks, from 820px. */
	@container (min-width: 820px) {
		:where(.routes--layout-panel) .routes__list--five { grid-template-columns: repeat(6, minmax(0, 1fr)); }
		:where(.routes--layout-panel .routes__list--five) .routes__item { grid-column: span 2; }
		:where(.routes--layout-panel .routes__list--five) .routes__item:where(:nth-child(n + 4)) { grid-column: span 3; }
	}
	/* Seven routes: four over three, on twelve tracks, from 1096px. */
	@container (min-width: 1096px) {
		:where(.routes--layout-panel) .routes__list--seven { grid-template-columns: repeat(12, minmax(0, 1fr)); }
		:where(.routes--layout-panel .routes__list--seven) .routes__item { grid-column: span 3; }
		:where(.routes--layout-panel .routes__list--seven) .routes__item:where(:nth-child(n + 5)) { grid-column: span 4; }
	}

	/* A route: its text, then its action and arrow. On a phone and in rows the arrow sits at the end of the row. */
	:where(.routes__item) :global(.routes__route) {
		display: grid;
		grid-template-columns: minmax(0, 1fr) auto;
		column-gap: var(--so-space-md);
		align-items: center;
		flex: 1;
		min-width: 0;
		min-height: 44px;
		padding: var(--so-space-lg);
		color: inherit;
		text-decoration: none;
		transition: background-color 160ms cubic-bezier(0.2, 0, 0, 1);
	}
	/* With a label the action and arrow take a row of their own, so the text keeps the whole width. */
	:where(.routes__item--labelled) :global(.routes__route) {
		grid-template-columns: minmax(0, 1fr);
	}
	:where(.routes__item--labelled) .routes__go {
		grid-column: 1 / -1;
		margin-block-start: var(--so-space-md);
	}
	.routes__text {
		display: flex;
		flex-direction: column;
		gap: var(--so-space-xs);
		min-width: 0;
	}
	.routes__audience {
		font-family: var(--so-text-eyebrow-family);
		font-size: var(--so-text-eyebrow-size);
		line-height: var(--so-text-eyebrow-line-height);
		font-weight: var(--so-text-eyebrow-weight);
		letter-spacing: var(--so-text-eyebrow-tracking);
		text-transform: var(--so-text-eyebrow-transform);
		color: var(--routes-label);
	}
	.routes__title {
		font-family: var(--so-text-h3-family);
		font-size: var(--so-text-h3-size);
		line-height: var(--so-text-h3-line-height);
		font-weight: var(--so-text-h3-weight);
		letter-spacing: var(--so-text-h3-tracking);
		text-transform: var(--so-text-h3-transform);
	}
	.routes__sentence {
		font-size: var(--so-text-body-size);
		line-height: var(--so-text-body-line-height);
		color: var(--so-color-muted);
		max-width: 30em;
	}
	:where(.routes--tone-inverse) .routes__sentence {
		color: var(--so-color-on-inverse);
	}
	/* The practical line: when it runs over how to join, close under the title, set as data (tabular figures). */
	.routes__facts {
		display: flex;
		flex-direction: column;
		margin-block-end: var(--so-space-xs);
		font-family: var(--so-text-small-family);
		font-size: var(--so-text-small-size);
		line-height: var(--so-text-small-line-height);
		letter-spacing: var(--so-text-small-tracking);
		font-variant-numeric: tabular-nums;
	}
	.routes__schedule {
		font-weight: var(--so-text-eyebrow-weight);
	}
	.routes__joining {
		color: var(--so-color-muted);
	}
	:where(.routes--tone-inverse) .routes__joining {
		color: var(--so-color-on-inverse);
	}

	.routes__go {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: var(--so-space-md);
		font-family: var(--so-text-button-family);
		font-size: var(--so-text-button-size);
		line-height: var(--so-text-button-line-height);
		font-weight: var(--so-text-eyebrow-weight);
		color: var(--so-surface-ink, var(--so-color-brand));
	}
	.routes__arrow {
		display: inline-block;
		margin-inline-start: auto;
		font-size: var(--so-text-lead-size);
		line-height: 1;
	}
	.routes__arrow::before {
		content: '→';
		content: '→' / '';
	}
	/* Right to left, the arrow points the way the text runs. */
	.routes__arrow:where(:dir(rtl))::before {
		content: '←';
		content: '←' / '';
	}

	/* Below the wide layouts a labelled action keeps its arrow on its last word, as the theme's text buttons do: laid
	   out inline, a label that wraps carries the arrow with it rather than leaving it at the far end of the card. */
	@container (max-width: 819.98px) {
		:where(.routes__item--labelled) .routes__go {
			display: block;
		}
		:where(.routes__item--labelled) .routes__arrow {
			margin-inline-start: var(--so-space-xs);
			vertical-align: -0.05em;
		}
	}

	/* Hover and focus belong to the routes that are links. */
	@media (hover: hover) {
		:where(.routes__item--linked:hover) :global(.routes__route) {
			background-color: var(--routes-cell-hover);
		}
		:where(.routes__item--linked:hover) .routes__title {
			text-decoration: underline;
			text-decoration-thickness: 1px;
			text-underline-offset: 0.2em;
		}
	}
	/* The ring sits inside the cell, where the panel's clipping cannot cut it. */
	:where(.routes__item) :global(.routes__route:where(:focus-visible)) {
		outline-color: currentColor;
		outline-offset: -4px;
		border-radius: 0;
	}

	/*
	 * On wide screens the routes read as columns, each its own text from the top (who it is for, title, times, sentence),
	 * so a sentence follows its own title however long a neighbour's runs. The action and arrow rest at the foot of each.
	 * Two or four routes are columns from 700px, three from 820px.
	 */
	@container (min-width: 700px) {
		:where(.routes--layout-panel :is(.routes__list--count-2, .routes__list--count-4) .routes__item) :global(.routes__route) {
			display: flex;
			flex-direction: column;
			align-items: stretch;
			padding: var(--so-space-xl) var(--so-space-lg);
		}
		.routes__text:where(.routes--layout-panel :is(.routes__list--count-2, .routes__list--count-4) *) {
			flex: 1 0 auto;
		}
		/* As in the columns from 820px: the action at the column's start, its arrow at the trailing edge. */
		:where(.routes--layout-panel :is(.routes__list--count-2, .routes__list--count-4)) .routes__go {
			display: flex;
			margin-block-start: var(--so-space-xl);
		}
		:where(.routes--layout-panel :is(.routes__list--count-2, .routes__list--count-4)) .routes__arrow {
			margin-inline-start: auto;
		}
	}
	@container (min-width: 820px) {
		:where(.routes--layout-panel .routes__item) :global(.routes__route) {
			display: flex;
			flex-direction: column;
			align-items: stretch;
			padding: var(--so-space-xl) var(--so-space-lg);
		}
		.routes__text:where(.routes--layout-panel *) {
			flex: 1 0 auto;
		}
		:where(.routes--layout-panel) .routes__go {
			margin-block-start: var(--so-space-xl);
		}
	}

	/* From 1096px the columns have room for the full inline padding again. */
	@container (min-width: 1096px) {
		:where(.routes--layout-panel .routes__item) :global(.routes__route) {
			padding-inline: var(--so-space-xl);
		}
	}

	/*
	 * A tablet: three routes in the panel, and the Rows layout, read as rows the width of the panel rather than stacked
	 * cards. Who it is for, the title and the sentence fill the row, the action and arrow at its end on the title's
	 * baseline (as the Rows layout reads from 820px), a long label wrapping there with the arrow kept beside it. From
	 * 820px three routes sit side by side and rows take their label column.
	 */
	@container (min-width: 700px) and (max-width: 819.98px) {
		:where(.routes--layout-rows .routes__item, .routes--layout-panel .routes__list--count-3 .routes__item) :global(.routes__route) {
			grid-template-columns: minmax(0, 1fr) auto;
			align-items: baseline;
			align-content: start;
			column-gap: var(--so-space-xl);
			row-gap: 0;
			padding: var(--so-space-lg) var(--so-space-xl);
		}
		:where(.routes--layout-rows, .routes--layout-panel .routes__list--count-3) .routes__text {
			display: contents;
		}
		/* Fixed rows, so a route with no label for who it is for still lines its action up with the title. */
		:where(.routes--layout-rows, .routes--layout-panel .routes__list--count-3) .routes__audience {
			grid-column: 1;
			grid-row: 1;
			margin-block-end: var(--so-space-xs);
		}
		:where(.routes--layout-rows, .routes--layout-panel .routes__list--count-3) .routes__title {
			grid-column: 1;
			grid-row: 2;
		}
		:where(.routes--layout-rows, .routes--layout-panel .routes__list--count-3) .routes__facts {
			grid-column: 1;
			grid-row: 3;
			margin-block-start: var(--so-space-xs);
		}
		:where(.routes--layout-rows, .routes--layout-panel .routes__list--count-3) .routes__description {
			grid-column: 1;
			grid-row: 4;
			margin-block-start: var(--so-space-xs);
		}
		:where(.routes--layout-rows, .routes--layout-panel .routes__list--count-3) .routes__go {
			display: flex;
			gap: 0;
			grid-column: 2;
			grid-row: 2 / span 3;
			max-width: 14rem;
			margin-block-start: 0;
		}
	}

	/*
	 * The Rows layout, wide: the label in a narrow column beside the title and sentence, the action at the end of the
	 * row. The label, the title and the action share the title's first baseline, so each row reads along one line. The
	 * action's column is as wide as its words up to 14rem, where a long label wraps rather than squeezing the copy.
	 */
	@container (min-width: 820px) {
		:where(.routes--layout-rows .routes__item) :global(.routes__route) {
			grid-template-columns: 10rem minmax(0, 1fr) fit-content(16rem);
			align-items: baseline;
			align-content: start;
			column-gap: var(--so-space-xl);
			padding: var(--so-space-lg) var(--so-space-xl);
		}
		:where(.routes--layout-rows) .routes__text {
			display: contents;
		}
		:where(.routes--layout-rows) .routes__audience {
			grid-column: 1;
			grid-row: 1 / span 3;
		}
		:where(.routes--layout-rows) .routes__title {
			grid-column: 2;
			grid-row: 1;
		}
		:where(.routes--layout-rows) .routes__facts {
			grid-column: 2;
			grid-row: 2;
			margin-block-start: var(--so-space-xs);
		}
		:where(.routes--layout-rows) .routes__description {
			grid-column: 2;
			grid-row: 3;
			margin-block-start: var(--so-space-xs);
		}
		:where(.routes--layout-rows) .routes__go,
		:where(.routes--layout-rows .routes__item--labelled) .routes__go {
			grid-column: 3;
			grid-row: 1 / span 3;
			min-width: 0;
			margin-block-start: 0;
			/* The arrow stays with its label, as it does on narrower screens. */
			gap: var(--so-space-xs);
		}
	}

	/*
	 * The Week layout. A row is read by its day and time, so they come first: on a phone the day and its time on the
	 * first line (the time wraps under a long day), then the title, then who it is for and how to join on one line, then
	 * the sentence, compact so the week scans in a screen or two. Figures are tabular so the times compare down the week.
	 */
	:where(.routes--layout-week .routes__item) :global(.routes__route) {
		padding-block: var(--so-space-md);
	}
	:where(.routes--layout-week) .routes__text {
		flex-flow: row wrap;
		column-gap: var(--so-space-md);
		row-gap: var(--so-space-xs);
		align-items: baseline;
	}
	:where(.routes--layout-week) .routes__facts {
		display: contents;
	}
	:where(.routes--layout-week) .routes__schedule {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		column-gap: var(--so-space-md);
		flex: 1 1 100%;
		order: 0;
		font-weight: inherit;
	}
	/* On a narrow phone the day always sits over its time, so every row starts the same way, short pair or long. */
	@container (max-width: 429.98px) {
		:where(.routes--layout-week) .routes__schedule {
			flex-direction: column;
			align-items: start;
		}
	}
	:where(.routes--layout-week) .routes__day {
		font-family: var(--so-text-h3-family);
		font-size: var(--so-text-body-size);
		line-height: var(--so-text-small-line-height);
		font-weight: var(--so-text-h3-weight);
		letter-spacing: var(--so-text-h3-tracking);
		color: var(--so-color-text);
	}
	:where(.routes--tone-inverse) .routes__day {
		color: var(--so-color-on-inverse);
	}
	:where(.routes--layout-week) .routes__time {
		font-weight: var(--so-text-eyebrow-weight);
		color: var(--routes-label);
	}
	:where(.routes--layout-week) .routes__title {
		flex: 1 1 100%;
		order: 1;
	}
	:where(.routes--layout-week) .routes__audience {
		order: 2;
	}
	:where(.routes--layout-week) .routes__joining {
		order: 3;
	}
	:where(.routes--layout-week) .routes__description {
		flex: 1 1 100%;
		order: 4;
		max-width: calc(30 * var(--so-text-small-size));
	}
	:where(.routes--layout-week) .routes__sentence {
		font-size: var(--so-text-small-size);
		line-height: var(--so-text-small-line-height);
	}

	/*
	 * Wide: the day and time are a rail down the start edge, the day on the title's baseline and its time under it, so
	 * the eye runs down the days; who it is for and how to join share the line under the title, then the sentence. The
	 * arrow ends the row.
	 */
	@container (min-width: 820px) {
		:where(.routes--layout-week .routes__item) :global(.routes__route) {
			padding: var(--so-space-lg) var(--so-space-xl);
		}
		:where(.routes--layout-week) .routes__text {
			display: grid;
			grid-template-columns: min(12rem, 32%) 0 fit-content(38%) minmax(0, 1fr);
			column-gap: var(--so-space-md);
			row-gap: var(--so-space-xs);
			align-items: baseline;
		}
		:where(.routes--layout-week) .routes__schedule {
			grid-column: 1;
			grid-row: 1 / span 3;
			flex-direction: column;
			align-items: start;
			gap: var(--so-space-xs);
		}
		:where(.routes--layout-week) .routes__day {
			line-height: var(--so-text-h3-line-height);
		}
		:where(.routes--layout-week) .routes__title {
			grid-column: 3 / -1;
			grid-row: 1;
		}
		:where(.routes--layout-week) .routes__audience {
			grid-column: 3;
			grid-row: 2;
		}
		:where(.routes--layout-week) .routes__joining {
			grid-column: 4;
			grid-row: 2;
		}
		:where(.routes--layout-week) .routes__description {
			grid-column: 3 / -1;
			grid-row: 3;
			max-width: none;
			margin-block-start: var(--so-space-xs);
		}
		:where(.routes--layout-week) .routes__sentence {
			font-size: var(--so-text-body-size);
			line-height: var(--so-text-body-line-height);
		}
		/* A wide row leaves the far edge a long way from the title, so the arrow follows the title instead; the whole
		   row is still the link. A labelled action keeps its own line under the sentence, its arrow beside its words. */
		:where(.routes--layout-week .routes__item--linked:not(.routes__item--labelled, .routes__item--untitled)) :global(.routes__route) {
			grid-template-columns: minmax(0, 1fr);
		}
		:where(.routes--layout-week .routes__item--linked:not(.routes__item--labelled, .routes__item--untitled)) .routes__go {
			display: none;
		}
		.routes__title:where(.routes--layout-week .routes__item--linked:not(.routes__item--labelled, .routes__item--untitled) *)::after {
			content: '→';
			content: '→' / '';
			display: inline-block;
			margin-inline-start: var(--so-space-md);
			font-family: var(--so-text-button-family);
			font-size: var(--so-text-lead-size);
			font-weight: var(--so-text-eyebrow-weight);
			line-height: 1;
			color: var(--so-surface-ink, var(--so-color-brand));
		}
		.routes__title:where(.routes--layout-week .routes__item--linked:not(.routes__item--labelled, .routes__item--untitled) *):where(:dir(rtl))::after {
			content: '←';
			content: '←' / '';
		}
		:where(.routes--layout-week .routes__item--labelled) .routes__go {
			display: block;
			/* Under the title's column: the rail and its two gaps. */
			padding-inline-start: calc(min(12rem, 32%) + 2 * var(--so-space-md));
		}
		:where(.routes--layout-week .routes__item--labelled) .routes__arrow {
			margin-inline-start: var(--so-space-xs);
			vertical-align: -0.05em;
		}
	}

	/*
	 * The Week layout is a joined board: the introduction fills its own cell in the brand colour and the days run beside
	 * it, or under it on a narrow screen or when five or more would leave the cell mostly empty, inside one outline.
	 */
	:where(.routes--layout-week) .routes__inner:where(:has(> .routes__intro-column + .routes__list)) {
		gap: 0;
		border-radius: var(--so-radius-board, var(--so-radius-lg));
		overflow: hidden;
	}
	:where(.routes--layout-week) .routes__intro {
		--routes-label: color-mix(in srgb, var(--so-color-on-brand) 88%, var(--so-color-brand));
		max-width: none;
		padding: var(--so-space-board, var(--so-space-xl));
		color: var(--so-color-on-brand);
	}
	.routes__intro-column:where(.routes--layout-week *) {
		background: var(--so-color-brand);
	}
	:where(.routes--layout-week) .routes__lead {
		color: color-mix(in srgb, var(--so-color-on-brand) 88%, var(--so-color-brand));
	}
	:where(.routes--layout-week .routes__intro-column) + .routes__list {
		border: 0;
		border-radius: 0;
	}
	:where(.routes--layout-week) .routes__day {
		font-size: var(--so-text-h3-size);
	}
	:where(.routes--layout-week .routes__item) :global(.routes__route) {
		padding-inline: var(--so-space-board, var(--so-space-lg));
	}
	@container (min-width: 820px) {
		:where(.routes--layout-week .routes__item) :global(.routes__route) {
			align-content: center;
		}
	}
	@container (min-width: 930px) {
		:where(.routes--layout-week) .routes__inner:where(:has(> .routes__intro-column + .routes__list)):where(:not(:has(.routes__item:nth-child(5)))) {
			display: grid;
			grid-template-columns: calc(100% * var(--routes-intro-share) / 12) minmax(0, 1fr);
		}
	}

	/*
	 * The Rows layout is open: rules across the band's own ground, no box, the introduction in a column beside them from
	 * desktop.
	 */
	:where(.routes--layout-rows) .routes__list {
		gap: 0;
		border: 0;
		border-radius: 0;
		background: none;
		overflow: visible;
	}
	:where(.routes--layout-rows) .routes__item {
		border-block-start: 1px solid var(--routes-rule);
		background: none;
	}
	:where(.routes--layout-rows) .routes__item:where(:last-child) {
		border-block-end: 1px solid var(--routes-rule);
	}
	:where(.routes--layout-rows .routes__item) :global(.routes__route) {
		padding-inline: 0;
	}
	@media (hover: hover) {
		:where(.routes--layout-rows .routes__item--linked:hover) :global(.routes__route) {
			background-color: transparent;
		}
	}
	@container (min-width: 930px) {
		:where(.routes--layout-rows) .routes__inner:where(:has(> .routes__intro-column + .routes__list)) {
			display: grid;
			/* The thousandth keeps a share that comes out whole from rounding down a step. */
			grid-template-columns: calc((100% - var(--so-space-2xl)) * var(--routes-intro-share) / 12 + 0.001px) minmax(0, 1fr);
			column-gap: var(--so-space-xl);
			align-items: start;
		}
		:where(.routes--layout-rows .routes__item) :global(.routes__route) {
			grid-template-columns: 8rem minmax(0, 1fr) fit-content(min(13rem, 35%));
			column-gap: var(--so-space-lg);
		}
	}

	/* In a week the activity leads its row: who it is for and how to join are said in the reading weight. */
	:where(.routes--layout-week) .routes__audience,
	:where(.routes--layout-week) .routes__joining {
		font-weight: inherit;
	}
	@container (max-width: 819.98px) {
		:where(.routes--layout-week) .routes__title {
			margin-block-start: var(--so-space-xs);
		}
	}

	/* Opening: the section opens its page, on the ground of the look's openings and with the title at a page's size. */
	.routes:where(.routes--tone-opening) {
		padding-block-start: var(--so-space-xl);
		background: var(--so-color-opening, var(--so-color-background));
		color: var(--so-color-on-opening, var(--so-color-text));
	}
	/* Both layouts keep light cells on every opening. The week heading has its own brand ground. */
	.routes__list:where(.routes--tone-opening:is(.routes--layout-panel, .routes--layout-week) *) {
		color: var(--so-color-text);
	}
	.routes__intro:where(.routes--tone-opening *) {
		--so-surface-ink: var(--so-color-board-link, var(--so-color-brand));
		--so-surface-ink-text: var(--so-color-opening, var(--so-color-background));
		--so-surface-ink-secondary: currentColor;
		--so-surface-ink-secondary-edge: color-mix(in srgb, currentColor 66%, transparent);
	}
	.routes__eyebrow:where(.routes--tone-opening:not(.routes--layout-week) *) {
		color: var(--so-color-board-link, var(--so-color-brand));
	}
	.routes__heading:where(.routes--tone-opening *) {
		font-family: var(--so-text-h1-family);
		font-size: var(--so-text-h1-size);
		line-height: var(--so-text-h1-line-height);
		font-weight: var(--so-text-h1-weight);
		letter-spacing: var(--so-text-h1-tracking);
		text-transform: var(--so-text-h1-transform, none);
	}
	.routes__lead:where(.routes--tone-opening:not(.routes--layout-week) *) {
		color: var(--so-color-on-opening-muted, var(--so-color-muted));
	}
	@media (min-width: 768px) {
		.routes:where(.routes--tone-opening) {
			padding-block-start: var(--so-space-section);
		}
	}
	.routes:where(.routes--tone-opening.routes--layout-rows) {
		--routes-label: var(--so-color-board-link, var(--so-color-brand));
		--so-surface-ink: var(--so-color-board-link, var(--so-color-brand));
		--so-surface-ink-secondary: currentColor;
		--so-surface-ink-secondary-edge: color-mix(in srgb, currentColor 66%, transparent);
	}
	.routes__sentence:where(.routes--tone-opening.routes--layout-rows *),
	.routes__joining:where(.routes--tone-opening.routes--layout-rows *) {
		color: var(--so-color-on-opening-muted, var(--so-color-muted));
	}

	/*
	 * The Pictures layout: the routes joined edge to edge in one outline, each a tall picture over a foot in its own
	 * colour (the brand, the highlight, the dark ground, in turn), the title in the page heading's size. Whole rows of
	 * two to four; on a phone each route is a row, the picture filling its start side.
	 */
	.routes__list:where(.routes--layout-pictures *) {
		gap: 0;
		border: 0;
		border-radius: var(--so-radius-board, var(--so-radius-lg));
		background: none;
	}
	.routes__item:where(.routes--layout-pictures *) {
		--routes-cell: var(--so-color-brand);
		--routes-cell-ink: var(--so-color-on-brand);
		background: var(--routes-cell);
		color: var(--routes-cell-ink);
	}
	.routes__item:where(.routes--layout-pictures :nth-child(3n + 2)) {
		--routes-cell: var(--so-color-accent);
		--routes-cell-ink: var(--so-color-on-accent, oklch(from var(--so-color-text) min(l, 0.34) c h));
	}
	.routes__item:where(.routes--layout-pictures :nth-child(3n + 3)) {
		--routes-cell: var(--so-color-inverse);
		--routes-cell-ink: var(--so-color-on-inverse);
	}
	:where(.routes--layout-pictures .routes__item) :global(.routes__route) {
		display: grid;
		grid-template-columns: calc(1% * var(--routes-phone-picture)) minmax(0, 1fr);
		grid-template-rows: auto auto;
		align-items: stretch;
		column-gap: 0;
		padding: 0;
	}
	.routes__figure {
		display: grid;
		grid-template: minmax(0, 1fr) / minmax(0, 1fr);
		min-width: 0;
		grid-row: 1 / span 2;
		min-height: 11rem;
		overflow: hidden;
	}
	:where(.routes__figure) :global(.routes__image) {
		contain: size;
		min-height: 0;
		min-width: 0;
		width: 100%;
		height: 100%;
		object-fit: cover;
	}
	.routes__text:where(.routes--layout-pictures *) {
		grid-column: -2;
		align-self: end;
		padding: var(--so-space-md) var(--so-space-md) 0;
	}
	.routes__go:where(.routes--layout-pictures *) {
		grid-column: -2;
		padding: var(--so-space-xs) var(--so-space-md) var(--so-space-md);
		margin: 0;
		color: inherit;
	}
	:where(.routes--layout-pictures) :is(.routes__audience, .routes__sentence, .routes__joining) {
		color: inherit;
	}
	.routes__title:where(.routes--layout-pictures *) {
		font-family: var(--so-text-display-family);
		font-size: var(--so-text-h1-size);
		line-height: 1;
		font-weight: var(--so-text-display-weight);
		letter-spacing: var(--so-text-display-tracking);
	}
	.routes__facts:where(.routes--layout-pictures *) {
		margin: 0;
		font-size: var(--so-text-body-size);
		line-height: var(--so-text-body-line-height);
	}
	/* An unlinked route has no arrow row to finish the foot. */
	.routes__text:where(.routes--layout-pictures .routes__item:not(.routes__item--linked) *) {
		padding-block-end: var(--so-space-md);
	}
	:where(.routes--layout-pictures .routes__item--words) :global(.routes__route) {
		grid-template-columns: minmax(0, 1fr);
	}
	.routes__object:where(.routes--layout-pictures *) {
		grid-row: 1 / span 2;
		justify-content: center;
		padding: var(--so-space-md);
		color: var(--so-color-text);
		background: var(--so-color-surface);
		align-self: stretch;
	}
	.routes__thing:where(.routes--layout-pictures *) {
		align-self: center;
	}
	/* The day and its time on a line each. */
	.routes__schedule:where(.routes--layout-pictures *) {
		display: flex;
		flex-direction: column;
	}
	@media (hover: hover) {
		:where(.routes--layout-pictures .routes__item--linked:hover) :global(.routes__route) {
			background-color: color-mix(in srgb, var(--routes-cell-ink) 8%, var(--routes-cell));
		}
	}
	@container (min-width: 700px) {
		.routes__list:where(.routes--layout-pictures *) {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
		.routes__list:where(.routes--layout-pictures .routes__list--count-3, .routes--layout-pictures .routes__list--threes) {
			grid-template-columns: repeat(3, minmax(0, 1fr));
		}
		:where(.routes--layout-pictures .routes__item) :global(.routes__route) {
			grid-template-columns: minmax(0, 1fr);
			grid-template-rows: auto 1fr auto;
		}
		.routes__object:where(.routes--layout-pictures *),
		.routes__figure {
			grid-row: 1;
			min-height: clamp(17rem, 27vw, 22rem);
		}
		.routes__text:where(.routes--layout-pictures *) {
			align-self: start;
			padding: var(--so-space-lg) var(--so-space-lg) 0;
		}
		.routes__text:where(.routes--layout-pictures .routes__item:not(.routes__item--linked) *) {
			padding-block-end: var(--so-space-lg);
		}
		.routes__go:where(.routes--layout-pictures *) {
			padding: var(--so-space-md) var(--so-space-lg) var(--so-space-lg);
		}
	}
	@container (min-width: 1096px) {
		.routes__list:where(.routes--layout-pictures .routes__list--count-4:not(.routes__list--threes)) {
			grid-template-columns: repeat(4, minmax(0, 1fr));
		}
		.routes__title:where(.routes--layout-pictures *) {
			font-size: var(--so-text-display-size);
		}
	}

	/*
	 * Things to pick up: no panel and no rules, each drawing standing on the section's own ground with its words under it.
	 */
	.routes:where(.routes--layout-things:is(.routes--tone-default, .routes--tone-opening)) {
		--so-surface-ink: currentColor;
		--so-surface-ink-text: var(--so-color-accent);
		--so-surface-ink-secondary: currentColor;
		--so-surface-ink-secondary-edge: color-mix(in srgb, currentColor 66%, transparent);
		background: var(--so-color-accent);
		color: var(--so-color-on-accent, oklch(from var(--so-color-text) min(l, 0.34) c h));
	}
	.routes__heading:where(.routes--layout-things *) {
		max-width: 14em;
		text-wrap: balance;
	}
	.routes__eyebrow:where(.routes--layout-things *),
	.routes__lead:where(.routes--layout-things *),
	.routes__audience:where(.routes--layout-things *),
	.routes__sentence:where(.routes--layout-things *),
	.routes__joining:where(.routes--layout-things *) {
		color: inherit;
	}
	.routes__list:where(.routes--layout-things *) {
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: var(--so-space-xl) var(--so-space-md);
		overflow: visible;
		border: 0;
		border-radius: 0;
		background: none;
	}
	.routes__list:where(.routes--layout-things .routes__list--count-1) {
		grid-template-columns: minmax(0, 24rem);
	}
	.routes__item:where(.routes--layout-things *) {
		background: none;
	}
	:where(.routes--layout-things .routes__item) :global(.routes__route) {
		grid-template-columns: minmax(0, 1fr);
		grid-template-rows: auto 1fr auto;
		align-items: start;
		row-gap: var(--so-space-md);
		padding: 0;
		background: none;
	}
	:where(.routes--layout-things .routes__item) :global(.routes__route:where(:focus-visible)) {
		outline-offset: 4px;
	}
	.routes__object {
		display: flex;
		align-items: flex-end;
	}
	.routes__thing {
		display: block;
		width: min(100%, 15rem);
		height: auto;
		overflow: visible;
		transform-origin: 50% 100%;
		transition: rotate 200ms cubic-bezier(0.2, 0, 0, 1);
	}
	.routes__stroke {
		stroke: currentColor;
		stroke-width: 5;
		stroke-linecap: round;
		stroke-linejoin: round;
		fill: none;
	}
	.routes__stroke--thick {
		stroke-width: 9;
	}
	.routes__stroke--handle {
		stroke-width: 12;
	}
	.routes__fill--brand {
		fill: var(--so-color-brand);
	}
	.routes__fill--paper {
		fill: var(--so-color-surface);
	}
	/* On the dark ground the paper is dark too, so its light lines show. */
	.routes__fill--paper:where(.routes--tone-inverse.routes--layout-things *) {
		fill: var(--so-color-inverse);
	}
	.routes__title:where(.routes--layout-things *) {
		text-decoration: underline;
		text-decoration-color: transparent;
		text-decoration-thickness: max(2px, 0.08em);
		text-underline-offset: 0.18em;
		text-wrap: balance;
	}
	.routes__go:where(.routes--layout-things *) {
		grid-column: 1;
		justify-content: flex-start;
		margin: 0;
		color: inherit;
	}
	.routes__arrow:where(.routes--layout-things *) {
		display: inline-block;
		margin-inline-start: 0;
	}
	@media (hover: hover) {
		.routes__title:where(.routes--layout-things .routes__item--linked:hover *) {
			text-decoration-color: currentColor;
		}
		.routes__thing:where(.routes__item--linked:hover *) {
			rotate: -4deg;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.routes__thing {
			transition: none;
		}
	}
	@container (max-width: 699.98px) {
		.routes__sentence:where(.routes--layout-things *) {
			font-size: var(--so-text-small-size);
			line-height: var(--so-text-small-line-height);
		}
	}
	@container (min-width: 820px) {
		.routes__list:where(.routes--layout-things :not(.routes__list--count-1, .routes__list--count-2)) {
			grid-template-columns: repeat(4, minmax(0, 1fr));
			column-gap: var(--so-space-xl);
		}
		.routes__list:where(.routes--layout-things .routes__list--count-3, .routes--layout-things .routes__list--threes, .routes--layout-things .routes__list--five) {
			grid-template-columns: repeat(3, minmax(0, 1fr));
		}
	}

	/* Leave no empty rail on a week without dates, or empty label column on a list without audiences. */
	@container (min-width: 820px) {
		.routes__text:where(.routes--layout-week .routes__list--untimed *) {
			grid-template-columns: 0 0 fit-content(45%) minmax(0, 1fr);
			column-gap: 0;
		}
		.routes__joining:where(.routes--layout-week .routes__list--untimed *) {
			margin-inline-start: var(--so-space-md);
		}
		.routes__joining:where(.routes--layout-week .routes__text:not(:has(.routes__audience)) *) {
			grid-column: 3 / -1;
			margin-inline-start: 0;
		}
		.routes__audience:where(.routes--layout-week .routes__text:not(:has(.routes__joining)) *) {
			grid-column: 3 / -1;
		}
		.routes__go:where(.routes--layout-week .routes__list--untimed *) {
			padding-inline-start: 0;
		}
		.routes__title:where(.routes--layout-rows .routes__list--no-audience *),
		.routes__description:where(.routes--layout-rows .routes__list--no-audience *),
		.routes__facts:where(.routes--layout-rows .routes__list--no-audience *) {
			grid-column: 1 / 3;
		}
	}
	/* A last odd route fills its row. Drawings sit two across even on a phone. */
	.routes__item:where(.routes--layout-things .routes__list--paired > :last-child:nth-child(odd)) {
		grid-column: 1 / -1;
	}
	@container (min-width: 700px) {
		.routes__item:where(.routes__list--paired > :last-child:nth-child(odd)) {
			grid-column: 1 / -1;
		}
	}

	/* A last odd picture still meets the board's edge. */
	@container (min-width: 700px) {
		.routes__list:where(.routes--layout-pictures .routes__list--count-1) {
			grid-template-columns: minmax(0, 1fr);
		}
	}
	@container (min-width: 700px) and (max-width: 1095.98px) {
		.routes__item:where(.routes--layout-pictures .routes__list--count-4 > :last-child:nth-child(odd)) {
			grid-column: 1 / -1;
		}
	}
	@container (min-width: 1096px) {
		.routes__list:where(.routes--layout-pictures .routes__list--five) {
			grid-template-columns: repeat(6, minmax(0, 1fr));
		}
		.routes__item:where(.routes--layout-pictures .routes__list--five > *) {
			grid-column: span 2;
		}
		.routes__item:where(.routes--layout-pictures .routes__list--five > :nth-child(n + 4)) {
			grid-column: span 3;
		}
		.routes__list:where(.routes--layout-pictures .routes__list--seven) {
			grid-template-columns: repeat(12, minmax(0, 1fr));
		}
		.routes__item:where(.routes--layout-pictures .routes__list--seven > *) {
			grid-column: span 3;
		}
		.routes__item:where(.routes--layout-pictures .routes__list--seven > :nth-child(n + 5)) {
			grid-column: span 4;
		}
	}
</style>
