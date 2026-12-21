<script>
	/**
	 * The venue stays beside the directions. An entrance photograph replaces the folded map,
	 * which is an illustration only. All the information needed to get there is in the words.
	 */
	import { has } from '../runtime/util.js';
	import SoIcon from '../runtime/Icon.svelte';
	import SoImage from '../runtime/Image.svelte';
	import SoLink from '../runtime/Link.svelte';

	let {
		eyebrow = 'Your first visit',
		heading = 'Finding the hall',
		headingLevel = 'h2',
		lead = 'Where to meet for a meal, a repair or a morning in the garden.',
		venue = 'Millbrook Community Hall',
		address = '12 Cedar Lane',
		image = { src: null, alt: '' },
		caption = '',
		showMap = true,
		routeColor,
		showIcons = true,
		items,
		actionLabel = '',
		actionLink = null,
		variant_tone = 'default',
		variant_layout = 'beside',
		variant_size = 'section',
		so_text,
		so_oi,
		so_o = undefined,
		so_eager = false,
		so_editing,
		so_id = undefined,
		so_appear = undefined,
		so_stagger = undefined,
		class: className = ''
	} = $props();

	const intro = $derived(has(eyebrow) || has(heading) || has(lead));
	const located = $derived(has(venue) || has(address));
	const pictured = $derived(has(image));
	const routes = $derived(items?.some((item) => has(item.detail)));
	const action = $derived(has(actionLabel) && has(actionLink));
	const itemHeading = $derived(has(heading) ? `h${Math.min(Number(/^h([1-6])$/.exec(headingLevel)?.[1] ?? 2) + 1, 6)}` : headingLevel);
	const sizes = $derived(variant_layout === 'beside' && routes ? '(min-width: 768px) 60vw, 100vw' : '100vw');
</script>

