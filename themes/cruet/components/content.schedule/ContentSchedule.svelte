<script>
	/**
	 * A text schedule (a food truck's stops, dated opening hours, an event's running order). Each run of items under
	 * the same day is a group: the day, then its rows of time, stop (title and details) and place with a directions
	 * link. Plain text, no map, nothing live.
	 *
	 * Two layouts. `default` is a section: on a narrow box each row is a small paper card under its day; from a
	 * tablet's width the cards open into rows on dotted hairlines; on a wide box the day moves into a rail at the start.
	 * `masthead` is the week as a page's opening: a display heading with its supporting text beside it, the masthead
	 * rule, then one line of the timetable per day (day, time, stop, place), set tight enough that a usual week reads
	 * in one screen; on a narrow box each day keeps its stop and time on one line and the place under them. The layout
	 * follows the component's own width, not the window's, so it reads the same in a narrow column.
	 *
	 * `poster` is the week as a street poster: the heading as large as its words allow, then each day and its time in
	 * display type with the place beside them a size down, the stop's name and note under the place.
	 *
	 * `stops` is for a truck: the truck itself, cut out, stands beside the heading on the week it is about to drive, and each
	 * stop leads with the street to look for, its day in the truck's own red. A row to a day in a narrow column, a column to
	 * a day in a wide one; a day with nothing but a word (Closed) runs across under them.
	 *
	 * `story` is the order told rather than listed: each group one large paragraph that opens on its day, time and title in the
	 * brand's italic and runs on into what happens, so a job with four stages reads as four sentences.
	 *
	 * `painted` is the same opening with its title painted on the side of the truck, leaning uphill over a brush stroke,
	 * and the week on a paper ground of its own under it, with room round every stop; the strip is dark and quiet.
	 * With a vehicle, cut out, the sign is lettered in the truck's red on the service colour and the truck stands beside it
	 * with its wheels on the week; in a narrow column the picture then follows the week.
	 * With a picture the masthead sets the week beside it, the picture running from the header down to a service strip
	 * that takes the supporting text and the actions.
	 *
	 * Items that name the same day in a row are listed under it, in the author's order; items that name none run under
	 * no heading. Each item's time comes first in it, so it is read before its title. With no items, the empty text
	 * says so, with its own action (such as a way to ask), instead of showing a stale list.
	 */
	import { has } from '../runtime/util.js';
	import SoImage from '../runtime/Image.svelte';
	import SoLink from '../runtime/Link.svelte';

	let {
		eyebrow = 'Food truck',
		heading = 'Find us this week',
		headingLevel = 'h2',
		lead = 'Bad weather can change our route. Check here before you set out.',
		linkLabel = '',
		link = { type: 'none', target: '' },
		items,
		image = { assetId: null, alt: '' },
		vehicle = { assetId: null, alt: '' },
		emptyText = 'We’ll post our next stops here once the route is confirmed.',
		emptyActionLabel = '',
		emptyActionLink = null,
		actionLabel = '',
		actionLink = null,
		variant_tone = 'default',
		variant_layout = 'default',
		so_editing = false,
		so_text,
		so_o = undefined,
		so_id = undefined,
		so_appear = undefined,
		so_stagger = undefined,
		so_eager = false,
		class: className = ''
	} = $props();

	const masthead = $derived(variant_layout === 'masthead' || variant_layout === 'painted');
	/** The painted opening is a masthead whose title is lettered on the truck and whose week stands on paper. */
	const painted = $derived(variant_layout === 'painted');
	/** The picture belongs to the masthead: the week beside it, and the supporting text in a strip under both. */
	const pictured = $derived(masthead && has(image));
	/** The truck itself, standing on the week beside the painted title. */
	const parked = $derived(painted && has(vehicle));
	const leadAction = $derived(masthead || variant_layout === 'poster');
	const followOn = $derived(has(actionLabel) && has(actionLink));
	const linked = $derived(has(linkLabel) && has(link));
	const hasIntro = $derived(has(eyebrow) || has(heading) || parked || (!pictured && (has(lead) || linked)));
	/** A heading past about forty characters reads as a sentence, and is set a size down in the masthead layout. */
	const longHeading = $derived(typeof heading === 'string' && heading.trim().length > 40);
	/** A title of a word or three (Find us) can be set as large as a poster's. */
	const briefHeading = $derived(typeof heading === 'string' && heading.trim().length <= 14);
	/**
	 * Each day's heading sits one level below the section's (Heading 6 at most), or at its level when it has none, never
	 * above Heading 2, so the outline skips none and no day is a second page title.
	 */
	const dayHeading = $derived.by(() => {
		const level = Number(/^h([1-6])$/.exec(headingLevel)?.[1] ?? 2);
		return `h${has(heading) ? Math.min(level + 1, 6) : Math.max(level, 2)}`;
	});
	/** A value's words, a number a collection's field gives among them. */
	const words = (value) => (typeof value === 'string' || typeof value === 'number' ? String(value).trim() : '');
	/**
	 * The items in the author's order, in runs of the same day ("Saturday" and " saturday" are one, spelt as the run's
	 * first item has it), each run under its day's heading. A day that comes back after another starts a run of its own,
	 * so moving an item moves it on the page; items that name no day run under no heading. An item with no words of its
	 * own shows nothing.
	 */
	const days = $derived.by(() => {
		const runs = [];
		for (const item of Array.isArray(items) ? items : []) {
			if (!has(words(item?.time)) && !has(words(item?.title)) && !has(words(item?.details)) && !has(words(item?.place))) continue;
			const label = words(item.day);
			const last = runs.at(-1);
			if (last && last.key === label.toLowerCase()) last.items.push(item);
			else runs.push({ id: item.id, key: label.toLowerCase(), label, items: [item] });
		}
		return runs;
	});
	/** No day named anywhere: the rows take the full width, with no column kept for days. */
	const undated = $derived(has(days) && !days.some((day) => has(day.label)));
	/* A long date or an undated note belongs beside its stop, not above every other street. */
	const rowsOfStops = $derived(days.length > 7 || days.some((day) => day.label.length > 18 || !day.label));
	/* A week of six or seven sits on two lines, rather than leaving a day on its own. */
	const dayColumns = $derived(days.length > 5 ? Math.ceil(days.length / 2) : Math.max(1, days.length));
	const empty = $derived(!has(days));
	/** The empty week's way to ask shows whenever the week reads as empty, blank rows included. */
	const showEmptyAction = $derived(empty && has(emptyActionLabel) && has(emptyActionLink));
	const showEmpty = $derived(empty && (has(emptyText) || showEmptyAction));
	const hasContent = $derived(hasIntro || has(lead) || linked || !empty || showEmpty || followOn);
</script>

