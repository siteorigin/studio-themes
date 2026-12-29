<script>
	import { has } from '../runtime/util.js';
	import SoImage from '../runtime/Image.svelte';
	import SoLink from '../runtime/Link.svelte';

	let {
		eyebrow = '',
		heading = 'Your PDF.',
		turn = 'A real book.',
		headingLevel = 'h1',
		headingEntrance = 'none',
		lead = 'We print, sew and bind short runs of books, from twenty-five copies of a family history to a thousand of a novel. Every job is priced before anything is printed.',
		carryTitle = false,
		primaryLabel = '',
		primaryLink = null,
		secondaryLabel = '',
		secondaryLink = null,
		image = { src: null, alt: '' },
		pictureFit = 'auto',
		framing = 'standard',
		titleSize = 'large',
		variant_tone = 'muted',
		so_text,
		so_o = undefined,
		so_px = undefined,
		so_id = undefined,
		so_appear = undefined,
		so_stagger = undefined,
		so_eager = false,
		class: className = ''
	} = $props();

	const pictured = $derived(!!image?.src);
	const upright = $derived(Number(image?.width) > 0 && Number(image?.height) > Number(image?.width));
	const wide = $derived(Number(image?.height) > 0 && Number(image?.width) > 2 * Number(image?.height));
	const whole = $derived(pictured && (pictureFit === 'contain' || (pictureFit === 'auto' && (upright || wide))));
	const long = $derived((heading?.length ?? 0) + (turn?.length ?? 0) > 48);

	function projectLink(link) {
		if (!carryTitle || !has(heading) || !link?.href?.startsWith('/') || link.href.startsWith('//')) return link;
		const [path, hash] = link.href.split('#');
		return { ...link, href: path + (path.includes('?') ? '&' : '?') + 'enquiry=' + encodeURIComponent(heading) + (hash ? '#' + hash : '') };
	}
</script>

<section
	class={['hero', 'so-section', `hero--tone-${variant_tone}`, `hero--size-${titleSize}`, pictured && 'hero--pictured', whole && 'hero--whole', long && 'hero--long', framing === 'shallow' && 'hero--shallow', framing === 'right' && 'hero--right', so_o?.root, className]}
	id={so_id}
	data-appear={so_appear}
	data-appear-stagger={so_stagger}
