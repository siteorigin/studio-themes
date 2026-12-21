<script>
	/** A visit starts with an address and a way in. Pair a map or entrance photo with the hours and any exceptions. */
	import { has } from '../runtime/util.js';
	import SoLink from '../runtime/Link.svelte';

	let {
		eyebrow = 'Visit us',
		heading = 'Come to the workshop',
		headingLevel = 'h2',
		lead = 'The sample table is by the front window. Bring a door or drawer front if you’re matching a finish.',
		address = '12 Harbor Lane\nMillbrook',
		directionsLabel = '',
		directionsLink = null,
		access = 'For step-free access, take the path along the right side of the building.',
		hoursHeading = 'Opening hours',
		hours,
		notice = '',
		actionLabel = '',
		actionLink = null,
		density = 'regular',
		variant_tone = 'default',
		variant_layout = 'default',
		slot_location = undefined,
		so_editing = false,
		so_text,
		so_o = undefined,
		so_oi,
		so_id = undefined,
		so_appear = undefined,
		so_stagger = undefined,
		class: className = ''
	} = $props();

	const hasIntro = $derived(has(eyebrow) || has(heading) || has(lead));
	const directions = $derived(has(directionsLabel) && (has(directionsLink) || so_editing));
	const booking = $derived(has(actionLabel) && (has(actionLink) || so_editing));
	const itemHeading = $derived(`h${Math.min(Number(/^h([1-6])$/.exec(headingLevel)?.[1] ?? 2) + 1, 6)}`);
	// With an entrance picture or map, keep the address with the hours across from it.
	const besideHours = $derived(
		slot_location && hasIntro && (has(address) || directions || has(access)) && (has(hours) || has(notice) || booking)
	);
</script>

<section
	class={['visit', 'so-section', `visit--tone-${variant_tone}`, `visit--layout-${variant_layout}`, `visit--density-${density}`, so_editing && 'visit--editing', so_o?.root, className]}
	id={so_id} data-appear={so_appear} data-appear-stagger={so_stagger}
