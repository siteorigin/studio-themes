<script>

	import { activeItem, has, itemKey, tabKey } from '../runtime/util.js';
	import SoIcon from '../runtime/Icon.svelte';
	import SoImage from '../runtime/Image.svelte';
	import SoLink from '../runtime/Link.svelte';
	import SoRichText from '../runtime/RichText.svelte';

	let {
		eyebrow = '',
		heading = 'Pick a trade',
		headingLevel = 'h2',
		lead = 'Each one is priced before anything is printed, and checked by hand before it leaves.',
		tabIcons = true,
		tabs,
		startTab = 1,
		tabListLabel = '',
		actionStyle = 'text',
		imageShape = 'landscape',
		frameStyle = 'site',
		so_editing = false,
		so_oi,
		variant_layout = 'default',
		variant_tone = 'default',
		so_text,
		so_o = undefined,
		so_id = undefined,
		so_appear = undefined,
		so_stagger = undefined,
		so_eager = false,
		class: className = ''
	} = $props();

	const uid = $props.id();
	const hasIntro = $derived(has(eyebrow) || has(heading) || has(lead));
	/** Each tab's heading sits one level below the section's heading (Heading 6 at most), so the page's outline skips none. */
	const itemHeading = $derived(`h${Math.min(Number(/^h([1-6])$/.exec(headingLevel)?.[1] ?? 2) + 1, 6)}`);

	// Skip choices with just a label or a destination. Keep unfinished panels available while editing.
	const panels = $derived(tabs.filter((tab) => so_editing || has(tab.heading) || has(tab.copy) || has(tab.image) ||
		(has(tab.actionLabel) && has(tab.actionLink))));
	const switching = $derived(panels.length > 1);
	let ready = $state(false);
	$effect(() => {
		ready = true;
	});
	let chosen = $state(null);
	const open = $derived(activeItem(panels, chosen, Math.max(0, startTab - 1)));
	const tabId = (tab) => `${uid}-tab-${itemKey(tab.id)}`;
	const panelId = (tab) => `${uid}-panel-${itemKey(tab.id)}`;
	const label = (tab, i) => has(tab.label) ? tab.label : has(tab.heading) ? tab.heading : String(i + 1);

</script>

<section
	class={['tabs', 'so-section', `tabs--tone-${variant_tone}`, `tabs--layout-${variant_layout}`, so_o?.root, className]}
	data-shape={imageShape}
	data-frame={frameStyle}
	hidden={!so_editing && !hasIntro && !panels.length}
	id={so_id} data-appear={so_appear} data-appear-stagger={so_stagger}
