<script>
	/**
	 * Vantage's plain section: one content area on the page's white, a mist band, the charcoal ground or action blue,
	 * for an author's own headings, text, pictures and components. The content keeps to the site's content width (or
	 * the reading width, or the whole window); a band given a height of its own holds its content at the top, middle
	 * or foot. Nothing is drawn but the ground.
	 */
	let {
		variant_tone = 'default',
		variant_spacing = 'default',
		variant_width = 'default',
		variant_height = 'default',
		variant_position = 'start',
		slot_content = undefined,
		so_o = undefined,
		so_px = undefined,
		so_id = undefined,
		so_appear = undefined,
		so_stagger = undefined,
		class: className = ''
	} = $props();
</script>

<section
	class={[
		'section',
		'so-section',
		`section--tone-${variant_tone}`,
		`section--spacing-${variant_spacing}`,
		`section--width-${variant_width}`,
		`section--height-${variant_height}`,
		`section--position-${variant_position}`,
		so_px?.root && 'so-px',
		so_o?.root,
		className
	]}
	id={so_id} data-appear={so_appear} data-appear-stagger={so_stagger}
>
	{#if so_px?.root}<span class="so-px-layer" aria-hidden="true"></span>{/if}
	<div class={['section__container', so_o?.container]}>
		{@render slot_content?.()}
	</div>
</section>

<style>
	.section {
		padding-block: var(--so-space-section);
		padding-inline: var(--so-container-gutter);
		background-color: var(--so-color-background);
		color: var(--so-color-text);
	}
	.section:where(.section--tone-muted) { background-color: var(--so-color-surface-alt); }
	.section:where(.section--tone-inverse) { background-color: var(--so-color-inverse); color: var(--so-color-on-inverse); }
	.section:where(.section--tone-brand) { background-color: var(--so-color-brand); color: var(--so-color-on-brand); }

	.section:where(.section--spacing-compact) { padding-block: max(var(--so-space-2xl), calc(var(--so-space-section) * 0.6)); }
	.section:where(.section--spacing-spacious) { padding-block: calc(var(--so-space-section) * 1.35); }
	.section:where(.section--spacing-none) { padding-block: 0; }
	/* Full width runs edge to edge: no gutter, no measure. */
	.section:where(.section--width-full) { padding-inline: 0; }

	/*
	 * A band that may stand taller than its content is a column, so its content can sit at the foot or in the middle:
	 * a named height, or a position chosen for the room a minimum height in its styles makes.
	 */
	.section:where(.section--height-medium, .section--height-tall, .section--height-screen, .section--position-center, .section--position-end) {
		display: flex;
		flex-direction: column;
	}
	.section:where(.section--height-medium) { min-height: 28rem; }
	.section:where(.section--height-tall) { min-height: 34rem; }
	.section:where(.section--height-screen) { min-height: calc(100svh - var(--so-header-offset, 4.5rem)); }
	.section:where(.section--position-center) { justify-content: center; }
	.section:where(.section--position-end) { justify-content: flex-end; }
	@media (min-width: 1024px) {
		.section:where(.section--height-tall) { min-height: 40rem; }
	}

	.section__container {
		display: flex;
		flex-direction: column;
		gap: var(--so-space-lg);
		width: 100%;
		max-width: var(--so-container-content);
		margin-inline: auto;
	}
	.section__container:where(.section--width-reading > *) { max-width: var(--so-container-reading); }
	.section__container:where(.section--width-full > *) { max-width: none; }
</style>
