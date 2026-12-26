<script>
	import { has } from '../runtime/util.js';
	import SoImage from '../runtime/Image.svelte';
	import SoLink from '../runtime/Link.svelte';

	let {
		eyebrow = '',
		heading = 'Who makes your book',
		headingLevel = 'h2',
		lead = 'Three people and one room: the book is printed, sewn and bound where you can see it being made.',
		people,
		portraitShape = 'portrait',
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

	// Without a section heading, the names take its place in the outline.
	const itemHeading = $derived(`h${Math.min(Number(/^h([1-6])$/.exec(headingLevel)?.[1] ?? 2) + (has(heading) ? 1 : 0), 6)}`);
	const profiles = $derived(variant_layout === 'profiles');
</script>

<section class={['team', 'so-section', `team--tone-${variant_tone}`, `team--layout-${variant_layout}`, `team--shape-${portraitShape}`, so_o?.root, className]} id={so_id} data-appear={so_appear} data-appear-stagger={so_stagger}>
	<div class={['team__inner', so_o?.container]}>
		{#if has(eyebrow) || has(heading) || has(lead)}
			<div class={['team__intro', so_o?.intro]}>
				{#if has(eyebrow)}<p data-so-text={so_text?.('eyebrow')} class="team__eyebrow">{eyebrow}</p>{/if}
				{#if has(heading)}
					<svelte:element this={headingLevel} data-so-text={so_text?.('heading')} class={['team__heading', so_o?.heading]}>{heading}</svelte:element>
				{/if}
				{#if has(lead)}<p data-so-text={so_text?.('lead')} class={['team__lead', so_o?.lead]}>{lead}</p>{/if}
			</div>
		{/if}
		{#if has(people)}
			<ul class={['team__grid', so_o?.grid]}>
				{#each people as item (item.id)}
					{#if has(item.name) || has(item.portrait) || has(item.role) || has(item.bio)}
						<li class={['team__member', so_o?.card, so_oi?.[item.id]?.card]}>
							{#if has(item.portrait) || has(item.name) || has(item.role)}
								<div class="team__id">
								{#if has(item.portrait)}
									<SoImage image={item.portrait} sizes={variant_layout === 'directory' || portraitShape === 'round' ? '10rem' : profiles ? 'auto, (min-width: 640px) 50vw, 100vw' : 'auto, (min-width: 1024px) 25vw, (min-width: 560px) 50vw, 100vw'} class={['team__portrait', so_o?.portrait, so_oi?.[item.id]?.portrait]} />
								{/if}
								{#if has(item.name)}
									<svelte:element this={itemHeading} class={['team__name', so_o?.name, so_oi?.[item.id]?.name]}>
										{#if has(item.link)}
											<SoLink data-so-text={so_text?.('people.name', item.id)} link={item.link} appearance="plain" class="team__link">
												{item.name}{#if profiles}<svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M5 19 19 5M6 5h13v13"/></svg>{/if}
											</SoLink>
										{:else}
											<span data-so-text={so_text?.('people.name', item.id)}>{item.name}</span>
										{/if}
									</svelte:element>
								{/if}
								{#if has(item.role)}<p data-so-text={so_text?.('people.role', item.id)} class={['team__role', so_o?.role, so_oi?.[item.id]?.role]}>{item.role}</p>{/if}
								</div>
							{/if}
							{#if has(item.bio)}<p data-so-text={so_text?.('people.bio', item.id)} class={['team__bio', so_o?.bio, so_oi?.[item.id]?.bio]}>{item.bio}</p>{/if}
						</li>
					{/if}
				{/each}
			</ul>
		{/if}
	</div>
</section>

<style>
	.team {
		--team-ground: var(--so-color-background);
		--team-column: var(--so-color-surface-alt);
		--team-rule: var(--so-color-border);
		padding-block: var(--so-space-section);
		align-content: center;
		background-color: var(--team-ground);
		color: var(--so-color-text);
	}
	.team:where(.team--tone-muted) { --team-ground: var(--so-color-surface-alt); --team-column: var(--so-color-background); }
	.team:where(.team--tone-inverse) {
		--team-ground: var(--so-color-inverse);
		--team-column: color-mix(in srgb, var(--so-color-on-inverse) 8%, var(--so-color-inverse));
		--team-rule: color-mix(in srgb, var(--so-color-on-inverse) 18%, transparent);
		color: var(--so-color-on-inverse);
	}

	.team__inner {
		display: flex;
		flex-direction: column;
		gap: var(--so-space-2xl);
		max-width: calc(var(--so-container-content) + 2 * var(--so-container-gutter));
		margin-inline: auto;
		padding-inline: var(--so-container-gutter);
	}

	/* The opening. */
	.team__intro { max-width: var(--so-container-reading); }
	.team__eyebrow { margin: 0 0 var(--so-space-xs); color: var(--so-surface-ink, var(--so-color-brand)); font-size: var(--so-text-eyebrow-size); font-weight: var(--so-text-eyebrow-weight); letter-spacing: var(--so-text-eyebrow-tracking); text-transform: var(--so-text-eyebrow-transform); }
	:where(.team--tone-inverse) .team__eyebrow { color: var(--so-color-accent); }
	.team__heading { margin: 0; max-width: 18em; font-family: var(--so-text-h2-family); font-size: var(--so-text-h2-size); font-weight: var(--so-text-h2-weight); line-height: var(--so-text-h2-line-height); letter-spacing: var(--so-text-h2-tracking); text-wrap: balance; }
	.team__lead { margin: var(--so-space-md) 0 0; max-width: 34em; font-size: var(--so-text-lead-size); line-height: var(--so-text-lead-line-height); text-wrap: pretty; }

	/* A person. */
	.team__grid { margin: 0; padding: 0; list-style: none; }
	.team__member { position: relative; display: flex; flex-direction: column; gap: var(--so-space-sm); min-width: 0; }
	.team__id { position: relative; display: flex; flex-direction: column; min-width: 0; }
	.team__name { margin: 0; font-family: var(--so-text-h3-family); font-size: var(--so-text-h3-size); font-weight: var(--so-text-h3-weight); line-height: var(--so-text-h3-line-height); letter-spacing: var(--so-text-h3-tracking); text-wrap: balance; }
	:global(.team__link) { --so-plain-link-line: none; transition: color 150ms cubic-bezier(0.2, 0, 0, 1); color: inherit; text-decoration: none; }
	@media (hover: hover) {
		:global(.team__link:where(a:hover)) { color: var(--so-link-hover, var(--so-surface-ink-hover, var(--so-color-brand-strong))); }
	}
	/* A linked name opens the profile from anywhere on the person. */
	:global(.team__link)::after { position: absolute; z-index: 2; inset: 0; content: ''; }
	.team__role { margin: var(--so-space-2xs) 0 0; color: var(--so-color-muted); font-size: var(--so-text-small-size); line-height: var(--so-text-small-line-height); }
	:where(.team--tone-inverse) .team__role { color: color-mix(in srgb, currentColor 76%, transparent); }
	.team__bio { margin: 0; max-width: 34em; text-wrap: pretty; }
	:global(.team__portrait) { display: block; width: 100%; object-fit: cover; border-radius: var(--so-radius-picture, 0); }

	:where(.team--layout-default, .team--layout-two-columns, .team--layout-four-columns) .team__grid {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: var(--so-space-2xl) var(--so-grid-gutter);
	}
	@media (min-width: 560px) {
		:where(.team--layout-default, .team--layout-two-columns, .team--layout-four-columns) .team__grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
	}
	@media (min-width: 1024px) {
		/* Balanced: three across, or four when the people make whole rows of four. */
		:where(.team--layout-default) .team__grid { grid-template-columns: repeat(3, minmax(0, 1fr)); }
		:where(.team--layout-default) .team__grid:where(:has(> :nth-child(4):last-child, > :nth-child(8):last-child)) { grid-template-columns: repeat(4, minmax(0, 1fr)); }
		:where(.team--layout-four-columns) .team__grid { grid-template-columns: repeat(4, minmax(0, 1fr)); }
	}
	:where(.team--layout-default, .team--layout-two-columns, .team--layout-four-columns) :global(.team__portrait) { margin-block-end: var(--so-space-md); }
	:where(.team--shape-portrait:not(.team--layout-directory)) :global(.team__portrait) { aspect-ratio: 4 / 5; }
	:where(.team--shape-landscape:not(.team--layout-directory)) :global(.team__portrait) { aspect-ratio: 3 / 2; object-position: 50% 30%; }
	:where(.team--shape-square:not(.team--layout-directory)) :global(.team__portrait) { aspect-ratio: 1; }
	:where(.team--shape-original:not(.team--layout-directory)) :global(.team__portrait) { height: auto; }
	:where(.team--shape-round:not(.team--layout-directory)) :global(.team__portrait) { width: min(100%, 10rem); aspect-ratio: 1; border-radius: 50%; }
	/* Linked profiles keep the subject directly under the name. */
	.team:where(.team--layout-profiles) { padding-block: clamp(3rem, 5vw, 5.5rem); }
	:where(.team--layout-profiles) .team__grid { display: grid; grid-template-columns: minmax(0, 1fr); gap: var(--so-space-xl) var(--so-grid-gutter); }
	@media (min-width: 640px) {
		:where(.team--layout-profiles) .team__grid { grid-template-columns: repeat(2, minmax(0, 1fr)); row-gap: var(--so-space-2xl); }
	}
	@media (min-width: 768px) {
		:where(.team--layout-profiles) .team__grid:where(:has(> :nth-child(3)):not(:has(> :nth-child(4):last-child))) { grid-template-columns: repeat(3, minmax(0, 1fr)); }
	}
	:where(.team--layout-profiles) .team__name { font-size: calc(var(--so-text-h3-size) * 1.375); letter-spacing: var(--so-text-h2-tracking); line-height: 1.1; }
	:where(.team--layout-profiles) .team__role { font-size: var(--so-text-body-size); }
	:where(.team--layout-profiles) :global(.team__portrait) { margin-block-end: clamp(1rem, 1.5vw, 1.5rem); }
	:where(.team--layout-profiles) :global(.team__link) { position: static; color: inherit; }
	:where(.team--layout-profiles) :global(.team__link:where(:focus-visible))::after { outline: 2px solid currentColor; outline-offset: 5px; }
	.team__name svg { display: inline-block; width: 0.65em; height: 0.65em; margin-inline-start: 0.32em; vertical-align: 0.04em; }
	@media (prefers-reduced-motion: no-preference) and (hover: hover) {
		.team__name svg { transition: transform 160ms ease; }
		.team__id:where(:hover) svg { transform: translate(0.08em, -0.08em); }
	}

	/* Two columns: the portrait beside the words from tablet up. */
	@media (min-width: 768px) {
		:where(.team--layout-two-columns) .team__member { display: grid; grid-template-columns: minmax(0, 2fr) minmax(0, 3fr); column-gap: var(--so-space-lg); align-content: start; }
		:where(.team--layout-two-columns) .team__id { display: contents; }
		:where(.team--layout-two-columns) :global(.team__portrait) { grid-row: 1 / span 4; margin-block-end: 0; }
		:where(.team--layout-two-columns) .team__name { grid-column: 2; }
		:where(.team--layout-two-columns) .team__role { grid-column: 2; }
		:where(.team--layout-two-columns) .team__bio { grid-column: 2; margin-block-start: var(--so-space-sm); }
		:where(.team--layout-two-columns) .team__member:where(:not(:has(.team__portrait))) { display: flex; }
	}

	:where(.team--layout-directory) .team__member { display: grid; gap: var(--so-space-md) var(--so-space-xl); padding-block: var(--so-space-lg); border-block-start: 1px solid currentColor; }
	:where(.team--layout-directory) :global(.team__portrait) { width: 7rem; aspect-ratio: 1; object-fit: cover; border-radius: 0; }
	@media (min-width: 768px) {
		:where(.team--layout-directory) .team__member { grid-template-columns: minmax(0, 4fr) minmax(0, 8fr); }
	}
</style>
