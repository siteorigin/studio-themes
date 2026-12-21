<script>
	/**
	 * A first visit and each one after, drawn to their length: two blocks, as wide as their minutes are to each other, with
	 * the time in large words, what it is, what it costs and a line about it. On a phone the blocks stand one on the other
	 * and their height carries the minutes instead. A visit with no minutes is left out, and the other takes the page's
	 * width. Each is a set of plain properties, so a service's own page can fill them from its entry.
	 */
	import { has } from '../runtime/util.js';
	import SoLink from '../runtime/Link.svelte';

	let {
		heading = 'How long is a visit?',
		headingLevel = 'h2',
		lead = '',
		firstTitle = 'First visit',
		firstMinutes = '45',
		firstPrice = '£65',
		firstNote = 'We’ll talk about what brings you in and agree on a plan.',
		nextTitle = 'Follow-up visit',
		nextMinutes = '30',
		nextPrice = '£50',
		nextNote = 'In person or by video.',
		unit = 'minutes',
		actionLabel = '',
		actionLink = null,
		variant_tone = 'default',
		variant_scale = 'default',
		so_text,
		so_editing,
		so_o = undefined,
		so_id = undefined,
		so_appear = undefined,
		so_stagger = undefined,
		class: className = ''
	} = $props();

	/**
	 * A visit's length in minutes, or undefined unless the whole entry is one length: hours, minutes or both, a number
	 * alone being minutes ("40", "45 min", "1 hour", "1,5 h.", "1 h 30 min"). An hour unit is read first, so a word for
	 * minutes never makes an hour one minute. Arabic and Persian digits are read too; the page keeps the owner's own words
	 * and digits.
	 */
	const digits = (visit) => String(visit.length ?? '').replace(/[٠-٩۰-۹]/g, (digit) => String(digit.charCodeAt(0) % 16)).replace(/٫/g, '.').trim();
	const escaped = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
	const minuteUnit = $derived(`min(?:s|utes?)?|m${has(unit) ? `|${escaped(String(unit).trim()).replace(/\s+/g, '\\s+')}` : ''}`);
	function duration(visit) {
		const amount = '(\\d+(?:[.,]\\d+)?|[.,]\\d+)';
		const length = new RegExp(`^(?:${amount}\\s*(?:hours?|hrs?|h)\\.?[,\\s]*(?:and\\s+)?)?(?:${amount}\\s*(?:${minuteUnit})?\\.?)?$`, 'i').exec(digits(visit));
		if (!length?.[1] && !length?.[2]) return undefined;
		const [hours, minutes] = [length[1], length[2]].map((part) => Number((part ?? '0').replace(',', '.')));
		return hours * 60 + minutes;
	}
	/** A visit is here while its length says something: a blank or a zero ("0", "0 min") leaves it out. */
	const visits = $derived([
		{ key: 'first', title: firstTitle, length: firstMinutes, price: firstPrice, note: firstNote },
		{ key: 'next', title: nextTitle, length: nextMinutes, price: nextPrice, note: nextNote }
	].filter((visit) => digits(visit) !== '' && duration(visit) !== 0));
	/** A range ("30–40") or "by arrangement" can't be measured, so it is never drawn to scale: the visits share the row. */
	const scaled = $derived(variant_scale !== 'equal' && visits.every((visit) => duration(visit) > 0));
	/** A visit's share, kept between five minutes and eight hours so one mistyped figure cannot squeeze out the other. */
	const minutes = (visit) => scaled ? Math.min(480, Math.max(5, duration(visit))) : 1;
	/** A number, or a range of two, written with no unit of its own, takes the shared word. */
	const bare = (visit) => /^\d+(?:[.,]\d+)?(?:\s*(?:[-–—]|to)\s*\d+(?:[.,]\d+)?)?$/.test(digits(visit));
	const tracks = $derived(visits.map((visit) => `minmax(min(18rem, 45%), ${minutes(visit)}fr)`).join(' '));
	const longest = $derived(Math.max(...visits.map(minutes), 1));
	const acts = $derived(has(actionLabel) && has(actionLink));
</script>

