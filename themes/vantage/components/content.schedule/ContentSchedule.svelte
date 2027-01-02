<script>

	import { has } from '../runtime/util.js';
	import SoLink from '../runtime/Link.svelte';

	let {
		eyebrow = '',
		heading = 'A day of bookbinding',
		headingLevel = 'h2',
		lead = 'A one-day class at the bench in the workshop: you leave with a sewn notebook of your own.',
		items,
		actionLabel = '',
		actionLink = null,
		variant_tone = 'default',
		so_text,
		so_o = undefined,
		so_id = undefined,
		so_appear = undefined,
		so_stagger = undefined,
		class: className = ''
	} = $props();

	/** Each day's heading sits one level below the section's (Heading 6 at most), so the outline skips none. */
	const hasIntro = $derived(has(eyebrow) || has(heading) || has(lead));
	const dayHeading = $derived(`h${Math.min(Number(/^h([1-6])$/.exec(headingLevel)?.[1] ?? 2) + 1, 6)}`);
	/** A value's words, a number a collection's field gives among them. */
	const words = (value) => (value && (typeof value === 'string' || typeof value === 'number') ? String(value).trim() : '');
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
</script>

<section
	class={['schedule', 'so-section', `schedule--tone-${variant_tone}`, so_o?.root, className]}
	id={so_id} data-appear={so_appear} data-appear-stagger={so_stagger}
