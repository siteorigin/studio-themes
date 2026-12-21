<script>
	/**
	 * An opening led by a floor plan, cut out and large as an object: the homes for sale are named in a row beneath it, and
	 * choosing one draws that home in its place. By default each drawing is as wide as the home is, so they stand at one
	 * scale and a larger home is seen to be larger. The title, the words and the action stand beside it, and a picture of
	 * the building runs off the section's lower corner.
	 *
	 * The names follow the WAI-ARIA tabs pattern: one home is open until the visitor chooses another, the arrow keys, Home
	 * and End move between them, and a closed home takes so-state-off rather than leaving the page, so without scripts (and
	 * in print) every plan shows, one under another.
	 */
	import { activeItem, has, itemKey, tabKey } from '../runtime/util.js';
	import SoAction from '../runtime/Action.svelte';
	import SoImage from '../runtime/Image.svelte';
	import SoLink from '../runtime/Link.svelte';

	let {
		eyebrow = '',
		heading = 'Homes by the water',
		headingLevel = 'h1',
		lead = 'Apartments and a townhouse on the quay.',
		homes = [],
		homeLinkLabel = '',
		sameScale = true,
		openFullSize = true,
		firstHome = 1,
		primaryLabel = '',
		primaryLink = null,
		secondaryLabel = '',
		secondaryLink = null,
		note = '',
		image = { src: null, alt: '' },
		caption = '',
		variant_tone = 'default',
		so_text,
		so_editing,
		so_oi,
		so_o = undefined,
		so_id = undefined,
		so_appear = undefined,
		so_stagger = undefined,
		so_eager = false,
		class: className = ''
	} = $props();

	const uid = $props.id();
	/** A home is drawn or it is not offered here: a name with no plan would open on nothing. */
	const drawn = $derived((homes ?? []).filter((home) => has(home?.plan)));
	const width = (home) => Number(home.width) > 0 ? Number(home.width) : 10;
	const widest = $derived(Math.max(1, ...drawn.map(width)));
	const ratio = ({ plan }) => plan.width && plan.height ? plan.height / plan.width : 0.84;
	// Reserve the height of the tallest drawing so the controls stay still.
	// With a shared scale, a very tall plan reduces every drawing equally.
	const share = (home) => sameScale ? width(home) / widest : 1;
	const tallest = $derived(Math.max(0, ...drawn.map((home) => ratio(home) * share(home))));
	const proportion = (home) => share(home) * Math.min(1, 1.15 / (sameScale ? tallest : ratio(home)));

	/** A missing drawing before the chosen home should not change which plan opens first. */
	let chosen = $state(null);
	const first = $derived(Math.max(0, Math.trunc(Number(firstHome) || 1) - 1));
	const requested = $derived(drawn.indexOf(homes?.[first]));
	const open = $derived(activeItem(drawn, chosen, requested < 0 ? first : requested));

	const tabId = (home) => `${uid}-tab-${itemKey(home.id)}`;
	const panelId = (home) => `${uid}-panel-${itemKey(home.id)}`;
	const name = (home, i) => has(home.name) ? home.name : `Home ${i + 1}`;
	const printed = (home, i) => has(home.size) ? `${name(home, i)} · ${home.size}` : name(home, i);
	/** The opened drawing is named for its home and size, as its tab is, whatever the picture was described as before. */
	const viewed = (home, i) => ({ ...home.plan, alt: has(home.size) ? `${name(home, i)}, ${home.size}` : name(home, i), decorative: false });
	/** Four names share a row; more, or a long one, take rows of fewer. */
	const across = $derived(drawn.some((home) => String(home.name ?? '').length > 16) ? 2 : drawn.length > 4 ? 3 : drawn.length);
	// Edit keeps an unfinished button selectable. A visitor gets no empty action row.
	const primaryShown = $derived(has(primaryLabel) && (has(primaryLink) || so_editing));
	const secondaryShown = $derived(has(secondaryLabel) && (has(secondaryLink) || so_editing));
	const titled = $derived(has(eyebrow) || has(heading));
	const hasText = $derived(has(lead) || primaryShown || secondaryShown || has(note));
</script>