{#if visits.length || so_editing || (headingLevel === 'h1' && has(heading))}
<section class={['visits', 'so-section', `visits--tone-${variant_tone}`, so_o?.root, className]} id={so_id} data-appear={so_appear} data-appear-stagger={so_stagger}>
	<div class={['visits__inner', 'so-container', so_o?.container]}>
		{#if has(heading) || has(lead)}
			<div class={['visits__intro', so_o?.intro]}>
				{#if has(heading)}<svelte:element this={headingLevel} data-so-text={so_text?.('heading')} class={['visits__heading', so_o?.heading]}>{heading}</svelte:element>{/if}
				{#if has(lead)}<p data-so-text={so_text?.('lead')} class={['visits__lead', so_o?.lead]}>{lead}</p>{/if}
			</div>
		{/if}
		{#if visits.length}
			<ol class={['visits__list', so_o?.list]} role="list" style:--visits-tracks={tracks}>
				{#each visits as visit (visit.key)}
					<li class={['visits__visit', so_o?.visit]} style:--visits-share={minutes(visit) / longest}>
						<p class={['visits__time', so_o?.time]}>
							<span data-so-text={so_text?.(`${visit.key}Minutes`)}>{visit.length}</span>
							{#if bare(visit) && has(unit)}<span data-so-text={so_text?.('unit')} class:visits__long-unit={unit.length > 12}>{unit}</span>{/if}
						</p>
						{#if has(visit.title) || has(visit.price) || has(visit.note)}
							<div class="visits__words">
								{#if has(visit.title) || has(visit.price)}
									<p class="visits__what">
										{#if has(visit.title)}<span data-so-text={so_text?.(`${visit.key}Title`)} class={['visits__title', so_o?.title]}>{visit.title}</span>{/if}
										{#if has(visit.price)}<span data-so-text={so_text?.(`${visit.key}Price`)} class={['visits__price', so_o?.price]}>{visit.price}</span>{/if}
									</p>
								{/if}
								{#if has(visit.note)}<p data-so-text={so_text?.(`${visit.key}Note`)} class={['visits__note', so_o?.note]}>{visit.note}</p>{/if}
							</div>
						{/if}
					</li>
				{/each}
			</ol>
		{/if}
		{#if acts}<SoLink data-so-text={so_text?.('actionLabel')} link={actionLink} appearance="primary" class={so_o?.action}>{actionLabel}</SoLink>{/if}
	</div>
</section>
{/if}

<style>
	.visits {
		--visits-quiet: var(--so-color-muted);
		align-content: center;
		padding-block: var(--so-space-2xl);
		background: var(--so-color-background);
		color: var(--so-color-text);
	}
	.visits:where(.visits--tone-muted) {
		background: var(--so-color-surface-alt);
	}
	.visits:where(.visits--tone-inverse) {
		background: var(--so-color-inverse);
		color: var(--so-color-on-inverse);
		--visits-quiet: var(--so-color-on-inverse);
	}
	.visits:where(.visits--tone-opening) {
		background: var(--so-color-opening, var(--so-color-surface-alt));
		color: var(--so-color-on-opening, var(--so-color-text));
		--visits-quiet: var(--so-color-on-opening-muted, var(--so-color-muted));
	}
	.visits__inner {
		display: grid;
		justify-items: start;
		row-gap: var(--so-space-lg);
	}
	.visits__intro {
		display: grid;
		gap: var(--so-space-xs);
		max-width: 40rem;
	}
	.visits__heading {
		font-family: var(--so-text-h2-family);
		font-size: var(--so-text-h2-size);
		line-height: var(--so-text-h2-line-height);
		font-weight: var(--so-text-h2-weight);
		letter-spacing: var(--so-text-h2-tracking);
		text-wrap: balance;
	}
	.visits__heading:where(h1) {
		font-family: var(--so-text-h1-family);
		font-size: var(--so-text-h1-size);
		line-height: var(--so-text-h1-line-height);
		font-weight: var(--so-text-h1-weight);
		letter-spacing: var(--so-text-h1-tracking);
		text-transform: var(--so-text-h1-transform, none);
	}
	.visits__lead {
		max-width: 27em;
		color: var(--visits-quiet);
		font-size: var(--so-text-lead-size);
		line-height: var(--so-text-lead-line-height);
	}
	.visits__list {
		--visits-height: 17;
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: var(--so-space-2xs);
		width: 100%;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	/* A block: the first on the theme's own colour, those after it on the opening's, so the start of it all stands out. */
	.visits__visit {
		display: flex;
		flex-direction: column;
		justify-content: space-between;
		gap: var(--so-space-lg);
		min-width: 0;
		min-height: calc(var(--visits-height) * 1rem * var(--visits-share));
		padding: var(--so-space-lg);
		border-radius: var(--so-radius-md);
		background: var(--so-color-opening, var(--so-color-surface-alt));
		color: var(--so-color-on-opening, var(--so-color-text));
	}
	/* Keep the second block separate from an opening or a dark ground. The first uses the drawing ink
	   on the opening, including when the brand colour is the opening itself. */
	:where(.visits--tone-opening, .visits--tone-inverse) .visits__visit {
		background: var(--so-color-surface);
		color: var(--so-color-text);
	}
	.visits__visit:where(:first-child) {
		background: var(--so-color-brand);
		color: var(--so-color-on-brand);
	}
	:where(.visits--tone-opening) .visits__visit:where(:first-child) {
		background: var(--so-color-opening-figure, var(--so-color-brand));
		color: var(--so-color-on-opening-figure, var(--so-color-on-brand));
	}
	.visits__time {
		font-family: var(--so-text-h1-family);
		font-size: var(--so-text-h1-size);
		line-height: var(--so-text-h1-line-height);
		font-weight: var(--so-text-h1-weight);
		letter-spacing: var(--so-text-h1-tracking);
		font-variant-numeric: lining-nums tabular-nums;
		overflow-wrap: anywhere;
		text-wrap: balance;
	}
	.visits__long-unit {
		display: block;
		font-size: var(--so-text-lead-size);
		line-height: var(--so-text-lead-line-height);
		letter-spacing: var(--so-text-lead-tracking);
		hyphens: auto;
	}
	.visits__words {
		display: grid;
		gap: var(--so-space-2xs);
	}
	.visits__what {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		justify-content: space-between;
		gap: var(--so-space-2xs) var(--so-space-md);
		font-family: var(--so-text-h3-family);
		font-size: var(--so-text-h3-size);
		line-height: var(--so-text-h3-line-height);
		font-weight: var(--so-text-h3-weight);
	}
	.visits__note {
		max-width: 27em;
	}
	@media (min-width: 768px) {
		.visits__list {
			grid-template-columns: var(--visits-tracks);
		}
		.visits__visit {
			min-height: calc(var(--visits-height) * 1rem);
		}
	}
</style>
