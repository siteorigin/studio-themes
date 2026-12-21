<script>
	/**
	 * Page introduction, Mullion's title block: the title in the first columns of the grid and its description in the
	 * last five, the two sitting over one closing hairline like a drawing's title block, with the breadcrumb above them
	 * as small muted text. With Breadcrumbs on, the trail runs from Home to the page, the page itself unlinked.
	 * Stacked, title first, on a phone or in a column narrower than about 42rem (a split's, beside a project's facts).
	 */
	import { getContext } from 'svelte';
	import { resolve } from '$app/paths';
	import { has } from '../runtime/util.js';
	import SoImage from '../runtime/Image.svelte';
	import SoLink from '../runtime/Link.svelte';
	import { visitorText, visitorTextLang } from '../runtime/visitor-text.js';

	let {
		eyebrow = '',
		heading = 'Projects',
		headingLevel = 'h1',
		lead = 'Houses, extensions and interiors, each with the drawings and photographs that describe it.',
		showBreadcrumbs = false,
		showRule = true,
		image = undefined,
		imageFit = 'whole',
		captionTitle = '',
		captionLink = null,
		caption = '',
		variant_layout = 'default',
		variant_tone = 'default',
		so_text,
		so_o = undefined,
		so_id = undefined,
		so_eager,
		so_editing,
		so_appear = undefined,
		so_stagger = undefined,
		class: className = ''
	} = $props();

	// A cleared picture leaves no gap or caption on the site. Keep an empty frame to pick in the editor.
	const pictured = $derived(variant_layout === 'picture' && (has(image) || so_editing === true));
	const shape = $derived(Number(image?.width) > 0 && Number(image?.height) > 0 ? image.width / image.height : 1.5);

	// The trail the page hands down, from Home to the page itself ({ name, route }), as its structured data gives it to
	// search engines. Nothing on Home, or where no page hands one down.
	const trail = getContext('siteorigin:breadcrumb');
	const steps = $derived(showBreadcrumbs === true && Array.isArray(trail) && trail.length > 1 ? trail : []);
	// The breadcrumb's name and Home's, in the language of the page.
	const text = visitorText();
	const textLang = visitorTextLang();
	const uid = $props.id();
	const nameId = `so-crumbs:${uid}`;
</script>

