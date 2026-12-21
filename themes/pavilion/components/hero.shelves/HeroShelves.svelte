<script>
	/**
	 * Supply cupboard: words beside a cupboard whose shelves each hold drawings of one kind of thing, with a dashed
	 * outline where something has run out. A shelf's name is written on its front edge, which grows with the words. The
	 * drawings are decoration: the edge says everything they show.
	 */
	import { has } from '../runtime/util.js';
	import SoLink from '../runtime/Link.svelte';

	let {
		eyebrow = '',
		heading = 'What we need on the shelves',
		headingLevel = 'h1',
		lead = '',
		actionLabel = '',
		actionLink = null,
		shelves,
		variant_tone = 'opening',
		so_text,
		so_editing,
		so_oi = undefined,
		so_o = undefined,
		so_id = undefined,
		so_appear = undefined,
		so_stagger = undefined,
		class: className = ''
	} = $props();

	const action = $derived(has(actionLabel) && has(actionLink));
	const words = $derived(has(eyebrow) || has(heading) || has(lead) || action);
	const rows = $derived((Array.isArray(shelves) ? shelves : []).filter((shelf) => has(shelf?.title) || has(shelf?.description)));
	const shown = $derived(words || rows.length > 0 || !!so_editing);
	const shelfHeading = $derived(has(heading) ? `h${Math.min(Number(/^h([1-6])$/.exec(headingLevel)?.[1] ?? 1) + 1, 6)}` : headingLevel);
</script>

