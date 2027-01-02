<script>
	import { has } from '../runtime/util.js';
	import SoLink from '../runtime/Link.svelte';

	let {
		eyebrow = '',
		heading = 'Who does what',
		headingLevel = 'h2',
		lead = '',
		firstLabel = 'You',
		secondLabel = 'The workshop',
		stages,
		numbered = false,
		repeatLabels = false,
		outcomeStyle = 'band',
		actionLabel = '',
		actionLink = null,
		actionStyle = 'primary',
		variant_tone = 'default',
		variant_layout = 'default',
		so_editing = false,
		so_text,
		so_o = undefined,
		so_oi,
		so_id = undefined,
		so_appear = undefined,
		so_stagger = undefined,
		class: className = ''
	} = $props();

	const itemHeading = $derived(`h${Math.min(Number(/^h([1-6])$/.exec(headingLevel)?.[1] ?? 2) + 1, 6)}`);
	const action = $derived(has(actionLabel) && (has(actionLink) || so_editing));
</script>

<section
	class={['roles', 'so-section', `roles--tone-${variant_tone}`, `roles--layout-${variant_layout}`, so_o?.root, className]}
	id={so_id} data-appear={so_appear} data-appear-stagger={so_stagger}
	data-numbered={numbered || undefined} data-repeat={repeatLabels || undefined} data-outcome={outcomeStyle}
	data-editing={so_editing || undefined}
