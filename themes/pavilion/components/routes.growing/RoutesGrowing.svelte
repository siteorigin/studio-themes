<script>
	/**
	 * From acorn to oak: groups that lead into one another, each under a drawing of how far the tree has grown, all of
	 * them standing on one line of ground. The drawings follow the order of the list: the first is an acorn and the last
	 * an oak, however many there are. They are decoration; the order is the list's own. On a phone each group has its
	 * drawing beside its name.
	 */
	import { has } from '../runtime/util.js';
	import SoImage from '../runtime/Image.svelte';
	import SoLink from '../runtime/Link.svelte';

	let {
		eyebrow = '',
		heading = 'How children move through our rooms',
		headingLevel = 'h2',
		lead = '',
		showPictures = true,
		items,
		variant_tone = 'opening',
		so_text,
		so_editing,
		so_oi = undefined,
		so_o = undefined,
		so_id = undefined,
		so_appear = undefined,
		so_stagger = undefined,
		class: className = ''
	} = $props();

	const hasHead = $derived(has(eyebrow) || has(heading) || has(lead));
	const groups = $derived((Array.isArray(items) ? items : []).filter((item) => has(item?.label) || has(item?.title) || has(item?.description) || (has(item?.linkLabel) && has(item?.link)) || so_editing));
	const shown = $derived(hasHead || groups.length > 0 || !!so_editing);
	const groupHeading = $derived(has(heading) ? `h${Math.min(Number(/^h([1-6])$/.exec(headingLevel)?.[1] ?? 2) + 1, 6)}` : headingLevel);
	/** How far the tree has grown over group `n`: 0 the acorn, 5 the oak. */
	const stage = (n) => (groups.length < 2 ? 5 : Math.round((n * 5) / (groups.length - 1)));
</script>