>
	<div class={['visit__inner', so_o?.container]}>
		{#if hasIntro || has(address) || has(access) || directions || slot_location || so_editing}
			<div class={['visit__place', so_o?.place]}>
				{#if hasIntro}
					<div class={['visit__intro', so_o?.intro]}>
						{#if has(eyebrow)}<p data-so-text={so_text?.('eyebrow')} class="visit__eyebrow">{eyebrow}</p>{/if}
						{#if has(heading)}
							<svelte:element this={headingLevel} data-so-text={so_text?.('heading')} class={['visit__heading', so_o?.heading]}>{heading}</svelte:element>
						{/if}
						{#if has(lead)}<p data-so-text={so_text?.('lead')} class={['visit__lead', so_o?.lead]}>{lead}</p>{/if}
					</div>
				{/if}
				{#if !besideHours}
					{#if has(address) || directions}
						<div class="visit__where">
							{#if has(address)}<p class={['visit__address', so_o?.address]} data-so-text={so_text?.('address')}>{address}</p>{/if}
							{#if directions}
								<SoLink link={directionsLink} appearance="text" class={['visit__directions', so_o?.directions]} data-so-text={so_text?.('directionsLabel')}>{directionsLabel}</SoLink>
							{/if}
						</div>
					{/if}
					{#if has(access)}<p class={['visit__access', so_o?.access]} data-so-text={so_text?.('access')}>{access}</p>{/if}
				{/if}
				{#if slot_location || so_editing}
					<div class="visit__location">
						{@render slot_location?.()}
					</div>
				{/if}
			</div>
		{/if}
		{#if has(hours) || has(notice) || booking}
			<div class={['visit__beside', besideHours && 'visit__beside--address']}>
				{#if besideHours}
					<!-- Still the Location part: hidden or spaced, the address goes with its picture, never with the hours. -->
					<div class={['visit__arrival', so_o?.place]}>
						{#if has(address) || directions}
							<div class="visit__where">
								{#if has(address)}<p class={['visit__address', so_o?.address]} data-so-text={so_text?.('address')}>{address}</p>{/if}
								{#if directions}
									<SoLink link={directionsLink} appearance="text" class={['visit__directions', so_o?.directions]} data-so-text={so_text?.('directionsLabel')}>{directionsLabel}</SoLink>
								{/if}
							</div>
						{/if}
						{#if has(access)}<p class={['visit__access', so_o?.access]} data-so-text={so_text?.('access')}>{access}</p>{/if}
					</div>
				{/if}
				<div class={['visit__schedule', so_o?.schedule]}>
					{#if has(hours)}
						<div class="visit__hours">
							{#if has(hoursHeading)}
								{#if has(heading)}
									<svelte:element this={itemHeading} class={['visit__title', so_o?.hoursHeading]} data-so-text={so_text?.('hoursHeading')}>{hoursHeading}</svelte:element>
								{:else}
									<svelte:element this={headingLevel} class={['visit__title', so_o?.hoursHeading]} data-so-text={so_text?.('hoursHeading')}>{hoursHeading}</svelte:element>
								{/if}
							{/if}
							<ul class="visit__ledger">
								{#each hours as item (item.id)}
									{#if has(item.day) || has(item.time) || has(item.note)}
										<li class={['visit__row', so_o?.row, so_oi?.[item.id]?.row]}>
											{#if has(item.day)}<p class={['visit__day', so_o?.day, so_oi?.[item.id]?.day]} data-so-text={so_text?.('hours.day', item.id)}>{item.day}</p>{/if}
											{#if has(item.time)}<p class={['visit__time', so_o?.time, so_oi?.[item.id]?.time]} data-so-text={so_text?.('hours.time', item.id)}>{item.time}</p>{/if}
											{#if has(item.note)}<p class={['visit__note', so_o?.note, so_oi?.[item.id]?.note]} data-so-text={so_text?.('hours.note', item.id)}>{item.note}</p>{/if}
										</li>
									{/if}
								{/each}
							</ul>
						</div>
					{/if}
					{#if has(notice)}<p class={['visit__notice', so_o?.notice]} data-so-text={so_text?.('notice')}>{notice}</p>{/if}
					{#if booking}
						<SoLink link={actionLink} appearance="primary" class={['visit__action', so_o?.action]} data-so-text={so_text?.('actionLabel')}>{actionLabel}</SoLink>
					{/if}
				</div>
			</div>
		{/if}
	</div>
</section>

<style>
	.visit {
		padding-block: var(--so-space-section);
		padding-inline: var(--so-container-gutter);
		background: var(--so-color-background);
		color: var(--so-color-text);
		/* A minimum height set on the section leaves room; the content sits in the middle of it. */
		align-content: center;
	}
	.visit:where(.visit--tone-muted) {
		background: var(--so-color-surface-alt);
	}
	.visit:where(.visit--tone-inverse) {
		background: var(--so-color-inverse);
		color: var(--so-color-on-inverse);
	}

	.visit:where(:not(.visit--editing):not(:has(.visit__place, .visit__row, .visit__notice, :global(.visit__action)))),
	.visit__schedule:where(:not(:has(.visit__row, .visit__notice, :global(.visit__action)))),
	.visit__hours:where(:not(:has(.visit__row))) {
		display: none;
	}
	.visit__inner {
		--visit-split: 6;
		display: flex;
		flex-wrap: wrap;
		row-gap: var(--so-space-2xl);
		column-gap: var(--so-space-2xl);
		max-width: var(--so-container-content);
		margin-inline: auto;
		align-items: start;
	}
	:where(.visit--layout-stack) .visit__inner {
		flex-direction: column;
		max-width: var(--so-container-reading);
	}
	/* Without the address in it, the hours stand in the row by themselves. */
	.visit__beside {
		display: contents;
	}
	.visit__place,
	.visit__beside:where(.visit__beside--address),
	.visit__arrival,
	.visit__schedule {
		display: flex;
		flex-direction: column;
		align-items: start;
		gap: var(--so-space-lg);
		min-width: min(100%, 20rem);
		width: 100%;
	}
	.visit__schedule {
		container: hours / inline-size;
	}
	/* Splitting by the row’s free space keeps the inspector handle accurate.
	   A nested placement wraps as soon as either column needs more room. */
	:where(.visit--layout-default, .visit--layout-hours-first) .visit__place {
		flex: var(--visit-split) 1 0;
	}
	:where(.visit--layout-default, .visit--layout-hours-first) .visit__beside,
	:where(.visit--layout-default, .visit--layout-hours-first) :where(.visit__beside:not(.visit__beside--address)) > .visit__schedule {
		flex: calc(12 - var(--visit-split)) 1 0;
	}
	/* As tall as the address and hours beside it, so the editor finds the two side by side and draws their divider. */
	:where(.visit__inner:has(> .visit__beside--address)) > .visit__place {
		align-self: stretch;
	}
	:where(.visit--layout-hours-first) .visit__inner {
		flex-direction: row-reverse;
	}

	.visit__intro {
		display: flex;
		flex-direction: column;
		gap: var(--so-space-xs);
		max-width: min(100%, var(--so-container-reading));
	}
	.visit__eyebrow {
		font-family: var(--so-text-eyebrow-family);
		font-size: var(--so-text-eyebrow-size);
		line-height: var(--so-text-eyebrow-line-height);
		font-weight: var(--so-text-eyebrow-weight);
		letter-spacing: var(--so-text-eyebrow-tracking);
		text-transform: var(--so-text-eyebrow-transform, none);
		color: var(--so-color-brand);
	}
	:where(.visit--tone-inverse) .visit__eyebrow {
		color: var(--so-color-accent);
	}
	.visit__heading {
		font-family: var(--so-text-h2-family);
		font-size: var(--so-text-h2-size);
		line-height: var(--so-text-h2-line-height);
		font-weight: var(--so-text-h2-weight);
		letter-spacing: var(--so-text-h2-tracking);
		text-transform: var(--so-text-h2-transform, none);
	}
	.visit__lead:where(:not(:first-child)) {
		margin-block-start: var(--so-space-xs);
	}
	.visit__lead {
		max-width: 52ch;
		font-family: var(--so-text-lead-family);
		font-size: var(--so-text-lead-size);
		line-height: var(--so-text-lead-line-height);
		font-weight: var(--so-text-lead-weight);
		letter-spacing: var(--so-text-lead-tracking);
		color: var(--so-color-muted);
	}
	:where(.visit--tone-inverse) .visit__lead {
		color: var(--so-color-on-inverse);
		opacity: 0.78;
	}
	.visit__where {
		max-width: 100%;
	}
	.visit__address,
	.visit__title {
		font-family: var(--so-text-h3-family);
		font-size: var(--so-text-h3-size);
		line-height: var(--so-text-h3-line-height);
		font-weight: var(--so-text-h3-weight);
		letter-spacing: var(--so-text-h3-tracking);
		text-transform: var(--so-text-h3-transform, none);
	}
	.visit__address,
	.visit__note,
	.visit__access,
	.visit__notice {
		white-space: pre-line;
	}
	:where(.visit__where) :global(.visit__directions) {
		min-height: 44px;
		max-width: 100%;
	}
	.visit__access,
	.visit__notice {
		max-width: min(100%, 56ch);
	}
	.visit__location,
	.visit__hours {
		width: 100%;
	}
	.visit__title {
		margin-block-end: var(--so-space-lg);
	}
	.visit__ledger {
		border-block-end: 1px solid color-mix(in srgb, currentColor 24%, transparent);
	}
	.visit__row {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: var(--so-space-2xs) var(--so-space-lg);
		border-block-start: 1px solid color-mix(in srgb, currentColor 24%, transparent);
		padding-block: var(--so-space-md);
		break-inside: avoid;
	}
	:where(.visit--density-compact) .visit__row {
		padding-block: var(--so-space-xs);
	}
	.visit__day {
		font-weight: var(--so-text-eyebrow-weight);
	}
	.visit__time {
		font-variant-numeric: tabular-nums;
	}
	@container hours (min-width: 20rem) {
		.visit__row:where(:has(.visit__day + .visit__time)) {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
		:where(.visit__day) + .visit__time {
			text-align: end;
		}
	}
	.visit__note {
		grid-column: 1 / -1;
		color: var(--so-color-muted);
	}
	:where(.visit--tone-inverse) .visit__note {
		color: var(--so-color-on-inverse);
	}
	.visit__notice {
		border-inline-start: 2px solid var(--so-color-brand);
		padding-inline-start: var(--so-space-md);
	}
	:where(.visit--tone-inverse) .visit__notice {
		border-inline-start-color: var(--so-color-accent);
	}
	:where(.visit__schedule) :global(.visit__action) {
		max-width: 100%;
	}
</style>
