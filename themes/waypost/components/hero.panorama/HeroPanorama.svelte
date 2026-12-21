<script>
	/**
	 * Panorama hero: a wide picture of the place meeting a solid title surface that carries the heading, the lead, the
	 * actions and the facts that decide a visit (a label over a large value). The title never sits on the photograph:
	 * the surface steps up over the picture's edge instead. It can also carry a few routes in (the days on offer, the
	 * homes for sale), each with a picture of its own where it has one, so the place, the facts and the next step share
	 * the first screen.
	 *
	 * Layouts, from a desktop up: panel-below runs the picture across the window with the surface stepped onto its foot
	 * and the facts in a row under the title; panel-flush shows the whole picture with nothing over it and sets the title
	 * under it; panel-beside stands the picture and the surface side by side, the title
	 * stepping over the picture's edge; index runs the routes as a full-height column of the key colour; homes is an
	 * agent's window: the picture is the first route's own home, large, with its name and price on a solid plate at its
	 * foot, and the other homes are a narrow index under the title beside it; sheet is a drawing sheet,
	 * the facts a ruled ledger beside the picture and the title a block across its foot; panel-overlap stands a panel of
	 * the content's width on the picture's foot, for a facts.band to join; sequence adds a second picture beside the
	 * first; inside is flush again, taller, and opens on the second picture where there is one, so a list can show a place
	 * from outside and its own page can start within; map is Index with a drawn map for its picture, seen whole, its title
	 * on a plate at the map's foot and each route under the map's number for it, or its place in the list. On a phone every layout is the picture, then the stepped title and plain blocks under it, except homes, whose
	 * title comes first. With no picture, the frame shows quiet contour lines.
	 */
	import { has } from '../runtime/util.js';
	import SoImage from '../runtime/Image.svelte';
	import SoIcon from '../runtime/Icon.svelte';
	import SoLink from '../runtime/Link.svelte';

	let {
		eyebrow = 'A country house hotel in the river valley',
		heading = 'A quiet base beside the river',
		headingLevel = 'h1',
		lead = 'Fourteen rooms, a walled garden and a kitchen that cooks from the valley. Arrive by road or rail, and stay as long as you like.',
		primaryLabel = '',
		primaryLink = null,
		secondaryLabel = '',
		secondaryLink = null,
		note = '',
		image = { src: null, alt: '' },
		image2 = { src: null, alt: '' },
		caption = '',
		factsLabel = '',
		facts = [],
		routesLabel = '',
		routes = [],
		clearMap = false,
		variant_tone = 'panel',
		variant_layout = 'panel-overlap',
		variant_shape = 'panorama',
		so_text,
		so_editing,
		so_o = undefined,
		so_oi = undefined,
		so_id = undefined,
		so_eager = false,
		class: className = ''
	} = $props();

	// A fact needs its label and its value; a route needs its label. Anything less is left out.
	const factList = $derived((Array.isArray(facts) ? facts : []).filter((f) => has(f?.label) && has(f?.value)));
	const routeList = $derived((Array.isArray(routes) ? routes : []).filter((r) => has(r?.label)));
	const mapped = $derived(routeList.some((route) => has(route.mapNumber)));
	// While the owner is choosing a destination, keep the button in Edit.
	const primaryShown = $derived(has(primaryLabel) && (has(primaryLink) || so_editing));
	const secondaryShown = $derived(has(secondaryLabel) && (has(secondaryLink) || so_editing));
	const hasActions = $derived(primaryShown || secondaryShown);
	// With no primary action the secondary one is the only one, so it takes the primary look.
	const secondaryAppearance = $derived(primaryShown ? 'secondary' : 'primary');
	const hasTitle = $derived(has(eyebrow) || has(heading));
	const hasDetails = $derived(has(lead) || hasActions || has(note) || factList.length > 0);
	const hasPanel = $derived(hasTitle || hasDetails);
	const working = $derived(factList.length > 0 || routeList.length > 0);
	// A heading of a dozen words steps down from the display style to the page-title style, so it stays within three or four lines.
	const long = $derived(String(heading ?? '').trim().length > 46);
	const inside = $derived(variant_layout === 'inside');
	const map = $derived(variant_layout === 'map');
	/** The layout whose arrangement is used: Inside is Flush with another picture, and Map is Index with numbers. */
	const arrangement = $derived(inside ? 'panel-flush' : map ? 'index' : variant_layout);
	/** The picture that leads: Inside opens on the second one, and keeps the first for an entry that has no other. */
	const sequence = $derived(variant_layout === 'sequence');
	const opening = $derived((inside || (sequence && !has(image))) && has(image2) ? image2 : image);
	const pair = $derived(sequence && has(image) && has(image2));
	// A route map with a different shape from the prepared panorama may
	// have a key or a path at its very edge. Keep the title below it.
	const mapRatio = $derived(opening?.width && opening?.height ? opening.width / opening.height : 1.4);
	const wholeMap = $derived(map && has(opening) && (clearMap || Math.abs(mapRatio - 1.4) > 0.1));
	// The picture label says what the picture is (an illustrative rendering), so it shows only with a picture.
	const captionShown = $derived(has(caption) && has(opening));
	const credit = $derived(captionShown && (caption.length > 44 || wholeMap));
	const uid = $props.id();
	const creditId = `credit-${uid}`;
	// With every field cleared there is nothing to show: the published page draws no empty plate, and Edit keeps a
	// place to click.
	const empty = $derived(!has(opening) && !pair && !hasPanel && routeList.length === 0);
	const routedIndex = $derived(arrangement === 'index' && routeList.length > 0);
	const homesSplit = $derived(variant_layout === 'homes' && !routeList.length && hasPanel);
	const fullCrop = $derived(['panel-beside', 'homes', 'sheet'].includes(variant_layout));

	// The empty frame's contour lines: closed rings round two low hills and a river's line, drawn once from a few sines.
	const ring = (cx, cy, rx, ry, phase) => {
		const points = [];
		for (let i = 0; i < 72; i++) {
			const a = (i / 72) * Math.PI * 2;
			const wobble = 1 + 0.1 * Math.sin(3 * a + phase) + 0.05 * Math.sin(5 * a + phase * 1.7);
			points.push(`${(cx + Math.cos(a) * rx * wobble).toFixed(1)} ${(cy + Math.sin(a) * ry * wobble).toFixed(1)}`);
		}
		return `M${points.join('L')}Z`;
	};
	const contours = [
		...Array.from({ length: 9 }, (_, k) => ring(330, 360, 60 + k * 52, 30 + k * 26, k * 0.55)),
		...Array.from({ length: 7 }, (_, k) => ring(900, 230, 40 + k * 40, 22 + k * 21, 1.3 + k * 0.6))
	];
	const river = 'M-20 520C180 470 330 560 560 505S960 440 1220 520';
</script>

