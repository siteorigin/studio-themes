<script>
	import { has } from '../runtime/util.js';
	import SoAction from '../runtime/Action.svelte';
	import SoImage from '../runtime/Image.svelte';
	import SoLink from '../runtime/Link.svelte';
	import SoRichText from '../runtime/RichText.svelte';

	let {
		heading = 'Headland Walk',
		headingLevel = 'h1',
		lead = 'A day on the clifftop path between two bays, with a guide who knows the geology and the birds.',
		image = { src: null, alt: '' },
		imageCaption = '',
		length = '',
		pace = '',
		jumpLabel = '',
		map = { src: null, alt: '' },
		openMap = true,
		showBrief = true,
		customLine = false,
		lineColour = 'var(--so-color-brand)',
		variant_layout = 'line',
		itinerary,
		timing = '',
		facts,
		status = '',
		statusKind = 'auto',
		price = '',
		priceNote = '',
		actionLabel = '',
		actionLink = null,
		actionAbout = '',
		secondaryLabel = '',
		secondaryLink = null,
		note = '',
		images = [],
		items = [],
		body = [],
		openPhotos = true,
		fitPhotos = false,
		variant_tone = 'default',
		so_text,
		so_editing,
		so_eager = false,
		so_o,
		so_oi,
		so_id,
		class: className = ''
	} = $props();

	const uid = $props.id();
	const level = $derived(has(heading) ? `h${Math.min(6, Number(headingLevel.slice(1)) + 1)}` : headingLevel);
	const long = $derived((heading ?? '').length > 22);
	const pictures = $derived((images ?? []).filter((item) => has(item.image)));
	const cover = $derived(has(image) ? image : pictures[0]?.image);
	const details = $derived(has(image) ? pictures : pictures.slice(1));
	const groupOf = (item) => item.group?.trim() || '';
	const groups = $derived([...new Set((items ?? []).filter((item) => has(item.title)).map(groupOf))]);
	const factList = $derived((facts ?? []).filter((fact) => has(fact.label) && has(fact.value)));
	const primary = $derived(has(actionLabel) && (has(actionLink) || so_editing));
	const secondary = $derived(has(secondaryLabel) && (has(secondaryLink) || so_editing));
	const action = $derived(primary || secondary);
	const CLOSED = /^(?:(?:sold|withdrawn|fully booked|unavailable|not available|no availability)\b|let$)/i;
	const PENDING = /^(?:(?:under offer|sold subject to contract|sold stc|sstc|let agreed)\b|(?:reserved|pending)$)/i;
	const OPEN = /^(available|for sale|to let)$/i;
	const availability = $derived.by(() => {
		if (['open', 'pending', 'closed', 'stage'].includes(statusKind)) return statusKind;
		const words = String(status ?? '').trim();
		return PENDING.test(words) ? 'pending' : CLOSED.test(words) ? 'closed' : OPEN.test(words) ? 'open' : 'stage';
	});
	const offer = $derived(has(status) || has(price) || action);
	const summary = $derived(factList.length || offer);
	const stops = $derived((itinerary ?? []).filter((step) => has(step.title)));
	// Once one stop has the map's number, a stop without one is a plain mark: its place could be another stop's number.
	const mapped = $derived(stops.some((step) => has(step.mapNumber)));
	// Always keep a supplied map. The numbered layout can also stand on its own without a map.
	const numbered = $derived(has(map) || (variant_layout === 'numbered' && stops.length > 0));
	const brief = $derived(showBrief && (has(length) || has(pace) || (has(map) && has(price))));
	const credited = $derived(has(image) ? has(imageCaption) : has(pictures[0]?.caption));
	const intro = $derived(has(heading) || has(lead) || brief || credited);
	const galleryStart = $derived(groups.length ? 1 : 0);
	const clock = /^[\p{N}:.,\s–—-]+$/u;

	// Four stops fit across the sheet. Share a short final row with the one above
	// (five becomes three and two). Each turn reverses the columns, never the list.
	const positions = $derived.by(() => {
		const result = [];
		let remaining = stops.length;
		for (let row = 0; remaining; row++) {
			const count = remaining === 5 ? 3 : Math.min(4, remaining);
			const back = row % 2 === 1;
			const span = 12 / count;
			for (let i = 0; i < count; i++) {
				const column = back ? count - 1 - i : i;
				result.push({
					row: 1 + row * 3, column: 1 + column * span, span, back,
					above: i % 2 === 1 && !(row && count === 2),
					enter: i === 0, leave: i === count - 1
				});
			}
			remaining -= count;
		}
		return result;
	});

	// Each piece meets its neighbours with a level tangent. The square sits
	// directly on the join between the incoming stroke and the next bend.
	const bends = [
		'C44 50 46 5 65 14 S85 50 100 50',
		'C36 50 52 94 72 82 S86 50 100 50',
		'C34 50 38 69 51 60 S67 13 81 25 Q92 50 100 50',
		'C48 50 47 16 66 29 S88 50 100 50'
	];
	const across = (p, index) => {
		const start = p.enter ? 'M0 0 C0 38 7 50 18 50' : 'M0 50 Q9 50 18 50';
		if (index === stops.length - 1) return start;
		return start + (p.leave ? 'C48 50 51 8 73 24 S100 53 100 100' : bends[index % bends.length]);
	};
	const down = [
		'M50 0 C50 34 8 32 10 60 S50 83 50 100',
		'M50 0 C50 18 73 27 60 43 S4 62 10 77 S50 86 50 100',
		'M50 0 C50 23 95 25 92 50 S50 74 50 100',
		'M50 0 C50 22 3 44 14 65 S50 74 50 100'
	];

	// The primary button's link, carrying what it asks about and its own words to the page it opens, whose contact form
	// can start with them (?waypost-about=…&waypost-ask=…). Only to a page of this site: never a file or another site.
	function carrying(link, about, words) {
		const href = typeof link?.href === 'string' ? link.href : '';
		if (typeof about !== 'string' || !about.trim() || !href.startsWith('/') || href.startsWith('//') || link.download) return link;
		const carried = new URLSearchParams({ 'waypost-about': about.trim() });
		if (typeof words === 'string' && words.trim()) carried.set('waypost-ask', words.trim());
		// After the link's own query as it is written, less any answers it already carried, and before its place on the page.
		const at = href.includes('#') ? href.indexOf('#') : href.length;
		const [path, query = ''] = href.slice(0, at).split(/\?(.*)/s);
		const kept = query.split('&').filter((pair) => pair && !/^waypost-(?:about|ask)(?:=|$)/.test(pair));
		return { ...link, href: path + '?' + [...kept, String(carried)].join('&') + href.slice(at) };
	}
	const carried = $derived(carrying(actionLink, actionAbout, actionLabel));
