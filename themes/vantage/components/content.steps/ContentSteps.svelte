<script>
	import { has } from '../runtime/util.js';
	import SoIcon from '../runtime/Icon.svelte';
	import SoLink from '../runtime/Link.svelte';

	let {
		eyebrow = '',
		heading = 'From your file to a box of books',
		headingLevel = 'h2',
		lead = 'Nothing is printed until you have held a proof and said yes.',
		steps,
		actionLabel = '',
		actionLink = null,
		subject = '',
		markerStyle = 'number',
		actionStyle = 'primary',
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

	/** Each step's title sits one level below the section's heading (Heading 6 at most), so the outline skips none. */
	const hasIntro = $derived(has(eyebrow) || has(heading) || has(lead));
	const itemHeading = $derived(`h${Math.min(Number(/^h([1-6])$/.exec(headingLevel)?.[1] ?? 2) + 1, 6)}`);

	const destination = $derived.by(() => {
		if (!has(subject) || !actionLink?.href?.startsWith('/') || actionLink.href.startsWith('//')) return actionLink;
		const [path, hash] = actionLink.href.split('#');
		const query = (path.includes('?') ? '&' : '?') + 'enquiry=' + encodeURIComponent(subject.trim());
		return { ...actionLink, href: path + query + (hash ? '#' + hash : '') };
	});

	// A clock range in the text ("16:30–17:30", in any digits, a word written onto it or not) reads from its start time
	// whichever way the page runs: in right-to-left prose the Unicode bidi rules would otherwise show its end time first.
	const CLOCK_RANGE = /(?<![\p{N}:])(\p{Nd}{1,2}:\p{Nd}{2}[ \t\u00a0\u202f]*[–—-][ \t\u00a0\u202f]*\p{Nd}{1,2}:\p{Nd}{2})(?![\p{N}:])/u;
</script>

{#snippet prose(copy)}{#if CLOCK_RANGE.test(copy)}{#each String(copy).split(CLOCK_RANGE) as part, i (i)}{#if i % 2}<bdo dir="ltr">{part}</bdo>{:else}{part}{/if}{/each}{:else}{copy}{/if}{/snippet}

<section
	hidden={!so_editing && !hasIntro && !has(steps) && !(has(actionLabel) && has(actionLink))}
	data-marker={markerStyle}
	data-editing={so_editing || undefined}
	class={['steps', 'so-section', `steps--tone-${variant_tone}`, `steps--layout-${variant_layout}`, so_o?.root, className]}
	id={so_id} data-appear={so_appear} data-appear-stagger={so_stagger}
>
	<div class={['steps__inner', so_o?.container]}>
		{#if hasIntro}
			<div class={['steps__side', so_o?.introSide]}>
				<div class={['steps__intro', so_o?.intro]}>
					{#if has(eyebrow)}<p data-so-text={so_text?.('eyebrow')} class="steps__eyebrow">{eyebrow}</p>{/if}
					{#if has(heading)}
						<svelte:element this={headingLevel} data-so-text={so_text?.('heading')} class={['steps__heading', so_o?.heading]}>{heading}</svelte:element>
					{/if}
					{#if has(lead)}<p data-so-text={so_text?.('lead')} class={['steps__lead', so_o?.lead]}>{lead}</p>{/if}
				</div>
			</div>
		{/if}
		{#if has(steps)}
			<ol class={['steps__list', so_o?.list]}>
				{#each steps as item, i (item.id)}
					{#if so_editing || has(item.title) || has(item.description) || has(item.timing) || (has(item.linkLabel) && has(item.link))}
						<li class={['steps__step', so_o?.step, so_oi?.[item.id]?.step]}>
							{#if markerStyle !== 'none'}
								<div class="steps__track" aria-hidden="true">
									<div class={['steps__marker', so_o?.marker, so_oi?.[item.id]?.marker]}>
										{#if markerStyle === 'icon'}<SoIcon name={item.icon} class="steps__icon" />{:else}{String(i + 1).padStart(2, '0')}{/if}
									</div>
								</div>
							{/if}
							<div class="steps__body">
								{#if has(item.title)}
									<svelte:element this={itemHeading} data-so-text={so_text?.('steps.title', item.id)} class={['steps__title', so_o?.stepTitle, so_oi?.[item.id]?.stepTitle]}>{item.title}</svelte:element>
								{/if}
								{#if has(item.timing)}
									<p data-so-text={so_text?.('steps.timing', item.id)} class={['steps__timing', so_o?.timing, so_oi?.[item.id]?.timing]}>{@render prose(item.timing)}</p>
								{/if}
								{#if has(item.description)}
									<p data-so-text={so_text?.('steps.description', item.id)} class={['steps__text', so_o?.stepText, so_oi?.[item.id]?.stepText]}>{@render prose(item.description)}</p>
								{/if}
								{#if has(item.linkLabel) && (has(item.link) || so_editing)}
									<SoLink data-so-text={so_text?.('steps.linkLabel', item.id)} link={item.link} appearance="text" class={['steps__link', so_o?.stepLink, so_oi?.[item.id]?.stepLink]}>{item.linkLabel}</SoLink>
								{/if}
							</div>
						</li>
					{/if}
				{/each}
			</ol>
		{/if}
		{#if has(actionLabel) && (has(actionLink) || so_editing)}
			<SoLink data-so-text={so_text?.('actionLabel')} link={destination} appearance={actionStyle} class={['steps__action', so_o?.action]}>{actionLabel}</SoLink>
		{/if}
	</div>
</section>

<style>
	.steps {
		--steps-ground: var(--so-color-background);
		--steps-rule: var(--so-color-border);
		padding-block: var(--so-space-section);
		align-content: center;
		background-color: var(--steps-ground);
		color: var(--so-color-text);
	}
	.steps:where(.steps--tone-muted) { --steps-ground: var(--so-color-surface-alt); --steps-rule: color-mix(in srgb, var(--so-color-text) 22%, transparent); }
	.steps:where(.steps--tone-inverse) {
		--steps-ground: var(--so-color-inverse);
		--steps-rule: color-mix(in srgb, var(--so-color-on-inverse) 26%, transparent);
		color: var(--so-color-on-inverse);
	}
	.steps:where(:not([data-editing], :has(.steps__intro, .steps__step, :global(.steps__action)))) { display: none; }

	/* The Container part. Its split is how many of twelve columns the heading takes beside the steps when split. */
	.steps__inner {
		--steps-split: 5;
		max-width: calc(var(--so-container-content) + 2 * var(--so-container-gutter));
		margin-inline: auto;
		padding-inline: var(--so-container-gutter);
	}

	/* The opening. */
	.steps__side { min-width: 0; margin-block-end: var(--so-space-lg); }
	.steps__intro { max-width: var(--so-container-reading); }
	.steps__eyebrow { margin: 0 0 var(--so-space-xs); color: var(--so-surface-ink, var(--so-color-brand)); font-size: var(--so-text-eyebrow-size); font-weight: var(--so-text-eyebrow-weight); letter-spacing: var(--so-text-eyebrow-tracking); text-transform: var(--so-text-eyebrow-transform); }
	:where(.steps--tone-inverse) .steps__eyebrow { color: var(--so-color-accent); }
	.steps__heading { margin: 0; max-width: 18em; font-family: var(--so-text-h2-family); font-size: var(--so-text-h2-size); font-weight: var(--so-text-h2-weight); line-height: var(--so-text-h2-line-height); letter-spacing: var(--so-text-h2-tracking); text-wrap: balance; }
	.steps__lead { margin: var(--so-space-md) 0 0; max-width: 34em; font-size: var(--so-text-lead-size); line-height: var(--so-text-lead-line-height); text-wrap: pretty; }

	.steps__list { margin: 0; padding: 0; display: grid; gap: var(--so-space-xl) var(--so-grid-gutter); list-style: none; }
	.steps__step { min-width: 0; padding-block-start: var(--so-space-md); border-block-start: 2px solid currentColor; }
	.steps__marker { margin-block-end: var(--so-space-md); font: 780 var(--so-text-h2-size)/1 var(--so-font-display); letter-spacing: var(--so-text-display-tracking); }
	:global(.steps__icon) { width: 1em; height: 1em; }
	:where(.steps--layout-cards) .steps__step { padding: var(--so-space-lg); background: color-mix(in srgb,currentColor 5%,transparent); }
	@media (min-width: 768px) {
		:where(.steps--layout-default,.steps--layout-cards) .steps__list { grid-template-columns: repeat(auto-fit,minmax(min(100%,15rem),1fr)); }
	}
	/* Keep four steps in pairs while only three columns would fit. */
	@media (min-width: 768px) and (max-width: 1151px) {
		:where(.steps--layout-default) .steps__list:where(:has(> :nth-child(4):last-child)) { grid-template-columns: repeat(2, minmax(0, 1fr)); }
	}
	.steps__title { margin: 0; font-family: var(--so-text-h3-family); font-size: var(--so-text-h3-size); font-weight: var(--so-text-h3-weight); line-height: var(--so-text-h3-line-height); letter-spacing: var(--so-text-h3-tracking); text-wrap: balance; }
	.steps__timing {
		margin: var(--so-space-2xs) 0 0;
		color: var(--so-color-muted);
		font-family: var(--so-font-figures, var(--so-font-body));
		font-size: var(--so-text-small-size);
		font-weight: var(--so-text-eyebrow-weight);
		font-variant-numeric: tabular-nums;
		line-height: var(--so-text-small-line-height);
	}
	:where(.steps--tone-inverse) .steps__timing { color: color-mix(in srgb, currentColor 78%, transparent); }
	.steps__text { margin: var(--so-space-sm) 0 0; max-width: 34em; text-wrap: pretty; }
	:global(.steps__link) { margin-block-start: var(--so-space-sm); }
	:global(.steps__action) { margin-block-start: var(--so-space-2xl); }

	/* Heading beside steps: the heading pinned in its columns, the steps down the rule beside it. */
	@media (min-width: 768px) {
		:where(.steps--layout-split) .steps__inner {
			display: grid;
			grid-template-columns: repeat(12, minmax(0, 1fr));
			column-gap: var(--so-grid-gutter);
			align-items: start;
		}
		:where(.steps--layout-split) .steps__side { grid-column: 1 / span var(--steps-split); margin-block-end: 0; padding-inline-end: var(--so-space-xl); position: sticky; inset-block-start: calc(var(--so-header-offset, 0px) + var(--so-space-xl)); }
		:where(.steps--layout-split) .steps__list { grid-column: calc(var(--steps-split) + 1) / -1; }
		:where(.steps--layout-split .steps__inner) > :global(.steps__action) { grid-column: calc(var(--steps-split) + 1) / -1; justify-self: start; }
	}

	/* Vertical timeline: the column at every width, a little more room between steps. */
	:where(.steps--layout-timeline) .steps__intro { margin-inline: 0; }
	:where(.steps--layout-timeline) .steps__list { gap: var(--so-space-2xl); max-width: var(--so-container-reading); }
</style>