{#if titled || hasText || has(image) || drawn.length || so_editing}
	<section
		class={['plans', 'so-section', `plans--tone-${variant_tone}`, !drawn.length && 'plans--undrawn', drawn.length > 1 && 'plans--many', !titled && !hasText && !has(image) && 'plans--alone', !has(image) && 'plans--unpictured', so_o?.root, className]}
		id={so_id} data-appear={so_appear} data-appear-stagger={so_stagger}
	>
		<div class={['plans__inner', so_o?.container]}>
			{#if titled}
				<div class={['plans__title', so_o?.title]}>
					{#if has(eyebrow)}<p data-so-text={so_text?.('eyebrow')} class={['plans__eyebrow', so_o?.eyebrow]}>{eyebrow}</p>{/if}
					{#if has(heading)}
						<svelte:element this={headingLevel} data-so-text={so_text?.('heading')} class={['plans__heading', so_o?.heading]}>{heading}</svelte:element>
					{/if}
				</div>
			{/if}

			{#if drawn.length}
				<div class={['plans__stage', so_o?.stage]}>
					{#if drawn.length > 1}
						<div class={['plans__names', 'so-tablist', so_o?.names]} style:--plans-across={across} role="tablist" aria-label={has(heading) ? heading : 'Homes'}>
							{#each drawn as home, i (home.id)}
								<SoLink
									appearance="plain"
									so_control
									class={['plans__name', so_o?.name]}
									role="tab"
									id={tabId(home)}
									aria-selected={open === home.id}
									aria-controls={panelId(home)}
									tabindex={open === home.id ? 0 : -1}
									onclick={() => (chosen = home.id)}
									onkeydown={tabKey}
								>
									<span class="plans__label" data-so-text={so_text?.('homes.name', home.id)}>{name(home, i)}</span>
									{#if has(home.size)}<span class="plans__size" data-so-text={so_text?.('homes.size', home.id)}>{home.size}</span>{/if}
								</SoLink>
							{/each}
						</div>
					{/if}
					<div class="plans__table" style:--plans-height={`${Math.min(1.15, tallest) * 100}cqi`}>
						{#each homes as home (home.id)}
							{#if drawn.includes(home)}
								{@const i = drawn.indexOf(home)}
								{@const ownWords = has(home.linkLabel)}
								{@const linked = (ownWords || has(homeLinkLabel)) && (has(home.link) || so_editing)}
								<div
									class={['plans__home', drawn.length > 1 && open !== home.id && 'so-state-off']}
									id={panelId(home)}
									role={drawn.length > 1 ? 'tabpanel' : undefined}
									aria-labelledby={drawn.length > 1 ? tabId(home) : undefined}
									tabindex={drawn.length > 1 && !openFullSize && !linked ? 0 : undefined}
									data-tab-label={drawn.length > 1 ? printed(home, i) : undefined}
								>
									<SoAction mode={openFullSize ? 'image' : 'none'} image={viewed(home, i)} group={[uid, 'plans']}>
										<div class="plans__drawing" style:--plans-width={`${proportion(home) * 100}%`}>
											<SoImage
												image={home.plan}
												fallbackAlt={name(home, i)}
												eager={so_eager && open === home.id}
												sizes="(min-width: 768px) 50vw, 100vw"
												class={['plans__plan', so_o?.plan, so_oi?.[home.id]?.plan]}
											/>
										</div>
									</SoAction>
									{#if drawn.length === 1 && (has(home.name) || has(home.size))}
										<p class="plans__single">
											{#if has(home.name)}<span class="plans__label" data-so-text={so_text?.('homes.name', home.id)}>{home.name}</span>{/if}
											{#if has(home.size)}<span class="plans__size" data-so-text={so_text?.('homes.size', home.id)}>{home.size}</span>{/if}
										</p>
									{/if}
									{#if has(home.text) || linked}
										<div class={['plans__about', so_o?.about]}>
											{#if has(home.text)}<p data-so-text={so_text?.('homes.text', home.id)} class={['plans__words', so_o?.words]}>{home.text}</p>{/if}
											{#if linked}
												<!-- Words every home shares are heard with the home's name, so one link is told from the next. -->
												<SoLink link={home.link} appearance="text" class={['plans__link', so_o?.link]}>
													<span data-so-text={ownWords ? so_text?.('homes.linkLabel', home.id) : so_text?.('homeLinkLabel')}>{ownWords ? home.linkLabel : homeLinkLabel}</span>
													{#if !ownWords}<span class="so-visually-hidden"> ({name(home, i)})</span>{/if}
												</SoLink>
											{/if}
										</div>
									{/if}
								</div>
							{/if}
						{/each}
					</div>
				</div>
			{/if}

			{#if hasText}
				<div class={['plans__text', so_o?.text]}>
					{#if has(lead)}<p data-so-text={so_text?.('lead')} class={['plans__lead', so_o?.lead]}>{lead}</p>{/if}
					{#if primaryShown || secondaryShown}
						<div class={['plans__actions', so_o?.actions]}>
							{#if primaryShown}<SoLink data-so-text={so_text?.('primaryLabel')} link={primaryLink} appearance="primary" class={['plans__primary', so_o?.primary]}>{primaryLabel}</SoLink>{/if}
							{#if secondaryShown}<SoLink data-so-text={so_text?.('secondaryLabel')} link={secondaryLink} appearance={primaryShown ? 'text' : 'primary'} class={['plans__secondary', so_o?.secondary]}>{secondaryLabel}</SoLink>{/if}
						</div>
					{/if}
					{#if has(note)}<p data-so-text={so_text?.('note')} class={['plans__note', so_o?.note]}>{note}</p>{/if}
				</div>
			{/if}

			{#if has(image)}
				<figure class="plans__place">
					<SoImage {image} eager={so_eager} sizes="(min-width: 768px) 50vw, 100vw" class={['plans__picture', so_o?.picture]} />
					{#if has(caption)}<figcaption data-so-text={so_text?.('caption')} class={['plans__caption', caption.length > 44 && 'plans__caption--full', so_o?.caption]}>{caption}</figcaption>{/if}
				</figure>
			{/if}
		</div>
	</section>
{:else if so_id}
	<span id={so_id}></span>
{/if}

<style>
	.plans {
		--plans-muted: var(--so-color-muted);
		--plans-mark: var(--so-color-brand);
		container-type: inline-size;
		background: var(--so-color-background);
		color: var(--so-color-text);
		/* Nothing under the picture: it stands on the section's foot. */
		padding-block: var(--so-space-lg) 0;
		align-content: center;
	}
	.plans:where(.plans--tone-muted) {
		background: var(--so-color-surface-alt);
	}
	.plans:where(.plans--tone-inverse) {
		--plans-muted: color-mix(in srgb, var(--so-color-on-inverse) 78%, transparent);
		--plans-mark: var(--so-color-accent);
		background: var(--so-color-inverse);
		color: var(--so-color-on-inverse);
	}
	.plans__inner {
		--plans-split: 6;
		--plans-content: var(--so-container-content);
		--plans-edge: max(var(--so-container-gutter), (100cqi - var(--plans-content)) / 2);
		--plans-gap: var(--so-space-xl);
		display: flex;
		flex-direction: column;
		row-gap: var(--so-space-lg);
	}
	.plans:where(.plans--unpictured) {
		padding-block-end: var(--so-space-xl);
	}
	:is(.plans__title, .plans__stage, .plans__text) {
		min-inline-size: 0;
		margin-inline: var(--plans-edge);
	}
	.plans__eyebrow {
		margin-block-end: var(--so-space-xs);
		font-family: var(--so-text-eyebrow-family);
		font-size: var(--so-text-eyebrow-size);
		font-weight: var(--so-text-eyebrow-weight);
		line-height: var(--so-text-eyebrow-line-height);
		letter-spacing: var(--so-text-eyebrow-tracking);
		text-transform: var(--so-text-eyebrow-transform, none);
		color: var(--plans-mark);
	}
	.plans__heading {
		font-family: var(--so-text-display-family);
		font-size: var(--so-text-display-size);
		font-weight: var(--so-text-display-weight);
		line-height: var(--so-text-display-line-height);
		letter-spacing: var(--so-text-display-tracking);
		text-transform: var(--so-text-display-transform, none);
		text-wrap: balance;
		overflow-wrap: anywhere;
	}

	/* The table keeps the height of a tall plan, so the names stay where they are while the homes change above them. */
	.plans__stage {
		container-type: inline-size;
		display: flex;
		flex-direction: column;
		row-gap: var(--so-space-xs);
	}
	.plans__table {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		align-items: stretch;
	}
	.plans__home {
		container-type: inline-size;
		break-inside: avoid;
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		align-items: end;
		row-gap: var(--so-space-sm);
		min-inline-size: 0;
	}
	.plans__home:where(.plans--many *) {
		/* In a pair, align the names at the top and the two baselines at the foot. */
		grid-template-rows: max-content 1fr auto;
	}
	.plans__home:where(.plans--many *:first-child) {
		margin-block-start: var(--so-space-lg);
	}
	.plans__drawing {
		display: flex;
		align-items: end;
		justify-content: center;
		min-block-size: 4rem;
	}
	@media screen {
		:where(:global(.so-js)) .plans__home {
			grid-template-rows: none;
			margin-block-start: 0;
		}
		:where(:global(.so-js)) .plans__drawing {
			min-block-size: max(4rem, var(--plans-height));
		}
		/* Leave the expand mark just clear of the plan's walls. */
		:where(.plans__home) :global(.so-action--image) {
			padding-block-start: var(--so-space-lg);
		}
		:where(.plans__home) :global(.so-action--image::before),
		:where(.plans__home) :global(.so-action--image::after) {
			inset-block-start: 0;
			inset-inline-end: 0;
			inline-size: var(--so-space-lg);
			block-size: var(--so-space-lg);
		}
	}
	:where(.plans__drawing) :global(.plans__plan) {
		display: block;
		flex: none;
		inline-size: var(--plans-width);
		block-size: auto;
	}
	.plans__about {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 0 var(--so-space-md);
		padding-block-end: var(--so-space-xs);
		border-block-end: 1px solid color-mix(in srgb, currentColor 26%, transparent);
	}
	.plans__words {
		color: var(--plans-muted);
	}
	:is(.plans__words, .plans__note, .plans__caption) {
		font-family: var(--so-text-small-family);
		font-size: var(--so-text-small-size);
		line-height: var(--so-text-small-line-height);
		letter-spacing: var(--so-text-small-tracking);
	}
	:where(.plans__about) :global(.plans__link) {
		display: inline-flex;
		align-items: center;
		min-block-size: 44px;
		min-inline-size: 44px;
		font-weight: var(--so-text-button-weight);
	}
	.plans__single {
		display: flex;
		flex-wrap: wrap;
		gap: 0 var(--so-space-sm);
		align-items: baseline;
	}
	.plans__names {
		/* Tab into the controls before the active drawing. Keep their line at its foot. */
		order: 1;
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		/* Each name is set in from its own edges, so the row runs out by as much and the words keep the column's line. */
		margin-inline: calc(-1 * var(--so-space-xs));
	}
	:where(.plans__names) :global(.plans__name) {
		display: flex;
		flex-direction: column;
		min-block-size: 3.5rem;
		padding-block: var(--so-space-sm);
	}
	.plans__label {
		font-family: var(--so-text-h3-family);
		font-size: var(--so-text-lead-size);
		font-weight: var(--so-text-h3-weight);
		line-height: var(--so-text-h3-line-height);
		letter-spacing: var(--so-text-h3-tracking);
	}
	.plans__size {
		font-family: var(--so-text-small-family);
		font-size: var(--so-text-small-size);
		line-height: var(--so-text-small-line-height);
		font-variant-numeric: lining-nums tabular-nums;
		color: var(--plans-muted);
	}

	.plans__text {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		row-gap: var(--so-space-md);
	}
	.plans__lead {
		max-inline-size: 26em;
		font-family: var(--so-text-lead-family);
		font-size: var(--so-text-lead-size);
		font-weight: var(--so-text-lead-weight);
		line-height: var(--so-text-lead-line-height);
		letter-spacing: var(--so-text-lead-tracking);
		text-wrap: pretty;
	}
	.plans__actions {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--so-space-xs) var(--so-space-lg);
	}
	.plans__note {
		max-inline-size: 34em;
		color: var(--plans-muted);
	}

	.plans__place {
		position: relative;
		overflow: clip;
		margin: 0;
	}
	:where(.plans__place) :global(.plans__picture) {
		display: block;
		inline-size: 100%;
		block-size: auto;
		aspect-ratio: 2 / 1;
		object-fit: cover;
	}
	.plans__caption {
		position: absolute;
		inset-block-start: 0;
		inset-inline-end: 0;
		padding: var(--so-space-xs) var(--so-space-sm);
		background: var(--so-color-background);
		color: var(--so-color-text);
	}

	.plans__caption:where(.plans__caption--full) {
		position: static;
	}

	/* On a phone the building stands first, in a low band, so the plan under its name is seen to be inside it. */
	@media (max-width: 767.98px) {
		.plans__place {
			order: -1;
			margin-block-start: calc(-1 * var(--so-space-lg));
		}
		:where(.plans__place) :global(.plans__picture) {
			aspect-ratio: 5 / 2;
		}
		/* Its label stands at the foot, clear of the roofs. */
		.plans__caption {
			inset-block: auto 0;
		}
		.plans__inner {
			row-gap: var(--so-space-md);
		}
		.plans:where(:not(.plans--unpictured)) {
			padding-block-end: var(--so-space-xl);
		}
	}
	@media (min-width: 768px) {
		.plans {
			padding-block-start: var(--so-space-xl);
		}
		.plans__inner {
			display: grid;
			grid-template-columns: minmax(0, calc((100% - var(--plans-gap)) * var(--plans-split) / 12)) minmax(0, 1fr);
			grid-template-rows: auto auto 1fr;
			column-gap: var(--plans-gap);
			padding-inline: var(--plans-edge);
			row-gap: var(--so-space-md);
		}
		:is(.plans__title, .plans__stage, .plans__text) {
			margin-inline: 0;
		}
		.plans__title {
			grid-column: 1;
			grid-row: 1;
		}
		.plans__text {
			grid-column: 1;
			grid-row: 2;
		}
		/* Print and script-free sites have no tabs. Set the drawings in pairs
		   under the introduction so the first column need not sit empty. */
		.plans__stage {
			grid-area: 3 / 1 / auto / -1;
			padding-block-end: var(--so-space-lg);
		}
		.plans__table:where(.plans:not(.plans--many) *) {
			max-inline-size: var(--so-container-reading);
			margin-inline: auto;
			inline-size: 100%;
		}
		.plans__table:where(.plans--many *) {
			grid-template-columns: repeat(2, minmax(0, 1fr));
			column-gap: var(--plans-gap);
		}
		.plans__place {
			grid-area: 1 / 2 / 3 / auto;
			align-self: start;
		}
		/* With no plan the words and the picture take the row. */
		:is(.plans__title, .plans__text, .plans__place):where(.plans--undrawn *) {
			grid-column-end: -1;
		}
		.plans__stage:where(.plans--alone *) {
			grid-area: 1 / 1 / auto / -1;
			justify-self: center;
			inline-size: min(100%, var(--so-container-reading));
			padding-block-end: 0;
		}
		.plans__place:where(.plans--undrawn *) {
			grid-area: 3 / 1 / auto / -1;
			margin-inline: calc(-1 * var(--plans-edge));
		}
	}
	@media screen and (min-width: 768px) {
		:where(:global(.so-js)) .plans__stage:where(:not(.plans--alone *)) {
			grid-area: 1 / 2 / span 3 / auto;
		}
		:where(:global(.so-js)) .plans__table {
			grid-template-columns: minmax(0, 1fr);
		}
		:where(:global(.so-js)) .plans__place:where(:not(.plans--undrawn *)) {
			grid-area: 3 / 1 / auto / 2;
			margin-inline-start: calc(-1 * var(--plans-edge));
			align-self: end;
			margin-block-start: var(--so-space-sm);
		}
	}
	/* The names share the drawing's width, which varies independently of the page. */
	@container (width < 15rem) {
		.plans__names {
			grid-template-columns: minmax(0, 1fr);
		}
	}
	@container (min-width: 32rem) {
		.plans__names {
			grid-template-columns: repeat(var(--plans-across), minmax(0, 1fr));
		}
	}
</style>
