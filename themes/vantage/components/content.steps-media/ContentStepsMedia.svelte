<script>
	import { tick } from 'svelte';
	import { activeItem, has } from '../runtime/util.js';
	import SoIcon from '../runtime/Icon.svelte';
	import SoImage from '../runtime/Image.svelte';
	import SoLink from '../runtime/Link.svelte';

	let {
		eyebrow = '',
		heading = 'How a hardback is sewn',
		headingLevel = 'h2',
		lead = 'Three stages on the frame, each one by hand, so the finished book opens flat.',
		steps,
		startStep = 1,
		numbered = true,
		imageShape = 'landscape',
		stickyPicture = true,
		so_editing = false,
		variant_tone = 'default',
		variant_layout = 'default',
		so_text,
		so_oi,
		so_o = undefined,
		so_id = undefined,
		so_appear = undefined,
		so_stagger = undefined,
		class: className = ''
	} = $props();

	const uid = $props.id();
	const hasIntro = $derived(has(eyebrow) || has(heading) || has(lead));
	// Leave out rows that would have no name or nothing to open. Keep them in the editor to fill in.
	const entries = $derived(steps.filter((step) => so_editing || (
		has(step.title) && (has(step.description) || has(step.image) || (has(step.linkLabel) && has(step.link)))
	)));
	const expanded = $derived(variant_layout === 'expanded');
	const staged = $derived((variant_layout === 'default' || variant_layout === 'media-first') &&
		entries.every((step) => so_editing || has(step.image)));

	let chosen = $state(null);
	const open = $derived(activeItem(entries, chosen, Math.max(0, startStep - 1)));

	// Closing a long step above a new one can lift its title behind the header.
	// Leave scrolling to the visitor unless the title would disappear.
	async function choose(id, event) {
		const trigger = event.currentTarget;
		if (expanded || id === open) return;
		event.preventDefault();
		const before = trigger.getBoundingClientRect().top;
		chosen = id;
		await tick();
		const after = trigger.getBoundingClientRect().top;
		const offset = parseFloat(getComputedStyle(trigger).scrollMarginTop) || 0;
		if (after < before && after < offset) trigger.scrollIntoView({ block: 'start', behavior: 'instant' });
	}

	// A clock range in the text ("16:30–17:30", in any digits, a word written onto it or not) reads from its start time
	// whichever way the page runs: in right-to-left prose the Unicode bidi rules would otherwise show its end time first.
	const CLOCK_RANGE = /(?<![\p{N}:])(\p{Nd}{1,2}:\p{Nd}{2}[ \t\u00a0\u202f]*[–—-][ \t\u00a0\u202f]*\p{Nd}{1,2}:\p{Nd}{2})(?![\p{N}:])/u;
</script>

