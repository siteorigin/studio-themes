<script>
	/**
	 * Schedule: the agenda. Each day is one ruled panel under its heading; each row is a time rail (tabular numerals,
	 * with the length under the time and the place under that), then the session: a label
	 * (a track or a kind of session), the title (the link to its page when it has one), who leads it and its details.
	 * On a phone a row reads in that order as one column: there is never a multi-track matrix. A day's heading is
	 * free text, so it carries no date chip.
	 *
	 * Days side by side sets the days' panels next to each other where each keeps room for its rail (a two-day event at
	 * a glance), one after another otherwise. Each run of items that name the same day is listed under it, in the
	 * author's order; items that name none run under no heading. A list connected to dated entries can fill the day and
	 * the time from one date-and-time field: an item whose day and time are the same words ("March 18, 2027 at 9:30
	 * AM") runs under the date and shows the time of day, so the date is read once, in the heading, and a session moved
	 * to another day moves under that day.
	 *
	 * Picture book sets each item as a spread the width of the page: its picture on one side and its time, as large as a
	 * page number in a picture book, on a ground of its own on the other, the sides changing from one to the next. The
	 * grounds go round the look's own colours, so a day is read by its light as well as its clock.
	 */
	import { filterCategories, has } from '../runtime/util.js';
	import { fill, visitorText } from '../runtime/visitor-text.js';
	import { rememberSearch } from '../runtime/search-history.js';
	import SoLink from '../runtime/Link.svelte';
	import SoImage from '../runtime/Image.svelte';

	let {
		eyebrow = 'Programme',
		heading = 'Schedule',
		headingLevel = 'h2',
		lead = 'Doors open half an hour before the first session. Rooms are step-free and signed from the entrance.',
		items,
		filterDays = false,
		allDaysLabel = '',
		alternatePictures = true,
		actionLabel = '',
		actionLink = null,
		variant_tone = 'default',
		variant_layout = 'list',
		so_text,
		so_editing,
		so_o = undefined,
		so_id = undefined,
		so_appear = undefined,
		so_stagger = undefined,
		class: className = ''
	} = $props();

	const hasIntro = $derived(has(eyebrow) || has(heading) || has(lead));
	/** Each day's heading sits one level below the section's (Heading 6 at most), so the outline skips none; with no
	 * heading shown, the days take the heading's level themselves. */
	const dayHeading = $derived(has(heading) ? `h${Math.min(Number(/^h([1-6])$/.exec(headingLevel)?.[1] ?? 2) + 1, 6)}` : headingLevel);
	/** Each session's title sits one level below its day's heading (Heading 6 at most); a run with no day takes the
	 * days' own level, so the titles are found by heading as the days are. */
	const sessionHeading = $derived(`h${Math.min(Number(/^h([1-6])$/.exec(dayHeading)?.[1] ?? 2) + 1, 6)}`);
	/** The picture book gives a short time its own line. */
	const book = $derived(variant_layout === 'book');
	/** A time's first figures and the rest of it ("8:00", "to 9:00"), so the start can be set large. */
	const clockParts = (time) => {
		const start = /^\s*\p{Nd}{1,2}(?:[:.]\p{Nd}{2})?(?![\p{Nd}:.])/u.exec(time)?.[0].trim() ?? '';
		return [start, time.trim().slice(start.length).trim()];
	};
	const words = (value) => (typeof value === 'string' || typeof value === 'number' ? String(value).trim() : '');
	/**
	 * Words that only join a date to its time ("at", "um", "à", "a las", "kl.", "в", "في", "lúc"), dropped where the
	 * two meet. One not listed stays with the date, which groups the same; only its heading reads a word longer.
	 */
	const JOINING =
		'at|um|à|a|a las|a la|a les|alle|alle ore|ore|om|às|kl\\.?|klo|kello|kell|o|ob|op|u|v|w|la|pada|pukul|nang|στις|в|о|у|во|ag|am|në|روجی|रोजी|ರಂದು|នៅ\u200bម៉ោង|នៅម៉ោង|في|ساعت|ଠାରେ|کو|בשעה|को|এ|அன்று|เวลา|lúc';
	const JOIN_END = new RegExp(`[\\s,]+(?:${JOINING})[\\s,]*$`, 'iu');
	const JOIN_START = new RegExp(`^[\\s,]*(?:${JOINING})\\s+`, 'iu');
	/** A morning or afternoon mark some languages write before the time ("오전 9:30"), which belongs to the time. */
	const PERIOD_BEFORE = /[\s,]*(?:오전|오후|午前|午後|上午|下午|sáng|chiều|পূৰ্বাহ্ন|অপৰাহ্ন)\s*$/u;
	/**
	 * A date and time written out as one, as a list connected to dated entries gives it in the site's language
	 * ("March 18, 2027 at 9:30 AM", "18 de marzo de 2027 a las 9:30", "2027년 3월 18일 오전 9:30", "lúc 09:30 18 tháng 3,
	 * 2027"), as its two parts: the time of day (from its first figures, with a morning or afternoon mark on either
	 * side) and the date (every other word, less those that join the two). Null when the words hold no time of day
	 * beside a date.
	 */
	const dateAndTime = (text) => {
		// A dotted calendar date (18.03.2027) must not supply a spurious 18.03 start.
		const clock = /(?<![\p{Nd}.])\p{Nd}{1,2}(?:[:.]|\s?h\s?)\p{Nd}{2}(?!\p{Nd}|\.\p{Nd})/u.exec(text);
		if (!clock) return null;
		let before = text.slice(0, clock.index);
		const after = text.slice(clock.index + clock[0].length);
		let time, date;
		if (/\p{Nd}/u.test(before)) {
			// The date first: the time runs from its figures to the end, taking a mark written before it.
			const period = PERIOD_BEFORE.exec(before);
			if (period) before = before.slice(0, period.index);
			time = (period ? period[0].replace(/^[\s,]+/u, '') : '') + clock[0] + after;
			date = before;
		} else if (/\p{Nd}/u.test(after)) {
			// The time first: its figures and an AM or PM after them, then the date.
			const mark = /^\s*[AaPp]\.?\s?[Mm]\.?(?=[\s,]|$)/u.exec(after)?.[0] ?? '';
			time = before.replace(JOIN_START, '') + clock[0] + mark;
			date = after.slice(mark.length).replace(JOIN_START, '');
		} else return null;
		for (let i = 0; i < 3; i++) date = date.replace(JOIN_END, '');
		date = date.replace(/^[\s,،]+|[\s,،(/:]+$/gu, '');
		time = time.replace(JOIN_START, '').trim();
		if (time.endsWith(')') && !time.includes('(')) time = time.slice(0, -1);
		return has(date) && has(time) ? { date, time } : null;
	};
	/**
	 * The items in the author's order, in runs of the same day ("Saturday" and " saturday" are one, spelt as the run's
	 * first item has it), each run under its day's heading. A day that comes back after another starts a run of its own,
	 * so moving an item moves it on the page; items that name no day run under no heading. An item with no words of its
	 * own shows nothing.
	 */
	const days = $derived.by(() => {
		const runs = [];
		let at = 0;
		for (const item of Array.isArray(items) ? items : []) {
			if (![item?.time, item?.title, item?.details, item?.place, item?.label, item?.people].some((v) => has(words(v)))) continue;
			const day = words(item.day);
			const time = words(item.time);
			// A date and time written as the day, alone or in both: the date is the day, the time of day the time. Alone, it is
			// one only with its year, as a dated entry gives it: "Saturday 9:30" and "10:00–12:00" are the author's own days.
			const written = has(day) && (!has(time) || day === time) ? dateAndTime(day) : null;
			const both = written && (has(time) || /\p{Nd}{4}/u.test(written.date)) ? written : null;
			const label = both ? both.date : day;
			const row = { item, time: both ? both.time : time, at: at++ };
			const last = runs.at(-1);
			if (last && last.key === label.toLowerCase()) last.items.push(row);
			else runs.push({ id: item.id, key: label.toLowerCase(), label, items: [row] });
		}
		return runs;
	});
	/** The action shows only with both its words and somewhere to go: a label whose link was cleared is left out. */
	const hasAction = $derived(has(actionLabel) && has(actionLink));
	const shown = $derived(hasIntro || has(days) || hasAction || !!so_editing);

	// A second run of the same day keeps its position and shares the first run’s filter.
	const text = visitorText();
	const choices = $derived(filterDays ? filterCategories(days, 'label') : []);
	const filtering = $derived(choices.length > 1);
	let chosen = $state(null);
	const active = $derived(filtering && choices.some((choice) => choice.key === chosen) ? chosen : null);
	const included = (day) => active === null || day.key === active;
	const count = $derived(days.reduce((total, day) => total + (included(day) ? day.items.length : 0), 0));

	// Returning from a session restores the same day. A fresh visit always shows the whole programme.
	function remember(bar) {
		return rememberSearch(bar, {
			capture: () => ({ day: chosen }),
			restore: (saved) => {
				chosen = typeof saved.day === 'string' ? saved.day : null;
			}
		});
	}
	const CLOCK_RANGE = /(?<![\p{N}:])(\p{Nd}{1,2}:\p{Nd}{2}[ \t\u00a0\u202f]*[–—-][ \t\u00a0\u202f]*\p{Nd}{1,2}:\p{Nd}{2})(?![\p{N}:])/u;
</script>

{#snippet timeOfDay(time)}
	{#if book && !so_editing}
		{@const [start, rest] = clockParts(time)}
		{#if start}<bdi dir="ltr" class="schedule__start">{start}</bdi>{' '}{/if}
		{#if rest}<span class={['schedule__rest', !start && 'schedule__rest--alone']}>{rest}</span>{/if}
	{:else if CLOCK_RANGE.test(time)}
		{#each time.split(CLOCK_RANGE) as part, i (i)}{#if i % 2}<bdo dir="ltr">{part}</bdo>{:else}{part}{/if}{/each}
	{:else}
		{time}
	{/if}
{/snippet}

{#if shown}
<section
	class={['schedule', 'so-section', `schedule--tone-${variant_tone}`, `schedule--layout-${variant_layout}`, so_o?.root, className]}
	id={so_id} data-appear={so_appear} data-appear-stagger={so_stagger}
>
	<div class={['schedule__inner', so_o?.container]}>
		{#if hasIntro}
			<div class={['schedule__intro', so_o?.intro]}>
				{#if has(eyebrow)}<p data-so-text={so_text?.('eyebrow')} class={['schedule__eyebrow', so_o?.eyebrow]}>{eyebrow}</p>{/if}
				{#if has(heading) || has(lead)}
					<div class={['schedule__opening', so_o?.introColumns]}>
						{#if has(heading)}
							<div class={['schedule__heading-column', so_o?.headingColumn]}>
								<svelte:element this={headingLevel} data-so-text={so_text?.('heading')} class={['schedule__heading', so_o?.heading]}>{heading}</svelte:element>
							</div>
						{/if}
						{#if has(lead)}
							<div class={['schedule__lead-column', so_o?.leadColumn]}>
								<p data-so-text={so_text?.('lead')} class={['schedule__lead', so_o?.lead]}>{lead}</p>
							</div>
						{/if}
					</div>
				{/if}
			</div>
		{/if}
		{#if has(days) || hasAction}
			<div class={['schedule__body', so_o?.body]}>
				{#if filtering}
					<div class={['schedule__filters', 'so-filter', choices.length === 2 && 'schedule__filters--pair', so_o?.filters]} role="group" aria-label={text().filterLabel} {@attach remember}>
						<button type="button" class="so-filter__pill" aria-pressed={active === null} onclick={() => (chosen = null)}>
							{#if has(allDaysLabel)}<span data-so-text={so_text?.('allDaysLabel')}>{allDaysLabel}</span>{:else}{text().filterAll}{/if}
						</button>
						{#each choices as choice (choice.key)}
							<button type="button" class="so-filter__pill" aria-pressed={active === choice.key} onclick={() => (chosen = choice.key)}>{choice.label}</button>
						{/each}
						<p class="so-visually-hidden" role="status">{fill(count === 1 ? text().filterOne : text().filterMany, { count })}</p>
					</div>
				{/if}
				{#if has(days)}
					<div class={['schedule__days', days.length > 1 && 'schedule__days--several']}>
						{#each days as day (day.id)}
							<div class={['schedule__day', !included(day) && 'so-state-off', so_o?.panel]}>
								{#if has(day.label)}
									<svelte:element this={dayHeading} class={['schedule__day-heading', so_o?.day]}>{day.label}</svelte:element>
								{/if}
								<ol class="schedule__items" role="list">
									{#each day.items as { item, time, at } (item.id)}
										<li class={['schedule__item', book && `schedule__item--ground-${at % 7}`, book && alternatePictures && at % 2 === 1 && 'schedule__item--turned', book && item.image?.src && 'schedule__item--pictured', so_o?.item]}>
											{#if book && item.image?.src}
												<div class={['schedule__figure', so_o?.photoFrame]}><SoImage image={item.image} sizes="(min-width: 768px) 58vw, 100vw" fallbackAlt="" class={['schedule__picture', so_o?.picture]} /></div>
											{/if}
											<!-- The rail: when it starts and how long it runs, then where; the session beside it. -->
											{#if has(time) || has(words(item.length)) || has(words(item.place))}
												<div class="schedule__when">
													{#if has(time) || has(words(item.length))}
														<p class={['schedule__time', so_o?.time]}>
															<!-- A time reads in its own direction, so "10:30–11:15" never runs backwards in right-to-left text. -->
															{#if has(time)}<bdi class="schedule__clock" data-so-text={so_text?.('items.time', item.id)}>{@render timeOfDay(time)}</bdi>{/if}
															{#if has(time) && has(words(item.length))}<span class="so-visually-hidden">, </span>{/if}
															{#if has(words(item.length))}<span data-so-text={so_text?.('items.length', item.id)} class={['schedule__length', so_o?.length]}>{item.length}</span>{/if}
														</p>
													{/if}
													{#if has(words(item.place))}<p data-so-text={so_text?.('items.place', item.id)} class={['schedule__place', so_o?.place]}>{item.place}</p>{/if}
												</div>
											{/if}
											{#if [item.label, item.title, item.people, item.details].some((v) => has(words(v)))}
												<div class={['schedule__session', so_o?.session]}>
													{#if has(words(item.label))}<p data-so-text={so_text?.('items.label', item.id)} class={['schedule__label', so_o?.label]}>{item.label}</p>{/if}
													{#if has(words(item.title))}
														<svelte:element this={has(day.label) ? sessionHeading : dayHeading} class={['schedule__title', so_o?.title]}>
															{#if has(item.link)}
																<SoLink link={item.link} appearance="plain" class="schedule__link"><span data-so-text={so_text?.('items.title', item.id)} class="schedule__link-text">{item.title}</span></SoLink>
															{:else}
																<span data-so-text={so_text?.('items.title', item.id)}>{item.title}</span>
															{/if}
														</svelte:element>
													{/if}
													{#if has(words(item.people))}<p data-so-text={so_text?.('items.people', item.id)} class={['schedule__people', so_o?.people]}>{item.people}</p>{/if}
													{#if has(words(item.details))}<p data-so-text={so_text?.('items.details', item.id)} class={['schedule__details', so_o?.details]}>{item.details}</p>{/if}
												</div>
											{/if}
										</li>
									{/each}
								</ol>
							</div>
						{/each}
					</div>
				{/if}
				{#if hasAction}
					<SoLink data-so-text={so_text?.('actionLabel')} link={actionLink} appearance="primary" class={['schedule__action', so_o?.action]}>{actionLabel}</SoLink>
				{/if}
			</div>
		{/if}
	</div>
</section>
{/if}

<style>
	:where(.schedule--tone-default) {
		background-color: var(--so-color-background);
		color: var(--so-color-text);
	}
	:where(.schedule--tone-muted) {
		background-color: var(--so-color-surface-alt);
		color: var(--so-color-text);
	}
	:where(.schedule--tone-inverse) {
		background-color: var(--so-color-inverse);
		color: var(--so-color-on-inverse);
	}

	:where(.schedule) {
		--schedule-rule: var(--so-color-border);
		--schedule-panel: var(--so-color-surface);
		--schedule-quiet: var(--so-color-muted);
	}
	:where(.schedule--tone-inverse) {
		--schedule-rule: color-mix(in srgb, currentColor 16%, transparent);
		--schedule-panel: color-mix(in srgb, currentColor 6%, transparent);
		--schedule-quiet: currentColor;
	}
	.schedule {
		overflow-wrap: anywhere;
		align-content: center;
		padding-block: var(--so-space-section);
		padding-inline: var(--so-container-gutter);
	}
	/* The Container's picture share, in the Picture book layout: how many of twelve columns each picture takes. */
	.schedule__inner {
		--schedule-picture-share: 7;
		display: flex;
		flex-direction: column;
		gap: var(--so-space-xl);
		max-width: var(--so-container-content);
		margin-inline: auto;
	}
	/* The eyebrow close over the heading, the lead a step further, at the measure of the theme's other section intros. */
	.schedule__intro {
		display: flex;
		flex-direction: column;
		gap: var(--so-space-xs);
		max-width: 44em;
	}
	/* The heading over its lead, spaced as the intro is; the Picture book layout sets them side by side (below). */
	.schedule__opening {
		--schedule-heading-share: 7;
		display: flex;
		flex-direction: column;
		gap: inherit;
	}
	.schedule__heading-column,
	.schedule__lead-column {
		min-width: 0;
	}
	.schedule__eyebrow {
		font-family: var(--so-text-eyebrow-family);
		font-size: var(--so-text-eyebrow-size);
		line-height: var(--so-text-eyebrow-line-height);
		font-weight: var(--so-text-eyebrow-weight);
		letter-spacing: var(--so-text-eyebrow-tracking);
		color: var(--so-surface-ink, var(--so-color-brand));
	}
	:where(.schedule--tone-inverse) .schedule__eyebrow {
		color: var(--so-color-accent);
	}
	.schedule__heading {
		font-family: var(--so-text-h2-family);
		font-size: var(--so-text-h2-size);
		line-height: var(--so-text-h2-line-height);
		font-weight: var(--so-text-h2-weight);
		letter-spacing: var(--so-text-h2-tracking);
		text-transform: var(--so-text-h2-transform);
		max-width: 22em;
	}
	.schedule__lead:where(:not(.schedule__opening:first-child > .schedule__lead-column:first-child > *)) {
		margin-block-start: var(--so-space-xs);
	}
	.schedule__lead {
		font-family: var(--so-text-lead-family);
		font-size: var(--so-text-lead-size);
		line-height: var(--so-text-lead-line-height);
		letter-spacing: var(--so-text-lead-tracking);
		max-width: 34em;
		color: var(--so-color-muted);
	}
	:where(.schedule--tone-inverse) .schedule__lead {
		color: color-mix(in srgb, var(--so-color-on-inverse) 82%, transparent);
	}

	.schedule__body {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: var(--so-space-lg);
		justify-items: start;
	}
	.schedule__filters {
		display: flex;
		flex-wrap: wrap;
		gap: var(--so-space-xs);
		margin: 0;
		max-width: 100%;
	}
	:where(.schedule__filters) .so-filter__pill {
		max-width: 100%;
		min-height: 44px;
		overflow-wrap: anywhere;
	}
	.schedule__filters:where(.schedule--tone-opening *) {
		--so-surface-ink: var(--so-color-board-action, var(--so-color-brand));
		--so-surface-ink-text: var(--so-color-on-board-action, var(--so-color-on-brand));
		--so-surface-ink-secondary: currentColor;
		--so-surface-ink-secondary-edge: color-mix(in srgb, currentColor 66%, transparent);
	}
	.schedule__filters:where(.schedule--layout-book *) {
		padding-inline: max(var(--so-container-gutter), (100% - var(--so-container-content)) / 2);
	}
	/* Two-day programmes are common. Keep both dates together even on a phone. */
	@media (max-width: 599.98px) {
		.schedule__filters:where(.schedule__filters--pair) {
			display: grid;
			grid-template-columns: minmax(0, 0.86fr) repeat(2, minmax(0, 1fr));
			width: 100%;
		}
		:where(.schedule__filters--pair) .so-filter__pill {
			justify-content: center;
			text-wrap: balance;
			padding-inline: var(--so-space-xs);
		}
	}
	:where(:global(:root:not(.so-js))) .schedule__filters {
		display: none;
	}
	@media print {
		.schedule__filters {
			display: none;
		}
	}
	.schedule__days {
		display: grid;
		gap: var(--so-space-lg);
		width: 100%;
		align-items: start;
	}
	/* Each day is a ruled panel: its heading as the header row, then one row per session. Measured by its own width,
	   so a narrow panel lays its rows out as a phone does. */
	.schedule__day {
		container: schedule-day / inline-size;
		width: 100%;
		overflow: hidden;
		border: 1px solid var(--schedule-rule);
		border-radius: var(--so-radius-md);
		background: var(--schedule-panel);
	}
	.schedule__day-heading {
		padding: var(--so-space-md) var(--so-space-md);
		border-block-end: 1px solid var(--schedule-rule);
		font-family: var(--so-text-h3-family);
		font-size: var(--so-text-h3-size);
		line-height: var(--so-text-h3-line-height);
		font-weight: var(--so-text-h3-weight);
		letter-spacing: var(--so-text-h3-tracking);
		font-variant-numeric: tabular-nums;
	}
	.schedule__items {
		margin: 0;
		padding: 0;
		list-style: none;
	}
	/* A phone, or a narrow panel: one column in reading order. The rail is one line (the time, its length, and the place
	   after a hairline), then the label, title, people and details. */
	.schedule__item {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		row-gap: var(--so-space-2xs);
		align-content: start;
		padding: var(--so-space-md);
	}
	/* The session's lines keep together at the top when the rail beside it runs taller. */
	.schedule__session {
		display: flex;
		flex-direction: column;
		row-gap: var(--so-space-2xs);
		min-width: 0;
	}
	.schedule__item:where(:not(:first-child)) {
		border-block-start: 1px solid var(--schedule-rule);
	}
	.schedule__when {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		column-gap: var(--so-space-lg);
		row-gap: var(--so-space-2xs);
		min-width: 0;
		/* Clips the place's hairline when the place wraps under the time (below). */
		overflow: clip;
	}
	.schedule__time {
		display: flex;
		max-width: 100%;
		min-width: 0;
		flex-wrap: wrap;
		align-items: baseline;
		column-gap: var(--so-space-xs);
		font-family: var(--so-text-h3-family);
		font-size: var(--so-text-body-size);
		line-height: var(--so-text-small-line-height);
		font-weight: var(--so-text-h3-weight);
		font-variant-numeric: tabular-nums;
		color: var(--so-surface-ink, var(--so-color-brand));
	}
	.schedule__clock {
		max-width: 100%;
	}
	.schedule__length {
		font-family: var(--so-text-small-family);
		font-size: var(--so-text-small-size);
		font-weight: var(--so-text-small-weight);
		color: var(--schedule-quiet);
	}
	.schedule__label {
		margin-block-start: var(--so-space-2xs);
		font-family: var(--so-text-small-family);
		font-size: var(--so-text-small-size);
		line-height: var(--so-text-small-line-height);
		font-weight: var(--so-text-eyebrow-weight);
		color: var(--so-surface-ink, var(--so-color-brand));
	}
	:where(.schedule--tone-inverse) .schedule__label {
		color: var(--so-color-accent);
	}
	.schedule__title {
		font-family: var(--so-text-h3-family);
		font-size: var(--so-text-body-size);
		line-height: var(--so-text-h3-line-height);
		font-weight: var(--so-text-h3-weight);
		letter-spacing: var(--so-text-h3-tracking);
		text-wrap: pretty;
		/* The details' measure, so a long title wraps where its description does rather than running the panel's width. */
		max-width: 32em;
	}
	/* A linked title is one block the width of the session, at least a fingertip tall (WCAG 2.5.8; the house asks 44 px),
	   its words underlined at rest so a touch screen shows which sessions open a page. The focus ring is the theme's. */
	:where(.schedule__title) :global(a.schedule__link) {
		--schedule-reach: max(0px, (44px - 1lh) / 2);
		display: block;
		min-height: 44px;
		padding-block: var(--schedule-reach);
		margin-block: calc(-1 * var(--schedule-reach));
		color: inherit;
		text-decoration: underline;
		text-decoration-thickness: max(1px, 0.0625em);
		text-underline-offset: 0.2em;
		text-decoration-color: color-mix(in srgb, currentColor 40%, transparent);
		transition: text-decoration-color 150ms cubic-bezier(0.2, 0, 0, 1);
	}
	/* Focused, the ring is drawn round the title's words rather than the whole tap area, so it clears both the words
	   and the track and speakers beside them. */
	:where(.schedule__title) :global(a.schedule__link:where(:focus-visible)) {
		outline: none;
	}
	/* Inline, so the link's underline reaches it and a wrapped title's ring follows its lines. */
	.schedule__link-text {
		border-radius: var(--so-radius-sm);
	}
	.schedule__link-text:where(:global(a.schedule__link:focus-visible) > *) {
		outline: 2px solid var(--so-surface-ink, var(--so-color-focus));
		outline-offset: 2px;
	}
	@media (hover: hover) {
		:where(.schedule__title) :global(a.schedule__link:where(:hover)) {
			text-decoration-color: currentColor;
		}
	}
	.schedule__people,
	.schedule__place,
	.schedule__details {
		font-size: var(--so-text-small-size);
		line-height: var(--so-text-small-line-height);
	}
	.schedule__people {
		font-weight: var(--so-text-eyebrow-weight);
	}
	.schedule__place,
	.schedule__details {
		color: var(--schedule-quiet);
	}
	/* On one line with the time, the place follows a short hairline rather than a character standing in for one. The
	   hairline sits in the gap before the place, so when the place wraps under the time it falls outside the rail's
	   start edge and is clipped there, leaving no rule beside a line of its own. */
	.schedule__place:where(:not(:first-child)) {
		position: relative;
	}
	.schedule__place:where(:not(:first-child))::before {
		content: '';
		position: absolute;
		inset-block: 0;
		inset-inline-start: calc(-1 * var(--so-space-sm) - 0.5px);
		border-inline-start: 1px solid var(--schedule-rule);
	}
	.schedule__details {
		max-width: 38em;
		margin-block-start: var(--so-space-2xs);
	}

	/* Room for a rail: the time, its length and the place down the start edge, where the eye runs to compare times;
	   the session beside it. */
	@container schedule-day (min-width: 30rem) {
		.schedule__item {
			grid-template-columns: 7.5rem minmax(0, 1fr);
			column-gap: var(--so-space-lg);
			padding-inline: var(--so-space-lg);
		}
		.schedule__day-heading {
			padding-inline: var(--so-space-lg);
		}
		.schedule__when {
			grid-column: 1;
			flex-direction: column;
			align-items: start;
			align-self: start;
		}
		.schedule__time {
			flex-direction: column;
			align-items: start;
		}
		.schedule__place:where(:not(:first-child))::before {
			content: none;
		}
		.schedule__session {
			grid-column: 2;
			grid-row: 1;
		}
		.schedule__label {
			margin-block-start: 0;
		}
	}
	/* A wide panel (one day under another, on a desktop): a wider rail, the place still under the time, beside the
	   session it belongs to rather than out at the panel's far edge. */
	@container schedule-day (min-width: 48rem) {
		.schedule__item {
			grid-template-columns: 8.5rem minmax(0, 1fr);
		}
	}

	/* Days side by side: next to each other wherever each panel keeps room for its rail, one under another otherwise. */
	.schedule__days:where(.schedule--layout-days .schedule__days--several) {
		grid-template-columns: repeat(auto-fit, minmax(min(100%, 32rem), 1fr));
	}

	/*
	 * A day's heading is a full header bar in the brand colour, its sessions ruled under it. Days side by side are one
	 * joined board, cell against cell, with a single outline.
	 */
	.schedule__day {
		border-radius: var(--so-radius-board, var(--so-radius-lg));
	}
	.schedule__day-heading {
		border-block-end: 0;
		background: var(--so-color-brand);
		color: var(--so-color-on-brand);
		font-size: calc(1.15 * var(--so-text-h3-size));
	}
	.schedule__title {
		font-size: calc(1.1 * var(--so-text-body-size));
	}
	.schedule__days:where(.schedule--layout-days .schedule__days--several) {
		gap: 1px;
		overflow: hidden;
		border: 1px solid var(--schedule-rule);
		border-radius: var(--so-radius-board, var(--so-radius-lg));
		background: var(--schedule-rule);
		align-items: stretch;
	}
	.schedule__day:where(.schedule--layout-days .schedule__days--several *) {
		border: 0;
		border-radius: 0;
	}

	/* Opening: the section opens its page, on the ground of the look's openings and with the title at a page's size. */
	.schedule:where(.schedule--tone-opening) {
		padding-block-start: var(--so-space-xl);
		background: var(--so-color-opening, var(--so-color-background));
		color: var(--so-color-on-opening, var(--so-color-text));
	}
	/* A light timetable keeps its own ink when the title stands on a dark opening. */
	.schedule__day:where(.schedule--tone-opening *) {
		color: var(--so-color-text);
	}
	.schedule__intro:where(.schedule--tone-opening *) {
		--so-surface-ink: var(--so-color-board-link, var(--so-color-brand));
		--so-surface-ink-text: var(--so-color-opening, var(--so-color-background));
		--so-surface-ink-secondary: currentColor;
		--so-surface-ink-secondary-edge: color-mix(in srgb, currentColor 66%, transparent);
	}
	.schedule__eyebrow:where(.schedule--tone-opening *) {
		color: var(--so-color-board-link, var(--so-color-brand));
	}
	.schedule__heading:where(.schedule--tone-opening *) {
		font-family: var(--so-text-h1-family);
		font-size: var(--so-text-h1-size);
		line-height: var(--so-text-h1-line-height);
		font-weight: var(--so-text-h1-weight);
		letter-spacing: var(--so-text-h1-tracking);
		text-transform: var(--so-text-h1-transform, none);
	}
	.schedule__lead:where(.schedule--tone-opening *) {
		color: var(--so-color-on-opening-muted, var(--so-color-muted));
	}
	:where(.schedule--tone-opening) :global(:is(.schedule__action)) {
		--so-surface-ink: var(--so-color-board-action, var(--so-color-brand));
		--so-surface-ink-text: var(--so-color-on-board-action, var(--so-color-on-brand));
		--so-surface-ink-hover: var(--so-color-board-action-hover, var(--so-color-brand-strong));
		--so-surface-ink-secondary: currentColor;
		--so-surface-ink-secondary-edge: color-mix(in srgb, currentColor 66%, transparent);
	}
	@media (min-width: 768px) {
		.schedule:where(.schedule--tone-opening) {
			padding-block-start: var(--so-space-section);
		}
	}

	/*
	 * Picture book: every item a spread from edge to edge, picture against ground with nothing between them.
	 */
	.schedule:where(.schedule--layout-book) {
		padding-block-end: 0;
	}
	.schedule__inner:where(.schedule--layout-book *) {
		max-width: none;
		gap: var(--so-space-xl);
	}
	.schedule__intro:where(.schedule--layout-book *) {
		width: 100%;
		max-width: var(--so-container-content);
		margin-inline: auto;
	}
	.schedule__body:where(.schedule--layout-book *) {
		margin-inline: calc(-1 * var(--so-container-gutter));
	}
	:where(.schedule--layout-book .schedule__body) > :global(.schedule__action) {
		margin: 0 var(--so-container-gutter) var(--so-space-xl);
	}
	.schedule__days:where(.schedule--layout-book *) {
		gap: 0;
	}
	.schedule__day:where(.schedule--layout-book *) {
		position: relative;
		container-type: normal;
		border: 0;
		border-radius: 0;
		background: none;
	}
	.schedule__day-heading:where(.schedule--layout-book *) {
		padding-inline: max(var(--so-container-gutter), (100% - var(--so-container-content)) / 2);
		background: var(--so-color-inverse);
		color: var(--so-color-on-inverse);
	}
	.schedule__label:where(.schedule--layout-book *) {
		color: inherit;
	}
	.schedule__item:where(.schedule--layout-book *) {
		--schedule-ground: var(--so-color-surface);
		--schedule-ink: var(--so-color-text);
		--schedule-quiet: currentColor;
		grid-template-columns: minmax(0, 1fr);
		gap: 0;
		padding: 0;
		border: 0;
		background: var(--schedule-ground);
		color: var(--schedule-ink);
	}
	.schedule__item:where(.schedule__item--ground-1) {
		--schedule-ground: var(--so-color-opening, var(--so-color-background));
		--schedule-ink: var(--so-color-on-opening, var(--so-color-text));
	}
	.schedule__item:where(.schedule__item--ground-2, .schedule__item--ground-6) {
		--schedule-ground: var(--so-color-brand);
		--schedule-ink: var(--so-color-on-brand);
	}
	.schedule__item:where(.schedule__item--ground-3) {
		--schedule-ground: var(--so-color-accent);
		--schedule-ink: var(--so-color-on-accent, oklch(from var(--so-color-text) min(l, 0.34) c h));
	}
	.schedule__item:where(.schedule__item--ground-4) {
		--schedule-ground: var(--so-color-inverse);
		--schedule-ink: var(--so-color-on-inverse);
	}
	.schedule__item:where(.schedule__item--ground-5) {
		--schedule-ground: var(--so-color-surface-alt);
	}
	.schedule__figure {
		display: grid;
		grid-template: minmax(0, 1fr) / minmax(0, 1fr);
		min-width: 0;
		min-height: 0;
		aspect-ratio: 3 / 2;
		overflow: hidden;
	}
	:where(.schedule__figure) :global(.schedule__picture) {
		contain: size;
		min-height: 0;
		min-width: 0;
		width: 100%;
		height: 100%;
		object-fit: cover;
	}
	.schedule__when:where(.schedule--layout-book *) {
		container-type: inline-size;
		flex-direction: column;
		overflow: visible;
		align-items: start;
		gap: var(--so-space-xs);
		padding: var(--so-space-lg) var(--so-container-gutter) 0;
	}
	.schedule__session:where(.schedule--layout-book *) {
		gap: var(--so-space-xs);
		padding: var(--so-space-md) var(--so-container-gutter) var(--so-space-xl);
	}
	.schedule__time:where(.schedule--layout-book *) {
		flex-direction: row;
		font-family: var(--so-text-display-family);
		font-size: var(--so-text-h3-size);
		line-height: 1;
		color: inherit;
	}
	.schedule__start {
		/* design-lint-allow literal-font-size: the display size, held to the column so a time is never cut when a reader enlarges text */
		font-size: min(34cqi, 2.7 * var(--so-text-display-size), 27vw);
		line-height: 0.86;
		font-weight: var(--so-text-display-weight);
		letter-spacing: var(--so-text-display-tracking);
		white-space: nowrap;
		margin-inline-end: var(--so-space-2xs);
	}
	.schedule__rest {
		display: inline-block;
	}
	/* A time in words ("Evening") has no figures to set large: it stands at a heading's size. */
	.schedule__rest:where(.schedule__rest--alone) {
		font-size: calc(1.2 * var(--so-text-h2-size));
	}
	.schedule__place:where(.schedule--layout-book *) {
		order: -1;
		font-size: var(--so-text-eyebrow-size);
		font-weight: var(--so-text-eyebrow-weight);
		margin-block-end: var(--so-space-xs);
	}
	.schedule__place:where(.schedule--layout-book *)::before {
		content: none;
	}
	.schedule__title:where(.schedule--layout-book *) {
		font-family: var(--so-text-h2-family);
		font-size: var(--so-text-h2-size);
		line-height: var(--so-text-h2-line-height);
		font-weight: var(--so-text-h2-weight);
		letter-spacing: var(--so-text-h2-tracking);
		text-wrap: balance;
		overflow-wrap: break-word;
	}
	.schedule__link-text:where(.schedule--layout-book *) {
		outline-color: currentColor;
	}
	.schedule__details:where(.schedule--layout-book *) {
		max-width: 28em;
		font-size: var(--so-text-lead-size);
		line-height: var(--so-text-lead-line-height);
	}
	@media (min-width: 768px) {
		.schedule__item:where(.schedule--layout-book *) {
			--schedule-outer: max(var(--so-container-gutter), (100vw - var(--so-container-content)) / 2);
			grid-template-rows: 1fr auto auto 1fr;
			min-height: clamp(22rem, 40vw, 36rem);
		}
		.schedule__item:where(.schedule__item--pictured) {
			grid-template-columns: calc(100% * var(--schedule-picture-share) / 12) minmax(0, 1fr);
		}
		.schedule__item:where(.schedule__item--pictured.schedule__item--turned) {
			/* In line with the page's content, until that would leave a large time no room beside its picture. */
			--schedule-outer: max(var(--so-container-gutter), min((100vw - var(--so-container-content)) / 2, 8.32vw * (12 - var(--schedule-picture-share)) - 27rem));
			grid-template-columns: minmax(0, 1fr) calc(100% * var(--schedule-picture-share) / 12);
		}
		.schedule__figure {
			grid-area: 1 / 1 / -1 / 2;
			place-self: stretch;
			aspect-ratio: auto;
		}
		.schedule__figure:where(.schedule__item--turned *) {
			grid-column: 2;
		}
		.schedule__when:where(.schedule--layout-book *) {
			grid-area: 2 / 1;
			padding: var(--so-space-lg) var(--schedule-outer) 0;
		}
		.schedule__session:where(.schedule--layout-book *) {
			grid-area: 3 / 1;
			padding: var(--so-space-md) var(--schedule-outer) var(--so-space-lg);
		}
		:is(.schedule__when, .schedule__session):where(.schedule__item--pictured:not(.schedule__item--turned) *) {
			grid-column: 2;
			padding-inline: clamp(var(--so-space-lg), 3.6vw, var(--so-space-2xl)) var(--so-container-gutter);
		}
		:is(.schedule__when, .schedule__session):where(.schedule__item--pictured.schedule__item--turned *) {
			padding-inline-end: var(--so-space-lg);
		}
		.schedule__start,
		.schedule__rest {
			display: block;
		}
		.schedule__start {
			font-size: min(34cqi, 1.75 * var(--so-text-display-size));
			margin-inline-end: 0;
		}
		.schedule__rest {
			margin-block-start: var(--so-space-xs);
		}
	}
	@media (min-width: 1024px) {
		.schedule__start {
			font-size: min(34cqi, 2.2 * var(--so-text-display-size));
		}
		.schedule__opening:where(.schedule--layout-book *):where(:has(> .schedule__lead-column)) {
			display: grid;
			grid-template-columns: calc((100% - var(--so-space-2xl)) * var(--schedule-heading-share) / 12) minmax(0, 1fr);
			column-gap: var(--so-space-xl);
			align-items: end;
		}
	}
	@media (min-width: 1200px) {
		.schedule__start {
			font-size: min(34cqi, 2.4 * var(--so-text-display-size));
		}
	}
</style>
