<script>
	/**
	 * An index of rooms, tours, properties or homes, built to be compared. Each entry is a picture (or, for a home, its
	 * plan) with its status on a solid tag, the title and a summary, then the same labelled facts in the same order on
	 * every entry (a small fact band: Sleeps, Bed, Size), then the price with its basis and a visible cue. The whole
	 * entry is one link. `grid` lines every entry's rows up across a row of cards; `rows` is a ruled comparison: the
	 * picture, the text, the facts in fixed columns and the price at the end, so each fact reads down its column. On a
	 * phone a row's picture runs the full width over its words. A list that shows only some of a collection can end on a
	 * link to the rest (`actionLabel`).
	 *
	 * Without a picture the entry draws Waypost's contour artwork; a fact with no value leaves its column empty rather
	 * than moving the next fact into its place. Each fact stands under the section's label for it, or else under the
	 * entry's own, which a collection gives beside its facts; with neither it is not shown. Up to four facts: four stand
	 * two by two on a phone.
	 *
	 * The status is a solid tag in the corner. On a labelled picture, plan or row it stands
	 * above the title instead, so it never covers the drawing or breaks inside a narrow frame. A picture's label
	 * (`imageLabel`) sits on its end corner in a card and under the picture, as a caption, in a row.
	 *
	 * A list with no entries, introduction or action keeps a dashed place to click in Edit.
	 *
	 * A list compared on the way to something else (a Home page's rooms or homes) can be set closer on a phone
	 * (`phonePicture`: `beside`): each entry's picture stands smaller beside its name, with the facts and the price under
	 * both. A plan is still drawn across the entry, and on a phone a picture's label stands under the picture.
	 */
	import { has } from '../runtime/util.js';
	import SoImage from '../runtime/Image.svelte';
	import SoLink from '../runtime/Link.svelte';
	import SoIcon from '../runtime/Icon.svelte';

	let {
		eyebrow = 'Rooms',
		heading = 'Explore the rooms',
		headingLevel = 'h2',
		lead = 'Fourteen rooms across the main house, the loft and the gatehouse. Rates shown are illustrative.',
		columns = '3',
		cardCue = 'View details',
		imageLabel = '',
		labelBelow = false,
		statusByTitle = false,
		showSummary = true,
		fitPhotos = false,
		actionLabel = '',
		actionLink = null,
		factLabel1 = '',
		factLabel2 = '',
		factLabel3 = '',
		factLabel4 = '',
		leadWith = 'picture',
		firstEntry = 'same',
		phonePicture = 'full',
		items,
		variant_layout = 'grid',
		variant_tone = 'default',
		so_text,
		so_editing,
		so_oi,
		so_o = undefined,
		so_id = undefined,
		so_appear = undefined,
		so_stagger = undefined,
		class: className = ''
	} = $props();

	const action = $derived(has(actionLabel) && (has(actionLink) || so_editing));
	/** Entries set closer on a phone, their picture beside the name; the colour column keeps its own arrangement. */
	const beside = $derived(phonePicture === 'beside' && variant_layout !== 'column');
	const caption = $derived(variant_layout === 'rows' || labelBelow || (imageLabel ?? '').length > 28);
	const hasIntro = $derived(has(eyebrow) || has(heading) || has(lead));
	/** An entry needs a title; the rest of its ledger is left out when empty. */
	const entries = $derived((items ?? []).filter((item) => has(item.title)));
	/**
	 * Each title sits one level below the section's heading (Heading 6 at most), so the outline skips none. With no
	 * heading shown, the titles take the heading's own level and head the section themselves, never above Heading 2:
	 * an index page's Heading 1 is its title above the list.
	 */
	const itemHeading = $derived(`h${Math.min(Math.max(Number(/^h([1-6])$/.exec(headingLevel)?.[1] ?? 2) + (has(heading) ? 1 : 0), 2), 6)}`);

	/**
	 * The fact columns, in order: each a fact, the entry's own label for it and the section's. A column is kept for every
	 * entry once the section names it or any entry shows a fact of its own there, so each fact reads down the same column.
	 */
	const slots = $derived(
		[
			['fact1', 'factLabel1', factLabel1],
			['fact2', 'factLabel2', factLabel2],
			['fact3', 'factLabel3', factLabel3],
			['fact4', 'factLabel4', factLabel4]
		].filter(([field, own, label]) => has(label) || entries.some((item) => has(item[own]) && has(item[field])))
	);
	/** One entry's facts, each under the section's label or else the entry's own: never one another entry gives. */
	const factsOf = (item) =>
		slots
			.map(([field, own, label], i) => ({ field, label: has(label) ? label : item[own], value: item[field], column: i + 1 }))
			.filter((fact) => has(fact.label) && has(fact.value));

	/**
	 * What the status says about the entry: open (a solid square), pending (half filled), closed (an outline, and the
	 * entry muted) or a stage that says nothing about whether it can be had (no mark). The words always say it too.
	 * Left on `auto`, English words decide it: "Under offer" and "Sold STC" are pending (read before "Sold", which
	 * closes), and only "Available", "For sale" or "To let" on its own opens. Any other words claim nothing and show
	 * with no mark.
	 */
	const CLOSED = /^(?:(?:sold|withdrawn|fully booked|unavailable|not available|no availability)\b|let$)/i;
	const PENDING = /^(?:(?:under offer|sold subject to contract|sold stc|sstc|let agreed)\b|(?:reserved|pending)$)/i;
	const OPEN = /^(available|for sale|to let)$/i;
	const kindOf = (item) => {
		if (!has(item.status)) return '';
		if (['open', 'pending', 'closed', 'stage'].includes(item.statusKind)) return item.statusKind;
		const words = String(item.status).trim();
		return PENDING.test(words) ? 'pending' : CLOSED.test(words) ? 'closed' : OPEN.test(words) ? 'open' : 'stage';
	};
	/**
	 * The cue's last word goes with its arrow, so a cue that wraps never leaves the arrow, or one word and it, alone. A
	 * last word too long to hold together (a run of words with no spaces) keeps only its last few letters with the
	 * arrow, so the rest of it can break across lines inside the card.
	 */
	const cueWords = $derived.by(() => {
		const words = String(cardCue ?? '').trim();
		const at = words.lastIndexOf(' ');
		const head = words.slice(0, at + 1);
		const tail = words.slice(at + 1);
		const last = typeof Intl.Segmenter === 'function'
			? Array.from(new Intl.Segmenter().segment(tail), (part) => part.segment)
			: Array.from(tail);
		return last.length > 9 ? [head + last.slice(0, -3).join(''), last.slice(-3).join('')] : [head, last.join('')];
	});
	/**
	 * The first entry can open the list on its own terms: a picture as wide as the list, then one sentence about it as the
	 * largest words, with its name, price and status beside them. Until it has a picture it stands with the others.
	 */
	const opening = $derived(firstEntry === 'wide' && (has(entries[0]?.wide) || has(entries[0]?.image)));
	// Count only the regular cards when balancing pairs and the last tablet row.
	const count = $derived(entries.length - (opening ? 1 : 0));
	/** A home's index can lead with its plan, shown whole on a drawing sheet; an entry with no plan keeps its picture. */
	const showsPlan = (item) => leadWith === 'plan' && has(item.plan);
	/**
	 * The whole entry is one link, named by its title and its cue alone rather than by everything inside it (picture,
	 * status, summary, every fact and the price), so a list of links reads as a list of entries.
	 */
	const uid = $props.id();
</script>