>
	<div class={['schedule__inner', so_o?.container]}>
		{#if hasIntro}
			<div class={['schedule__intro', so_o?.intro]}>
				{#if has(eyebrow) || has(heading)}
					<div class="schedule__intro-title">
						{#if has(eyebrow)}<p data-so-text={so_text?.('eyebrow')} class="schedule__eyebrow">{eyebrow}</p>{/if}
						{#if has(heading)}
							<svelte:element this={headingLevel} data-so-text={so_text?.('heading')} class={['schedule__heading', so_o?.heading]}>{heading}</svelte:element>
						{/if}
					</div>
				{/if}
				{#if has(lead)}<p data-so-text={so_text?.('lead')} class={['schedule__lead', so_o?.lead]}>{lead}</p>{/if}
			</div>
		{/if}
		{#if has(days) || has(actionLabel)}
			<div class={['schedule__body', so_o?.body]}>
				{#each days as day (day.id)}
					<div class="schedule__day">
						{#if has(day.label) && day.items.length > 1}
							<svelte:element this={dayHeading} class={['schedule__day-heading', so_o?.day]}>{day.label}</svelte:element>
						{/if}
						<ol class="schedule__items" role="list">
							{#each day.items as item (item.id)}
								<li class={['schedule__item', day.items.length === 1 && 'schedule__item--single', so_o?.item]}>
									<!-- A time reads in its own direction, so "10:30–11:15" never runs backwards in right-to-left text. -->
									<div class="schedule__when">
										{#if day.items.length === 1 && has(day.label)}
											<svelte:element this={dayHeading} class={['schedule__weekday', so_o?.day]} data-so-text={so_text?.('items.day', item.id)}>{day.label}</svelte:element>
										{/if}
										{#if has(words(item.time))}<p class={['schedule__time', so_o?.time]}><bdi data-so-text={so_text?.('items.time', item.id)}>{item.time}</bdi></p>{/if}
									</div>
									<div class="schedule__what">
										{#if has(words(item.title))}<p data-so-text={so_text?.('items.title', item.id)} class={['schedule__title', so_o?.title]}>{item.title}</p>{/if}
										{#if has(words(item.details))}<p data-so-text={so_text?.('items.details', item.id)} class="schedule__details">{item.details}</p>{/if}
									</div>
									{#if has(words(item.place))}<p data-so-text={so_text?.('items.place', item.id)} class="schedule__place">{item.place}</p>{/if}
								</li>
							{/each}
						</ol>
					</div>
				{/each}
				{#if has(actionLabel)}
					<SoLink data-so-text={so_text?.('actionLabel')} link={actionLink} appearance="primary" class={['schedule__action', so_o?.action]}>{actionLabel}</SoLink>
				{/if}
			</div>
		{/if}
	</div>
</section>

<style>
	.schedule {
		--schedule-ground: var(--so-color-background);
		--schedule-rule: var(--so-color-border);
		--schedule-quiet: var(--so-color-muted);
		background-color: var(--schedule-ground);
		color: var(--so-color-text);
		padding-block: var(--so-space-section);
	}
	.schedule:where(.schedule--tone-muted) { --schedule-ground: var(--so-color-surface-alt); }
	.schedule:where(.schedule--tone-inverse) {
		--schedule-ground: var(--so-color-inverse);
		--schedule-rule: color-mix(in srgb, var(--so-color-on-inverse) 18%, transparent);
		--schedule-quiet: color-mix(in srgb, var(--so-color-on-inverse) 78%, transparent);
		color: var(--so-color-on-inverse);
	}
	.schedule__inner {
		max-width: calc(var(--so-container-content) + 2 * var(--so-container-gutter));
		margin-inline: auto;
		padding-inline: var(--so-container-gutter);
	}

	/* Keep the introduction together. A heading on its own keeps the compact ride timetable size. */
	.schedule__intro { display: grid; gap: var(--so-space-sm) var(--so-grid-gutter); margin-block-end: var(--so-space-xl); }
	.schedule__intro:where(:has(.schedule__intro-title:only-child)) { margin-block-end: var(--so-space-2xl); }
	.schedule__eyebrow { margin: 0 0 var(--so-space-xs); color: var(--so-surface-ink, var(--so-color-brand)); font-size: var(--so-text-eyebrow-size); font-weight: var(--so-text-eyebrow-weight); letter-spacing: var(--so-text-eyebrow-tracking); text-transform: var(--so-text-eyebrow-transform); }
	.schedule__heading { margin: 0; max-width: 18em; font-family: var(--so-text-h2-family); font-size: var(--so-text-trade-size, var(--so-text-h2-size)); font-weight: var(--so-text-h2-weight); line-height: var(--so-text-h2-line-height); letter-spacing: var(--so-text-h2-tracking); text-wrap: balance; }
	:where(.schedule__intro-title:not(:only-child)) .schedule__heading { font-size: max(2.375rem, calc(var(--so-text-h2-size) * 0.8)); }
	.schedule__lead { margin: 0; max-width: 65ch; font-size: var(--so-text-body-size); line-height: var(--so-text-body-line-height); text-wrap: pretty; }
	@media (min-width: 768px) {
		.schedule__intro { grid-template-columns: repeat(12, minmax(0, 1fr)); }
		.schedule__intro-title, .schedule__lead { grid-column: 1 / -1; }
		.schedule__intro-title:only-child { grid-column: span 7; }
	}

	/* A single departure has its day and time together. A full programme shares a heading. */
	.schedule__body { display: flex; flex-direction: column; align-items: flex-start; }
	.schedule__day { align-self: stretch; min-width: 0; }
	.schedule__day-heading { margin: 0; padding-block: var(--so-space-md); border-block-start: 2px solid currentColor; font-family: var(--so-font-display); font-size: var(--so-text-h3-size); font-weight: var(--so-text-h3-weight); letter-spacing: var(--so-text-h3-tracking); }
	.schedule__items { margin: 0; padding: 0; list-style: none; }
	.schedule__item {
		display: grid;
		grid-template-columns: minmax(0, 3fr) minmax(0, 6fr) minmax(0, 3fr);
		gap: var(--so-space-md);
		padding-block: var(--so-space-lg);
		border-block-start: 1px solid var(--schedule-rule);
	}
	.schedule__when, .schedule__what { display: grid; align-content: start; gap: var(--so-space-xs); min-width: 0; }
	.schedule__time { margin: 0; font-weight: var(--so-text-button-weight); font-variant-numeric: tabular-nums lining-nums; }
	:where(.schedule__item--single) .schedule__time {
		font: var(--so-text-h3-weight) clamp(1.75em, 4cqw, 3.5em)/1 var(--so-font-display);
		font-variant-numeric: tabular-nums;
		letter-spacing: var(--so-text-h3-tracking);
		text-wrap: balance;
	}
	:where(.schedule--tone-inverse .schedule__item--single) .schedule__time { color: var(--so-color-accent); }
	.schedule__weekday, .schedule__title { margin: 0; font: var(--so-text-h3-weight) var(--so-text-wordmark-size, var(--so-text-h3-size))/1.1 var(--so-font-display); letter-spacing: var(--so-text-h3-tracking); }
	.schedule__details { margin: 0; max-width: 40em; color: var(--schedule-quiet); text-wrap: pretty; }
	.schedule__place { margin: 0; font-weight: var(--so-text-button-weight); }
	:global(.schedule__action) { margin-block-start: var(--so-space-lg); }
	@media (max-width: 767.98px) {
		.schedule__item { grid-template-columns: minmax(0, 2fr) minmax(0, 3fr); row-gap: var(--so-space-xs); }
		.schedule__when { grid-row: span 2; }
		.schedule__weekday { font-size: var(--so-text-body-size); }
		.schedule__place { grid-column: 2; }
	}

	:where(:global(.intro--pictured)) + .schedule { padding-block-start: clamp(2.5rem, 4.5vw, 5rem); }
	:where(:global(.intro--pictured) + .schedule) .schedule__intro { margin-block-end: clamp(1.5rem, 2.1vw, 2rem); }
	@media (min-width: 768px) {
		.schedule__place { justify-self: end; text-align: end; }
	}
	@media (max-width: 369px) {
		:where(.schedule__item--single) .schedule__time { font-size: clamp(1.41em, 7.4cqw, 1.65em); }
	}
</style>
