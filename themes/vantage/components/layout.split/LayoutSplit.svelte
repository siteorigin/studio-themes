<script>
	/**
	 * Vantage's split: two content areas on the content width, Primary taking its share of twelve columns beside
	 * Secondary, on white, mist or charcoal. Secondary is where an article's rail goes (the section's pages, a contact,
	 * a download): a hairline can part it from Primary, it can stay in view while Primary scrolls, and on a phone it
	 * follows Primary. Nothing is drawn but the ground and the optional hairline.
	 */
	let {
		variant_tone = 'default',
		variant_divider = 'none',
		variant_sticky = 'flow',
		variant_side = 'start',
		slot_primary = undefined,
		slot_secondary = undefined,
		so_o = undefined,
		so_id = undefined,
		so_appear = undefined,
		so_stagger = undefined,
		class: className = ''
	} = $props();
</script>

<section
	class={[
		'split',
		'so-section',
		`split--tone-${variant_tone}`,
		`split--divider-${variant_divider}`,
		`split--sticky-${variant_sticky}`,
		`split--side-${variant_side}`,
		so_o?.root,
		className
	]}
	id={so_id} data-appear={so_appear} data-appear-stagger={so_stagger}
>
	<div class={['split__container', so_o?.container]}>
		<div class={['split__primary', so_o?.primary]}>
			{@render slot_primary?.()}
		</div>
		<div class={['split__secondary', so_o?.secondary]}>
			{@render slot_secondary?.()}
		</div>
	</div>
</section>

<style>
	.split {
		--split-rule: var(--so-color-border);
		padding-block: var(--so-space-section);
		background-color: var(--so-color-background);
		color: var(--so-color-text);
	}
	.split:where(.split--tone-muted) { background-color: var(--so-color-surface-alt); }
	.split:where(.split--tone-inverse) {
		--split-rule: color-mix(in srgb, var(--so-color-on-inverse) 20%, transparent);
		background-color: var(--so-color-inverse);
		color: var(--so-color-on-inverse);
	}

	.split__container {
		--split-share: 6;
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: var(--so-space-2xl) var(--so-grid-gutter);
		max-width: calc(var(--so-container-content) + 2 * var(--so-container-gutter));
		margin-inline: auto;
		padding-inline: var(--so-container-gutter);
	}
	.split__primary, .split__secondary { display: flex; flex-direction: column; gap: var(--so-space-lg); min-width: 0; }

	/* A hairline parts the two: under Primary on a phone, between the columns from tablet up. */
	.split__secondary:where(.split--divider-line *) { padding-block-start: var(--so-space-2xl); border-block-start: 1px solid var(--split-rule); }

	@media (min-width: 768px) {
		.split__container { grid-template-columns: repeat(12, minmax(0, 1fr)); align-items: start; }
		.split__primary { grid-column: span var(--split-share); }
		.split__secondary { grid-column: span calc(12 - var(--split-share)); }
		.split__primary:where(.split--side-end *) { order: 1; }
		/* With a hairline the columns keep a gutter's room either side of it. */
		.split__secondary:where(.split--divider-line *) { padding-block-start: 0; padding-inline-start: var(--so-space-xl); border-block-start: 0; border-inline-start: 1px solid var(--split-rule); }
		.split__primary:where(.split--divider-line.split--side-end *) { padding-inline-start: var(--so-space-xl); border-inline-start: 1px solid var(--split-rule); }
		.split__secondary:where(.split--divider-line.split--side-end *) { padding-inline: 0 var(--so-space-xl); border-inline-start: 0; }
		/* Secondary stays in view while Primary scrolls past it. */
		.split__secondary:where(.split--sticky-pin-secondary *) { position: sticky; inset-block-start: calc(var(--so-header-offset, 0px) + var(--so-space-xl)); }
	}
</style>