{#snippet things(kind)}
	{#if kind === 'kitchen'}
		<path class="s" d="M28 78H132V150H28ZM16 92H28V106H16ZM132 92H144V106H132ZM30 72C36 50 124 50 130 72Z" /><circle class="k" cx="80" cy="48" r="8" /><path class="line" d="M28 96H132" />
		<path class="t" d="M168 70H226V150H168Z" /><path class="a" d="M164 54H230V72H164Z" /><path class="k" d="M172 104H222V146H172Z" />
		<path class="gap" d="M256 72H314V148H256ZM252 54H318V72H252Z" />
		<path class="s" d="M342 58L352 46H410L420 58V150H342Z" /><path class="a" d="M356 84H406V122H356Z" /><path class="line" d="M342 62H420" />
		<path class="k" d="M470 96C466 88 466 82 468 74H474C476 82 476 88 472 96 494 98 500 112 498 126 496 142 484 150 471 150S446 142 444 126C442 112 448 98 470 96Z" />
		<path class="a" d="M528 150V84C528 72 536 70 536 60V38H556V60C556 70 564 72 564 84V150Z" /><path class="s" d="M528 98H564V130H528Z" />
	{:else if kind === 'workshop'}
		<path class="t" d="M18 72H84V150H18Z" /><path class="k" d="M14 56H88V74H14Z" /><path class="screws" d="M28 92 46 100M54 88 72 94M30 114 50 108M56 112 74 118M28 134 48 130M54 138 74 132" />
		<path class="k" d="M112 92H252V150H112Z" /><path class="s" d="M112 88H252V104H112Z" /><path class="handle" d="M152 88V66H212V88" /><path class="a" d="M172 98H192V118H172Z" />
		<path class="gap" d="M282 70H344V148H282Z" />
		<path class="a" d="M388 52H402V82H388Z" /><path class="s" d="M416 40H430V82H416ZM374 104H472V150H374Z" /><path class="k" d="M444 56H458V82H444Z" /><path class="stem" d="M395 82V104M423 82V104M451 82V104" />
		<path class="s" d="M502 74H582V84H502ZM502 140H582V150H502Z" /><path class="a" d="M512 84H572V140H512Z" /><path class="line" d="M512 98H572M512 112H572M512 126H572" />
	{:else if kind === 'books'}
		<path class="s" d="M18 42H50V150H18ZM178 34H200V150H178ZM392 48H430V150H392Z" /><path class="a" d="M54 58H94V150H54ZM204 54H244V150H204Z" /><path class="k" d="M98 48H122V150H98ZM434 60H460V150H434Z" /><path class="t" d="M126 62H174V150H126ZM464 44H502V150H464Z" />
		<path class="line" d="M18 60H50M18 132H50M54 78H94M126 82H174M204 76H244M392 68H430M464 64H502" />
		<path class="gap" d="M268 46H304V148H268ZM304 58H346V148H304Z" /><path class="a" d="M520 150 548 56 578 65 552 150Z" />
	{:else if kind === 'clothes'}
		<path class="k" d="M18 122Q18 112 28 112H142Q152 112 152 122V150H18Z" /><path class="s" d="M22 92Q22 82 32 82H138Q148 82 148 92V110H22Z" /><path class="a" d="M20 64Q20 54 30 54H140Q150 54 150 64V80H20Z" /><path class="line" d="M84 54V80M84 82V110M84 112V150" />
		<path class="gap" d="M184 118Q184 108 194 108H298Q308 108 308 118V148H184ZM188 86Q188 76 198 76H294Q304 76 304 86V106H188Z" />
		<path class="t" d="M342 74H470V150H342Z" /><path class="s" d="M334 58H478V80H334Z" /><path class="a" d="M388 98H424V124H388Z" />
		<path class="k" d="M506 62H536V118C552 120 578 126 578 140V150H506Z" /><path class="s" d="M506 142H578V150H506Z" />
	{:else if kind === 'paint'}
		<path class="s" d="M18 70H104V150H18ZM134 84H204V150H134Z" /><path class="a" d="M14 62H108V78H14ZM18 78H36V110Q36 118 30 118T24 110V100H18Z" /><path class="k" d="M130 76H208V92H130ZM176 92H194V124Q194 132 185 132T176 124Z" />
		<path class="gap" d="M236 72H320V148H236ZM232 62H324V78H232Z" />
		<path class="t" d="M352 96H416V150H352Z" /><path class="a" d="M362 24H376V72H362Z" /><path class="k" d="M394 40H406V78H394Z" /><path class="s" d="M358 66H380V96H358ZM390 74H410V96H390Z" />
		<path class="s" d="M446 92H566V128H446Z" /><path class="handle" d="M566 110H584V70H506V36" /><path class="a" d="M498 10H514V48H498Z" />
	{:else}
		<path class="s" d="M18 48H84V150H18Z" /><path class="a" d="M18 48H84V70H18Z" /><path class="k" d="M51 132C30 122 32 96 51 84 70 96 72 122 51 132Z" /><path class="line" d="M51 98V138" />
		<path class="k" d="M98 62H158V150H98Z" /><path class="s" d="M98 62H158V80H98Z" /><path class="a" d="M128 92 133 106 148 106 136 115 141 130 128 121 115 130 120 115 108 106 123 106Z" />
		<path class="gap" d="M180 48H246V148H180ZM180 70H246" />
		<path class="a" d="M314 106C296 106 282 94 280 76 292 72 302 76 308 82 300 64 304 50 316 40 328 50 332 64 324 82 330 76 340 72 352 76 350 94 336 106 318 106Z" /><path class="k" d="M280 104H352V118H346L340 150H292L286 118H280Z" />
		<path class="t" d="M382 60Q426 46 470 60V150H382Z" /><path class="s" d="M396 82H456V126H396Z" /><path class="a" d="M426 118C412 110 414 98 426 90 438 98 440 110 426 118Z" />
		<path class="k" d="M498 124H584L578 150H504ZM502 98H580L576 120H506ZM506 72H576L572 94H510Z" />
	{/if}
{/snippet}

{#if shown}
<section
	class={['shelves', 'so-section', `shelves--tone-${variant_tone}`, so_o?.root, className]}
	id={so_id} data-appear={so_appear} data-appear-stagger={so_stagger}
>
	<div class={['shelves__inner', so_o?.container]}>
		{#if words}
			<div class={['shelves__words', so_o?.intro]}>
				{#if has(eyebrow)}<p data-so-text={so_text?.('eyebrow')} class={['shelves__eyebrow', so_o?.eyebrow]}>{eyebrow}</p>{/if}
				{#if has(heading)}<svelte:element this={headingLevel} data-so-text={so_text?.('heading')} class={['shelves__heading', so_o?.heading]}>{heading}</svelte:element>{/if}
				{#if has(lead)}<p data-so-text={so_text?.('lead')} class={['shelves__lead', so_o?.lead]}>{lead}</p>{/if}
				{#if action}<SoLink data-so-text={so_text?.('actionLabel')} link={actionLink} appearance="primary" class={['shelves__action', so_o?.action]}>{actionLabel}</SoLink>{/if}
			</div>
		{/if}
		{#if rows.length}
			<ul role="list" class={['shelves__cupboard', so_o?.cupboard]}>
				{#each shelves as shelf (shelf.id)}
					{#if rows.includes(shelf)}
						<li class={['shelves__shelf', so_o?.shelf, so_oi?.[shelf.id]?.shelf]}>
							<svg class="shelves__things" viewBox="0 0 600 150" aria-hidden="true">{@render things(shelf.drawing)}</svg>
							<div class={['shelves__edge', so_o?.edge, so_oi?.[shelf.id]?.edge]}>
								{#if has(shelf.title)}<svelte:element this={shelfHeading} data-so-text={so_text?.('shelves.title', shelf.id)} class={['shelves__title', so_o?.title, so_oi?.[shelf.id]?.title]}>{shelf.title}</svelte:element>{/if}
								{#if has(shelf.description)}<p data-so-text={so_text?.('shelves.description', shelf.id)} class={['shelves__description', so_o?.description, so_oi?.[shelf.id]?.description]}>{shelf.description}</p>{/if}
							</div>
						</li>
					{/if}
				{/each}
			</ul>
		{/if}
	</div>
</section>
{/if}

<style>
	.shelves {
		align-content: center;
		overflow-wrap: anywhere;
		padding-block: var(--so-space-xl) var(--so-space-2xl);
		padding-inline: var(--so-container-gutter);
		background: var(--so-color-opening, var(--so-color-background));
		color: var(--so-color-on-opening, var(--so-color-text));
	}
	.shelves:where(.shelves--tone-page, .shelves--tone-muted) {
		background: var(--so-color-background);
		padding-block: var(--so-space-section);
		color: var(--so-color-text);
	}
	.shelves:where(.shelves--tone-muted) {
		background: var(--so-color-surface-alt);
	}
	/* --shelves-heading-share: how many of twelve columns the words take beside the cupboard. */
	.shelves__inner {
		--shelves-heading-share: 5;
		display: flex;
		flex-direction: column;
		gap: var(--so-space-xl) var(--so-space-2xl);
		max-width: var(--so-container-content);
		margin-inline: auto;
	}
	.shelves__words {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: var(--so-space-md);
		min-width: 0;
	}
	.shelves__eyebrow {
		font-family: var(--so-text-eyebrow-family);
		font-size: var(--so-text-eyebrow-size);
		line-height: var(--so-text-eyebrow-line-height);
		font-weight: var(--so-text-eyebrow-weight);
		letter-spacing: var(--so-text-eyebrow-tracking);
		text-transform: var(--so-text-eyebrow-transform, none);
	}
	.shelves__heading {
		max-width: 100%;
		font-family: var(--so-text-display-family);
		font-size: var(--so-text-display-size);
		line-height: var(--so-text-display-line-height);
		font-weight: var(--so-text-display-weight);
		letter-spacing: var(--so-text-display-tracking);
		text-transform: var(--so-text-display-transform, none);
		text-wrap: balance;
		overflow-wrap: anywhere;
	}
	.shelves__lead {
		max-width: min(100%, 28em);
		font-family: var(--so-text-lead-family);
		font-size: var(--so-text-lead-size);
		line-height: var(--so-text-lead-line-height);
		text-wrap: pretty;
	}
	/* The button takes the opening's own colours, which a look changes with its ground. */
	:where(.shelves--tone-opening .shelves__words) :global(.shelves__action) {
		--so-btn-bg: var(--so-color-board-action, var(--so-color-brand));
		--so-btn-fg: var(--so-color-on-board-action, var(--so-color-on-brand));
		--so-btn-bg-hover: var(--so-color-board-action-hover, var(--so-color-brand-strong));
	}
	:where(.shelves--tone-opening .shelves__words) :global(.shelves__action:where(:focus-visible)) {
		outline-color: var(--so-color-on-opening, var(--so-color-text));
	}

	/* The cupboard: one deep box, open at the front, a shelf to each kind of thing. */
	.shelves__cupboard {
		min-width: 0;
		margin: 0;
		padding: var(--so-space-sm);
		list-style: none;
		border-radius: var(--so-radius-board, var(--so-radius-lg));
		background: var(--so-color-inverse);
	}
	.shelves__things {
		display: block;
		width: 100%;
		height: auto;
		padding-block-start: var(--so-space-md);
		padding-inline: var(--so-space-sm);
		fill: none;
		stroke-linejoin: round;
	}
	.shelves__things:where(:dir(rtl)) {
		scale: -1 1;
	}
	.shelves__edge {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 0 var(--so-space-md);
		padding: var(--so-space-sm) var(--so-space-md);
		background: var(--so-color-surface);
		color: var(--so-color-text);
	}
	.shelves__title {
		font-family: var(--so-text-h3-family);
		font-size: var(--so-text-h3-size);
		line-height: var(--so-text-h3-line-height);
		font-weight: var(--so-text-h3-weight);
		letter-spacing: var(--so-text-h3-tracking);
		overflow-wrap: anywhere;
	}
	.shelves__description {
		min-width: 0;
		text-wrap: pretty;
		overflow-wrap: anywhere;
	}

	/* What stands on the shelves, in the look's own colours, and the outline of what has run out. */
	.a { fill: var(--so-color-accent); }
	.s { fill: color-mix(in srgb, var(--so-color-on-inverse) 92%, var(--so-color-inverse)); }
	.k { fill: color-mix(in srgb, var(--so-color-error) 78%, var(--so-color-accent)); }
	.t { fill: color-mix(in srgb, var(--so-color-on-inverse) 46%, var(--so-color-brand)); }
	.line {
		stroke: var(--so-color-inverse);
		stroke-width: 4;
	}
	.handle,
	.stem,
	.screws {
		stroke: color-mix(in srgb, var(--so-color-on-inverse) 92%, var(--so-color-inverse));
		stroke-width: 9;
	}
	.stem,
	.screws {
		stroke-width: 6;
	}
	.screws {
		stroke: var(--so-color-inverse);
	}
	.gap {
		stroke: var(--so-color-on-inverse);
		stroke-width: 3;
		stroke-dasharray: 8 7;
	}

	@media (min-width: 768px) {
		.shelves__inner {
			flex-direction: row;
			align-items: center;
		}
		.shelves__words {
			flex: var(--shelves-heading-share) 1 0;
		}
		.shelves__cupboard {
			flex: calc(12 - var(--shelves-heading-share)) 1 0;
		}
	}
</style>
