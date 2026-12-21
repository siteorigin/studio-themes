<script>
	/** Each run of entries shares a day heading. The order comes from the list, even when a day occurs twice. */
	import { has } from '../runtime/util.js';
	import SoLink from '../runtime/Link.svelte';

	let {
		eyebrow = 'Hours',
		heading = 'When to call',
		headingLevel = 'h2',
		lead = 'Have your street name and a short description of the work to hand.',
		items,
		actionLabel = '',
		actionLink = null,
		variant_tone = 'default',
		variant_layout = 'default',
		so_text,
		so_editing,
		so_o = undefined,
		so_id = undefined,
		so_appear = undefined,
		so_stagger = undefined,
		class: className = ''
	} = $props();

	const hasIntro = $derived(has(eyebrow) || has(heading) || has(lead));
	const action = $derived(has(actionLabel) && (has(actionLink?.href) || so_editing));
	/** Each day's heading sits one level below the section's (Heading 6 at most), or at its level once that is cleared. */
	const dayHeading = $derived(has(heading) ? `h${Math.min(Number(/^h([1-6])$/.exec(headingLevel)?.[1] ?? 2) + 1, 6)}` : headingLevel === 'h1' ? 'h2' : headingLevel);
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
</script>

{#if hasIntro || has(days) || action || so_editing}
<section
	class={['schedule', 'so-section', `schedule--tone-${variant_tone}`, `schedule--layout-${variant_layout}`, so_o?.root, className]}
	id={so_id} data-appear={so_appear} data-appear-stagger={so_stagger}
>
	<div class={['schedule__inner', so_o?.container]}>
		{#if hasIntro}
			<div class={['schedule__intro', so_o?.intro]}>
				{#if has(eyebrow)}<p data-so-text={so_text?.('eyebrow')} class="schedule__eyebrow">{eyebrow}</p>{/if}
				{#if has(heading)}
					<svelte:element this={headingLevel} data-so-text={so_text?.('heading')} class={['schedule__heading', so_o?.heading]}>{heading}</svelte:element>
				{/if}
				{#if has(lead)}<p data-so-text={so_text?.('lead')} class={['schedule__lead', so_o?.lead]}>{lead}</p>{/if}
			</div>
		{/if}
		{#if has(days) || action}
			<div class={['schedule__body', so_o?.body]}>
				{#each days as day (day.id)}
					<div class="schedule__day">
						{#if has(day.label)}
							<svelte:element this={dayHeading} class={['schedule__day-heading', so_o?.day]}>{day.label}</svelte:element>
						{/if}
						<ol class="schedule__items" role="list">
							{#each day.items as item (item.id)}
								<li class={['schedule__item', so_o?.item]}>
									<!-- A time reads in its own direction, so "10:30–11:15" never runs backwards in right-to-left text. -->
									{#if has(words(item.time))}<p class={['schedule__time', so_o?.time]}><bdi data-so-text={so_text?.('items.time', item.id)}>{item.time}</bdi></p>{/if}
									{#if has(words(item.title)) || has(words(item.details)) || has(words(item.place))}
										<div class="schedule__entry">
											{#if has(words(item.title))}
												<p class={['schedule__title', so_o?.title]}>
													{#if has(item.link?.href)}
														<SoLink data-so-text={so_text?.('items.title', item.id)} link={item.link} appearance="link" class="schedule__link">{item.title}</SoLink>
													{:else}
														<span data-so-text={so_text?.('items.title', item.id)}>{item.title}</span>
													{/if}
												</p>
											{/if}
											{#if has(words(item.details))}<p data-so-text={so_text?.('items.details', item.id)} class={['schedule__details', so_o?.details]}>{item.details}</p>{/if}
											{#if has(words(item.place))}<p data-so-text={so_text?.('items.place', item.id)} class={['schedule__place', so_o?.place]}>{item.place}</p>{/if}
										</div>
									{/if}
								</li>
							{/each}
						</ol>
					</div>
				{/each}
				{#if action}
					<SoLink data-so-text={so_text?.('actionLabel')} link={actionLink} appearance="primary" class={['schedule__action', so_o?.action]}>{actionLabel}</SoLink>
				{/if}
			</div>
		{/if}
	</div>
</section>
{/if}

<style>
	/*
	 * Purlin's schedule, which suits opening hours and service windows as well as an event day: each day is a heavy rule
	 * and a heading over a two-column rule table, the time first and the detail beside it, one hairline between rows.
	 */
	:where(.schedule--tone-default) { background-color: var(--so-color-background); color: var(--so-color-text); }
	:where(.schedule--tone-muted) { background-color: var(--so-color-surface-alt); color: var(--so-color-text); }
	:where(.schedule--tone-inverse) { background-color: var(--so-color-inverse); color: var(--so-color-on-inverse); --schedule-rule: color-mix(in srgb, currentColor 24%, transparent); --schedule-quiet: color-mix(in srgb, currentColor 80%, transparent); }

	.schedule { container: schedule / inline-size; align-content: center; padding-block: var(--so-space-section); }
	.schedule__inner {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: var(--so-space-xl);
		max-width: calc(var(--so-container-content) + 2 * var(--so-container-gutter));
		margin-inline: auto;
		padding-inline: var(--so-container-gutter);
		min-width: 0;
	}
	.schedule__intro { display: grid; align-content: start; gap: var(--so-space-sm); max-width: 46rem; min-width: 0; }
	.schedule__eyebrow {
		display: flex;
		align-items: center;
		gap: var(--so-space-xs);
		font-family: var(--so-text-eyebrow-family);
		font-size: var(--so-text-eyebrow-size);
		font-weight: var(--so-text-eyebrow-weight);
		line-height: var(--so-text-eyebrow-line-height);
		letter-spacing: var(--so-text-eyebrow-tracking);
		font-stretch: var(--so-container-label-lettering, normal);
		text-transform: var(--so-text-eyebrow-transform);
		color: var(--so-surface-ink, var(--so-color-brand));
	}
	.schedule__eyebrow::before { content: ''; flex: none; width: 0.6em; height: 0.6em; background: var(--so-eyebrow-mark, var(--so-color-accent)); }
	.schedule__heading {
		font-family: var(--so-text-h2-family);
		font-size: var(--so-text-h2-size);
		font-weight: var(--so-text-h2-weight);
		line-height: var(--so-text-h2-line-height);
		letter-spacing: var(--so-text-h2-tracking);
		text-transform: var(--so-text-h2-transform, none);
		font-stretch: var(--so-container-display-lettering, normal);
		text-wrap: balance;
	}
	.schedule__heading:where(h1) {
		font-family: var(--so-text-h1-family);
		font-size: var(--so-text-h1-size);
		font-weight: var(--so-text-h1-weight);
		line-height: var(--so-text-h1-line-height);
		letter-spacing: var(--so-text-h1-tracking);
		text-transform: var(--so-text-h1-transform, none);
	}
	.schedule__lead {
		max-width: 36em;
		font-size: var(--so-text-lead-size);
		line-height: var(--so-text-lead-line-height);
		letter-spacing: var(--so-text-lead-tracking);
		color: var(--schedule-quiet, var(--so-color-muted));
	}

	.schedule__body {
		--schedule-time: 11;
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		container: schedule-body / inline-size;
		gap: var(--so-space-xl);
		width: 100%;
		max-width: 56rem;
		min-width: 0;
	}
	.schedule__day { display: grid; min-width: 0; }
	.schedule__day-heading {
		font-family: var(--so-text-h3-family);
		font-size: var(--so-text-h3-size);
		font-weight: var(--so-text-h3-weight);
		line-height: var(--so-text-h3-line-height);
		letter-spacing: var(--so-text-h3-tracking);
		text-transform: var(--so-text-h3-transform, none);
		font-stretch: var(--so-container-label-lettering, normal);
		padding-block: var(--so-space-sm);
		border-block-start: 2px solid currentColor;
	}
	.schedule__items { margin: 0; padding: 0; list-style: none; border-block-end: 1px solid var(--schedule-rule, var(--so-color-border)); }
	.schedule__item { position: relative; display: grid; grid-template-columns: minmax(0, 1fr); row-gap: var(--so-space-xs); padding-block: var(--so-space-md); border-block-start: 1px solid var(--schedule-rule, var(--so-color-border)); min-width: 0; }
	.schedule__item:where(:first-child) { border-block-start: 0; }
	.schedule__entry { display: grid; row-gap: inherit; min-width: 0; }
	.schedule__time, .schedule__title, .schedule__details, .schedule__place { margin: 0; min-width: 0; }
	.schedule__time {
		font-family: var(--so-text-h3-family);
		font-size: var(--so-text-body-size);
		font-weight: var(--so-text-h3-weight);
		line-height: var(--so-text-body-line-height);
		font-variant-numeric: tabular-nums;
		color: var(--so-surface-ink, var(--so-color-brand));
	}
	.schedule__title { font-size: var(--so-text-body-size); font-weight: var(--so-text-h3-weight); line-height: var(--so-text-body-line-height); }
	:where(.schedule__title) :global(.schedule__link) { color: inherit; text-underline-offset: 0.18em; }
	:where(.schedule__title) :global(.schedule__link)::after { content: ''; position: absolute; inset: 0; }
	:where(.schedule__item) :global(.schedule__link:where(:focus-visible)) { outline: none; }
	:where(.schedule__title) :global(.schedule__link:where(:focus-visible))::after {
		inset-block: min(4px, var(--so-space-xs));
		inset-inline: calc(-1 * var(--so-space-xs));
		outline: 2px solid currentColor;
		outline-offset: -2px;
	}
	.schedule__details {
		font-size: var(--so-text-body-size);
		line-height: var(--so-text-body-line-height);
		letter-spacing: var(--so-text-body-tracking);
		color: var(--schedule-quiet, var(--so-color-muted));
	}
	.schedule__place { font-size: var(--so-text-small-size); line-height: var(--so-text-small-line-height); color: var(--schedule-quiet, var(--so-color-muted)); }
	:where(.schedule__inner) :global(.schedule__action) { justify-self: start; }

	@container schedule (min-width: 60rem) {
		:where(.schedule--layout-split) .schedule__inner:where(:has(> .schedule__intro + .schedule__body)) {
			--schedule-columns: max(2, var(--so-grid-columns));
			--schedule-span: round(max(1, var(--schedule-columns) / 3), 1);
			grid-template-columns: repeat(var(--schedule-columns), minmax(0, 1fr));
			column-gap: var(--so-grid-gutter);
			align-items: start;
		}
		:where(.schedule--layout-split) .schedule__intro:where(:not(:only-child)) { grid-column: 1 / span var(--schedule-span); }
		:where(.schedule--layout-split .schedule__intro) + .schedule__body { grid-column: calc(var(--schedule-span) + 1) / -1; max-width: none; }
	}
	/* A single time takes one track, whatever number of lines the text beside it needs. */
	@container schedule-body (min-width: 36rem) {
		.schedule__item:where(:has(> .schedule__time + .schedule__entry)) {
			grid-template-columns: min(42%, var(--schedule-time) * 1rem) minmax(0, 1fr);
			column-gap: var(--so-space-lg);
		}
	}

	/* An opening-hours board hangs the times from one heavy rule per day. */
	:where(.schedule--layout-hours) .schedule__body { gap: 0; }
	:where(.schedule--layout-hours) .schedule__day { border-block-start: 2px solid currentColor; }
	:where(.schedule--layout-hours) .schedule__day-heading { border: 0; padding-block: var(--so-space-md) 0; }
	:where(.schedule--layout-hours) .schedule__items { border-block-end: 0; }
	:where(.schedule--layout-hours) .schedule__time {
		font-size: var(--so-text-h3-size);
		line-height: var(--so-text-h3-line-height);
		letter-spacing: var(--so-text-h3-tracking);
		font-stretch: var(--so-container-label-lettering, normal);
	}
	:where(.schedule--layout-hours .schedule__body) :global(.schedule__action) { margin-block-start: var(--so-space-md); }
	@container schedule-body (min-width: 36rem) {
		:where(.schedule--layout-hours) .schedule__day:where(:has(.schedule__day-heading)) {
			grid-template-columns: minmax(0, 4fr) minmax(0, 8fr);
			column-gap: var(--so-grid-gutter);
		}
		:where(.schedule--layout-hours) .schedule__day-heading { padding-block-end: var(--so-space-md); }
		:where(.schedule--layout-hours) .schedule__item { grid-template-columns: minmax(0, 1fr); }
	}
	/* Day and time alone usually still fit side by side on a phone. */
	@container schedule-body (min-width: 19rem) and (max-width: 35.99rem) {
		:where(.schedule--layout-hours) .schedule__day:where(:has(.schedule__day-heading):not(:has(.schedule__entry))) {
			grid-template-columns: minmax(0, 1fr) fit-content(52%);
			column-gap: var(--so-space-sm);
		}
		:where(.schedule--layout-hours) .schedule__day-heading { padding-block-end: var(--so-space-md); }
	}
	@media (forced-colors: active) { .schedule__eyebrow::before { background: Highlight; } }
</style>
