<script>
	/**
	 * Posts: one large story and a working rail beside it. The strong move is the Lead layout, a magazine cover made of
	 * HTML: the illustration runs off the page's edge, the headline stands on a flat panel of cover ink printed straight
	 * under it, and a narrow rail of compact stories fills the column beside them, two supporting stories below. Feature
	 * keeps the same two levels with every other story in the rail, and no panel: a topic's section on a front page, or,
	 * with square art, an opening whose picture fills one side of the screen. Either way the large story can stand at the
	 * start or the end. With a heading over it the group stays inside the page's columns; without one it is the page's
	 * opening and bleeds. The other layouts are the same stories at other densities and all hang from 1px rules, so each
	 * one is complete with no picture: Rows (kicker, title, deck, byline and date, with a thumbnail when there is one: a
	 * landscape, a square, or a book's upright cover at the start), Ledger (the date at the start, for an archive), Grid
	 * (3:2 covers), Text (headlines only) and Chequerboard (from edge to edge, a picture then a square of cover ink with
	 * its headline, the next story the other way about).
	 *
	 * Studio fills `items` from the collection, category, tag and count chosen; the component draws what an entry
	 * has and nothing it lacks (no empty wrappers, no stray separators). The whole card is the title's link: the title
	 * link stretches over the card, so a picture or a deck needs no link of its own, and the Read more cue (shown when
	 * asked) is left out of the Tab order and hidden from screen readers, which hear the title's link once.
	 */
	import { has, isDate } from '../runtime/util.js';
	import SoImage from '../runtime/Image.svelte';
	import SoLink from '../runtime/Link.svelte';

	let {
		eyebrow = 'Field Notes Quarterly',
		heading = 'Latest stories',
		headingLevel = 'h2',
		lead = '',
		railLabel = 'Latest',
		leadLabel = '',
		collection = '',
		category = '',
		tag = '',
		count = 6,
		skip = 0,
		topic = '',
		limit = 0,
		leaveOut = undefined,
		leaveOutAlso = undefined,
		hideWhenEmpty = false,
		emptyText = 'Nothing has been published here yet.',
		columns = '3',		showImage = true,
		showWholeImages = false,
		showExcerpt = true,
		fullExcerpts = false,
		showWaveform = true,
		showDate = true,
		showAuthor = true,
		showCategories = true,
		showReadMore = false,
		readMoreLabel = 'Read more',
		actionLabel = '',
		actionLink = undefined,
		items = [],
		variant_tone = 'default',
		variant_layout = 'rows',
		variant_thumbnail = 'landscape',
		variant_cover = 'first',
		variant_side = 'start',
		variant_rail = 'beside',
		variant_numbers = 'none',
		so_editing,
		so_eager,
		so_text,
		so_o = undefined,
		so_id = undefined,
		so_appear = undefined,
		so_stagger = undefined,
		class: className = ''
	} = $props();

	const uid = $props.id();
	// `skip` leaves out the first entries, for a list placed under a section that already features them; `leaveOut`
	// and `leaveOutAlso` leave out entries the page already links to (an entry page's previous and next), and `limit`
	// keeps the most shown after them, so a list can ask for a few more than it shows and still show that many.
	// `topic` then keeps the entries filed first under that topic: a topic's section under a lead group reads the whole
	// collection in the group's order and skips as many as the group shows, so it holds exactly the stories the group
	// leaves out, whichever story leads, and a story filed under two topics goes to the section of its first.
	const hrefOf = (link) => (link && typeof link === 'object' && typeof link.href === 'string' ? link.href : '');
	const leftOut = $derived(new Set([hrefOf(leaveOut), hrefOf(leaveOutAlso)].filter(Boolean)));
	const named = (text) => String(text ?? '').trim().toLocaleLowerCase();
	// A row names its categories by label, in the order they were assigned, joined by ", ", so a label with a comma of
	// its own (an imported "Streets, Culture") cannot be told from two. Both the row's first category and the topic are
	// read up to their first comma: each story then has one key, and lands in one topic's section at most.
	const firstName = (text) => named(String(text ?? '').split(',')[0]);
	const filedFirstUnder = (item, name) => firstName(item.category) === name;
	const skipped = $derived(Math.max(0, Math.floor(Number(skip) || 0)));
	const afterSkip = $derived(
		(items ?? [])
			.filter((item) => has(item.pageLink) && has(item.title) && !leftOut.has(hrefOf(item.pageLink)))
			.slice(skipped)
	);
	const entries = $derived.by(() => {
		const kept = afterSkip.filter((item) => !has(topic) || filedFirstUnder(item, firstName(topic)));
		const most = Math.floor(Number(limit) || 0);
		return most > 0 ? kept.slice(0, most) : kept;
	});
	// A topic is matched by its name, so renaming it in Content empties the section: in Edit it says why, where stories
	// were left after skipping but none is filed first under the name given (renamed, or every one of its stories is
	// already higher up the page). A published page shows nothing of it.
	const unmatched = $derived(so_editing && has(topic) && entries.length === 0 && afterSkip.length > 0);
	/**
	 * Each story's headline sits one level below the section's heading (Heading 6 at most), so the outline skips none;
	 * with no heading shown, the stories' headlines take the heading's own level. In the Lead layout only the lead
	 * story does, and the supporting and rail stories sit one below it, so a front page can make its lead headline the
	 * page's one Heading 1.
	 */
	const level = $derived(Math.min(Number(/^h([1-6])$/.exec(headingLevel)?.[1] ?? 2) + (has(heading) ? 1 : 0), 6));
	const itemHeading = $derived(`h${level}`);
	const headingFor = (kind) => (kind === 'support' || kind === 'brief' ? `h${Math.min(level + 1, 6)}` : itemHeading);

	// The group's parts: the large story, up to two supporting stories (Lead alone has them), and the rest as the rail.
	const isLead = $derived(variant_layout === 'lead' || variant_layout === 'feature');
	const supports = $derived(variant_layout === 'lead' ? 2 : 0);
	const leadStory = $derived(isLead ? entries[0] : undefined);
	const supporting = $derived(isLead ? entries.slice(1, 1 + supports) : []);
	const rail = $derived(isLead ? entries.slice(1 + supports) : []);
	// With a rail, the lead group is two thirds of the width; without one (three stories or fewer) it spans it all.
	const railed = $derived(rail.length > 0);
	const feature = $derived(variant_layout === 'feature');

	const action = $derived(has(actionLabel) && (has(actionLink) || so_editing));
	const headed = $derived(has(eyebrow) || has(heading) || has(lead));
	// A group with no heading of its own opens the page: its picture runs off the edge and its headline takes the ink.
	const opener = $derived(isLead && !headed);
	// Where the large picture is cut to the height of what stands beside it, rather than keeping a shape of its own.
	const squareOpener = $derived(opener && feature && variant_thumbnail === 'square');
	const cropped = $derived(railed && (feature ? variant_rail !== 'under' && !(headed && variant_side === 'across') : opener));
	const inked = $derived(variant_layout === 'lead' && variant_cover !== 'none');
	// Rows, Ledger and Text hang the heading in a rail beside the list from desktop up; Lead and Grid keep it above.
	// A list whose heading is the page's own title opens the page: the title runs across it at the display size.
	const pageHead = $derived(headed && headingLevel === 'h1' && !['lead', 'feature'].includes(variant_layout));
	const hungHead = $derived(headed && !pageHead && ['rows', 'ledger', 'text'].includes(variant_layout));

	/**
	 * A numbered series: the number a title starts with is set apart from its words, so a list reads as an index. The
	 * title is the one place an episode's number is written, as the entry's page, its archive and its feed show it, so
	 * the list and the page always agree (siteorigin/studio-themes#333). It may be written as the reader says it
	 * ("Episode 7 The tide table", "Ep. 7 The tide table") or set off with punctuation ("7. The tide table",
	 * "Episode 7: The tide table", "#7 – The tide table"). A number set off by nothing ("3 rules for a notebook",
	 * "#1 mistake") or by a hyphen ("10 - 12 minutes") is part of the title, and so is any title with no number: it
	 * keeps its words, and its place in the column. Its words must start with a letter, a figure, a quote or a bracket,
	 * so the number never leaves a headline of punctuation alone.
	 */
	const NUMBERED = /^\s*(?:(?:(?:episode|ep|no)\.?\s*|#)?(\p{Nd}{1,4})\s*[.:·–—]|(?:episode|ep)\.?\s*(\p{Nd}{1,4}))\s+(?=\p{Cf}*[\p{L}\p{N}\p{Pi}\p{Ps}"'])/iu;
	const numbered = $derived(variant_numbers === 'title');
	const numberOf = (item) => {
		const match = numbered ? NUMBERED.exec(item.title) : null;
		return match?.[1] ?? match?.[2] ?? '';
	};
	// Size the index to the widest number in this run. An unnumbered story lines up with
	// its neighbours, but a run without numbers gets the entire column back.
	const digits = $derived((isLead ? rail : entries).reduce((width, item) => Math.max(width, numberOf(item).length), 0));
	/** A drawing of a voice, the same every time for one title. It is an ornament: nothing plays. */
	const waveform = (title) => {
		let seed = 7;
		for (const letter of String(title)) seed = (seed * 31 + letter.codePointAt(0)) % 2147483647;
		return Array.from({ length: 72 }, (_, i) => {
			seed = (seed * 48271) % 2147483647;
			const swell = 0.35 + 0.65 * Math.abs(Math.sin(i / 5.3 + (seed % 7) / 9));
			const half = Math.max(1.5, 19 * swell * (0.35 + 0.65 * (seed / 2147483647)));
			return `M${i * 5 + 1.5} ${(20 - half).toFixed(1)}v${(half * 2).toFixed(1)}`;
		}).join('');
	};

	// What each kind of card shows. A kind is where the story sits, not the layout: the Lead layout has three.
	const PICTURED = ['lead', 'support', 'brief', 'row', 'grid'];
	const DECKED = ['lead', 'support', 'brief', 'row', 'ledger', 'grid'];
	const SIZES = { brief: '(min-width: 56rem) 96px, 25vw', lead: '(min-width: 56rem) 68vw, 100vw', support: '(min-width: 56rem) 32vw, (min-width: 40rem) 50vw, 100vw', row: '(min-width: 56rem) 12rem, 30vw', grid: '(min-width: 56rem) 33vw, (min-width: 40rem) 50vw, 100vw' };
	const dated = (item) => showDate && has(item.dateLabel);
	// A section filtered to one topic names it in its heading, so its stories do not repeat it as a kicker each.
	const kickered = (item) => showCategories && !has(category) && !has(topic) && has(item.category);
	const authored = (item) => showAuthor && has(item.byline);
	// Three jackets still read as a set on a phone if only short names sit below
	// them. A long title, a missing picture or extra copy needs the whole row.
	const portraits = $derived(variant_layout === 'grid' && variant_thumbnail === 'portrait' &&
		columns === '3' && showImage && entries.length >= 3 && !(showReadMore && has(readMoreLabel)) &&
		entries.every(item => has(item.image) && item.title.length <= 26 && !dated(item) && !authored(item) &&
			!kickered(item) && !(fullExcerpts && showExcerpt && has(item.excerpt))));
	const kinds = (kind) => ({
		picture: showImage && PICTURED.includes(kind),
		deck: DECKED.includes(kind),
		kicker: kind !== 'text',
		more: ['lead', 'support', 'row', 'grid'].includes(kind)
	});
</script>

{#snippet when(item)}
	{#if isDate(item.date)}<time class="posts__date" datetime={item.date}>{item.dateLabel}</time>{:else}<span class="posts__date">{item.dateLabel}</span>{/if}
{/snippet}

{#snippet meta(item, kind)}
	{#if dated(item) || authored(item)}
		<p class={['posts__meta', so_o?.cardMeta]}>
			{#if kind === 'ledger'}
				{#if dated(item)}{@render when(item)}{/if}
				{#if authored(item)}<span class="posts__byline">{item.byline}</span>{/if}
			{:else}
				{#if authored(item)}<span class={['posts__byline', dated(item) && 'posts__byline--then']}>{item.byline}</span>{/if}
				{#if dated(item)}{@render when(item)}{/if}
			{/if}
		</p>
	{/if}
{/snippet}

{#snippet words(item, kind)}
	{@const show = kinds(kind)}
	{@const number = numberOf(item)}
	{@const inline = kind === 'grid' || kind === 'support'}
	{#if kind === 'lead' && has(leadLabel)}<p data-so-text={so_text?.('leadLabel')} class="posts__lead-label">{leadLabel}</p>{/if}
	{#if show.kicker && kickered(item)}<p class={['posts__category', so_o?.cardCategory]}>{item.category}</p>{/if}
	{#if numbered && kind === 'lead' && (number || showWaveform)}
		<div class="posts__cue" aria-hidden="true">
			{#if number}<p class="posts__number">{number}</p>{/if}
			{#if showWaveform}
				<svg class={['posts__wave', so_o?.waveform]} viewBox="0 0 360 40" preserveAspectRatio="none"><path d={waveform(item.title)} /></svg>
			{/if}
		</div>
	{/if}
	<svelte:element this={headingFor(kind)} class="posts__headline">
		<SoLink link={item.pageLink} appearance="plain" aria-label={number ? item.title : undefined} class={['posts__title', so_o?.cardTitle]}>
			{#if number && inline}<bdi class="posts__index">{number}.</bdi>{' '}{/if}{number ? item.title.replace(NUMBERED, '') : item.title}
		</SoLink>
	</svelte:element>
	{#if kind === 'row'}{@render meta(item, kind)}{/if}
	{#if show.deck && showExcerpt && has(item.excerpt)}<p class={['posts__text', so_o?.cardText]}>{item.excerpt}</p>{/if}
	{#if kind !== 'ledger' && kind !== 'row'}{@render meta(item, kind)}{/if}
	{#if show.more && showReadMore && has(readMoreLabel)}
		<span aria-hidden="true" class={['posts__more', so_o?.cardReadMore]}>{readMoreLabel}</span>
	{/if}
{/snippet}

{#snippet card(item, kind)}
	{@const show = kinds(kind)}
	{@const picture = show.picture && has(item.image)}
	{@const number = numberOf(item)}
	{@const indexed = digits > 0 && ['row', 'brief', 'ledger', 'text'].includes(kind)}
	<article
		class={['posts__card', `posts__card--${kind}`, indexed && 'posts__card--numbered', picture && 'posts__card--pictured', isLead && !railed && 'posts__card--open', so_o?.card]}
		data-digits={indexed ? digits : undefined}
	>
		{#if kind === 'ledger'}{@render meta(item, kind)}{/if}
		{#if picture}<SoImage image={item.image} sizes={SIZES[kind]} eager={so_eager && item === entries[0]} class={['posts__image', so_o?.cardImage, kind === 'lead' && cropped && so_o?.openingImage]} />{/if}
		{#if indexed && number}<p class="posts__number" aria-hidden="true">{number}</p>{/if}
		<div class={['posts__body', so_o?.cardBody]}>
			{@render words(item, kind)}
		</div>
	</article>
{/snippet}

<!-- The Feature layout's large story: its picture and its words are each a column of the group, beside the others. -->
{#snippet featured(item)}
	{@const picture = showImage && has(item.image)}
	<article class={['posts__card', 'posts__card--lead', picture && 'posts__card--pictured', !railed && 'posts__card--open']}>
		{#if picture}
			<SoImage
				image={item.image}
				sizes={SIZES.lead}
				eager={so_eager}
				class={['posts__image', so_o?.cardImage, squareOpener ? so_o?.coverImage : so_o?.leadImage]}
			/>
		{/if}
		<div class={['posts__body', so_o?.cardBody, so_o?.leadText]}>
			{@render words(item, 'lead')}
		</div>
	</article>
{/snippet}

<!-- A list that asks to be hidden while empty (more from a collection with nothing more in it, or every entry already
     linked from the page) is left out whole; otherwise it keeps its heading and empty state. -->
{#if entries.length > 0 || (!hideWhenEmpty && (headed || has(emptyText))) || so_editing}
	<section
		class={[
			'posts',
			'so-section',
			`posts--tone-${variant_tone}`,
			`posts--layout-${variant_layout}`,
			`posts--thumbnail-${variant_thumbnail}`,
			`posts--columns-${columns}`,
			`posts--side-${variant_side}`,
			variant_rail === 'under' && variant_layout === 'feature' && 'posts--under',
			fullExcerpts && 'posts--full',
			portraits && 'posts--portraits',
			showWholeImages && 'posts--whole',
			inked && `posts--cover-${variant_cover}`,
			opener && 'posts--opener',
			isLead && 'posts--group',
			headed && 'posts--headed',
			railed && 'posts--railed',
			hungHead && 'posts--hung',
			pageHead && 'posts--page',
			so_o?.root,
			className
		]}
		id={so_id} data-appear={so_appear} data-appear-stagger={so_stagger}
	>
		<div class={['posts__inner', so_o?.container]}>
			{#if headed}
				<div class={['posts__head', so_o?.headingRail]}>
					{#if has(eyebrow)}<p data-so-text={so_text?.('eyebrow')} class={['posts__eyebrow', so_o?.eyebrow]}>{eyebrow}</p>{/if}
					{#if has(heading)}
						<svelte:element this={headingLevel} data-so-text={so_text?.('heading')} class={['posts__heading', so_o?.heading]}>{heading}</svelte:element>
					{/if}
					{#if has(lead)}<p data-so-text={so_text?.('lead')} class={['posts__lead', so_o?.lead]}>{lead}</p>{/if}
				</div>
			{/if}
			{#if entries.length > 0}
				{#if isLead}
					<div class={['posts__stories', so_o?.stories]}>
						{#if feature}
							{@render featured(leadStory)}
						{:else}
							<div class={['posts__item', 'posts__item--lead', so_o?.leadArea]}>{@render card(leadStory, 'lead')}</div>
						{/if}
						{#if supporting.length > 0}
							<ul class={['posts__list', 'posts__list--grouped', supporting.length === 1 && 'posts__list--solo', so_o?.list]}>
								{#each supporting as item (item.id)}
									<li class="posts__item posts__item--support">{@render card(item, 'support')}</li>
								{/each}
							</ul>
						{/if}
						{#if rail.length > 0}
							<section class={['posts__rail', so_o?.rail]} aria-labelledby={has(railLabel) ? `${uid}-rail` : undefined}>
								{#if has(railLabel)}<p id="{uid}-rail" data-so-text={so_text?.('railLabel')} class={['posts__rail-label', so_o?.railLabel]}>{railLabel}</p>{/if}
								<ul class={['posts__list', 'posts__list--rail', supporting.length > 0 ? so_o?.railList : so_o?.list]}>
									{#each rail as item (item.id)}
										<li class="posts__item">{@render card(item, 'brief')}</li>
									{/each}
								</ul>
							</section>
						{/if}
					</div>
				{:else}
					<div class={['posts__run', so_o?.storyList]}>
						<ul class={['posts__list', so_o?.list]}>
							{#each entries as item (item.id)}
								<li class="posts__item">{@render card(item, variant_layout === 'rows' ? 'row' : variant_layout === 'board' ? 'grid' : variant_layout)}</li>
							{/each}
						</ul>
					</div>
				{/if}
			{:else if unmatched}
				<p class="posts__empty">No story {skipped > 0 ? `after the first ${skipped} ` : ''}is filed first under “{topic}”{hideWhenEmpty ? ', so this section is left off the page' : ''}. If the topic has a new name, give it under Then only this topic.</p>
			{:else if has(emptyText)}
				<!-- Nothing to list yet: a plain line in the list's place. A lead group with no heading of its own gives it the
				     heading's level, so a front page whose collection is still empty keeps its one main heading. -->
				{#if isLead && !has(heading)}
					<svelte:element this={headingLevel} data-so-text={so_text?.('emptyText')} class="posts__empty posts__empty--title">{emptyText}</svelte:element>
				{:else}
					<p data-so-text={so_text?.('emptyText')} class="posts__empty">{emptyText}</p>
				{/if}
			{/if}
			{#if action && entries.length > 0}
				<p class="posts__action">
					<SoLink data-so-text={so_text?.('actionLabel')} link={actionLink} appearance="text" class={['posts__action-link', so_o?.action]}>{actionLabel}</SoLink>
				</p>
			{/if}
		</div>
	</section>
{:else if so_id}
	<span id={so_id}></span>
{/if}

<style>
	/*
	 * The section is the container its layouts answer to, so a story group placed in a narrow column folds the way a
	 * phone does. Each tone sets its ground and the three colours the rest reads: the rule, the muted text, the kicker.
	 */
	.posts {
		align-content: center;
		container: posts / inline-size;
		padding-block: var(--so-space-section);
		--posts-gutter: var(--so-container-gutter);
		padding-inline: var(--posts-gutter);
	}
	:where(.posts--tone-default, .posts--tone-muted) {
		color: var(--so-color-text);
		--posts-ink: var(--so-color-text);
		--posts-rule: var(--so-color-border);
		--posts-muted: var(--so-color-muted);
		--posts-kicker: var(--so-color-brand);
	}
	:where(.posts--tone-default) {
		background-color: var(--so-color-background);
	}
	:where(.posts--tone-muted) {
		background-color: var(--so-color-surface-alt);
	}
	:where(.posts--tone-inverse) {
		background-color: var(--so-color-inverse);
		color: var(--so-color-on-inverse);
		--posts-ink: var(--so-color-on-inverse);
		--posts-rule: color-mix(in srgb, currentColor 26%, transparent);
		--posts-muted: color-mix(in srgb, currentColor 74%, transparent);
		--posts-kicker: var(--so-color-accent);
	}

	.posts__inner {
		--posts-heading-split: 3;
		--posts-thumbnail: 100;
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		row-gap: var(--so-space-lg);
		max-width: var(--so-container-content);
		margin-inline: auto;
	}

	/* The section head: a strong rule, then the kicker, the heading and the deck. */
	.posts__head {
		display: grid;
		row-gap: var(--so-space-xs);
		align-content: start;
		padding-block-start: var(--so-space-sm);
		border-block-start: 1px solid currentColor;
	}
	.posts__eyebrow {
		font-family: var(--so-text-eyebrow-family);
		font-size: var(--so-text-eyebrow-size);
		line-height: var(--so-text-eyebrow-line-height);
		font-weight: var(--so-text-eyebrow-weight);
		letter-spacing: var(--so-text-eyebrow-tracking);
		text-transform: var(--so-text-eyebrow-transform);
		color: var(--posts-kicker);
	}
	.posts__heading {
		font-family: var(--so-text-h2-family);
		font-size: var(--so-text-h2-size);
		line-height: var(--so-text-h2-line-height);
		font-weight: var(--so-text-h2-weight);
		letter-spacing: var(--so-text-h2-tracking);
		text-transform: var(--so-text-h2-transform);
	}
	.posts__lead {
		max-width: 32em;
		font-family: var(--so-text-lead-family);
		font-size: var(--so-text-lead-size);
		line-height: var(--so-text-lead-line-height);
		font-weight: var(--so-text-lead-weight);
		letter-spacing: var(--so-text-lead-tracking);
		color: var(--posts-muted);
	}

	/* The stories. */
	.posts__list {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		column-gap: var(--so-space-lg);
		row-gap: var(--so-space-lg);
	}
	.posts__item,
	.posts__run {
		min-width: 0;
	}
	/* A list of rows, a ledger or headlines is one ruled run: its closing rule is the last row's. */
	:where(.posts--layout-rows, .posts--layout-ledger, .posts--layout-text) .posts__list {
		row-gap: 0;
		border-block-end: 1px solid var(--posts-rule);
	}

	.posts__card {
		position: relative;
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		align-content: start;
		min-block-size: 2.75rem;
		row-gap: var(--so-space-sm);
		padding-block-start: var(--so-space-md);
		border-block-start: 1px solid var(--posts-rule);
	}
	.posts__body {
		display: flex;
		flex-direction: column;
		gap: var(--so-space-xs);
		min-width: 0;
	}
	:where(.posts__card) :global(.posts__image) {
		width: 100%;
		height: auto;
		aspect-ratio: 3 / 2;
		object-fit: cover;
		border-radius: var(--so-radius-sm);
	}
	/* Square row pictures, for cover art (an episode's, an edition's) that the archive shows square too. Art is shown whole,
	   so a wide picture among the squares keeps both its ends. */
	:where(.posts--thumbnail-square .posts__card--row) :global(.posts__image) {
		aspect-ratio: 1;
		object-fit: contain;
		object-position: top;
	}

	/* What the large story is ("Latest episode"), printed as a square tab of ink over its kicker. */
	.posts__lead-label {
		grid-column: 1 / -1;
		justify-self: start;
		align-self: flex-start;
		padding: var(--so-space-2xs) var(--so-space-sm);
		background-color: var(--so-surface-ink, var(--so-color-brand));
		color: var(--so-surface-ink-text, var(--so-color-on-brand));
		font-family: var(--so-text-eyebrow-family);
		font-size: var(--so-text-eyebrow-size);
		line-height: var(--so-text-eyebrow-line-height);
		font-weight: var(--so-text-eyebrow-weight);
		letter-spacing: var(--so-text-eyebrow-tracking);
	}
	.posts__category {
		font-family: var(--so-text-eyebrow-family);
		font-size: var(--so-text-eyebrow-size);
		line-height: var(--so-text-eyebrow-line-height);
		font-weight: var(--so-text-eyebrow-weight);
		letter-spacing: var(--so-text-eyebrow-tracking);
		text-transform: var(--so-text-eyebrow-transform);
		color: var(--posts-kicker);
	}

	/* The headline: the title's link, stretched over the whole card. */
	.posts__headline {
		min-width: 0;
		font-family: var(--so-text-h3-family);
		font-size: var(--so-text-h3-size);
		line-height: var(--so-text-h3-line-height);
		font-weight: var(--so-text-h3-weight);
		letter-spacing: var(--so-text-h3-tracking);
	}
	:where(.posts__card) :global(.posts__title) {
		display: block;
		color: inherit;
		text-decoration: none;
		text-wrap: balance;
	}
	:where(.posts__card) :global(.posts__title)::after {
		content: '';
		position: absolute;
		inset: 0;
	}
	/*
	 * A story's summary is for choosing, not reading: the reading serif a step below the body size, on tighter leading,
	 * so a headline and its summary are two clearly different sizes and two lines hold a whole sentence on a phone.
	 */
	.posts__text {
		max-width: 38em;
		font-family: var(--so-text-body-family);
		font-size: calc(var(--so-text-body-size) * 0.9);
		line-height: 1.5;
		font-weight: var(--so-text-body-weight);
		letter-spacing: var(--so-text-body-tracking);
		color: var(--posts-muted);
		display: -webkit-box;
		-webkit-box-orient: vertical;
		-webkit-line-clamp: 3;
		line-clamp: 3;
		overflow: hidden;
	}

	/* Byline, then date, on one line: the comma is drawn only when both are there. */
	.posts__meta {
		display: flex;
		flex-wrap: wrap;
		font-family: var(--so-text-small-family);
		font-size: var(--so-text-small-size);
		line-height: var(--so-text-small-line-height);
		font-weight: var(--so-text-small-weight);
		letter-spacing: var(--so-text-small-tracking);
		font-variant-numeric: tabular-nums;
		color: var(--posts-muted);
	}
	.posts__byline--then::after {
		content: ', ';
		white-space: pre;
	}
	/*
	 * The Read more cue is a word inside the card's one link, not a link of its own: the link's text colour and an
	 * underline, so it reads as the way in.
	 */
	.posts__more {
		align-self: start;
		display: inline-flex;
		align-items: center;
		min-block-size: 2.75rem;
		font-family: var(--so-text-small-family);
		font-size: var(--so-text-small-size);
		font-weight: var(--so-text-small-weight);
		letter-spacing: var(--so-text-small-tracking);
		color: var(--posts-kicker);
		text-decoration: underline;
		text-decoration-thickness: max(1px, 0.0625em);
		text-underline-offset: 0.18em;
	}
	/* A rule round a card works between rows. A cover or board can touch the edge of
	   the screen or overlap a rail, so ring its headline in the panel's own ink. */
	.posts__card:where(:not(.posts__card--lead, .posts--layout-board *):has(:global(.posts__title:focus-visible))) {
		outline: 2px solid var(--so-surface-ink, var(--so-color-focus));
		outline-offset: 4px;
	}
	:where(.posts__card) :global(.posts__title:where(:focus-visible)) {
		outline: none;
		text-decoration: underline;
		text-decoration-thickness: max(1px, 0.0625em);
		text-underline-offset: 0.16em;
	}
	:where(.posts__card--lead, .posts--layout-board) :global(.posts__title:where(:focus-visible)) {
		outline: 2px solid currentColor;
		outline-offset: 4px;
	}

	/* The large story. Its picture is a band a little under 2:1, tall enough to be read from across a room. */
	:where(.posts__card--lead) :global(.posts__image) {
		aspect-ratio: 16 / 9;
	}
	:where(.posts--layout-feature.posts--thumbnail-square .posts__card--lead) :global(.posts__image) {
		aspect-ratio: 1;
	}
	.posts__card:where(.posts__card--lead) {
		border-block-start: 0;
		padding-block-start: 0;
		row-gap: var(--so-space-md);
	}
	:where(.posts__card--lead) .posts__body {
		gap: var(--so-space-sm);
	}
	:where(.posts__card--lead) .posts__headline {
		font-family: var(--so-text-display-family);
		font-size: var(--so-text-display-size);
		line-height: var(--so-text-display-line-height);
		font-weight: var(--so-text-display-weight);
		letter-spacing: var(--so-text-display-tracking);
	}
	:where(.posts__card--lead) .posts__text {
		max-width: 34em;
		font-family: var(--so-text-lead-family);
		font-size: var(--so-text-lead-size);
		line-height: var(--so-text-lead-line-height);
		font-weight: var(--so-text-lead-weight);
		letter-spacing: var(--so-text-lead-tracking);
		color: inherit;
		/* The lead's standfirst is the reason to open the story: it finishes, held to its measure. */
		display: block;
		-webkit-line-clamp: unset;
		line-clamp: none;
		overflow: visible;
	}

	/* In a headed group (a topic's section) the large story steps down to the second heading, under the topic's name. */
	:where(.posts--headed.posts--group .posts__card--lead) .posts__headline {
		font-family: var(--so-text-h2-family);
		font-size: var(--so-text-h2-size);
		line-height: var(--so-text-h2-line-height);
		font-weight: var(--so-text-h2-weight);
		letter-spacing: var(--so-text-h2-tracking);
	}
	:where(.posts--headed.posts--group .posts__card--lead) .posts__text {
		font-size: var(--so-text-body-size);
		line-height: 1.5;
	}

	/*
	 * The panel: the large story's words on a flat field of cover ink, straight under its picture with no gap, so the two
	 * read as one printed cover. The card carries the field, so a story with no picture is a cover of type alone.
	 */
	.posts:where(.posts--cover-first) {
		--posts-cover: var(--so-color-cover, var(--so-color-brand));
		--posts-on-cover: var(--so-color-on-cover, var(--so-color-on-brand));
	}
	.posts:where(.posts--cover-second) {
		--posts-cover: var(--so-color-cover-2, var(--so-color-inverse));
		--posts-on-cover: var(--so-color-on-cover-2, var(--so-color-on-inverse));
	}
	.posts:where(.posts--cover-third) {
		--posts-cover: var(--so-color-cover-3, var(--so-color-accent));
		--posts-on-cover: var(--so-color-on-cover-3, var(--so-color-inverse));
	}
	/* On the panel the byline closes the kicker's line, at the far end, so the headline and deck run uninterrupted. */
	.posts__body:where(.posts--group .posts__card--lead > .posts__body:has(> .posts__category):has(> .posts__meta)) {
		display: grid;
		grid-template-columns: auto minmax(0, 1fr);
		column-gap: var(--so-space-md);
	}
	:where(.posts--group .posts__card--lead) .posts__body > :where(:not(.posts__category, .posts__meta, .posts__lead-label)) {
		grid-column: 1 / -1;
	}
	:where(.posts--group .posts__card--lead .posts__body:has(> .posts__category)) .posts__meta {
		grid-column: 2;
		grid-row: 1;
		align-self: baseline;
		text-align: end;
	}
	/* With a label, the three stand on the one line: the tab, the topic, the byline. */
	.posts__body:where(.posts--group .posts__card--lead .posts__body:has(> .posts__lead-label):has(> .posts__category):has(> .posts__meta)) {
		grid-template-columns: auto auto minmax(0, 1fr);
		align-items: center;
	}
	:where(.posts--group .posts__card--lead .posts__body:has(> .posts__lead-label):has(> .posts__category):has(> .posts__meta)) > .posts__lead-label {
		grid-column: 1;
		grid-row: 1;
	}
	:where(.posts--group .posts__card--lead .posts__body:has(> .posts__lead-label):has(> .posts__category):has(> .posts__meta)) > .posts__category {
		grid-column: 2;
		grid-row: 1;
	}
	:where(.posts--group .posts__card--lead .posts__body:has(> .posts__lead-label):has(> .posts__category):has(> .posts__meta)) > .posts__meta {
		grid-column: 3;
		grid-row: 1;
		align-self: center;
	}
	/* Too narrow for the three: the tab has the first line, the topic and byline the second. */
	@container posts (max-width: 24rem) {
		.posts__body:where(.posts--group .posts__card--lead .posts__body:has(> .posts__lead-label):has(> .posts__category):has(> .posts__meta)) {
			grid-template-columns: auto minmax(0, 1fr);
		}
		:where(.posts--group .posts__card--lead .posts__body:has(> .posts__lead-label):has(> .posts__category):has(> .posts__meta)) > .posts__lead-label {
			grid-column: 1 / -1;
		}
		:where(.posts--group .posts__card--lead .posts__body:has(> .posts__lead-label):has(> .posts__category):has(> .posts__meta)) > .posts__category {
			grid-column: 1;
			grid-row: 2;
		}
		:where(.posts--group .posts__card--lead .posts__body:has(> .posts__lead-label):has(> .posts__category):has(> .posts__meta)) > .posts__meta {
			grid-column: 2;
			grid-row: 2;
		}
	}
	/* The large story's way in is set as a heading's link is, in weight and size. */
	:where(.posts__card--lead) .posts__more {
		font-size: var(--so-text-body-size);
		font-weight: var(--so-text-eyebrow-weight);
		text-decoration-thickness: 2px;
	}
	.posts__card:where(.posts--cover-first .posts__card--lead, .posts--cover-second .posts__card--lead, .posts--cover-third .posts__card--lead) {
		row-gap: 0;
		background-color: var(--posts-cover);
		color: var(--posts-on-cover);
		--posts-kicker: var(--posts-on-cover);
		--posts-muted: var(--posts-on-cover);
		--so-surface-ink: var(--posts-on-cover);
		--so-surface-ink-text: var(--posts-cover);
		--so-surface-ink-hover: color-mix(in srgb, var(--posts-on-cover) 86%, var(--posts-cover));
		--so-surface-ink-secondary: currentColor;
		--so-surface-ink-secondary-edge: color-mix(in srgb, currentColor 64%, transparent);
	}
	:where(.posts--cover-first .posts__card--lead, .posts--cover-second .posts__card--lead, .posts--cover-third .posts__card--lead) > .posts__body {
		padding: var(--so-space-md) var(--so-space-md) var(--so-space-lg);
	}

	/* An opening meets the masthead: no room above it, and its picture and panel run to the page's edges. */
	.posts:where(.posts--opener) {
		--posts-bleed: calc(var(--posts-gutter) + max(0px, (100cqi - var(--so-container-content)) / 2));
		padding-block-start: 0;
	}
	.posts:where(.posts--opener.posts--layout-feature) {
		padding-block-end: 0;
	}
	.posts__card:where(.posts--opener .posts__card--lead) {
		margin-inline: calc(-1 * var(--posts-gutter));
	}
	:where(.posts--opener .posts__card--lead) > .posts__body {
		padding-inline: var(--posts-gutter);
	}
	:where(.posts--opener .posts__card--lead) :global(.posts__image) {
		border-radius: 0;
	}

	/* The supporting stories. */
	:where(.posts__card--support) .posts__headline {
		font-family: var(--so-text-h2-family);
		font-size: calc((var(--so-text-h2-size) + var(--so-text-h3-size)) / 2);
		line-height: var(--so-text-h2-line-height);
		font-weight: var(--so-text-h2-weight);
		letter-spacing: var(--so-text-h2-tracking);
	}

	.posts__stories {
		--posts-lead-split: 8;
		--posts-picture-split: 8;
		--posts-cover-split: 6;
		--posts-copy-split: 7;
		/* Where a Feature divides its twelve columns: the line the picture ends on. Square art opening a page takes half. */
		--posts-split: calc(var(--posts-picture-split) + 1);
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		row-gap: var(--so-space-lg);
	}

	.posts__stories:where(.posts--layout-feature.posts--opener.posts--thumbnail-square .posts__stories) {
		--posts-split: calc(var(--posts-cover-split) + 1);
	}

	/* Nothing to list yet: a line under the list's rule, in the muted summary voice. */
	.posts__empty {
		padding-block-start: var(--so-space-md);
		border-block-start: 1px solid var(--posts-rule);
		font-family: var(--so-text-lead-family);
		font-size: var(--so-text-lead-size);
		line-height: var(--so-text-lead-line-height);
		font-weight: var(--so-text-lead-weight);
		color: var(--posts-muted);
	}
	.posts__empty:where(.posts__empty--title) {
		padding-block-start: var(--so-space-sm);
		border-block-start-color: currentColor;
		font-family: var(--so-text-h2-family);
		font-size: var(--so-text-h2-size);
		line-height: var(--so-text-h2-line-height);
		font-weight: var(--so-text-h2-weight);
		letter-spacing: var(--so-text-h2-tracking);
		color: var(--posts-ink);
	}

	/* The rail: compact rows, each with its picture in miniature; a short summary only beside the lead on a wide screen. */
	.posts__rail {
		display: grid;
		row-gap: var(--so-space-sm);
		align-content: start;
		padding-block-start: var(--so-space-sm);
		border-block-start: 1px solid currentColor;
	}
	/* Where the rest are: a text link after the list, on the list's start edge, a fingertip tall. */
	.posts__action {
		margin: 0;
		min-inline-size: 0;
	}
	:where(.posts__action) :global(.posts__action-link) {
		display: inline-flex;
		align-items: center;
		min-block-size: 44px;
	}

	.posts__rail-label {
		font-family: var(--so-text-eyebrow-family);
		font-size: var(--so-text-eyebrow-size);
		line-height: var(--so-text-eyebrow-line-height);
		font-weight: var(--so-text-eyebrow-weight);
		letter-spacing: var(--so-text-eyebrow-tracking);
		text-transform: var(--so-text-eyebrow-transform);
	}
	.posts__list--rail {
		row-gap: 0;
	}
	/* In a topic's section one further story needs no label of its own: the rule over it is enough. */
	:where(.posts--headed.posts--layout-feature .posts__rail:not(:has(.posts__item:nth-child(2)))) .posts__rail-label {
		position: absolute;
		inline-size: 1px;
		block-size: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}
	:where(.posts--headed.posts--layout-feature .posts__rail:not(:has(.posts__item:nth-child(2)))) .posts__card {
		border-block-start: 0;
		padding-block-start: 0;
	}
	/* A rail story's picture is a small square at the end of its row, a spot of colour beside the headline. */
	.posts__card:where(.posts__card--brief.posts__card--pictured) {
		grid-template-columns: minmax(0, 1fr) calc(5.5rem * var(--posts-thumbnail) / 100);
		column-gap: var(--so-space-md);
		align-items: start;
	}
	:where(.posts__card--brief.posts__card--pictured) > .posts__body {
		grid-column: 1;
		grid-row: 1;
	}
	:where(.posts__card--brief) :global(.posts__image) {
		grid-column: 2;
		grid-row: 1;
		aspect-ratio: 1;
	}
	/* Its kicker and its byline share the first line, so four stories stand beside a cover. */
	.posts__body:where(.posts__card--brief .posts__body) {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: var(--so-space-2xs) var(--so-space-sm);
	}
	@container (min-width: 30rem) {
		.posts__body:where(.posts__card--brief .posts__body:has(> .posts__category):has(> .posts__meta)) {
			grid-template-columns: auto minmax(0, 1fr);
		}
		:where(.posts__card--brief) .posts__body > :where(:not(.posts__category, .posts__meta)) {
			grid-column: 1 / -1;
		}
		:where(.posts__card--brief .posts__body:has(> .posts__category)) .posts__meta {
			grid-column: 2;
			grid-row: 1;
			align-self: baseline;
		}
	}
	:where(.posts__card--brief) .posts__text {
		display: none;
	}

	/* Rows: a thumbnail at the end when there is a picture. */
	.posts__card:where(.posts__card--row) {
		padding-block: var(--so-space-md);
	}
	.posts__card:where(.posts__card--row.posts__card--pictured) {
		grid-template-columns: minmax(0, 1fr) calc(clamp(5.5rem, 24cqi, 10rem) * var(--posts-thumbnail) / 100);
		column-gap: var(--so-space-md);
		align-items: start;
	}
	:where(.posts__card--row.posts__card--pictured) :global(.posts__image) {
		grid-column: 2;
		grid-row: 1;
	}
	:where(.posts__card--row.posts__card--pictured) .posts__body {
		grid-column: 1;
		grid-row: 1;
	}
	/*
	 * A list with pictures keeps its thumbnail track on the rows without one, so every summary in the run keeps one
	 * width and the right edge stays square.
	 */
	@container posts (min-width: 40rem) {
		.posts__card:where(.posts__list:has(.posts__card--pictured) .posts__card--row:not(.posts__card--pictured)) {
			grid-template-columns: minmax(0, 1fr) calc(clamp(5.5rem, 24cqi, 10rem) * var(--posts-thumbnail) / 100);
			column-gap: var(--so-space-md);
		}
	}
	/* Rows and the ledger let an authored summary finish, held to a reading measure. */
	:where(.posts__card--row, .posts__card--ledger) .posts__text {
		max-width: 32em;
		display: block;
		-webkit-line-clamp: unset;
		line-clamp: none;
		overflow: visible;
	}

	/* Books: the cover whole, upright at the start of its row, its words beside it. */
	.posts__card:where(.posts--thumbnail-portrait .posts__card--row.posts__card--pictured) {
		grid-template-columns: calc(clamp(5.5rem, 22cqi, 11rem) * var(--posts-thumbnail) / 100) minmax(0, 1fr);
		column-gap: var(--so-space-lg);
	}
	:where(.posts--thumbnail-portrait .posts__card--row.posts__card--pictured) :global(.posts__image) {
		grid-column: 1;
		aspect-ratio: 2 / 3;
	}
	:where(.posts--thumbnail-portrait .posts__card--row.posts__card--pictured) .posts__body {
		grid-column: 2;
		align-self: center;
	}

	/* The ledger, the rail and headlines are ruled runs of rows. */
	.posts__card:where(.posts__card--ledger, .posts__card--brief, .posts__card--text) {
		padding-block: var(--so-space-sm);
	}
	:where(.posts__card--ledger) .posts__meta {
		flex-direction: column;
		color: var(--posts-muted);
	}
	:where(.posts__card--ledger) .posts__date {
		color: var(--posts-ink);
	}

	/* Grid: the card hangs from its rule, the cover under it. */
	.posts__card:where(.posts__card--grid) {
		padding-block-end: var(--so-space-sm);
	}

	/* Text: a headline, its date at the end where there is room. The link is the row, so it is 44px tall. */
	.posts__card:where(.posts__card--text) {
		padding-block: 0;
	}
	:where(.posts__card--text) :global(.posts__title) {
		display: block;
		padding-block: var(--so-space-sm);
	}
	:where(.posts__card--text) .posts__body {
		flex-direction: row;
		flex-wrap: wrap;
		align-items: baseline;
		justify-content: space-between;
		column-gap: var(--so-space-md);
	}
	:where(.posts__card--text) .posts__headline {
		flex: 1 1 18em;
		font-size: calc((var(--so-text-h2-size) + var(--so-text-h3-size)) / 2);
	}

	/* Too narrow for the date at the end of the line: it closes up under its headline, clear of the next rule. */
	@container posts (max-width: 39.99rem) {
		:where(.posts__card--text) :global(.posts__title) {
			padding-block-end: 0;
		}
		:where(.posts__card--text) .posts__body {
			padding-block-end: var(--so-space-sm);
		}
	}

	/* Sleeves: square art in a grid stays square, whole. */
	:where(.posts--layout-grid.posts--thumbnail-square .posts__card--pictured) :global(.posts__image) {
		aspect-ratio: 1;
		object-fit: contain;
	}
	/* Books as a pair: each cover whole and large, its words beside it and level with its foot. */
	.posts__card:where(.posts--layout-grid.posts--thumbnail-portrait .posts__card--pictured) {
		grid-template-columns: minmax(0, 2fr) minmax(0, 3fr);
		column-gap: var(--so-space-md);
		align-items: end;
	}
	:where(.posts--layout-grid.posts--thumbnail-portrait .posts__card--pictured) :global(.posts__image) {
		grid-column: 1;
		grid-row: 1;
		aspect-ratio: 2 / 3;
	}
	:where(.posts--layout-grid.posts--thumbnail-portrait .posts__card--pictured) .posts__body {
		grid-column: 2;
		grid-row: 1;
	}

	:where(.posts--layout-grid.posts--thumbnail-portrait .posts__card--pictured) .posts__text {
		display: block;
		-webkit-line-clamp: unset;
		line-clamp: none;
		overflow: visible;
	}

	/*
	 * On a phone three portraits set in threes stay side by side, each with its name under it, so they are seen together.
	 * The summary is on the page each one opens.
	 */
	@container posts (max-width: 39.99rem) {
		.posts__list:where(.posts--portraits .posts__list) {
			grid-template-columns: repeat(3, minmax(0, 1fr));
			column-gap: var(--so-space-sm);
		}
		.posts__card:where(.posts--portraits .posts__list .posts__card) {
			grid-template-columns: minmax(0, 1fr);
			align-content: start;
			row-gap: var(--so-space-xs);
			padding-block-start: 0;
			border-block-start: 0;
		}
		:where(.posts--portraits .posts__list) .posts__body {
			grid-column: 1;
			grid-row: 2;
		}
		:where(.posts--portraits .posts__list) .posts__text {
			display: none;
		}
	}

	/* Hover is the card's, since the whole card is the link. */
	@media (hover: hover) {
		:where(.posts__card:hover) :global(.posts__title) {
			text-decoration: underline;
			text-decoration-thickness: max(1px, 0.0625em);
			text-underline-offset: 0.18em;
		}
	}
	@media (prefers-reduced-motion: no-preference) {
		:where(.posts__card) :global(.posts__title) {
			transition: text-decoration-color 150ms cubic-bezier(0.2, 0, 0, 1);
		}
	}

	/*
	 * On a phone the supporting stories step down to rows, the picture a thumbnail at the end, so the lead is the one
	 * large picture and the rail starts within reach.
	 */
	@container posts (max-width: 39.99rem) {
		.posts__card:where(.posts__card--support.posts__card--pictured) {
			grid-template-columns: minmax(0, 1fr) calc(clamp(5.5rem, 28cqi, 8rem) * var(--posts-thumbnail) / 100);
			column-gap: var(--so-space-md);
			align-items: start;
		}
		:where(.posts__card--support.posts__card--pictured) :global(.posts__image) {
			grid-column: 2;
			grid-row: 1;
		}
		:where(.posts__card--support.posts__card--pictured) .posts__body {
			grid-column: 1;
			grid-row: 1;
		}
		:where(.posts__card--support) .posts__headline {
			font-family: var(--so-text-h3-family);
			font-size: var(--so-text-h3-size);
			line-height: var(--so-text-h3-line-height);
			font-weight: var(--so-text-h3-weight);
			letter-spacing: var(--so-text-h3-tracking);
		}
		:where(.posts__card--support) .posts__text {
			-webkit-line-clamp: 3;
			line-clamp: 3;
		}
		/*
		 * A pictured supporting story or row: the topic and headline beside the thumbnail, then the summary and byline
		 * across the whole row, so the thumbnail does not narrow the words long after it has done its job.
		 */
		.posts__card:where(.posts__card--support.posts__card--pictured, .posts__card--row.posts__card--pictured) {
			grid-template-rows: auto 1fr;
			row-gap: var(--so-space-xs);
		}
		:where(.posts__card--support.posts__card--pictured, .posts__card--row.posts__card--pictured) :is(.posts__category, .posts__headline) {
			align-self: start;
		}
		/* A ledger row on a phone reads as the archive's does: topic, headline, then the date, then the summary. */
		:where(.posts__card--ledger) .posts__body {
			display: contents;
		}
		:where(.posts__card--ledger) .posts__meta {
			order: 1;
			flex-direction: row;
			flex-wrap: wrap;
			column-gap: var(--so-space-sm);
		}
		:where(.posts__card--ledger) .posts__text {
			order: 2;
		}
		:where(.posts__card--support.posts__card--pictured, .posts__card--row.posts__card--pictured) .posts__body {
			display: contents;
		}
		:where(.posts__card--support.posts__card--pictured, .posts__card--row.posts__card--pictured) :global(.posts__image) {
			grid-column: 2;
			grid-row: 1 / span 2;
		}
		:where(.posts__card--support.posts__card--pictured, .posts__card--row.posts__card--pictured) :is(.posts__category, .posts__headline) {
			grid-column: 1;
		}
		:where(.posts__card--support.posts__card--pictured, .posts__card--row.posts__card--pictured) :is(.posts__text, .posts__meta) {
			grid-column: 1 / -1;
		}
		/* A row's byline and date stay beside its picture too, as the archive sets them; only the summary runs across. */
		.posts__card:where(.posts__card--row.posts__card--pictured) {
			grid-template-rows: auto auto 1fr;
		}
		/* With no topic over it (a list filtered to one), the title and byline are the only two rows beside the picture. */
		.posts__card:where(.posts__card--row.posts__card--pictured:not(:has(.posts__category))) {
			grid-template-rows: auto 1fr;
		}
		:where(.posts__card--row.posts__card--pictured) :global(.posts__image) {
			grid-row: 1 / span 3;
		}
		:where(.posts__card--row.posts__card--pictured:not(:has(.posts__category))) :global(.posts__image) {
			grid-row: 1 / span 2;
		}
		:where(.posts__card--row.posts__card--pictured) .posts__meta {
			grid-column: 1;
			align-self: start;
		}
		:where(.posts__card--support.posts__card--pictured, .posts__card--row.posts__card--pictured) :global(.posts__more) {
			grid-column: 1 / -1;
		}
	}

	/* A book's row is the same on a phone: the cover at the start, all its words in one block beside it. */
	@container posts (max-width: 39.99rem) {
		.posts__card:where(.posts--thumbnail-portrait .posts__card--row.posts__card--pictured) {
			grid-template-rows: auto;
			column-gap: var(--so-space-md);
		}
		:where(.posts--thumbnail-portrait .posts__card--row.posts__card--pictured) :global(.posts__image) {
			grid-column: 1;
			grid-row: 1;
		}
		:where(.posts--thumbnail-portrait .posts__card--row.posts__card--pictured) .posts__body {
			display: flex;
			flex-direction: column;
			grid-column: 2;
		}
	}

	/* From tablet up. */
	@container posts (min-width: 40rem) {
		.posts__list--grouped {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
		:where(.posts__list--solo) .posts__item--support {
			grid-column: 1 / -1;
		}
		:where(.posts--layout-grid) .posts__list {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
		/* A lone supporting story sits beside its cover instead of under it. */
		.posts__card:where(.posts__list--solo .posts__card--support.posts__card--pictured) {
			grid-template-columns: minmax(0, 5fr) minmax(0, 7fr);
			column-gap: var(--so-space-lg);
			align-items: start;
		}
		.posts__card:where(.posts__list:has(.posts__meta) .posts__card--ledger) {
			grid-template-columns: 10rem minmax(0, 1fr);
			column-gap: var(--so-space-lg);
		}
		:where(.posts__list:has(.posts__meta) .posts__card--ledger) .posts__body {
			grid-column: 2;
		}
		:where(.posts__card--text) .posts__headline {
			flex-basis: 24em;
		}
	}

	/*
	 * A tablet: the supporting stories are full-width rows, the picture a thumbnail at the end, so both headlines come
	 * into view under the lead instead of after two more large pictures.
	 */
	@container posts (min-width: 40rem) and (max-width: 55.99rem) {
		:where(.posts--layout-lead) .posts__item--support {
			grid-column: 1 / -1;
		}
		/* The picture gives up some height, so its headline is on the first screen too. */
		:where(.posts__card--lead) :global(.posts__image) {
			max-block-size: 25rem;
		}
		.posts__card:where(.posts__card--support.posts__card--pictured) {
			grid-template-columns: minmax(0, 1fr) calc(clamp(8rem, 26cqi, 12rem) * var(--posts-thumbnail) / 100);
			column-gap: var(--so-space-lg);
			align-items: center;
		}
		:where(.posts__card--support.posts__card--pictured) :global(.posts__image) {
			grid-column: 2;
			grid-row: 1;
		}
		:where(.posts__card--support.posts__card--pictured) .posts__body {
			grid-column: 1;
			grid-row: 1;
		}
	}

	/* Desktop: the lead group's rail beside the stories, the heading hung beside a list. */
	@container posts (min-width: 56rem) {
		/*
		 * The group on twelve columns: the large story on eight, the rail on four, level with it; the supporting stories run
		 * beneath both, each with its picture beside its text. The reading order stays lead, supporting, rail.
		 */
		:where(.posts--railed) .posts__stories {
			grid-template-columns: repeat(12, minmax(0, 1fr));
			column-gap: var(--so-space-lg);
			row-gap: var(--so-space-lg);
		}
		:where(.posts--railed) .posts__list--grouped {
			grid-column: 1 / -1;
			grid-row: 2;
			column-gap: var(--so-space-lg);
		}
		:where(.posts--railed.posts--layout-feature) .posts__stories {
			row-gap: 0;
		}
		:where(.posts--railed) .posts__item--lead {
			grid-column: 1 / calc(var(--posts-lead-split) + 1);
			grid-row: 1;
		}
		:where(.posts--railed.posts--side-end) .posts__item--lead {
			grid-column: calc(13 - var(--posts-lead-split)) / -1;
		}
		/* Near half for the picture, so a supporting story is a picture story too, in miniature. */
		.posts__card:where(.posts--railed .posts__card--support.posts__card--pictured) {
			grid-template-columns: minmax(0, 5fr) minmax(0, 6fr);
			column-gap: var(--so-space-lg);
			align-items: start;
		}
		:where(.posts--railed .posts__card--brief) .posts__text {
			display: -webkit-box;
			-webkit-line-clamp: 2;
			line-clamp: 2;
		}
		:where(.posts--railed) .posts__rail {
			align-self: start;
			grid-column: calc(var(--posts-lead-split) + 1) / -1;
			grid-row: 1;
			padding-block-start: 0;
			border-block-start: 0;
		}
		:where(.posts--railed.posts--side-end) .posts__rail {
			grid-column: 1 / calc(13 - var(--posts-lead-split));
		}
		:where(.posts--railed.posts--headed) .posts__rail-label:where(:empty) {
			display: none;
		}

		/*
		 * The opening: the picture and its panel bleed off the side the large story stands on, and the words keep the
		 * page's own edge, under the masthead's name. On the panel the headline takes the wide column and the deck and
		 * byline stand beside its foot, so the cover stays shallow and the picture keeps the height.
		 */
		.posts__card:where(.posts--railed.posts--opener .posts__card--lead) {
			block-size: 100%;
			grid-template-rows: minmax(clamp(20rem, 100svh - 25.5rem, min(34rem, 31.5vw)), 1fr) auto;
			margin-inline: calc(-1 * var(--posts-bleed)) 0;
		}
		.posts__card:where(.posts--railed.posts--opener.posts--side-end .posts__card--lead) {
			margin-inline: 0 calc(-1 * var(--posts-bleed));
		}
		:where(.posts--railed.posts--opener .posts__card--lead) > .posts__body {
			padding-inline: var(--posts-bleed) var(--so-space-lg);
		}
		:where(.posts--railed.posts--opener.posts--side-end .posts__card--lead) > .posts__body {
			padding-inline: var(--so-space-lg) var(--posts-bleed);
		}
		/* The picture takes what the first screen has left once the panel is on it, and any height a longer rail adds. */
		:where(.posts--railed.posts--opener.posts--layout-lead .posts__card--lead) :global(.posts__image) {
			block-size: 0;
			min-block-size: 100%;
			max-block-size: none;
			aspect-ratio: auto;
		}
		.posts__body:where(.posts--railed.posts--opener.posts--layout-lead .posts__card--lead > .posts__body) {
			row-gap: var(--so-space-xs);
			padding-block: var(--so-space-md);
		}
		:where(.posts--railed.posts--opener.posts--layout-lead .posts__card--lead) .posts__text {
			max-inline-size: 64ch;
			font-size: var(--so-text-body-size);
			line-height: 1.4;
		}
		:where(.posts--opener) .posts__rail {
			padding-block-start: var(--so-space-md);
		}

		/*
		 * Feature: the picture stands alone on its columns, and everything else is one column beside it, the large story's
		 * words over the rail. The card is a subgrid across both, so the rail lies over the card's own link.
		 */
		:where(.posts--railed.posts--layout-feature) .posts__stories {
			grid-template-rows: auto minmax(0, 1fr);
			min-block-size: 27rem;
		}
		:where(.posts--railed.posts--opener.posts--layout-feature) .posts__stories {
			min-block-size: clamp(34rem, 100svh - 6rem, 46rem);
		}
		.posts__card:where(.posts--railed.posts--layout-feature .posts__card--lead) {
			grid-column: 1 / -1;
			grid-row: 1 / span 2;
			grid-template-columns: subgrid;
			grid-template-rows: subgrid;
			margin-inline: 0;
			row-gap: 0;
		}
		:where(.posts--railed.posts--layout-feature .posts__card--lead) :global(.posts__image) {
			grid-column: 1 / var(--posts-split);
			grid-row: 1 / span 2;
			block-size: 0;
			max-block-size: none;
			min-block-size: 100%;
			aspect-ratio: auto;
		}
		.posts__body:where(.posts--railed.posts--layout-feature .posts__card--lead > .posts__body) {
			grid-column: var(--posts-split) / -1;
			grid-row: 1;
			padding: 0 0 var(--so-space-lg);
		}
		:where(.posts--railed.posts--layout-feature) .posts__rail {
			position: relative;
			z-index: 1;
			grid-column: var(--posts-split) / -1;
			grid-row: 2;
			align-self: end;
			padding-block-start: var(--so-space-sm);
			border-block-start: 1px solid currentColor;
		}
		:where(.posts--railed.posts--layout-feature.posts--side-end .posts__card--lead) :global(.posts__image) {
			grid-column: calc(14 - var(--posts-split)) / -1;
		}
		.posts__body:where(.posts--railed.posts--layout-feature.posts--side-end .posts__card--lead > .posts__body),
		.posts__rail:where(.posts--railed.posts--layout-feature.posts--side-end .posts__rail) {
			grid-column: 1 / calc(14 - var(--posts-split));
		}
		/* Across: the picture runs the whole width as a panorama, the large story's words and the rail side by side under it. */
		:where(.posts--railed.posts--headed.posts--layout-feature.posts--side-across) .posts__stories {
			grid-template-rows: auto auto;
			row-gap: var(--so-space-lg);
		}
		:where(.posts--railed.posts--headed.posts--layout-feature.posts--side-across) .posts__card--lead {
			row-gap: var(--so-space-lg);
		}
		:where(.posts--railed.posts--headed.posts--layout-feature.posts--side-across .posts__card--lead) :global(.posts__image) {
			grid-column: 1 / -1;
			grid-row: 1;
			block-size: auto;
			min-block-size: 0;
			aspect-ratio: 5 / 2;
		}
		.posts__body:where(.posts--railed.posts--headed.posts--layout-feature.posts--side-across .posts__card--lead > .posts__body) {
			grid-column: 1 / calc(var(--posts-copy-split) + 1);
			grid-row: 2;
			padding-block-end: 0;
		}
		.posts__rail:where(.posts--railed.posts--headed.posts--layout-feature.posts--side-across .posts__rail) {
			grid-column: calc(var(--posts-copy-split) + 1) / -1;
			grid-row: 2;
			align-self: start;
		}
		/* Opening a page, the picture runs from the masthead down one side of the screen and off its edge. */
		:where(.posts--railed.posts--opener.posts--layout-feature .posts__card--lead) :global(.posts__image) {
			inline-size: calc(100% + var(--posts-bleed));
			max-inline-size: none;
			margin-inline: calc(-1 * var(--posts-bleed)) 0;
		}
		:where(.posts--railed.posts--opener.posts--layout-feature.posts--side-end .posts__card--lead) :global(.posts__image) {
			margin-inline: 0 calc(-1 * var(--posts-bleed));
		}
		.posts__body:where(.posts--railed.posts--opener.posts--layout-feature .posts__card--lead > .posts__body) {
			padding-block-start: var(--so-space-lg);
		}
		/*
		 * The others in a row under the large story: the picture keeps its own wide shape, so nothing at its sides is cut
		 * off, its words stand beside it, and each of the others is a column with its picture.
		 */
		:where(.posts--railed.posts--under.posts--layout-feature) .posts__stories {
			grid-template-rows: auto auto;
			min-block-size: 0;
		}
		:where(.posts--railed.posts--under.posts--layout-feature .posts__card--lead) :global(.posts__image) {
			grid-row: 1;
			block-size: auto;
			aspect-ratio: 3 / 2;
		}
		.posts__body:where(.posts--railed.posts--under.posts--layout-feature .posts__card--lead > .posts__body) {
			align-self: end;
			padding-block: var(--so-space-lg);
		}
		:where(.posts--under.posts--railed.posts--layout-feature) .posts__headline:where(.posts__card--lead *) {
			font-size: min(calc(var(--so-text-display-size) * 1.05), 4.3cqi);
		}
		.posts__rail:where(.posts--railed.posts--under.posts--layout-feature .posts__rail) {
			grid-column: 1 / -1;
			grid-row: 2;
			align-self: start;
			padding-block: var(--so-space-md) var(--so-space-lg);
			border-block-start: 0;
		}
		:where(.posts--railed.posts--under.posts--layout-feature .posts__rail) .posts__list {
			display: grid;
			grid-template-columns: repeat(auto-fit, minmax(16rem, 1fr));
			column-gap: var(--so-space-lg);
		}
		:where(.posts--under .posts__card--numbered.posts__card--brief.posts__card--pictured) :global(.posts__image) {
			display: block;
			grid-column: 3;
			grid-row: 1;
			inline-size: calc(5.5rem * var(--posts-thumbnail) / 100);
			block-size: auto;
			aspect-ratio: 1;
		}
		/* Beside art at poster size the headline is one too. */
		:where(.posts--railed.posts--opener.posts--layout-feature.posts--thumbnail-square .posts__card--lead) .posts__headline {
			font-size: calc(var(--so-text-display-size) * 1.2);
		}
		:where(.posts--railed.posts--opener.posts--layout-feature) .posts__rail {
			padding-block-end: var(--so-space-md);
		}
		/* The lead story without a rail: the cover and the headline side by side. */
		.posts__card:where(.posts__card--lead.posts__card--open.posts__card--pictured) {
			grid-template-columns: minmax(0, 7fr) minmax(0, 5fr);
			column-gap: var(--so-space-lg);
			align-items: end;
		}
		/* Keep a real column for a long archive link. The heading, deck and link share one rule. */
		:where(.posts--group.posts--headed) .posts__inner:where(:has(> .posts__action)) {
			grid-template-columns: minmax(0, 1fr) fit-content(36%);
			column-gap: var(--so-space-lg);
			border-block-start: 1px solid currentColor;
		}
		:where(.posts--group.posts--headed .posts__inner:has(> .posts__action)) .posts__head {
			grid-column: 1;
			grid-row: 1;
			border-block-start: 0;
		}
		:where(.posts--group.posts--headed) .posts__stories {
			grid-column: 1 / -1;
		}
		:where(.posts--group.posts--headed) .posts__action {
			grid-column: 2;
			grid-row: 1;
			align-self: end;
		}
		:where(.posts--layout-grid.posts--columns-3) .posts__list {
			grid-template-columns: repeat(3, minmax(0, 1fr));
		}
		/*
		 * The section grid every headed band shares: the site's columns and gutter, the heading in the rail (a quarter of
		 * the columns to begin with, three of twelve) and the list from the next column line, the seam the prose, questions, schedules,
		 * contact and signup bands start on too.
		 */
		:where(.posts--hung) .posts__inner {
			--posts-columns: max(2, var(--so-grid-columns));
			--posts-rail: round(max(1, min(var(--posts-columns) - 1, var(--posts-columns) * var(--posts-heading-split) / 12)), 1);
			grid-template-columns: repeat(var(--posts-columns), minmax(0, 1fr));
			column-gap: var(--so-grid-gutter);
			align-items: start;
		}
		:where(.posts--hung) .posts__head {
			grid-column: 1 / span var(--posts-rail);
			grid-row: 1;
		}
		:where(.posts--hung) .posts__run {
			grid-column: calc(var(--posts-rail) + 1) / -1;
			grid-row: 1;
		}
		:where(.posts--hung) .posts__action {
			grid-column: calc(var(--posts-rail) + 1) / -1;
		}
	}

	/*
	 * Numbers: a series' own count, set in the display face. In a list it has a column of its own at the start; over the
	 * large story it stands beside a drawn waveform, which says this is something to hear.
	 */
	.posts__number {
		font-family: var(--so-text-display-family);
		font-size: min(var(--posts-number-size), 1.6 * var(--posts-index) / var(--posts-digits));
		line-height: 0.9;
		font-weight: var(--so-text-display-weight);
		letter-spacing: var(--so-text-display-tracking);
		font-variant-numeric: tabular-nums;
		color: var(--posts-kicker);
		white-space: nowrap;
	}
	/* In a grid, on supporting stories and on the board, the number stays with its
	   headline. An extra grid cell here would separate the cover from its story. */
	.posts__index {
		font-variant-numeric: tabular-nums;
	}
	.posts__cue {
		display: grid;
		grid-template-columns: auto minmax(0, 1fr);
		align-items: center;
		column-gap: var(--so-space-md);
		margin-block: var(--so-space-sm) var(--so-space-2xs);
		color: var(--posts-kicker);
	}
	:where(.posts__cue) .posts__number {
		font-size: min(calc(var(--so-text-display-size) * 2.1), 22cqi);
		line-height: 0.76;
	}
	.posts__wave {
		grid-column: -2 / -1;
		inline-size: 100%;
		block-size: min(calc(var(--so-text-display-size) * 1.45), 17cqi);
		fill: none;
		stroke: currentColor;
		stroke-width: 2.4px;
	}
	/* One measure for the run. Keep up to four figures together even on a phone. */
	.posts__card:where(.posts__card--numbered) {
		--posts-place: clamp(2.75rem, 9cqi, 6.5rem);
		--posts-digits: 1;
		--posts-index: max(var(--posts-place), var(--posts-digits) * 0.875rem);
		--posts-number-size: calc(var(--so-text-h1-size) * 1.1);
	}
	.posts__card:where([data-digits='2']) {
		--posts-digits: 2;
	}
	.posts__card:where([data-digits='3']) {
		--posts-digits: 3;
	}
	.posts__card:where([data-digits='4']) {
		--posts-digits: 4;
	}
	.posts__card:where(.posts__card--numbered:not(.posts__card--pictured)) {
		grid-template-columns: var(--posts-index) minmax(0, 1fr);
		column-gap: var(--so-space-sm);
	}
	.posts__card:where(.posts__card--numbered.posts__card--pictured) {
		grid-template-columns: var(--posts-index) minmax(0, 1fr) calc(clamp(5.5rem, 22cqi, 10rem) * var(--posts-thumbnail) / 100);
		column-gap: var(--so-space-sm);
	}
	:where(.posts__card--numbered) > .posts__number {
		grid-column: 1;
		grid-row: 1;
	}
	:where(.posts__card--numbered) > .posts__body {
		grid-column: 2;
		grid-row: 1;
	}
	:where(.posts__card--numbered.posts__card--pictured) :global(.posts__image) {
		grid-column: 3;
		grid-row: 1;
	}
	/* A numbered row keeps its three columns at every width: the number, the words, the picture. */
	.posts__card:where(.posts__card--numbered.posts__card--row) {
		grid-template-rows: auto;
	}
	.posts__body:where(.posts__card--numbered.posts__card--row > .posts__body) {
		display: flex;
		flex-direction: column;
	}
	:where(.posts__card--numbered.posts__card--row) .posts__headline {
		font-size: calc((var(--so-text-h2-size) + var(--so-text-h3-size)) / 2);
	}
	/* On a phone the summary runs on under the picture, rather than down a strip beside it. */
	@container posts (max-width: 39.99rem) {
		.posts__card:where(.posts__card--numbered.posts__card--row.posts__card--pictured) {
			--posts-place: 2rem;
			grid-template-columns: var(--posts-index) minmax(0, 1fr) min(25cqi, 4.75rem * var(--posts-thumbnail) / 100);
			column-gap: var(--so-space-xs);
			grid-template-rows: auto auto 1fr;
			row-gap: var(--so-space-xs);
		}
		:where(.posts__card--numbered.posts__card--row) .posts__headline {
			font-size: var(--so-text-h3-size);
		}
		.posts__body:where(.posts__card--numbered.posts__card--row.posts__card--pictured > .posts__body) {
			display: contents;
		}
		:where(.posts__card--numbered.posts__card--row.posts__card--pictured) > .posts__number {
			grid-row: 1 / span 3;
		}
		:where(.posts__card--numbered.posts__card--row.posts__card--pictured) :global(.posts__image) {
			grid-row: 1 / span 3;
		}
		:where(.posts__card--numbered.posts__card--row.posts__card--pictured) :is(.posts__category, .posts__headline, .posts__meta) {
			grid-column: 2;
		}
		:where(.posts__card--numbered.posts__card--row.posts__card--pictured) .posts__text {
			grid-column: 2 / -1;
		}
	}
	/* In the rail and among headlines the number keeps the headline's size, on its baseline. */
	.posts__card:where(.posts__card--brief, .posts__card--text) {
		--posts-number-size: calc((var(--so-text-h2-size) + var(--so-text-h3-size)) / 2);
	}
	:where(.posts__card--brief, .posts__card--text) > .posts__number {
		align-self: start;
		line-height: var(--so-text-h2-line-height);
	}
	.posts__card:where(.posts__card--numbered.posts__card--text) {
		align-items: baseline;
	}
	:where(.posts__card--text) > .posts__number {
		align-self: baseline;
	}
	/* In the rail a numbered story is its number, topic, date and title: the large story has the one picture. */
	.posts__card:where(.posts__card--numbered.posts__card--brief) {
		--posts-place: 2.25rem;
		grid-template-columns: var(--posts-index) minmax(0, 1fr);
		column-gap: var(--so-space-xs);
	}
	:where(.posts__card--numbered.posts__card--brief) :global(.posts__image) {
		display: none;
	}
	@container posts (min-width: 56rem) {
		.posts__card:where(.posts--under .posts__card--numbered.posts__card--brief.posts__card--pictured) {
			grid-template-columns: var(--posts-index) minmax(0, 1fr) auto;
		}
		:where(.posts--under .posts__card--numbered.posts__card--brief) :global(.posts__image) {
			display: block;
		}
	}
	:where(.posts__card--numbered.posts__card--brief) .posts__text {
		display: none;
	}
	/* Three covers or portraits to a row from a tablet up: each whole over its title, as on a shop's table. */
	@container posts (min-width: 40rem) {
		.posts__list:where(.posts--layout-grid.posts--thumbnail-portrait.posts--columns-3 .posts__list) {
			grid-template-columns: repeat(3, minmax(0, 1fr));
		}
		.posts__card:where(.posts--layout-grid.posts--thumbnail-portrait.posts--columns-3 .posts__card--pictured) {
			grid-template-columns: minmax(0, 1fr);
			padding-block-start: 0;
			border-block-start: 0;
		}
		:where(.posts--layout-grid.posts--thumbnail-portrait.posts--columns-3 .posts__card--pictured) .posts__body {
			grid-column: 1;
			grid-row: 2;
		}
		/* Among portraits, one without a picture is a plate of the same height, its name large at the foot. */
		.posts__card:where(.posts--layout-grid.posts--thumbnail-portrait.posts--columns-3 .posts__list:has(.posts__card--pictured) .posts__card:not(.posts__card--pictured)) {
			align-content: end;
			block-size: 100%;
			padding: var(--so-space-md);
			border-block-start: 0;
			background-color: color-mix(in srgb, currentColor 8%, transparent);
			--posts-kicker: var(--posts-ink);
			--posts-muted: var(--posts-ink);
		}
		:where(.posts--layout-grid.posts--thumbnail-portrait.posts--columns-3 .posts__list:has(.posts__card--pictured) .posts__card:not(.posts__card--pictured)) .posts__headline {
			font-size: var(--so-text-h1-size);
			line-height: 1;
		}
	}

	/* The page's own title over its list. */
	:where(.posts--page) .posts__head {
		padding-block-start: 0;
		border-block-start: 0;
	}
	.posts__inner:where(.posts--page .posts__inner) {
		row-gap: var(--so-space-lg);
	}
	:where(.posts--page) .posts__heading {
		font-family: var(--so-text-display-family);
		font-size: min(calc(var(--so-text-display-size) * 1.35), 13cqi);
		line-height: var(--so-text-display-line-height);
		font-weight: var(--so-text-display-weight);
		letter-spacing: var(--so-text-display-tracking);
		text-transform: var(--so-text-display-transform);
		text-wrap: balance;
	}

	/* A numbered ledger: the number very large, the words, then the date and the names in the last column. */
	.posts__card:where(.posts__card--numbered.posts__card--ledger) {
		--posts-place: clamp(3rem, 14cqi, 9rem);
		--posts-number-size: calc(var(--so-text-display-size) * 1.2);
		grid-template-columns: var(--posts-index) minmax(0, 1fr);
		align-items: start;
	}
	:where(.posts__card--numbered.posts__card--ledger) > .posts__number {
		line-height: 0.82;
	}
	.posts__body:where(.posts__card--numbered.posts__card--ledger > .posts__body) {
		display: flex;
		flex-direction: column;
	}
	:where(.posts__card--numbered.posts__card--ledger) .posts__headline {
		font-size: var(--so-text-h2-size);
		line-height: var(--so-text-h2-line-height);
	}
	.posts__meta:where(.posts__card--numbered.posts__card--ledger > .posts__meta) {
		grid-column: 2;
		grid-row: 2;
	}
	@container posts (min-width: 56rem) {
		.posts__card:where(.posts__list:has(.posts__meta) .posts__card--numbered.posts__card--ledger) {
			grid-template-columns: var(--posts-index) minmax(0, 7fr) minmax(0, 3fr);
			column-gap: var(--so-space-lg);
		}
		.posts__meta:where(.posts__card--numbered.posts__card--ledger > .posts__meta) {
			grid-column: 3;
			grid-row: 1;
		}
	}

	/* With nothing to list, the line that says so stands where the list would. */
	@container posts (min-width: 56rem) {
		:where(.posts--hung) .posts__empty {
			grid-column: calc(var(--posts-rail) + 1) / -1;
		}
	}

	/*
	 * With no picture the large story is a cover made of type: its headline grows into the room the picture had and
	 * stands at the panel's foot, and no column is kept for a picture that is not there.
	 */
	.posts__body:where(.posts--opener .posts__card--lead:not(.posts__card--pictured) > .posts__body) {
		padding-block-start: var(--so-space-lg);
	}
	@container posts (min-width: 56rem) {
		.posts__card:where(.posts--railed.posts--opener.posts--layout-lead .posts__card--lead:not(.posts__card--pictured)) {
			grid-template-rows: minmax(0, 1fr);
		}
		.posts__body:where(.posts--railed.posts--opener.posts--layout-lead .posts__card--lead:not(.posts__card--pictured) > .posts__body) {
			align-content: end;
			padding-block: var(--so-space-md) var(--so-space-lg);
		}
		.posts__body:where(.posts--railed.posts--opener.posts--layout-lead .posts__card--lead:not(.posts__card--pictured) > .posts__body:has(> .posts__category)) {
			grid-template-rows: auto minmax(0, 1fr);
		}
		.posts__headline:where(.posts--opener .posts__card--lead:not(.posts__card--pictured) .posts__headline) {
			align-self: end;
			font-size: min(calc(var(--so-text-display-size) * 2.1), 9cqi);
		}
		.posts__body:where(.posts--railed.posts--layout-feature:not(.posts--under) .posts__card--lead:not(.posts__card--pictured) > .posts__body) {
			grid-column: 1 / calc(var(--posts-copy-split) + 1);
			grid-row: 1;
		}
		.posts__rail:where(.posts--railed.posts--layout-feature:not(.posts--under) .posts__stories:has(.posts__card--lead:not(.posts__card--pictured)) .posts__rail) {
			grid-column: calc(var(--posts-copy-split) + 1) / -1;
			grid-row: 1;
			align-self: start;
		}
		.posts__stories:where(.posts--railed.posts--layout-feature .posts__stories:has(.posts__card--lead:not(.posts__card--pictured))) {
			grid-template-rows: auto;
			min-block-size: 0;
		}
		.posts__body:where(.posts--railed.posts--under.posts--layout-feature .posts__card--lead:not(.posts__card--pictured) > .posts__body) {
			grid-column: 1 / 11;
		}
		.posts__headline:where(.posts--under .posts__card--lead:not(.posts__card--pictured) .posts__headline) {
			font-size: min(calc(var(--so-text-display-size) * 1.7), 7.4cqi);
		}
	}

	/* On a phone the picture keeps its own wide shape too, so the air drawn around its subject is not cut off. */
	@container posts (max-width: 39.99rem) {
		:where(.posts--opener.posts--under .posts__card--lead) :global(.posts__image) {
			aspect-ratio: 3 / 2;
		}
		/* A numbered opening says which episode it is first: number, waveform and headline, then the whole picture. */
		:where(.posts--opener.posts--under .posts__card--lead:has(.posts__cue)) :global(.posts__image) {
			order: 1;
		}
		.posts__body:where(.posts--opener.posts--under .posts__card--lead:has(.posts__cue) > .posts__body) {
			padding-block-start: var(--so-space-md);
		}
	}
	/* On a phone, square art in a grid stands beside its story instead of filling the screen three times over. */
	@container posts (max-width: 39.99rem) {
		.posts__card:where(.posts--layout-grid.posts--thumbnail-square .posts__card--pictured) {
			grid-template-columns: minmax(0, 1fr) 38%;
			column-gap: var(--so-space-md);
			align-items: start;
		}
		:where(.posts--layout-grid.posts--thumbnail-square .posts__card--pictured) :global(.posts__image) {
			grid-column: 2;
			grid-row: 1;
		}
		:where(.posts--layout-grid.posts--thumbnail-square .posts__card--pictured) .posts__body {
			grid-column: 1;
			grid-row: 1;
		}
	}
	/*
	 * The chequerboard: pictures and squares of cover ink in turn, with no gaps, down to the section's foot. Narrow, a
	 * story is one row of it, its picture and its headline changing sides.
	 */
	.posts__run:where(.posts--layout-board .posts__run) {
		inline-size: calc(100cqi + 2 * var(--posts-gutter));
		margin-inline: calc(50% - 50cqi - var(--posts-gutter));
	}
	.posts__run:where(.posts--layout-board .posts__run:last-child) {
		margin-block-end: calc(-1 * var(--so-space-section));
	}
	.posts__list:where(.posts--layout-board .posts__list) {
		gap: 0;
	}
	.posts__card:where(.posts--layout-board .posts__card) {
		grid-template-columns: minmax(0, 1fr);
		grid-auto-rows: minmax(calc(50cqi + var(--posts-gutter)), auto);
		align-content: stretch;
		gap: 0;
		padding: 0;
		border: 0;
	}
	.posts__card:where(.posts--layout-board .posts__card--pictured) {
		grid-template-columns: repeat(2, minmax(0, 1fr));
	}
	:where(.posts--layout-board .posts__card) :global(.posts__image) {
		block-size: 0;
		min-block-size: 100%;
		aspect-ratio: auto;
		border-radius: 0;
	}
	.posts__body:where(.posts--layout-board .posts__body) {
		justify-content: flex-end;
		padding: var(--so-space-md);
		background-color: var(--so-color-cover, var(--so-color-brand));
		color: var(--so-color-on-cover, var(--so-color-on-brand));
	}
	.posts__body:where(.posts--layout-board .posts__item:nth-child(3n + 2) .posts__body) {
		background-color: var(--so-color-cover-2, var(--so-color-inverse));
		color: var(--so-color-on-cover-2, var(--so-color-on-inverse));
	}
	.posts__body:where(.posts--layout-board .posts__item:nth-child(3n + 3) .posts__body) {
		background-color: var(--so-color-cover-3, var(--so-color-surface-alt));
		color: var(--so-color-on-cover-3, var(--so-color-text));
	}
	.posts__body:where(.posts--layout-board .posts__item:nth-child(even) .posts__card--pictured .posts__body) {
		order: -1;
	}
	:where(.posts--layout-board) :is(.posts__category, .posts__text, .posts__meta, .posts__more) {
		color: inherit;
	}
	@container posts (max-width: 39.99rem) {
		:where(.posts--layout-board) :is(.posts__text, .posts__date, .posts__meta:where(:not(:has(.posts__byline)))) {
			display: none;
		}
		:where(.posts--layout-board) .posts__byline::after {
			content: none;
		}
	}
	/* Wider, each card is two equal halves, so the squares of one row of cards line up. */
	@container posts (min-width: 40rem) {
		.posts__list:where(.posts--layout-board .posts__list) {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
		.posts__card:where(.posts--layout-board .posts__card) {
			grid-template-columns: minmax(0, 1fr);
			grid-auto-rows: minmax(33cqi, 1fr);
			block-size: 100%;
		}
		/* A last story with no neighbour fills its row, picture and words side by side. */
		.posts__item:where(.posts--layout-board .posts__item:last-child:nth-child(odd)) {
			grid-column: 1 / -1;
		}
		.posts__card:where(.posts--layout-board .posts__item:last-child:nth-child(odd) .posts__card--pictured) {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}
	@container posts (min-width: 60rem) {
		.posts__list:where(.posts--layout-board .posts__list) {
			grid-template-columns: repeat(6, minmax(0, 1fr));
		}
		.posts__item:where(.posts--layout-board .posts__item, .posts--layout-board .posts__item:last-child:nth-child(odd)) {
			grid-column: span 2;
		}
		.posts__card:where(.posts--layout-board .posts__card, .posts--layout-board .posts__item:last-child:nth-child(odd) .posts__card) {
			grid-template-columns: minmax(0, 1fr);
			grid-auto-rows: minmax(23cqi, 1fr);
		}
		.posts__body:where(.posts--layout-board .posts__item:nth-child(n) .posts__card--pictured .posts__body) {
			order: 0;
			padding: var(--so-space-lg);
		}
		.posts__body:where(.posts--layout-board .posts__item:nth-child(3n + 2) .posts__card--pictured .posts__body) {
			order: -1;
		}
		/* Two left over share the row; one alone has it, its picture the larger part. */
		.posts__item:where(.posts--layout-board .posts__item:nth-child(3n + 1):nth-last-child(2), .posts--layout-board .posts__item:nth-child(3n + 2):last-child) {
			grid-column: span 3;
		}
		.posts__item:where(.posts--layout-board .posts__item:nth-child(3n + 1):last-child) {
			grid-column: 1 / -1;
		}
		.posts__card:where(.posts--layout-board .posts__item:nth-child(3n + 1):last-child .posts__card--pictured) {
			grid-template-columns: minmax(0, 2fr) minmax(0, 1fr);
		}
	}

	/* Compact summaries are a choice. A full deck keeps the same measure and can
	   finish without a line clamp wherever this layout shows it. */
	:where(.posts--full) .posts__text {
		-webkit-line-clamp: unset;
		line-clamp: none;
		overflow: visible;
	}

	/* Jackets and illustrations can keep both edges inside the chosen frame. */
	:where(.posts--whole .posts__card) :global(.posts__image) {
		object-fit: contain;
		object-position: center;
	}
</style>