>
	<div class={['tabs__inner', so_o?.container]}>
		{#if hasIntro}
			<div class={['tabs__intro', so_o?.intro]}>
				{#if has(eyebrow)}<p data-so-text={so_text?.('eyebrow')} class="tabs__eyebrow">{eyebrow}</p>{/if}
				{#if has(heading)}
					<svelte:element data-so-text={so_text?.('heading')} this={headingLevel} class={['tabs__heading', so_o?.heading]}>{heading}</svelte:element>
				{/if}
				{#if has(lead)}<p data-so-text={so_text?.('lead')} class={['tabs__lead', so_o?.lead]}>{lead}</p>{/if}
			</div>
		{/if}
		{#if panels.length}
			<div class={['tabs__showcase', switching && 'tabs__showcase--set', so_o?.showcase]}>
				{#if switching}
					<div class="tabs__rail">
						<div
							class={['tabs__list', 'so-tablist', so_o?.list]}
							role="tablist"
							aria-label={has(tabListLabel) ? tabListLabel : has(heading) ? heading : label(panels[0], 0)}
							aria-orientation="horizontal"
						>
							{#each tabs as tab, i (tab.id)}
								{#if panels.some((panel) => panel.id === tab.id)}
									<SoLink
										appearance="plain"
										so_control
										class={['tabs__tab', so_o?.tab, so_oi?.[tab.id]?.tab]}
										role="tab"
										id={tabId(tab)}
										aria-selected={open === tab.id}
										aria-controls={panelId(tab)}
										tabindex={open === tab.id ? 0 : -1}
										disabled={!ready}
										onclick={() => (chosen = tab.id)}
										onkeydown={tabKey}
									>
										{#if tabIcons && has(tab.icon)}<SoIcon name={tab.icon} class={['so-link__icon', 'so-link__icon--start', 'tabs__icon', open === tab.id && 'tabs__icon--current']} />{/if}
										<span class={['tabs__label', open === tab.id && 'tabs__label--current']} data-so-text={so_text?.('tabs.label', tab.id)}>{label(tab, i)}</span>
									</SoLink>
								{/if}
							{/each}
						</div>
					</div>
				{/if}
				<div class={['tabs__panels', so_o?.panels]}>
					{#each tabs as tab (tab.id)}
						{#if panels.some((panel) => panel.id === tab.id)}
							<!-- svelte-ignore a11y_no_noninteractive_tabindex (Only a tabpanel is a focus stop.) -->
							<div
								class={['tabs__panel', so_o?.panel, so_oi?.[tab.id]?.panel, !has(tab.image) && 'tabs__panel--text', switching && open !== tab.id && 'so-state-off']}
								id={panelId(tab)}
								role={switching ? 'tabpanel' : undefined}
								aria-labelledby={switching ? tabId(tab) : undefined}
								tabindex={switching && ready ? 0 : undefined}
								data-tab-label={has(tab.label) && tab.label !== tab.heading ? tab.label : undefined}
							>
								{#if has(tab.heading) || has(tab.copy) || (has(tab.actionLabel) && (has(tab.actionLink) || so_editing)) || (!switching && has(tab.label))}
									<div class="tabs__content">
										{#if !switching && has(tab.label) && tab.label !== tab.heading}
											<p class="tabs__eyebrow">{tab.label}</p>
										{/if}
										{#if has(tab.heading)}
											<svelte:element this={itemHeading} data-so-text={so_text?.('tabs.heading', tab.id)} class={['tabs__title', so_o?.panelHeading, so_oi?.[tab.id]?.panelHeading]}>{tab.heading}</svelte:element>
										{/if}
										{#if has(tab.copy)}
											<div class={['tabs__copy', so_o?.panelCopy, so_oi?.[tab.id]?.panelCopy]}>
												<SoRichText data-so-text={so_text?.('tabs.copy', tab.id)} value={tab.copy} />
											</div>
										{/if}
										{#if has(tab.actionLabel) && (has(tab.actionLink) || so_editing)}
											<SoLink data-so-text={so_text?.('tabs.actionLabel', tab.id)} link={tab.actionLink} appearance={actionStyle} class={['tabs__action', so_o?.panelAction, so_oi?.[tab.id]?.panelAction]}>{tab.actionLabel}</SoLink>
										{/if}
									</div>
								{/if}
								{#if has(tab.image)}
									<figure class="tabs__frame">
										<div class={['tabs__surround', frameStyle === 'inset' && 'tabs__surround--mat', so_o?.frame, so_oi?.[tab.id]?.frame]}>
											<SoImage image={tab.image} eager={so_eager && open === tab.id} sizes="auto, 100vw" class={['tabs__image', so_o?.image, so_oi?.[tab.id]?.image]} />
										</div>
										{#if has(tab.caption)}
											<figcaption data-so-text={so_text?.('tabs.caption', tab.id)} class={['tabs__caption', so_o?.caption, so_oi?.[tab.id]?.caption]}>{tab.caption}</figcaption>
										{/if}
									</figure>
								{/if}
							</div>
						{/if}
					{/each}
				</div>
			</div>
		{/if}
	</div>
</section>

<style>
	/* Each tone paints its ground; the chosen tab takes the same ground, so it reads as part of the panel under it. */
	.tabs {
		--tabs-ground: var(--so-color-background);
		--tabs-strip: var(--so-color-inverse);
		--tabs-on-strip: var(--so-color-on-inverse);
		--tabs-ring: var(--so-color-brand);
		align-content: center;
		background-color: var(--tabs-ground);
		color: var(--so-color-text);
		padding-block: var(--so-space-section);
	}
	.tabs:where(.tabs--tone-muted) { --tabs-ground: var(--so-color-surface-alt); }
	.tabs:where(.tabs--tone-inverse) {
		--tabs-ground: var(--so-color-inverse);
		--tabs-strip: color-mix(in srgb, var(--so-color-on-inverse) 10%, var(--so-color-inverse));
		--tabs-ring: var(--so-color-accent);
		color: var(--so-color-on-inverse);
	}
	.tabs__inner {
		max-width: calc(var(--so-container-content) + 2 * var(--so-container-gutter));
		margin-inline: auto;
		padding-inline: var(--so-container-gutter);
	}

	/* The opening. */
	.tabs__intro { display: flex; flex-direction: column; gap: var(--so-space-md); margin-block-end: var(--so-space-2xl); }
	.tabs__eyebrow { margin: 0; color: var(--so-surface-ink, var(--so-color-brand)); font-size: var(--so-text-eyebrow-size); font-weight: var(--so-text-eyebrow-weight); line-height: var(--so-text-eyebrow-line-height); letter-spacing: var(--so-text-eyebrow-tracking); text-transform: var(--so-text-eyebrow-transform); }
	:where(.tabs--tone-inverse) .tabs__eyebrow { color: var(--so-color-accent); }
	.tabs__heading { margin: 0; max-width: 18em; font-family: var(--so-text-h2-family); font-size: var(--so-text-h2-size); font-weight: var(--so-text-h2-weight); line-height: var(--so-text-h2-line-height); letter-spacing: var(--so-text-h2-tracking); text-wrap: balance; }
	.tabs__lead { margin: 0; max-width: 34em; font-size: var(--so-text-lead-size); line-height: var(--so-text-lead-line-height); text-wrap: pretty; }

	.tabs__showcase { display: flex; flex-direction: column; row-gap: 0; }
	.tabs__rail { border-block-end: 1px solid currentColor; }
	:where(:global(:root:not(.so-js))) .tabs__rail { display: none; }
	.tabs__list {
		--so-surface-ink: currentColor;
		--so-surface-ink-secondary: currentColor;
		--so-surface-ink-secondary-edge: color-mix(in srgb, currentColor 52%, transparent);
		display: flex;
		flex-wrap: wrap;
		align-items: stretch;
		align-content: flex-end;
		gap: var(--so-space-2xs);
		padding-block-start: var(--so-space-xs);
		padding-inline: var(--so-space-xs);
	}
	:where(.tabs__list) :global(.tabs__tab) {
		display: flex;
		align-items: center;
		min-height: 48px;
		max-width: 100%;
		padding-block: var(--so-space-xs);
		padding-inline: var(--so-space-md);
		color: inherit;
		font-family: var(--so-text-body-family);
		font-size: calc(var(--so-text-body-size) * 0.9);
		font-weight: var(--so-text-button-weight);
		line-height: 1.25;
		text-align: start;
		white-space: normal;
		transition: background-color 140ms ease;
	}
	@media (hover: hover) {
		:where(.tabs__list) :global(.tabs__tab:where(:hover:not([aria-selected='true']))) { background: color-mix(in srgb, currentColor 9%, transparent); }
	}
	:where(.tabs__list) :global(.tabs__tab:where([aria-selected='true'])) {
		box-shadow: inset 0 -4px currentColor;
	}
	.tabs__label { min-width: 0; overflow-wrap: anywhere; }

	/* The panel: its words beside a square-cornered picture, on the section's own ground. */
	.tabs__panels { --tabs-split: 5; }
	.tabs__panel { display: flex; flex-direction: column; gap: var(--so-space-xl); padding-block-start: var(--so-space-2xl); }
	:where(.tabs__showcase:not(.tabs__showcase--set)) .tabs__panel { padding-block-start: 0; }
	.tabs__content { display: flex; flex-direction: column; align-items: flex-start; gap: var(--so-space-md); min-width: 0; }
	.tabs__title { margin: 0; max-width: 16em; font-family: var(--so-text-h2-family); font-size: calc(var(--so-text-h2-size) * 0.8); font-weight: var(--so-text-h2-weight); line-height: var(--so-text-h2-line-height); letter-spacing: var(--so-text-h2-tracking); text-wrap: balance; }
	.tabs__copy { max-width: 34em; }
	.tabs__frame { margin: 0; min-width: 0; }
	.tabs__surround { overflow: hidden; border-radius: var(--so-radius-picture, 0); }
	.tabs__surround:where(.tabs__surround--mat) { padding: var(--so-space-md); background: var(--so-color-surface-alt); }
	:where(.tabs--tone-muted) .tabs__surround--mat { background: var(--so-color-background); }
	:where(.tabs--tone-inverse) .tabs__surround--mat { background: var(--tabs-strip); }
	:global(.tabs__image) { display: block; width: 100%; aspect-ratio: 4 / 3; object-fit: cover; border-radius: var(--so-radius-picture, 0); }
	:where([data-shape='wide']) :global(.tabs__image) { aspect-ratio: 16 / 9; }
	:where([data-shape='square']) :global(.tabs__image) { aspect-ratio: 1; }
	:where([data-shape='portrait']) :global(.tabs__image) { aspect-ratio: 4 / 5; }
	:where([data-shape='original']) :global(.tabs__image) { aspect-ratio: auto; height: auto; }
	.tabs__caption { margin-block-start: var(--so-space-xs); color: var(--so-color-muted); font-size: var(--so-text-small-size); line-height: var(--so-text-small-line-height); }
	:where(.tabs--tone-inverse) .tabs__caption { color: color-mix(in srgb, currentColor 78%, transparent); }

	@media (min-width: 768px) {
		:where(.tabs--layout-default, .tabs--layout-media-first, .tabs--layout-index) .tabs__panel { flex-direction: row; align-items: center; gap: var(--so-space-2xl); }
		:where(.tabs__panel) > .tabs__content { flex: var(--tabs-split) 1 0; }
		:where(.tabs__panel) > .tabs__frame { flex: calc(12 - var(--tabs-split)) 1 0; }
		:where(.tabs--layout-stacked .tabs__panel) > :is(.tabs__content, .tabs__frame) { flex: none; }
		:where(.tabs--layout-media-first, .tabs--layout-index) .tabs__content { order: 1; }
		:where(.tabs__panel--text) > .tabs__content { flex: 1 1 auto; }
	}
	/* Picture above: the picture across the row, the words under it. */
	:where(.tabs--layout-stacked) .tabs__content { order: 1; }

	/* Tabs at the side: the strip stands as a column at the start, its chosen tab joining the panel at its end. */
	@media (min-width: 1024px) {
		:where(.tabs--layout-index) .tabs__showcase--set { display: grid; grid-template-columns: minmax(12rem, 3fr) minmax(0, 9fr); }
		:where(.tabs--layout-index) .tabs__list { flex-direction: column; flex-wrap: nowrap; align-content: stretch; padding-block: var(--so-space-xs); padding-inline: var(--so-space-xs) 0; }
		:where(.tabs--layout-index) .tabs__panel { padding-block: 0; padding-inline-start: var(--so-space-2xl); }
		:where(.tabs--layout-index) .tabs__content { order: 0; }
	}
</style>
