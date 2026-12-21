<script>
	/**
	 * Credential: a speaker as the badge you would know them by in the foyer. It hangs from the top of the page on its
	 * lanyard, with the portrait and the name on the card and their own sessions printed under them. On a phone the card is
	 * the page's width. With no portrait the name has the card to itself.
	 */
	import { has } from '../runtime/util.js';
	import SoImage from '../runtime/Image.svelte';
	import SoLink from '../runtime/Link.svelte';

	let {
		backLabel = '',
		backLink = null,
		heading = 'Elena Voss',
		headingLevel = 'h1',
		role = 'Facilities and partnerships manager',
		organisation = '',
		portrait = null,
		showLanyard = true,
		talksLabel = 'Hear them at',
		talks,
		speakerSlug = '',
		label = 'Speaker',
		variant_tone = 'inverse',
		so_text,
		so_editing,
		so_oi = undefined,
		so_eager = false,
		so_px = undefined,
		so_o = undefined,
		so_id = undefined,
		so_appear = undefined,
		so_stagger = undefined,
		class: className = ''
	} = $props();

	const long = $derived(String(heading ?? '').length > 18 || /\S{12,}/.test(String(heading ?? '')));
	// A session's linked speaker references point to the speakers' current pages. Compare the last
	// segment with this entry's slug, so a change of name, date, room or session title needs only one edit.
	const slug = $derived(speakerSlug?.trim());
	function onBadge(talk) {
		if (!slug) return has(talk.title) || so_editing;
		if (!has(talk.title)) return false;
		return talk.speakers?.some((block) => block.spans?.some(({ link }) =>
			link?.href?.split(/[?#]/, 1)[0].replace(/\/$/, '').endsWith('/' + slug)
		));
	}
	const sessions = $derived(talks?.some(onBadge));
	const talkHeading = $derived(has(heading) ? `h${Math.min(Number(/^h([1-6])$/.exec(headingLevel)?.[1] ?? 1) + 1, 6)}` : headingLevel);
	const identity = $derived(has(heading) || has(role) || has(organisation));
	const hasBack = $derived(has(backLabel) && has(backLink));
	const badge = $derived(identity || !!portrait?.src || !!sessions || !!so_editing);
	const shown = $derived(badge || hasBack);
</script>

{#if shown}
<section
	class={['hero', 'credential', 'so-section', `credential--tone-${variant_tone}`, so_o?.root, className]}
	id={so_id} data-appear={so_appear} data-appear-stagger={so_stagger}
>
	<!-- The rail the lanyard hangs from, with the way back on it. -->
	{#if hasBack}
		<div class="credential__rail"><SoLink data-so-text={so_text?.('backLabel')} link={backLink} appearance="plain" class={['credential__back', so_o?.back]}>{backLabel}</SoLink></div>
	{/if}
	{#if badge}<div class={['credential__inner', !showLanyard && 'credential__inner--compact', so_o?.container]}>
		<!-- The lanyard: two straps that meet at the clip over the card's slot. -->
		{#if showLanyard}
			<div class={['credential__lanyard', so_o?.lanyard]}><svg class="credential__straps" viewBox="0 0 320 150" aria-hidden="true">
				<path class="credential__strap credential__strap--under" d="M236-20h44L178 118h-34Z" />
				<path class="credential__strap" d="M40-20h44l92 138h-34Z" />
				<path class="credential__clip" d="M142 112h36v14h-9v24h-18v-24h-9Z" />
			</svg></div>
		{/if}
		<div class={['credential__card', so_o?.card]}>
			{#if showLanyard}<span class="credential__slot" aria-hidden="true"></span>{/if}
			{#if identity || portrait?.src || so_editing}
				<div class={['credential__person', portrait?.src && identity && 'credential__person--pictured', so_o?.person]}>
					{#if portrait?.src}<div class="credential__picture"><SoImage image={portrait} eager={so_eager} sizes="(min-width: 768px) 260px, 130px" frame={so_px?.portrait} class={['credential__portrait', so_o?.portrait]} /></div>{/if}
					{#if identity}
						<div class="credential__who">
							{#if has(heading)}<svelte:element this={headingLevel} data-so-text={so_text?.('heading')} class={['credential__name', long && 'credential__name--long', so_o?.heading]}>{heading}</svelte:element>{/if}
							{#if has(role)}<p data-so-text={so_text?.('role')} class={['credential__role', so_o?.role]}>{role}</p>{/if}
							{#if has(organisation)}<p data-so-text={so_text?.('organisation')} class={['credential__organisation', so_o?.organisation]}>{organisation}</p>{/if}
						</div>
					{/if}
				</div>
			{/if}
			{#if sessions}
				<div class={['credential__sessions', so_o?.sessions]}>
					{#if has(talksLabel)}<svelte:element this={talkHeading} data-so-text={so_text?.('talksLabel')} class={['credential__label', so_o?.talksLabel]}>{talksLabel}</svelte:element>{/if}
					<ul role="list" class={['credential__list', so_o?.talkList]}>
						{#each talks as talk (talk.id)}
							{#if onBadge(talk)}
								<li class={['credential__talk', so_o?.talk, so_oi?.[talk.id]?.talk]}>
									<p class={['credential__title', so_o?.talkTitle, so_oi?.[talk.id]?.talkTitle]}>
										{#if has(talk.title) && has(talk.link)}
											<SoLink link={talk.link} appearance="plain" class="credential__session" data-so-text={so_text?.('talks.title', talk.id)}>{talk.title}</SoLink>
										{:else}
											<span data-so-text={so_text?.('talks.title', talk.id)}>{talk.title}</span>
										{/if}
									</p>
									{#if has(talk.when)}<p data-so-text={so_text?.('talks.when', talk.id)} class={['credential__when', so_o?.talkWhen, so_oi?.[talk.id]?.talkWhen]}>{talk.when}</p>{/if}
									{#if has(talk.room)}<p data-so-text={so_text?.('talks.room', talk.id)} class={['credential__when', so_o?.talkWhen, so_oi?.[talk.id]?.talkWhen]}>{talk.room}</p>{/if}
								</li>
							{/if}
						{/each}
					</ul>
				</div>
			{/if}
			{#if has(label)}<p data-so-text={so_text?.('label')} class={['credential__foot', so_o?.label]}>{label}</p>{/if}
		</div>
	</div>{/if}
</section>
{/if}

<style>
	.credential {
		align-content: center;
		overflow-wrap: anywhere;
		overflow: clip;
		padding-block-end: var(--so-space-section);
		padding-inline: var(--so-container-gutter);
		background: var(--so-color-inverse);
		color: var(--so-color-on-inverse);
	}
	.credential:where(.credential--tone-brand) {
		background: var(--so-color-brand);
	}
	.credential:where(.credential--tone-page) {
		background: var(--so-color-background);
	}
	.credential:where(.credential--tone-muted) {
		background: var(--so-color-surface-alt);
	}
	.credential__inner--compact {
		padding-block-start: var(--so-space-xl);
	}
	.credential__inner {
		display: flex;
		flex-direction: column;
		align-items: center;
		max-width: var(--so-container-content);
		margin-inline: auto;
	}
	.credential__rail {
		margin-inline: calc(-1 * var(--so-container-gutter));
		padding-inline: max(var(--so-container-gutter), (100% - var(--so-container-content)) / 2);
		background: var(--so-color-inverse);
		color: var(--so-color-on-inverse);
	}
	:where(.credential--tone-inverse) .credential__rail {
		background: color-mix(in srgb, var(--so-color-inverse) 62%, black);
	}
	:where(.credential__rail) :global(.credential__back) {
		display: inline-block;
		align-content: center;
		min-width: min(100%, 44px);
		min-height: 44px;
		max-width: 100%;
		color: inherit;
		font-size: var(--so-text-small-size);
		font-weight: var(--so-text-eyebrow-weight);
	}
	/* A box of its own, so the hover underline stays on the words. */
	:where(.credential__rail) :global(.credential__back)::before {
		display: inline-block;
		margin-inline-end: var(--so-space-xs);
		content: '←';
		content: '←' / '';
	}
	:where(.credential__rail) :global(.credential__back:where(:dir(rtl)))::before {
		content: '→';
		content: '→' / '';
	}
	:where(.credential__rail) :global(.credential__back:where(:focus-visible)) {
		outline-color: currentColor;
	}
	@media (hover: hover) {
		:where(.credential__rail) :global(.credential__back:where(:hover)) {
			text-decoration: underline;
			text-underline-offset: 0.2em;
		}
	}
	.credential__lanyard {
		display: block;
		width: 9rem;
		max-width: 70%;
		margin-block-end: calc(-1 * var(--so-space-lg));
		position: relative;
		z-index: 1;
	}
	.credential__straps {
		display: block;
		width: 100%;
		height: auto;
	}
	.credential__strap {
		fill: var(--so-color-accent);
	}
	.credential__strap:where(.credential__strap--under) {
		fill: color-mix(in srgb, var(--so-color-accent) 72%, var(--so-color-inverse));
	}
	.credential__clip {
		fill: color-mix(in srgb, var(--so-color-on-inverse) 60%, var(--so-color-inverse));
	}

	.credential__card {
		display: grid;
		width: 100%;
		max-width: 50rem;
		margin-inline: auto;
		grid-template-columns: minmax(0, 1fr);
		overflow: hidden;
		border-radius: var(--so-radius-board, var(--so-radius-lg));
		background: var(--so-color-surface);
		color: var(--so-color-text);
	}
	.credential__slot {
		justify-self: center;
		width: 5.5rem;
		height: 0.875rem;
		margin-block-start: var(--so-space-md);
		border-radius: var(--so-radius-pill);
		background: var(--so-color-inverse);
	}
	.credential__person {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: var(--so-space-md);
		align-items: center;
		padding: var(--so-space-lg) var(--so-space-md);
	}
	:where(.credential__person) :global(.credential__portrait) {
		display: block;
		width: 10rem;
		max-width: 100%;
		height: auto;
		aspect-ratio: 1;
		border-radius: var(--so-radius-md);
		object-fit: cover;
	}
	.credential__who {
		display: flex;
		flex-direction: column;
		gap: var(--so-space-xs);
		min-width: 0;
	}
	.credential__name {
		font-family: var(--so-text-display-family);
		font-size: calc(1.1 * var(--so-text-display-size));
		line-height: 1;
		font-weight: var(--so-text-display-weight);
		letter-spacing: var(--so-text-display-tracking);
		text-transform: var(--so-text-display-transform, none);
		text-wrap: balance;
		overflow-wrap: anywhere;
		color: var(--so-color-brand);
	}
	.credential__name:where(.credential__name--long) {
		font-size: calc(0.9 * var(--so-text-display-size));
	}
	.credential__role {
		margin-block-start: var(--so-space-xs);
		font-family: var(--so-text-h3-family);
		font-size: var(--so-text-h3-size);
		line-height: var(--so-text-h3-line-height);
		font-weight: var(--so-text-h3-weight);
	}
	.credential__sessions {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: var(--so-space-md);
		padding: var(--so-space-lg) var(--so-space-md);
		background: var(--so-color-brand);
		color: var(--so-color-on-brand);
	}
	:where(.credential--tone-brand) .credential__sessions {
		background: var(--so-color-inverse);
		color: var(--so-color-on-inverse);
	}
	.credential__label {
		font-size: var(--so-text-small-size);
		line-height: var(--so-text-small-line-height);
		font-weight: var(--so-text-eyebrow-weight);
	}
	.credential__list {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: var(--so-space-lg);
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.credential__talk {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		align-content: start;
		gap: var(--so-space-xs);
		min-width: 0;
	}
	.credential__title {
		font-family: var(--so-text-h3-family);
		font-size: calc(1.1 * var(--so-text-h3-size));
		line-height: var(--so-text-h3-line-height);
		font-weight: var(--so-text-h3-weight);
		text-wrap: balance;
	}
	:where(.credential__title) :global(.credential__session) {
		display: inline-flex;
		align-items: center;
		min-width: min(100%, 44px);
		min-height: 44px;
		max-width: 100%;
		color: inherit;
		text-decoration: underline;
		text-decoration-thickness: 0.06em;
		text-underline-offset: 0.18em;
	}
	:where(.credential__title) :global(.credential__session:where(:focus-visible)) {
		outline-color: currentColor;
	}
	@media (hover: hover) {
		:where(.credential__title) :global(.credential__session:where(:hover)) {
			text-decoration-thickness: 0.12em;
		}
	}
	.credential__when {
		font-variant-numeric: tabular-nums;
	}
	.credential__foot {
		padding: var(--so-space-md);
		background: var(--so-color-accent);
		color: var(--so-color-on-accent, oklch(from var(--so-color-text) min(l, 0.34) c h));
		font-family: var(--so-text-h2-family);
		font-size: var(--so-text-h2-size);
		line-height: 1.1;
		font-weight: var(--so-text-h2-weight);
		letter-spacing: var(--so-text-h2-tracking);
	}

	@media (min-width: 768px) {
		.credential__lanyard {
			width: 15rem;
		}
		.credential__person {
			padding: var(--so-space-lg) var(--so-space-xl) var(--so-space-xl);
		}
		.credential__person:where(.credential__person--pictured) {
			grid-template-columns: fit-content(44%) minmax(0, 1fr);
			gap: var(--so-space-xl);
		}
		:where(.credential__person) :global(.credential__portrait) {
			width: 15rem;
		}
		.credential__sessions {
			padding: var(--so-space-lg) var(--so-space-xl);
		}
		.credential__list {
			grid-template-columns: repeat(auto-fit, minmax(min(100%, 16rem), 1fr));
			gap: var(--so-space-lg) var(--so-space-xl);
		}
		.credential__foot {
			padding-inline: var(--so-space-xl);
		}
	}
	@media (forced-colors: active) {
		.credential__card {
			border: 1px solid CanvasText;
		}
	}
</style>