{#if intro || located || pictured || routes || action || so_editing}
<section
	class={['arrival', 'so-section', `arrival--tone-${variant_tone}`, `arrival--layout-${variant_layout}`, `arrival--size-${variant_size}`, so_o?.root, className]}
	id={so_id} data-appear={so_appear} data-appear-stagger={so_stagger}
>
	<div class={['arrival__inner', so_o?.container]}>
		{#if intro || located || pictured}
			<div class={['arrival__place', so_o?.introColumn]}>
				{#if intro}
					<div class={['arrival__intro', so_o?.intro]}>
						{#if has(eyebrow)}<p data-so-text={so_text?.('eyebrow')} class={['arrival__eyebrow', so_o?.eyebrow]}>{eyebrow}</p>{/if}
						{#if has(heading)}<svelte:element this={headingLevel} data-so-text={so_text?.('heading')} class={['arrival__heading', so_o?.heading]}>{heading}</svelte:element>{/if}
						{#if has(lead)}<p data-so-text={so_text?.('lead')} class={['arrival__lead', so_o?.lead]}>{lead}</p>{/if}
					</div>
				{/if}
				{#if pictured || located}
					<div class={['arrival__landmark', so_o?.landmark]}>
						{#if pictured}
							<div class={['arrival__frame', so_o?.frame]}>
								<SoImage {image} {sizes} eager={so_eager} class={['arrival__image', so_o?.image]} />
							</div>
						{:else if showMap}
							<!-- Three folds, a river, two bridges and a pin. The last bend meets the point of the pin. -->
							<svg class={['arrival__map', so_o?.drawing]} viewBox="0 0 600 252" aria-hidden="true">
								<path class="arrival__paper" d="M0 42 186 12l202 38L600 12v240H0Z" />
								<path class="arrival__park" d="m45 66 92-14 9 54-43 7-6-34-49 8zM428 99l53-9 4 20 56-10 8 43-110 18ZM227 130l81 16-9 55-81-16Z" />
								<path class="arrival__streets" d="m28 143 158-26 201 36 196-33M15 204l171-30 201 39 191-36M123 23l25 223M66 39l17 102M266 30l-18 96M333 138l-13 101M444 39l22 203M533 23l31 223M189 72l203 35 190-34" />
								<path class="arrival__river" d="M-20 192q126-94 184-36t105 39c63-13 47-108 133-89s120 14 214-34" />
								<path class="arrival__bridges" d="m134 114 10 72m288-114 19 82" />
								<path class="arrival__fold" d="M186 12l202 38v202H186Z" />
								<path class="arrival__crease" d="M186 12v240M388 50v202" />
								<path class="arrival__trail" stroke={routeColor || 'var(--so-color-brand)'} d="m63 208 45-8-7-62 85-14 81 15-7 39 80 15 74-11" />
								<circle class="arrival__start" cx="63" cy="208" r="10" />
								<g class="arrival__pin">
									<path d="M414 182c-7-15-60-63-60-112a60 60 0 1 1 120 0c0 49-53 97-60 112Z" />
									<circle class="arrival__centre" cx="414" cy="69" r="23" />
								</g>
							</svg>
						{/if}
						{#if located || (pictured && has(caption))}
							<div class={['arrival__sign', so_o?.sign]}>
								{#if has(venue)}<p data-so-text={so_text?.('venue')} class={['arrival__venue', so_o?.venue]}>{venue}</p>{/if}
								{#if has(address)}<p data-so-text={so_text?.('address')} class={['arrival__address', so_o?.address]}>{address}</p>{/if}
								{#if pictured && has(caption)}<p data-so-text={so_text?.('caption')} class={['arrival__caption', so_o?.caption]}>{caption}</p>{/if}
							</div>
						{/if}
					</div>
				{/if}
			</div>
		{/if}
		{#if routes || action}
			<div class={['arrival__ways', so_o?.ways]}>
				{#if routes}
					<ul role="list" class={['arrival__list', so_o?.list]}>
						{#each items as item (item.id)}
							{#if has(item.detail)}
								<li class={['arrival__route', so_o?.row, so_oi?.[item.id]?.row]}>
									{#if showIcons && has(item.icon)}
										<div aria-hidden="true" class={['arrival__icon', so_o?.icon, so_oi?.[item.id]?.icon]}><SoIcon name={item.icon} /></div>
									{/if}
									<div class={['arrival__copy', so_o?.copy, so_oi?.[item.id]?.copy]}>
										{#if has(item.title)}<svelte:element this={itemHeading} data-so-text={so_text?.('items.title', item.id)} class={['arrival__title', so_o?.title, so_oi?.[item.id]?.title]}>{item.title}</svelte:element>{/if}
										<p data-so-text={so_text?.('items.detail', item.id)} class={['arrival__detail', so_o?.detail, so_oi?.[item.id]?.detail]}>{item.detail}</p>
										{#if has(item.linkLabel) && has(item.link)}
											<SoLink data-so-text={so_text?.('items.linkLabel', item.id)} link={item.link} appearance="link" class={['arrival__link', so_o?.link, so_oi?.[item.id]?.link]}>{item.linkLabel}</SoLink>
										{/if}
									</div>
								</li>
							{/if}
						{/each}
					</ul>
				{/if}
				{#if action}<SoLink data-so-text={so_text?.('actionLabel')} link={actionLink} appearance="primary" class={['arrival__action', so_o?.action]}>{actionLabel}</SoLink>{/if}
			</div>
		{/if}
	</div>
</section>
{/if}

<style>
	.arrival {
		align-content: center;
		padding-block: var(--so-space-section);
		padding-inline: var(--so-container-gutter);
		background: var(--so-color-background);
		color: var(--so-color-text);
		overflow-wrap: anywhere;
	}
	.arrival:where(.arrival--tone-muted) {
		background: var(--so-color-surface-alt);
	}
	.arrival:where(.arrival--tone-inverse) {
		background: var(--so-color-inverse);
		color: var(--so-color-on-inverse);
	}
	.arrival__inner {
		--arrival-share: 5;
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		max-width: var(--so-container-content);
		margin-inline: auto;
		gap: var(--so-space-xl);
	}
	.arrival__place,
	.arrival__ways {
		display: flex;
		flex-direction: column;
		gap: var(--so-space-lg);
		min-width: 0;
	}
	.arrival__intro {
		display: flex;
		flex-direction: column;
		gap: var(--so-space-xs);
		max-width: var(--so-container-reading);
	}
	.arrival__eyebrow {
		font-family: var(--so-text-eyebrow-family);
		font-size: var(--so-text-eyebrow-size);
		line-height: var(--so-text-eyebrow-line-height);
		font-weight: var(--so-text-eyebrow-weight);
		letter-spacing: var(--so-text-eyebrow-tracking);
		text-transform: var(--so-text-eyebrow-transform, none);
		color: var(--so-color-brand);
	}
	:where(.arrival--tone-inverse) .arrival__eyebrow {
		color: var(--so-color-on-inverse);
	}
	.arrival__heading {
		font-family: var(--so-text-h2-family);
		font-size: var(--so-text-h2-size);
		line-height: var(--so-text-h2-line-height);
		font-weight: var(--so-text-h2-weight);
		letter-spacing: var(--so-text-h2-tracking);
		text-transform: var(--so-text-h2-transform, none);
		text-wrap: balance;
	}
	:where(.arrival--size-page) .arrival__heading {
		font-family: var(--so-text-h1-family);
		font-size: var(--so-text-h1-size);
		line-height: var(--so-text-h1-line-height);
		font-weight: var(--so-text-h1-weight);
		letter-spacing: var(--so-text-h1-tracking);
		text-transform: var(--so-text-h1-transform, none);
	}
	.arrival__lead {
		margin-block-start: var(--so-space-xs);
		font-family: var(--so-text-lead-family);
		font-size: var(--so-text-lead-size);
		line-height: var(--so-text-lead-line-height);
		font-weight: var(--so-text-lead-weight);
		letter-spacing: var(--so-text-lead-tracking);
		text-wrap: pretty;
	}
	@media (min-width: 768px) {
		:where(.arrival--layout-beside) .arrival__inner:where(:has(> .arrival__place + .arrival__ways)) {
			align-items: start;
			grid-template-columns: minmax(0, calc((100% - var(--so-space-2xl)) * var(--arrival-share) / 12)) minmax(0, 1fr);
			column-gap: var(--so-space-2xl);
		}
		:where(.arrival--layout-stacked) .arrival__place:where(:has(> .arrival__intro + .arrival__landmark)) {
			display: grid;
			grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
			column-gap: var(--so-space-2xl);
			align-items: center;
		}
	}
	.arrival__landmark {
		overflow: clip;
		border-radius: var(--so-radius-board, var(--so-radius-lg));
		min-width: 0;
	}
	:where(.arrival__place:only-child) .arrival__landmark,
	:where(.arrival--layout-stacked) .arrival__landmark:where(:only-child) {
		max-width: var(--so-container-reading);
	}
	.arrival__frame {
		overflow: clip;
	}
	:where(.arrival__frame) :global(.arrival__image) {
		display: block;
		width: 100%;
		aspect-ratio: 16 / 9;
		object-fit: cover;
	}
	.arrival__map {
		--arrival-pin: 90;
		display: block;
		width: 100%;
		height: auto;
	}
	.arrival__paper {
		fill: color-mix(in srgb, var(--so-color-surface) 92%, var(--so-color-brand));
	}
	.arrival__park {
		fill: var(--so-color-accent);
	}
	.arrival__streets,
	.arrival__bridges,
	.arrival__river,
	.arrival__trail,
	.arrival__crease {
		fill: none;
	}
	.arrival__streets {
		stroke: var(--so-color-surface);
		stroke-width: 16;
	}
	.arrival__river {
		stroke: color-mix(in srgb, var(--so-color-brand) 54%, var(--so-color-surface));
		stroke-width: 24;
	}
	.arrival__bridges {
		stroke: var(--so-color-inverse);
		stroke-width: 11;
	}
	.arrival__fold {
		fill: var(--so-color-text);
		fill-opacity: 0.12;
	}
	.arrival__crease {
		stroke: var(--so-color-text);
		stroke-width: 2;
		stroke-opacity: 0.16;
	}
	.arrival__trail {
		stroke-linejoin: round;
		stroke-linecap: round;
		stroke-dasharray: 8 14;
		stroke-width: 9;
	}
	.arrival__start,
	.arrival__pin {
		fill: var(--so-color-brand);
		stroke: var(--so-color-surface);
		stroke-width: 4;
	}
	.arrival__pin {
		transform-origin: 414px 182px;
		scale: calc(var(--arrival-pin) / 100);
	}
	.arrival__centre {
		fill: var(--so-color-accent);
		stroke: none;
	}

	.arrival__sign {
		background: var(--so-color-brand);
		color: var(--so-color-on-brand);
		padding: var(--so-space-lg);
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: var(--so-space-xs);
	}
	.arrival__venue,
	.arrival__title {
		font-family: var(--so-text-h3-family);
		font-size: var(--so-text-h3-size);
		line-height: var(--so-text-h3-line-height);
		font-weight: var(--so-text-h3-weight);
		letter-spacing: var(--so-text-h3-tracking);
		text-wrap: balance;
	}
	.arrival__address,
	.arrival__detail {
		white-space: pre-line;
	}
	.arrival__caption {
		font-family: var(--so-text-small-family);
		font-size: var(--so-text-small-size);
		line-height: var(--so-text-small-line-height);
		font-weight: var(--so-text-small-weight);
	}
	.arrival__caption:where(:not(:first-child)) {
		border-block-start: 1px solid color-mix(in srgb, currentColor 35%, transparent);
		padding-block-start: var(--so-space-xs);
	}

	.arrival__list {
		list-style: none;
		margin: 0;
		padding: 0;
		border-block-end: 1px solid color-mix(in srgb, currentColor 28%, transparent);
	}
	.arrival__route {
		display: flex;
		align-items: start;
		gap: var(--so-space-md);
		padding-block: var(--so-space-lg);
		border-block-start: 1px solid color-mix(in srgb, currentColor 28%, transparent);
	}
	.arrival__icon {
		flex: none;
		width: 1.75rem;
		max-width: 20%;
		min-height: 1.75rem;
		display: grid;
		place-items: center;
		color: var(--so-color-brand);
	}
	:where(.arrival--tone-inverse) .arrival__icon {
		color: var(--so-color-on-inverse);
	}
	.arrival__icon :global(svg) {
		width: 100%;
		height: auto;
	}
	.arrival__copy {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		justify-items: start;
		gap: var(--so-space-xs);
		min-width: 0;
	}
	.arrival__detail {
		max-width: 60ch;
	}
	:where(.arrival__copy) :global(.arrival__link) {
		display: inline-flex;
		align-items: center;
		max-width: 100%;
		min-height: 44px;
		min-width: min(44px, 100%);
		font-weight: var(--so-text-button-weight);
	}
	:where(.arrival--tone-inverse) :global(.arrival__link) {
		color: var(--so-color-on-inverse);
	}
	:where(.arrival__ways) :global(.arrival__action) {
		align-self: start;
		max-width: 100%;
	}
	@media (max-width: 767.98px) {
		:where(.arrival__ways) :global(.arrival__action) {
			width: 100%;
		}
	}
	@media print {
		.arrival__route,
		.arrival__landmark {
			break-inside: avoid;
		}
		.arrival__map {
			display: none;
		}
	}
</style>