{#snippet contour()}
	<svg class="listing__contour" viewBox="0 0 300 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
		<path d="M200 38C242 34 276 62 274 98C272 140 232 158 194 156C150 154 128 124 132 90C136 58 162 42 200 38Z" />
		<path d="M200 55C228 52 252 70 252 94C252 120 226 138 198 136C170 134 150 114 152 90C154 66 174 58 200 55Z" />
		<path d="M200 72C216 70 232 82 232 96C232 110 218 122 200 120C182 118 170 106 172 92C174 80 186 73 200 72Z" />
		<path d="M200 88C208 87 216 92 216 99C216 106 208 110 200 109C192 108 188 102 189 96C190 91 195 88 200 88Z" />
		<path d="M-10 170C40 150 80 172 130 158S220 176 310 150" />
		<path d="M-10 188C50 168 90 190 140 176S230 192 310 170" />
		<path d="M-10 40C30 52 60 30 100 40S150 26 190 18" />
	</svg>
{/snippet}

{#if entries.length > 0 || hasIntro || action || so_editing}
	<section
		class={[
			'listing',
			'so-section',
			`listing--tone-${variant_tone}`,
			`listing--layout-${variant_layout}`,
			`listing--columns-${columns}`,
			!hasIntro && 'listing--bare',
			fitPhotos && 'listing--fit',
			`listing--slots-${slots.length}`,
			so_o?.root,
			className
		]}
		id={so_id} data-appear={so_appear} data-appear-stagger={so_stagger}
		style:--listing-slots={Math.max(slots.length, 1)}
	>
		<div class="listing__inner">
			{#if hasIntro}
				<div class={['listing__intro', so_o?.intro]}>
					<div class={['listing__intro-layout', so_o?.introLayout]}>
						{#if has(eyebrow) || has(heading)}
							<div class={['listing__heading-column', so_o?.headingColumn]}>
								{#if has(eyebrow)}<p data-so-text={so_text?.('eyebrow')} class={['listing__eyebrow', so_o?.eyebrow]}>{eyebrow}</p>{/if}
								{#if has(heading)}
									<div class="listing__heading-cell">
										<svelte:element this={headingLevel} data-so-text={so_text?.('heading')} class={['listing__heading', so_o?.heading]}>{heading}</svelte:element>
									</div>
								{/if}
							</div>
						{/if}
						{#if has(lead)}
							<div class={['listing__lead-column', so_o?.leadColumn]}>
								<p data-so-text={so_text?.('lead')} class={['listing__lead', so_o?.lead]}>{lead}</p>
							</div>
						{/if}
					</div>
				</div>
			{/if}
			{#if entries.length > 0}
				<ul class={['listing__list', so_o?.list]} role="list">
					{#each items ?? [] as item (item.id)}
						{#if entries.includes(item)}
							{@const i = entries.indexOf(item)}
							{@const card = opening ? i - 1 : i}
							{@const ref = `${uid}-${i}`}
							{@const facts = factsOf(item)}
							{@const kind = kindOf(item)}
							{@const plan = showsPlan(item)}
							{@const linked = has(item.link)}
							{@const showCue = linked && has(cardCue)}
							{@const labelled = !plan && has(item.image) && has(imageLabel)}
							{@const below = labelled && caption}
							{@const noted = statusByTitle || labelled || (item.status ?? '').length > 24}
							{@const description = [kind && `${ref}-status`, has(item.price) && `${ref}-price`, has(item.price) && has(item.priceNote) && `${ref}-price-note`].filter(Boolean).join(' ')}
							{#if opening && i === 0}
								<li class={['listing__opening', kind === 'closed' && 'listing__opening--closed', so_o?.item, so_oi?.[item.id]?.item]}>
									<SoLink link={item.link} card="div" class="listing__spread" aria-describedby={linked && description ? description : undefined} aria-labelledby={linked ? (showCue ? `${ref}-title ${ref}-cue` : `${ref}-title`) : undefined}>
										<div class={['listing__scene', so_o?.scene]}>
											<div class="listing__frame">
												<SoImage image={has(item.wide) ? item.wide : item.image} sizes="(min-width: 1344px) 1280px, 100vw" class={['listing__view', so_o?.view, so_oi?.[item.id]?.view]} />
											</div>
											{#if has(imageLabel)}<span class={['listing__image-label', 'listing__image-label--below', so_o?.imageLabel]} data-so-text={so_text?.('imageLabel')}>{imageLabel}</span>{/if}
										</div>
										<div class={['listing__tell', so_o?.tell]}>
											{#if has(item.line)}
												<p data-so-text={so_text?.('items.line', item.id)} class={['listing__line', so_o?.line]}>{item.line}</p>
											{:else if showSummary && has(item.summary)}
												<p class={['listing__line', 'listing__line--summary', so_o?.summary, so_oi?.[item.id]?.summary]} data-so-text={so_text?.('items.summary', item.id)}>{item.summary}</p>
											{/if}
											<div class={['listing__terms', so_o?.terms]}>
												<svelte:element this={itemHeading} id={`${ref}-title`} data-so-text={so_text?.('items.title', item.id)} class={['listing__name', so_o?.title, so_oi?.[item.id]?.title]}>{item.title}</svelte:element>
												{#if has(item.kicker)}<p data-so-text={so_text?.('items.kicker', item.id)} class={['listing__where', so_o?.kicker, so_oi?.[item.id]?.kicker]}>{item.kicker}</p>{/if}
												{#if facts.length > 0}
													<dl class="listing__sums">
														{#each facts as fact (fact.field)}
															<div class="listing__sum"><dt>{fact.label}</dt><dd data-so-text={so_text?.(`items.${fact.field}`, item.id)}>{fact.value}</dd></div>
														{/each}
													</dl>
												{/if}
												{#if has(item.price)}
													<p data-so-text={so_text?.('items.price', item.id)} id={`${ref}-price`} class={['listing__price', so_o?.price, so_oi?.[item.id]?.price]}>{item.price}</p>
													{#if has(item.priceNote)}<p data-so-text={so_text?.('items.priceNote', item.id)} id={`${ref}-price-note`} class={['listing__price-note', so_o?.priceNote, so_oi?.[item.id]?.priceNote]}>{item.priceNote}</p>{/if}
												{/if}
												{#if kind}<p data-so-text={so_text?.('items.status', item.id)} id={`${ref}-status`} class={['listing__standing', `listing__standing--${kind}`, so_o?.status, so_oi?.[item.id]?.status]}>{item.status}</p>{/if}
												{#if showCue}<span id={`${ref}-cue`} class={['listing__cue', so_o?.cue, so_oi?.[item.id]?.cue]}><span class="listing__cue-text">{cueWords[0]}<span class="listing__cue-end">{cueWords[1]}<SoIcon name="arrow-right" class="listing__cue-icon" /></span></span></span>{/if}
											</div>
										</div>
									</SoLink>
								</li>
							{:else}
							<li class={[
									'listing__item',
									kind === 'closed' && 'listing__item--closed',
									plan && 'listing__item--plan',
									noted && 'listing__item--noted',
									beside && !plan && 'listing__item--beside',
									count === 1 && 'listing__item--alone',
									count % 3 === 2 && card < 2 && 'listing__item--pair',
									count > 1 && count % 2 === 1 && card === count - 1 && 'listing__item--last',
									so_o?.item, so_oi?.[item.id]?.item
								]}>
								<SoLink link={item.link} card="div" class="listing__card" aria-describedby={linked && description ? description : undefined} aria-labelledby={linked ? (showCue ? `${ref}-title ${ref}-cue` : `${ref}-title`) : undefined}>
									<div class={[
										'listing__media',
										plan && 'listing__media--plan',
										below && 'listing__media--labelled',
										!below && so_o?.media,
										!below && so_oi?.[item.id]?.media
									]}>
										{#if plan}
											<SoImage image={item.plan} sizes="(min-width: 768px) 40vw, 100vw" class={['listing__plan', so_o?.plan, so_oi?.[item.id]?.plan]} />
										{:else if has(item.image)}
											{#if below}
												<div class={['listing__crop', so_o?.media, so_oi?.[item.id]?.media]}>
													<SoImage image={item.image} sizes="(min-width: 1280px) 560px, (min-width: 768px) 50vw, 100vw" class={['listing__image', so_o?.image, so_oi?.[item.id]?.image]} />
												</div>
											{:else}
												<SoImage image={item.image} sizes="(min-width: 1280px) 560px, (min-width: 768px) 50vw, 100vw" class={['listing__image', so_o?.image, so_oi?.[item.id]?.image]} />
											{/if}
											{#if labelled}<span class={['listing__image-label', below && 'listing__image-label--below', so_o?.imageLabel]} data-so-text={so_text?.('imageLabel')}>{imageLabel}</span>{/if}
										{:else}
											{@render contour()}
										{/if}
									</div>
									<div class={['listing__body', so_o?.body, so_oi?.[item.id]?.body]}>
										{#if kind}
											<p data-so-text={so_text?.('items.status', item.id)} id={`${ref}-status`} class={['listing__status', `listing__status--${kind}`, so_o?.status, so_oi?.[item.id]?.status]}>{item.status}</p>
										{/if}
										{#if has(item.kicker)}<p data-so-text={so_text?.('items.kicker', item.id)} class={['listing__kicker', so_o?.kicker, so_oi?.[item.id]?.kicker]}>{item.kicker}</p>{/if}
										<svelte:element this={itemHeading} id={`${ref}-title`} data-so-text={so_text?.('items.title', item.id)} class={['listing__title', so_o?.title, so_oi?.[item.id]?.title]}>{item.title}</svelte:element>
										{#if showSummary && has(item.summary)}<p data-so-text={so_text?.('items.summary', item.id)} class={['listing__summary', so_o?.summary, so_oi?.[item.id]?.summary]}>{item.summary}</p>{/if}
									</div>
									{#if facts.length > 0}
										<dl class={['listing__facts', so_o?.facts]}>
											{#each facts as fact (fact.field)}
												<div class={['listing__fact', `listing__fact--${fact.column}`, so_o?.fact]}>
													<dt class="listing__fact-label">{fact.label}</dt>
													<dd data-so-text={so_text?.(`items.${fact.field}`, item.id)} class="listing__fact-value">{fact.value}</dd>
												</div>
											{/each}
										</dl>
									{:else}
										<div class="listing__facts listing__facts--empty"></div>
									{/if}
									<div class={['listing__foot', so_o?.foot, so_oi?.[item.id]?.foot]}>
										{#if has(item.price)}
											<div class="listing__cost">
												<p data-so-text={so_text?.('items.price', item.id)} id={`${ref}-price`} class={['listing__price', so_o?.price, so_oi?.[item.id]?.price]}>{item.price}</p>
												{#if has(item.priceNote)}<p data-so-text={so_text?.('items.priceNote', item.id)} id={`${ref}-price-note`} class={['listing__price-note', so_o?.priceNote, so_oi?.[item.id]?.priceNote]}>{item.priceNote}</p>{/if}
											</div>
										{/if}
										{#if showCue}
											<span id={`${ref}-cue`} class={['listing__cue', so_o?.cue, so_oi?.[item.id]?.cue]}><span class="listing__cue-text">{cueWords[0]}<span class="listing__cue-end">{cueWords[1]}<SoIcon name="arrow-right" class="listing__cue-icon" /></span></span></span>
										{/if}
									</div>
								</SoLink>
							</li>
							{/if}
						{/if}
					{/each}
				</ul>
			{:else if so_editing && !hasIntro && !action}
				<!-- In Edit only: a list with no entries and no intro keeps a place to click, so entries can be added. -->
				<p class="listing__empty">Add entries to show the list.</p>
			{/if}
			{#if action}
				<div class="listing__actions">
					<SoLink data-so-text={so_text?.('actionLabel')} link={actionLink} appearance="secondary" class={['listing__action', so_o?.action]}>{actionLabel}</SoLink>
				</div>
			{/if}
		</div>
	</section>
{:else if so_id}
	<span id={so_id}></span>
{/if}

<style>
	/* In Edit only, a list with nothing in it yet: a quiet place to click. */
	.listing__empty {
		margin: 0;
		padding: var(--so-space-xl);
		border: 1px dashed var(--listing-rule);
		color: var(--listing-muted);
		font-family: var(--so-text-small-family);
		font-size: var(--so-text-small-size);
		line-height: var(--so-text-small-line-height);
		text-align: center;
	}
	.listing {
		overflow-wrap: anywhere;
		padding-block: var(--so-space-section);
		padding-inline: var(--so-container-gutter);
		align-content: center;
		background: var(--so-color-background);
		color: var(--so-color-text);
		--listing-rule: var(--so-color-border);
		--listing-muted: var(--so-color-muted);
		--listing-accent: var(--so-color-brand);
	}
	.listing:where(.listing--tone-muted) {
		background: var(--so-color-surface-alt);
		--listing-rule: color-mix(in srgb, var(--so-color-text) 22%, transparent);
	}
	.listing:where(.listing--tone-inverse) {
		background: var(--so-color-inverse);
		color: var(--so-color-on-inverse);
		--listing-rule: color-mix(in srgb, var(--so-color-on-inverse) 24%, transparent);
		--listing-muted: color-mix(in srgb, var(--so-color-on-inverse) 76%, var(--so-color-inverse));
		--listing-accent: var(--so-color-accent);
	}
	/* A list placed straight under a page's title has no intro of its own: it starts close under that title. */
	.listing:where(.listing--bare) {
		padding-block-start: var(--so-space-xl);
	}
	/* A bare row list ends on its last rule, so what follows it on the page is not held off by a whole section's space. */
	.listing:where(.listing--bare.listing--layout-rows) {
		padding-block-end: var(--so-space-2xl);
	}

	.listing__inner {
		display: flex;
		flex-direction: column;
		gap: var(--so-space-2xl);
		width: 100%;
		max-width: var(--so-container-content);
		margin-inline: auto;
	}

	/* The intro opens the section with a rule: heading at the start, the lead set against it at the end on a wide screen. */
	.listing__intro {
		display: flex;
		flex-direction: column;
		row-gap: var(--so-space-xs);
		padding-block-start: var(--so-space-lg);
		border-block-start: 1px solid var(--listing-rule);
	}

	.listing__heading-column {
		display: flex;
		flex-direction: column;
		row-gap: inherit;
		min-inline-size: 0;
	}
	.listing__heading-cell,
	.listing__lead-column {
		min-inline-size: 0;
	}
	.listing__intro-layout {
		--listing-heading-split: 7;
		display: flex;
		flex-direction: column;
		gap: inherit;
	}
	.listing__eyebrow {
		font-family: var(--so-text-eyebrow-family);
		font-size: var(--so-text-eyebrow-size);
		line-height: var(--so-text-eyebrow-line-height);
		font-weight: var(--so-text-eyebrow-weight);
		letter-spacing: var(--so-text-eyebrow-tracking);
		text-transform: var(--so-text-eyebrow-transform, none);
		color: var(--listing-accent);
	}
	.listing__heading {
		max-width: 20ch;
		font-family: var(--so-text-h2-family);
		font-size: var(--so-text-h2-size);
		line-height: var(--so-text-h2-line-height);
		font-weight: var(--so-text-h2-weight);
		letter-spacing: var(--so-text-h2-tracking);
		text-transform: var(--so-text-h2-transform, none);
	}
	.listing__lead {
		max-width: 34em;
		font-family: var(--so-text-lead-family);
		font-size: var(--so-text-lead-size);
		line-height: var(--so-text-lead-line-height);
		font-weight: var(--so-text-lead-weight);
		letter-spacing: var(--so-text-lead-tracking);
		text-transform: var(--so-text-lead-transform, none);
		color: var(--listing-muted);
	}

	/* The entries: a column on a phone, two from a tablet, and three from a desktop unless two are chosen. */
	.listing__list {
		--listing-picture-scale: 100;
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		column-gap: var(--so-space-xl);
		row-gap: 0;
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.listing__item {
		display: flex;
		flex-direction: column;
		min-width: 0;
	}
	:where(.listing__item) :global(.listing__card) {
		position: relative;
		display: flex;
		flex-direction: column;
		flex: 1;
	}

	/* The rows of every card in a grid row line up (picture, text, facts and price), whatever the copy length. */
	@supports (grid-template-rows: subgrid) {
		:where(.listing--layout-grid) .listing__item {
			display: grid;
			grid-row: span 4;
			grid-template-rows: subgrid;
		}
		:where(.listing--layout-grid) :where(.listing__item) :global(.listing__card) {
			display: grid;
			grid-row: span 4;
			grid-template-rows: subgrid;
		}
	}

	/* The picture, or the plan on its sheet, with the status on a solid tag in its top corner. */
	.listing__media {
		position: relative;
		aspect-ratio: 3 / 2;
		background: color-mix(in srgb, currentColor 7%, transparent);
		color: var(--listing-muted);
	}
	:where(.listing__media) :global(.listing__image) {
		position: absolute;
		inset: 0;
		display: block;
		width: 100%;
		height: 100%;
		object-fit: cover;
	}
	/* A plan is never cropped: it sits whole on white paper with a hairline edge, in every look, at its own ratio. */
	.listing__media:where(.listing__media--plan) {
		aspect-ratio: 6 / 5;
		background: white;
		box-shadow: 0 0 0 1px var(--listing-rule);
	}
	:where(.listing__media) :global(.listing__plan) {
		position: absolute;
		inset: var(--so-space-xs);
		display: block;
		width: calc(100% - 2 * var(--so-space-xs));
		height: calc(100% - 2 * var(--so-space-xs));
		object-fit: contain;
		margin-inline: auto;
	}
	/* In a row the sheet takes the plan's own shape, so the drawing fills it. */
	.listing__media:where(.listing--layout-rows .listing__media--plan) {
		aspect-ratio: auto;
	}
	:where(.listing--layout-rows .listing__media--plan) :global(.listing__plan) {
		position: static;
		box-sizing: border-box;
		width: 100%;
		height: auto;
		aspect-ratio: inherit;
		padding: var(--so-space-xs);
	}
	/* A label that travels with every picture, such as "Illustrative rendering": solid, in the end corner. */
	.listing__image-label {
		position: absolute;
		inset-block-end: 0;
		inset-inline-end: 0;
		max-width: 80%;
		padding: var(--so-space-xs);
		background: var(--so-color-surface);
		color: var(--so-color-text);
		font-family: var(--so-text-small-family);
		font-size: var(--so-text-small-size);
		line-height: var(--so-text-small-line-height);
		font-weight: var(--so-text-small-weight);
	}
	/*
	 * A row or a long label gets a caption under the picture. The card grows to hold it.
	 */
	.listing__media:where(.listing__media--labelled) {
		display: flex;
		flex-direction: column;
		gap: var(--so-space-xs);
		aspect-ratio: auto;
		background: none;
	}
	.listing__crop {
		position: relative;
		aspect-ratio: 3 / 2;
	}
	:where(.listing__crop) :global(.listing__image) {
		background: color-mix(in srgb, currentColor 7%, transparent);
	}
	.listing__image-label:where(.listing__image-label--below) {
		position: static;
		max-width: 100%;
		padding: 0;
		background: none;
		color: var(--listing-muted);
		font-size: var(--so-text-eyebrow-size);
		text-wrap: balance;
	}
	/*
	 * The status: words with a square mark on a solid tag in the picture's top corner (the card's corner, where the
	 * picture starts), so it reads the same on any picture or none. On a plan it stands above the title instead.
	 */
	.listing__status {
		position: absolute;
		inset-block-start: 0;
		inset-inline-start: 0;
		display: inline-flex;
		align-items: flex-start;
		gap: var(--so-space-xs);
		max-width: 80%;
		padding: var(--so-space-xs);
		background: var(--so-color-surface);
		color: var(--so-color-text);
		overflow-wrap: anywhere;
		font-family: var(--so-text-small-family);
		font-size: var(--so-text-small-size);
		line-height: var(--so-text-small-line-height);
		font-weight: var(--so-text-eyebrow-weight);
		letter-spacing: var(--so-text-small-tracking);
	}
	:where(.listing__item--plan, .listing__item--noted) .listing__status {
		position: static;
		align-self: flex-start;
		max-width: 100%;
		padding: 0;
		background: none;
		color: currentColor;
	}
	/* The mark sits on the first line's middle, so a status that wraps keeps it beside its first word. */
	.listing__status::before {
		content: '';
		flex: none;
		width: 0.6em;
		height: 0.6em;
		margin-block-start: calc((1lh - 0.6em) / 2);
		border: 1px solid currentColor;
		background: currentColor;
	}
	.listing__status:where(.listing__status--pending)::before {
		background: linear-gradient(135deg, currentColor 50%, transparent 50%);
	}
	.listing__status:where(.listing__status--closed)::before {
		background: transparent;
	}
	.listing__status:where(.listing__status--stage)::before {
		display: none;
	}
	.listing__contour {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		fill: none;
		stroke: currentColor;
		stroke-width: 1;
		opacity: 0.45;
	}
	/* Entries without a picture each get a different stretch of the same hillside, so a row of them is not a repeat. */
	:where(.listing__item:nth-child(3n + 2)) .listing__contour {
		transform: scaleX(-1);
	}
	:where(.listing__item:nth-child(3n)) .listing__contour {
		transform: scale(-1);
	}
	.listing__contour :global(path) {
		vector-effect: non-scaling-stroke;
	}

	.listing__body {
		display: flex;
		min-inline-size: 0;
		flex-direction: column;
		gap: var(--so-space-xs);
		padding-block: var(--so-space-md);
	}
	.listing__kicker {
		overflow-wrap: anywhere;
		font-family: var(--so-text-eyebrow-family);
		font-size: var(--so-text-eyebrow-size);
		line-height: var(--so-text-eyebrow-line-height);
		font-weight: var(--so-text-eyebrow-weight);
		letter-spacing: var(--so-text-eyebrow-tracking);
		text-transform: var(--so-text-eyebrow-transform, none);
		color: var(--listing-muted);
	}
	.listing__title {
		overflow-wrap: anywhere;
		font-family: var(--so-text-h3-family);
		font-size: var(--so-text-h3-size);
		line-height: var(--so-text-h3-line-height);
		font-weight: var(--so-text-h3-weight);
		letter-spacing: var(--so-text-h3-tracking);
		text-transform: var(--so-text-h3-transform, none);
		text-wrap: balance;
	}
	:where(.listing__item--closed) .listing__title {
		color: var(--listing-muted);
	}
	:where(.listing--fit) :global(.listing__image) {
		object-fit: contain;
	}
	:where(.listing__item--closed) :global(.listing__image) {
		filter: grayscale(0.85);
		opacity: 0.72;
	}
	.listing__summary {
		overflow-wrap: anywhere;
		max-width: 34em;
		font-family: var(--so-text-small-family);
		font-size: var(--so-text-small-size);
		line-height: var(--so-text-small-line-height);
		font-weight: var(--so-text-small-weight);
		letter-spacing: var(--so-text-small-tracking);
		color: var(--listing-muted);
	}

	/*
	 * The facts: a small fact band between two hairlines, one column per label, each value under its label. The rules
	 * between the columns (and between the two rows of four) belong to the band, drawn by its own ::before and ::after
	 * on the grid's lines, so they run the band's whole length and height whichever facts an entry has.
	 */
	.listing__facts {
		container-type: inline-size;
		display: grid;
		grid-template-columns: repeat(var(--listing-slots), minmax(0, 1fr));
		grid-template-rows: auto;
		align-content: start;
		margin: 0;
		padding: 0;
		list-style: none;
		border-block: 1px solid var(--listing-rule);
	}
	.listing__facts::before,
	.listing__facts::after {
		pointer-events: none;
	}
	:where(.listing--slots-2, .listing--slots-3) .listing__facts::before {
		content: '';
		grid-area: 1 / 2 / 2 / 3;
		border-inline-start: 1px solid var(--listing-rule);
	}
	:where(.listing--slots-3) .listing__facts::after {
		content: '';
		grid-area: 1 / 3 / 2 / 4;
		border-inline-start: 1px solid var(--listing-rule);
	}
	/* Four facts stand two by two in a card, and on a phone in a row; a row with a missing fact keeps its height. */
	:where(.listing--slots-4) .listing__facts {
		grid-template-columns: repeat(2, minmax(0, 1fr));
		grid-template-rows: repeat(2, 1fr);
	}
	:where(.listing--slots-4) .listing__facts::before {
		content: '';
		grid-area: 2 / 1 / 3 / 3;
		border-block-start: 1px solid var(--listing-rule);
	}
	:where(.listing--slots-4) .listing__facts::after {
		content: '';
		grid-area: 1 / 2 / 3 / 3;
		border-inline-start: 1px solid var(--listing-rule);
	}
	.listing__facts:where(.listing__facts--empty) {
		border-block-end: 0;
	}
	.listing__facts:where(.listing__facts--empty)::before,
	.listing__facts:where(.listing__facts--empty)::after {
		content: none;
	}
	.listing__fact {
		display: flex;
		flex-direction: column;
		grid-row: 1;
		gap: var(--so-space-xs);
		min-width: 0;
		padding: var(--so-space-xs);
		font-family: var(--so-text-small-family);
		font-size: var(--so-text-small-size);
		line-height: var(--so-text-small-line-height);
		font-weight: var(--so-text-small-weight);
		letter-spacing: var(--so-text-small-tracking);
		font-variant-numeric: tabular-nums;
		overflow-wrap: anywhere;
	}
	.listing__fact:where(.listing__fact--1) {
		grid-column: 1;
		padding-inline-start: 0;
	}
	.listing__fact:where(.listing__fact--2) {
		grid-column: 2;
	}
	.listing__fact:where(.listing__fact--3) {
		grid-column: 3;
	}
	.listing__fact:where(.listing__fact--4) {
		grid-column: 4;
	}
	:where(.listing--slots-4) .listing__fact:where(.listing__fact--3, .listing__fact--4) {
		grid-row: 2;
	}
	:where(.listing--slots-4) .listing__fact:where(.listing__fact--3) {
		grid-column: 1;
		padding-inline-start: 0;
	}
	:where(.listing--slots-4) .listing__fact:where(.listing__fact--4) {
		grid-column: 2;
	}
	/* Three facts on a narrow phone share one line, the middle one (the longest, such as the bed) the widest. */
	@media (max-width: 479.98px) {
		:where(.listing--slots-3) .listing__facts {
			grid-template-columns: minmax(0, 31fr) minmax(0, 42fr) minmax(0, 27fr);
		}
	}
	/* Labels are words in sentence case, quieter than the values, so a long one (Bathrooms) still reads as one word. */
	.listing__fact-label {
		color: var(--listing-muted);
	}
	.listing__fact-value {
		overflow-wrap: anywhere;
		margin: 0;
		color: currentColor;
		font-weight: var(--so-text-button-weight);
	}

	/* The price and its basis, then the cue at the end edge. */
	.listing__foot {
		display: flex;
		flex-wrap: wrap;
		align-items: flex-start;
		justify-content: space-between;
		gap: var(--so-space-xs) var(--so-space-md);
		padding-block: var(--so-space-md) 0;
	}
	/*
	 * In a grid the space between cards belongs to the foot, so the gaps inside a card stay its own. The cue always
	 * stands under the price, at the start edge, so every card in a row ends the same way however wide its price is.
	 */
	:where(.listing--layout-grid) .listing__foot {
		flex-direction: column;
		align-items: flex-start;
		padding-block-end: var(--so-space-xl);
	}
	/* On a phone, one entry to a row, the price and the cue share a line where they fit. */
	@media (max-width: 479.98px) {
		:where(.listing--layout-grid) .listing__foot {
			flex-flow: row wrap;
			align-items: center;
		}
	}
	/*
	 * From a tablet the cue stands at the foot of its track, so every cue in a row of cards sits on one line, an entry
	 * with no price among them too. A lone entry keeps its cue right under its price.
	 */
	@media (min-width: 768px) {
		:where(.listing--layout-grid .listing__item:not(.listing__item--alone)) .listing__cue {
			margin-block-start: auto;
		}
	}
	/* The last row's share of that space is not the section's: the list gives it back, so nothing trails the last cue. */
	:where(.listing--layout-grid) .listing__list {
		margin-block-end: calc(-1 * var(--so-space-xl));
	}
	.listing__cost {
		min-inline-size: 0;
		max-inline-size: 100%;
	}
	.listing__price {
		font-family: var(--so-text-h3-family);
		font-size: calc(var(--so-text-h3-size) * 0.82);
		line-height: var(--so-text-h3-line-height);
		font-weight: var(--so-text-h3-weight);
		letter-spacing: var(--so-text-h3-tracking);
		font-variant-numeric: lining-nums tabular-nums;
	}
	.listing__price-note {
		font-family: var(--so-text-small-family);
		font-size: var(--so-text-small-size);
		line-height: var(--so-text-small-line-height);
		font-weight: var(--so-text-small-weight);
		letter-spacing: var(--so-text-small-tracking);
		color: var(--listing-muted);
	}
	.listing__cue {
		display: inline-flex;
		align-items: center;
		align-self: flex-end;
		max-width: 100%;
		min-height: 44px;
		margin-inline-start: auto;
		font-family: var(--so-text-button-family);
		font-size: var(--so-text-button-size);
		line-height: var(--so-text-button-line-height);
		font-weight: var(--so-text-button-weight);
		letter-spacing: var(--so-text-button-tracking);
		color: var(--listing-accent);
	}
	:where(.listing--layout-grid) .listing__cue {
		align-self: flex-start;
		margin-inline-start: 0;
	}
	/*
	 * A cue that wraps splits into even lines, its last word never leaves the arrow, and a word too long for the card
	 * breaks rather than overflowing it.
	 */
	.listing__cue-text {
		min-width: 0;
		overflow-wrap: anywhere;
		text-wrap: balance;
	}
	.listing__cue-end {
		display: inline-block;
		max-inline-size: 100%;
		overflow-wrap: anywhere;
	}
	:where(.listing__cue) :global(.listing__cue-icon) {
		display: inline-block;
		width: 1.1em;
		height: 1.1em;
		margin-inline-start: var(--so-space-xs);
		vertical-align: -0.2em;
	}
	:where(.listing__cue:dir(rtl)) :global(.listing__cue-icon) {
		transform: scaleX(-1);
	}

	@media (hover: hover) {
		:where(:global(a.listing__card:hover)) .listing__title,
		:where(:global(a.listing__card:hover)) .listing__cue {
			text-decoration: underline;
			text-underline-offset: 0.2em;
			text-decoration-thickness: 1px;
		}
	}

	@media (min-width: 768px) {
		:where(.listing--layout-grid) .listing__list {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}
	/* Two to a row on a tablet, an odd last entry takes the whole row, its picture beside its words. */
	@media (min-width: 768px) and (max-width: 1023.98px) {
		.listing__item:where(.listing--layout-grid .listing__item--last) {
			display: block;
			grid-column: 1 / -1;
		}
		:where(.listing--layout-grid .listing__item--last) :global(.listing__card) {
			display: grid;
			grid-template-columns: minmax(0, calc((100% - var(--so-grid-gutter)) / 2 * var(--listing-picture-scale) / 100)) minmax(0, 1fr);
			grid-template-rows: auto auto 1fr;
			grid-template-areas: 'media body' 'media facts' 'media foot';
			column-gap: var(--so-grid-gutter);
			align-items: start;
		}
		.listing__media:where(.listing--layout-grid .listing__item--last *) {
			grid-area: media;
		}
		.listing__body:where(.listing--layout-grid .listing__item--last *) {
			grid-area: body;
			padding-block-start: 0;
		}
		.listing__facts:where(.listing--layout-grid .listing__item--last *) {
			grid-area: facts;
		}
		.listing__foot:where(.listing--layout-grid .listing__item--last *) {
			grid-area: foot;
		}
	}
	@media (min-width: 1024px) {
		.listing__intro {
			column-gap: var(--so-space-xl);
		}
		.listing__intro-layout {
			flex-direction: row;
		}
		/* A lone heading or lead keeps its place on the spread. */
		.listing__intro-layout:where(:has(> :only-child)) {
			display: grid;
			grid-template-columns: minmax(0, 7fr) minmax(0, 5fr);
		}
		.listing__heading-column {
			display: grid;
			flex: var(--listing-heading-split) 1 0;
			grid-row: 1;
			grid-template-columns: minmax(0, 1fr);
			grid-column: 1;
		}
		.listing__heading-column:where(:has(> :nth-child(2)), :has(+ .listing__lead-column)) {
			grid-template-rows: auto auto;
		}
		.listing__lead-column {
			flex: calc(12 - var(--listing-heading-split)) 1 0;
			grid-column: 2;
			grid-row: 1;
			align-self: end;
		}
		/*
		 * Three to a row, on six tracks: each card takes two. A list that would leave two over opens with them instead: its
		 * first two entries share the first row, half of it each, and the rest follow three to a row, so every row is full.
		 * A lone last card stays at the start, where the reading order puts it.
		 */
		:where(.listing--columns-3.listing--layout-grid) .listing__list {
			grid-template-columns: repeat(6, minmax(0, 1fr));
		}
		:where(.listing--columns-3.listing--layout-grid) .listing__item {
			grid-column: span 2;
		}
		.listing__item:where(.listing--columns-3.listing--layout-grid .listing__item--pair) {
			grid-column: span 3;
		}
	}

	/*
	 * One entry in a grid has the row to itself: its picture beside the text, the facts and the price, rather than a
	 * lone card in the first column with the rest of the row empty.
	 */
	@media (min-width: 768px) {
		:where(.listing--layout-grid) .listing__item:where(.listing__item--alone) {
			display: flex;
			grid-column: 1 / -1;
			grid-row: auto;
			padding-block-end: var(--so-space-xl);
		}
		:where(.listing--layout-grid) :where(.listing__item--alone) :global(.listing__card) {
			display: grid;
			grid-row: auto;
			grid-template-columns: minmax(0, calc((100% - var(--so-space-xl)) / 2 * var(--listing-picture-scale) / 100)) minmax(0, 1fr);
			grid-template-rows: auto auto 1fr;
			grid-template-areas: 'media body' 'media facts' 'media foot';
			column-gap: var(--so-space-xl);
			align-items: start;
		}
		:where(.listing--layout-grid .listing__item--alone) .listing__media {
			grid-area: media;
		}
		:where(.listing--layout-grid .listing__item--alone) .listing__body {
			grid-area: body;
			padding-block: 0 var(--so-space-md);
		}
		:where(.listing--layout-grid .listing__item--alone) .listing__facts {
			grid-area: facts;
		}
		/*
		 * The price and its cue follow the facts that justify it, at a card's own spacing. The space under the card,
		 * which the foot holds in a grid of cards, is the entry's own here.
		 */
		:where(.listing--layout-grid .listing__item--alone) .listing__foot {
			grid-area: foot;
			padding-block-end: 0;
		}
	}
	/* From a desktop the lone entry's text has half the row, so its title and summary step up a size to hold it. */
	@media (min-width: 1024px) {
		:where(.listing--layout-grid .listing__item--alone) .listing__title {
			font-size: calc(var(--so-text-h3-size) * 1.3);
		}
		:where(.listing--layout-grid .listing__item--alone) .listing__summary {
			font-family: var(--so-text-body-family);
			font-size: var(--so-text-body-size);
			line-height: var(--so-text-body-line-height);
			font-weight: var(--so-text-body-weight);
			letter-spacing: var(--so-text-body-tracking);
		}
	}

	/*
	 * Rows: a ruled comparison. On a phone each entry is a full-width picture with its words, facts and price under it;
	 * from a tablet the picture leads the row, larger again from a desktop, where each fact reads down its column from
	 * row to row.
	 */
	:where(.listing--layout-rows) .listing__list {
		row-gap: 0;
	}
	:where(.listing--layout-rows) .listing__item {
		display: block;
		padding-block: var(--so-space-lg);
		border-block-start: 1px solid var(--listing-rule);
	}
	:where(.listing--layout-rows.listing--bare) .listing__item:where(:first-child) {
		border-block-start: 0;
		padding-block-start: 0;
	}
	:where(.listing--layout-rows) .listing__item:where(:last-child) {
		border-block-end: 1px solid var(--listing-rule);
	}
	:where(.listing--layout-rows) :where(.listing__item) :global(.listing__card) {
		display: grid;
		grid-template-columns: minmax(0, calc((100% - var(--so-space-md)) * 2 / 5 * var(--listing-picture-scale) / 100)) minmax(0, 1fr);
		grid-template-areas: 'media body' 'facts facts' 'foot foot';
		column-gap: var(--so-space-md);
		align-items: start;
	}
	:where(.listing--layout-rows) .listing__media {
		grid-area: media;
	}
	:where(.listing--layout-rows) .listing__body {
		grid-area: body;
		padding-block: 0 var(--so-space-md);
	}
	/* In a row the status stands above the title, where it has the text column's width, never over the picture. */
	:where(.listing--layout-rows) .listing__status {
		position: static;
		align-self: flex-start;
		max-width: 100%;
		padding: 0;
		background: none;
		color: currentColor;
	}
	:where(.listing--layout-rows) .listing__facts {
		grid-area: facts;
	}
	:where(.listing--layout-rows) .listing__foot {
		grid-area: foot;
	}
	/* Four facts stand two by two, so the band is set closer. */
	:where(.listing--layout-rows.listing--slots-4) .listing__fact {
		padding-block: var(--so-space-xs);
	}
	:where(.listing--layout-rows) .listing__foot {
		padding-block-start: var(--so-space-xs);
	}
	:where(.listing--layout-rows) .listing__body {
		padding-block-end: var(--so-space-xs);
	}
	/*
	 * On a phone the picture runs the row's full width, as the property is chosen by it, and everything else reads in one
	 * column under it, the price and its cue on one line.
	 */
	@media (max-width: 767.98px) {
		:where(.listing--layout-rows) :where(.listing__item) :global(.listing__card) {
			grid-template-columns: minmax(0, 1fr);
			grid-template-areas: 'media' 'body' 'facts' 'foot';
		}
		:where(.listing--layout-rows) .listing__body {
			padding-block-start: var(--so-space-md);
		}
		/* The price and its cue stand level; a cue that doesn't fit beside its price starts the next line. */
		:where(.listing--layout-rows) .listing__foot {
			align-items: center;
		}
		:where(.listing--layout-rows) .listing__cue {
			align-self: center;
			margin-inline-start: 0;
		}
	}
	@media (min-width: 768px) {
		:where(.listing--layout-rows.listing--slots-4) .listing__facts {
			grid-template-columns: repeat(4, minmax(0, 1fr));
			grid-template-rows: auto;
		}
		/* Four in one line: the rules at the second and fourth column lines, then the third. */
		:where(.listing--layout-rows.listing--slots-4) .listing__facts::before {
			grid-area: 1 / 2 / 2 / 4;
			border-block-start: 0;
			border-inline: 1px solid var(--listing-rule);
		}
		:where(.listing--layout-rows.listing--slots-4) .listing__facts::after {
			grid-area: 1 / 3 / 2 / 4;
		}
		:where(.listing--layout-rows.listing--slots-4) .listing__fact:where(.listing__fact--3, .listing__fact--4) {
			grid-row: 1;
		}
		:where(.listing--layout-rows.listing--slots-4) .listing__fact:where(.listing__fact--3) {
			grid-column: 3;
			padding-inline-start: var(--so-space-xs);
		}
		:where(.listing--layout-rows.listing--slots-4) .listing__fact:where(.listing__fact--4) {
			grid-column: 4;
		}
		:where(.listing--layout-rows) :where(.listing__item) :global(.listing__card) {
			grid-template-columns: minmax(0, calc((100% - var(--so-space-xl)) * 2 / 5 * var(--listing-picture-scale) / 100)) minmax(0, 1fr);
			grid-template-areas: 'media body' 'media facts' 'media foot';
			grid-template-rows: auto auto 1fr;
			column-gap: var(--so-space-xl);
		}
		/* Four facts need the width, so the picture leading a tablet row is smaller and sets less of its height. */
		:where(.listing--layout-rows.listing--slots-4) :where(.listing__item) :global(.listing__card) {
			grid-template-columns: minmax(0, calc((100% - var(--so-space-xl)) / 3 * var(--listing-picture-scale) / 100)) minmax(0, 1fr);
		}
		:where(.listing--layout-rows) .listing__foot {
			align-self: end;
		}
	}
	/*
	 * From a desktop a row is a spread: a large picture at the start, the name and the summary beside it, the price and its
	 * cue at the end edge, and the facts in one ruled band along the picture's foot. The columns are the same in every row,
	 * so each fact still reads down from row to row.
	 */
	@media (min-width: 1024px) {
		.listing:where(.listing--layout-rows) {
			--listing-picture-track: 11;
			--listing-picture-total: 25;
		}
		.listing:where(.listing--layout-rows.listing--slots-4) {
			--listing-picture-track: 9;
			--listing-picture-total: 23;
		}
		:where(.listing--layout-rows) .listing__item {
			padding-block: var(--so-space-xl);
		}
		/* A plan is read, not glanced at: it takes two thirds of the row, and everything else is one column beside it. */
		.listing__item:where(.listing--layout-rows .listing__item--plan) {
			--listing-picture-track: 17;
			--listing-picture-total: 26;
			--listing-words: minmax(0, 9fr);
		}
		:where(.listing--layout-rows) :where(.listing__item) :global(.listing__card) {
			--listing-lead: minmax(0, calc((100% - 2 * var(--so-space-2xl)) * var(--listing-picture-track) / var(--listing-picture-total) * var(--listing-picture-scale) / 100));
			grid-template-columns: var(--listing-lead) var(--listing-words, minmax(0, 8fr)) var(--listing-end, minmax(0, 6fr));
			grid-template-areas: 'media body foot' 'media facts facts';
			grid-template-rows: 1fr auto;
			column-gap: var(--so-space-2xl);
		}
		/* A drawing is tall, so the words, the particulars and the price run down beside it together. */
		:where(.listing--layout-rows) :where(.listing__item--plan) :global(.listing__card:where(:nth-child(n))) {
			grid-template-areas: 'media body' 'media facts' 'media foot';
			--listing-lead: minmax(0, min(67%, calc((100% - var(--so-space-xl)) * var(--listing-picture-track) / var(--listing-picture-total) * var(--listing-picture-scale) / 100)));
			grid-template-columns: var(--listing-lead) var(--listing-words);
			grid-template-rows: auto auto 1fr;
			column-gap: var(--so-space-xl);
			row-gap: 0;
		}
		.listing__facts:where(.listing--layout-rows .listing__item--plan *):where(:nth-child(n)) {
			align-self: start;
			margin-block-start: var(--so-space-lg);
		}
		/* A row is compared on its particulars, so from a desktop up they are read at the page's size. */
		.listing__fact-value:where(.listing--layout-rows *) {
			font-size: var(--so-text-body-size);
			line-height: var(--so-text-body-line-height);
		}
		:where(.listing--layout-rows) .listing__title {
			font-size: calc(var(--so-text-h2-size) * 0.86);
			line-height: var(--so-text-h2-line-height);
			letter-spacing: var(--so-text-h2-tracking);
		}
		:where(.listing--layout-rows) .listing__summary {
			margin-block-start: var(--so-space-xs);
			font-family: var(--so-text-body-family);
			font-size: var(--so-text-body-size);
			line-height: var(--so-text-body-line-height);
			font-weight: var(--so-text-body-weight);
			letter-spacing: var(--so-text-body-tracking);
		}
		:where(.listing--layout-rows) .listing__facts {
			align-self: end;
			margin-block-end: 0;
		}
		:where(.listing--layout-rows) .listing__foot {
			flex-direction: column;
			align-items: flex-end;
			align-self: start;
			gap: var(--so-space-xs);
			padding-block: 0;
			text-align: end;
		}
		:where(.listing--layout-rows) .listing__cue {
			align-self: flex-end;
			margin-inline-start: 0;
		}
		.listing__foot:where(.listing--layout-rows .listing__item--plan *):where(:nth-child(n)) {
			align-items: flex-start;
			padding-block-start: var(--so-space-lg);
			text-align: start;
		}
		.listing__cue:where(.listing--layout-rows .listing__item--plan *):where(:nth-child(n)) {
			align-self: flex-start;
		}
	}

	/*
	 * Column: each entry's particulars, price and cue stand on the site's key colour, which runs unbroken down the end of
	 * the window from the first entry to the last (under an introduction on the same colour, from the top of the page).
	 * Below a desktop the colour is a band across the foot of each entry.
	 */
	.listing:where(.listing--layout-column) {
		padding: 0;
	}
	.listing__inner:where(.listing--layout-column *) {
		container-type: inline-size;
		max-width: none;
		--listing-edge: max(var(--so-container-gutter), calc((100cqw - var(--so-container-content)) / 2));
	}
	:is(.listing__intro, .listing__actions):where(.listing--layout-column *) {
		padding-block: var(--so-space-xl);
		padding-inline: var(--listing-edge);
	}
	.listing__list:where(.listing--layout-column *) {
		grid-template-columns: minmax(0, 1fr);
		gap: 0;
	}
	.listing__item:where(.listing--layout-column *) {
		display: block;
		border-block-start: 1px solid var(--listing-rule);
	}
	:where(.listing--layout-column .listing__item) :global(.listing__card) {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		grid-template-rows: none;
		gap: 0;
	}
	.listing__media:where(.listing--layout-column *) {
		margin-block-start: var(--so-space-lg);
		margin-inline: var(--listing-edge);
	}
	.listing__body:where(.listing--layout-column *) {
		padding-block: var(--so-space-md);
		padding-inline: var(--listing-edge);
	}
	.listing__status:where(.listing--layout-column *) {
		position: static;
		align-self: flex-start;
		max-width: 100%;
		padding: 0;
		background: none;
		color: currentColor;
	}
	:is(.listing__facts, .listing__foot):where(.listing--layout-column *) {
		--listing-rule: color-mix(in srgb, var(--so-color-key-text, var(--so-color-text)) 28%, transparent);
		--listing-muted: var(--so-color-key-text, var(--so-color-text));
		--listing-accent: var(--so-color-key-text, var(--so-color-brand));
		margin: 0;
		padding-inline: var(--listing-edge);
		border-block: 0;
		background: var(--so-color-key, var(--so-color-surface-alt));
		color: var(--so-color-key-text, var(--so-color-text));
	}
	.listing__facts:where(.listing--layout-column *) {
		padding-block-start: var(--so-space-xs);
	}
	.listing__foot:where(.listing--layout-column *) {
		padding-block: var(--so-space-xs) var(--so-space-md);
	}
	.listing__cue:where(.listing--layout-column *) {
		margin-inline-start: 0;
	}
	@media (min-width: 768px) {
		:where(.listing--layout-column .listing__item) :global(.listing__card) {
			grid-template-columns: minmax(0, calc(100% * 9 / 20 * var(--listing-picture-scale) / 100)) minmax(0, 1fr);
		}
		.listing__media:where(.listing--layout-column *) {
			margin-block: var(--so-space-lg);
			margin-inline: var(--listing-edge) 0;
		}
		.listing__body:where(.listing--layout-column *) {
			align-self: center;
			padding-inline: var(--so-space-lg) var(--listing-edge);
		}
		:is(.listing__facts, .listing__foot):where(.listing--layout-column *) {
			grid-column: 1 / -1;
		}
	}
	@media (min-width: 1024px) {
		:where(.listing--layout-column .listing__item) :global(.listing__card) {
			grid-template-columns: minmax(0, calc(100% / 3 * var(--listing-picture-scale) / 100)) minmax(0, 1fr) minmax(0, 1fr);
			grid-template-rows: auto 1fr;
		}
		.listing__media:where(.listing--layout-column *) {
			grid-row: 1 / span 2;
			margin-block: var(--so-space-xl);
		}
		.listing__body:where(.listing--layout-column *) {
			grid-row: 1 / span 2;
			align-self: start;
			padding-block: var(--so-space-xl);
			padding-inline: var(--so-space-xl);
		}
		.listing__title:where(.listing--layout-column *) {
			font-size: calc(var(--so-text-h2-size) * 0.86);
			line-height: var(--so-text-h2-line-height);
		}
		.listing__summary:where(.listing--layout-column *) {
			margin-block-start: var(--so-space-xs);
			font-size: var(--so-text-body-size);
			line-height: var(--so-text-body-line-height);
		}
		:is(.listing__facts, .listing__foot):where(.listing--layout-column *) {
			grid-column: 3;
			padding-inline: var(--so-space-xl) var(--listing-edge);
		}
		.listing__facts:where(.listing--layout-column *) {
			padding-block-start: var(--so-space-lg);
		}
		.listing__fact-value:where(.listing--layout-column *) {
			font-size: var(--so-text-body-size);
			line-height: var(--so-text-body-line-height);
		}
		.listing__foot:where(.listing--layout-column *) {
			align-items: flex-end;
			align-content: flex-end;
			padding-block: var(--so-space-md) var(--so-space-lg);
		}
	}

	/* Keep the opening photograph inside its own frame, with the credit below. */
	.listing__frame {
		overflow: clip;
	}
	.listing__scene {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: var(--so-space-xs);
	}
	.listing__opening {
		grid-column: 1 / -1;
		min-inline-size: 0;
		padding-block-end: var(--so-space-2xl);
	}
	:where(.listing__opening) :global(.listing__spread) {
		display: block;
	}
	.listing__opening:where(.listing--layout-column *) {
		padding-inline: var(--listing-edge);
		padding-block-start: var(--so-space-lg);
	}
	:where(.listing__scene) :global(.listing__view) {
		display: block;
		inline-size: 100%;
		block-size: auto;
		aspect-ratio: 5 / 4;
		object-fit: cover;
	}
	:where(.listing--fit) :global(.listing__view) {
		object-fit: contain;
	}
	:where(.listing__opening--closed) :global(.listing__view) {
		filter: grayscale(0.85);
		opacity: 0.72;
	}
	.listing__tell {
		--listing-line-split: 8;
		--listing-line-gap: var(--so-space-2xl);
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: var(--so-space-md) var(--listing-line-gap);
		padding-block-start: var(--so-space-md);
	}
	.listing__line {
		font-family: var(--so-text-display-family);
		font-size: calc(var(--so-text-display-size) * 0.86);
		font-weight: var(--so-text-display-weight);
		line-height: var(--so-text-display-line-height);
		letter-spacing: var(--so-text-display-tracking);
		text-wrap: balance;
		overflow-wrap: anywhere;
	}
	.listing__line:where(.listing__line--summary) {
		font-family: var(--so-text-h2-family);
		font-size: var(--so-text-h2-size);
		font-weight: var(--so-text-h2-weight);
		line-height: var(--so-text-h2-line-height);
		letter-spacing: var(--so-text-h2-tracking);
		max-inline-size: 36ch;
	}
	.listing__terms {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		min-inline-size: 0;
		overflow-wrap: anywhere;
	}
	.listing__name {
		font-family: var(--so-text-h3-family);
		font-size: var(--so-text-h3-size);
		font-weight: var(--so-text-h3-weight);
		line-height: var(--so-text-h3-line-height);
		letter-spacing: var(--so-text-h3-tracking);
	}
	:is(.listing__where, .listing__sums, .listing__standing) {
		font-family: var(--so-text-small-family);
		font-size: var(--so-text-small-size);
		line-height: var(--so-text-small-line-height);
	}
	.listing__where {
		color: var(--listing-muted);
	}
	.listing__sums {
		display: flex;
		flex-wrap: wrap;
		gap: var(--so-space-xs) var(--so-space-md);
		margin-block: var(--so-space-xs);
	}
	.listing__sum {
		display: flex;
		min-inline-size: 0;
		gap: var(--so-space-xs);
	}
	.listing__sum > dt {
		color: var(--listing-muted);
	}
	.listing__sum > dd {
		margin: 0;
		font-weight: var(--so-text-button-weight);
		font-variant-numeric: lining-nums tabular-nums;
	}
	.listing__standing {
		display: flex;
		align-items: center;
		gap: var(--so-space-xs);
		font-weight: var(--so-text-button-weight);
	}
	.listing__standing::before {
		content: '';
		flex: none;
		inline-size: 0.6em;
		block-size: 0.6em;
		border: 1px solid currentColor;
		background: currentColor;
	}
	.listing__standing:where(.listing__standing--pending)::before {
		background: linear-gradient(135deg, currentColor 50%, transparent 50%);
	}
	.listing__standing:where(.listing__standing--closed)::before {
		background: transparent;
	}
	.listing__standing:where(.listing__standing--stage)::before {
		display: none;
	}
	.listing__cue:where(.listing__terms *) {
		align-self: flex-start;
		margin-inline-start: 0;
	}
	@media (hover: hover) {
		:where(:global(a.listing__spread:hover)) :is(.listing__name, .listing__cue) {
			text-decoration: underline;
			text-underline-offset: 0.2em;
			text-decoration-thickness: 1px;
		}
	}
	@media (min-width: 768px) {
		:where(.listing__scene) :global(.listing__view) {
			aspect-ratio: 7 / 3;
		}
		.listing__tell:where(:has(> .listing__line)) {
			grid-template-columns: minmax(0, calc((100% - var(--listing-line-gap)) * var(--listing-line-split) / 12)) minmax(0, 1fr);
		}
	}
	/* Inside a narrow card, keep each label beside its value. This follows enlarged text too. */
	@container (max-width: 16.99rem) {
		.listing__facts::before,
		.listing__facts::after {
			content: none;
		}
		.listing__fact {
			grid-column: 1 / -1;
			grid-row: auto / span 2;
			display: grid;
			grid-template-columns: minmax(0, 2fr) minmax(0, 3fr);
			align-items: baseline;
			padding-inline: 0;
		}
		.listing__fact:where(:not(:first-child)) {
			border-block-start: 1px solid var(--listing-rule);
		}
	}
	/*
	 * Beside the name, on a phone: the picture takes two fifths of the entry, at a squarer crop, beside its status, kind,
	 * name and summary; the facts and the price with its cue run under both. The picture's label stands under it, and the
	 * status above the name.
	 */
	@media (max-width: 767.98px) {
		.listing__item:where(.listing__item--beside) {
			display: block;
			grid-row: auto;
		}
		:where(.listing__item--beside) :global(.listing__card) {
			display: grid;
			grid-row: auto;
			grid-template-columns: minmax(0, calc((100% - var(--so-space-md)) * 2 / 5 * var(--listing-picture-scale) / 100)) minmax(0, 1fr);
			grid-template-rows: auto;
			grid-template-areas: 'media body' 'facts facts' 'foot foot';
			column-gap: var(--so-space-md);
			align-items: start;
		}
		/* Whichever is taller, the picture with its label or the words, holds the facts off by the same space. */
		.listing__media:where(.listing__item--beside *) {
			grid-area: media;
			aspect-ratio: 1;
			margin-block-end: var(--so-space-md);
		}
		/*
		 * A label stands under the small picture rather than over it. A label that sits on the picture's corner from a
		 * tablet up gets there by laying the picture itself out at the frame's ratio (the square, or the one the Picture
		 * frame is given), so the entry's markup is the same at every width; the frame keeps that ratio and grows to hold
		 * the label. A <picture> lays out no box of its own, so the ratio is passed through it.
		 */
		.listing__media:where(.listing__item--beside *):where(:has(> .listing__image-label)) {
			display: flex;
			flex-direction: column;
			gap: var(--so-space-xs);
			background: none;
		}
		.listing__media:where(.listing__item--beside .listing__media--labelled) {
			aspect-ratio: auto;
		}
		:where(.listing__item--beside .listing__media:has(> .listing__image-label)) > :global(picture),
		:where(.listing__item--beside .listing__media:has(> .listing__image-label)) > :global(.listing__image),
		:where(.listing__item--beside .listing__media:has(> .listing__image-label)) > :global(picture > .listing__image) {
			aspect-ratio: inherit;
		}
		:where(.listing__item--beside .listing__media:has(> .listing__image-label)) > :global(.listing__image),
		:where(.listing__item--beside .listing__media:has(> .listing__image-label)) > :global(picture > .listing__image) {
			position: static;
			flex: none;
			height: auto;
			background: color-mix(in srgb, currentColor 7%, transparent);
		}
		.listing__image-label:where(.listing__item--beside *) {
			position: static;
			max-width: 100%;
			padding: 0;
			background: none;
			color: var(--listing-muted);
			font-size: var(--so-text-eyebrow-size);
			text-wrap: balance;
		}
		.listing__crop:where(.listing__item--beside *) {
			aspect-ratio: 1;
		}
		.listing__body:where(.listing__item--beside *) {
			grid-area: body;
			padding-block: 0 var(--so-space-md);
		}
		.listing__status:where(.listing__item--beside *) {
			position: static;
			align-self: flex-start;
			max-width: 100%;
			padding: 0;
			background: none;
			color: currentColor;
		}
		.listing__facts:where(.listing__item--beside *) {
			grid-area: facts;
		}
		.listing__foot:where(.listing__item--beside *) {
			grid-area: foot;
			flex-flow: row wrap;
			align-items: center;
		}
		.listing__cue:where(.listing__item--beside *) {
			align-self: center;
			margin-inline-start: 0;
		}
	}
</style>
