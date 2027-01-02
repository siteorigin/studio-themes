<script>
	/**
	 * Vantage's strip of names: a short label at the start and the marks in a quiet row beside it, set in grey so they
	 * read as a list, not as advertisements. A mark without an image shows its name as a wordmark in the heading face.
	 * Vantage moves nothing by itself, so Ticker holds the marks still on one line, which a visitor can scroll sideways
	 * when it is wider than the page; its speed and direction are kept for another theme's site.
	 */
	import { has } from '../runtime/util.js';
	import SoImage from '../runtime/Image.svelte';

	let {
		heading = 'What we print on',
		logos,
		speed = 'standard',
		direction = 'start',
		variant_tone = 'default',
		variant_layout = 'wrap',
		so_text,
		so_oi,
		so_o = undefined,
		so_id = undefined,
		so_appear = undefined,
		so_stagger = undefined,
		class: className = ''
	} = $props();

	const ticker = $derived(variant_layout === 'ticker');
</script>

<section
	class={[
		'logos',
		'so-section',
		`logos--tone-${variant_tone}`,
		`logos--layout-${variant_layout}`,
		ticker && `logos--speed-${speed}`,
		ticker && `logos--direction-${direction}`,
		so_o?.root,
		className
	]}
	id={so_id} data-appear={so_appear} data-appear-stagger={so_stagger}
>
	<div class={['logos__inner', so_o?.container]}>
		{#if has(heading)}<p data-so-text={so_text?.('heading')} class={['logos__heading', so_o?.heading]}>{heading}</p>{/if}
		{#if has(logos)}
			<ul class={['logos__row', so_o?.row]}>
				{#each logos as logo (logo.id)}
					<li class="logos__item">
						{#if has(logo.logo)}
							<SoImage image={logo.logo} fallbackAlt={logo.name} sizes="auto, 100vw" class={['logos__image', so_o?.logo, so_oi?.[logo.id]?.logo]} />
						{:else}
							<span data-so-text={so_text?.('logos.name', logo.id)} class={['logos__wordmark', so_o?.wordmark, so_oi?.[logo.id]?.wordmark]}>{logo.name}</span>
						{/if}
					</li>
				{/each}
			</ul>
		{/if}
	</div>
</section>

<style>
	.logos {
		--logos-mark: 2.5rem;
		padding-block: var(--so-space-2xl);
		background-color: var(--so-color-background);
		color: var(--so-color-text);
	}
	.logos:where(.logos--tone-muted) { background-color: var(--so-color-surface-alt); }
	.logos:where(.logos--tone-inverse) { background-color: var(--so-color-inverse); color: var(--so-color-on-inverse); }

	.logos__inner {
		display: grid;
		gap: var(--so-space-lg) var(--so-grid-gutter);
		align-items: center;
		max-width: calc(var(--so-container-content) + 2 * var(--so-container-gutter));
		margin-inline: auto;
		padding-inline: var(--so-container-gutter);
	}
	@media (min-width: 768px) {
		.logos__inner:where(:has(> .logos__heading + .logos__row)) { grid-template-columns: repeat(12, minmax(0, 1fr)); }
		:where(.logos__inner) > .logos__heading { grid-column: span 3; }
		:where(.logos__inner) > .logos__row:where(.logos__heading + *) { grid-column: span 9; }
	}
	.logos__heading {
		margin: 0;
		color: var(--so-color-muted);
		font-size: var(--so-text-eyebrow-size);
		font-weight: var(--so-text-eyebrow-weight);
		line-height: var(--so-text-eyebrow-line-height);
		letter-spacing: var(--so-text-eyebrow-tracking);
		text-transform: var(--so-text-eyebrow-transform);
		text-wrap: balance;
	}
	:where(.logos--tone-inverse) .logos__heading { color: color-mix(in srgb, currentColor 78%, transparent); }

	.logos__row {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--so-space-lg) var(--so-space-2xl);
		min-width: 0;
		margin: 0;
		padding: 0;
		list-style: none;
	}
	/* Ticker: still, on one line, scrolled by hand when it is wider than the page. */
	.logos__row:where(.logos--layout-ticker *) { flex-wrap: nowrap; overflow-x: auto; padding-block: var(--so-space-xs); scrollbar-width: thin; }
	.logos__item { flex: none; display: flex; align-items: center; min-height: var(--logos-mark); min-width: 0; }
	:global(.logos__image) {
		display: block;
		width: auto;
		height: var(--logos-mark);
		max-width: 9rem;
		object-fit: contain;
		filter: grayscale(1);
		opacity: 0.72;
	}
	:where(.logos--tone-inverse) :global(.logos__image) { filter: grayscale(1) brightness(0) invert(1); opacity: 0.8; }
	.logos__wordmark {
		max-width: 16ch;
		color: var(--so-color-muted);
		font-family: var(--so-text-h3-family);
		font-size: var(--so-text-h3-size);
		font-weight: var(--so-text-turn-weight, 750);
		line-height: 1.1;
		letter-spacing: var(--so-text-h3-tracking);
		overflow-wrap: break-word;
	}
	:where(.logos--tone-inverse) .logos__wordmark { color: color-mix(in srgb, currentColor 78%, transparent); }
</style>
