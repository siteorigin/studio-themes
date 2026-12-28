<script>
	import { has } from '../runtime/util.js';
	import SoIcon from '../runtime/Icon.svelte';
	import SoImage from '../runtime/Image.svelte';
	import SoLink from '../runtime/Link.svelte';

	let {
		eyebrow = '',
		heading = 'What we make, and how.',
		singleHeading = '',
		headingLevel = 'h2',
		lead = 'Every job is quoted before anything is printed, and checked by hand before it leaves.',
		items = [],
		routeView = 'all',
		serviceActions = [],
		referenceLabel = '',
		timePrefix = '',
		showRates = false,
		moreLabel = '',
		moreLink = null,
		relatedSlug = '',
		visual = 'default',
		imageShape = 'default',
		linkStyle = 'text',
		so_editing = false,
		so_eager = false,
		variant_tone = 'default',
		variant_layout = 'default',
		so_text,
		so_oi,
		so_o = undefined,
		so_id = undefined,
		so_appear = undefined,
		so_stagger = undefined,
		class: className = ''
	} = $props();

	// On a profile, match the linked reference’s last path segment. Two people can share a name.
	// Keep the full list everywhere else, including when the owner disconnects the filter.
	const profile = $derived(relatedSlug?.trim());
	const matches = (item) => !profile || item.related?.some((block) =>
		block.spans?.some(({ link }) => link?.href?.split(/[?#]/, 1)[0].replace(/\/$/, '').endsWith('/' + profile))
	);
	// Group by the page the owner chose. Unassigned entries and entries whose last
	// service was withdrawn remain reachable in a separate list.
	const start = (item) => has(item.kicker);
	const groups = $derived(routeView === 'index' ? items.filter((item) => matches(item) && start(item)) : []);
	const entries = $derived(routeView === 'index' ? items.filter((item) => matches(item) && !start(item)) : []);
	const belongs = (item, group) => group.link?.href && (item.service?.href === group.link.href || item.secondService?.href === group.link.href);
	const startsOnly = $derived(routeView === 'starts' && items?.some((item) => matches(item) && start(item)));
	const inList = (item) => matches(item) && (!startsOnly || start(item));
	// Keep independent enquiry routes available even when the linked service page is unpublished.
	const actions = $derived(routeView === 'index' ? serviceActions.filter((action) => has(action.label) && (has(action.link) || so_editing)) : []);
	const forService = (action, group) => group.link?.href && action.service?.href === group.link.href;
	const hasRows = $derived(items?.some(matches) || actions.length > 0);

	/** Each card's title sits one level below the section's heading (Heading 6 at most), so the outline skips none. */
	const hasIntro = $derived(has(eyebrow) || has(heading) || has(lead));
	const pictures = $derived(visual === 'default' || visual === 'marks' || visual === 'pictures');
	const icons = $derived(visual === 'default' || visual === 'icons');
	/**
	 * A row that leads somewhere but names no link of its own (a list connected to a collection, each row an entry's
	 * page) makes its title the link, so the destination is the name a visitor is already reading.
	 */
	const titleLinked = (item) => has(item.link) && !has(item.linkLabel) && !so_editing;
	const schedule = $derived(variant_layout === 'schedule' && routeView !== 'index');
	// Count only the sessions linked to this profile.
	const useSingleHeading = $derived(schedule && has(singleHeading) && items.filter(inList).length === 1);
	// Studio supplies a localised display string. Only split an explicit trailing “at 10:00 AM”.
	// Preserve other date formats, free text and inline editing without parsing a date or shifting zones.
	const sessionTime = (item) => {
		const parts = !so_editing && has(timePrefix) && has(item.duration) &&
			item.fact?.match(/^(.+?) at (\d{1,2})(:\d{2})\s*([ap]m)$/i);
		if (!parts) return { date: item.fact, time: '' };
		const [, date, hour, minutes, period] = parts;
		return { date, time: hour + (minutes === ':00' ? '' : minutes) + ' ' + period.toLowerCase() };
	};
	const directory = $derived(variant_layout === 'default' || variant_layout === 'ledger');
	const showMore = $derived(has(moreLabel) && (has(moreLink) || so_editing));
	const labelled = $derived(directory && has(heading) && !has(lead) && !has(eyebrow));
	const references = (item) => has(referenceLabel) && !profile
		? item.related?.flatMap((block) => block.spans ?? []).filter((span) => span.link?.href && has(span.text)) ?? [] : [];
	const described = (item) => references(item).length > 0 || has(item.description) || (has(item.linkLabel) && (has(item.link) || so_editing));
	const programme = (item) => directory && (has(item.duration) || has(item.fee) || has(referenceLabel) || !!profile);
	const promoted = (item) => directory && !programme(item) && !has(item.fact) && !described(item) && has(item.note);
	// Title-only shortcuts share a line. Adding any detail brings back the full cards.
	const titlesOnly = $derived(!hasIntro &&
		items?.every((item) => has(item.title) && !has(item.kicker) && !has(item.note) && !has(item.fact) && !has(item.fee) && !has(item.duration) && !described(item)));
	const shortcuts = $derived(titlesOnly && variant_layout === 'three-columns' && visual === 'none');
	const imageSizes = $derived(schedule ? 'auto, (max-width: 700px) 100vw, 21vw' : visual === 'marks' ? 'auto, 10rem' : variant_layout === 'default' || variant_layout === 'ledger' ? '9rem' : 'auto, (min-width: 768px) 50vw, 100vw');
	const iconShortcuts = $derived(titlesOnly && variant_layout === 'four-columns' && visual === 'icons');
	const itemHeading = $derived(`h${Math.min(Number(/^h([1-6])$/.exec(headingLevel)?.[1] ?? 2) + 1, 6)}`);
	// A clock range in the text ("16:30–17:30", in any digits, a word written onto it or not) reads from its start time
	// whichever way the page runs: in right-to-left prose the Unicode bidi rules would otherwise show its end time first.
	const CLOCK_RANGE = /(?<![\p{N}:])(\p{Nd}{1,2}:\p{Nd}{2}[ \t\u00a0\u202f]*[–—-][ \t\u00a0\u202f]*\p{Nd}{1,2}:\p{Nd}{2})(?![\p{N}:])/u;
</script>

{#snippet prose(copy)}{#if CLOCK_RANGE.test(copy)}{#each String(copy).split(CLOCK_RANGE) as part, i (i)}{#if i % 2}<bdo dir="ltr">{part}</bdo>{:else}{part}{/if}{/each}{:else}{copy}{/if}{/snippet}

{#snippet serviceButtons(group)}
	{#each actions.filter((action) => group ? forService(action, group) : !groups.some((choice) => forService(action, choice))) as action (action.id)}
		<div class="features__request">
			{#if has(action.instructions)}<p data-so-text={so_text?.('serviceActions.instructions', action.id)}>{action.instructions}</p>{/if}
			<SoLink data-so-text={so_text?.('serviceActions.label', action.id)} link={action.link} appearance="primary" class="features__request-button">
				{action.label}<svg aria-hidden="true" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M2 12H21M13 4L21 12 13 20"/></svg>
			</SoLink>
		</div>
	{/each}
{/snippet}

{#snippet pairName(label, title, marker)}
	{@const pair = !so_editing && label?.match(/^(.+) ([↔→]) (.+)$/)}
	{#if pair}
		<span class="so-visually-hidden">{title || label}</span>
		<span data-so-text={marker} aria-hidden="true">{pair[1]}<span class="so-visually-hidden"> {pair[2]} </span><svg class="features__direction" viewBox="0 0 32 24" fill="none" stroke="currentColor" stroke-width="2.6">
			<path d="M3 12H29M21 4L29 12 21 20"/>
			{#if pair[2] === '↔'}<path d="M11 4L3 12 11 20"/>{/if}
		</svg>{pair[3]}</span>
	{:else}
		<span data-so-text={marker}>{label || title}</span>
	{/if}
{/snippet}

<!-- A language pair can appear in both columns. Style its repeated links together. -->
{#snippet groupRows(group)}
	{@const members = entries.filter((item) => group ? belongs(item, group) : !groups.some((choice) => belongs(item, choice)))}
	{#if members.length}
		<ul class="features__members">
			{#each members as item (item.id)}
				{@const field = group && group.link?.href !== item.service?.href ? 'secondScope' : 'scope'}
				{@const detail = group && has(item[field]) ? field : 'description'}
				<li class={['features__pair', so_o?.card]}>
					{#snippet words()}
						<strong class={['features__pair-name', so_o?.cardTitle]}>
							{@render pairName(item.linkLabel, item.title, so_text?.(has(item.linkLabel) ? 'items.linkLabel' : 'items.title', item.id))}
						</strong>
						{#if has(item.note)}<span class:so-visually-hidden={has(item.linkLabel)}>{item.note}</span>{/if}
						{#if has(item[detail])}<span class={['features__text', so_o?.cardText]} data-so-text={so_text?.('items.' + detail, item.id)}>{item[detail]}</span>{/if}
					{/snippet}
					{#if has(item.link) && !so_editing}
						<SoLink link={item.link} appearance="plain" class="features__pair-link">{@render words()}</SoLink>
					{:else}
						<div>{@render words()}</div>
					{/if}
				</li>
			{/each}
		</ul>
	{/if}
{/snippet}

<section
	class={['features', 'so-section', schedule && 'features--schedule', shortcuts && 'features--shortcuts', iconShortcuts && 'features--icon-shortcuts', labelled && 'features--labelled', directory && showMore && 'features--with-more', showRates && 'features--rates', directory && 'features--directory', routeView === 'index' && 'features--index', `features--tone-${variant_tone}`, `features--layout-${variant_layout}`, `features--shape-${imageShape}`, `features--visual-${visual}`, so_o?.root, className]}
	id={so_id} data-appear={so_appear} data-appear-stagger={so_stagger}
	hidden={!so_editing && !hasRows && (!hasIntro || !!profile || routeView === 'starts')}
>
	<div class={['features__inner', so_o?.container]}>
		{#if hasIntro && (routeView !== 'starts' || hasRows || so_editing)}
			<div class={['features__intro', so_o?.intro]}>
				<div class={['features__intro-split', so_o?.introSplit]}>
					{#if has(eyebrow) || has(heading)}
						<div class={['features__intro-title', so_o?.introHeading]}>
							{#if has(eyebrow)}<p data-so-text={so_text?.('eyebrow')} class="features__eyebrow">{eyebrow}</p>{/if}
							{#if has(heading)}
								<svelte:element this={headingLevel} data-so-text={so_text?.(useSingleHeading ? 'singleHeading' : 'heading')} class={['features__heading', so_o?.heading]}>{useSingleHeading ? singleHeading : heading}</svelte:element>
							{/if}
						</div>
					{/if}
					{#if has(lead)}
						<div class={['features__intro-copy', so_o?.introCopy]}>
							<p data-so-text={so_text?.('lead')} class={['features__lead', so_o?.lead]}>{lead}</p>
						</div>
					{/if}
				</div>
			</div>
		{/if}
		{#if schedule && showMore}
			<SoLink link={moreLink} appearance="text" class="features__all" data-so-text={so_text?.('moreLabel')}>{moreLabel}</SoLink>
		{/if}
		{#if hasRows && routeView === 'index'}
			<div class={['features__groups', so_o?.grid]}>
				{#each items as group (group.id)}
					{#if start(group) && matches(group)}
						<div class={['features__group', so_o?.card, so_oi?.[group.id]?.card]}>
							<p class="features__kicker so-visually-hidden">{group.kicker}</p>
							<svelte:element this={itemHeading} class={['features__service', so_o?.cardTitle, so_oi?.[group.id]?.cardTitle]}>
								{#if has(group.link) && !so_editing}
									<SoLink link={group.link} appearance="plain" class="features__choice">
										{group.linkLabel || group.title || group.kicker}<svg class="features__service-arrow" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M4 20 20 4M5 4H20V19"/></svg>
									</SoLink>
								{:else}
									<span data-so-text={so_text?.('items.title', group.id)}>{group.title || group.kicker}</span>
								{/if}
							</svelte:element>
							{#if has(group.scope) || has(group.note)}
								<p class={['features__summary', so_o?.cardText, so_oi?.[group.id]?.cardText]} data-so-text={so_text?.(has(group.scope) ? 'items.scope' : 'items.note', group.id)}>{group.scope || group.note}</p>
							{/if}
							{@render groupRows(group)}
							{@render serviceButtons(group)}
						</div>
					{/if}
				{/each}
				{@render groupRows(null)}
				{@render serviceButtons(null)}
			</div>
		{:else if hasRows}
			<ul class={['features__grid', so_o?.grid]}>
				{#each items as item, i (item.id)}
					{#if inList(item) && (so_editing || has(item.title) || has(item.note) || has(item.fact) || has(item.description) || has(item.fee) || has(item.duration) || references(item).length || (pictures && has(item.image)) || (has(item.linkLabel) && has(item.link)))}
						<li class={['features__card', programme(item) ? 'features__card--session' : item.title?.length > 32 && 'features__card--long', has(item.kicker) && 'features__card--start', so_o?.card, so_oi?.[item.id]?.card]}>
							{#if schedule}
								{#if pictures && has(item.image)}
									<div class={['features__frame', so_o?.cardFrame, so_oi?.[item.id]?.cardFrame]}>
										<SoImage
											image={item.image}
											eager={so_eager && i === 0}
											sizes={imageSizes}
											class={['features__image', so_o?.cardImage, so_oi?.[item.id]?.cardImage]}
										/>
									</div>
								{:else if icons && !iconShortcuts && has(item.icon)}
									<div class="features__mark">
										<SoIcon name={item.icon} class={['features__icon', so_o?.cardIcon]} />
									</div>
								{/if}
							{/if}
							<div class="features__name">
								{#if has(item.kicker) && (!startsOnly || !has(item.title))}<p data-so-text={so_text?.('items.kicker', item.id)} class="features__kicker">{item.kicker}</p>{/if}
								{#if has(item.title)}
									{#snippet shortcutIcon()}
										{#if iconShortcuts && has(item.icon)}<SoIcon name={item.icon} class={['features__icon', so_o?.cardIcon]} />{/if}
									{/snippet}
									<svelte:element this={itemHeading} class={['features__title', so_o?.cardTitle, so_oi?.[item.id]?.cardTitle]}>
										{#if titleLinked(item)}
											<SoLink link={item.link} appearance="plain" class="features__title-link" data-so-text={so_text?.('items.title', item.id)}>{@render shortcutIcon()}{item.title}</SoLink>
										{:else}
											{@render shortcutIcon()}<span data-so-text={so_text?.('items.title', item.id)}>{item.title}</span>
										{/if}
									</svelte:element>
								{/if}
								{#if schedule && references(item).length}
									<p class="features__teacher">
										<span data-so-text={so_text?.('referenceLabel')}>{referenceLabel}</span>
										{#each references(item) as ref, j (j)}
											<SoLink link={ref.link} appearance="plain" class="features__teacher-link">{ref.text}</SoLink>
										{/each}
									</p>
								{/if}
								{#if programme(item) && has(item.fact)}
									<p data-so-text={so_text?.('items.fact', item.id)} class="features__date">{item.fact}</p>
								{/if}
								{#if !schedule && ((!programme(item) && has(item.fact)) || (has(item.note) && !promoted(item)) || has(item.duration) || has(item.fee))}
									<div class="features__meta">
										{#if !programme(item) && has(item.fact)}<span data-so-text={so_text?.('items.fact', item.id)} class="features__fact">{item.fact}</span>{/if}
										{#if has(item.note) && !promoted(item)}<span data-so-text={so_text?.('items.note', item.id)} class="features__note">{item.note}</span>{/if}
										{#if has(item.duration) || has(item.fee)}
											<p class="features__terms">
												{#if has(item.duration)}<span data-so-text={so_text?.('items.duration', item.id)}>{item.duration}</span>{/if}
												{#if has(item.fee)}<strong data-so-text={so_text?.('items.fee', item.id)}>{item.fee}</strong>{/if}
											</p>
										{/if}
									</div>
								{/if}
								{#if !schedule}
									{#if pictures && has(item.image)}
										<div class={['features__frame', so_o?.cardFrame, so_oi?.[item.id]?.cardFrame]}>
											<SoImage
												image={item.image}
												eager={so_eager && i === 0}
												sizes={imageSizes}
												class={['features__image', so_o?.cardImage, so_oi?.[item.id]?.cardImage]}
											/>
										</div>
									{:else if icons && !iconShortcuts && has(item.icon)}
										<div class="features__mark">
											<SoIcon name={item.icon} class={['features__icon', so_o?.cardIcon]} />
										</div>
									{/if}
								{/if}
							</div>
							{#if schedule && (has(item.fact) || has(item.duration))}
								{@const timing = sessionTime(item)}
								<div class="features__when">
									{#if has(item.fact)}
										<p><SoIcon name="calendar" /><strong data-so-text={so_text?.('items.fact', item.id)}>{timing.date}</strong></p>
									{/if}
									{#if has(item.duration)}
										<p><SoIcon name="clock" /><span><span data-so-text={so_text?.('items.duration', item.id)}>{item.duration}</span>{#if timing.time}{' '}{timePrefix} {timing.time}{/if}</span></p>
									{/if}
								</div>
							{/if}
							{#if schedule && has(item.fee)}<p data-so-text={so_text?.('items.fee', item.id)} class="features__fee">{item.fee}</p>{/if}
							{#if described(item) || promoted(item) || (schedule && has(item.note))}
								<div class="features__body">
									{#if promoted(item)}
										<p data-so-text={so_text?.('items.note', item.id)} class={['features__text', so_o?.cardText, so_oi?.[item.id]?.cardText]}>{item.note}</p>
									{/if}
									{#if schedule && (has(item.description) || has(item.note))}
										<p class={['features__text', so_o?.cardText, so_oi?.[item.id]?.cardText]}>
											{#if has(item.description)}<span data-so-text={so_text?.('items.description', item.id)}>{@render prose(item.description)}</span>{/if}
											{#if has(item.note)} <span data-so-text={so_text?.('items.note', item.id)}>{item.note}</span>{#if !/[.!?。！？]$/u.test(item.note.trim())}.{/if}{/if}
										</p>
									{:else if has(item.description)}
										<p data-so-text={so_text?.('items.description', item.id)} class={['features__text', so_o?.cardText, so_oi?.[item.id]?.cardText]}>{@render prose(item.description)}</p>
									{/if}
									{#if !schedule && references(item).length}
										<div class="features__references">
											<span data-so-text={so_text?.('referenceLabel')}>{referenceLabel}</span>
											{#each references(item) as ref, j (j)}
												<SoLink link={ref.link} appearance="text" class="features__link">{ref.text}</SoLink>
											{/each}
										</div>
									{/if}
									{#if has(item.linkLabel) && (has(item.link) || so_editing)}
										<SoLink data-so-text={so_text?.('items.linkLabel', item.id)} link={item.link} appearance={linkStyle} class={['features__link', so_o?.cardLink, so_oi?.[item.id]?.cardLink]}>{item.linkLabel}</SoLink>
									{/if}
								</div>
							{/if}
						</li>
					{/if}
				{/each}
			</ul>
		{/if}
		{#if showMore && !schedule}
			<SoLink link={moreLink} appearance="text" class="features__more" data-so-text={so_text?.('moreLabel')}>{moreLabel}</SoLink>
		{/if}
	</div>
</section>

<style>
	.features {
		container-type: inline-size;
		--features-ground: var(--so-color-background);
		--features-rule: var(--so-color-border);
		background-color: var(--features-ground);
		color: var(--so-color-text);
		padding-block: var(--so-space-section);
	}
	.features:where(.features--tone-muted) { --features-ground: var(--so-color-surface-alt); }
	.features:where(.features--tone-inverse) {
		--features-ground: var(--so-color-inverse);
		--features-rule: color-mix(in srgb, var(--so-color-on-inverse) 18%, transparent);
		color: var(--so-color-on-inverse);
	}
	:global(.features__more) { margin-block-start: var(--so-space-lg); grid-column: -2 / -1; justify-self: start; }
	.features__inner {
		--features-split: 5;
		max-width: calc(var(--so-container-content) + 2 * var(--so-container-gutter));
		margin-inline: auto;
		padding-inline: var(--so-container-gutter);
	}

	/* The opening: the heading at the start, a sentence beside it at the end of the row. */
	.features__intro { margin-block-end: var(--so-space-2xl); }
	.features__intro-split { --features-intro-split: 7; display: grid; gap: var(--so-space-md) var(--so-grid-gutter); align-items: end; }
	.features__eyebrow { margin: 0 0 var(--so-space-xs); color: var(--so-surface-ink, var(--so-color-brand)); font-size: var(--so-text-eyebrow-size); font-weight: var(--so-text-eyebrow-weight); letter-spacing: var(--so-text-eyebrow-tracking); text-transform: var(--so-text-eyebrow-transform); }
	.features__heading { margin: 0; max-width: 18em; font-family: var(--so-text-h2-family); font-size: var(--so-text-h2-size); font-weight: var(--so-text-h2-weight); line-height: var(--so-text-h2-line-height); letter-spacing: var(--so-text-h2-tracking); text-wrap: balance; }
	.features__lead { margin: 0; max-width: 34em; font-size: var(--so-text-lead-size); line-height: var(--so-text-lead-line-height); text-wrap: pretty; }
	/* Beside each other from desktop width only: on a tablet a long sentence would rise above a short heading. */
	@media (min-width: 1024px) {
		.features__intro-split { grid-template-columns: repeat(12, minmax(0, 1fr)); }
		:where(.features__intro-split) > .features__intro-title { grid-column: span var(--features-intro-split); }
		:where(.features__intro-split) > .features__intro-copy { grid-column: span calc(12 - var(--features-intro-split)); }
		:where(.features__intro-split) > :only-child { grid-column: 1 / -1; }
	}

	.features__grid { margin: 0; padding: 0; list-style: none; }
	.features__card { position: relative; min-width: 0; }
	.features__name { min-width: 0; }
	.features__title { margin: 0; font-family: var(--so-text-h3-family); font-size: var(--so-text-h3-size); font-weight: var(--so-text-h3-weight); line-height: var(--so-text-h3-line-height); letter-spacing: var(--so-text-h3-tracking); text-wrap: balance; }
	.features__meta { display: flex; flex-wrap: wrap; align-items: baseline; gap: var(--so-space-2xs) var(--so-space-xs); margin-block-start: var(--so-space-xs); font-size: var(--so-text-small-size); font-weight: var(--so-text-button-weight); line-height: 1.35; }
	.features__note { color: color-mix(in srgb, currentColor 80%, transparent); }
	:where(.features:not(.features--rates)) .features__fact { order: 1; }
	:where(.features:not(.features--rates)) .features__fact:where(:has(+ .features__note))::before { content: '·' / ''; margin-inline-end: var(--so-space-xs); }
	:where(.features--rates) .features__fact { font: var(--so-text-h3-weight) clamp(1.42em, 2.6cqw, 2.2em)/1.18 var(--so-font-display); font-variant-numeric: tabular-nums; }
	:where(.features--rates) .features__note { font-size: var(--so-text-body-size); }
	.features__text { margin: 0; max-width: 36em; text-wrap: pretty; }
	:global(.features__link) { flex: none; font-weight: var(--so-text-button-weight); }
	:global(.features__title-link) { --so-plain-link-line: none; transition: color 150ms cubic-bezier(0.2, 0, 0, 1); display: inline-block; min-height: 44px; min-width: 44px; max-width: 100%; color: inherit; text-decoration: none; }
	.features__frame { width: 6rem; aspect-ratio: 1; margin-block-start: var(--so-space-sm); }
	:global(.features__image) { display: block; width: 100%; height: 100%; object-fit: cover; }
	:where(.features--visual-marks) :global(.features__image) { object-fit: contain; }
	.features__mark { margin-block: var(--so-space-xs); }
	:global(.features__icon) { width: 2em; height: 2em; }
	.features__kicker { margin: 0 0 var(--so-space-xs); font-size: var(--so-text-small-size); font-weight: var(--so-text-button-weight); }

	/* Keep a short label in the margin and give the rest of the line to the offers. */
	:where(.features--labelled) .features__heading {
		display: flex;
		align-items: center;
		gap: var(--so-space-sm);
		font-size: var(--so-text-h3-size);
		letter-spacing: var(--so-text-display-tracking);
	}
	:where(.features--labelled, .features--schedule) .features__heading::before {
		content: '';
		flex: none;
		width: 1em;
		height: 1em;
		background: currentColor;
		clip-path: polygon(66% 0,100% 0,100% 100%,0 100%,0 66%,33% 66%,33% 33%,66% 33%);
	}
	:where(.features--labelled) .features__intro { margin-block-end: var(--so-space-md); }
	:where(.features--directory) .features__card {
		display: grid;
		grid-template-columns: repeat(12, minmax(0, 1fr));
		align-items: start;
		gap: var(--so-space-sm) 2%;
		padding-block: clamp(1.5rem, 2.5vw, 3rem);
		border-block-start: 1px solid var(--features-rule);
	}
	:where(.features--directory) .features__card:where(:first-child) { border: 0; padding-block-start: 0; }
	:where(.features--directory:not(.features--with-more)) .features__card:where(:last-child) { padding-block-end: 0; }

	/* The final action applies to the whole directory. Close the last row before it. */
	:where(.features--labelled.features--with-more) .features__heading { font-size: clamp(1.412em, 2.5cqw, 2.59em); }
	:where(.features--labelled.features--with-more) .features__intro { margin-block-end: var(--so-space-lg); }
	:where(.features--with-more) .features__grid { border-block-end: 1px solid var(--features-rule); }
	:where(.features--with-more) :global(.features__more) { margin-block-start: var(--so-space-md); font-size: var(--so-text-lead-size); }
	/* Extend the 44px target into the surrounding space without pushing the note down. */
	:where(.features--with-more) :global(.features__title-link) {
		padding-block: max(0px, (44px - 1lh) / 2);
		margin-block: min(0px, (1lh - 44px) / 2);
		vertical-align: top;
	}

	:where(.features--directory) .features__name { grid-column: 1 / span var(--features-split); display: flex; align-items: flex-start; flex-direction: column; }
	:where(.features--directory) .features__body { grid-column: calc(var(--features-split) + 1) / -1; min-width: 0; padding-inline: 9% 3.5rem; }
	:where(.features--directory) .features__name:where(:only-child), :where(.features--directory .features__name:not(:has(*))) + .features__body { grid-column: 1 / -1; padding-inline: 0 3.5rem; }
	.features__name:where(:not(:has(*))) { display: none; }
	:where(.features--directory) .features__title {
		font-size: clamp(1.9em, 4.6cqw, 4.2em);
		font-weight: var(--so-text-h2-weight);
		line-height: 1.01;
		letter-spacing: var(--so-text-trade-tracking, var(--so-text-display-tracking));
		text-wrap: pretty;
	}
	:where(.features--labelled) .features__title { font-size: var(--so-text-trade-size, var(--so-text-h2-size)); }
	:where(.features--labelled.features--directory) .features__body { padding-inline-start: 2%; }
	:where(.features--directory .features__card--long) .features__name,
	:where(.features--directory .features__card--long) .features__body { grid-column: 1 / -1; padding-inline: 0 3.5rem; }
	:where(.features--directory .features__card--long) .features__title { font-size: clamp(1.75em, 3.45cqw, 3.15em); text-wrap: balance; }
	:where(.features--directory) .features__text { color: color-mix(in srgb,currentColor 80%,transparent); }
	:where(.features--directory) :global(.features__title-link)::before,
	:where(.features--shortcuts) :global(.features__title-link)::after {
		content: '↗' / '';
		position: absolute;
		inset-inline-end: 0;
		font: 440 var(--so-text-trade-size, var(--so-text-h2-size))/1 var(--so-font-body);
		min-width: 44px;
		min-height: 44px;
		text-align: end;
	}
	:where(.features--directory) .features__title { max-width: 100%; }
	@media (min-width: 1024px) {
		:where(.features--labelled) .features__inner { display: grid; grid-template-columns: 21% minmax(0, 1fr); column-gap: 2%; }
		/* A lone label has no second column. Eleven fixed gutters would push it into the first date. */
		:where(.features--labelled) .features__intro-split { display: block; }
		:where(.features--labelled) .features__heading { padding-block-start: 0.3em; }
		:where(.features--labelled.features--with-more) .features__heading { padding-block-start: 0.15em; }
	}
	@media (max-width: 767.98px) {
		:where(.features--directory) .features__card { display: flex; flex-direction: column; align-items: stretch; }
		:where(.features--directory) .features__name { padding-inline-end: 44px; }
		:where(.features--directory) .features__body { padding: 0; }
		:where(.features--directory) .features__title { font-size: clamp(1.7em, 8.7cqw, 2.35em); }
		:where(.features--directory) .features__frame { width: 7rem; aspect-ratio: 1; }
		:where(.features--directory) .features__name:where(:has(.features__frame)) { padding-inline-end: 0; }
		:where(.features--directory .features__name:has(.features__frame)) .features__title { padding-inline-end: 44px; }
	}

	/* Cards put the image before the name. */
	:where(.features--layout-two-columns, .features--layout-four-columns, .features--layout-three-columns, .features--layout-sticky-split) .features__grid {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(min(100%, 16rem), 1fr));
		gap: var(--so-space-2xl) var(--so-grid-gutter);
	}
	@media (min-width: 768px) {
		:where(.features--layout-two-columns) .features__grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
		:where(.features--layout-three-columns) .features__grid { grid-template-columns: repeat(3, minmax(0, 1fr)); }
	}
	@media (min-width: 1024px) {
		:where(.features--layout-four-columns) .features__grid { grid-template-columns: repeat(4, minmax(0, 1fr)); }
	}
	:where(.features--layout-two-columns, .features--layout-four-columns, .features--layout-three-columns, .features--layout-sticky-split) .features__card { display: flex; flex-direction: column; gap: var(--so-space-sm); padding-block-start: var(--so-space-md); border-block-start: 2px solid currentColor; }
	:where(.features--layout-two-columns, .features--layout-four-columns, .features--layout-three-columns, .features--layout-sticky-split) .features__name { display: flex; flex-direction: column; }
	:where(.features--layout-two-columns, .features--layout-four-columns, .features--layout-three-columns, .features--layout-sticky-split) :is(.features__frame, .features__mark) { order: -1; margin-block-end: var(--so-space-md); box-shadow: none; }
	:where(.features--layout-two-columns, .features--layout-four-columns, .features--layout-three-columns, .features--layout-sticky-split) .features__frame:where(:not(.features--visual-marks *)) { width: 100%; aspect-ratio: 4 / 3; border-radius: var(--so-radius-picture, 0); }
	:where(.features--shape-wide) .features__frame { aspect-ratio: 16 / 9; }
	:where(.features--shape-square) .features__frame { aspect-ratio: 1; }
	:where(.features--shape-portrait) .features__frame { aspect-ratio: 4 / 5; }
	:where(.features--layout-two-columns, .features--layout-four-columns, .features--layout-three-columns, .features--layout-sticky-split) .features__body { display: flex; flex-direction: column; align-items: flex-start; gap: var(--so-space-sm); }

	/* The heading pinned beside the cards. */
	@media (min-width: 768px) {
		:where(.features--layout-sticky-split) .features__inner { display: grid; grid-template-columns: repeat(12, minmax(0, 1fr)); column-gap: var(--so-grid-gutter); align-items: start; }
		:where(.features--layout-sticky-split) .features__intro { position: sticky; inset-block-start: calc(var(--so-header-offset, 0px) + var(--so-space-xl)); grid-column: span var(--features-split); }
		:where(.features--layout-sticky-split) .features__intro-split { display: block; }
		:where(.features--layout-sticky-split) .features__lead { margin-block-start: var(--so-space-md); }
		:where(.features--layout-sticky-split) .features__grid { grid-column: span calc(12 - var(--features-split)); grid-template-columns: repeat(2, minmax(0, 1fr)); }
	}

	.features__terms {
		display: flex;
		flex-wrap: wrap;
		gap: var(--so-space-xs) var(--so-space-md);
		margin: var(--so-space-xs) 0 0;
		font-size: var(--so-text-small-size);
		font-variant-numeric: tabular-nums;
	}
	/* Keep one session together. Its title and date share the full measure on phones.
	   The picture moves beside the short facts, then out to the end of the row on tablets. */
	.features__date {
		order: -1;
		margin: 0;
		font-size: clamp(1em, 1.58cqw, 1.3em);
		font-variant-numeric: tabular-nums;
		font-weight: var(--so-text-eyebrow-weight);
	}
	:where(.features--directory) .features__card:where(.features__card--session) {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: var(--so-space-xs) var(--so-grid-gutter);
	}
	:where(.features__card--session) .features__name { display: contents; }
	:where(.features__card--session) :is(.features__date, .features__title, .features__meta, .features__body) { grid-column: 1; padding: 0; }
	:where(.features__card--session) .features__meta { display: block; margin: 0; }
	:where(.features__card--session) .features__terms { font-size: var(--so-text-body-size); margin-block-start: var(--so-space-2xs); }
	:where(.features__card--session) .features__title { font-size: clamp(1.7em, 3.4cqw, 3em); }
	:where(.features__card--session) .features__frame { margin: 0; width: 100%; aspect-ratio: auto; }
	:where(.features__card--session) :global(.features__image) { height: auto; object-fit: contain; }
	@media (max-width: 767.98px) {
		:where(.features--directory) .features__card:where(.features__card--session:has(.features__frame)) { grid-template-columns: minmax(0, 1fr) 4.875rem; }
		:where(.features__card--session) :is(.features__date, .features__title, .features__body) { grid-column: 1 / -1; }
		:where(.features__card--session) .features__title { padding-inline-end: 44px; font-size: clamp(1.6em, 8cqw, 2.1em); }
		:where(.features__card--session) .features__frame { grid-column: 2; grid-row: 3; }
		:where(.features__card--session:not(:has(.features__date))) .features__frame { grid-row: 2; }
		:where(.features__card--session) .features__body { margin-block-start: var(--so-space-xs); }
	}
	@media (min-width: 768px) {
		:where(.features--directory) .features__card:where(.features__card--session) { padding-inline-end: 3.5rem; }
		:where(.features--directory) .features__card:where(.features__card--session:has(.features__frame)) { grid-template-columns: minmax(0, 1fr) clamp(6rem, 14vw, 8.5rem); }
		:where(.features__card--session) .features__frame { grid-column: -2; grid-row: 1 / span 4; }
		:where(.features__card--session) .features__terms { margin: 0; }
		:where(.features__card--session) .features__meta { display: flex; column-gap: var(--so-space-md); }
	}
	@media (min-width: 1100px) {
		:where(.features--directory) .features__card:where(.features__card--session:has(.features__body)) { grid-template-columns: 46% minmax(0, 1fr); }
		:where(.features--directory) .features__card:where(.features__card--session:has(.features__body):has(.features__frame)) { grid-template-columns: 46% minmax(0, 1fr) 15%; }
		:where(.features__card--session) .features__body { grid-column: 2; grid-row: 1 / span 4; }
	}

	.features__references {
		display: flex;
		align-items: baseline;
		flex-wrap: wrap;
		gap: 0 var(--so-space-sm);
		margin-block-start: var(--so-space-xs);
	}
	/* Service pages head the columns. A shared entry can describe different work in each. */
	.features:where(.features--index) { padding-block-end: var(--so-space-2xl); }
	:where(.features--index) .features__groups {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: var(--so-space-2xl) 6%;
	}
	.features__group { display: flex; flex-direction: column; }
	.features__request {
		display: flex;
		flex-direction: column;
		margin-block-start: auto;
		gap: var(--so-space-md);
		padding-block-start: var(--so-space-lg);
	}
	.features__request p { margin: 0; max-width: 40ch; line-height: 1.5; text-wrap: balance; }
	:global(.features__request-button) { min-height: 52px; width: min(100%, 17rem); justify-content: space-between; gap: 1em; }
	.features__group:where(:only-of-type), :where(.features__groups) > .features__members { grid-column: 1 / -1; }
	/* Scale both heading ranges with the host’s body type. At 17px they span 28–52px and 20–30px. */
	.features__service {
		margin: 0;
		font: var(--so-text-h2-weight) clamp(28em / 17, 3.7cqw, 52em / 17)/1.15 var(--so-font-display);
		letter-spacing: var(--so-text-display-tracking);
	}
	:global(.features__choice), :global(.features__pair-link) { --so-plain-link-line: none; color: inherit; text-decoration: none; }
	/* Extend the tap area equally into the space above and below a single line. */
	:global(.features__choice) {
		display: inline-block;
		max-width: 100%;
		min-height: 44px; align-content: center;
		margin-block: min(0px, .575em - 22px);
	}
	.features__service-arrow { display: inline-block; width: .66em; height: .66em; margin-inline-start: .23em; vertical-align: .04em; }
	.features__direction { display: inline-block; width: 1.12em; height: .84em; vertical-align: -.065em; margin-inline: .31em; }
	.features__summary { margin: var(--so-space-xs) 0 0; }
	.features__members { margin: 0; padding: 0; list-style: none; }
	:where(.features__group) .features__members { margin-block-start: var(--so-space-xl); }
	.features__pair { border-block-start: 1px solid var(--features-rule); }
	.features__pair > div, :global(.features__pair-link) {
		display: grid;
		gap: var(--so-space-2xs);
		padding-block: var(--so-space-md);
	}
	.features__pair-name {
		font: var(--so-text-h3-weight) clamp(20em / 17, 2.2cqw, 30em / 17)/1.24 var(--so-font-display);
		letter-spacing: var(--so-text-h3-tracking);
	}
	@container (max-width: 43rem) {
		:where(.features--index) .features__groups { grid-template-columns: minmax(0, 1fr); }
		.features__request { padding-block-start: var(--so-space-sm); }
		:where(.features__group) .features__members { margin-block-start: var(--so-space-md); }
	}
	@media (hover: hover) {
		:global(.features__title-link:where(a:hover)) { color: var(--so-link-hover, var(--so-surface-ink-hover, var(--so-color-brand-strong))); }
		:global(.features__choice:where(a:hover)), :where(:global(.features__pair-link:hover)) .features__pair-name {
			color: var(--so-surface-ink-hover, var(--so-color-directory-hover, var(--so-color-brand-strong)));
		}
	}

	/* Compact opening navigation. Long names wrap as units, then within their own line. */
	.features:where(.features--shortcuts) { padding-block: var(--so-space-md); }
	:where(.features--shortcuts) .features__grid {
		display: flex;
		flex-wrap: wrap;
		gap: 0 var(--so-space-md);
		padding-block-end: var(--so-space-lg);
	}
	:where(.features--shortcuts) .features__card {
		flex: 1 1 auto;
		border: 0;
		padding: 0;
	}
	:where(.features--shortcuts) .features__title {
		font-size: clamp(0.94em, 2.5cqw, 2.35em);
		line-height: 1.1;
	}
	:where(.features--shortcuts) :global(.features__title-link) {
		display: flex;
		align-items: center;
		min-height: 44px;
		margin: 0;
		padding-block: var(--so-space-xs);
	}
	:where(.features--shortcuts) :global(.features__title-link)::after { position: static; font-size: 0.85em; min-width: 0; min-height: 0; margin-inline-start: 0.3em; }

	/* Keep each icon inside the link. Longer labels can take another line. */
	.features:where(.features--icon-shortcuts) { padding-block: clamp(2.25rem, 4.2vw, 4.25rem); }
	:where(.features--icon-shortcuts) .features__grid {
		display: flex;
		flex-wrap: wrap;
		justify-content: space-between;
		gap: var(--so-space-sm);
	}
	:where(.features--icon-shortcuts) .features__card { padding: 0; border: 0; }
	:where(.features--icon-shortcuts) .features__title {
		font-size: clamp(1.06em, 1.85cqw, 1.88em);
		line-height: 1.15;
	}
	:where(.features--icon-shortcuts) .features__title:where(:not(:has(a))),
	:where(.features--icon-shortcuts) :global(.features__title-link) {
		display: flex;
		align-items: center;
		gap: clamp(0.6rem, 1.1cqw, 1.2rem);
		min-height: 48px;
	}
	:where(.features--icon-shortcuts) :global(.features__icon) { flex: none; width: 1.32em; height: 1.32em; stroke-width: 1.65; }
	@media (width < 740px) {
		.features:where(.features--icon-shortcuts) { padding-block: 1.625rem; }
	}
	@container (width < 740px) {
		:where(.features--icon-shortcuts) .features__grid {
			display: grid;
			grid-template-columns: repeat(2, minmax(0, 1fr));
			row-gap: var(--so-space-sm);
		}
		:where(.features--icon-shortcuts) .features__title { font-size: clamp(0.88em, 4.3cqw, 1.08em); }
		:where(.features--icon-shortcuts) .features__title:where(:not(:has(a))),
		:where(.features--icon-shortcuts) :global(.features__title-link) { gap: var(--so-space-xs); }
	}

	/* A three-column price comparison keeps each product whole and the prices close to the names. */
	:where(.features--layout-three-columns.features--rates) .features__title { font-size: clamp(1.5em, 3.1cqw, 3.06em); }
	:where(.features--layout-three-columns.features--rates) .features__fact { font-size: clamp(1.2em, 1.55cqw, 1.6em); font-weight: var(--so-text-button-weight); }
	:where(.features--layout-three-columns.features--rates) .features__card { padding: 0; border: 0; gap: var(--so-space-md); }
	:where(.features--layout-three-columns.features--rates) .features__meta { margin-block-start: var(--so-space-xs); }
	:where(.features--layout-three-columns.features--rates) .features__text { max-width: 37ch; text-wrap: pretty; }
	:where(.features--layout-three-columns.features--rates.features--visual-pictures.features--shape-default) .features__frame {
		width: 100%;
		margin: 0 0 1.25rem;
		aspect-ratio: 3 / 2;
		transform: scale(0.9);
		transform-origin: 50% 80%;
	}
	:where(.features--layout-three-columns.features--rates.features--shape-default) :global(.features__image) { object-fit: contain; }
	@media (width >= 768px) {
		:where(.features--layout-three-columns.features--rates) .features__grid { column-gap: clamp(1.5rem, 3.4vw, 4rem); }
	}
	@media (width < 768px) {
		:where(.features--layout-three-columns.features--rates) .features__grid { grid-template-columns: 1fr; row-gap: 2rem; }
		:where(.features--layout-three-columns.features--rates) .features__card { gap: 0.65rem; }
		:where(.features--layout-three-columns.features--rates) :where(.features__card) + .features__card { padding-block-start: 2rem; border-block-start: 1px solid var(--so-color-border); }
		:where(.features--layout-three-columns.features--rates) .features__text { max-width: 50ch; }
		:where(.features--layout-three-columns.features--rates) .features__frame { width: min(100%, 25rem); margin-inline: auto; margin-block-end: var(--so-space-md); }
	}

	/* Course schedule. The linked title covers the row, except for the tutor’s own link. */
	.features:where(.features--schedule) { padding-block: clamp(3rem,5vw,5.5rem) clamp(3.25rem,6vw,6.75rem); }
	:where(.features--schedule) .features__inner {
		display: grid;
		grid-template-columns: minmax(0,1fr) fit-content(45%);
		align-items: center;
		gap: clamp(1.5rem,2.5cqw,2.5rem) var(--so-space-sm);
	}
	:where(.features--schedule) .features__intro:where(:not(:has(+ :global(.features__all)))) { grid-column: 1 / -1; }
	:where(.features--schedule) .features__intro { grid-row: 1; margin: 0; }
	:where(.features--schedule) .features__intro-split { display: block; }
	:where(.features--schedule) .features__heading { display: flex; align-items: center; gap: .38em; font-size: var(--so-text-trade-size, var(--so-text-h2-size)); }
	:where(.features--schedule) .features__heading::before { width: .84em; height: .84em; }
	:where(.features--schedule) :global(.features__all) { grid-area: 1 / 2; justify-self: end; }
	:where(.features--schedule) .features__grid { grid-column: 1 / -1; }
	:where(.features--schedule) .features__card {
		display: grid;
		--photo: 18%;
		grid-template-columns: var(--photo) minmax(0,1fr) minmax(12rem,18%) fit-content(18%);
		grid-template-areas: "photo name when fee" "photo info when fee";
		grid-template-rows: auto 1fr;
		gap: var(--so-space-md) clamp(1.5rem,3cqw,3.5rem);
		align-items: start;
		overflow-wrap: anywhere;
	}
	:where(.features--schedule) .features__card:where(:not(:first-child)) {
		border-block-start: 1px solid var(--features-rule);
		margin-block-start: clamp(1.75rem,2.75cqw,3rem);
		padding-block-start: clamp(1.75rem,2.75cqw,3rem);
	}
	:where(.features--schedule) .features__name { grid-area: name; }
	:where(.features--schedule) :is(.features__frame, .features__mark) { grid-area: photo; margin: 0; width: 100%; }
	:where(.features--schedule.features--shape-default) .features__frame { aspect-ratio: 4/3; }
	:where(.features--schedule) .features__title { font-size: clamp(1.39em,2.35cqw,2.26em); }
	:where(.features--schedule) :global(.features__title-link) { display: inline; }
	:where(.features--schedule) :global(.features__title-link)::after { content: ''; position: absolute; inset: 0; }
	:where(.features--schedule) :global(.features__title-link:where(:focus-visible))::after { outline: 2px solid currentColor; outline-offset: 4px; }
	.features__teacher { margin: .3em 0 0; }
	:global(.features__teacher-link) { position: relative; padding-block: .4em; text-decoration: underline; text-underline-offset: .17em; text-decoration-thickness: 1px; }
	@media (hover: hover) {
		:where(.features--schedule) :global(.features__title-link:where(a:hover)), :global(.features__teacher-link:where(a:hover)) { color: var(--so-color-directory-hover, var(--so-color-brand-strong)); }
		:global(.features__teacher-link:where(a:hover)) { text-decoration-thickness: 2px; }
	}
	:where(.features--schedule) .features__body { grid-area: info; }
	:where(.features--schedule) .features__text { max-width: 53ch; }
	.features__when { grid-area: when; display: grid; gap: .3em; padding-block-start: .18em; }
	.features__when p { display: flex; gap: .5em; align-items: center; margin: 0; }
	.features__when strong { font-weight: var(--so-text-button-weight); }
	.features__when :global(svg) { display: block; flex: none; width: 1.05em; height: 1.05em; }
	:where(.features--schedule) .features__text, .features__when span, .features__when :global(svg) { color: var(--so-color-muted); }
	.features__fee {
		grid-area: fee;
		min-width: min(4rem, 100%);
		text-align: end;
		justify-self: end;
		margin: 0;
		font: var(--so-text-h3-weight) clamp(1.32em,2cqw,1.88em)/1.1 var(--so-font-display);
		letter-spacing: var(--so-text-h3-tracking);
		font-variant-numeric: tabular-nums;
	}
	@container (width <= 1050px) {
		:where(.features--schedule) .features__card {
			--photo: 21%;
			grid-template-columns: var(--photo) minmax(0,1fr) fit-content(22%);
			grid-template-areas: "photo name fee" "photo when fee" "photo info info";
			grid-template-rows: auto auto 1fr;
			gap: .82em var(--so-grid-gutter);
		}
		:where(.features--schedule.features--shape-default) .features__frame { aspect-ratio: 1; }
		.features__when { display: flex; flex-wrap: wrap; column-gap: 1.25em; padding: 0; }
	}
	@container (width > 700px) {
		:where(.features--schedule) .features__card:where(:not(:has(.features__frame, .features__mark))) { --photo: 0; grid-template-columns: minmax(0,1fr) auto auto; grid-template-areas: "name when fee" "info when fee"; }
	}
	@container (width <= 700px) {
		:where(.features--schedule) .features__heading { font-size: 1.55em; }
		:where(.features--schedule) .features__card {
			grid-template-columns: minmax(0,1fr) fit-content(32%);
			grid-template-areas: "name name" "when fee" "info info";
			grid-template-rows: auto;
			gap: var(--so-space-md);
		}
		:where(.features--schedule) .features__card:where(:has(.features__frame,.features__mark)) { grid-template-areas: "photo photo" "name name" "when fee" "info info"; }
		:where(.features--schedule.features--shape-default) .features__frame { aspect-ratio: 2/1; }
		.features__when { display: grid; }
		.features__fee { align-self: center; }
		:where(.features--schedule) .features__text { font-size: .94em; }
	}
	@media (width <= 700px) {
		.features:where(.features--schedule) { padding-block: 2.25rem 3rem; }
	}
</style>