{#snippet tree(grown)}
	{#if grown === 0}
		<path class="growing__nut" d="M112 226H188C192 264 168 290 150 300 132 290 108 264 112 226Z" /><path class="growing__wood" d="M100 228C100 196 124 182 150 182S200 196 200 228Q150 240 100 228ZM144 184C144 170 148 162 158 156L166 164C158 170 156 176 156 184Z" /><path class="growing__shine" d="M128 244C128 260 134 272 142 280" />
	{:else if grown === 1}
		<path class="growing__stem" d="M150 300C150 270 152 250 150 222" /><path class="growing__leaf" d="M150 236C116 238 98 220 94 192 128 190 148 206 150 236Z" /><path class="growing__light" d="M150 226C152 196 172 178 204 178 204 208 184 226 150 226Z" />
	{:else if grown === 2}
		<path class="growing__stem" d="M150 300C154 250 146 210 150 150" /><path class="growing__leaf" d="M150 262C112 266 92 246 88 216 126 212 148 230 150 262ZM150 206C118 204 104 184 104 158 136 160 150 178 150 206Z" /><path class="growing__light" d="M150 240C154 206 178 190 212 192 210 224 186 242 150 240ZM150 184C150 152 160 134 184 120 194 148 182 174 150 184Z" />
	{:else if grown === 3}
		<path class="growing__stake" d="M186 300V170" /><path class="growing__stem growing__stem--thick" d="M150 300C154 240 146 190 150 110M150 216 118 182M150 190 184 156" /><path class="growing__tie" d="M146 206H190" />
		<circle class="growing__leaf" cx="112" cy="162" r="36" /><circle class="growing__light" cx="190" cy="136" r="38" /><circle class="growing__leaf" cx="148" cy="92" r="46" /><circle class="growing__light" cx="132" cy="82" r="14" />
	{:else if grown === 4}
		<path class="growing__wood" d="M136 300C142 250 140 210 136 160H164C160 210 160 250 168 300Z" /><circle class="growing__leaf" cx="96" cy="140" r="52" /><circle class="growing__leaf" cx="204" cy="140" r="52" /><circle class="growing__leaf" cx="150" cy="92" r="66" /><circle class="growing__light" cx="122" cy="84" r="24" /><circle class="growing__light" cx="208" cy="128" r="20" />
	{:else}
		<path class="growing__wood" d="M122 300C134 262 134 226 118 190L80 158 92 146 134 172 142 130H160L166 176 214 140 226 152 180 196C168 230 170 264 184 300Z" />
		<circle class="growing__leaf" cx="58" cy="126" r="54" /><circle class="growing__leaf" cx="242" cy="122" r="56" /><circle class="growing__leaf" cx="106" cy="72" r="62" /><circle class="growing__leaf" cx="192" cy="66" r="64" /><circle class="growing__leaf" cx="150" cy="112" r="50" />
		<circle class="growing__light" cx="82" cy="60" r="24" /><circle class="growing__light" cx="196" cy="48" r="30" /><circle class="growing__light" cx="46" cy="124" r="20" /><circle class="growing__light" cx="252" cy="118" r="22" /><circle class="growing__light" cx="146" cy="116" r="16" />
		<path class="growing__rope" d="M226 168V254M264 168V254" /><path class="growing__seat" d="M216 252H274V264H216Z" />
	{/if}
{/snippet}

{#if shown}
<section
	class={['growing', 'so-section', `growing--tone-${variant_tone}`, so_o?.root, className]}
	id={so_id} data-appear={so_appear} data-appear-stagger={so_stagger}
>
	<div class={['growing__inner', so_o?.container]}>
		{#if hasHead}
			<div class={['growing__head', so_o?.intro]}>
				{#if has(eyebrow) || has(heading)}
					<div class={['growing__say', so_o?.headingColumn]}>
						{#if has(eyebrow)}<p data-so-text={so_text?.('eyebrow')} class={['growing__eyebrow', so_o?.eyebrow]}>{eyebrow}</p>{/if}
						{#if has(heading)}<svelte:element this={headingLevel} data-so-text={so_text?.('heading')} class={['growing__heading', so_o?.heading]}>{heading}</svelte:element>{/if}
					</div>
				{/if}
				{#if has(lead)}<div class={['growing__aside', so_o?.asideColumn]}><p data-so-text={so_text?.('lead')} class={['growing__lead', so_o?.lead]}>{lead}</p></div>{/if}
			</div>
		{/if}
		{#if groups.length}
			<ol role="list" class={['growing__list', `growing__list--${groups.length === 4 ? 'four' : groups.length === 2 ? 'two' : groups.length === 1 ? 'one' : 'three'}`, groups.length > 3 && 'growing__list--rows', so_o?.list]}>
				{#each items as item (item.id)}
					{#if groups.includes(item)}
						<li class={['growing__group', so_o?.group, so_oi?.[item.id]?.group]}>
							<svg class={['growing__tree', stage(groups.indexOf(item)) < 3 && 'growing__tree--young']} viewBox="0 0 300 300" aria-hidden="true">{@render tree(stage(groups.indexOf(item)))}</svg>
							{#if showPictures && item.image?.src}
								<div class={['growing__frame', so_o?.picture, so_oi?.[item.id]?.picture]}><SoImage image={item.image} sizes="(min-width: 768px) 33vw, 100vw" fallbackAlt="" class={['growing__picture', so_o?.media, so_oi?.[item.id]?.media]} /></div>
							{/if}
							<div class={['growing__text', so_o?.text, so_oi?.[item.id]?.text]}>
								{#if has(item.label)}<p data-so-text={so_text?.('items.label', item.id)} class={['growing__label', so_o?.label, so_oi?.[item.id]?.label]}>{item.label}</p>{/if}
								{#if has(item.title)}
									<svelte:element this={groupHeading} class={['growing__title', so_o?.title, so_oi?.[item.id]?.title]}>
										{#if has(item.link)}<SoLink link={item.link} appearance="plain" class="growing__link"><span data-so-text={so_text?.('items.title', item.id)}>{item.title}</span></SoLink>{:else}<span data-so-text={so_text?.('items.title', item.id)}>{item.title}</span>{/if}
									</svelte:element>
								{/if}
								{#if has(item.description)}<p data-so-text={so_text?.('items.description', item.id)} class={['growing__description', so_o?.description, so_oi?.[item.id]?.description]}>{item.description}</p>{/if}
								{#if has(item.linkLabel) && has(item.link)}<p class={['growing__cue', so_o?.cue, so_oi?.[item.id]?.cue]}>{#if has(item.title)}<span data-so-text={so_text?.('items.linkLabel', item.id)}>{item.linkLabel}</span>{:else}<SoLink link={item.link} appearance="plain" class="growing__link"><span data-so-text={so_text?.('items.linkLabel', item.id)}>{item.linkLabel}</span></SoLink>{/if}</p>{/if}
							</div>
						</li>
					{/if}
				{/each}
			</ol>
		{/if}
	</div>
</section>
{/if}

<style>
	.growing {
		--growing-ground: var(--so-color-opening, var(--so-color-background));
		align-content: center;
		overflow-wrap: anywhere;
		overflow: clip;
		padding-block: var(--so-space-xl) var(--so-space-2xl);
		padding-inline: var(--so-container-gutter);
		background: var(--growing-ground);
		color: var(--so-color-on-opening, var(--so-color-text));
	}
	.growing:where(.growing--tone-page, .growing--tone-muted) {
		--growing-ground: var(--so-color-background);
		color: var(--so-color-text);
	}
	.growing:where(.growing--tone-muted) {
		--growing-ground: var(--so-color-surface-alt);
	}
	.growing__inner {
		max-width: var(--so-container-content);
		margin-inline: auto;
	}
	/* --growing-heading-share: how many of twelve columns the heading takes beside the introduction. */
	.growing__head {
		--growing-heading-share: 7;
		display: flex;
		flex-direction: column;
		gap: var(--so-space-md);
	}
	.growing__say,
	.growing__aside {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: var(--so-space-xs);
		min-width: 0;
	}
	.growing__eyebrow,
	.growing__label {
		font-family: var(--so-text-eyebrow-family);
		font-size: var(--so-text-eyebrow-size);
		line-height: var(--so-text-eyebrow-line-height);
		font-weight: var(--so-text-eyebrow-weight);
		letter-spacing: var(--so-text-eyebrow-tracking);
		text-transform: var(--so-text-eyebrow-transform, none);
	}
	.growing__heading {
		max-width: 100%;
		font-family: var(--so-text-h1-family);
		font-size: var(--so-text-h1-size);
		line-height: var(--so-text-h1-line-height);
		font-weight: var(--so-text-h1-weight);
		letter-spacing: var(--so-text-h1-tracking);
		text-transform: var(--so-text-h1-transform, none);
		text-wrap: balance;
		overflow-wrap: anywhere;
	}
	.growing__lead {
		max-width: min(100%, 30em);
		font-family: var(--so-text-lead-family);
		font-size: var(--so-text-lead-size);
		line-height: var(--so-text-lead-line-height);
		text-wrap: pretty;
	}

	.growing__list {
		isolation: isolate;
		display: grid;
		gap: var(--so-space-lg);
		margin: var(--so-space-lg) 0 0;
		padding: 0;
		list-style: none;
	}
	.growing__group {
		position: relative;
		display: grid;
		grid-template-columns: clamp(5rem, 30vw, 7.5rem) minmax(0, 1fr);
		gap: 0 var(--so-space-md);
		align-content: start;
		min-width: 0;
	}
	.growing__tree {
		grid-row: 1;
		align-self: end;
		width: 100%;
		height: auto;
		fill: none;
		stroke-linecap: round;
	}
	/* On a phone the first drawings are drawn larger than life, so an acorn still reads. */
	.growing__tree--young {
		transform-origin: 50% 100%;
		scale: 1.45;
	}
	.growing__text {
		grid-column: 2;
		grid-row: 1;
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: var(--so-space-xs);
		min-width: 0;
		padding-block-end: var(--so-space-md);
	}
	.growing__frame {
		display: grid;
		grid-template: minmax(0, 1fr) / minmax(0, 1fr);
		grid-column: 1 / -1;
		grid-row: 3;
		width: 100%;
		aspect-ratio: 3 / 2;
		margin-block: var(--so-space-lg);
		overflow: hidden;
		border-radius: var(--so-radius-md);
	}
	:where(.growing__frame) :global(.growing__picture) {
		contain: size;
		min-height: 0;
		min-width: 0;
		width: 100%;
		height: 100%;
		object-fit: cover;
	}
	/* The ground each drawing stands on: one line from edge to edge of the page. */
	.growing__group::before {
		content: '';
		grid-column: 1 / -1;
		grid-row: 2;
		height: 4px;
		margin-inline: -100vw;
		background: currentColor;
	}
	/* Under the line is the page's own ground, with the picture on it. */
	.growing__group::after {
		content: '';
		z-index: -1;
		grid-column: 1 / -1;
		grid-row: 3;
		margin-inline: -100vw;
		background: var(--so-color-background);
	}
	.growing__group:where(:last-child)::after {
		margin-block-end: -100vh;
	}
	.growing__title {
		max-width: 100%;
		font-family: var(--so-text-h2-family);
		font-size: var(--so-text-h2-size);
		line-height: var(--so-text-h2-line-height);
		font-weight: var(--so-text-h2-weight);
		letter-spacing: var(--so-text-h2-tracking);
		text-wrap: balance;
		overflow-wrap: anywhere;
	}
	/* The whole group is its link. */
	:where(.growing__text) :global(a.growing__link) {
		display: inline-flex;
		align-items: center;
		min-width: min(100%, 44px);
		min-height: 44px;
		max-width: 100%;
		color: inherit;
		text-decoration: none;
	}
	:where(.growing__text:not(:has(.growing__cue))) :global(a.growing__link) {
		text-decoration: underline;
		text-underline-offset: 0.18em;
		text-decoration-thickness: 0.06em;
	}
	:where(.growing__text) :global(a.growing__link)::after {
		content: '';
		position: absolute;
		inset: 0;
	}
	:where(.growing__text) :global(a.growing__link:where(:focus-visible)) {
		outline: none;
	}
	:where(.growing__text) :global(a.growing__link:where(:focus-visible))::after {
		outline: 3px solid var(--so-color-text);
		outline-offset: 3px;
		box-shadow: 0 0 0 3px var(--so-color-surface);
	}
	.growing__description {
		max-width: min(100%, 32em);
		text-wrap: pretty;
	}
	.growing__cue {
		max-width: 100%;
		margin-block-start: var(--so-space-xs);
		font-weight: var(--so-text-button-weight);
		text-decoration: underline;
		text-underline-offset: 0.2em;
	}
	@media (hover: hover) {
		.growing__cue:where(.growing__group:hover *),
		:where(.growing__text:not(:has(.growing__cue))) :global(a.growing__link:where(:hover)) {
			text-decoration-thickness: 2px;
		}
	}

	/* The tree, in leaf greens mixed from the look's brand and highlight, and wood from its ink. */
	.growing__leaf { fill: color-mix(in srgb, var(--so-color-brand) 74%, var(--so-color-accent)); }
	.growing__light { fill: color-mix(in oklab, var(--so-color-brand) 58%, color-mix(in oklab, var(--so-color-accent) 55%, var(--so-color-surface))); }
	.growing__wood { fill: color-mix(in srgb, var(--so-color-error) 42%, var(--so-color-inverse)); }
	.growing__nut { fill: color-mix(in srgb, var(--so-color-error) 66%, var(--so-color-accent)); }
	.growing__stem,
	.growing__stake,
	.growing__shine,
	.growing__tie,
	.growing__rope {
		stroke: color-mix(in srgb, var(--so-color-brand) 74%, var(--so-color-accent));
		stroke-width: 9;
	}
	.growing__stem--thick,
	.growing__stake {
		stroke: color-mix(in srgb, var(--so-color-error) 42%, var(--so-color-inverse));
		stroke-width: 11;
	}
	.growing__stake {
		stroke: color-mix(in srgb, var(--so-color-error) 66%, var(--so-color-accent));
		stroke-width: 7;
	}
	.growing__shine {
		stroke: color-mix(in srgb, var(--so-color-accent) 60%, white);
		stroke-width: 6;
	}
	.growing__tie,
	.growing__rope {
		stroke: currentColor;
		stroke-width: 4;
	}
	.growing__seat {
		fill: color-mix(in srgb, var(--so-color-error) 78%, var(--so-color-accent));
	}

	@media (min-width: 768px) {
		.growing__head {
			flex-direction: row;
			align-items: end;
			gap: var(--so-space-xl);
		}
		.growing__say {
			flex: var(--growing-heading-share) 1 0;
		}
		.growing__aside {
			flex: calc(12 - var(--growing-heading-share)) 1 0;
		}
		.growing__list {
			grid-template-columns: repeat(3, minmax(0, 1fr));
			gap: 0 var(--so-space-xl);
		}
		.growing__list:where(.growing__list--two) {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
		.growing__list:where(.growing__list--one) {
			grid-template-columns: minmax(0, 28rem);
		}
		.growing__list:where(.growing__list--four) {
			grid-template-columns: repeat(4, minmax(0, 1fr));
		}
		.growing__title:where(.growing__list--four *) {
			font-size: var(--so-text-h3-size);
		}
		/* Four shared rows (drawing, ground, picture, words), so a group without a picture keeps its words level. */
		.growing__group {
			grid-template-columns: minmax(0, 1fr);
			grid-template-rows: subgrid;
			grid-row: span 4;
			gap: 0;
		}
		.growing__tree--young {
			scale: none;
		}
		.growing__tree {
			justify-self: center;
			max-width: 21rem;
		}
		.growing__frame {
			margin-block: var(--so-space-xl) 0;
		}
		/* From tablet up the words are under the line too, and its ground runs on to the foot of the section. */
		.growing__text {
			grid-column: 1;
			grid-row: 4;
			padding-block: var(--so-space-md) 0;
			color: var(--so-color-text);
		}
		:where(.growing__list--three.growing__list--rows .growing__group:nth-child(-n+3)) .growing__text {
			padding-block-end: var(--so-space-xl);
		}
		.growing__group::after {
			/* Only the final row carries the page colour to the section foot. */
			grid-row: 3 / span 2;
		}
	}
	@media (min-width: 768px) and (max-width: 1023px) {
		.growing__list:where(.growing__list--four) {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
		:where(.growing__list--four .growing__group:nth-child(-n+2)) .growing__text {
			padding-block-end: var(--so-space-xl);
		}
	}
</style>