>
	<div class={['hero__container', so_o?.container]}>
		<div class={['hero__content', so_o?.content]}>
			<div class="hero__title">
				{#if has(eyebrow)}<p data-so-text={so_text?.('eyebrow')} class={['hero__eyebrow', so_o?.eyebrow]}>{eyebrow}</p>{/if}
				{#if has(heading) || has(turn)}
					<svelte:element this={headingLevel} data-appear={headingEntrance === 'words' ? 'words' : undefined} class={['hero__heading', so_o?.heading]}>
						{#if has(heading)}<span data-so-text={so_text?.('heading')} class="hero__statement">{heading}</span>{/if}
						{#if has(turn)}<strong data-so-text={so_text?.('turn')} class={['hero__turn', so_o?.turn]}>{turn}</strong>{/if}
					</svelte:element>
				{/if}
			</div>
			<div class="hero__description">
				{#if has(lead)}<p data-so-text={so_text?.('lead')} class={['hero__lead', so_o?.lead]}>{lead}</p>{/if}
				{#if has(primaryLabel) || has(secondaryLabel)}
					<div class={['hero__actions', so_o?.actions]}>
						{#if has(primaryLabel)}
							<SoLink data-so-text={so_text?.('primaryLabel')} link={projectLink(primaryLink)} appearance="primary" class={['hero__action', so_o?.action]}>{primaryLabel}<svg aria-hidden="true" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M2 12H21M13 4L21 12 13 20"/></svg></SoLink>
						{/if}
						{#if has(secondaryLabel)}
							<SoLink data-so-text={so_text?.('secondaryLabel')} link={secondaryLink} appearance="text" class={['hero__action', 'hero__action--text', so_o?.secondaryAction]}>{secondaryLabel}</SoLink>
						{/if}
					</div>
				{/if}
			</div>
		</div>
		{#if pictured}
			<figure class={['hero__figure', so_o?.figure]}>
				<SoImage {image} eager={so_eager} sizes="(min-width: 768px) 59vw, 100vw" frame={so_px?.media} class={['hero__media', so_o?.media]} />
			</figure>
		{/if}
	</div>
</section>

<style>
	.hero {
		--paper: var(--so-color-accent);
		--ink: var(--so-color-sign-ink, var(--so-color-inverse));
		position: relative;
		container-type: inline-size;
		background: var(--paper);
		color: var(--ink);
	}
	.hero:where(.hero--tone-muted) { --so-link-hover: color-mix(in srgb, var(--ink) 82%, var(--paper)); }
	.hero:where(.hero--tone-default) { --paper: var(--so-color-background); --ink: var(--so-color-text); }
	.hero:where(.hero--tone-inverse) { --paper: var(--so-color-inverse); --ink: var(--so-color-on-inverse); }
	.hero__container {
		--hero-split: 6;
		display: grid;
		position: relative;
		isolation: isolate;
		align-items: center;
		margin-inline: auto;
		max-width: calc(var(--so-container-content) + 2 * var(--so-container-gutter));
		padding: min(4.6cqw, 5rem) var(--so-container-gutter) min(8cqw, 8rem);
	}
	:where(.hero:not(.hero--pictured), .hero--whole)::after {
		content: '';
		position: absolute;
		inset-block-end: -1px;
		inset-inline-end: 0;
		background: var(--so-color-background);
		width: 29%;
		height: min(6vw, 6rem);
		clip-path: polygon(66% 0,100% 0,100% 100%,0 100%,0 66%,33% 66%,33% 33%,66% 33%);
	}
	.hero__content { display: grid; align-items: center; gap: clamp(var(--so-space-md), 2cqw, var(--so-space-lg)) 5%; min-width: 0; }
	/* Only the two text boxes sit above the photograph. The open part of the grid stays selectable in Studio. */
	.hero__title, .hero__description { min-width: 0; z-index: 1; }
	.hero__heading {
		margin: 0;
		font: var(--so-text-display-weight) min(6.15cqw, 6.0em)/0.96 var(--so-font-display);
		letter-spacing: var(--so-text-display-tracking);
		word-spacing: 0.025em;
		font-variation-settings: 'wdth' 94;
		text-wrap: balance;
		hyphens: manual;
	}
	.hero__turn { font-weight: inherit; display: block; }
	.hero__eyebrow { margin: 0; font-size: var(--so-text-small-size); font-weight: var(--so-text-button-weight); letter-spacing: calc(var(--so-text-body-tracking) * 3); }
	.hero__eyebrow { margin-block-end: var(--so-space-xs); }
	.hero__description { display: flex; flex-direction: column; align-items: flex-start; gap: var(--so-space-lg); }
	.hero__lead { margin: 0; max-width: 42ch; font-size: clamp(var(--so-text-body-size), 1.45cqw, 1.3em); line-height: 1.45; font-weight: var(--so-text-body-weight); letter-spacing: calc(var(--so-text-body-tracking) * 4); text-wrap: pretty; }
	:where(.hero) :global(.hero__action) {
		--so-btn-bg: var(--ink);
		--so-btn-fg: var(--paper);
		--so-btn-bg-hover: var(--so-link-hover, color-mix(in srgb, var(--ink) 82%, var(--paper)));
		display: inline-flex;
		gap: clamp(1rem, 2.8cqw, 2.5rem);
		align-items: center;
		max-width: 100%;
		min-height: 52px;
		padding: 0.75em 1.25em;
		color: var(--so-btn-fg);
		background: var(--so-btn-bg);
	}
	:where(.hero) :global(.hero__action:where(:focus-visible)) { outline: 3px solid var(--ink); outline-offset: 3px; }
	:where(.hero) :global(.hero__action--text) {
		--so-btn-arrow-room: 0px;
		--so-btn-fg: var(--ink);
		--so-btn-bg: transparent;
		min-height: 44px;
		padding: 0;
		font-weight: var(--so-text-button-weight);
		text-decoration: none;
	}
	:global(.hero__action--text)::after { content: none; }
	.hero__figure { min-width: 0; margin: 0; }
	:global(.hero__media) { display: block; width: 100%; height: 100%; object-fit: cover; object-position: left center; }
	:where(.hero--whole) :global(.hero__media) { height: auto; max-height: min(46rem, 65svh); object-fit: contain; object-position: center; }
	:where(.hero--whole) .hero__container { gap: var(--so-grid-gutter); padding-block: min(4cqw, 4rem) min(7cqw, 7rem); }
	:where(.hero--size-large) .hero__heading { font-size: min(9.75cqw, 9.355em); line-height: 0.9; }
	/* At display size the first letter’s side bearing visibly indents the title. Keep its wrapping width. */
	:where(.hero--size-large:not(.hero--long)) .hero__heading { position: relative; inset-inline-start: -0.04em; }
	@container (min-width: 1024px) {
		:where(.hero--size-large:not(.hero--long)) .hero__heading { inset-inline-start: -0.05em; }
	}
	:where(.hero--long) .hero__heading { font-size: min(4.6cqw, 4.706em); line-height: 1; }
	:where(.hero--long.hero--size-large) .hero__heading { font-size: min(5.2cqw, 5.177em); }
	:where(.hero--long.hero--size-compact) .hero__heading { font-size: min(3.65cqw, 3.765em); font-variation-settings: 'wdth' 87; }

	@container (min-width: 768px) {
		:where(.hero:not(.hero--pictured)) .hero__content:where(:has(.hero__description:not(:empty))) {
			grid-template-columns: minmax(0, calc(95% * 7.6 / 12)) minmax(0, 1fr);
		}
		:where(.hero--whole) .hero__container {
			grid-template-columns: repeat(12, minmax(0, 1fr));
		}
		:where(.hero--whole) .hero__content { grid-column: span var(--hero-split, 6); }
		:where(.hero--whole) .hero__figure { grid-column: span calc(12 - var(--hero-split, 6)); }
		/* The photograph alone is clipped. The title keeps a solid ground as it grows. */
		:where(.hero--pictured:not(.hero--whole, .hero--long)) .hero__container {
			min-height: min(42cqw, 43rem);
			padding-block-end: min(5cqw, 5rem);
		}
		:where(.hero--pictured:not(.hero--whole, .hero--long)) .hero__figure {
			position: absolute;
			z-index: 0;
			inset-block: 0;
			inset-inline-end: 0;
			width: 59%;
			clip-path: polygon(42% 0,100% 0,100% 100%,0 100%,0 76%,14% 76%,14% 58%,24% 58%,24% 26%,42% 26%);
		}
		:where(.hero--pictured:not(.hero--whole, .hero--long)) .hero__title { max-width: 54%; background: var(--paper); }
		:where(.hero--pictured:not(.hero--whole, .hero--long)) .hero__description { max-width: 37.4%; }
		:where(.hero--long.hero--pictured:not(.hero--whole)) .hero__content { grid-template-columns: 56% minmax(0, 1fr); }
		:where(.hero--long.hero--pictured:not(.hero--whole)) .hero__container { padding-block-end: 0; gap: var(--so-space-lg); }
		:where(.hero--long.hero--pictured:not(.hero--whole)) .hero__figure { height: 32cqw; clip-path: polygon(78% 0,100% 0,100% 100%,0 100%,0 21%,26% 21%,26% 14%,52% 14%,52% 7%,78% 7%); }
	}
	@container (max-width: 767.98px) {
		.hero__container { padding-block: var(--so-space-xl) var(--so-space-2xl); }
		:where(.hero--pictured:not(.hero--whole)) .hero__container { padding-block-end: 0; }
		.hero__heading { font-size: min(11.6cqw, 4.235em); }
		:where(.hero--size-large) .hero__heading { font-size: min(17.8cqw, 6.024em); }
		:where(.hero--size-compact, .hero--long) .hero__heading { font-size: min(10cqw, 3.765em); line-height: 1; }
		:where(.hero--long.hero--size-large) .hero__heading { font-size: min(11.2cqw, 4.235em); }
		:where(.hero--long.hero--size-compact) .hero__heading { font-size: min(8.4cqw, 3.177em); font-variation-settings: 'wdth' 87; }
		.hero__eyebrow { font-size: var(--so-text-eyebrow-size); }
		.hero__lead { font-size: var(--so-text-button-size); max-width: 38ch; }
		:where(.hero) :global(.hero__action) { min-height: 48px; font-size: var(--so-text-small-size); }
		:where(.hero:not(.hero--whole)) .hero__figure { height: 65cqw; margin-inline: calc(-1 * var(--so-container-gutter)); }
		:where(.hero--whole) .hero__figure { width: 76%; margin-inline: auto; }
	}
	@container (max-width: 767.98px) {
		:where(.hero:not(.hero--whole)) .hero__figure { clip-path: polygon(78% 0,100% 0,100% 100%,0 100%,0 33%,26% 33%,26% 22%,52% 22%,52% 11%,78% 11%); }
	}

	.hero__actions { display: flex; align-items: center; gap: 4px clamp(1rem, 1.6cqw, 2rem); flex-wrap: wrap; }
	:where(.hero--size-compact:not(.hero--long)) .hero__heading { font-variation-settings: 'wdth' 87; font-size: min(6.1cqw, 5.948em); line-height: 0.94; }
	:where(.hero:not(.hero--pictured, .hero--long).hero--size-regular) .hero__heading { font-size: min(7.1cqw, 7.059em); }
	:where(.hero:not(.hero--pictured)) .hero__actions { flex-direction: column; align-items: flex-start; }
	:where(.hero--shallow) :global(.hero__media) { object-position: 9% center; }
	@container (min-width: 768px) {
		:where(.hero--right:not(.hero--whole)) :global(.hero__media) { object-position: right top; }
		/* Bring the upper part of a room closer, keeping the crop inside the existing steps. */
		:where(.hero--right.hero--pictured:not(.hero--whole, .hero--long)) :global(.hero__media) { height: 119%; }
		:where(.hero--shallow.hero--pictured:not(.hero--whole, .hero--long)) .hero__figure {
			width: 55%;
			clip-path: polygon(33% 0,100% 0,100% 100%,0 100%,0 80%,14% 80%,14% 56%,20% 56%,20% 28%,33% 28%);
		}
	}
	@container (max-width: 767.98px) {
		:where(.hero--size-compact:not(.hero--long), .hero:not(.hero--pictured, .hero--long).hero--size-regular) .hero__heading { font-size: min(11.4cqw, 4.706em); }
		:where(.hero--right:not(.hero--whole)) .hero__figure { height: 52cqw; }
		:where(.hero--right:not(.hero--whole)) :global(.hero__media) { object-position: left top; }
		:where(.hero--shallow:not(.hero--whole), .hero--right:not(.hero--whole)) .hero__figure {
			margin-block-start: 12px;
			clip-path: polygon(78% 0,100% 0,100% 100%,0 100%,0 15%,26% 15%,26% 10%,52% 10%,52% 5%,78% 5%);
		}
	}
	@container (min-width: 768px) {
		:where(.hero--pictured:not(.hero--whole, .hero--long):dir(rtl)) .hero__figure {
			clip-path: polygon(0 0,58% 0,58% 26%,76% 26%,76% 58%,86% 58%,86% 76%,100% 76%,100% 100%,0 100%);
		}
	}
</style>