</script>

{#snippet stroke(kind, d)}
	<svg class={['route__stroke', `route__stroke--${kind}`]} viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" focusable="false">
		<path {d} fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" vector-effect="non-scaling-stroke" />
	</svg>
{/snippet}

{#snippet photographs(from, to)}
	{#each images ?? [] as item (item.id)}
		{@const position = details.indexOf(item)}
		{#if position >= from && position < to}
			<SoAction mode={openPhotos ? 'image' : 'none'} image={item.image} group={[uid, 'photos']}>
				<figure class="route__figure">
					<div class="route__frame">
						<SoImage image={item.image} sizes="auto, 100vw" class={['route__photo', so_o?.photo]} />
					</div>
					{#if has(item.caption)}<figcaption class={['route__caption', so_o?.caption]} data-so-text={so_text?.('images.caption', item.id)}>{item.caption}</figcaption>{/if}
				</figure>
			</SoAction>
		{/if}
	{/each}
{/snippet}

{#if intro || has(cover) || numbered || stops.length || summary || groups.length || has(body) || so_editing}
	<section class={['route', 'so-section', `route--tone-${variant_tone}`, fitPhotos && 'route--fit', variant_layout === 'numbered' && 'route--numbered', so_o?.root, className]} id={so_id}>
		{#if intro || has(cover) || numbered || stops.length}
			<div
				class={['route__field', long && 'route__field--long', !has(cover) && 'route__field--bare', (stops.length || numbered) && 'route__field--path', numbered && 'route__field--mapped', so_o?.field]}
				style:--route-line={customLine ? lineColour : undefined}
			>
				<div class="route__opening">
					{#if has(cover)}
						<div class={['route__view', so_o?.coverFrame]}>
							<SoImage image={cover} eager={so_eager} sizes={long ? '100vw' : '(min-width: 1024px) 66vw, 100vw'} class={['route__image', so_o?.image]} />
						</div>
					{/if}
					{#if intro}
						<div class={['route__intro', so_o?.intro]}>
							{#if has(heading)}<svelte:element this={headingLevel} class={['route__heading', so_o?.heading]} data-so-text={so_text?.('heading')}>{heading}</svelte:element>{/if}
							{#if has(lead)}<div class="route__lead-cell"><p class={['route__lead', so_o?.lead]} data-so-text={so_text?.('lead')}>{lead}</p></div>{/if}
							{#if brief}
								<p class={['route__brief', so_o?.brief]}>
									{#if has(length)}<span data-so-text={so_text?.('length')}>{length}</span>{/if}
									{#if has(pace)}<span data-so-text={so_text?.('pace')}>{pace}</span>{/if}
									{#if has(price)}<strong class="route__from" data-so-text={so_text?.('price')}>{price}</strong>{/if}
								</p>
							{/if}
							{#if stops.length && summary && has(jumpLabel)}
								<SoLink link={{ href: `#${uid}-facts` }} appearance="plain" class="route__jump" data-so-text={so_text?.('jumpLabel')}>{jumpLabel}<span aria-hidden="true">↓</span></SoLink>
							{/if}
							{#if credited}
								{#if has(image)}
									<p class={['route__credit', so_o?.credit]} data-so-text={so_text?.('imageCaption')}>{imageCaption}</p>
								{:else}
									<p class={['route__credit', so_o?.caption]} data-so-text={so_text?.('images.caption', pictures[0].id)}>{pictures[0].caption}</p>
								{/if}
							{/if}
							{#if stops.length && !numbered && (!long || !has(cover))}
								{#if has(cover)}{@render stroke('exit', 'M0 0 C0 65 100 12 100 100')}{/if}
								{@render stroke('side', 'M50 0 C50 24 98 28 72 54 S50 84 50 100')}
							{/if}
						</div>
					{/if}
				</div>
				{#if numbered}
					<div class={['route__day', stops.length > 5 && variant_layout === 'line' && 'route__day--long', so_o?.day]}>
						{#if has(map)}
							<div class="route__map">
								<SoAction mode={openMap ? 'image' : 'none'} image={map} group={[uid, 'photos']}>
									<SoImage image={map} eager={!has(cover) && so_eager} sizes={variant_layout === 'line' && stops.length ? '(min-width: 1024px) 66vw, 100vw' : '100vw'} class={['route__sheet', so_o?.map]} />
								</SoAction>
							</div>
						{/if}
						{#if stops.length}
							<div class="route__course">
								<ol class={['route__stops', so_o?.stops]} role="list">
									{#each itinerary as step (step.id)}
										{#if stops.includes(step)}
											<li class="route__call">
												<span data-so-text={has(step.mapNumber) ? so_text?.('itinerary.mapNumber', step.id) : undefined} class={['route__number', so_o?.number, so_oi?.[step.id]?.number]}>{has(step.mapNumber) ? step.mapNumber : mapped ? '' : stops.indexOf(step) + 1}</span>
												<div class={['route__words', so_o?.words, so_oi?.[step.id]?.words]}>
													{#if has(step.time)}
														<p data-so-text={so_text?.('itinerary.time', step.id)} class={['route__time', so_o?.time, so_oi?.[step.id]?.time]}>
															{#if clock.test(step.time)}<bdo dir="ltr">{step.time}</bdo>{:else}{step.time}{/if}
														</p>
													{/if}
													<svelte:element this={level} data-so-text={so_text?.('itinerary.title', step.id)} class={['route__title', so_o?.title, so_oi?.[step.id]?.title]}>{step.title}</svelte:element>
													{#if has(step.place)}<p class={['route__place', so_o?.place, so_oi?.[step.id]?.place]} data-so-text={so_text?.('itinerary.place', step.id)}>{step.place}</p>{/if}
													{#if has(step.text)}<p class={['route__text', so_o?.text, so_oi?.[step.id]?.text]} data-so-text={so_text?.('itinerary.text', step.id)}>{step.text}</p>{/if}
												</div>
											</li>
										{/if}
									{/each}
								</ol>
								{#if has(timing)}<p class={['route__timing', so_o?.timing]} data-so-text={so_text?.('timing')}>{timing}</p>{/if}
							</div>
						{/if}
					</div>
				{:else if stops.length}
					<div class="route__approach" style:--route-span={positions[0].span}>
						{@render stroke('approach', 'M100 0 C100 65 78 24 61 52 S35 82 24 70 S0 59 0 100')}
					</div>
					<ol class="route__list" role="list">
						{#each itinerary as step (step.id)}
							{@const i = stops.indexOf(step)}
							{#if i >= 0}
								{@const p = positions[i]}
								<li
									class={['route__stop', p.back && 'route__stop--back', p.above && 'route__stop--above']}
									style:--route-row={p.row}
									style:--route-column={p.column}
									style:--route-span={p.span}
								>
									{#if p.enter}
										{@render stroke('enter', i === 0 ? 'M50 0 C50 29 23 39 13 58 S0 79 0 100' : 'M0 0 C0 36 70 55 70 100')}
									{/if}
									<div class="route__track">
										{@render stroke('across', across(p, i))}
										{#if i < stops.length - 1}{@render stroke('down', down[i % down.length])}{/if}
										<span class="route__mark" aria-hidden="true"></span>
									</div>
									{#if p.leave && i < stops.length - 1}
										{@render stroke('leave', 'M0 0 C0 36 70 50 70 100')}
									{/if}
									<div class={['route__words', so_o?.words, so_oi?.[step.id]?.words]}>
										{#if has(step.time)}
											<p data-so-text={so_text?.('itinerary.time', step.id)} class={['route__time', so_o?.time, so_oi?.[step.id]?.time]}>
												{#if clock.test(step.time)}<bdo dir="ltr">{step.time}</bdo>{:else}{step.time}{/if}
											</p>
										{/if}
										<svelte:element this={level} data-so-text={so_text?.('itinerary.title', step.id)} class={['route__title', so_o?.title, so_oi?.[step.id]?.title]}>{step.title}</svelte:element>
										{#if has(step.place)}<p class={['route__place', so_o?.place, so_oi?.[step.id]?.place]} data-so-text={so_text?.('itinerary.place', step.id)}>{step.place}</p>{/if}
										{#if has(step.text)}<p class={['route__text', so_o?.text, so_oi?.[step.id]?.text]} data-so-text={so_text?.('itinerary.text', step.id)}>{step.text}</p>{/if}
									</div>
								</li>
							{/if}
						{/each}
					</ol>
					{#if has(timing)}<p class={['route__timing', so_o?.timing]} data-so-text={so_text?.('timing')}>{timing}</p>{/if}
				{/if}
			</div>
		{/if}

		{#if summary}
			<div class={['route__summary', so_o?.summary]} id={`${uid}-facts`} tabindex="-1">
				{#if factList.length}
					{@const first = factList[0]}
					<dl class="route__pace">
						<dt class={['route__label', so_o?.paceLabel]} data-so-text={so_text?.('facts.label', first.id)}>{first.label}</dt>
						<dd class={['route__value', so_o?.pace]} data-so-text={so_text?.('facts.value', first.id)}>{first.value}</dd>
					</dl>
					{#if factList.length > 1}
						<dl class={['route__facts', so_o?.facts]}>
							{#each facts as fact (fact.id)}
								{#if fact !== first && factList.includes(fact)}
									<div class="route__fact">
										<dt class={['route__label', so_o?.label, so_oi?.[fact.id]?.label]} data-so-text={so_text?.('facts.label', fact.id)}>{fact.label}</dt>
										<dd class={['route__value', so_o?.value, so_oi?.[fact.id]?.value]} data-so-text={so_text?.('facts.value', fact.id)}>{fact.value}</dd>
									</div>
								{/if}
							{/each}
						</dl>
					{/if}
				{/if}
				{#if offer}
					<div class={['route__offer', so_o?.offer]}>
						{#if has(status)}<p class={['route__status', `route__status--${availability}`, so_o?.status]} data-so-text={so_text?.('status')}>{status}</p>{/if}
						{#if has(price)}
							<p class="route__rate">
								<span class={['route__price', so_o?.price]} data-so-text={so_text?.('price')}>{price}</span>
								{#if has(priceNote)}<span class={['route__basis', so_o?.priceNote]} data-so-text={so_text?.('priceNote')}>{priceNote}</span>{/if}
							</p>
						{/if}
						{#if action}
							<div class="route__actions">
								{#if primary}
									<SoLink link={carried} appearance="primary" class={['route__action', so_o?.action]} data-so-text={so_text?.('actionLabel')}>{actionLabel}</SoLink>
								{/if}
								{#if secondary}
									<SoLink link={secondaryLink} appearance={primary ? 'secondary' : 'primary'} class={['route__action', so_o?.secondaryAction]} data-so-text={so_text?.('secondaryLabel')}>{secondaryLabel}</SoLink>
								{/if}
							</div>
							{#if has(note)}<p class={['route__note', so_o?.note]} data-so-text={so_text?.('note')}>{note}</p>{/if}
						{/if}
					</div>
				{/if}
			</div>
		{/if}

		{#if groups.length || details.length || has(body)}
			<div class="route__more">
				{#if groups.length}
					<div class="route__packing">
						{#if details.length}<div class="route__kit">{@render photographs(0, 1)}</div>{/if}
						{#each groups as name (name)}
							<div class="route__group">
								{#if name}<svelte:element this={level} class={['route__name', so_o?.group]}>{name}</svelte:element>{/if}
								<ul class={['route__items', so_o?.list]} role="list">
									{#each items as item (item.id)}
										{#if has(item.title) && groupOf(item) === name}
											<li>
												<p class={['route__item', so_o?.itemTitle]} data-so-text={so_text?.('items.title', item.id)}>{item.title}</p>
												{#if has(item.description)}<p class={['route__detail', so_o?.description]} data-so-text={so_text?.('items.description', item.id)}>{item.description}</p>{/if}
											</li>
										{/if}
									{/each}
								</ul>
							</div>
						{/each}
					</div>
				{/if}
				{#if has(body)}<div class="route__body-cell"><SoRichText value={body} class={['route__body', so_o?.body]} data-so-text={so_text?.('body')} /></div>{/if}
				{#if details.length > galleryStart}
					<div class={['route__gallery', details.length === galleryStart + 1 && 'route__wide', so_o?.gallery]}>
						{@render photographs(galleryStart, details.length)}
					</div>
				{/if}
			</div>
		{/if}
	</section>
{:else if so_id}
	<span id={so_id}></span>
{/if}

<style>
	.route {
		--route-edge: max(var(--so-container-gutter), (100% - var(--so-container-content)) / 2);
		--route-rail: var(--so-space-2xl);
		align-content: center;
		background: var(--so-color-background);
		color: var(--so-color-text);
		overflow-wrap: anywhere;
		padding-block-end: var(--so-space-2xl);
		font-family: var(--so-text-body-family);
		font-size: var(--so-text-body-size);
		font-weight: var(--so-text-body-weight);
		line-height: var(--so-text-body-line-height);
		letter-spacing: var(--so-text-body-tracking);
	}
	.route:where(.route--tone-muted) {
		background: var(--so-color-surface-alt);
	}
	.route:where(.route--tone-inverse) {
		background: var(--so-color-inverse);
		color: var(--so-color-on-inverse);
		--route-muted: var(--so-color-on-inverse);
		--route-strong: var(--so-color-accent);
	}
	.route__field {
		--route-cover-width: 65;
		background: var(--so-color-intro, var(--so-color-surface-alt));
		color: var(--so-color-intro-text, var(--so-color-text));
		padding-block-end: var(--so-space-2xl);
	}
	:where(.route--tone-inverse) .route__field {
		background: var(--so-color-inverse);
		color: var(--so-color-on-inverse);
	}
	.route__opening {
		display: flex;
		flex-direction: column;
	}
	.route__field:where(:not(.route__field--path)) {
		padding-block-end: 0;
	}
	.route__view {
		position: relative;
		inline-size: 100%;
		aspect-ratio: 1.56;
	}
	:where(.route__view) :global(.route__image) {
		position: absolute;
		inset: 0;
		display: block;
		inline-size: 100%;
		block-size: 100%;
		object-fit: cover;
	}
	.route__intro {
		container-type: inline-size;
		display: grid;
		position: relative;
		align-content: center;
		justify-items: start;
		gap: var(--so-space-md);
		padding-block: var(--so-space-2xl);
		padding-inline: var(--route-edge);
	}
	.route__intro:where(:has(.route__stroke)) {
		padding-inline-end: calc(var(--route-edge) + var(--route-rail));
		padding-block-end: 0;
	}
	.route__heading {
		font-family: var(--so-text-display-family);
		font-size: min(var(--so-text-display-size), max(var(--so-text-h2-size), 21cqi));
		font-weight: var(--so-text-display-weight);
		line-height: var(--so-text-display-line-height);
		letter-spacing: var(--so-text-display-tracking);
		text-wrap: balance;
	}
	.route__lead,
	.route__time,
	:where(.route__more) :global(.route__body) {
		max-inline-size: 30em;
		font-family: var(--so-text-lead-family);
		font-size: var(--so-text-lead-size);
		font-weight: var(--so-text-lead-weight);
		line-height: var(--so-text-lead-line-height);
		letter-spacing: var(--so-text-lead-tracking);
		text-wrap: pretty;
	}
	:where(.route__intro) :global(.route__jump) {
		display: inline-block;
		align-content: center;
		min-block-size: 44px;
		padding-inline-end: calc(var(--so-space-xs) + 1em);
		color: inherit;
		font-size: var(--so-text-small-size);
		font-weight: var(--so-text-button-weight);
		text-decoration: underline;
		text-underline-offset: 0.25em;
		outline-color: currentColor;
	}
	/* The arrow is a box of its own, so the underline stays on the words. It counts no width, so it keeps to the last
	   word's line, and draws in the room the link keeps at its end. */
	:where(.route__intro) :global(.route__jump > span) {
		display: inline-block;
		contain: inline-size;
		white-space: nowrap;
		text-indent: var(--so-space-xs);
	}
	@media (hover: hover) {
		:where(.route__intro) :global(.route__jump:where(:hover)) {
			text-decoration-thickness: 2px;
		}
	}

	/* On a phone the first bend turns round the name. All the stops use the
	   same reading edge and the same join, half a rail from the margin. */
	.route__stroke {
		color: var(--route-line, currentColor);
		display: block;
		position: absolute;
		inline-size: 100%;
		block-size: 100%;
		overflow: visible;
		transform-origin: center;
		pointer-events: none;
	}
	.route__stroke:where(:dir(rtl)) {
		transform: scaleX(-1);
	}
	/* What settles most people, before the day itself: how long, how hard and how much. */
	.route__brief {
		display: flex;
		flex-wrap: wrap;
		gap: var(--so-space-xs) var(--so-space-lg);
	}
	.route__from {
		font-weight: var(--so-text-button-weight);
	}
	.route__intro:where(.route__field--mapped *) {
		padding-block: var(--so-space-xl) var(--so-space-lg);
	}
	/* The route itself, and under the same numbers what happens at each place along it. */
	.route__day {
		--route-map-share: 7;
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: var(--so-space-xl);
	}
	.route__map {
		min-inline-size: 0;
	}
	:where(.route__map) :global(.route__sheet) {
		display: block;
		inline-size: 100%;
		aspect-ratio: auto 5 / 4;
		max-block-size: 52rem;
		object-fit: contain;
		object-position: center top;
	}
	.route__course {
		min-inline-size: 0;
		padding-inline: var(--route-edge);
	}
	.route__stops {
		display: grid;
		row-gap: var(--so-space-xl);
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.route__call {
		display: grid;
		grid-template-columns: auto minmax(0, 1fr);
		column-gap: var(--so-space-md);
		align-items: start;
	}
	.route__number {
		display: grid;
		place-items: center;
		min-inline-size: 1.9em;
		block-size: 1.9em;
		border-radius: 1em;
		background: var(--so-color-intro-text, var(--so-color-text));
		color: var(--so-color-intro, var(--so-color-surface-alt));
		font-weight: var(--so-text-button-weight);
		line-height: 1;
		font-variant-numeric: lining-nums tabular-nums;
	}
	:where(.route--tone-inverse) .route__number {
		background: var(--so-color-on-inverse);
		color: var(--so-color-inverse);
	}
	.route__stroke--exit {
		inset-block-start: 0;
		inset-inline: 56% calc(var(--route-edge) + var(--route-rail) / 2);
		inline-size: calc(44% - var(--route-edge) - var(--route-rail) / 2);
		block-size: var(--so-space-2xl);
	}
	.route__stroke--side {
		inset-block-start: var(--so-space-2xl);
		inset-inline-end: var(--route-edge);
		inline-size: var(--route-rail);
		block-size: calc(100% - var(--so-space-2xl));
	}
	.route__approach {
		position: relative;
		block-size: var(--so-space-3xl);
		margin-inline: calc(var(--route-edge) + var(--route-rail) / 2);
	}
	:where(.route__field--long:not(.route__field--bare)) .route__opening {
		flex-direction: column-reverse;
	}
	:where(.route__field--long:not(.route__field--bare), .route__field:not(:has(.route__intro))) .route__approach {
		margin-inline-end: 44%;
	}
	.route__list {
		list-style: none;
		margin: 0;
		padding: 0;
		margin-inline: var(--route-edge);
	}
	.route__stop {
		position: relative;
		display: grid;
		grid-template-columns: var(--route-rail) minmax(0, 1fr);
	}
	.route__track {
		position: relative;
		inset-block-start: calc(var(--so-text-lead-size) * var(--so-text-lead-line-height) / 2);
	}
	:where(.route__stop:first-child) .route__track::before {
		content: "";
		position: absolute;
		inset-inline-start: calc(50% - 1.5px);
		inset-block-end: 100%;
		inline-size: 3px;
		block-size: calc(var(--so-text-lead-size) * var(--so-text-lead-line-height) / 2);
		background: var(--route-line, currentColor);
	}
	.route__stroke--across,
	.route__stroke--enter,
	.route__stroke--leave {
		display: none;
	}
	.route__mark {
		position: absolute;
		inset-inline-start: calc(50% - 0.4em);
		inset-block-start: -0.4em;
		inline-size: 0.8em;
		block-size: 0.8em;
		background: currentColor;
	}
	.route__words {
		min-inline-size: 0;
		max-inline-size: 32em;
		padding-inline-start: var(--so-space-xs);
		padding-block-end: var(--so-space-2xl);
	}
	:where(.route__stop:last-child) .route__words {
		padding-block-end: 0;
	}
	.route__time,
	.route__price {
		font-variant-numeric: lining-nums tabular-nums;
	}
	.route__time {
		display: inline;
		margin-inline-end: var(--so-space-md);
	}
	.route__title:where(:has(+ .route__place)) {
		display: inline;
		font-family: var(--so-text-small-family);
		font-size: var(--so-text-small-size);
		font-weight: var(--so-text-button-weight);
		line-height: var(--so-text-small-line-height);
		letter-spacing: var(--so-text-small-tracking);
	}
	.route__title:where(:not(:has(+ .route__place))),
	.route__place,
	.route__name,
	.route__price {
		font-family: var(--so-text-h3-family);
		font-size: var(--so-text-h3-size);
		font-weight: var(--so-text-h3-weight);
		line-height: var(--so-text-h3-line-height);
		letter-spacing: var(--so-text-h3-tracking);
		text-wrap: balance;
	}
	.route__timing,
	.route__credit,
	.route__label,
	.route__note,
	.route__basis,
	.route__caption,
	.route__detail {
		font-family: var(--so-text-small-family);
		font-size: var(--so-text-small-size);
		font-weight: var(--so-text-small-weight);
		line-height: var(--so-text-small-line-height);
		letter-spacing: var(--so-text-small-tracking);
	}
	.route__title:where(:not(:has(+ .route__place))),
	.route__place,
	.route__text,
	.route__caption {
		margin-block-start: var(--so-space-xs);
	}
	.route__timing {
		max-inline-size: 34em;
		margin-block-start: var(--so-space-lg);
		margin-inline: calc(var(--route-edge) + var(--route-rail) + var(--so-space-xs)) var(--route-edge);
	}

	/* Each stop spans the three shared tracks of its row. Copy grows above or
	   below the stroke. Outside turns span the copy tracks in the page margin. */
	@media (min-width: 1024px) {
		.route__field {
			--route-view: min(
				calc(var(--route-cover-width) * 1% - var(--route-edge) * 0.3),
				max(28%, calc(100% - var(--route-edge) - var(--so-space-xl) - 19rem))
			);
		}
		.route__field:where(.route__field--long:not(.route__field--bare), :not(:has(.route__intro))) {
			--route-view: 100%;
		}
		.route__opening:where(:not(.route__field--long *)) {
			flex-direction: row-reverse;
		}
		.route__view {
			inline-size: var(--route-view);
			aspect-ratio: auto;
			min-block-size: min(38vw, 36rem);
			flex: none;
		}
		.route__intro,
		.route__intro:where(:has(.route__stroke)) {
			flex: auto;
			min-inline-size: 0;
			padding-block: var(--so-space-2xl);
			padding-inline: var(--route-edge) var(--so-space-xl);
			gap: var(--so-space-lg);
		}
		.route__intro:where(:only-child:has(.route__stroke)) {
			padding-inline-end: calc(var(--route-view) * 0.44 + var(--route-rail));
		}
		.route__stroke--exit,
		.route__stroke--side,
		.route__stroke--down,
		:where(.route__stop:first-child) .route__track::before {
			display: none;
		}
		:where(.route__field--bare) .route__stroke--side {
			display: block;
			inset-inline-end: calc(var(--route-view) * 0.44 - var(--route-rail) / 2);
		}
		.route__approach {
			margin-inline-start: calc(var(--route-edge) + (100% - 2 * var(--route-edge)) * var(--route-span) / 24);
			margin-inline-end: calc(var(--route-view) * 0.44);
		}
		.route__list {
			display: grid;
			grid-template-columns: repeat(12, minmax(0, 1fr));
			grid-auto-rows: minmax(var(--so-space-2xl), auto) var(--so-space-3xl) auto;
		}
		.route__stop {
			grid-column: var(--route-column) / span var(--route-span);
			grid-row: var(--route-row) / span 3;
			grid-template-columns: minmax(0, 1fr);
			grid-template-rows: subgrid;
		}
		.route__track {
			grid-row: 2;
			inset-block-start: 0;
		}
		.route__stroke--across {
			display: block;
		}
		.route__mark {
			inset-inline-start: calc(18% - 0.4em);
			inset-block-start: calc(50% - 0.4em);
		}
		:where(.route__stop--back) .route__track {
			transform: scaleX(-1);
		}
		.route__stroke--enter,
		.route__stroke--leave {
			display: block;
			grid-column: 1 / 2;
			inline-size: min(var(--so-space-lg), 3vw);
			inset-inline-start: 100%;
			inset-block-start: 0;
		}
		/* Absolutely placed, so the end line is named: left out, it would mean the foot of the whole stop. */
		.route__stroke--enter {
			grid-row: 1 / 2;
			scale: 1 -1;
		}
		.route__stroke--leave {
			grid-row: 3 / 4;
		}
		:where(.route__stop--back) .route__stroke--leave,
		:where(.route__stop:not(.route__stop--back, :first-child)) .route__stroke--enter {
			inset-inline-start: auto;
			inset-inline-end: 100%;
			scale: -1 1;
		}
		:where(.route__stop:not(.route__stop--back, :first-child)) .route__stroke--enter {
			scale: -1 -1;
		}
		:where(.route__stop:first-child) .route__stroke--enter {
			inset-inline-start: 0;
			inline-size: 100%;
			scale: none;
		}
		.route__words,
		:where(.route__stop:last-child) .route__words {
			grid-row: 3;
			align-self: start;
			padding-inline: var(--so-space-md);
			padding-block: var(--so-space-xs) var(--so-space-xl);
		}
		:where(.route__stop--above) .route__words {
			grid-row: 1;
			align-self: end;
			padding-block: var(--so-space-xl) var(--so-space-xs);
		}
		:where(.route__stop--back) .route__words {
			text-align: end;
			justify-self: end;
		}
		.route__timing {
			margin-block-start: 0;
			margin-inline-start: calc(var(--route-edge) + var(--so-space-md));
		}
	}

	.route__summary,
	.route__more {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: var(--so-space-2xl);
		margin-inline: var(--route-edge);
		padding-block-start: var(--so-space-section);
	}
	.route__summary {
		gap: var(--so-space-xl);
	}
	.route__pace {
		margin: 0;
	}
	.route__facts {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: var(--so-space-lg);
		margin: 0;
	}
	.route__fact:where(:only-child, :nth-child(n+3)) {
		grid-column: 1 / -1;
	}
	.route__label,
	.route__status {
		font-weight: var(--so-text-button-weight);
		color: var(--route-strong, var(--so-color-brand));
	}
	.route__value {
		margin: 0;
		max-inline-size: 32em;
		text-wrap: pretty;
	}
	:where(.route__pace) .route__label {
		margin-block-end: var(--so-space-xs);
	}
	:where(.route__pace) .route__value {
		max-inline-size: 16em;
		font-family: var(--so-text-h2-family);
		font-size: var(--so-text-h2-size);
		font-weight: var(--so-text-h2-weight);
		line-height: var(--so-text-h2-line-height);
		letter-spacing: var(--so-text-h2-tracking);
		text-wrap: balance;
	}
	.route__offer {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		align-content: start;
		justify-items: start;
		gap: var(--so-space-xs);
	}
	.route__status:where(.route__status--open, .route__status--pending, .route__status--closed)::before {
		content: '';
		display: inline-block;
		inline-size: 0.65em;
		block-size: 0.65em;
		margin-inline-end: var(--so-space-xs);
		border: 1px solid currentColor;
	}
	.route__status:where(.route__status--open)::before { background: currentColor; }
	.route__status:where(.route__status--pending)::before { background: linear-gradient(currentColor 50%, transparent 50%); }
	.route__status:where(.route__status--closed),
	.route__basis,
	.route__note,
	.route__caption,
	.route__detail {
		color: var(--route-muted, var(--so-color-muted));
	}
	.route__rate {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 0 var(--so-space-md);
		margin-block-end: var(--so-space-md);
	}
	:where(.route__offer) :global(.route__action) {
		min-block-size: 48px;
	}
	.route__packing {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: var(--so-space-xl);
	}
	.route__kit {
		grid-column: 2;
	}
	.route__packing:where(:has(.route__kit)) {
		grid-template-columns: minmax(0, 1fr) 36%;
		column-gap: var(--so-space-md);
	}
	.route__group {
		grid-column: 1 / -1;
	}
	.route__group:where(.route__kit + *) {
		grid-column: 1;
		grid-row: 1;
	}
	.route__gallery {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(min(100%, 20rem), 1fr));
		gap: var(--so-space-lg);
	}
	.route__frame {
		overflow: clip;
	}
	.route__figure {
		margin: 0;
	}
	:where(.route__figure) :global(.route__photo) {
		display: block;
		inline-size: 100%;
		aspect-ratio: 3 / 2;
		object-fit: cover;
	}
	:where(.route__kit) :global(.route__photo) {
		aspect-ratio: 4 / 5;
	}
	.route__items {
		display: grid;
		gap: var(--so-space-md);
		list-style: none;
		margin: 0;
		padding: 0;
		margin-block-start: var(--so-space-lg);
	}
	.route__item {
		line-height: var(--so-text-small-line-height);
	}
	@media (min-width: 768px) {
		.route__packing,
		.route__packing:where(:has(.route__kit)) {
			grid-template-columns: repeat(auto-fit, minmax(min(100%, 12rem), 1fr));
			column-gap: var(--so-space-lg);
		}
		.route__group,
		.route__group:where(.route__kit + *),
		.route__kit {
			grid-column: auto;
			grid-row: auto;
		}
		:where(.route__kit) :global(.route__photo) {
			aspect-ratio: 5 / 4;
		}
		:where(.route__wide) :global(.route__photo) {
			aspect-ratio: 3 / 1;
		}
		.route__body-cell {
			justify-self: center;
			min-inline-size: 0;
		}
	}
	@media (min-width: 768px) and (max-width: 1023.98px) {
		.route__packing:where(:has(> :nth-child(4))) {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
		.route__view {
			aspect-ratio: 2.1;
		}
	}
	@media (min-width: 1024px) {
		.route__intro:where(.route__field--mapped *) {
			padding-block: var(--so-space-2xl);
		}
		.route__field:where(.route__field--mapped) {
			padding-block-end: 0;
		}
		.route__day {
			grid-template-columns: minmax(0, calc((100% - var(--so-space-2xl)) * var(--route-map-share) / 12)) minmax(0, 1fr);
			column-gap: var(--so-space-2xl);
			align-items: center;
			padding-block: var(--so-space-2xl);
			padding-inline: var(--route-edge);
		}
		.route__course {
			padding: 0;
		}
	}
	@media (min-width: 1024px) {
		.route__summary:where(:has(.route__facts)) {
			grid-template-columns: minmax(0, 7fr) minmax(0, 4fr);
			grid-template-rows: auto 1fr;
			column-gap: var(--so-space-2xl);
		}
		.route__facts {
			grid-column: 2;
			grid-row: 1 / 3;
			align-content: start;
		}
		.route__offer {
			grid-column: 1;
		}
		.route__packing:where(:has(.route__kit):has(> :nth-child(4))) {
			grid-template-columns: minmax(0, 1.6fr) repeat(3, minmax(0, 1fr));
		}
	}
	/* Beside a number on the map a stop needs none of the room the drawn line takes. */
	.route__words:where(.route__call *),
	.route__timing:where(.route__course *) {
		grid-row: auto;
		margin-inline: 0;
		padding: 0;
	}
	.route__timing:where(.route__course *) {
		margin-block-start: var(--so-space-xl);
	}
	.route__actions {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--so-space-xs);
		max-inline-size: 100%;
	}
	@media (min-width: 1024px) and (min-height: 35rem) {
		:where(.route__day--long) .route__map {
			align-self: start;
			position: sticky;
			inset-block-start: calc(var(--so-header-offset, 4.5rem) + var(--so-space-lg));
		}
		:where(.route__day--long) :global(.route__sheet) {
			max-block-size: calc(100svh - var(--so-header-offset, 4.5rem) - var(--so-space-2xl));
		}
	}
	:where(.route--fit) :global(.route__image),
	:where(.route--fit) :global(.route__photo) {
		object-fit: contain;
	}
	:where(.route--fit) :global(.route__photo) {
		aspect-ratio: auto;
		max-block-size: 52rem;
	}
	.route__day:where(.route--numbered *, :has(> :only-child)) {
		grid-template-columns: minmax(0, 1fr);
	}
	:where(.route--numbered, .route__course:only-child) .route__stops {
		grid-template-columns: repeat(auto-fit, minmax(min(100%, 20rem), 1fr));
		column-gap: var(--so-space-xl);
	}
</style>
