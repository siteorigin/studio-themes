<script>
	import { has } from '../runtime/util.js';
	import SoImage from '../runtime/Image.svelte';
	import SoLink from '../runtime/Link.svelte';

	let {
		eyebrow = '',
		heading = 'Visit the workshop',
		headingLevel = 'h2',
		lead = '',
		image = { assetId: null, alt: '' },
		address = '4 Mill Lane\nRiverside',
		directionsLabel = '',
		directionsLink = null,
		access = '',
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
		so_eager = false,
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
	const pictured = $derived(has(image));
	// When the location is given above, pair each day with its hours across one ruled row.
	const hoursOnly = $derived(!pictured && !has(address) && !directions && !has(access) && !slot_location && !has(hoursHeading));
</script>

<section
	class={['visit', 'so-section', `visit--tone-${variant_tone}`, `visit--layout-${variant_layout}`, `visit--density-${density}`, hoursOnly && 'visit--hours', so_editing && 'visit--editing', so_o?.root, className]}
	id={so_id} data-appear={so_appear} data-appear-stagger={so_stagger}
>
	<div class={['visit__inner', so_o?.container]}>
		{#if hasIntro || pictured || has(address) || has(access) || directions || slot_location || so_editing}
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
				{#if pictured}
					<div class={['visit__figure']}>
						<div class="visit__frame">
							<SoImage {image} eager={so_eager} sizes="auto, (min-width: 1024px) 50vw, 100vw" class={['visit__image', so_o?.picture]} />
						</div>
					</div>
				{/if}
				{#if has(address) || directions}
					<div class="visit__where">
						{#if has(address)}<p class={['visit__address', so_o?.address]} data-so-text={so_text?.('address')}>{address}</p>{/if}
						{#if directions}
							<SoLink link={directionsLink} appearance="text" class={['visit__directions', so_o?.directions]} data-so-text={so_text?.('directionsLabel')}>{directionsLabel}</SoLink>
						{/if}
					</div>
				{/if}
				{#if has(access)}<p class={['visit__access', so_o?.access]} data-so-text={so_text?.('access')}>{access}</p>{/if}
				{#if slot_location || so_editing}
					<div class="visit__location">
						{@render slot_location?.()}
					</div>
				{/if}
			</div>
		{/if}
		{#if has(hours) || has(notice) || booking}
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
										<div class="visit__day-cell">
											{#if has(item.day)}<p class={['visit__day', so_o?.day, so_oi?.[item.id]?.day]} data-so-text={so_text?.('hours.day', item.id)}>{item.day}</p>{/if}
										</div>
										<div class="visit__times">
											{#if has(item.time)}<p class={['visit__time', so_o?.time, so_oi?.[item.id]?.time]} data-so-text={so_text?.('hours.time', item.id)}><bdi>{item.time}</bdi></p>{/if}
											{#if has(item.note)}<p class={['visit__note', so_o?.note, so_oi?.[item.id]?.note]} data-so-text={so_text?.('hours.note', item.id)}>{item.note}</p>{/if}
										</div>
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
		{/if}
	</div>
</section>

<style>
	.visit {
		--visit-ground: var(--so-color-background);
		--visit-column: var(--so-color-surface-alt);
		--visit-rule: var(--so-color-border);
		--visit-quiet: var(--so-color-muted);
		--visit-row: var(--so-space-md);
		background-color: var(--visit-ground);
		color: var(--so-color-text);
		padding-block: var(--so-space-section);
	}
	.visit:where(.visit--tone-muted) { --visit-ground: var(--so-color-surface-alt); --visit-column: var(--so-color-background); }
	.visit:where(.visit--tone-inverse) {
		--visit-ground: var(--so-color-inverse);
		--visit-column: color-mix(in srgb, var(--so-color-on-inverse) 8%, var(--so-color-inverse));
		--visit-rule: color-mix(in srgb, var(--so-color-on-inverse) 18%, transparent);
		--visit-quiet: color-mix(in srgb, var(--so-color-on-inverse) 78%, transparent);
		color: var(--so-color-on-inverse);
	}
	.visit:where(.visit--density-compact) { --visit-row: var(--so-space-xs); }
	.visit__inner {
		--visit-split: 6;
		display: grid;
		gap: var(--so-space-2xl) var(--so-grid-gutter);
		max-width: calc(var(--so-container-content) + 2 * var(--so-container-gutter));
		margin-inline: auto;
		padding-inline: var(--so-container-gutter);
	}
	:where(.visit--layout-stack) .visit__inner { max-width: calc(var(--so-container-reading) + 2 * var(--so-container-gutter)); }
	@media (min-width: 1024px) {
		:where(.visit--layout-default, .visit--layout-hours-first) .visit__inner { grid-template-columns: repeat(12, minmax(0, 1fr)); align-items: start; }
		:where(.visit--layout-default, .visit--layout-hours-first) .visit__place { grid-column: span var(--visit-split); }
		:where(.visit--layout-default, .visit--layout-hours-first) .visit__schedule { grid-column: span calc(12 - var(--visit-split)); }
		:where(.visit--layout-default) .visit__schedule { padding-inline-start: var(--so-space-xl); }
		:where(.visit--layout-hours-first) .visit__place { order: 1; padding-inline-start: var(--so-space-xl); }
		:where(.visit--layout-default, .visit--layout-hours-first) :where(.visit__inner) > :only-child { grid-column: 1 / -1; }
	}

	.visit__place { display: flex; flex-direction: column; gap: var(--so-space-lg); min-width: 0; }
	.visit__intro { display: flex; flex-direction: column; gap: var(--so-space-sm); }
	.visit__eyebrow { margin: 0; color: var(--so-surface-ink, var(--so-color-brand)); font-size: var(--so-text-eyebrow-size); font-weight: var(--so-text-eyebrow-weight); line-height: var(--so-text-eyebrow-line-height); letter-spacing: var(--so-text-eyebrow-tracking); text-transform: var(--so-text-eyebrow-transform); }
	.visit__heading { margin: 0; max-width: 18em; font-family: var(--so-text-h2-family); font-size: var(--so-text-h2-size); font-weight: var(--so-text-h2-weight); line-height: var(--so-text-h2-line-height); letter-spacing: var(--so-text-h2-tracking); text-wrap: balance; }
	.visit__lead { margin: 0; max-width: 30em; font-size: var(--so-text-lead-size); line-height: var(--so-text-lead-line-height); text-wrap: pretty; }
	.visit__figure { position: relative; margin-block-start: var(--so-space-xs); }
	.visit__frame { aspect-ratio: 3 / 2; overflow: hidden; border-radius: var(--so-radius-picture, 0); }
	:global(.visit__image) { display: block; width: 100%; height: 100%; object-fit: cover; }
	.visit__where { display: flex; flex-direction: column; align-items: flex-start; gap: var(--so-space-xs); }
	.visit__address { margin: 0; max-width: 22em; font-family: var(--so-text-h3-family); font-size: var(--so-text-h3-size); font-weight: var(--so-text-h3-weight); line-height: var(--so-text-h3-line-height); letter-spacing: var(--so-text-h3-tracking); white-space: pre-line; overflow-wrap: anywhere; }
	.visit__access { margin: 0; max-width: 34em; color: var(--visit-quiet); white-space: pre-line; text-wrap: pretty; }
	.visit__location { min-width: 0; }

	.visit__schedule { display: flex; flex-direction: column; align-items: flex-start; gap: var(--so-space-lg); min-width: 0; }
	.visit__hours { align-self: stretch; min-width: 0; }
	.visit__title { margin: 0 0 var(--so-space-md); font-family: var(--so-text-h3-family); font-size: var(--so-text-h3-size); font-weight: var(--so-text-h3-weight); line-height: var(--so-text-h3-line-height); letter-spacing: var(--so-text-h3-tracking); }
	.visit__ledger { margin: 0; padding: 0; list-style: none; }
	.visit__row { display: grid; grid-template-columns: minmax(0, 2fr) minmax(0, 3fr); min-width: 0; }
	.visit__day-cell { padding-block: var(--visit-row); padding-inline-end: var(--so-space-md); }
	.visit__day { margin: 0; font-weight: var(--so-text-button-weight); overflow-wrap: anywhere; }
	.visit__times { min-width: 0; padding-block: var(--visit-row); padding-inline: var(--so-space-lg) 0; border-block-end: 1px solid var(--visit-rule); }
	:where(.visit__row:last-child) > .visit__times { border-block-end-color: transparent; }
	.visit__time { margin: 0; font-family: var(--so-font-figures, var(--so-font-body)); font-variant-numeric: tabular-nums lining-nums; overflow-wrap: anywhere; }
	.visit__note { margin: var(--so-space-2xs) 0 0; color: var(--visit-quiet); font-size: var(--so-text-small-size); line-height: var(--so-text-small-line-height); }
	.visit__notice { margin: 0; max-width: 34em; padding-inline-start: var(--so-space-md); border-inline-start: 3px solid var(--so-surface-ink, var(--so-color-brand)); }

	:where(.visit--hours) .visit__inner { row-gap: var(--so-space-md); }
	:where(.visit--hours) .visit__schedule { gap: var(--so-space-md); }
	:where(.visit--hours) .visit__row { grid-template-columns: repeat(2, minmax(0, 1fr)); column-gap: var(--so-space-md); }
	:where(.visit--hours) .visit__row:where(:not(:last-child)) { border-block-end: 1px solid var(--visit-rule); }
	:where(.visit--hours) .visit__times { border: 0; padding-inline: 0; }
	:where(.visit--hours) .visit__day-cell { padding-inline-end: 0; }
	:where(.visit--hours) .visit__row:where(:last-child) > * { padding-block-end: var(--so-space-sm); }
	:where(.visit--hours) .visit__note { text-wrap: pretty; }
	@media (width < 1024px) {
		:where(.visit--hours) .visit__row { grid-template-columns: minmax(0, 1.1fr) minmax(0, 1fr); }
		:where(.visit--hours) .visit__row:where(:first-child) > * { padding-block-start: var(--so-space-xs); }
	}
	@media (width < 500px) {
		.visit:where(.visit--hours) { padding-block-start: 3rem; }
		:where(.visit--hours) .visit__times { text-align: end; }
		:where(.visit--hours) .visit__note { text-wrap: balance; }
	}
</style>
