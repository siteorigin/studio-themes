<script>
	/**
	 * Vantage's quote: a 2 px rule over it, the words in the light display face (Heading 3 on a card, Heading 2 when
	 * featured), then who said it: a square-cornered portrait, or their initials on mist, beside their name and what
	 * they had done, the link to where the quote first appeared and the disclosure under them. The soft and dark tones
	 * make it a padded panel of mist or charcoal.
	 */
	import { has } from '../runtime/util.js';
	import SoImage from '../runtime/Image.svelte';
	import SoLink from '../runtime/Link.svelte';

	let {
		quote = 'A sewn book opens flat on the table and keeps its pages. That’s why every hardback here is sewn by hand.',
		name = 'The binder',
		role = 'Hand binding',
		portrait = { src: null, alt: '' },
		initials = 'B',
		sourceLabel = '',
		sourceLink = null,
		disclosure = '',
		variant_size = 'default',
		variant_tone = 'default',
		so_text,
		so_o = undefined,
		so_id = undefined,
		so_appear = undefined,
		so_stagger = undefined,
		so_eager = false,
		class: className = ''
	} = $props();
</script>

<figure
	class={['testimonial', `testimonial--size-${variant_size}`, `testimonial--tone-${variant_tone}`, so_o?.root, className]}
	id={so_id} data-appear={so_appear} data-appear-stagger={so_stagger}
>
	{#if has(quote)}
		<blockquote class="testimonial__body">
			<p data-so-text={so_text?.('quote')} class={['testimonial__quote', so_o?.quote]}>{quote}</p>
		</blockquote>
	{/if}
	{#if has(portrait) || has(initials) || has(name) || has(role) || has(sourceLabel) || has(disclosure)}
		<figcaption class={['testimonial__attribution', so_o?.attribution]}>
			{#if has(portrait)}
				<SoImage image={portrait} eager={so_eager} sizes="auto, 100vw" class={['testimonial__portrait', so_o?.portrait]} />
			{:else if has(initials)}
				<span data-so-text={so_text?.('initials')} class="testimonial__initials">{initials}</span>
			{/if}
			{#if has(name)}<p data-so-text={so_text?.('name')} class="testimonial__name">{name}</p>{/if}
			{#if has(role)}<p data-so-text={so_text?.('role')} class="testimonial__role">{role}</p>{/if}
			{#if has(sourceLabel)}
				<SoLink data-so-text={so_text?.('sourceLabel')} link={sourceLink} appearance="text" class={['testimonial__source', so_o?.source]}>{sourceLabel}</SoLink>
			{/if}
			{#if has(disclosure)}<p data-so-text={so_text?.('disclosure')} class="testimonial__disclosure">{disclosure}</p>{/if}
		</figcaption>
	{/if}
</figure>

<style>
	.testimonial {
		--testimonial-quiet: var(--so-color-muted);
		--testimonial-tile: var(--so-color-surface-alt);
		display: flex;
		flex-direction: column;
		gap: var(--so-space-lg);
		min-width: 0;
		margin: 0;
		padding-block-start: var(--so-space-lg);
		border-block-start: 2px solid currentColor;
	}
	/* The block paints the page's own ground under it, so its link keeps the page's colours inside a darker section. */
	.testimonial:where(.testimonial--tone-default) {
		background-color: var(--so-color-background);
		color: var(--so-color-text);
	}
	.testimonial:where(.testimonial--tone-muted) {
		--testimonial-tile: var(--so-color-background);
		padding: var(--so-space-xl);
		border-block-start: 0;
		background-color: var(--so-color-surface-alt);
		color: var(--so-color-text);
	}
	.testimonial:where(.testimonial--tone-inverse) {
		--testimonial-quiet: color-mix(in srgb, currentColor 78%, transparent);
		--testimonial-tile: color-mix(in srgb, var(--so-color-on-inverse) 12%, var(--so-color-inverse));
		padding: var(--so-space-xl);
		border-block-start: 0;
		background-color: var(--so-color-inverse);
		color: var(--so-color-on-inverse);
	}

	.testimonial__body {
		margin: 0;
	}
	.testimonial__quote {
		max-width: 30em;
		margin: 0;
		font-family: var(--so-text-h3-family);
		font-size: var(--so-text-h3-size);
		font-weight: var(--so-text-h2-weight);
		line-height: 1.4;
		letter-spacing: var(--so-text-h3-tracking);
		text-wrap: pretty;
	}
	:where(.testimonial--size-featured) .testimonial__quote {
		max-width: 24em;
		font-family: var(--so-text-h2-family);
		font-size: var(--so-text-h2-size);
		font-weight: var(--so-text-h2-weight);
		line-height: 1.2;
		letter-spacing: var(--so-text-h2-tracking);
	}

	/* Who said it: the portrait or initials at the start, the words beside it. */
	.testimonial__attribution {
		display: grid;
		grid-template-columns: auto minmax(0, 1fr);
		column-gap: var(--so-space-md);
		align-items: center;
		min-width: 0;
	}
	:where(.testimonial__attribution) > :global(*) {
		grid-column: 2;
	}
	:where(.testimonial__attribution) :global(.testimonial__portrait),
	.testimonial__initials {
		grid-column: 1;
		grid-row: 1 / span 4;
		align-self: start;
		width: 3.5rem;
		height: 3.5rem;
		border-radius: var(--so-radius-picture, 0);
		object-fit: cover;
	}
	.testimonial__initials {
		display: grid;
		place-items: center;
		background: var(--testimonial-tile);
		font-family: var(--so-font-display);
		font-weight: var(--so-text-turn-weight, 750);
		letter-spacing: var(--so-text-h3-tracking);
	}
	/* With neither, the words take the whole row. */
	.testimonial__attribution:where(:not(:has(> :global(.testimonial__portrait), > .testimonial__initials))) {
		display: block;
	}
	.testimonial__name {
		margin: 0;
		font-weight: var(--so-text-button-weight);
	}
	.testimonial__role {
		margin: 0;
		color: var(--testimonial-quiet);
		font-size: var(--so-text-small-size);
		line-height: var(--so-text-small-line-height);
	}
	:where(.testimonial__attribution) :global(.testimonial__source) {
		justify-self: start;
		margin-block-start: var(--so-space-2xs);
		font-size: var(--so-text-small-size);
	}
	.testimonial__disclosure {
		margin: var(--so-space-sm) 0 0;
		color: var(--testimonial-quiet);
		font-size: var(--so-text-small-size);
		line-height: var(--so-text-small-line-height);
		font-style: italic;
	}
</style>
