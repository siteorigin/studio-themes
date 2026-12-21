<script>
	/**
	 * A joined board with numbered rows. On a phone each photograph follows its own step.
	 * Each picture appears once, with its own ID for the matching button. The whole sequence
	 * stays available in print and when scripts are off.
	 */
	import { tick } from 'svelte';
	import { activeItem, has, itemKey } from '../runtime/util.js';
	import SoImage from '../runtime/Image.svelte';
	import SoLink from '../runtime/Link.svelte';

	let {
		eyebrow = 'A typical session',
		heading = 'What a first visit looks like',
		headingLevel = 'h2',
		lead = 'From your first hello to the end of the session, here’s what to expect at the hall.',
		steps,
		stepLabel = 'Step',
		startStep = 1,
		variant_display = 'tour',
		so_editing,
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
	const detail = (step) => has(step.description) || has(step.image);
	const visible = (step) => !!so_editing || has(step.title) || detail(step);
	const rows = $derived((steps ?? []).filter(visible));
	const options = $derived(rows.filter(detail));
	const pictured = $derived(rows.some((step) => has(step.image)));
	const interactive = $derived(variant_display === 'tour' && options.length > 1);
	// Count only rows with something to reveal. A chosen step survives a reorder.
	let chosen = $state(null);
	const open = $derived(activeItem(options, chosen, Math.max(0, Math.trunc(startStep || 1) - 1)));
	// Closing a tall photograph above a later step can move its button out of sight.
	async function choose(step, button) {
		if (open === step.id) return;
		chosen = step.id;
		await tick();
		if (button.isConnected) button.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' });
	}

	const number = (step) => rows.findIndex((row) => row.id === step.id) + 1;
	const title = (step) => has(step.title) ? step.title : `${has(stepLabel) ? stepLabel : 'Step'} ${number(step)}`;
	const detailsId = (step) => `${uid}-details-${itemKey(step.id)}`;
	const pictureId = (step) => `${uid}-picture-${itemKey(step.id)}`;
	const controls = (step) => [has(step.description) && detailsId(step), has(step.image) && pictureId(step)].filter(Boolean).join(' ');
	// A clock range in the text ("16:30–17:30", in any digits, a word written onto it or not) reads from its start time
	// whichever way the page runs: in right-to-left prose the Unicode bidi rules would otherwise show its end time first.
	const CLOCK_RANGE = /(?<![\p{N}:])(\p{Nd}{1,2}:\p{Nd}{2}[ \t\u00a0\u202f]*[–—-][ \t\u00a0\u202f]*\p{Nd}{1,2}:\p{Nd}{2})(?![\p{N}:])/u;
</script>

{#snippet prose(copy)}{#if CLOCK_RANGE.test(copy)}{#each String(copy).split(CLOCK_RANGE) as part, i (i)}{#if i % 2}<bdo dir="ltr">{part}</bdo>{:else}{part}{/if}{/each}{:else}{copy}{/if}{/snippet}

{#if hasIntro || rows.length || so_editing}
<section
	class={['tour', 'so-section', `tour--tone-${variant_tone}`, `tour--layout-${variant_layout}`, !pictured && 'tour--words', interactive && 'tour--interactive', so_o?.root, className]}
	id={so_id} data-appear={so_appear} data-appear-stagger={so_stagger}
>
	<div class={['tour__inner', so_o?.container]}>
		{#if hasIntro}
			<div class={['tour__intro', so_o?.intro]}>
				{#if has(eyebrow)}<p data-so-text={so_text?.('eyebrow')} class={['tour__eyebrow', so_o?.eyebrow]}>{eyebrow}</p>{/if}
				{#if has(heading)}
					<svelte:element this={headingLevel} data-so-text={so_text?.('heading')} class={['tour__heading', so_o?.heading]}>{heading}</svelte:element>
				{/if}
				{#if has(lead)}<p data-so-text={so_text?.('lead')} class={['tour__lead', so_o?.lead]}>{lead}</p>{/if}
			</div>
		{/if}
		{#if rows.length}
			<div class={['tour__layout', so_o?.layout]}>
				<ol role="list" class={['tour__steps', so_o?.list]}>
					{#each steps as step (step.id)}
						{#if visible(step)}
							<li class={['tour__step', !has(step.image) && 'tour__step--words', so_o?.step, so_oi?.[step.id]?.step]} style:--tour-row={number(step)}>
								{#if interactive && detail(step)}
									<SoLink
										data-so-text={so_text?.('steps.title', step.id)}
										appearance="plain"
										so_control
										class={['tour__trigger', so_o?.stepTitle, so_oi?.[step.id]?.stepTitle]}
										onclick={(event) => choose(step, event.currentTarget)}
										aria-expanded={open === step.id}
										aria-disabled={open === step.id ? 'true' : undefined}
										aria-controls={controls(step)}
									>{title(step)}</SoLink>
								{:else}
									<span data-so-text={so_text?.('steps.title', step.id)} class={['tour__trigger', so_o?.stepTitle, so_oi?.[step.id]?.stepTitle]}>{title(step)}</span>
								{/if}
								{#if has(step.description)}
									<p
										data-so-text={so_text?.('steps.description', step.id)}
										id={detailsId(step)}
										class={['tour__text', so_o?.stepText, so_oi?.[step.id]?.stepText, interactive && open !== step.id && 'so-state-off']}
									>{@render prose(step.description)}</p>
								{/if}
							</li>
						{/if}
					{/each}
				</ol>
				{#if pictured}
					<div class={['tour__stage', so_o?.stage]}>
						{#each steps as step (step.id)}
							{#if visible(step) && (has(step.image) || (interactive && detail(step)))}
								<figure
									id={pictureId(step)}
									class={['tour__figure', !has(step.image) && 'tour__figure--words', interactive && open !== step.id && 'so-state-off']}
									style:--tour-row={number(step)}
								>
									{#if has(step.image)}
										<div class="tour__crop">
											<SoImage
												image={step.image}
												sizes="auto, 100vw"
												class={['tour__picture', so_o?.picture, so_oi?.[step.id]?.picture]}
											/>
										</div>
									{:else}
										<div class="tour__plate" aria-hidden="true">
											<span class="tour__plate-number">{number(step)}</span>
											<span class="tour__plate-title">{title(step)}</span>
										</div>
									{/if}
								</figure>
							{/if}
						{/each}
					</div>
				{/if}
			</div>
		{/if}
	</div>
</section>
{/if}

<style>
	:where(.tour--tone-default) {
		background-color: var(--so-color-background);
		color: var(--so-color-text);
	}
	:where(.tour--tone-muted) {
		background-color: var(--so-color-surface-alt);
		color: var(--so-color-text);
	}
	:where(.tour--tone-inverse) {
		background-color: var(--so-color-inverse);
		color: var(--so-color-on-inverse);
	}

	:where(.tour) {
		--tour-rule: var(--so-color-border);
		--tour-panel: var(--so-color-surface);
	}
	.tour {
		align-content: center;
		overflow-wrap: anywhere;
		padding-block: var(--so-space-section);
		padding-inline: var(--so-container-gutter);
	}
	:where(.tour--tone-inverse) {
		--tour-rule: color-mix(in srgb, currentColor 16%, transparent);
		--tour-panel: color-mix(in srgb, currentColor 6%, transparent);
	}
	.tour__inner {
		display: flex;
		flex-direction: column;
		gap: var(--so-space-xl);
		max-width: var(--so-container-content);
		margin-inline: auto;
	}
	.tour__intro {
		display: flex;
		flex-direction: column;
		gap: var(--so-space-sm);
		max-width: 40rem;
	}
	.tour__eyebrow {
		font-family: var(--so-text-eyebrow-family);
		font-size: var(--so-text-eyebrow-size);
		line-height: var(--so-text-eyebrow-line-height);
		font-weight: var(--so-text-eyebrow-weight);
		letter-spacing: var(--so-text-eyebrow-tracking);
		color: var(--so-surface-ink, var(--so-color-brand));
		margin-block-end: calc(var(--so-space-xs) - var(--so-space-sm));
	}
	.tour__heading {
		font-family: var(--so-text-h2-family);
		font-size: var(--so-text-h2-size);
		line-height: var(--so-text-h2-line-height);
		font-weight: var(--so-text-h2-weight);
		letter-spacing: var(--so-text-h2-tracking);
		text-transform: var(--so-text-h2-transform);
	}
	.tour__lead {
		font-family: var(--so-text-lead-family);
		font-size: var(--so-text-lead-size);
		line-height: var(--so-text-lead-line-height);
		letter-spacing: var(--so-text-lead-tracking);
		max-width: 34em;
	}

	/* The list and its pictures stay in separate parts for the canvas divider. In one column
	   their shared row numbers interleave them, with a photograph after its own words. */
	.tour__layout {
		--tour-split: 6;
		display: flex;
		flex-direction: column;
		counter-reset: tour;
		overflow: clip;
		border: 1px solid var(--tour-rule);
		border-radius: var(--so-radius-board, var(--so-radius-lg));
		background: var(--tour-panel);
	}
	.tour__steps,
	.tour__stage {
		display: contents;
	}
	.tour__step,
	.tour__figure {
		order: var(--tour-row);
		min-width: 0;
	}
	.tour__step {
		position: relative;
		counter-increment: tour;
		padding-block-end: var(--so-space-xs);
	}
	.tour__step:where(:not(:first-child)) {
		border-block-start: 1px solid var(--tour-rule);
	}
	/* The number sits beside the title's first line, in the room its padding keeps, filled once its step is the open one. */
	:where(.tour__steps) :global(.tour__trigger::before) {
		content: counter(tour);
		position: absolute;
		align-self: flex-start;
		margin-inline-start: calc(-2rem - var(--so-space-sm));
		display: grid;
		place-items: center;
		width: 2rem;
		height: 2rem;
		border: 1px solid color-mix(in srgb, currentColor 40%, transparent);
		border-radius: var(--so-radius-sm);
		font-family: var(--so-text-h3-family);
		font-size: var(--so-text-small-size);
		font-weight: var(--so-text-h3-weight);
		font-variant-numeric: tabular-nums;
		line-height: 1;
		letter-spacing: normal;
		pointer-events: none;
	}
	:where(.tour__steps) :global(.tour__trigger:where([aria-expanded='true'])::before) {
		border-color: var(--so-surface-ink, var(--so-color-brand));
		background: var(--so-surface-ink, var(--so-color-brand));
		color: var(--so-surface-ink-text, var(--so-color-on-brand));
	}
	:where(.tour__steps) :global(.tour__trigger) {
		display: flex;
		align-items: center;
		width: 100%;
		min-height: calc(2rem + 2 * var(--so-space-sm));
		padding-block: var(--so-space-sm);
		padding-inline: calc(var(--so-space-md) + 2rem + var(--so-space-sm)) var(--so-space-md);
		font-family: var(--so-text-h3-family);
		font-size: var(--so-text-body-size);
		line-height: var(--so-text-h3-line-height);
		font-weight: var(--so-text-h3-weight);
		letter-spacing: var(--so-text-h3-tracking);
		text-align: start;
		text-decoration: none;
	}
	.tour__text {
		padding-inline: calc(var(--so-space-md) + 2rem + var(--so-space-sm)) var(--so-space-md);
		padding-block-end: var(--so-space-sm);
		font-size: var(--so-text-small-size);
		line-height: var(--so-text-small-line-height);
		max-width: 32em;
	}
	:where(.tour--tone-default, .tour--tone-muted) .tour__text {
		color: var(--so-color-muted);
	}

	/* Keep the keyboard ring inside the rounded corners of the board. */
	:where(.tour__steps) :global(.tour__trigger:where(:focus-visible)) {
		outline-offset: -4px;
	}
	@media (hover: hover) {
		:where(.tour__steps) :global(.tour__trigger:where([aria-expanded='false']:hover)) {
			text-decoration: underline;
			text-underline-offset: 0.2em;
		}
	}
	.tour__step:where(:has(:global([aria-expanded='true']))) {
		background: color-mix(in srgb, var(--so-surface-ink, var(--so-color-brand)) 9%, transparent);
	}
	.tour__figure {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		overflow: clip;
		background: var(--so-color-surface-alt);
	}
	.tour__figure:where(.tour__figure--words) {
		display: none;
	}
	.tour__crop {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		overflow: clip;
	}
	:where(.tour__crop) :global(.tour__picture) {
		align-self: stretch;
		width: 100%;
		min-width: 0;
		min-height: 0;
		aspect-ratio: 4 / 3;
		height: auto;
		object-fit: cover;
	}
	/* Give a missing photograph the large type of a day on the board. */
	.tour__plate {
		container-type: inline-size;
		display: flex;
		aspect-ratio: 4 / 3;
		min-height: 100%;
		width: 100%;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		text-align: center;
		gap: var(--so-space-sm);
		padding: var(--so-space-lg);
		color: var(--so-color-on-brand);
		background: var(--so-color-brand);
	}
	:where(.tour--tone-inverse) .tour__plate {
		background: var(--so-color-accent);
		color: var(--so-color-on-accent, var(--so-color-text));
	}
	.tour__plate-number {
		font-family: var(--so-text-h3-family);
		font-weight: var(--so-text-h3-weight);
		font-size: min(2.25 * var(--so-text-display-size), 55cqi);
		line-height: 1;
		font-variant-numeric: tabular-nums;
	}
	.tour__plate-title {
		font-family: var(--so-text-h3-family);
		font-size: var(--so-text-h3-size);
		line-height: var(--so-text-h3-line-height);
		font-weight: var(--so-text-h3-weight);
		letter-spacing: var(--so-text-h3-tracking);
	}
	@media (min-width: 768px) {
		.tour__step {
			display: flex;
			flex-direction: column;
			justify-content: center;
			padding-block: var(--so-space-sm);
		}
		:where(.tour__steps) :global(.tour__trigger::before) {
			margin-inline-start: calc(-2rem - var(--so-space-md));
		}
		:where(.tour__steps) :global(.tour__trigger) {
			padding-inline: calc(var(--so-space-lg) + 2rem + var(--so-space-md)) var(--so-space-lg);
			font-size: var(--so-text-h3-size);
		}
		.tour__text {
			padding-inline: calc(var(--so-space-lg) + 2rem + var(--so-space-md)) var(--so-space-lg);
		}
		/* When several pictures show, each row gets its own frame. */
		:where(.tour:not(.tour--words)) .tour__layout {
			--tour-words: calc(100% * var(--tour-split) / 12);
			--tour-start: 1;
			--tour-end: 2;
			display: grid;
			grid-template-columns: var(--tour-words) minmax(0, 1fr);
		}
		:where(.tour--layout-media-first:not(.tour--words)) .tour__layout {
			--tour-start: 2;
			--tour-end: 1;
			grid-template-columns: minmax(0, 1fr) var(--tour-words);
		}
		.tour__step {
			grid-column: var(--tour-start);
			grid-row: var(--tour-row);
		}
		.tour__step:where(.tour__step--words) {
			grid-column: 1 / -1;
		}
		.tour__figure {
			grid-column: var(--tour-end);
			grid-row: var(--tour-row);
		}
		:where(.tour__crop) :global(.tour__picture) {
			height: 100%;
		}
		/* With no pictures, a short title and its explanation share the line. */
		.tour__step:where(.tour--words *) {
			display: grid;
			grid-template-columns: minmax(0, 5fr) minmax(0, 7fr);
			align-items: center;
		}
		:where(.tour--words .tour__steps) :global(.tour__trigger::before) {
			align-self: center;
		}
		.tour__text:where(.tour--words *) {
			padding-inline-start: 0;
			padding-block: var(--so-space-sm);
			font-size: var(--so-text-body-size);
			line-height: var(--so-text-body-line-height);
		}
	}

	/* With one step open, its picture fills the entire side. Without scripts and in print,
	   the individual words and pictures keep their rows. */
	@media screen and (min-width: 768px) {
		:where(:global(.so-js) .tour--interactive:not(.tour--words)) .tour__steps {
			display: flex;
			grid-column: var(--tour-start);
			grid-row: 1;
			flex-direction: column;
			min-width: 0;
		}
		:where(:global(.so-js) .tour--interactive:not(.tour--words)) .tour__step {
			flex: 1 1 auto;
		}
		:where(:global(.so-js) .tour--interactive) .tour__stage {
			display: grid;
			grid-column: var(--tour-end);
			grid-row: 1;
			min-width: 0;
			grid-template-columns: minmax(0, 1fr);
		}
		:where(:global(.so-js) .tour--interactive) .tour__figure {
			display: grid;
			grid-column: 1;
			grid-row: 1;
		}
	}
	@media print {
		.tour__step,
		.tour__figure {
			break-inside: avoid;
		}
	}
</style>