{#snippet prose(copy)}{#if CLOCK_RANGE.test(copy)}{#each String(copy).split(CLOCK_RANGE) as part, i (i)}{#if i % 2}<bdo dir="ltr">{part}</bdo>{:else}{part}{/if}{/each}{:else}{copy}{/if}{/snippet}

<section
	hidden={!so_editing && !hasIntro && !entries.length}
	data-numbered={numbered || undefined}
	data-shape={imageShape}
	class={['tour', 'so-section', `tour--tone-${variant_tone}`, `tour--layout-${variant_layout}`, numbered && 'tour--numbered', so_o?.root, className]}
	id={so_id} data-appear={so_appear} data-appear-stagger={so_stagger}
>
	<div class={['tour__inner', so_o?.container]}>
		{#if hasIntro}
			<div class={['tour__intro', so_o?.intro]}>
				{#if has(eyebrow)}<p data-so-text={so_text?.('eyebrow')} class="tour__eyebrow">{eyebrow}</p>{/if}
				{#if has(heading)}
					<svelte:element data-so-text={so_text?.('heading')} this={headingLevel} class={['tour__heading', so_o?.heading]}>{heading}</svelte:element>
				{/if}
				{#if has(lead)}<p data-so-text={so_text?.('lead')} class={['tour__lead', so_o?.lead]}>{lead}</p>{/if}
			</div>
		{/if}
		{#if entries.length}
			<div class={['tour__layout', so_o?.layout]} class:tour__layout--staged={staged}>
				<ol class={['tour__steps', so_o?.list]}>
					{#each steps as step (step.id)}
						{#if entries.some((entry) => entry.id === step.id)}
							<li class={['tour__step', so_o?.step, so_oi?.[step.id]?.step]}>
								<details
									class="tour__entry"
									name={expanded ? undefined : `tour-${uid}`}
									open={expanded || open === step.id}
									ontoggle={(event) => { if (!expanded && event.currentTarget.open) chosen = step.id; }}
								>
									<summary class={['tour__trigger', so_o?.stepTitle, so_oi?.[step.id]?.stepTitle]} onclick={(event) => choose(step.id, event)}>
										<span aria-hidden="true" class="tour__number">{#if numbered}{entries.findIndex((entry) => entry.id === step.id) + 1}{/if}</span>
										<span data-so-text={so_text?.('steps.title', step.id)} class="tour__label">{step.title}</span>
										{#if !expanded}<SoIcon name="plus" class="tour__toggle-icon" />{/if}
									</summary>
									<div class={['tour__details', so_o?.stepDetails, so_oi?.[step.id]?.stepDetails]}>
										{#if has(step.description)}
											<p data-so-text={so_text?.('steps.description', step.id)} class={['tour__text', so_o?.stepText, so_oi?.[step.id]?.stepText]}>{@render prose(step.description)}</p>
										{/if}
										{#if !staged && (has(step.image) || so_editing)}
											<figure class={['tour__inline', so_o?.inlinePicture, so_oi?.[step.id]?.inlinePicture]}>
												<SoImage image={step.image} sizes="auto, (min-width: 768px) 560px, 100vw" class={['tour__picture', so_o?.picture, so_oi?.[step.id]?.picture]} />
											</figure>
										{/if}
										{#if has(step.linkLabel) && (has(step.link) || so_editing)}
											<SoLink link={step.link} appearance="text" class={['tour__link', so_o?.stepLink, so_oi?.[step.id]?.stepLink]} data-so-text={so_text?.('steps.linkLabel', step.id)}>{step.linkLabel}</SoLink>
										{/if}
									</div>
								</details>
							</li>
						{/if}
					{/each}
				</ol>
				{#if staged}
					<div class={['tour__stage', stickyPicture && 'tour__stage--sticky', so_o?.stage]}>
						{#each steps as step (step.id)}
							{#if entries.some((entry) => entry.id === step.id)}
								<figure class={['tour__figure', open !== step.id && 'so-state-off']}>
									<SoImage image={step.image} sizes="auto, (min-width: 1280px) 700px, (min-width: 768px) 55vw, 100vw" class={['tour__picture', so_o?.picture, so_oi?.[step.id]?.picture]} />
								</figure>
							{/if}
						{/each}
					</div>
				{/if}
			</div>
		{/if}
	</div>
</section>

<style>

	.tour {
		--tour-ground: var(--so-color-background);
		--tour-closed: var(--so-color-surface-alt);
		--tour-rule: var(--so-color-border);
		--tour-number: calc(var(--so-text-body-size) * 2.25);
		--tour-edge: max(var(--so-container-gutter), calc((100cqi - var(--so-container-content)) / 2));
		container: tour / inline-size;
		align-content: center;
		padding-block: var(--so-space-section);
		background-color: var(--tour-ground);
		color: var(--so-color-text);
	}
	.tour:where(.tour--tone-muted) { --tour-ground: var(--so-color-surface-alt); --tour-closed: var(--so-color-background); }
	.tour:where(.tour--tone-inverse) {
		--tour-ground: var(--so-color-inverse);
		--tour-closed: color-mix(in srgb, var(--so-color-on-inverse) 12%, var(--so-color-inverse));
		--tour-rule: color-mix(in srgb, var(--so-color-on-inverse) 22%, transparent);
		color: var(--so-color-on-inverse);
	}
	.tour__inner {
		display: flex;
		flex-direction: column;
		gap: var(--so-space-lg);
		max-width: calc(var(--so-container-content) + 2 * var(--so-container-gutter));
		margin-inline: auto;
		padding-inline: var(--so-container-gutter);
	}

	/* The opening: label, heading and a sentence on the reading measure. */
	.tour__intro { display: flex; flex-direction: column; gap: var(--so-space-md); max-width: var(--so-container-reading); }
	.tour__eyebrow {
		margin: 0 0 calc(-1 * var(--so-space-xs));
		color: var(--so-surface-ink, var(--so-color-brand));
		font-family: var(--so-text-eyebrow-family);
		font-size: var(--so-text-eyebrow-size);
		font-weight: var(--so-text-eyebrow-weight);
		line-height: var(--so-text-eyebrow-line-height);
		letter-spacing: var(--so-text-eyebrow-tracking);
		text-transform: var(--so-text-eyebrow-transform);
	}
	:where(.tour--tone-inverse) .tour__eyebrow { color: var(--so-color-accent); }
	.tour__heading {
		margin: 0;
		max-width: 18em;
		font-family: var(--so-text-h2-family);
		font-size: calc(var(--so-text-h2-size) * 0.8);
		font-weight: var(--so-text-h2-weight);
		line-height: var(--so-text-h2-line-height);
		letter-spacing: var(--so-text-h2-tracking);
		text-wrap: balance;
	}
	.tour__lead { margin: 0; max-width: 34em; font-size: var(--so-text-lead-size); line-height: var(--so-text-lead-line-height); text-wrap: pretty; }

	.tour__layout { --tour-split: 6; display: flex; flex-direction: column; row-gap: var(--so-space-2xl); }
	.tour__steps { min-width: 0; margin: 0; padding: 0; list-style: none; }
	/* With no picture beside it, the list keeps to the reading measure. */
	.tour__steps:where(:not(.tour__layout--staged > *)) { max-width: calc(var(--so-container-reading) + var(--tour-number) + var(--so-space-md)); }
	.tour__step { position: relative; }

	.tour__step::after {
		content: '';
		position: absolute;
		inset-block-end: 0;
		inset-inline: calc(var(--tour-number) + var(--so-space-md)) 0;
		border-block-end: 1px solid var(--tour-rule);
	}
	.tour__step:where(:last-child)::after { content: none; }
	.tour__trigger {
		position: relative;
		display: flex;
		align-items: center;
		gap: var(--so-space-md);
		min-height: 44px;
		padding-block: var(--so-space-md);
		font-family: var(--so-text-h3-family);
		font-size: var(--so-text-h3-size);
		font-weight: var(--so-text-h3-weight);
		line-height: var(--so-text-h3-line-height);
		letter-spacing: var(--so-text-h3-tracking);
	}
	.tour__label { flex: 1; min-width: 0; text-wrap: balance; }
	:global(.tour__toggle-icon) { flex: none; width: 1.1em; height: 1.1em; color: var(--so-surface-ink, var(--so-color-brand)); }
	:where(.tour--tone-inverse) :global(.tour__toggle-icon) { color: var(--so-color-accent); }

	/* What a step opens to, under its title, beside the rule. */
	.tour__details {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: var(--so-space-sm);
		padding-block: 0 var(--so-space-lg);
		padding-inline: calc(var(--tour-number) + var(--so-space-md)) 0;
	}
	.tour__text { margin: 0; max-width: 34em; text-wrap: pretty; }
	:where(.tour--tone-inverse) .tour__text { color: color-mix(in srgb, currentColor 86%, transparent); }
	.tour__inline { margin: var(--so-space-xs) 0 0; width: 100%; }

	/* Pictures: square-cornered, in the shape chosen. */
	:global(.tour__picture) { display: block; width: 100%; height: auto; aspect-ratio: 4 / 3; object-fit: cover; border-radius: var(--so-radius-picture, 0); }
	:where([data-shape='wide']) :global(.tour__picture) { aspect-ratio: 16 / 9; }
	:where([data-shape='square']) :global(.tour__picture) { aspect-ratio: 1; }
	:where([data-shape='portrait']) :global(.tour__picture) { aspect-ratio: 4 / 5; }
	:where([data-shape='original']) :global(.tour__picture) { aspect-ratio: auto; }

	/* The stage: the open step's picture, across the window on a phone and out to its edge beside the steps. */
	.tour__stage { min-width: 0; }
	.tour__figure { margin: 0; margin-inline: calc(-1 * var(--tour-edge)); }
	.tour__stage:where(.tour--layout-media-first *) { order: -1; }
	@container tour (min-width: 768px) {
		.tour__layout:where(.tour__layout--staged) { flex-direction: row; align-items: flex-start; column-gap: var(--so-space-2xl); }
		.tour__steps:where(.tour__layout--staged > *) { flex: var(--tour-split) 1 0; }
		.tour__stage { flex: calc(12 - var(--tour-split)) 1 0; }
		.tour__stage:where(.tour__stage--sticky) { position: sticky; inset-block-start: calc(var(--so-header-offset, 0px) + var(--so-space-xl)); align-self: start; }
		.tour__figure { margin-inline: 0 calc(-1 * var(--tour-edge)); }
		.tour__figure:where(.tour--layout-media-first *) { margin-inline: calc(-1 * var(--tour-edge)) 0; }
		.tour__inline { max-width: 36rem; }
	}
	.tour__number { width: var(--tour-number); flex: none; font-weight: var(--so-text-h3-weight); font-variant-numeric: tabular-nums; }
	.tour__number:where(.tour:not(.tour--numbered) *) { display: none; }
</style>