{#snippet menuLink()}
	<SoLink data-so-text={so_text?.('linkLabel')} {link} appearance={painted && pictured ? 'secondary' : leadAction ? 'primary' : 'text'} class={['schedule__link', so_o?.stripLink]}>{linkLabel}</SoLink>
{/snippet}

{#snippet emptyWeek()}
	<div class={['schedule__empty', so_o?.empty]}>
		{#if !has(items)}
			{#if has(emptyText)}<p data-so-text={so_text?.('emptyText')} class="schedule__empty-text">{emptyText}</p>{/if}
			{#if has(emptyActionLabel)}
				<SoLink data-so-text={so_text?.('emptyActionLabel')} link={emptyActionLink} appearance="text" class={['schedule__empty-action', so_o?.emptyAction]}>{emptyActionLabel}</SoLink>
			{/if}
		{:else}
			<!-- The remaining rows are blank. Keep the message on the page, but leave the
			     placeholder out of the marks the editor indexes while the list still has rows. -->
			{#if has(emptyText)}<p class="schedule__empty-text">{emptyText}</p>{/if}
			{#if has(emptyActionLabel)}
				<SoLink link={emptyActionLink} appearance="text" class={['schedule__empty-action', so_o?.emptyAction]}>{emptyActionLabel}</SoLink>
			{/if}
		{/if}
	</div>
{/snippet}

{#snippet aside()}
	{#if has(lead) || linked}
		<div class={['schedule__aside', so_o?.aside]}>
			{#if has(lead)}<p data-so-text={so_text?.('lead')} class={['schedule__lead', so_o?.lead]}>{lead}</p>{/if}
			<!-- In the masthead the week is the page's opening, so its link is the page's one filled action; elsewhere a text link. -->
			{#if linked}{@render menuLink()}{/if}
		</div>
	{/if}
{/snippet}

{#snippet action()}
	<SoLink data-so-text={so_text?.('actionLabel')} link={actionLink} appearance={painted && pictured ? 'text' : 'secondary'} class={['schedule__action', so_o?.action]}>{actionLabel}</SoLink>
{/snippet}

{#snippet week()}
	{#if hasIntro}
		<div class={['schedule__intro', so_o?.intro]}>
			{#if has(eyebrow) || has(heading)}
				<div class={['schedule__title-side', so_o?.headingColumn]}>
					{#if has(eyebrow)}<p data-so-text={so_text?.('eyebrow')} class={['schedule__eyebrow', so_o?.eyebrow]}>{eyebrow}</p>{/if}
					{#if has(heading)}
						<svelte:element this={headingLevel} data-so-text={so_text?.('heading')} class={['schedule__heading', so_o?.heading]}>{heading}</svelte:element>
					{/if}
				</div>
			{/if}
			{#if parked}<SoImage image={vehicle} eager={so_eager} sizes="(min-width: 1024px) 28vw, 50vw" class={['schedule__vehicle', so_o?.truck]} />{/if}
			{#if !pictured}{@render aside()}{/if}
		</div>
	{/if}
	{#if variant_layout === 'stops' && has(image)}
		<SoImage {image} eager={so_eager} sizes="(min-width: 768px) 30vw, 45vw" class={['schedule__truck', so_o?.media]} />
	{/if}
	{#if !empty || showEmpty || (followOn && !pictured)}
		<div class="schedule__body" style:--stop-count={variant_layout === 'stops' && !rowsOfStops ? dayColumns : undefined}>
			{#if showEmpty}{@render emptyWeek()}{/if}
			{#each days as day (day.id)}
				<div class={['schedule__day', !has(day.label) && 'schedule__day--bare', so_o?.dayGroup]}>
					{#if has(day.label)}
						<svelte:element this={dayHeading} class={['schedule__day-heading', so_o?.day]}>
							{#if day.items.length === 1}<span data-so-text={so_text?.('items.day', day.id)}>{day.label}</span>{:else}{day.label}{/if}
						</svelte:element>
					{/if}
					<ol class="schedule__items" role="list">
						{#each day.items as item (item.id)}
							<li class={['schedule__item', so_o?.item]}>
								<!-- A time reads in its own direction, so "10:30–11:15" never runs backwards in right-to-left text. -->
								{#if has(words(item.time))}<!-- A space of its own, so a story's words do not run together. -->{' '}<p class={['schedule__time', so_o?.time]}><bdi data-so-text={so_text?.('items.time', item.id)}>{item.time}</bdi></p>{/if}
								{#if has(words(item.title)) || has(words(item.details))}
									{' '}<div class="schedule__what">
										{#if has(words(item.title))}<p data-so-text={so_text?.('items.title', item.id)} class={['schedule__title', so_o?.title]}>{item.title}</p>{/if}
										{#if has(words(item.details))}{' '}<p data-so-text={so_text?.('items.details', item.id)} class={['schedule__details', so_o?.details]}>{item.details}</p>{/if}
									</div>
								{/if}
								{#if has(words(item.place)) || (has(item.actionLabel) && has(item.actionLink))}
									<div class="schedule__where">
										{#if has(words(item.place))}<p data-so-text={so_text?.('items.place', item.id)} class={['schedule__place', so_o?.place]}>{item.place}</p>{/if}
										{#if has(item.actionLabel)}
											<SoLink link={item.actionLink} appearance="text" class={['schedule__directions', so_o?.directions]}>{item.actionLabel}</SoLink>
										{/if}
									</div>
								{/if}
							</li>
						{/each}
					</ol>
				</div>
			{/each}
			<!-- A follow-on action, outlined: a page's one filled action is its header's, its masthead's or its closing band's. -->
			{#if followOn && !pictured}{@render action()}{/if}
		</div>
	{/if}
{/snippet}

{#if hasContent || so_editing}
<section
	class={['schedule', 'so-section', `schedule--tone-${variant_tone}`, `schedule--layout-${variant_layout}`, painted && 'schedule--layout-masthead', undated && 'schedule--undated', variant_layout === 'stops' && (rowsOfStops ? 'schedule--rows' : 'schedule--across'), pictured && 'schedule--pictured', parked && 'schedule--parked', (masthead || variant_layout === 'poster' || variant_layout === 'stops') && 'schedule--spacing-none', longHeading && 'schedule--long-heading', briefHeading && 'schedule--brief-heading', so_o?.root, className]}
	id={so_id} data-appear={so_appear} data-appear-stagger={so_stagger}
>
	<div class={['schedule__inner', so_o?.container]}>
		{#if pictured}
			<div class={['schedule__side', so_o?.scheduleColumn]}>{@render week()}</div>
			<figure class={['schedule__figure', so_o?.figure]}>
				<SoImage {image} eager={so_eager} sizes="(min-width: 1024px) 40vw, 100vw" class={['schedule__image', so_o?.media]} />
			</figure>
		{:else}
			{@render week()}
		{/if}
	</div>
	{#if pictured && (has(lead) || linked || followOn)}
		<div class="schedule__strip">
			<div class={['schedule__strip-inner', so_o?.strip]}>
				{#if has(lead)}<p data-so-text={so_text?.('lead')} class={['schedule__lead', so_o?.lead]}>{lead}</p>{/if}
				{#if linked || followOn}
					<div class={['schedule__strip-actions', so_o?.stripActions]}>
						{#if linked}{@render menuLink()}{/if}
						{#if followOn}{@render action()}{/if}
					</div>
				{/if}
			</div>
		</div>
	{/if}
</section>
{/if}

<style>
	.schedule {
		align-content: center;
		padding-block: var(--so-space-section);
	}
	/* The colours the parts read, set at no weight so each tone below can restate them. */
	:where(.schedule) {
		--schedule-rule: color-mix(in srgb, currentColor 38%, transparent);
		--schedule-day-rule: color-mix(in srgb, currentColor 62%, transparent);
		--schedule-quiet: var(--so-color-muted);
		--schedule-label: var(--so-color-brand);
		--schedule-mark: var(--so-color-olive, var(--so-color-muted));
	}
	:where(.schedule--tone-default) {
		background-color: var(--so-color-background);
		color: var(--so-color-text);
	}
	:where(.schedule--tone-muted) {
		background-color: var(--so-color-surface-alt);
		color: var(--so-color-text);
	}
	:where(.schedule--tone-inverse) {
		--schedule-quiet: color-mix(in srgb, var(--so-color-on-inverse) 78%, var(--so-color-inverse));
		--schedule-label: var(--so-color-accent);
		--schedule-mark: var(--so-color-accent);
		background-color: var(--so-color-inverse);
		color: var(--so-color-on-inverse);
	}

	/* The service colour, the theme's loudest ground. */
	:where(.schedule--tone-brand) {
		--schedule-quiet: var(--so-color-on-service, var(--so-color-on-brand));
		--schedule-label: var(--so-color-on-service, var(--so-color-on-brand));
		--schedule-mark: var(--so-color-on-service, var(--so-color-on-brand));
		--so-surface-ink: var(--so-color-service-action, var(--so-color-on-brand));
		--so-surface-ink-text: var(--so-color-on-service-action, var(--so-color-brand-strong));
		--so-surface-ink-hover: color-mix(in srgb, var(--so-surface-ink) 88%, var(--so-color-service, var(--so-color-brand)));
		--so-surface-ink-secondary: currentColor;
		--so-surface-ink-secondary-edge: color-mix(in srgb, currentColor 62%, transparent);
		background-color: var(--so-color-service, var(--so-color-brand));
		color: var(--so-color-on-service, var(--so-color-on-brand));
	}

	/* As a page's opening the week sits on the opening ground, in that ground's own ink. */
	:where(.schedule--tone-default.schedule--layout-masthead) {
		--schedule-quiet: var(--so-color-opening-muted, var(--so-color-muted));
		--schedule-label: var(--so-color-opening-accent, var(--so-color-brand));
		--schedule-mark: var(--so-color-opening-accent, var(--so-color-brand));
		--so-surface-ink: var(--so-color-opening-accent, var(--so-color-brand));
		--so-surface-ink-text: var(--so-color-on-opening-accent, var(--so-color-on-brand));
		--so-surface-ink-hover: color-mix(in srgb, var(--so-surface-ink) 88%, var(--so-color-opening, var(--so-color-background)));
		--so-surface-ink-secondary: currentColor;
		--so-surface-ink-secondary-edge: color-mix(in srgb, currentColor 62%, transparent);
		background-color: var(--so-color-opening, var(--so-color-background));
		color: var(--so-color-on-opening, var(--so-color-text));
	}

	/* The layout below follows this box's width, so the schedule reads the same in a narrow column as on a phone. */
	/* How many of twelve shares the week takes beside its picture, from desktop up. */
	.schedule__inner {
		--schedule-split: 7;
		container-type: inline-size;
		inline-size: 100%;
		max-inline-size: calc(var(--so-container-content) + 2 * var(--so-container-gutter));
		margin-inline: auto;
		padding-inline: var(--so-container-gutter);
	}
	/* How many of eleven shares the heading takes beside its supporting text, where the two sit side by side. */
	.schedule__intro {
		--schedule-heading-split: 7;
		display: grid;
		justify-items: start;
		margin-block-end: var(--so-space-2xl);
	}
	.schedule__title-side {
		display: contents;
	}
	.schedule__eyebrow {
		margin: 0 0 var(--so-space-xs);
		font-family: var(--so-text-eyebrow-family);
		font-size: var(--so-text-eyebrow-size);
		line-height: var(--so-text-eyebrow-line-height);
		font-weight: var(--so-text-eyebrow-weight);
		letter-spacing: var(--so-text-eyebrow-tracking);
		text-transform: var(--so-text-eyebrow-transform);
		color: var(--schedule-label);
	}
	.schedule__heading {
		margin: 0;
		max-inline-size: 22em;
		font-family: var(--so-text-h2-family);
		font-size: var(--so-text-h2-size);
		line-height: var(--so-text-h2-line-height);
		font-weight: var(--so-text-h2-weight);
		letter-spacing: var(--so-text-h2-tracking);
		text-wrap: balance;
	}
	.schedule__lead {
		margin: var(--so-space-sm) 0 0;
		max-inline-size: 34em;
		font-family: var(--so-text-lead-family);
		font-size: var(--so-text-lead-size);
		line-height: var(--so-text-lead-line-height);
		font-weight: var(--so-text-lead-weight);
		color: var(--schedule-quiet);
		text-wrap: balance;
	}

	.schedule__aside {
		display: grid;
		justify-items: start;
	}
	:where(.schedule__aside) :global(.schedule__link) {
		min-block-size: 44px;
		margin-block-start: var(--so-space-xs);
	}
	:where(.schedule--layout-default .schedule__aside) :global(.schedule__link) {
		padding-inline: 0;
	}
	:where(.schedule--layout-masthead .schedule__aside) :global(.schedule__link) {
		margin-block-start: var(--so-space-md);
	}

	.schedule__body {
		display: grid;
		justify-items: start;
		gap: var(--so-space-2xl);
	}

	/* An empty week says so, between dotted rules, with its way to ask under it. */
	.schedule__empty {
		display: grid;
		justify-items: start;
		gap: var(--so-space-sm);
		inline-size: 100%;
		padding-block: var(--so-space-lg);
		border-block: 1px dotted var(--schedule-rule);
	}
	.schedule__empty-text {
		margin: 0;
		max-inline-size: 30em;
		font-family: var(--so-text-h3-family);
		font-size: var(--so-text-h3-size);
		line-height: var(--so-text-h3-line-height);
		font-style: italic;
		color: var(--schedule-quiet);
	}
	:where(.schedule__empty) :global(.schedule__empty-action) {
		min-block-size: 44px;
		display: inline-flex;
		align-items: center;
		padding-inline: 0;
	}

	/* A day: its date, then its rows. */
	.schedule__day {
		display: grid;
		gap: var(--so-space-md);
		inline-size: 100%;
	}
	.schedule__day-heading {
		margin: 0;
		font-family: var(--so-text-menu-category-family, var(--so-text-h3-family));
		font-size: var(--so-text-menu-category-size, var(--so-text-h3-size));
		line-height: var(--so-text-menu-category-line-height, var(--so-text-h3-line-height));
		font-weight: var(--so-text-menu-category-weight, var(--so-text-h3-weight));
		letter-spacing: var(--so-text-menu-category-tracking, var(--so-text-h3-tracking));
		text-wrap: balance;
	}
	.schedule__items {
		display: grid;
		gap: 0;
		list-style: none;
		margin: 0;
		padding: 0;
	}

	/* A row, on a narrow box a stack on a dotted hairline, as a menu's dishes are: the time, the stop and what is there,
	   the place and the way to it. */
	.schedule__item {
		display: grid;
		justify-items: start;
		row-gap: var(--so-space-2xs);
		padding-block: var(--so-space-sm);
		border-block-start: 1px dotted var(--schedule-rule);
	}
	.schedule__item:where(:first-child) {
		padding-block-start: 0;
		border-block-start: 0;
	}
	/* Times in the reading face, figures of one width, so a column of times lines up and reads as a time, not a label. */
	.schedule__time {
		margin: 0;
		font-family: var(--so-text-body-family);
		font-size: var(--so-text-body-size);
		line-height: 1.35;
		font-weight: var(--so-text-button-weight);
		font-variant-numeric: tabular-nums;
		color: var(--schedule-label);
	}
	.schedule__what {
		display: grid;
		justify-items: start;
		row-gap: var(--so-space-2xs);
		min-inline-size: 0;
	}
	.schedule__title {
		margin: 0;
		font-family: var(--so-text-menu-item-family, var(--so-text-h3-family));
		font-size: var(--so-text-menu-item-size, var(--so-text-h3-size));
		line-height: var(--so-text-menu-item-line-height, var(--so-text-h3-line-height));
		font-weight: var(--so-text-menu-item-weight, var(--so-text-h3-weight));
		letter-spacing: var(--so-text-menu-item-tracking, var(--so-text-h3-tracking));
		text-wrap: balance;
	}
	.schedule__details {
		margin: 0;
		max-inline-size: 30em;
		color: var(--schedule-quiet);
		text-wrap: pretty;
	}
	.schedule__where {
		display: grid;
		justify-items: start;
		min-inline-size: 0;
		margin-block-start: var(--so-space-xs);
	}
	.schedule__place {
		display: flex;
		gap: var(--so-space-xs);
		margin: 0;
	}
	.schedule__place::before {
		content: '';
		flex: none;
		inline-size: var(--so-space-2xs);
		block-size: var(--so-space-2xs);
		margin-block-start: calc((1lh - var(--so-space-2xs)) / 2);
		background-color: var(--schedule-mark);
	}
	:where(.schedule__item) :global(.schedule__directions) {
		min-block-size: 44px;
		display: inline-flex;
		align-items: center;
		/* Under the place's own words, past its mark. */
		margin-inline-start: calc(var(--so-space-2xs) + var(--so-space-xs));
		max-inline-size: calc(100% - var(--so-space-2xs) - var(--so-space-xs));
		padding-inline: 0;
	}

	:where(.schedule__where:not(:has(.schedule__place)), .schedule--layout-painted, .schedule--layout-stops, .schedule--layout-poster) :global(.schedule__directions) {
		margin-inline-start: 0;
		max-inline-size: 100%;
	}

	/* On a narrow box the default layout sets each stop as the masthead does: the stop and its time on one line, the
	   time in ink at the end, the note and the place under them. Rust stays the date's. */
	@container (max-width: 39.99rem) {
		:where(.schedule--layout-default) .schedule__body {
			gap: var(--so-space-lg);
		}
		:where(.schedule--layout-default) .schedule__day {
			gap: var(--so-space-xs);
			padding-block-start: var(--so-space-md);
			border-block-start: 1px solid var(--schedule-day-rule);
		}
		:where(.schedule--layout-default) .schedule__day-heading {
			color: var(--schedule-label);
		}
		:where(.schedule--layout-default) .schedule__day-heading::after {
			display: none;
		}
		:where(.schedule--layout-default) .schedule__item {
			grid-template-columns: minmax(0, 1fr) fit-content(48%);
			column-gap: var(--so-space-md);
			row-gap: 0;
			align-items: baseline;
		}
		:where(.schedule--layout-default) .schedule__time {
			grid-column: 2;
			grid-row: 1;
			color: inherit;
			text-align: end;
		}
		:where(.schedule--layout-default) .schedule__what {
			display: contents;
		}
		:where(.schedule--layout-default) .schedule__title {
			grid-column: 1;
			grid-row: 1;
		}
		:where(.schedule--layout-default) .schedule__details,
		:where(.schedule--layout-default) .schedule__where {
			grid-column: 1 / -1;
			margin-block-start: var(--so-space-2xs);
		}
	}

	/* From a tablet's width the cards open into rows on dotted hairlines (time, stop, place), each day opened by a
	   rule of its own, so two days never meet as a pair of rules. */
	@container (min-width: 40rem) {
		:where(.schedule--layout-default) .schedule__body {
			gap: 0;
		}
		:where(.schedule--layout-default) .schedule__day {
			padding-block: var(--so-space-lg);
			border-block-start: 1px solid var(--schedule-day-rule);
		}
		:where(.schedule--layout-default) .schedule__day:where(:last-of-type) {
			border-block-end: 1px solid var(--schedule-day-rule);
		}
		:where(.schedule--layout-default) .schedule__items {
			gap: 0;
		}
		:where(.schedule--layout-default) .schedule__item {
			grid-template-columns: 10rem minmax(0, 1fr) minmax(0, 15rem);
			column-gap: var(--so-space-lg);
			align-items: start;
			padding: var(--so-space-sm) 0;
			border: 0;
			border-radius: 0;
			background: none;
		}
		:where(.schedule--layout-default) .schedule__item:where(:not(:last-child)) {
			border-block-end: 1px dotted var(--schedule-rule);
		}
		:where(.schedule--layout-default) .schedule__item:where(:first-child) {
			padding-block-start: 0;
		}
		:where(.schedule--layout-default) .schedule__item:where(:last-child) {
			padding-block-end: 0;
		}
		:where(.schedule--layout-default) :global(.schedule__action) {
			margin-block-start: var(--so-space-xl);
		}
		:where(.schedule--layout-default) .schedule__time {
			grid-column: 1;
			padding-block-start: 0.15em;
		}
		:where(.schedule--layout-default) .schedule__what {
			grid-column: 2;
		}
		/* A row with no time (a closed day, an all-day note) starts at the row's edge, not after an empty time track. */
		:where(.schedule--layout-default .schedule__item:not(:has(> .schedule__time))) .schedule__what {
			grid-column: 1 / span 2;
		}
		:where(.schedule--layout-default) .schedule__where {
			grid-column: 3;
			margin-block-start: 0;
			padding-block-start: 0.15em;
		}
	}
	/* Wide: the day moves into a rail at the start, its rows beside it. A schedule that names no day keeps no rail. */
	@container (min-width: 56rem) {
		:where(.schedule--layout-default) .schedule__day {
			grid-template-columns: 13rem minmax(0, 1fr);
			column-gap: var(--so-grid-gutter, var(--so-space-lg));
			align-items: start;
		}
		:where(.schedule--layout-default) .schedule__items {
			grid-column: 2;
		}
		:where(.schedule--layout-default.schedule--undated) .schedule__day {
			grid-template-columns: minmax(0, 1fr);
		}
		:where(.schedule--layout-default.schedule--undated) .schedule__items {
			grid-column: 1;
		}
	}

	/* ---- The masthead layout: the week as the page's opening. ---- */
	.schedule:where(.schedule--layout-masthead) {
		padding-block-start: clamp(var(--so-space-xl), 4vw, var(--so-space-2xl));
	}
	/* The masthead's intro sits close to its timetable on a phone, so more of the week is on the first screen. */
	:where(.schedule--layout-masthead) .schedule__intro {
		margin-block-end: var(--so-space-lg);
	}
	:where(.schedule--layout-masthead) .schedule__heading {
		max-inline-size: 15em;
		font-family: var(--so-text-display-family);
		font-size: var(--so-text-display-size);
		line-height: var(--so-text-display-line-height);
		font-weight: var(--so-text-display-weight);
		letter-spacing: var(--so-text-display-tracking);
	}
	/* A long heading (a sentence rather than a name) steps down to the first heading's size, so it stays a heading
	   rather than a wall of display type. */
	:where(.schedule--layout-masthead.schedule--long-heading) .schedule__heading {
		max-inline-size: 22em;
		font-size: var(--so-text-h1-size);
		line-height: var(--so-text-h1-line-height);
	}
	/* The masthead rule over the timetable: 2 px ink over a 1 px hairline. */
	:where(.schedule--layout-masthead) .schedule__body {
		position: relative;
		gap: 0;
		border-block-start: 2px solid currentColor;
		padding-block-start: var(--so-space-2xs);
	}
	:where(.schedule--layout-masthead) .schedule__body::before {
		content: '';
		position: absolute;
		inset-inline: 0;
		inset-block-start: 3px;
		border-block-start: 1px solid var(--schedule-rule);
	}
	:where(.schedule--layout-masthead) .schedule__empty {
		border-block-start: 0;
	}
	/* A day: its name over its stop and time, the place under them; days part on dotted hairlines. */
	:where(.schedule--layout-masthead) .schedule__day {
		gap: var(--so-space-2xs);
		padding-block: var(--so-space-sm);
		border-block-end: 1px dotted var(--schedule-rule);
	}
	:where(.schedule--layout-masthead) .schedule__day-heading {
		font-family: var(--so-text-h3-family);
		font-size: var(--so-text-menu-item-size, var(--so-text-h3-size));
		line-height: 1.25;
		font-weight: var(--so-text-h3-weight);
		color: var(--schedule-label);
	}
	:where(.schedule--layout-masthead) .schedule__items {
		gap: var(--so-space-xs);
	}
	:where(.schedule--layout-masthead) .schedule__item {
		/* A long time (split hours, a note on it) takes at most a little under half the row; the stop keeps the rest. */
		grid-template-columns: minmax(0, 1fr) fit-content(45%);
		column-gap: var(--so-space-md);
		row-gap: 0;
		align-items: baseline;
		padding: 0;
		border: 0;
		border-radius: 0;
		background: none;
	}
	/* Two stops on one day part on a dotted hairline, so each directions link plainly belongs to the stop above it. */
	:where(.schedule--layout-masthead .schedule__item) + .schedule__item {
		padding-block-start: var(--so-space-xs);
		border-block-start: 1px dotted var(--schedule-rule);
	}
	:where(.schedule--layout-masthead) .schedule__time {
		grid-column: 2;
		grid-row: 1;
		color: inherit;
		text-align: end;
	}
	/* On a narrow box the stop and its time share the first line, and a note takes the whole row under them. */
	:where(.schedule--layout-masthead) .schedule__what {
		display: contents;
	}
	:where(.schedule--layout-masthead) .schedule__title {
		grid-column: 1;
		grid-row: 1;
	}
	:where(.schedule--layout-masthead) .schedule__details {
		grid-column: 1 / -1;
		margin-block-start: var(--so-space-2xs);
	}
	:where(.schedule--layout-masthead) .schedule__where {
		grid-column: 1 / -1;
		margin-block-start: var(--so-space-2xs);
	}
	:where(.schedule--layout-masthead) :global(.schedule__action) {
		margin-block-start: var(--so-space-lg);
	}

	/* On a phone the week's one filled action spans the column, as Cruet's heroes set their actions. */
	@container (max-width: 39.99rem) {
		:where(.schedule--layout-masthead) .schedule__aside {
			justify-items: stretch;
		}
		:where(.schedule--layout-masthead .schedule__aside) :global(.schedule__link) {
			inline-size: 100%;
			justify-content: center;
		}
	}

	/* A day with one stop opens on its day and time together, the stop and its street under them, so the week is read
	   down its days and hours first (the poster reads the same way). */
	@container (max-width: 35.99rem) {
		:where(.schedule--layout-masthead) .schedule__day:where(:has(.schedule__time):not(:has(.schedule__item + .schedule__item), .schedule__day--bare)) {
			grid-template-columns: minmax(0, 1fr) auto;
			grid-template-rows: repeat(3, auto);
			row-gap: 0;
			column-gap: var(--so-space-md);
			align-items: baseline;
		}
		:where(.schedule--layout-masthead .schedule__day:has(.schedule__time):not(:has(.schedule__item + .schedule__item), .schedule__day--bare)) .schedule__day-heading {
			grid-area: 1 / 1;
		}
		:where(.schedule--layout-masthead .schedule__day:has(.schedule__time):not(:has(.schedule__item + .schedule__item), .schedule__day--bare)) :is(.schedule__items, .schedule__item) {
			display: grid;
			grid-area: 1 / 1 / span 3 / -1;
			grid-template: subgrid / subgrid;
			align-items: baseline;
		}
		:where(.schedule--layout-masthead .schedule__day:has(.schedule__time):not(:has(.schedule__item + .schedule__item), .schedule__day--bare)) .schedule__what {
			display: block;
			grid-area: 2 / 1 / auto / -1;
		}
		:where(.schedule--layout-masthead .schedule__day:has(.schedule__time):not(:has(.schedule__item + .schedule__item), .schedule__day--bare)) .schedule__where {
			grid-area: 3 / 1 / auto / -1;
		}
	}

	/* Wide: the heading at the start and its supporting text beside it, over one line of the timetable per day. */
	@container (min-width: 48rem) {
		:where(.schedule--layout-masthead) .schedule__intro {
			margin-block-end: var(--so-space-xl);
			grid-template-columns: calc((100% - var(--so-grid-gutter, var(--so-space-xl))) * var(--schedule-heading-split) / 11) minmax(0, 1fr);
			column-gap: var(--so-grid-gutter, var(--so-space-xl));
			align-items: end;
		}
		:where(.schedule--layout-masthead) .schedule__title-side {
			display: block;
			justify-self: stretch;
			min-inline-size: 0;
		}
		:where(.schedule--layout-masthead) .schedule__aside {
			grid-column: 2;
			justify-self: stretch;
			align-self: end;
		}
		:where(.schedule--layout-masthead) .schedule__lead {
			margin: 0;
			font-size: var(--so-text-body-size);
			line-height: var(--so-text-body-line-height);
		}
	}
	/* From a tablet's box (the section's padding leaves a 768 px screen about 44rem) each stop takes one line: its time,
	   its name and its street, so the week reads across rather than as a phone's stacked rows. */
	@container (min-width: 40rem) {
		/* The day's track holds the longest weekday whole at the display size, with room for a wider fallback face or
		   larger text, so Wednesday never breaks mid-word. */
		:where(.schedule--layout-masthead) .schedule__day {
			gap: var(--so-space-xs);
			padding-block: var(--so-space-md);
		}
		:where(.schedule--layout-masthead) .schedule__day-heading {
			font-size: var(--so-text-menu-category-size, var(--so-text-h3-size));
			color: inherit;
		}
		/* The stop and its street share the row, so the street is read beside the stop and not at the page's far edge. */
		:where(.schedule--layout-masthead) .schedule__item {
			grid-template-columns: 10rem minmax(0, 1fr) minmax(0, 1fr);
			column-gap: var(--so-space-lg);
		}
		:where(.schedule--layout-masthead) .schedule__time {
			grid-column: 1;
			text-align: start;
		}
		:where(.schedule--layout-masthead) .schedule__what {
			display: grid;
			grid-column: 2;
			grid-row: 1;
		}
		:where(.schedule--layout-masthead .schedule__item:not(:has(> .schedule__time))) .schedule__what {
			grid-column: 1 / span 2;
		}
		:where(.schedule--layout-masthead) .schedule__details {
			margin-block-start: 0;
		}
		:where(.schedule--layout-masthead) .schedule__where {
			grid-column: 3;
			grid-row: 1;
			margin-block-start: 0;
		}
	}
	/* From a wide box the days stand in a rail of their own beside the stops; below it a day heads its stops, so a
	   tablet's row keeps its room for the stop's name and note. */
	@container (min-width: 56rem) {
		:where(.schedule--layout-masthead) .schedule__day {
			grid-template-columns: 14rem minmax(0, 1fr);
			column-gap: var(--so-space-lg);
			align-items: baseline;
		}
		:where(.schedule--layout-masthead) .schedule__items {
			grid-column: 2;
		}
		:where(.schedule--layout-masthead.schedule--undated) .schedule__day {
			grid-template-columns: minmax(0, 1fr);
		}
		:where(.schedule--layout-masthead.schedule--undated) .schedule__items {
			grid-column: 1;
		}
	}

	/*
	 * The masthead with a picture: the heading and the week at the start, a tall picture beside them from the header down
	 * to the strip, and the strip closing the opening with the supporting text and the actions.
	 */
	.schedule:where(.schedule--pictured) {
		padding-block-end: 0;
	}
	:where(.schedule--pictured) .schedule__inner {
		container-type: normal;
		padding-block-end: var(--so-space-lg);
	}
	:where(.schedule--pictured) :is(.schedule__body, .schedule__intro) {
		container-type: inline-size;
		justify-items: stretch;
	}
	:where(.schedule--pictured) .schedule__heading {
		font-size: min(var(--so-text-display-size), 15.5cqi);
		text-wrap: balance;
	}
	.schedule__figure {
		margin: 0;
		min-inline-size: 0;
	}
	:where(.schedule__figure) :global(.schedule__image) {
		display: block;
		inline-size: 100%;
		block-size: 100%;
		aspect-ratio: 4 / 3;
		object-fit: cover;
	}
	/* Below desktop the heading stands beside a tall slice of the picture that runs to the page's corner, and the week
	   starts right under them, so several days of it are on a phone's first screen. */
	@media (max-width: 1023.98px) {
		.schedule:where(.schedule--pictured) {
			padding-block-start: 0;
		}
		.schedule__side {
			display: contents;
		}
		:where(.schedule--pictured) .schedule__inner {
			display: grid;
			grid-template-columns: minmax(0, 5fr) minmax(0, 4fr);
			column-gap: var(--so-space-md);
		}
		:where(.schedule--pictured) .schedule__intro {
			align-self: end;
			margin-block: var(--so-space-lg) var(--so-space-md);
		}
		:where(.schedule--pictured) .schedule__heading {
			font-size: min(var(--so-text-display-size), 29cqi);
		}
		:where(.schedule--pictured.schedule--long-heading) .schedule__heading {
			font-size: min(var(--so-text-h2-size), 15cqi);
		}
		:where(.schedule--pictured) .schedule__body {
			grid-column: 1 / -1;
		}
		.schedule__figure {
			position: relative;
			grid-row: 1;
			grid-column: 2;
			min-block-size: 11rem;
			margin-inline-end: calc(var(--so-container-gutter) * -1);
		}
		:where(.schedule__figure) :global(.schedule__image) {
			position: absolute;
			inset: 0;
			aspect-ratio: auto;
			object-position: 50% 45%;
		}
		.schedule__body:where(.schedule--pictured *):where(:first-child) {
			grid-row: 2;
		}
	}
	.schedule__strip {
		--strip-ink: var(--so-color-on-service, var(--so-color-on-brand));
		--strip-ground: var(--so-color-service, var(--so-color-brand));
		--so-surface-ink: var(--so-color-service-action, var(--so-color-on-brand));
		--so-surface-ink-text: var(--so-color-on-service-action, var(--so-color-brand-strong));
		--so-surface-ink-hover: color-mix(in srgb, var(--so-surface-ink) 88%, var(--strip-ground));
		--so-surface-ink-secondary: var(--strip-ink);
		--so-surface-ink-secondary-edge: color-mix(in srgb, var(--strip-ink) 62%, transparent);
		background-color: var(--strip-ground);
		color: var(--strip-ink);
	}
	.schedule__strip-inner {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: var(--so-space-md) var(--so-space-xl);
		inline-size: 100%;
		max-inline-size: calc(var(--so-container-content) + 2 * var(--so-container-gutter));
		margin-inline: auto;
		padding: var(--so-space-lg) var(--so-container-gutter);
	}
	:where(.schedule__strip) .schedule__lead {
		flex: 1 1 20rem;
		margin: 0;
		font-weight: var(--so-text-button-weight);
		color: inherit;
	}
	.schedule__strip-actions {
		display: flex;
		flex-wrap: wrap;
		gap: var(--so-space-sm);
	}
	:where(.schedule--layout-masthead .schedule__strip-actions) :global(.schedule__action) {
		margin-block-start: 0;
	}
	@media (max-width: 767.98px) {
		.schedule__strip-actions {
			flex: 1 1 100%;
			flex-direction: column;
		}
		:where(.schedule__strip-actions) > :global(.so-btn) {
			inline-size: 100%;
		}
	}
	@media (min-width: 1024px) {
		.schedule:where(.schedule--pictured) {
			padding-block-start: 0;
		}
		:where(.schedule--pictured) .schedule__inner {
			display: grid;
			grid-template-columns: calc((100% - var(--so-space-2xl)) * var(--schedule-split) / 12) minmax(0, 1fr);
			min-block-size: clamp(30rem, 100svh - 10.4rem, 39.6rem);
			column-gap: var(--so-space-2xl);
			padding-block-end: 0;
		}
		.schedule__side {
			min-inline-size: 0;
		}
		:where(.schedule--pictured) .schedule__intro {
			margin-block: var(--so-space-lg) var(--so-space-md);
		}
		:where(.schedule--pictured) .schedule__body {
			align-content: start;
			margin-block-end: var(--so-space-lg);
		}
		/* The picture runs from the header to the strip and on to the page's own edge. */
		.schedule__figure {
			position: relative;
			grid-column: 2;
			margin: 0;
			margin-inline-end: calc((100vw - min(100vw, var(--so-container-content) + 2 * var(--so-container-gutter))) / -2 - var(--so-container-gutter));
		}
		:where(.schedule__figure) :global(.schedule__image) {
			position: absolute;
			inset: 0;
			aspect-ratio: auto;
		}
		.schedule:where(.schedule--pictured) {
			overflow-x: clip;
		}
	}
	/* Beside its picture a day takes one line: the day, the time, then the stop over its street. */
	@container (min-width: 36rem) {
		:where(.schedule--pictured) .schedule__day {
			grid-template-columns: 9.5rem minmax(0, 1fr);
			column-gap: var(--so-space-md);
			align-items: baseline;
			padding-block: var(--so-space-xs);
		}
		:where(.schedule--pictured) .schedule__day-heading {
			font-size: var(--so-text-menu-item-size, var(--so-text-h3-size));
			color: inherit;
		}
		:where(.schedule--pictured) .schedule__items {
			grid-column: 2;
		}
		:where(.schedule--pictured) .schedule__item {
			grid-template-columns: 9.5rem minmax(0, 1fr);
			column-gap: var(--so-space-md);
		}
		:where(.schedule--pictured) .schedule__time {
			grid-row: 1 / span 2;
			grid-column: 1;
			text-align: start;
		}
		:where(.schedule--pictured) .schedule__what {
			display: grid;
			grid-row: 1;
			grid-column: 2;
		}
		/* A day with no time (Closed) says so where the time would stand. */
		:where(.schedule--pictured .schedule__item:not(:has(> .schedule__time))) .schedule__what {
			grid-column: 1 / -1;
		}
		:where(.schedule--pictured) .schedule__where {
			grid-row: 2;
			grid-column: 2;
			margin-block-start: 0;
		}
		:where(.schedule--pictured) .schedule__place::before {
			content: none;
		}
		:where(.schedule--pictured) :is(.schedule__place, .schedule__details) {
			font-size: var(--so-text-small-size);
			line-height: 1.3;
			color: var(--schedule-quiet);
		}
	}

	/* ---- The painted layout: a sign on the side of the truck, and the week on paper under it. ---- */
	.schedule:where(.schedule--layout-painted) {
		--paint-ground: var(--so-color-opening, var(--so-color-inverse));
		--paint-shadow: color-mix(in srgb, var(--paint-ground) 52%, var(--so-color-inverse));
		padding-block-end: 0;
		overflow-x: clip;
	}
	:where(.schedule--layout-painted) .schedule__heading {
		inline-size: fit-content;
		font-size: min(calc(var(--so-text-display-size) * 1.1), 14.4cqi);
		line-height: 0.98;
		color: var(--schedule-label);
		text-shadow: 0.04em 0.05em 0 var(--paint-shadow);
		transform: rotate(-2deg) skewX(-6deg);
		transform-origin: 0 50%;
	}
	/* Leave the uphill end clear of the eyebrow even when its words fill the line. */
	:where(.schedule--layout-painted .schedule__eyebrow) + .schedule__heading {
		margin-block-start: clamp(var(--so-space-2xs), 3.5%, var(--so-space-xl));
	}
	:where(.schedule--layout-painted) .schedule__heading:where(:dir(rtl)) {
		transform: rotate(2deg);
		transform-origin: 100% 50%;
		line-height: 1.18;
	}
	/* One stroke of the same brush, thin where it starts and lifted at its end. */
	:where(.schedule--layout-painted) .schedule__heading::after {
		content: '';
		display: block;
		inline-size: 92%;
		block-size: 0.1em;
		margin-block-start: 0.1em;
		margin-inline-start: 6%;
		background-color: currentColor;
		clip-path: polygon(0 62%, 55% 22%, 100% 0, 97% 46%, 52% 78%, 3% 100%);
	}
	:where(.schedule--layout-painted.schedule--long-heading) .schedule__heading {
		font-size: min(var(--so-text-h1-size), 12cqi);
		line-height: 1.04;
	}
	/* The paper runs on to the window's edges; the picture stands over it. */
	:where(.schedule--layout-painted) .schedule__body {
		/* A link on the week is on paper, even when the heading above it is reversed. */
		--so-surface-ink: initial;
		--so-surface-ink-text: initial;
		--so-surface-ink-secondary: initial;
		--so-surface-ink-secondary-edge: initial;
		--schedule-rule: color-mix(in srgb, currentColor 24%, transparent);
		--schedule-quiet: var(--so-color-muted);
		--schedule-label: var(--so-color-brand);
		border: 0;
		border-image: conic-gradient(var(--so-color-surface-alt) 0 0) 0 fill / 0 / 0 100vw;
		padding-block: var(--so-space-sm);
		color: var(--so-color-text);
	}
	:where(.schedule--layout-painted) .schedule__body::before {
		content: none;
	}
	:where(.schedule--layout-painted) .schedule__day {
		padding-block: calc(var(--so-space-md) * 0.86);
		border-block-end: 1px solid var(--schedule-rule);
	}
	.schedule__day:where(.schedule--layout-painted *):where(:last-child) {
		border-block-end: 0;
	}
	:where(.schedule--layout-painted) .schedule__day-heading {
		color: var(--schedule-label);
	}
	:where(.schedule--layout-painted) .schedule__time {
		font-size: var(--so-text-body-size);
		font-weight: var(--so-text-button-weight);
		font-variant-numeric: tabular-nums;
	}
	:where(.schedule--layout-painted) .schedule__place::before {
		content: none;
	}
	:where(.schedule--layout-painted) .schedule__place {
		font-size: var(--so-text-body-size);
		line-height: 1.35;
		color: var(--schedule-quiet);
	}
	/* What is said about a stop follows its street. */
	:where(.schedule--layout-painted) .schedule__details {
		font-size: calc(var(--so-text-body-size) * 0.94);
		line-height: 1.35;
		font-weight: var(--so-text-button-weight);
		color: var(--schedule-label);
	}
	:where(.schedule--layout-painted) .schedule__what:where(:has(.schedule__details)) {
		display: contents;
	}
	:where(.schedule--layout-painted) .schedule__strip {
		--strip-ink: var(--so-color-on-inverse);
		--strip-ground: var(--so-color-inverse);
		--so-surface-ink: var(--strip-ink);
		--so-surface-ink-text: var(--strip-ground);
		--so-surface-ink-hover: color-mix(in srgb, var(--strip-ink) 88%, var(--strip-ground));
		--so-surface-ink-secondary: var(--strip-ink);
		--so-surface-ink-secondary-edge: color-mix(in srgb, var(--strip-ink) 62%, transparent);
	}
	:where(.schedule--layout-painted .schedule__strip) .schedule__lead {
		font-weight: var(--so-text-body-weight);
		color: color-mix(in srgb, currentColor 88%, transparent);
	}
	:where(.schedule--layout-painted) .schedule__strip-actions {
		align-items: center;
		gap: var(--so-space-sm) var(--so-space-lg);
	}
	:where(.schedule--layout-painted .schedule__strip) :global(.schedule__action) {
		color: inherit;
	}
	@media (max-width: 1023.98px) {
		:where(.schedule--layout-painted.schedule--pictured) .schedule__inner {
			grid-template-columns: minmax(0, 3fr) minmax(0, 2fr);
			column-gap: var(--so-space-sm);
			padding-block-end: 0;
		}
		:where(.schedule--layout-painted.schedule--pictured) .schedule__intro {
			align-self: center;
			margin-block: var(--so-space-lg);
		}
		:where(.schedule--layout-painted.schedule--pictured) .schedule__heading {
			font-size: min(calc(var(--so-text-display-size) * 1.4), 24cqi);
		}
		:where(.schedule--layout-painted.schedule--pictured.schedule--long-heading) .schedule__heading {
			font-size: min(var(--so-text-h2-size), 15cqi);
		}
		:where(.schedule--layout-painted .schedule__figure) :global(.schedule__image) {
			object-position: 50% 72%;
		}
		:where(.schedule--layout-painted) .schedule__strip-actions {
			flex: 1 1 100%;
			flex-direction: row;
		}
		:where(.schedule--layout-painted .schedule__strip-actions) > :global(.so-btn) {
			inline-size: auto;
		}
	}
	@media (min-width: 1024px) {
		:where(.schedule--layout-painted.schedule--pictured) .schedule__inner {
			min-block-size: clamp(34rem, 100svh - 9.6rem, 44rem);
		}
		:where(.schedule--layout-painted.schedule--pictured) .schedule__side {
			display: flex;
			flex-direction: column;
		}
		:where(.schedule--layout-painted.schedule--pictured) .schedule__intro {
			margin-block: clamp(1.75rem, 3vw, 2.75rem) clamp(1.5rem, 2.4vw, 2.25rem);
		}
		:where(.schedule--layout-painted.schedule--pictured) .schedule__body {
			flex: 1;
			align-content: space-evenly;
			margin-block-end: 0;
		}
	}
	@container (max-width: 35.99rem) {
		.schedule__details:where(.schedule--layout-painted .schedule__day:has(.schedule__time) *) {
			grid-area: 4 / 1 / auto / -1;
		}
		.schedule__title:where(.schedule--layout-painted .schedule__day:has(.schedule__time):not(:has(.schedule__item + .schedule__item), .schedule__day--bare) .schedule__what:has(.schedule__details) *) {
			grid-area: 2 / 1 / auto / -1;
		}
		.schedule__day:where(.schedule--layout-painted *):where(:has(.schedule__details):has(.schedule__time):not(:has(.schedule__item + .schedule__item), .schedule__day--bare)) {
			grid-template-rows: repeat(4, auto);
		}
		:where(.schedule--layout-painted .schedule__day:has(.schedule__details):has(.schedule__time):not(:has(.schedule__item + .schedule__item), .schedule__day--bare)) :is(.schedule__items, .schedule__item) {
			grid-area: 1 / 1 / span 4 / -1;
		}
		/* A closed day says so on its own line, across from its name. */
		.schedule__day:where(.schedule--layout-painted *):where(:not(:has(.schedule__time, .schedule__details, .schedule__where)):not(.schedule__day--bare)) {
			grid-template-columns: minmax(0, 1fr) auto;
			align-items: baseline;
		}
		.schedule__item:where(.schedule--layout-painted .schedule__day:not(:has(.schedule__time, .schedule__details, .schedule__where)):not(.schedule__day--bare) *) {
			display: block;
		}
	}
	@container (min-width: 40rem) {
		:where(.schedule--layout-painted:not(.schedule--pictured)) .schedule__what:where(:has(.schedule__details)) {
			display: grid;
		}
	}
	@container (min-width: 36rem) {
		:where(.schedule--layout-painted.schedule--pictured) .schedule__day {
			grid-template-columns: 9.75rem minmax(0, 1fr);
			padding-block: calc(var(--so-space-md) * 0.8);
		}
		:where(.schedule--layout-painted.schedule--pictured) .schedule__day-heading {
			color: var(--schedule-label);
		}
		:where(.schedule--layout-painted.schedule--pictured) .schedule__item {
			grid-template-columns: 9.5rem minmax(0, 1fr);
		}
		:where(.schedule--layout-painted.schedule--pictured) .schedule__time {
			grid-row: 1;
		}
		:where(.schedule--layout-painted.schedule--pictured) .schedule__title {
			grid-row: 1;
			grid-column: 2;
		}
		:where(.schedule--layout-painted.schedule--pictured .schedule__item:not(:has(> .schedule__time))) .schedule__title {
			grid-column: 1 / -1;
		}
		:where(.schedule--layout-painted.schedule--pictured) .schedule__place {
			font-size: var(--so-text-body-size);
			line-height: 1.35;
		}
		:where(.schedule--layout-painted.schedule--pictured) .schedule__details {
			grid-row: 3;
			grid-column: 2;
			font-size: calc(var(--so-text-body-size) * 0.94);
			color: var(--schedule-label);
		}
	}

	/* Parked: the truck's wheels stand on the week, and its title is lettered in its own red beside it. */
	.schedule:where(.schedule--parked) {
		--paint-ground: var(--so-color-service, var(--so-color-brand));
		--schedule-label: var(--so-color-on-service, var(--so-color-on-brand));
		--so-surface-ink: var(--so-color-service-action, var(--so-color-on-brand));
		--so-surface-ink-text: var(--so-color-on-service-action, var(--so-color-brand-strong));
		--so-surface-ink-hover: color-mix(in srgb, var(--so-surface-ink) 88%, var(--paint-ground));
		--so-surface-ink-secondary: currentColor;
		--so-surface-ink-secondary-edge: color-mix(in srgb, currentColor 62%, transparent);
		--paint-shadow: color-mix(in srgb, var(--so-color-on-service, var(--so-color-on-brand)) 22%, var(--paint-ground));
		background-color: var(--paint-ground);
		color: var(--so-color-on-service, var(--so-color-on-brand));
	}
	:where(.schedule--parked) .schedule__intro {
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(0, 1.1fr);
		column-gap: var(--so-space-sm);
		align-items: end;
		margin-block: var(--so-space-sm) 0;
	}
	:where(.schedule--parked) .schedule__title-side {
		grid-area: 1 / 1;
		display: block;
		min-inline-size: 0;
		padding-block-end: var(--so-space-sm);
	}
	:where(.schedule--parked) .schedule__heading {
		color: inherit;
		font-size: min(calc(var(--so-text-display-size) * 1.05), 11.5cqi);
	}
	:where(.schedule--parked.schedule--long-heading) .schedule__heading {
		font-size: min(var(--so-text-h1-size), 7.5cqi);
		line-height: 1.04;
	}
	:where(.schedule--parked) :global(.schedule__vehicle) {
		grid-area: 1 / 2;
		display: block;
		inline-size: 100%;
		block-size: auto;
		max-block-size: min(36cqi, 24rem);
		object-fit: contain;
		object-position: center bottom;
	}
	:where(.schedule--parked) .schedule__aside {
		grid-area: 2 / 1 / auto / -1;
		margin-block: var(--so-space-sm);
	}
	:where(.schedule--parked .schedule__intro) .schedule__lead {
		color: inherit;
	}
	@media (max-width: 1023.98px) {
		:where(.schedule--parked.schedule--pictured) .schedule__inner {
			grid-template-columns: minmax(0, 1fr);
		}
		:where(.schedule--parked.schedule--pictured) .schedule__side {
			display: block;
		}
		:where(.schedule--parked.schedule--pictured) .schedule__intro {
			margin-block: var(--so-space-sm) 0;
		}
		:where(.schedule--parked.schedule--pictured) .schedule__heading {
			font-size: min(calc(var(--so-text-display-size) * 1.05), 11.5cqi);
		}
		:where(.schedule--parked.schedule--pictured.schedule--long-heading) .schedule__heading {
			font-size: min(var(--so-text-h1-size), 7.5cqi);
		}
		:where(.schedule--parked.schedule--pictured) .schedule__figure {
			grid-area: auto;
			margin-inline: calc(-1 * var(--so-container-gutter));
			aspect-ratio: 4 / 3;
		}
	}
	@media (min-width: 1024px) {
		:where(.schedule--parked.schedule--pictured) .schedule__intro {
			margin-block: var(--so-space-sm) 0;
		}
	}

	/* ---- The poster layout: the week to be read from across the road. ---- */
	.schedule:where(.schedule--layout-poster) {
		padding-block: var(--so-space-xl) var(--so-space-2xl);
	}
	:where(.schedule--layout-poster) .schedule__intro {
		margin-block-end: var(--so-space-lg);
	}
	:where(.schedule--layout-poster) .schedule__heading {
		max-inline-size: none;
		font-family: var(--so-text-display-family);
		font-size: min(var(--so-text-display-size) * 1.2, 15cqi);
		line-height: 0.94;
		font-weight: var(--so-text-display-weight);
		letter-spacing: var(--so-text-display-tracking);
	}
	:where(.schedule--layout-poster.schedule--brief-heading) .schedule__heading {
		font-size: min(var(--so-text-display-size) * 1.9, 20cqi);
		line-height: 0.9;
	}
	:where(.schedule--layout-poster.schedule--long-heading) .schedule__heading {
		font-size: min(var(--so-text-display-size), 13cqi);
		line-height: var(--so-text-display-line-height);
	}
	:where(.schedule--layout-poster) .schedule__body {
		gap: 0;
		border-block-start: 4px solid currentColor;
	}
	:where(.schedule--layout-poster) .schedule__day {
		gap: 0;
		padding-block: var(--so-space-md);
		border-block-end: 2px solid currentColor;
	}
	:where(.schedule--layout-poster) .schedule__day-heading,
	:where(.schedule--layout-poster) .schedule__time {
		font-family: var(--so-text-h1-family);
		font-size: min(var(--so-text-h2-size), 9cqi);
		line-height: 1.05;
		font-weight: var(--so-text-h1-weight);
		letter-spacing: var(--so-text-h2-tracking);
		font-variant-numeric: lining-nums;
		color: inherit;
	}
	:where(.schedule--layout-poster) .schedule__item {
		row-gap: 0;
		padding: 0;
		border: 0;
	}
	:where(.schedule--layout-poster .schedule__item) + .schedule__item {
		margin-block-start: var(--so-space-md);
	}
	/* The place first, then the stop's name and its note under it. */
	:where(.schedule--layout-poster) .schedule__where {
		order: 1;
		margin-block-start: var(--so-space-xs);
	}
	:where(.schedule--layout-poster) .schedule__what {
		order: 2;
	}
	:where(.schedule--layout-poster) .schedule__place {
		font-family: var(--so-text-menu-item-family, var(--so-text-h3-family));
		font-size: var(--so-text-h3-size);
		line-height: 1.15;
		font-weight: var(--so-text-h3-weight);
		letter-spacing: var(--so-text-h3-tracking);
	}
	:where(.schedule--layout-poster) .schedule__place::before {
		content: none;
	}
	:where(.schedule--layout-poster) .schedule__what {
		display: block;
	}
	:where(.schedule--layout-poster) .schedule__title {
		display: inline;
		font-family: var(--so-text-body-family);
		font-size: var(--so-text-body-size);
		line-height: var(--so-text-body-line-height);
		font-weight: var(--so-text-button-weight);
		letter-spacing: normal;
	}
	:where(.schedule--layout-poster) .schedule__details {
		display: inline;
	}
	:where(.schedule--layout-poster .schedule__title) + .schedule__details::before {
		content: ' · ';
	}
	/* A day off says so at the day's own size: the one word is the whole row. */
	:where(.schedule--layout-poster .schedule__item:only-child:not(:has(> .schedule__time, > .schedule__where))) .schedule__title {
		font-family: var(--so-text-h1-family);
		font-size: min(var(--so-text-h2-size), 9cqi);
		line-height: 1.05;
		font-weight: var(--so-text-h1-weight);
		letter-spacing: var(--so-text-h2-tracking);
	}
	:where(.schedule--layout-poster) :global(.schedule__action) {
		margin-block-start: var(--so-space-xl);
	}
	@container (min-width: 40rem) {
		:where(.schedule--layout-poster) .schedule__intro {
			grid-template-columns: calc((100% - var(--so-grid-gutter, var(--so-space-xl))) * var(--schedule-heading-split) / 11) minmax(0, 1fr);
			column-gap: var(--so-grid-gutter, var(--so-space-xl));
			align-items: end;
		}
		:where(.schedule--layout-poster) .schedule__title-side {
			display: block;
			justify-self: stretch;
			min-inline-size: 0;
		}
		:where(.schedule--layout-poster) .schedule__aside {
			grid-column: 2;
			justify-self: stretch;
			padding-block-end: var(--so-space-xs);
		}
		:where(.schedule--layout-poster) .schedule__day {
			grid-template-columns: minmax(0, 3fr) minmax(0, 8fr);
			column-gap: var(--so-grid-gutter, var(--so-space-lg));
		}
		:where(.schedule--layout-poster) .schedule__day-heading,
		:where(.schedule--layout-poster) .schedule__time {
			font-size: var(--so-text-h3-size);
		}
		:where(.schedule--layout-poster) .schedule__item {
			grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
			column-gap: var(--so-grid-gutter, var(--so-space-lg));
		}
		:where(.schedule--layout-poster) .schedule__time {
			grid-row: 1 / span 2;
		}
		:where(.schedule--layout-poster .schedule__item:has(> .schedule__time)) :is(.schedule__where, .schedule__what) {
			grid-column: 2;
		}
		:where(.schedule--layout-poster) .schedule__where {
			margin-block-start: 0;
		}
		:where(.schedule--layout-poster.schedule--undated) .schedule__day {
			grid-template-columns: minmax(0, 1fr);
		}
	}
	@container (min-width: 60rem) {
		:where(.schedule--layout-poster) .schedule__day-heading,
		:where(.schedule--layout-poster) .schedule__time {
			font-size: var(--so-text-h2-size);
		}
		:where(.schedule--layout-poster) .schedule__item {
			grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
		}
	}

	/* The stops: the truck on the opening, and the week it drives on a dark ground of its own, the days in its red. */
	.schedule:where(.schedule--layout-stops) {
		padding-block: var(--so-space-md) 0;
		overflow-x: clip;
	}
	:where(.schedule--layout-stops) .schedule__inner {
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(0, 45%);
		align-items: end;
	}
	:where(.schedule--layout-stops) .schedule__intro {
		display: contents;
	}
	:where(.schedule--layout-stops) .schedule__title-side {
		display: block;
		grid-area: 1 / 1;
		padding-block-end: var(--so-space-sm);
	}
	:where(.schedule--layout-stops:not(:has(.schedule__truck))) .schedule__title-side {
		grid-column: 1 / -1;
	}
	:where(.schedule--layout-stops) .schedule__heading {
		font-family: var(--so-text-display-family);
		font-size: min(var(--so-text-display-size), 12cqi);
		line-height: 0.95;
		font-weight: var(--so-text-display-weight);
		letter-spacing: var(--so-text-display-tracking);
	}
	:where(.schedule--layout-stops.schedule--long-heading) .schedule__heading {
		font-size: var(--so-text-h2-size);
		line-height: var(--so-text-h2-line-height);
	}
	:where(.schedule--layout-stops) :global(.schedule__truck) {
		grid-area: 1 / 2;
		display: block;
		inline-size: 100%;
		block-size: auto;
		max-block-size: min(36cqi, 24rem);
		object-fit: contain;
		object-position: center bottom;
	}
	:where(.schedule--layout-stops) .schedule__aside {
		grid-area: 3 / 1 / auto / -1;
		margin: 0;
		padding-block: var(--so-space-md);
	}
	:where(.schedule--layout-stops) .schedule__lead {
		margin: 0;
		font-size: var(--so-text-lead-size);
		line-height: var(--so-text-lead-line-height);
		color: inherit;
	}
	:where(.schedule--layout-stops) .schedule__body {
		--stops-red: var(--so-color-opening, var(--so-color-brand));
		--stops-ground: var(--so-color-inverse);
		--so-surface-ink: var(--so-color-on-inverse);
		--so-surface-ink-text: var(--stops-ground);
		--so-surface-ink-secondary: currentColor;
		--so-surface-ink-secondary-edge: color-mix(in srgb, currentColor 62%, transparent);
		--schedule-quiet: color-mix(in srgb, var(--so-color-on-inverse) 84%, var(--so-color-inverse));
		grid-area: 2 / 1 / auto / -1;
		isolation: isolate;
		display: grid;
		/* Leave the street most of the width, even beside a long, unbroken day or date. */
		grid-template-columns: fit-content(40%) minmax(0, 1fr);
		gap: 0;
		margin-inline: calc(-1 * var(--so-container-gutter));
		color: var(--so-color-on-inverse);
		background-color: var(--stops-ground);
		/* Out to the window's edges, without taking part in the layout. */
		border-image: conic-gradient(var(--stops-ground) 0 0) 0 fill / 0 / 0 100vw;
	}
	:where(.schedule--layout-stops) .schedule__day {
		display: grid;
		grid-column: 1 / -1;
		grid-template-columns: subgrid;
		gap: 0;
		padding: 0;
		border: 0;
	}
	:where(.schedule--layout-stops) .schedule__day-heading {
		padding-block: var(--so-space-xs);
		padding-inline: var(--so-container-gutter) var(--so-space-2xs);
		overflow-wrap: anywhere;
		hyphens: auto;
		background-color: var(--stops-red);
		color: var(--so-color-opening-accent, var(--so-color-accent));
		font-family: var(--so-text-h3-family);
		font-size: var(--so-text-lead-size);
		line-height: 1.3;
		font-weight: var(--so-text-display-weight);
		letter-spacing: var(--so-text-h3-tracking);
	}
	:where(.schedule--layout-stops) .schedule__items {
		display: grid;
		align-content: start;
		gap: var(--so-space-md);
		padding-block: var(--so-space-xs);
		padding-inline: var(--so-space-sm) var(--so-container-gutter);
	}
	:where(.schedule--layout-stops .schedule__day--bare) .schedule__items {
		grid-column: 1 / -1;
		padding-inline-start: var(--so-container-gutter);
	}
	:where(.schedule--layout-stops) .schedule__item {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: var(--so-space-2xs);
		padding: 0;
		border: 0;
	}
	:where(.schedule--layout-stops) .schedule__where {
		order: -1;
		margin: 0;
	}
	:where(.schedule--layout-stops) .schedule__place,
	.schedule__title:where(.schedule--layout-stops .schedule__item:not(:has(.schedule__place)) *) {
		margin: 0;
		font-family: var(--so-text-h3-family);
		font-size: var(--so-text-h3-size);
		line-height: 1.15;
		font-weight: var(--so-text-display-weight);
		letter-spacing: var(--so-text-h3-tracking);
		color: var(--so-color-on-inverse);
		text-wrap: balance;
	}
	:where(.schedule--layout-stops) .schedule__place::before {
		content: none;
	}
	:where(.schedule--layout-stops) .schedule__time {
		font-family: var(--so-text-body-family);
		font-size: var(--so-text-body-size);
		line-height: 1.4;
		font-weight: var(--so-text-button-weight);
		letter-spacing: 0;
		color: var(--so-color-accent);
	}
	:where(.schedule--layout-stops .schedule__item:has(.schedule__place)) .schedule__title {
		font-family: var(--so-text-body-family);
		font-size: var(--so-text-body-size);
		line-height: 1.35;
		font-weight: var(--so-text-button-weight);
		letter-spacing: 0;
		color: var(--so-color-on-inverse);
	}
	:where(.schedule--layout-stops) .schedule__details {
		font-size: var(--so-text-small-size);
		line-height: 1.4;
		color: var(--schedule-quiet);
	}
	:where(.schedule--layout-stops) .schedule__empty,
	:where(.schedule--layout-stops .schedule__body) > :global(.schedule__action) {
		grid-column: 1 / -1;
		justify-self: start;
		inline-size: auto;
		margin: var(--so-space-lg) var(--so-container-gutter);
	}
	:where(.schedule--layout-stops) .schedule__empty-text {
		max-inline-size: 100%;
		text-wrap: pretty;
	}
	:where(.schedule--layout-stops) :global(.schedule__directions) {
		padding-inline: 0;
	}
	@container (max-width: 36rem) {
		:where(.schedule--layout-stops.schedule--rows) .schedule__day {
			grid-template-columns: minmax(0, 1fr);
		}
		:where(.schedule--layout-stops.schedule--rows) .schedule__items {
			padding-inline-start: var(--so-container-gutter);
		}
	}
	@container (min-width: 56rem) {
		:where(.schedule--layout-stops) .schedule__title-side {
			padding-block-end: 0;
		}
		:where(.schedule--layout-stops:not(.schedule--long-heading)) .schedule__heading {
			font-size: min(calc(var(--so-text-display-size) * 1.35), 12cqi);
		}
		:where(.schedule--layout-stops) .schedule__aside {
			grid-area: 2 / 1;
			max-inline-size: 34rem;
			align-self: start;
			padding-block: var(--so-space-sm) var(--so-space-lg);
		}
		:where(.schedule--layout-stops) :global(.schedule__truck) {
			grid-area: 1 / 2 / span 2;
			align-self: end;
			justify-self: end;
			inline-size: 92%;
		}
		:where(.schedule--layout-stops.schedule--rows) .schedule__body {
			grid-area: 3 / 1 / auto / -1;
			margin-inline: 0;
			padding-block: var(--so-space-lg);
		}
		:where(.schedule--across) .schedule__body {
			grid-area: 3 / 1 / auto / -1;
			grid-template-columns: repeat(auto-fit, minmax(max(11rem, 100% / var(--stop-count)), 1fr));
			margin-inline: 0;
			padding-block-end: var(--so-space-lg);
		}
		:where(.schedule--across) .schedule__empty,
		:where(.schedule--across .schedule__body) > :global(.schedule__action) {
			margin-inline: 0;
		}
		:where(.schedule--across) .schedule__day {
			grid-column: auto;
			grid-template-columns: minmax(0, 1fr);
			grid-template-rows: auto 1fr;
		}
		/* Share each row's heading height. A date that wraps must not colour the next street. */
		:where(.schedule--across) .schedule__day:where(:has(.schedule__day-heading):has(.schedule__time, .schedule__details, .schedule__where)) {
			grid-row: span 2;
			grid-template-rows: subgrid;
		}
		:where(.schedule--across) .schedule__day-heading {
			padding-block: var(--so-space-sm);
			padding-inline: 0 var(--so-space-sm);
			font-size: calc(var(--so-text-h3-size) * 1.15);
			line-height: 1.3;
		}
		/* The red runs on to the window's edges from the first and the last day of the week. */
		.schedule__day-heading:where(.schedule--across *) {
			position: relative;
			background: none;
		}
		.schedule__day-heading:where(.schedule--across *)::before {
			content: '';
			position: absolute;
			z-index: -1;
			inset: 0 -100vw;
			background-color: var(--stops-red);
		}
		:where(.schedule--across) .schedule__items {
			padding-block: var(--so-space-md);
			padding-inline: 0 var(--so-space-sm);
		}
		:where(.schedule--across) .schedule__where {
			min-block-size: 2.4em;
			font-size: calc(var(--so-text-h3-size) * 1.08);
		}
		:where(.schedule--across) .schedule__place {
			font-size: calc(var(--so-text-h3-size) * 1.08);
		}
		/* A day with a word and nothing else runs across under the others. */
		.schedule__day:where(.schedule--across *):where(:not(.schedule__day--bare):not(:has(.schedule__time, .schedule__details, .schedule__where))) {
			grid-column: 1 / -1;
			grid-template-columns: fit-content(40%) minmax(0, 1fr);
			grid-template-rows: auto;
			align-items: baseline;
			column-gap: var(--so-space-sm);
		}
		/* On the week's own ground it takes that ground's ink. */
		.schedule__day-heading:where(.schedule--across .schedule__day:not(:has(.schedule__time, .schedule__details, .schedule__where)) *) {
			color: var(--so-color-accent);
			padding-block: 0;
		}
		.schedule__day-heading:where(.schedule--across .schedule__day:not(:has(.schedule__time, .schedule__details, .schedule__where)) *)::before {
			content: none;
		}
		.schedule__items:where(.schedule--across .schedule__day:not(:has(.schedule__time, .schedule__details, .schedule__where)) *) {
			padding-block: 0;
		}
	}

	/* The order told: no rows and no rules, the day and time opening each paragraph in italic. */
	:where(.schedule--layout-story) .schedule__intro {
		margin-block-end: var(--so-space-xl);
	}
	:where(.schedule--layout-story) .schedule__body {
		max-inline-size: 53rem;
		margin-inline: auto;
		gap: var(--so-space-lg);
	}
	:where(.schedule--layout-story) .schedule__day {
		display: block;
		padding: 0;
		border: 0;
		font-family: var(--so-text-h2-family);
		font-size: calc(var(--so-text-h2-size) * 0.8);
		line-height: calc(var(--so-text-h2-line-height) * 1.1);
		font-weight: var(--so-text-h2-weight);
		letter-spacing: var(--so-text-h2-tracking);
		text-wrap: pretty;
	}
	:where(.schedule--layout-story) :is(.schedule__day-heading, .schedule__items, .schedule__item, .schedule__time, .schedule__what, .schedule__title, .schedule__details, .schedule__where, .schedule__place) {
		display: inline;
		margin: 0;
		padding: 0;
		border: 0;
		background: none;
		font: inherit;
		letter-spacing: inherit;
		text-transform: none;
		color: inherit;
	}
	:where(.schedule--layout-story) :is(.schedule__day-heading, .schedule__time, .schedule__title) {
		font-style: italic;
		color: var(--schedule-label);
	}
	:where(.schedule--layout-story) .schedule__place::before {
		content: none;
	}
</style>