>
	<div class={['roles__sheet', so_o?.container]}>
		{#if has(eyebrow) || has(heading) || has(lead)}
			<div class={['roles__intro', so_o?.intro]}>
				{#if has(eyebrow)}<p data-so-text={so_text?.('eyebrow')} class="roles__eyebrow">{eyebrow}</p>{/if}
				{#if has(heading)}
					<svelte:element this={headingLevel} data-so-text={so_text?.('heading')} class={['roles__heading', so_o?.heading]}>{heading}</svelte:element>
				{/if}
				{#if has(lead)}<p data-so-text={so_text?.('lead')} class={['roles__lead', so_o?.lead]}>{lead}</p>{/if}
			</div>
		{/if}
		{#if has(stages)}
			{#if has(firstLabel) || has(secondLabel)}
				<div class={['roles__labels', so_o?.labels]}>
					{#if has(firstLabel)}<p data-so-text={so_text?.('firstLabel')} class={['roles__name', 'roles__name--first', so_o?.firstLabel]}>{firstLabel}</p>{/if}
					{#if has(secondLabel)}<p data-so-text={so_text?.('secondLabel')} class={['roles__name', 'roles__name--second', so_o?.secondLabel]}>{secondLabel}</p>{/if}
				</div>
			{/if}
			<ol class={['roles__list', so_o?.list]}>
				{#each stages as item, i (item.id)}
					{#if so_editing || has(item.title) || has(item.first) || has(item.second) || has(item.outcome)}
						<li class={['roles__stage', so_o?.stage, so_oi?.[item.id]?.stage]}>
							{#if has(item.title) || has(item.first) || has(item.second)}
								<div class={['roles__tasks', so_o?.tasks, so_oi?.[item.id]?.tasks]}>
									{#if has(item.title)}
										<svelte:element this={itemHeading} data-so-text={so_text?.('stages.title', item.id)} class={['roles__title', so_o?.title, so_oi?.[item.id]?.title]}>{item.title}</svelte:element>
									{/if}
									{#if has(item.first)}
										<div class="roles__side roles__side--first">
											{#if has(firstLabel)}<span class="roles__label">{firstLabel}</span>{/if}
											<p data-so-text={so_text?.('stages.first', item.id)} class={['roles__task', so_o?.first, so_oi?.[item.id]?.first]}>{item.first}</p>
										</div>
									{/if}
									{#if has(item.second)}
										<div class="roles__side roles__side--second">
											{#if has(secondLabel)}<span class="roles__label">{secondLabel}</span>{/if}
											<p data-so-text={so_text?.('stages.second', item.id)} class={['roles__task', so_o?.second, so_oi?.[item.id]?.second]}>{item.second}</p>
										</div>
									{/if}
								</div>
							{/if}
							{#if has(item.outcome)}
								<p data-so-text={so_text?.('stages.outcome', item.id)} class={['roles__outcome', so_o?.outcome, so_oi?.[item.id]?.outcome]}>{item.outcome}</p>
							{/if}
						</li>
					{/if}
				{/each}
			</ol>
		{/if}
		{#if action}
			<div class="roles__next">
				<SoLink data-so-text={so_text?.('actionLabel')} link={actionLink} appearance={actionStyle} class={['roles__action', so_o?.action]}>{actionLabel}</SoLink>
			</div>
		{/if}
	</div>
</section>

<style>
	.roles {
		--roles-ground: var(--so-color-background);
		--roles-fill: var(--so-color-surface-alt);
		--roles-rule: var(--so-color-border);
		align-content: center;
		background-color: var(--roles-ground);
		color: var(--so-color-text);
		padding-block: var(--so-space-section);
	}
	.roles:where(.roles--tone-muted) { --roles-ground: var(--so-color-surface-alt); --roles-fill: var(--so-color-background); }
	.roles:where(.roles--tone-inverse) {
		--roles-ground: var(--so-color-inverse);
		--roles-fill: color-mix(in srgb, var(--so-color-on-inverse) 8%, var(--so-color-inverse));
		--roles-rule: color-mix(in srgb, var(--so-color-on-inverse) 18%, transparent);
		color: var(--so-color-on-inverse);
	}
	.roles__sheet {
		--roles-name: 32%;
		max-width: calc(var(--so-container-content) + 2 * var(--so-container-gutter));
		margin-inline: auto;
		padding-inline: var(--so-container-gutter);
	}

	/* The opening. */
	.roles__intro { display: flex; flex-direction: column; gap: var(--so-space-md); margin-block-end: var(--so-space-2xl); }
	.roles__eyebrow { margin: 0; color: var(--so-surface-ink, var(--so-color-brand)); font-size: var(--so-text-eyebrow-size); font-weight: var(--so-text-eyebrow-weight); line-height: var(--so-text-eyebrow-line-height); letter-spacing: var(--so-text-eyebrow-tracking); text-transform: var(--so-text-eyebrow-transform); }
	:where(.roles--tone-inverse) .roles__eyebrow { color: var(--so-color-accent); }
	.roles__heading { margin: 0; max-width: 18em; font-family: var(--so-text-h2-family); font-size: var(--so-text-h2-size); font-weight: var(--so-text-h2-weight); line-height: var(--so-text-h2-line-height); letter-spacing: var(--so-text-h2-tracking); text-wrap: balance; }
	.roles__lead { margin: 0; max-width: 34em; font-size: var(--so-text-lead-size); line-height: var(--so-text-lead-line-height); text-wrap: pretty; }

	/* The two roles' names head their columns, over a rule. */
	.roles__labels {
		display: grid;
		grid-template-columns: var(--roles-name) minmax(0, 1fr) minmax(0, 1fr);
		padding-block-end: var(--so-space-sm);
		border-block-end: 2px solid currentColor;
	}
	.roles__name { margin: 0; padding-inline: var(--so-space-lg); font-size: var(--so-text-eyebrow-size); font-weight: var(--so-text-eyebrow-weight); line-height: var(--so-text-eyebrow-line-height); letter-spacing: var(--so-text-eyebrow-tracking); text-transform: var(--so-text-eyebrow-transform); }
	.roles__name:where(.roles__name--first) { grid-column: 2; }
	.roles__name:where(.roles__name--second) { grid-column: 3; }
	:where([data-numbered]) .roles__name--second { padding-inline-start: var(--so-space-lg); }

	.roles__list { position: relative; margin: 0; padding: 0; list-style: none; counter-reset: roles; }
	.roles__stage {
		position: relative;
		display: grid;
		grid-template-columns: var(--roles-name) minmax(0, 1fr) minmax(0, 1fr);
		border-block-end: 1px solid var(--roles-rule);
		counter-increment: roles;
	}
	.roles__stage:where(:last-child) { border-block-end-color: transparent; }
	.roles__tasks { grid-column: 1 / -1; display: grid; grid-template-columns: subgrid; align-items: start; }
	.roles__title {
		grid-column: 1;
		grid-row: 1;
		align-self: stretch;
		margin: 0;
		padding: var(--so-space-lg);
		font-family: var(--so-text-h3-family);
		font-size: var(--so-text-h3-size);
		font-weight: var(--so-text-h3-weight);
		line-height: var(--so-text-h3-line-height);
		letter-spacing: var(--so-text-h3-tracking);
		text-wrap: balance;
	}
	.roles__side { grid-row: 1; min-width: 0; padding: var(--so-space-lg); }
	.roles__side:where(.roles__side--first) { grid-column: 2; }
	.roles__side:where(.roles__side--second) { grid-column: 3; }
	.roles__label { display: none; margin-block-end: var(--so-space-2xs); color: var(--so-color-muted); font-size: var(--so-text-eyebrow-size); font-weight: var(--so-text-eyebrow-weight); line-height: var(--so-text-eyebrow-line-height); letter-spacing: var(--so-text-eyebrow-tracking); text-transform: var(--so-text-eyebrow-transform); }
	:where(.roles--tone-inverse) .roles__label { color: color-mix(in srgb, currentColor 78%, transparent); }
	:where([data-repeat]) .roles__label { display: block; }
	.roles__task { margin: 0; max-width: 34em; text-wrap: pretty; }

	:where([data-numbered]) .roles__title::before { content: counter(roles, decimal-leading-zero); display: block; margin-block-end: var(--so-space-sm); font-size: var(--so-text-small-size); }

	.roles__outcome {
		grid-column: 2 / -1;
		margin: 0 0 var(--so-space-lg);
		padding-block: var(--so-space-sm);
		padding-inline: var(--so-space-lg);
		font-weight: var(--so-text-eyebrow-weight);
		text-wrap: pretty;
	}
	:where([data-outcome='band']) .roles__outcome { background: var(--roles-fill); }
	:where([data-outcome='line']) .roles__outcome { margin-inline-start: var(--so-space-lg); padding-inline-start: 0; border-block-start: 1px solid var(--roles-rule); }
	:where([data-outcome='plain']) .roles__outcome { padding-block-start: 0; }

	/* Compact rows: tighter, the name at body size. */
	:where(.roles--layout-compact) .roles__title { padding-block: var(--so-space-md); font-family: var(--so-text-body-family); font-size: var(--so-text-body-size); line-height: var(--so-text-body-line-height); letter-spacing: var(--so-text-body-tracking); font-weight: var(--so-text-h3-weight); }
	:where(.roles--layout-compact) .roles__side { padding-block: var(--so-space-md); }
	:where(.roles--layout-compact) .roles__stage::after { inset-block-start: var(--so-space-sm); }

	/* One role below the other: both tasks in one column beside the name, each named. */
	:where(.roles--layout-stacked) .roles__labels { display: none; }
	:where(.roles--layout-stacked) .roles__stage { grid-template-columns: var(--roles-name) minmax(0, 1fr); }
	:where(.roles--layout-stacked) .roles__side--first { grid-column: 2; grid-row: 1; padding-block-end: 0; }
	:where(.roles--layout-stacked) .roles__side--second { grid-column: 2; grid-row: 2; padding-inline-start: var(--so-space-lg); }
	:where(.roles--layout-stacked) .roles__title { grid-row: 1 / span 2; }
	:where(.roles--layout-stacked) .roles__label { display: block; }

	.roles__next { margin-block-start: var(--so-space-2xl); }

	@media (max-width: 767.98px) {
		.roles__labels { display: none; }
		.roles__stage { display: block; border-block-end: 0; margin-block-end: var(--so-space-xl); }
		.roles__tasks { display: block; }
		.roles__title { padding-block: var(--so-space-md); border-block-start: 2px solid currentColor; }
		.roles__side { padding-block: var(--so-space-md) 0; padding-inline: 0; }
		:where([data-numbered]) .roles__side--first { padding-inline-start: 0; }
		:where(.roles--layout-stacked[data-numbered]) .roles__side--second { padding-inline-start: 0; }
		.roles__label { display: block; }
		.roles__outcome { margin: var(--so-space-md) 0 0; padding-inline: 0; }
		:where([data-numbered]) .roles__outcome { padding-inline-start: 0; }
		:where([data-outcome='band']) .roles__outcome { padding-inline: var(--so-space-md); }
		:where([data-outcome='line'], [data-numbered][data-outcome='line']) .roles__outcome { margin-inline-start: 0; padding-block-start: var(--so-space-sm); }
	}
</style>