<section class={['intro', 'so-section', `intro--tone-${variant_tone}`, `intro--layout-${variant_layout}`, so_o?.root, className]} id={so_id} data-appear={so_appear} data-appear-stagger={so_stagger}>
	<div class={['intro__inner', so_o?.container]}>
		{#if steps.length}
			<!-- Named by a hidden element rather than aria-label, so the name can be marked as English when it is. -->
			<nav class="intro__breadcrumb" aria-labelledby={nameId}>
				<span id={nameId} hidden lang={textLang('breadcrumb')}>{text().breadcrumb}</span>
				<ol class="intro__crumbs">
					{#each steps as step, i (i)}
						<li class="intro__crumb">
							{#if i < steps.length - 1}
								<a class="intro__crumb-link" href={resolve(step.route)} lang={step.name ? undefined : textLang('home')}>{step.name || text().home}</a>
							{:else}
								<span class="intro__crumb-here" aria-current="page">{step.name}</span>
							{/if}
						</li>
					{/each}
				</ol>
			</nav>
		{/if}
		{#if pictured}
			<figure class={['intro__figure', imageFit === 'crop' && 'intro__figure--crop', so_o?.figure]} style:--intro-shape={shape}>
				<div class="intro__frame">
					<SoImage {image} eager={so_eager} sizes="100vw" class={['intro__picture', so_o?.picture]} />
				</div>
				{#if has(image) && (has(captionTitle) || has(caption))}
					<figcaption class={['intro__caption', so_o?.label]}>
						{#if has(captionTitle)}<SoLink data-so-text={so_text?.('captionTitle')} link={captionLink} appearance="plain" class={['intro__work', so_o?.captionTitle]}>{captionTitle}</SoLink>{/if}
						{#if has(caption)}<span data-so-text={so_text?.('caption')} class={['intro__note', so_o?.caption]}>{caption}</span>{/if}
					</figcaption>
				{/if}
			</figure>
		{/if}
		{#if has(eyebrow) || has(heading) || has(lead)}
			<div class={['intro__content', showRule && 'intro__content--ruled', so_o?.content]}>
				{#if has(eyebrow) || has(heading)}
					<div class={['intro__title', so_o?.titleColumn]}>
						{#if has(eyebrow)}<p data-so-text={so_text?.('eyebrow')} class={['intro__eyebrow', so_o?.eyebrow]}>{eyebrow}</p>{/if}
						{#if has(heading)}
							<svelte:element this={headingLevel} data-so-text={so_text?.('heading')} class={['intro__heading', so_o?.heading]}>{heading}</svelte:element>
						{/if}
					</div>
				{/if}
				{#if has(lead)}
					<div class={['intro__description', so_o?.leadColumn]}>
						<p data-so-text={so_text?.('lead')} class={['intro__lead', so_o?.lead]}>{lead}</p>
					</div>
				{/if}
			</div>
		{/if}
	</div>
</section>

<style>
	.intro {
		--intro-rule: color-mix(in srgb, currentColor 20%, transparent);
		--intro-muted: var(--so-color-muted);
		/* Compact: a title block, not a hero. The closing hairline sits inside the container, so the section's own
		   bottom padding is the room under it. */
		padding-block: var(--nested-band, var(--so-space-2xl)) var(--nested-band, var(--so-space-lg));
		padding-inline: var(--nested-band, var(--so-container-gutter));
		align-content: center;
		background: var(--so-color-background);
		color: var(--so-color-text);
	}
	:global(:where(html:not([data-so-editing]))) .intro:where(:not(:has(> .intro__inner > :global(*)))) {
		display: none;
	}
	/* On a phone the page's own content starts on the first screen; from tablet the title block takes more room. */
	@media (min-width: 768px) {
		.intro {
			padding-block: var(--nested-band, var(--so-space-3xl)) var(--nested-band, var(--so-space-2xl));
		}
	}
	.intro:where(.intro--tone-muted) {
		background: var(--so-color-surface-alt);
	}
	.intro:where(.intro--tone-inverse) {
		--intro-muted: color-mix(in srgb, var(--so-color-on-inverse) 72%, var(--so-color-inverse));
		background: var(--so-color-inverse);
		color: var(--so-color-on-inverse);
	}

	/* The title block answers to the width it is given, not the screen's: in a column of a split it stays one stack. */
	.intro__inner {
		container: intro / inline-size;
		width: 100%;
		max-width: var(--so-container-content);
		margin-inline: auto;
	}

	/* Keep the plate and its label at the same width. A portrait is as wide as its height allows. */
	.intro__figure {
		--intro-height: 58;
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		row-gap: var(--so-space-xs);
		/* Even a very narrow detail needs enough line length for its caption. */
		width: min(100%, max(12rem, calc(var(--intro-shape) * var(--intro-height) * 1svh)));
		margin-inline: auto;
		margin-block: 0;
	}
	.intro__figure:where(:not(:last-child)) {
		margin-block-end: var(--so-space-lg);
	}
	.intro__figure:where(.intro__figure--crop) {
		width: 100%;
	}
	.intro__frame {
		width: 100%;
		overflow: clip;
		aspect-ratio: var(--intro-shape);
		max-height: calc(var(--intro-height) * 1svh);
		border-radius: var(--so-radius-picture, var(--so-radius-sm));
	}
	.intro__frame:where(.intro__figure--crop *) {
		aspect-ratio: 4 / 3;
		max-height: none;
	}
	:where(.intro__frame) :global(.intro__picture) {
		display: block;
		width: 100%;
		height: 100%;
		object-fit: contain;
		border-radius: inherit;
	}
	:where(.intro__figure--crop) :global(.intro__picture) {
		object-fit: cover;
	}
	/* The label: the work's name in the page's ink, a link when it leads somewhere, then what it is in the quiet one. */
	.intro__caption {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 0 var(--so-space-md);
		font-family: var(--so-text-small-family);
		font-size: var(--so-text-small-size);
		line-height: var(--so-text-small-line-height);
		font-weight: var(--so-text-small-weight);
		letter-spacing: var(--so-text-small-tracking);
		color: var(--intro-muted);
		text-wrap: pretty;
	}
	/* The room above a linked name is the link's own, so the words stand where an unlinked caption's do. */
	.intro__caption:where(:has(:global(a.intro__work))) {
		margin-block-start: calc(-1 * var(--so-space-xs));
	}
	:where(.intro__caption) :global(.intro__work) {
		font-size: 1.0714em;
		font-weight: var(--so-text-button-weight);
		color: var(--so-surface-ink, var(--so-color-text));
	}
	:where(.intro--tone-inverse .intro__caption) :global(.intro__work) {
		color: var(--so-color-on-inverse);
	}
	/* The arrow stays with the last word if the name wraps, outside the hover underline, in room the link keeps for it. */
	:where(.intro__caption) :global(.intro__work:where(a)) {
		display: inline-block;
		align-content: center;
		min-width: min(100%, 44px);
		min-height: 44px;
		max-width: 100%;
		padding-inline-end: calc(var(--so-space-xs) + 1em);
	}
	:where(.intro__caption) :global(.intro__work:where(a))::after {
		content: '→';
		content: '→' / '';
		display: inline-block;
		contain: inline-size;
		white-space: nowrap;
		text-indent: var(--so-space-xs);
	}
	:where(.intro__caption) :global(.intro__work:where(a:dir(rtl)))::after {
		content: '←';
		content: '←' / '';
	}
	@media (hover: hover) {
		:where(.intro__caption) :global(.intro__work:where(a:hover)) {
			text-decoration: underline;
			text-decoration-thickness: 1px;
			text-underline-offset: 0.25em;
		}
	}

	/* The Copy part: a column on a phone (or in a narrow column), title first; from 42rem wide the site's twelve columns, the title across the
	   first seven and the description across the last five, level with the title's last line. The hairline closes it.
	   The title's share is its split. */
	.intro__content {
		--intro-split: 7;
		display: flex;
		flex-direction: column;
		align-items: start;
		gap: var(--so-space-xs);
	}
	.intro__content:where(.intro__content--ruled) {
		padding-block-end: var(--so-space-lg);
		border-block-end: 1px solid var(--intro-rule);
	}
	/* The eyebrow and the title keep the block's own gap until they are given another. */
	.intro__title {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		row-gap: inherit;
		width: 100%;
		min-width: 0;
	}
	.intro__description {
		width: 100%;
		min-width: 0;
	}
	.intro__eyebrow {
		font-family: var(--so-text-eyebrow-family);
		font-size: var(--so-text-eyebrow-size);
		line-height: var(--so-text-eyebrow-line-height);
		font-weight: var(--so-text-eyebrow-weight);
		letter-spacing: var(--so-text-eyebrow-tracking);
		text-transform: var(--so-text-eyebrow-transform, none);
		color: var(--intro-muted);
	}
	.intro__heading {
		max-width: 16em;
		text-wrap: balance;
		font-family: var(--so-text-h1-family);
		font-size: var(--so-text-h1-size);
		line-height: var(--so-text-h1-line-height);
		font-weight: var(--so-text-h1-weight);
		letter-spacing: var(--so-text-h1-tracking);
		text-transform: var(--so-text-h1-transform, none);
	}
	.intro__lead {
		max-width: 30em;
		margin-block-start: var(--so-space-sm);
		font-family: var(--so-text-body-family);
		font-size: var(--so-text-body-size);
		line-height: var(--so-text-body-line-height);
		font-weight: var(--so-text-body-weight);
		letter-spacing: var(--so-text-body-tracking);
		color: var(--intro-muted);
	}

	/* The breadcrumb: small muted text, a slash between the steps (read as nothing), each link a 44px target. */
	.intro__breadcrumb {
		margin-block-end: var(--so-space-sm);
		font-family: var(--so-text-small-family);
		font-size: var(--so-text-small-size);
		line-height: var(--so-text-small-line-height);
		font-weight: var(--so-text-small-weight);
		letter-spacing: var(--so-text-small-tracking);
		color: var(--intro-muted);
	}
	.intro__crumbs {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
	}
	.intro__crumb {
		max-width: 100%;
		min-width: 0;
		display: inline-flex;
		align-items: center;
	}
	.intro__crumb:where(:not(:first-child))::before {
		content: '/';
		content: '/' / '';
		margin-inline: var(--so-space-xs);
	}
	.intro__crumb-link {
		display: inline-flex;
		align-items: center;
		min-width: 44px;
		min-height: 44px;
		color: inherit;
		text-decoration: none;
	}
	@media (hover: hover) {
		.intro__crumb-link:where(:hover) {
			color: var(--so-color-text);
			text-decoration: underline;
			text-underline-offset: 0.2em;
		}
		:where(.intro--tone-inverse) .intro__crumb-link:where(:hover) {
			color: var(--so-color-on-inverse);
		}
	}
	.intro__crumb-here {
		min-width: 0;
		min-height: 44px;
		display: inline-flex;
		align-items: center;
		color: var(--so-color-text);
	}
	:where(.intro--tone-inverse) .intro__crumb-here {
		color: var(--so-color-on-inverse);
	}

	@container intro (min-width: 42rem) {
		.intro__frame:where(.intro__figure--crop *) {
			aspect-ratio: 5 / 2;
		}
		.intro__content:where(:not(.intro--layout-stack *)) {
			--intro-columns: max(2, var(--so-grid-columns));
			--intro-span: round(max(1, min(var(--intro-columns) - 1, var(--intro-columns) * var(--intro-split) / 12)), 1);
			--intro-line: calc(var(--intro-span) + 1);
			display: grid;
			grid-template-columns: repeat(var(--intro-columns), minmax(0, 1fr));
			column-gap: var(--so-grid-gutter);
			row-gap: var(--so-space-xs);
		}
		.intro__title:where(:not(.intro--layout-stack *)) {
			grid-column: 1 / var(--intro-line);
			grid-row: 1;
			align-self: stretch;
		}
		.intro__title:where(:only-child) {
			grid-column: 1 / -1;
		}
		.intro__description:where(:not(.intro--layout-stack *)) {
			grid-column: var(--intro-line) / -1;
			grid-row: 1;
			align-self: end;
		}
		.intro__lead:where(:not(.intro--layout-stack *)) {
			margin-block-start: 0;
		}
		/* A description with no title beside it takes the whole width, under its eyebrow. */
		:where(.intro__content:not(:has(.intro__heading))) .intro__description {
			grid-column: 1 / -1;
			grid-row: auto;
		}
	}
	@media print {
		.intro__inner {
			break-inside: avoid;
		}
		.intro__figure:where(:not(:last-child)) {
			margin-block-end: var(--so-space-sm);
		}
	}
</style>