{#snippet art()}
	<div class="hero__art" aria-hidden="true">
		<svg class="hero__art-lines" viewBox="0 0 1200 600" preserveAspectRatio="xMidYMid slice" focusable="false">
			{#each contours as d}<path class="hero__contour" {d} />{/each}
			<path class="hero__river" d={river} />
		</svg>
	</div>
{/snippet}

{#if !empty || so_editing}
	<section
		class={[
			'hero',
			'so-section',
			`hero--tone-${variant_tone}`,
			`hero--layout-${arrangement}`,
			inside && 'hero--inside',
			map && 'hero--map',
			wholeMap && 'hero--whole-map',
			`hero--shape-${variant_shape}`,
			pair && 'hero--pair',
			!has(opening) && 'hero--no-image',
			working && 'hero--working',
			factList.length > 0 && 'hero--has-facts',
			routeList.length > 0 && 'hero--has-routes',
			so_o?.root,
			className
		]}
		id={so_id}
	>
		{#if credit}
			<p id={creditId} data-so-text={so_text?.('caption')} class={['hero__credit', so_o?.caption]}>{caption}</p>
		{/if}
		<div class={['hero__inner', so_o?.container]}>
			<div class={['hero__picture-side', routedIndex && so_o?.indexPicture, pair && so_o?.firstPicture, homesSplit && so_o?.homesPicture]}>
				<figure aria-describedby={credit ? creditId : undefined} class={['hero__media', fullCrop && 'hero__media--fill', so_o?.media]}>
					<div class="hero__crop">
						{#if has(opening)}
							<!-- A phone's frame is far taller than a panorama, so the cropped picture is drawn wider than the screen. -->
							<SoImage image={opening} eager={so_eager} sizes="(min-width: 768px) 100vw, 170vw" class={['hero__image', so_o?.image]} />
						{:else}
							{@render art()}
						{/if}
					</div>
					{#if captionShown && !credit}<figcaption data-so-text={so_text?.('caption')} class={['hero__caption', so_o?.caption]}>{caption}</figcaption>{/if}
				</figure>
			</div>
			{#if pair}
				<div class={['hero__picture-side', 'hero__picture-side--second', so_o?.secondPicture]}>
					<figure class={['hero__media', 'hero__media--second']}>
						<SoImage image={image2} sizes="(min-width: 1024px) 28vw, 100vw" class={['hero__image', 'hero__image2', so_o?.image2]} />
					</figure>
				</div>
			{/if}
			{#if hasPanel || routeList.length}
				<div class="hero__body">
					{#if hasPanel}
						<div class={['hero__copy-side', homesSplit && so_o?.homesCopy]}>
							<div class={['hero__panel', so_o?.panel]}>
								{#if hasTitle}
									<div class="hero__title">
										{#if has(eyebrow)}<p data-so-text={so_text?.('eyebrow')} class={['hero__eyebrow', so_o?.eyebrow]}>{eyebrow}</p>{/if}
										{#if has(heading)}
											<svelte:element this={headingLevel} data-so-text={so_text?.('heading')} class={['hero__heading', long && 'hero__heading--long', so_o?.heading]}>{heading}</svelte:element>
										{/if}
									</div>
								{/if}
								{#if hasDetails}
									<div class="hero__details">
										{#if has(lead)}<p data-so-text={so_text?.('lead')} class={['hero__lead', so_o?.lead]}>{lead}</p>{/if}
										{#if factList.length}
											<dl class={['hero__facts', so_o?.facts]} aria-label={has(factsLabel) ? factsLabel : undefined}>
												{#each facts ?? [] as fact (fact.id)}
													{#if factList.includes(fact)}
														<div class={['hero__fact', so_o?.fact, so_oi?.[fact.id]?.fact]}>
															<dt data-so-text={so_text?.('facts.label', fact.id)} class={['hero__fact-label', so_o?.factLabel, so_oi?.[fact.id]?.factLabel]}>{fact.label}</dt>
															<dd data-so-text={so_text?.('facts.value', fact.id)} class={['hero__fact-value', so_o?.factValue, so_oi?.[fact.id]?.factValue]}>{fact.value}</dd>
														</div>
													{/if}
												{/each}
											</dl>
										{/if}
										{#if hasActions}
											<div class={['hero__actions', so_o?.actions]}>
												{#if primaryShown}
													<SoLink data-so-text={so_text?.('primaryLabel')} link={primaryLink} appearance="primary" class={['hero__primary', so_o?.action]}>{primaryLabel}</SoLink>
												{/if}
												{#if secondaryShown}
													<SoLink data-so-text={so_text?.('secondaryLabel')} link={secondaryLink} appearance={secondaryAppearance} class={['hero__secondary', so_o?.secondaryAction]}>{secondaryLabel}</SoLink>
												{/if}
											</div>
										{/if}
										<!-- The note qualifies the actions, so it follows them. -->
										{#if has(note)}<p data-so-text={so_text?.('note')} class={['hero__note', so_o?.note]}>{note}</p>{/if}
									</div>
								{/if}
							</div>
						</div>
					{/if}
					{#if routeList.length}
						<div class={['hero__routes', so_o?.routes, routedIndex && so_o?.indexRoutes]}>
							{#if has(routesLabel)}<p data-so-text={so_text?.('routesLabel')} class={['hero__routes-label', so_o?.routesLabel]}>{routesLabel}</p>{/if}
							<!-- role="list": Safari drops list semantics from a list with no markers. -->
							<ul class="hero__route-list" role="list">
								{#each routes ?? [] as route (route.id)}
									{#if routeList.includes(route)}
										{@const number = routeList.indexOf(route) + 1}
										<!-- The map's own number for the route, so moving the row never parts it from its line on the map. Once one
										     has a number, a route without one shows none: its place in the list could be another route's number. -->
										{@const shownNumber = has(route.mapNumber) ? route.mapNumber : mapped ? '' : number}
										{@const routeId = `route-${uid}-${number}`}
										<li class={['hero__route', so_o?.route, so_oi?.[route.id]?.route]}>
											{#if has(route.image)}
												<div class={['hero__route-media', so_o?.routeImage, so_oi?.[route.id]?.routeImage]}>
													<SoImage image={route.image} eager={so_eager} sizes={arrangement === 'index' ? '104px' : '(min-width: 768px) 30vw, 104px'} class="hero__route-image" />
													{#if map && shownNumber}<span data-so-text={has(route.mapNumber) ? so_text?.('routes.mapNumber', route.id) : undefined} class="hero__number">{shownNumber}</span>{/if}
												</div>
											{:else if map && shownNumber}
												<span data-so-text={has(route.mapNumber) ? so_text?.('routes.mapNumber', route.id) : undefined} class="hero__number">{shownNumber}</span>
											{/if}
											<p id={routeId} class={['hero__route-label', so_o?.routeLabel, so_oi?.[route.id]?.routeLabel]}>
												{#if has(route.link) && !has(route.linkLabel)}
													<SoLink data-so-text={so_text?.('routes.label', route.id)} link={route.link} appearance="plain" class="hero__route-name">{route.label}</SoLink>
												{:else}
													<span data-so-text={so_text?.('routes.label', route.id)}>{route.label}</span>
												{/if}
											</p>
											{#if has(route.text)}<p data-so-text={so_text?.('routes.text', route.id)} class={['hero__route-text', so_o?.routeText, so_oi?.[route.id]?.routeText]}>{route.text}</p>{/if}
											{#if arrangement === 'index' && has(route.link) && !has(route.linkLabel)}<SoIcon name="arrow-right" class="hero__route-arrow" />{/if}
											{#if has(route.linkLabel) && (has(route.link) || so_editing)}
												<SoLink data-so-text={so_text?.('routes.linkLabel', route.id)} link={route.link} appearance="text" id={`${routeId}-link`} aria-labelledby={`${routeId}-link ${routeId}`} class={['hero__route-link', so_o?.routeLink]}>{route.linkLabel}</SoLink>
											{/if}
										</li>
									{/if}
								{/each}
							</ul>
						</div>
					{/if}
				</div>
			{:else if empty}
				<!-- In Edit only (an empty opening is drawn nowhere else): an opening with nothing in it keeps a place to click, so its words can be added. -->
				<p class="hero__empty">Add a heading or a picture to show the opening.</p>
			{/if}
		</div>
	</section>
{/if}

<style>
	/*
	 * The panorama and the lifted particulars. The picture runs to the window's edges and the title surface meets it: a
	 * solid ground (the site's title panel colours) whose start steps up over the picture, so the place and what decides a
	 * visit are one object. Every layout keeps the same parts and the same step; what changes is where the surface stands.
	 * Custom lengths and colours of Waypost's own (the panel's and the key column's colours, the mat round the picture,
	 * the step's height) are read with fallbacks, so the opening holds together on any theme's site.
	 */
	.hero {
		--hero-overlap-depth: 100;
		--hero-panel-ground: var(--so-color-panel, var(--so-color-surface));
		--hero-panel-ink: var(--so-color-panel-text, var(--so-color-text));
		--hero-panel-muted: var(--so-color-panel-muted, var(--so-color-muted));
		--hero-accent: var(--so-color-panel-accent, var(--so-color-brand));
		--hero-key-ground: var(--so-color-key, var(--so-color-surface-alt));
		--hero-key-ink: var(--so-color-key-text, var(--so-color-text));
		--hero-line: color-mix(in srgb, var(--hero-panel-ink) 24%, transparent);
		/* The text's edge: the content edge, wherever the window puts it. */
		--hero-edge: max(var(--so-container-gutter), calc((100cqw - var(--so-container-content)) / 2));
		--hero-mat: calc(var(--so-space-panorama-inset, 0px) / 2);
		--hero-lift: 2.75rem;
		--hero-tab: 76%;
		--hero-pad: var(--so-space-lg);
		--hero-ratio: 4 / 3;
		--hero-display: var(--so-text-display-size);
		overflow-x: clip;
		align-content: center;
		padding: 0;
		background: var(--hero-panel-ground);
		color: var(--hero-panel-ink);
	}
	/* The title panel's own buttons and focus ring: the panel can be a light or a saturated ground. */
	.hero:where(.hero--tone-panel) {
		--so-surface-ink: var(--so-color-panel-action, var(--so-color-brand));
		--so-surface-ink-text: var(--so-color-panel-action-text, var(--so-color-on-brand));
		--so-surface-ink-hover: color-mix(in srgb, var(--so-surface-ink) 86%, var(--hero-panel-ink));
		--so-surface-ink-secondary: currentColor;
		--so-surface-ink-secondary-edge: color-mix(in srgb, currentColor 64%, transparent);
	}
	.hero:where(.hero--tone-muted) {
		--hero-panel-ground: var(--so-color-surface-alt);
		--hero-panel-ink: var(--so-color-text);
		--hero-panel-muted: var(--so-color-muted);
		--hero-accent: var(--so-color-brand);
	}
	/* Sand: the stone of a façade. Muted text would fall under 4.5:1 on it, so everything on sand is the text colour. */
	.hero:where(.hero--tone-sand) {
		--hero-panel-ground: var(--so-color-sand, var(--so-color-surface-alt));
		--hero-panel-ink: var(--so-color-text);
		--hero-panel-muted: var(--so-color-text);
		--hero-accent: var(--so-color-text);
	}
	.hero:where(.hero--tone-inverse) {
		--hero-panel-ground: var(--so-color-inverse);
		--hero-panel-ink: var(--so-color-on-inverse);
		--hero-panel-muted: var(--so-color-on-inverse);
		--hero-accent: var(--so-color-accent);
	}
	.hero:where(.hero--shape-wide) {
		--hero-ratio: 3 / 2;
	}
	.hero:where(.hero--shape-strip) {
		--hero-ratio: 5 / 2;
	}
	/* Square on a phone, so the title it sets up is read with it on the first screen. */
	.hero:where(.hero--inside) {
		--hero-ratio: 1 / 1;
	}

	.hero__inner {
		--hero-beside-picture-width: 13;
		--hero-index-split: 8;
		--hero-sequence-split: 9;
		--hero-homes-split: 7;
		container-type: inline-size;
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		width: 100%;
		margin-inline: auto;
	}

	/* The picture, in the panel's ground where the site mats it. */
	.hero__media {
		position: relative;
		overflow: clip;
		grid-column: 1 / -1;
		min-width: 0;
		margin: var(--hero-mat) var(--hero-mat) 0;
	}
	.hero__picture-side,
	.hero__copy-side {
		display: contents;
	}
	.hero__crop {
		overflow: clip;
	}
	:where(.hero__media) :global(.hero__image),
	.hero__art {
		display: block;
		width: 100%;
		height: auto;
		aspect-ratio: var(--hero-ratio);
		object-fit: cover;
	}
	/* With no picture the contour art is the identity, not the subject: a low band, so the title arrives sooner. */
	.hero__art {
		aspect-ratio: var(--hero-art-ratio, 5 / 2);
		overflow: clip;
		background: color-mix(in srgb, var(--hero-panel-ink) 7%, var(--hero-panel-ground));
		color: var(--hero-panel-ink);
	}
	.hero__art-lines {
		width: 100%;
		height: 100%;
	}
	.hero__contour,
	.hero__river {
		fill: none;
		stroke: color-mix(in srgb, currentColor 22%, transparent);
		stroke-width: 1px;
		vector-effect: non-scaling-stroke;
	}
	.hero__river {
		stroke: color-mix(in srgb, currentColor 44%, transparent);
		stroke-width: 2px;
	}

	/* The picture's label: a small solid tab in the picture's top end corner, clear of the step at its foot. */
	:is(.hero__caption, .hero__credit) {
		padding: var(--so-space-xs) var(--so-space-md);
		background: var(--hero-panel-ground);
		color: var(--hero-panel-ink);
		font-family: var(--so-text-small-family);
		font-size: var(--so-text-small-size);
		line-height: var(--so-text-small-line-height);
		font-weight: var(--so-text-small-weight);
	}

	.hero__caption {
		position: absolute;
		inset-block-start: 0;
		inset-inline-end: 0;
		max-width: 80%;
	}
	.hero__credit {
		padding-inline: var(--hero-edge);
	}

	/* In Edit only, an opening with nothing in it yet: a quiet line under the contour band, a place to click. */
	.hero__empty {
		grid-column: 1 / -1;
		margin: 0;
		padding: var(--hero-pad);
		border: 1px dashed var(--hero-line);
		color: var(--hero-panel-muted);
		font-family: var(--so-text-small-family);
		font-size: var(--so-text-small-size);
		line-height: var(--so-text-small-line-height);
		text-align: center;
	}

	.hero__body {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		grid-column: 1 / -1;
		min-width: 0;
	}

	/* The surface. It is a stacking context, so the step's ground lies over the picture and under the words. */
	.hero__panel {
		--hero-panel-step: 100;
		position: relative;
		z-index: 1;
		display: grid;
		align-content: start;
		gap: var(--so-space-lg);
		min-width: 0;
		padding: 0 var(--hero-edge) var(--so-space-xl);
		background: var(--hero-panel-ground);
		color: var(--hero-panel-ink);
	}
	.hero__title {
		position: relative;
		display: grid;
		gap: var(--so-space-xs);
		align-content: start;
		min-width: 0;
		margin-block-start: calc(-1 * var(--hero-lift));
		padding-block-start: var(--so-space-md);
	}
	/* The step: the surface's start rises over the picture's lower edge. The words on it are the label; a title with no
	   label keeps its first line below the picture, so no line ever runs off the step. */
	.hero__title::before {
		content: '';
		position: absolute;
		z-index: -1;
		inset-block: 0;
		inset-inline: -100vw calc(100% - var(--hero-tab));
		background: var(--hero-panel-ground);
	}
	.hero__title:where(:not(:has(.hero__eyebrow))) {
		padding-block-start: calc(var(--hero-lift) + var(--so-space-md));
	}
	/* Nothing to step over: no title, or the panel stands first. */
	.hero__panel:where(:not(:has(.hero__title))) {
		padding-block-start: var(--hero-pad);
	}
	.hero__details {
		display: grid;
		gap: var(--so-space-md);
		align-content: start;
		min-width: 0;
	}
	.hero__eyebrow {
		max-width: calc(var(--hero-tab) - var(--so-space-md));
		font-family: var(--so-text-eyebrow-family);
		font-size: var(--so-text-eyebrow-size);
		line-height: var(--so-text-eyebrow-line-height);
		font-weight: var(--so-text-eyebrow-weight);
		letter-spacing: var(--so-text-eyebrow-tracking);
		text-transform: var(--so-text-eyebrow-transform, none);
		color: var(--hero-accent);
	}

	/* The title is the display style at every width. A title of a dozen words takes the page-title style instead, so it
	   stays within three or four lines. */
	.hero__heading {
		font-family: var(--so-text-display-family);
		font-size: min(var(--hero-display), 12cqi);
		line-height: var(--so-text-display-line-height);
		font-weight: var(--so-text-display-weight);
		letter-spacing: var(--so-text-display-tracking);
		text-transform: var(--so-text-display-transform, none);
		text-wrap: balance;
	}
	.hero__heading:where(.hero__heading--long, .hero--layout-sequence *) {
		font-size: min(var(--so-text-h1-size), 10cqi);
		line-height: var(--so-text-h1-line-height);
		font-family: var(--so-text-h1-family);
		font-weight: var(--so-text-h1-weight);
		letter-spacing: var(--so-text-h1-tracking);
	}

	.hero__lead {
		max-width: 34em;
		font-family: var(--so-text-lead-family);
		font-size: var(--so-text-lead-size);
		line-height: var(--so-text-lead-line-height);
		font-weight: var(--so-text-lead-weight);
		letter-spacing: var(--so-text-lead-tracking);
		color: var(--hero-panel-ink);
		text-wrap: pretty;
	}
	/* Beside facts the lead is a sentence of context, not a paragraph: body size. */
	.hero__lead:where(.hero--working *) {
		font-family: var(--so-text-body-family);
		font-size: var(--so-text-body-size);
		line-height: var(--so-text-body-line-height);
		font-weight: var(--so-text-body-weight);
		letter-spacing: var(--so-text-body-tracking);
	}
	.hero__actions {
		display: flex;
		flex-wrap: wrap;
		gap: var(--so-space-xs);
	}
	.hero__note {
		max-width: 34em;
		font-family: var(--so-text-small-family);
		font-size: var(--so-text-small-size);
		line-height: var(--so-text-small-line-height);
		font-weight: var(--so-text-small-weight);
		color: var(--hero-panel-muted);
	}

	/* The facts: a small label over a large value in the display face, ruled from each other. Two columns on a phone;
	   one row across the surface's foot from a tablet up. */
	.hero__facts {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		border-block-end: 1px solid var(--hero-line);
	}
	.hero__fact {
		display: grid;
		align-content: start;
		gap: var(--so-space-xs);
		min-width: 0;
		padding-block: var(--so-space-md);
		border-block-start: 1px solid var(--hero-line);
	}
	.hero__fact:where(:nth-child(odd)) {
		padding-inline-end: var(--so-space-md);
	}
	.hero__fact:where(:nth-child(even)) {
		padding-inline-start: var(--so-space-md);
		border-inline-start: 1px solid var(--hero-line);
	}
	.hero__fact:where(:last-child:nth-child(odd)) {
		grid-column: 1 / -1;
	}
	.hero__fact-label {
		font-family: var(--so-text-eyebrow-family);
		font-size: var(--so-text-eyebrow-size);
		line-height: var(--so-text-eyebrow-line-height);
		font-weight: var(--so-text-eyebrow-weight);
		letter-spacing: var(--so-text-eyebrow-tracking);
		text-transform: var(--so-text-eyebrow-transform, none);
		color: var(--hero-panel-muted);
	}
	.hero__fact-value {
		font-family: var(--so-text-h3-family);
		font-size: var(--hero-fact-size, var(--so-text-h3-size));
		line-height: var(--so-text-h3-line-height);
		font-weight: var(--so-text-h3-weight);
		letter-spacing: var(--so-text-h3-tracking);
		font-variant-numeric: lining-nums tabular-nums;
		overflow-wrap: anywhere;
		text-wrap: balance;
	}

	/* The routes: a few labelled ways in (the days on offer, the homes for sale), on the key colour, each ruled from the
	   one before. A route can carry a small picture; one with a link and no words for it is a link by its own name. */
	.hero__routes {
		display: grid;
		gap: var(--so-space-xs);
		min-width: 0;
		padding: var(--so-space-lg) var(--hero-edge) var(--so-space-xl);
		background: var(--hero-key-ground);
		color: var(--hero-key-ink);
		--hero-line: color-mix(in srgb, var(--hero-key-ink) 28%, transparent);
		--so-surface-ink: var(--hero-key-ink);
		--so-surface-ink-text: var(--hero-key-ground);
		--so-surface-ink-secondary: currentColor;
		--so-surface-ink-secondary-edge: color-mix(in srgb, currentColor 64%, transparent);
	}
	.hero__routes-label {
		font-family: var(--so-text-eyebrow-family);
		font-size: var(--so-text-eyebrow-size);
		line-height: var(--so-text-eyebrow-line-height);
		font-weight: var(--so-text-eyebrow-weight);
		letter-spacing: var(--so-text-eyebrow-tracking);
		text-transform: var(--so-text-eyebrow-transform, none);
	}
	.hero__route-list {
		display: grid;
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.hero__route {
		position: relative;
		display: grid;
		align-content: center;
		gap: var(--so-space-xs);
		min-width: 0;
		min-block-size: 44px;
		padding-block: var(--so-space-xs);
		border-block-start: 1px solid var(--hero-line);
	}
	.hero__route-label {
		font-family: var(--so-text-h3-family);
		font-size: var(--so-text-h3-size);
		line-height: var(--so-text-h3-line-height);
		font-weight: var(--so-text-h3-weight);
		letter-spacing: var(--so-text-h3-tracking);
	}
	/* The name's link covers its whole cell, so the picture and the particulars are pressed too. */
	:where(.hero__route-label) :global(.hero__route-name:where([href])::after) {
		content: '';
		position: absolute;
		inset: 0;
	}
	.hero__route-text {
		max-width: 34em;
		font-family: var(--so-text-small-family);
		font-size: var(--so-text-small-size);
		line-height: var(--so-text-small-line-height);
		font-weight: var(--so-text-small-weight);
	}
	:where(.hero__route) :global(.hero__route-link) {
		display: inline-flex;
		align-items: center;
		justify-self: start;
		min-height: 44px;
	}
	/* In a column of routes, one that is a link by its name says so with an arrow at its end. */
	.hero__route:where(:has(> :global(.hero__route-arrow))) {
		padding-inline-end: var(--so-space-xl);
	}
	:where(.hero__route) :global(.hero__route-arrow) {
		position: absolute;
		inset-block-start: calc(50% - 0.6em);
		inset-inline-end: 0;
		width: 1.2em;
		height: 1.2em;
		pointer-events: none;
	}
	:where(.hero__route) :global(.hero__route-arrow:where(:dir(rtl))) {
		scale: -1 1;
	}
	@media (hover: hover) {
		:where(.hero__route-label) :global(.hero__route-name:where([href]:hover)) {
			text-decoration: underline;
			text-decoration-thickness: 1px;
			text-underline-offset: 0.16em;
		}
	}
	/* The focus ring is drawn round everything the link covers. */
	:where(.hero__route-label) :global(.hero__route-name:where([href]:focus-visible)) {
		outline: none;
	}
	:where(.hero__route-label) :global(.hero__route-name:where([href]:focus-visible)::after) {
		outline: 2px solid currentColor;
		outline-offset: -2px;
	}
	/* Map: each route carries the map's number for it, or else its place in the list. */
	.hero__route:where(.hero--map *):where(:not(:has(> .hero__route-media))) {
		grid-template-columns: minmax(2rem, max-content) minmax(0, 1fr);
		column-gap: var(--so-space-md);
	}
	.hero__number {
		grid-row: 1 / span 3;
		align-self: center;
		display: grid;
		place-content: center;
		min-inline-size: 2rem;
		padding-inline: var(--so-space-xs);
		block-size: 2rem;
		border-radius: var(--so-radius-pill);
		background: var(--hero-key-ink);
		color: var(--hero-key-ground);
		font-family: var(--so-text-button-family);
		font-size: var(--so-text-body-size);
		line-height: 1;
		font-weight: var(--so-text-button-weight);
		font-variant-numeric: lining-nums;
	}
	.hero__number:where(.hero__route-media *) {
		position: absolute;
		inset-block-start: var(--so-space-xs);
		inset-inline-start: var(--so-space-xs);
	}
	:is(.hero__route-label, .hero__route-text):where(.hero--map .hero__route:not(:has(> .hero__route-media)) > *) {
		grid-column: 2;
	}
	/* The words stay in their column beside a route with no number too. */
	:where(.hero--map .hero__route:not(:has(> .hero__route-media))) > :global(.hero__route-link) {
		grid-column: 2;
	}
	.hero__title:where(.hero--map *):where(:not(:has(.hero__eyebrow))) {
		padding-block-start: var(--so-space-md);
	}

	/* On a phone, and in a narrow index, the route picture leads the row. */
	.hero__route:where(:has(> .hero__route-media)) {
		grid-template-columns: min(31%, 6.5rem) minmax(0, 1fr);
		column-gap: var(--so-space-md);
	}
	.hero__route-media {
		position: relative;
		inline-size: 100%;
		min-block-size: 0;
		aspect-ratio: 4 / 3;
		grid-row: 1 / span 3;
		align-self: center;
		overflow: clip;
	}
	.hero__route-label:where(.hero__route:where(:has(> .hero__route-media)) > *) {
		align-self: end;
	}
	:where(.hero__route-media) :global(.hero__route-image) {
		position: absolute;
		inset: 0;
		display: block;
		width: 100%;
		height: 100%;
		object-fit: cover;
	}

	/* The second picture of the sequence: smaller, under the first on a phone. */
	.hero__media--second {
		margin-block-start: var(--so-space-xs);
	}
	:where(.hero__media--second) :global(.hero__image2) {
		aspect-ratio: 5 / 2;
	}

	/* Overlap: the surface is a panel of the content's width standing on the picture's foot, on the page's own ground. */
	.hero:where(.hero--layout-panel-overlap) {
		--hero-overlap: calc(var(--hero-lift) * var(--hero-overlap-depth) / 100);
		padding-block-end: var(--so-space-section);
		background: var(--so-color-background);
	}
	.hero:where(.hero--layout-panel-overlap.hero--working) {
		padding-block-end: var(--so-space-xl);
	}
	/* Only the panorama knows how much space follows its panel. Release it when the facts continue it. */
	.hero:where(.hero--layout-panel-overlap:has(+ :global(.facts--layout-overlap))) {
		padding-block-end: 0;
	}

	.hero__title:where(.hero--layout-panel-overlap *) {
		margin-block-start: calc(-1 * var(--hero-overlap));
	}
	.hero__title:where(.hero--layout-panel-overlap *):where(:not(:has(.hero__eyebrow))) {
		padding-block-start: calc(var(--hero-overlap) + var(--so-space-md));
	}

	/* Flush: nothing steps over the picture, so the house and its grounds are seen whole. */
	.hero__title:where(.hero--layout-panel-flush *) {
		margin-block-start: 0;
		padding-block-start: var(--so-space-lg);
	}
	.hero__title:where(.hero--layout-panel-flush *)::before {
		content: none;
	}
	.hero__eyebrow:where(.hero--layout-panel-flush *) {
		max-width: none;
	}

	/* Homes: the title stands first, so there is nothing for it to step over. */
	:where(.hero--layout-homes) .hero__body {
		display: contents;
	}
	:where(.hero--layout-homes) .hero__media {
		margin-block-start: 0;
	}
	:where(.hero--layout-homes) .hero__title {
		margin: 0;
		padding: 0;
	}
	:where(.hero--layout-homes) .hero__title::before {
		content: none;
	}
	:where(.hero--layout-homes) .hero__eyebrow {
		max-width: none;
	}
	:where(.hero--layout-homes) .hero__routes {
		background: transparent;
		color: inherit;
		--hero-key-ink: var(--hero-panel-ink);
	}
	/* A home's price is read with its name, so it is the ink at the size of the page's text, never small print. */
	:where(.hero--layout-homes) .hero__route-text {
		font-family: var(--so-text-body-family);
		font-size: var(--so-text-body-size);
		line-height: var(--so-text-body-line-height);
		font-weight: var(--so-text-button-weight);
		font-variant-numeric: lining-nums tabular-nums;
	}
	/* The index: a home to a line, its price at the line's end, so prices read down the column. */
	.hero__route:where(.hero--layout-homes *):where(:not(:first-child):not(:has(> .hero__route-media))) {
		grid-template-columns: minmax(0, 1fr) auto;
		align-items: baseline;
		column-gap: var(--so-space-xs);
	}
	.hero__route-text:where(.hero--layout-homes .hero__route:not(:first-child) *) {
		text-align: end;
	}
	.hero__route-text:where(.hero--layout-homes .hero__route:has(> .hero__route-media) *) {
		text-align: start;
	}
	/* The first home is the one pictured: its name and price stand large on a plate of the key colour, stepped onto the
	   picture's foot. A small picture of its own would repeat the one above it. */
	.hero__route:where(.hero--layout-homes *):where(:first-child) {
		z-index: 1;
		grid-template-columns: minmax(0, 1fr);
		gap: var(--so-space-xs);
		padding-block: var(--so-space-md);
		padding-inline: var(--hero-edge) var(--so-space-lg);
		border-block-start: 0;
		background: var(--so-color-key, var(--so-color-inverse));
		color: var(--so-color-key-text, var(--so-color-on-inverse));
	}
	.hero__route-media:where(.hero--layout-homes .hero__route:first-child *) {
		display: none;
	}
	.hero__route-label:where(.hero--layout-homes .hero__route:first-child *) {
		font-size: var(--so-text-h2-size);
		line-height: var(--so-text-h2-line-height);
		letter-spacing: var(--so-text-h2-tracking);
	}
	.hero__route-text:where(.hero--layout-homes .hero__route:first-child *) {
		font-family: var(--so-text-h3-family);
		font-size: var(--so-text-h3-size);
		line-height: var(--so-text-h3-line-height);
		font-weight: var(--so-text-h3-weight);
	}
	/* With no homes the picture is often a person: a wide crop keeps the face rather than the middle. */
	:where(.hero--layout-homes:not(.hero--has-routes) .hero__media) :global(.hero__image) {
		object-position: 50% 12%;
	}
	/* On a phone a person's name stands under the portrait, never across it. */
	@media (max-width: 767.98px) {
		.hero__caption:where(.hero--layout-homes:not(.hero--has-routes) *) {
			position: static;
			max-width: none;
			padding-block: var(--so-space-xs);
			padding-inline: var(--hero-edge);
		}
	}
	/* Below a desktop the picture and the homes come straight after the title, and the copy and the actions follow them. */
	@media (max-width: 1023.98px) {
		.hero:where(.hero--layout-homes) {
			--hero-ratio: 2 / 1;
		}
		.hero:where(.hero--layout-homes.hero--has-routes) {
			--hero-ratio: 1 / 1;
		}
		.hero__panel:where(.hero--layout-homes *),
		.hero__panel:where(.hero--layout-index.hero--has-routes *) {
			position: static;
			z-index: auto;
			grid-template-rows: subgrid;
			gap: 0;
			padding: 0;
			background: transparent;
		}
		.hero__panel:where(.hero--layout-homes *) {
			grid-column: 1 / -1;
			grid-row: 1 / 5;
		}
		.hero__title:where(.hero--layout-homes *) {
			grid-row: 1;
			padding-block: var(--so-space-lg);
			padding-inline: var(--hero-edge);
		}
		.hero__media:where(.hero--layout-homes *) {
			grid-row: 2;
		}
		.hero__routes:where(.hero--layout-homes *) {
			grid-column: 1;
			grid-row: 3;
			padding: 0;
		}
		.hero__details:where(.hero--layout-homes *) {
			grid-row: 4;
			padding-block: var(--so-space-lg) var(--so-space-xl);
			padding-inline: var(--hero-edge);
			color: var(--hero-panel-ink);
		}
		.hero__routes-label:where(.hero--layout-homes *) {
			padding-inline: var(--hero-edge);
		}
		.hero__route:where(.hero--layout-homes *) {
			margin-inline: var(--hero-edge);
		}
		.hero__route:where(.hero--layout-homes *):where(:first-child) {
			margin-block-start: calc(-1 * var(--so-space-xl));
			margin-inline: 0 var(--so-space-xl);
		}
		.hero__route:where(.hero--layout-homes *):where(:nth-child(2)) {
			border-block-start: 0;
		}
	}

	/* Index: below a desktop the routes follow the title, ahead of the copy and the general facts. */
	@media (max-width: 1023.98px) {
		.hero__body:where(.hero--layout-index.hero--has-routes *) {
			position: relative;
			z-index: 1;
		}
		.hero__panel:where(.hero--layout-index.hero--has-routes *) {
			grid-column: 1;
			grid-row: 1 / 4;
		}
		.hero__title:where(.hero--layout-index.hero--has-routes *) {
			margin-inline: var(--hero-edge);
			padding-block-end: var(--so-space-lg);
		}
		.hero__routes:where(.hero--layout-index.hero--has-routes *) {
			grid-column: 1;
			grid-row: 2;
			padding-block: var(--so-space-md);
		}
		.hero__details:where(.hero--layout-index.hero--has-routes *) {
			grid-row: 3;
			padding: var(--so-space-lg) var(--hero-edge) var(--so-space-xl);
		}
	}

	/* On a phone each layout keeps its own shape. Beside: a tall picture and a narrow step. Sheet: the ledger of label and value. */
	@media (max-width: 767.98px) {
		.hero:where(.hero--layout-panel-beside) {
			--hero-ratio: 5 / 4;
			--hero-tab: 62%;
		}
		.hero__facts:where(.hero--layout-sheet *) {
			grid-template-columns: minmax(0, 1fr);
		}
		.hero__fact:where(.hero--layout-sheet *),
		.hero__fact:where(.hero--layout-sheet *):where(:nth-child(even)) {
			grid-template-columns: minmax(0, 32fr) minmax(0, 68fr);
			align-items: baseline;
			padding-inline: 0;
			border-inline-start: 0;
		}
		:where(.hero__actions) > :global(*) {
			flex: 1 1 auto;
			min-height: 48px;
		}
	}

	@media (min-width: 768px) {
		.hero {
			--hero-ratio: 2 / 1;
			--hero-art-ratio: 4 / 1;
			--hero-mat: var(--so-space-panorama-inset, 0px);
			/* On a tablet a title often runs past the step, so the step holds the label alone; a desktop raises it. */
			--hero-lift: 2.75rem;
			--hero-tab: 64%;
		}
		.hero:where(.hero--shape-wide) {
			--hero-ratio: 5 / 2;
		}
		.hero:where(.hero--shape-strip) {
			--hero-ratio: 3 / 1;
		}
		/* The label, then the title's first line, on the step: the step is as wide as the title's column. */
		.hero__title {
			padding-block-start: var(--so-space-lg);
		}
		.hero__title:where(:not(:has(.hero__eyebrow))) {
			padding-block-start: var(--so-space-xl);
		}
		.hero__caption {
			padding-inline: var(--so-space-md);
		}

		/* The facts run in one row, each ruled from the one before it, under one rule. */
		.hero__facts {
			grid-template-columns: none;
			grid-auto-flow: column;
			grid-auto-columns: minmax(0, 1fr);
			border-block: var(--so-border-ledger, 1px solid var(--hero-line));
			border-block-color: var(--hero-line);
			border-block-end: 0;
		}
		.hero__fact,
		.hero__fact:where(:nth-child(even)) {
			padding: var(--so-space-md) var(--so-space-lg) 0;
			border-block-start: 0;
			border-inline-start: 1px solid var(--hero-line);
		}
		.hero__fact:where(:first-child) {
			padding-inline-start: 0;
			border-inline-start: 0;
		}
		.hero__fact:where(:last-child:nth-child(odd)) {
			grid-column: auto;
		}

		.hero__route-list {
			grid-auto-flow: column;
			grid-auto-columns: minmax(0, 1fr);
			column-gap: var(--so-space-lg);
		}
		:where(.hero--layout-index) .hero__route-list {
			grid-auto-flow: row;
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
		/* An odd last route takes the whole row, so the column's colour never stands empty beside it. */
		.hero__route:where(.hero--layout-index *):where(:last-child:nth-child(odd)) {
			grid-column: 1 / -1;
		}

		.hero__body:where(.hero--layout-panel-overlap *) {
			position: relative;
			z-index: 1;
			width: calc(100% - 2 * var(--hero-edge));
			margin-block-start: calc(-1 * (var(--hero-lift) + var(--so-space-xl)) * var(--hero-overlap-depth) / 100);
			margin-inline: auto;
		}
		:where(.hero--layout-panel-overlap) .hero__panel {
			padding: var(--so-space-panel-inset, var(--so-space-xl));
			padding-block-end: var(--so-space-xl);
		}
		:where(.hero--layout-panel-overlap) .hero__title:where(:nth-child(n)) {
			margin: 0;
			padding: 0;
		}
		:where(.hero--layout-panel-overlap) .hero__title::before {
			content: none;
		}
		:where(.hero--layout-panel-overlap) .hero__eyebrow {
			max-width: none;
		}
		:where(.hero--layout-panel-overlap) .hero__routes {
			padding-inline: var(--so-space-panel-inset, var(--so-space-xl));
		}

		/* An index keeps the thumbnail beside the words so a picture
		   never stretches the other rows of a map key. */
		.hero__route:where(:not(.hero--layout-index *)):where(:has(> .hero__route-media)) {
			grid-template-columns: minmax(0, 1fr);
		}
		.hero__route-media:where(:not(.hero--layout-index *)) {
			grid-row: auto;
			margin-block-end: var(--so-space-xs);
		}
		/* Homes: a plain index of names and prices, one to a line, at every width. */
		.hero:where(.hero--layout-homes.hero--has-routes) {
			--hero-ratio: 16 / 9;
		}
		:where(.hero--layout-homes) .hero__route-list {
			grid-auto-flow: row;
			grid-auto-columns: auto;
		}
	}

	/* A tablet's second picture is a strip under the first, so the title is still on the first screen. */
	@media (min-width: 768px) and (max-width: 1023.98px) {
		:where(.hero__media--second) :global(.hero__image2) {
			aspect-ratio: 9 / 2;
		}
	}

	@media (min-width: 1024px) {
		.hero {
			--hero-ratio: 5 / 2;
			--hero-art-ratio: 5 / 1;
			--hero-lift: var(--so-space-panel-lift, 4rem);
			--hero-fact-size: calc(var(--so-text-h3-size) * 1.12);
		}
		.hero:where(.hero--shape-wide) {
			--hero-ratio: 28 / 9;
		}
		.hero:where(.hero--shape-strip) {
			--hero-ratio: 4 / 1;
		}
		:where(.hero__media) :global(.hero__image) {
			max-height: 42rem;
		}

		/* The surface: the title's column, then the copy, the actions and their note beside it, then the facts across. */
		.hero__panel:where(:has(.hero__title):has(.hero__lead, .hero__actions, .hero__note)) {
			grid-template-columns: minmax(0, 7fr) minmax(0, 5fr);
			column-gap: var(--so-space-xl);
			row-gap: var(--so-space-lg);
		}
		.hero__title:where(.hero__panel:where(:has(.hero__title):has(.hero__lead, .hero__actions, .hero__note)) > *) {
			--hero-tab: 100%;
			grid-column: 1;
			grid-row: 1 / span 4;
		}
		.hero__details:where(.hero__panel:where(:has(.hero__title):has(.hero__lead, .hero__actions, .hero__note)) > *) {
			display: contents;
		}
		:is(.hero__lead, .hero__actions, .hero__note):where(.hero__panel:where(:has(.hero__title):has(.hero__lead, .hero__actions, .hero__note)) *) {
			grid-column: 2;
		}
		.hero__panel:where(:has(.hero__title):has(.hero__lead, .hero__actions, .hero__note)) {
			grid-template-rows: auto auto auto 1fr;
			row-gap: 0;
		}
		.hero__lead:where(.hero__panel:where(:has(.hero__title)) *) {
			grid-row: 1;
			padding-block-start: var(--so-space-lg);
		}
		.hero__actions:where(.hero__panel:where(:has(.hero__title)) *) {
			grid-row: 2;
			padding-block-start: var(--so-space-md);
		}
		.hero__note:where(.hero__panel:where(:has(.hero__title)) *) {
			grid-row: 3;
			padding-block-start: var(--so-space-xs);
		}
		.hero__facts:where(.hero__panel:where(:has(.hero__title)) *) {
			grid-column: 1 / -1;
			grid-row: 5;
			margin-block-start: var(--so-space-lg);
		}
		.hero__panel:where(.hero--working *) {
			padding-block-end: var(--so-space-lg);
		}

		/* Flush: the title runs along the picture's foot with the copy and the actions at its end. */
		.hero:where(.hero--layout-panel-flush:not(.hero--shape-strip)) {
			--hero-ratio: 13 / 5;
		}
		.hero:where(.hero--inside) {
			--hero-ratio: 12 / 5;
		}
		.hero__panel:where(.hero--layout-panel-flush *):where(:nth-child(n)) {
			grid-template-columns: minmax(0, 1fr) auto;
			grid-template-rows: none;
			row-gap: 0;
		}
		.hero__title:where(.hero--layout-panel-flush .hero__panel:nth-child(n) > *) {
			grid-column: 1 / -1;
			grid-row: 1;
			padding-block: var(--so-space-md) 0;
		}
		.hero__heading:where(.hero--layout-panel-flush *):where(:not(.hero__heading--long)) {
			font-size: min(var(--hero-display), 6cqi);
		}
		.hero__lead:where(.hero--layout-panel-flush .hero__panel:nth-child(n) *) {
			grid-column: 1;
			grid-row: 2;
			padding-block-start: var(--so-space-md);
		}
		.hero__actions:where(.hero--layout-panel-flush .hero__panel:nth-child(n) *) {
			grid-column: 2;
			grid-row: 2;
			padding-block-start: var(--so-space-md);
		}
		.hero__note:where(.hero--layout-panel-flush .hero__panel:nth-child(n) *) {
			grid-column: 2;
			grid-row: 3;
		}

		/* Overlap: the panel's copy starts level with its title. */
		.hero__lead:where(:where(.hero--layout-panel-overlap) .hero__panel:where(:has(.hero__title)) *) {
			align-self: end;
			padding-block-start: 0;
		}

		/* Sequence: the second picture is a column of its own beside the first. */
		:where(.hero--layout-sequence.hero--pair) .hero__inner {
			grid-template-columns: minmax(0, calc((100% - var(--so-space-xs)) * var(--hero-sequence-split) / 12)) minmax(0, 1fr);
			column-gap: var(--so-space-xs);
		}
		.hero__picture-side:where(.hero--layout-sequence.hero--pair *, .hero--layout-index.hero--has-routes *) {
			display: grid;
			grid-template-columns: minmax(0, 1fr);
			grid-template-rows: subgrid;
			grid-column: 1;
			grid-row: 1;
			min-inline-size: 0;
		}
		.hero__picture-side--second:where(.hero--layout-sequence.hero--pair *) {
			grid-column: 2;
		}
		:where(.hero--layout-sequence.hero--pair) .hero__media:where(:not(.hero__media--second)) {
			grid-column: 1;
			grid-row: 1;
		}
		.hero__media--second {
			contain: size;
			grid-column: 1;
			grid-row: 1;
			margin-block: var(--hero-mat) 0;
			margin-inline: 0 var(--hero-mat);
		}
		:where(.hero--layout-sequence.hero--pair) .hero__media:where(:not(.hero__media--second)) {
			margin-inline-end: 0;
		}
		:where(.hero__media--second) :global(.hero__image2) {
			height: 100%;
			max-height: none;
			aspect-ratio: auto;
		}

		/* Beside: the picture and the surface share the first screen, and the title steps over the picture's end edge. */
		.hero__inner:where(.hero--layout-panel-beside *) {
			grid-template-columns: minmax(0, calc(100% * var(--hero-beside-picture-width) / 24)) minmax(0, 1fr);
		}
		:where(.hero--layout-panel-beside) .hero__media {
			grid-column: 1;
			grid-row: 1;
			margin-block: var(--hero-mat);
			margin-inline: var(--hero-mat) 0;
		}
		/* The panel steps over the picture's end, so what the picture says of itself stands at its start. */
		.hero__caption:where(.hero--layout-panel-beside *) {
			inset-inline: 0 auto;
		}
		.hero__body:where(.hero--layout-panel-beside *) {
			grid-column: 2;
			grid-row: 1;
			min-height: 45rem;
		}
		/* With no action of its own the surface is shorter, so the price and the action under it reach the first screen. */
		.hero__body:where(.hero--layout-panel-beside *):where(:not(:has(.hero__actions))) {
			min-height: 35rem;
		}
		:where(.hero--layout-panel-beside) .hero__panel {
			--hero-step: calc(var(--so-space-3xl) * var(--hero-panel-step) / 100);
			display: flex;
			flex-direction: column;
			gap: var(--so-space-lg);
			padding-block: 0 var(--so-space-xl);
			padding-inline: var(--so-space-xl) var(--hero-edge);
		}
		.hero__title:where(:where(.hero--layout-panel-beside) .hero__panel > *) {
			margin-block-start: 0;
			margin-inline: calc(-1 * var(--hero-step)) 0;
			padding-block: var(--so-space-xl) var(--so-space-lg);
		}
		:where(.hero--layout-panel-beside) .hero__title::before {
			inset-inline: calc(-1 * var(--so-space-xl) * var(--hero-panel-step) / 100) 0;
		}
		:where(.hero--layout-panel-beside) .hero__eyebrow {
			max-width: none;
		}
		:where(.hero--layout-panel-beside) .hero__heading:where(:not(.hero__heading--long)) {
			font-size: min(var(--hero-display), 6cqi);
		}
		.hero__details:where(:where(.hero--layout-panel-beside) .hero__panel > *) {
			display: flex;
			flex: 1;
			flex-direction: column;
			gap: var(--so-space-lg);
		}
		:is(.hero__lead, .hero__actions, .hero__note):where(:where(.hero--layout-panel-beside) .hero__panel *) {
			padding: 0;
		}
		:where(.hero--layout-panel-beside) .hero__note {
			margin-block-start: calc(-1 * var(--so-space-md));
		}
		.hero__facts:where(:where(.hero--layout-panel-beside) .hero__panel *) {
			grid-template-columns: repeat(2, minmax(0, 1fr));
			grid-auto-flow: row;
			margin: 0;
			border-block-end: 1px solid var(--hero-line);
		}
		:where(.hero--layout-panel-beside) .hero__fact,
		:where(.hero--layout-panel-beside) .hero__fact:where(:nth-child(n)) {
			padding-block: var(--so-space-md);
			padding-inline: 0 var(--so-space-md);
			border-inline-start: 0;
		}
		:where(.hero--layout-panel-beside) .hero__fact:where(:nth-child(n + 3)) {
			border-block-start: 1px solid var(--hero-line);
		}
		:where(.hero--layout-panel-beside) .hero__fact:where(:nth-child(even)) {
			padding-inline: var(--so-space-lg) 0;
			border-inline-start: 1px solid var(--hero-line);
		}
		/* An odd last fact runs across the row, its value under the second column, so the ledger ends full. */
		:where(.hero--layout-panel-beside) .hero__fact:where(:last-child:nth-child(odd)) {
			grid-column: 1 / -1;
			grid-template-columns: repeat(2, minmax(0, 1fr));
			column-gap: 0;
			align-items: baseline;
			padding-inline-end: 0;
		}
		.hero__fact-value:where(.hero--layout-panel-beside .hero__fact:last-child:nth-child(odd) > *) {
			padding-inline-start: var(--so-space-lg);
		}

		/* Index: the routes are a full-height column of the key colour down the end of the picture and the title. */
		.hero__inner:where(.hero--layout-index.hero--has-routes *) {
			grid-template-columns: minmax(0, calc(100% * var(--hero-index-split) / 12)) minmax(0, 1fr);
			grid-template-rows: 1fr auto;
		}
		:where(.hero--layout-index.hero--has-routes) .hero__media {
			--hero-ratio: 13 / 6;
			display: grid;
			grid-template-columns: minmax(0, 1fr);
			grid-column: 1;
			grid-row: 1;
		}
		/* A longer list of routes gives its height to the picture, never to a gap in the panel. */
		:where(.hero--layout-index.hero--has-routes .hero__media) :global(.hero__image),
		:where(.hero--layout-index.hero--has-routes) .hero__art {
			max-height: none;
			min-height: 100%;
		}
		/* The contours fill whatever height the routes leave, and never reach past their own column. */
		:where(.hero--layout-index.hero--has-routes) .hero__art {
			position: relative;
			aspect-ratio: auto;
			min-height: max(100%, 15rem);
		}
		.hero__art-lines:where(.hero--layout-index.hero--has-routes *) {
			position: absolute;
			inset: 0;
		}
		/* The band is shallow here, so the river would show as a sliver at its foot. */
		.hero__river:where(.hero--layout-index.hero--has-routes *) {
			display: none;
		}
		.hero__body:where(.hero--layout-index.hero--has-routes *) {
			display: contents;
		}
		:where(.hero--layout-index.hero--has-routes) .hero__panel {
			grid-column: 1;
			grid-row: 2;
			padding-inline-end: var(--so-space-xl);
		}
		.hero__panel:where(.hero--layout-index.hero--has-routes *):where(:has(.hero__title):has(.hero__lead, .hero__actions, .hero__note)) {
			grid-template-columns: minmax(0, 13fr) minmax(0, 10fr);
			column-gap: var(--so-space-xl);
		}
		:where(.hero--layout-index.hero--has-routes) .hero__routes {
			grid-column: 2;
			grid-row: 1 / span 2;
			grid-template-rows: auto 1fr;
			gap: var(--so-space-md);
			padding-block: var(--so-space-xl) var(--so-space-md);
			padding-inline: var(--so-space-xl) var(--hero-edge);
		}
		:where(.hero--layout-index.hero--has-routes) .hero__route-list {
			grid-template-columns: minmax(0, 1fr);
			grid-auto-rows: 1fr;
		}
		:where(.hero--layout-index.hero--has-routes) .hero__route-list:where(:has(.hero__route-media)) {
			grid-auto-rows: auto;
		}
		/* The title shares its row with the copy, so it is sized to keep two words to a line in every look. */
		:where(.hero--layout-index.hero--has-routes) .hero__heading:where(:not(.hero__heading--long)) {
			font-size: min(var(--hero-display), 5.1cqi);
		}
		:where(.hero--layout-index.hero--has-routes) .hero__route-label {
			overflow-wrap: anywhere;
			font-size: calc(var(--so-text-h3-size) * 1.2);
		}

		/* Map: as wide as its column and whole, until a wide window trims the foot, where the plate stands. */
		:where(.hero--map.hero--has-routes) .hero__media:where(:nth-child(n)) {
			--hero-ratio: 7 / 5;
		}
		:where(.hero--map.hero--has-routes .hero__media) :global(.hero__image) {
			max-height: 46rem;
			object-position: 50% 0;
		}
		:where(.hero--map.hero--has-routes) .hero__panel {
			--hero-lift: min(10.5rem, 13cqi);
		}
		/* With no label over them the routes share the column's whole height. */
		:where(.hero--map.hero--has-routes) .hero__routes:where(:not(:has(> .hero__routes-label))) {
			grid-template-rows: 1fr;
			padding-block-start: var(--so-space-md);
		}
		.hero__route:where(.hero--map.hero--has-routes .hero__routes:not(:has(> .hero__routes-label)) *):where(:first-child) {
			border-block-start: 0;
		}
		/* The title keeps its lines on its plate however much of the width the map takes. */
		:where(.hero--map.hero--has-routes) .hero__heading:where(:not(.hero__heading--long)):where(:nth-child(n)) {
			font-size: min(var(--hero-display), calc(5.1cqi * var(--hero-index-split) / 8));
		}
		:where(.hero--map.hero--has-routes) .hero__route-label:where(:nth-child(n)) {
			font-size: calc(var(--so-text-h3-size) * 1.08);
		}

		:where(.hero--layout-index) .hero__route-label:where(.hero__route:has(> .hero__route-media) > *) {
			font-size: var(--so-text-h3-size);
		}

		/* Homes: an agent's window. The title, the copy and an index of the other homes stand in a narrow column; the home
		   pictured takes the rest of the window, from the header to the fold, with its plate stepped out of the column. */
		.hero__inner:where(.hero--layout-homes *) {
			position: relative;
			grid-template-columns: minmax(0, calc(100% * var(--hero-homes-split) / 12)) minmax(0, 1fr);
			grid-template-rows: minmax(28rem, auto);
		}
		.hero__body:where(.hero--layout-homes *) {
			display: flex;
			flex-direction: column;
			grid-column: 1;
			grid-row: 1;
		}
		.hero__body:where(.hero--layout-homes:not(.hero--has-routes) *) {
			display: contents;
		}
		.hero__copy-side:where(.hero--layout-homes:not(.hero--has-routes) *) {
			display: flex;
			flex-direction: column;
			grid-column: 1;
			grid-row: 1;
			min-inline-size: 0;
		}
		:where(.hero--layout-homes) .hero__panel {
			flex: 1;
			align-content: center;
			padding-block: var(--so-space-xl);
			padding-inline: var(--hero-edge) var(--so-space-xl);
		}
		.hero__panel:where(.hero--layout-homes *):where(:has(.hero__title):has(.hero__lead, .hero__actions, .hero__note)) {
			grid-template-columns: minmax(0, 1fr);
			grid-template-rows: none;
		}
		.hero__title:where(:where(.hero--layout-homes) .hero__panel:where(:nth-child(n)) > *),
		:is(.hero__lead, .hero__actions, .hero__note, .hero__facts):where(:where(.hero--layout-homes) .hero__panel:where(:nth-child(n)) *) {
			grid-column: 1;
			grid-row: auto;
		}
		:where(.hero--layout-homes) .hero__heading:where(:nth-child(n)) {
			font-size: min(var(--hero-display), 5.3cqi);
		}
		:where(.hero--layout-homes) .hero__media {
			grid-column: 2;
			grid-row: 1;
			margin: 0;
		}
		.hero__picture-side:where(.hero--layout-homes:not(.hero--has-routes) *) {
			display: grid;
			grid-template-columns: minmax(0, 1fr);
			grid-template-rows: subgrid;
			grid-column: 2;
			grid-row: 1;
			min-inline-size: 0;
		}
		.hero__media:where(.hero--layout-homes:not(.hero--has-routes) *) {
			grid-column: 1;
		}
		.hero:where(.hero--layout-homes.hero--has-routes) {
			--hero-home-column: calc(var(--hero-edge) + min(26.5rem, 34cqi));
		}
		.hero__inner:where(.hero--layout-homes.hero--has-routes *) {
			grid-template-columns: var(--hero-home-column) minmax(0, 1fr);
			grid-template-rows: minmax(44.75rem, auto);
		}
		.hero__panel:where(.hero--layout-homes.hero--has-routes *):where(:nth-child(n)) {
			align-content: start;
			gap: 0;
			padding-block: var(--so-space-xl) var(--so-space-lg);
			padding-inline-end: var(--so-space-lg);
		}
		:where(.hero--layout-homes.hero--has-routes) .hero__heading:where(:nth-child(n)) {
			font-size: min(var(--hero-display), 4.5cqi);
		}
		:where(.hero--layout-homes) .hero__routes {
			padding-block: 0 var(--so-space-lg);
			padding-inline: var(--hero-edge) var(--so-space-lg);
		}
		.hero__route:where(.hero--layout-homes *):where(:first-child) {
			position: absolute;
			inset-block-end: 0;
			inset-inline-start: calc(var(--hero-home-column) + var(--so-space-3xl));
			min-width: 24rem;
			max-width: 60%;
			padding: var(--so-space-lg);
		}
		/* Each home in the index is its name over its price, both in the display face: they are what the window is for. */
		.hero__route:where(.hero--layout-homes *):where(:not(:first-child):not(:has(> .hero__route-media))) {
			grid-template-columns: minmax(0, 1fr);
			row-gap: 2px;
		}
		.hero__route-label:where(.hero--layout-homes *) {
			font-size: calc(var(--so-text-h3-size) * 1.2);
		}
		.hero__route-text:where(.hero--layout-homes .hero__route:not(:first-child) *) {
			font-family: var(--so-text-h3-family);
			font-size: calc(var(--so-text-h3-size) * 0.9);
			line-height: var(--so-text-h3-line-height);
			font-weight: var(--so-text-h3-weight);
			text-align: start;
		}
		.hero__route-label:where(.hero--layout-homes .hero__route:first-child *) {
			font-size: calc(var(--so-text-h2-size) * 1.1);
		}

		/* Sheet: a drawing sheet. The particulars are a ruled ledger down the start of the picture, and the title is the
		   block across the sheet's foot. */
		.hero__inner:where(.hero--layout-sheet *) {
			grid-template-columns: minmax(calc(var(--hero-edge) + 26rem), 1fr) minmax(0, 2fr);
			grid-template-rows: minmax(29rem, auto) auto auto;
		}
		.hero__body:where(.hero--layout-sheet *) {
			display: contents;
		}
		:where(.hero--layout-sheet) .hero__media {
			grid-column: 2;
			grid-row: 1;
			z-index: 2;
		}
		:where(.hero--layout-sheet) .hero__panel:where(:nth-child(n)) {
			grid-column: 1 / -1;
			grid-row: 1 / span 2;
			grid-template-columns: subgrid;
			grid-template-rows: subgrid;
			gap: 0;
			padding: 0;
		}
		.hero__title:where(:where(.hero--layout-sheet) .hero__panel > *) {
			grid-column: 1 / -1;
			grid-row: 2;
			margin: 0;
			padding: var(--so-space-xl) var(--hero-edge);
			border-block-start: 1px solid var(--hero-line);
		}
		:where(.hero--layout-sheet) .hero__title::before {
			content: none;
		}
		:where(.hero--layout-sheet) .hero__eyebrow {
			max-width: none;
		}
		.hero__details:where(:where(.hero--layout-sheet) .hero__panel > *) {
			grid-column: 1;
			grid-row: 1;
			display: flex;
			flex-direction: column;
			gap: var(--so-space-md);
			padding-block: var(--so-space-xl) var(--so-space-lg);
			padding-inline: var(--hero-edge) var(--so-space-lg);
		}
		:is(.hero__lead, .hero__actions, .hero__note):where(:where(.hero--layout-sheet) .hero__panel *) {
			padding: 0;
		}
		:where(.hero--layout-sheet) .hero__actions {
			margin-block-start: auto;
		}
		.hero__facts:where(:where(.hero--layout-sheet) .hero__panel *) {
			grid-template-columns: minmax(0, 1fr);
			grid-auto-flow: row;
			margin: 0;
			border-block: 0;
		}
		:where(.hero--layout-sheet) .hero__fact,
		:where(.hero--layout-sheet) .hero__fact:where(:nth-child(n)) {
			grid-template-columns: 6.5rem minmax(0, 1fr);
			align-items: baseline;
			gap: var(--so-space-xs);
			padding: var(--so-space-md) 0;
			border-inline-start: 0;
			border-block-start: 1px solid var(--hero-line);
		}
		:where(.hero--layout-sheet) .hero__routes {
			grid-column: 1 / -1;
			grid-row: 3;
		}

		/* Let a taller crop grow the row. A wider one still fills the
		   height set by the words. Changing a focal point or adding a
		   hover scale should never change the shape of the opening. */
		.hero__media--fill {
			display: grid;
			grid-template-columns: minmax(0, 1fr);
		}
		.hero__crop:where(.hero__media--fill > *),
		.hero__crop:where(.hero--layout-index.hero--has-routes:not(.hero--no-image) *) {
			min-inline-size: 0;
			container-type: inline-size;
		}
		:where(.hero__media--fill .hero__crop) :global(.hero__image),
		.hero__art:where(.hero__media--fill .hero__crop > *) {
			max-height: none;
			block-size: auto;
			aspect-ratio: 4 / 1;
			min-block-size: 100%;
		}

		@supports (aspect-ratio: calc(1px / 1px)) {
			:where(.hero--layout-index.hero--has-routes .hero__crop) :global(.hero__image) {
				aspect-ratio: max(calc(var(--hero-ratio)), calc(100cqi / 46rem));
			}

			/* The wide crops keep their ceiling as part of their stock aspect ratio. */
			.hero__crop:where(.hero__media:not(.hero__media--fill, .hero__media--second) > *):where(:not(.hero--layout-index.hero--has-routes *)) {
				container-type: inline-size;
			}
			:where(.hero__media:not(.hero__media--fill, .hero__media--second) .hero__crop):where(:not(.hero--layout-index.hero--has-routes *)) :global(.hero__image) {
				max-block-size: none;
				aspect-ratio: max(calc(var(--hero-ratio)), calc(100cqi / 42rem));
			}
		}
	}

	/* A taller crop keeps the subject and its foreground together, including
	   on a sheet whose text would otherwise call for a very low strip. */
	@media (min-width: 600px) {
		.hero:where(.hero--shape-landscape),
		.hero__media:where(.hero--shape-landscape.hero--layout-index:not(.hero--map) *) {
			--hero-ratio: 3 / 2;
		}
	}
	@media (min-width: 1024px) {
		:where(.hero--shape-landscape .hero__media--fill .hero__crop) :global(.hero__image) {
			aspect-ratio: 3 / 2;
		}
		@supports (aspect-ratio: calc(1px / 1px)) {
			:where(.hero--shape-landscape .hero__media--fill .hero__crop) :global(.hero__image) {
				aspect-ratio: max(3 / 2, calc(100cqi / 40rem));
			}
		}
	}

	/* A map cannot take a tablet's panoramic crop. Leave all four edges clear
	   when requested or when the map did not come with a corner for a title. */
	.hero:where(.hero--map) {
		--hero-ratio: 7 / 5;
	}
	.hero__panel:where(.hero--whole-map *) {
		--hero-lift: 0px;
	}
	:where(.hero--whole-map .hero__media) :global(.hero__image) {
		object-fit: contain;
		object-position: center;
		max-block-size: none;
	}
</style>
