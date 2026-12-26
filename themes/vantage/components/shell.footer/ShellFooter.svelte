<script>
		import { page } from '$app/state';
	import { has } from '../runtime/util.js';
	import SoIcon from '../runtime/Icon.svelte';
	import SoImage from '../runtime/Image.svelte';
	import SoLink from '../runtime/Link.svelte';

	let {
		siteName = 'Site name',
		mark = 'none',
		showLogo = false,
		logo = null,
		showSiteName = true,
		taglineLink = null,
		tagline = 'Short runs of books, printed, sewn and bound.',
		linksHeading = 'Explore',
		emphasizeCurrent = true,
		links2Heading = '',
		links3Heading = '',
		links4Heading = '',
		links = [],
		contactHeading = 'Contact',
		contact,
		copyright = `© ${new Date().getFullYear()} Site name. All rights reserved.`,
		legal = [],
		social = [],
		slot_newsletter = undefined,
		variant_tone = 'default',
		variant_layout = 'default',
		so_text,
		so_o = undefined,
		so_id = undefined,
		class: className = ''
	} = $props();

	// Route IDs ("/about") do not depend on the base path the site is published under.
	const current = $derived(page.route.id);
	/** Whether a link goes to the page being shown. */
	const isCurrent = (link) => !!link?.href?.startsWith('/') && !link.href.includes('#') && (link.href.length > 1 && link.href.endsWith('/') ? link.href.slice(0, -1) : link.href) === current;

	const oneRow = $derived(variant_layout === 'minimal');
	/**
	 * The columns of page links: each one that has links, in order, under its heading and named by it for screen
	 * readers (by its number while it has none). A link with no column of its own is in the first. One row is a single
	 * list of every link, named by the first column's heading.
	 */
	const columns = $derived.by(() => {
		const all = [
			{ key: '1', heading: linksHeading, name: 'Links' },
			{ key: '2', heading: links2Heading, name: 'Links, column 2' },
			{ key: '3', heading: links3Heading, name: 'Links, column 3' },
			{ key: '4', heading: links4Heading, name: 'Links, column 4' }
		];
		const items = Array.isArray(links) ? links : [];
		if (oneRow) return items.length ? [{ ...all[0], items }] : [];
		const columnOf = (item) => (all.some((c) => c.key === item.column) ? item.column : '1');
		return all.map((c) => ({ ...c, items: items.filter((item) => columnOf(item) === c.key) })).filter((c) => c.items.length);
	});
	const logoShown = $derived(!!showLogo && !!logo?.src);
	const named = $derived(has(siteName));
	const symbols = {
		sheets: 'M2 10L20 1 38 10 20 19Z M2 14L20 23 38 14V21L20 30 2 21Z M2 25L20 34 30 29V34L20 39 2 30Z',
		speech: 'M0 4h29v15H10L2 26v-7H0ZM12 22h19v-9h9v20h-4v6l-8-6H12Z',
		wing: 'M1 3L37 3 23 17H15L29 31H18L2 15H18L22 11H9Z M2 21L19 38H2Z',
		motion: 'M0 31L12 8H21L9 31Z M12 31L24 8H33L21 31Z M24 31L36 8H40L40 18L33 31Z',
		book: 'M1 5Q12 4 18 12V36Q12 29 1 29Z M22 12Q28 4 39 5V29Q28 29 22 36Z'
	};
</script>

<footer class={['footer', `footer--tone-${variant_tone}`, `footer--layout-${variant_layout}`, so_o?.root, className]} id={so_id} data-search-ignore>
	<div class={['footer__inner', so_o?.container]}>
		<div class={['footer__columns', so_o?.columns]}>
			<div class={['footer__brand', so_o?.brandStack]}>
				{#if logoShown}<SoImage image={named ? { ...logo, decorative: true } : logo} class={['footer__logo', so_o?.logo]} sizes="160px" />{/if}
				<p class={['footer__name', logoShown && named && !showSiteName && 'so-visually-hidden', so_o?.brand]}>{#if !logo?.src && symbols[mark]}<svg class="symbol" aria-hidden="true" viewBox="0 0 40 40" fill="currentColor"><path d={symbols[mark]} /></svg>{/if}<span data-so-text={so_text?.('siteName')}>{siteName}</span></p>
				{#if has(tagline)}
					<p class={['footer__tagline', so_o?.tagline]}>
						{#if has(taglineLink)}
							<SoLink link={taglineLink} appearance="plain" data-so-text={so_text?.('tagline')} class="footer__route">
								{tagline}
								<svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 20 20 4M5 4h15v15"/></svg>
							</SoLink>
						{:else}
							<span data-so-text={so_text?.('tagline')}>{tagline}</span>
						{/if}
					</p>
				{/if}
				{#if has(social)}
					<ul class="footer__social">
						{#each social as item (item.id)}
							{#if has(item.link)}
								<li>
									<SoLink link={item.link} card="span" class="footer__social-link" aria-label={has(item.label) ? item.label : undefined}>
										<SoIcon name={item.icon} />
									</SoLink>
								</li>
							{/if}
						{/each}
					</ul>
				{/if}
			</div>
			{#each columns as column (column.key)}
				<nav class={['footer__column', so_o?.linkGroup]} aria-label={has(column.heading) ? column.heading : column.name}>
					{#if has(column.heading) && !oneRow}
						{#if column.key === '1'}<h2 data-so-text={so_text?.('linksHeading')} class="footer__heading">{linksHeading}</h2>
						{:else if column.key === '2'}<h2 data-so-text={so_text?.('links2Heading')} class="footer__heading">{links2Heading}</h2>
						{:else if column.key === '3'}<h2 data-so-text={so_text?.('links3Heading')} class="footer__heading">{links3Heading}</h2>
						{:else}<h2 data-so-text={so_text?.('links4Heading')} class="footer__heading">{links4Heading}</h2>{/if}
					{/if}
					<ul class={['footer__list', !emphasizeCurrent && 'footer__list--quiet']}>
						{#each column.items as item (item.id)}
							<li><SoLink data-so-text={so_text?.('links.label', item.id)} link={item.link} appearance="plain" aria-current={isCurrent(item.link) ? 'page' : undefined} class={['footer__link', so_o?.link, isCurrent(item.link) && so_o?.linkCurrent]}>{item.label}</SoLink></li>
						{/each}
					</ul>
				</nav>
			{/each}
			{#if has(contact) && !oneRow}
				<div class={['footer__column', so_o?.linkGroup]}>
					{#if has(contactHeading)}<h2 data-so-text={so_text?.('contactHeading')} class="footer__heading">{contactHeading}</h2>{/if}
					<ul class="footer__contact">
						{#each contact as item (item.id)}
							<li><SoLink data-so-text={so_text?.('contact.label', item.id)} link={item.link} appearance="plain" aria-current={isCurrent(item.link) ? 'page' : undefined} class={['footer__link', so_o?.link, isCurrent(item.link) && so_o?.linkCurrent]}>{item.label}</SoLink></li>
						{/each}
					</ul>
				</div>
			{/if}
		</div>
		{@render slot_newsletter?.()}
		<p data-so-text={so_text?.('copyright')} class={['footer__copyright', so_o?.copyright]}>{copyright}</p>
		{#if has(legal)}
			<ul class={['footer__legal', so_o?.legal]}>
				{#each legal as item (item.id)}
					<li><SoLink data-so-text={so_text?.('legal.label', item.id)} link={item.link} appearance="plain" aria-current={isCurrent(item.link) ? 'page' : undefined} class={['footer__link', so_o?.link, isCurrent(item.link) && so_o?.linkCurrent]}>{item.label}</SoLink></li>
				{/each}
			</ul>
		{/if}
	</div>
</footer>

<style>

	.footer::before {
		content: '';
		position: absolute;
		inset-block-end: calc(100% - 1px);
		inset-inline-end: 0;
		width: 27%;
		height: 6vw;
		background: inherit;
		clip-path: polygon(66% 0,100% 0,100% 100%,0 100%,0 66%,33% 66%,33% 33%,66% 33%);
	}
	.footer {
		position: relative;
		margin-block-start: 6vw;
		--so-surface-ink: var(--so-color-accent);
		--so-surface-ink-text: var(--so-color-inverse);
		--so-surface-ink-hover: color-mix(in srgb, var(--so-color-accent) 84%, var(--so-color-on-inverse));
		--so-surface-ink-secondary: currentColor;
		--so-surface-ink-secondary-edge: color-mix(in srgb, currentColor 52%, transparent);
		--footer-quiet: color-mix(in srgb, currentColor 78%, transparent);
		--so-link-hover: var(--so-inverse-link-hover, var(--so-color-on-inverse));
		--footer-rule: color-mix(in srgb, currentColor 18%, transparent);
		background-color: var(--so-color-inverse);
		color: var(--so-color-accent);
		font-size: var(--so-text-small-size);
		line-height: 1.5;
	}
	.footer:where(.footer--tone-light) {
		--so-surface-ink: initial;
		--so-surface-ink-text: initial;
		--so-surface-ink-hover: initial;
		--so-surface-ink-secondary: initial;
		--so-surface-ink-secondary-edge: initial;
		--footer-quiet: var(--so-color-muted);
		--so-link-hover: var(--so-color-brand-strong);
		--footer-rule: var(--so-color-border);
		background-color: var(--so-color-surface-alt);
		color: var(--so-color-text);
	}
	.footer__inner {
		max-width: calc(var(--so-container-content) + 2 * var(--so-container-gutter));
		margin-inline: auto;
		padding: clamp(3.5rem, 2.8rem + 3vw, 5rem) var(--so-container-gutter) var(--so-space-lg);
	}
	/* The name takes twice a link group's share, so a group is wide enough for an ordinary email address on one line. */
	.footer__columns {
		display: grid;
		grid-template-columns: minmax(0, 2fr) repeat(auto-fit, minmax(11rem, 1fr));
		gap: var(--so-space-xl) var(--so-grid-gutter);
	}
	.footer__brand { display: flex; flex-direction: column; align-items: flex-start; gap: var(--so-space-sm); padding-inline-end: var(--so-space-lg); }
	/* On a tablet the name takes its own row and the link groups share the whole width under it, each at least wide
	   enough for an ordinary email address, so an address stays whole. */
	@media (min-width: 768px) and (max-width: 1023.98px) {
		.footer__columns { display: flex; flex-wrap: wrap; }
		.footer__brand { flex: 1 1 100%; }
		:where(.footer__columns) > :not(.footer__brand) { flex: 1 1 14rem; min-width: 0; }
	}
	:global(.footer__logo) { display: block; width: auto; max-width: 160px; height: 44px; object-fit: contain; }
	.footer__name { display: flex; align-items: center; gap: 0.4em; margin: 0; font: var(--so-text-wordmark-weight, 830) var(--so-text-wordmark-size, clamp(1.5rem, 2.35vw, 2.5rem))/1.1 var(--so-font-display); letter-spacing: var(--so-text-wordmark-tracking, var(--so-text-display-tracking)); }
	.symbol { width: 1.32em; flex: none; }
	.footer__tagline { margin: 0; max-width: 36ch; font-size: var(--so-text-body-size); }
	:global(.footer__route) { display: inline-flex; align-items: center; gap: var(--so-space-xs); min-height: 44px; color: inherit; font-weight: var(--so-text-button-weight); text-decoration: none; }
	:global(.footer__route) svg { flex: none; }
	.footer__brand:where(:has(:global(.footer__route))) { gap: 0; }
	.footer__social { display: flex; flex-wrap: wrap; gap: var(--so-space-2xs); margin: var(--so-space-xs) 0 0; margin-inline-start: -10px; padding: 0; list-style: none; }
	:global(.footer__social-link) { display: grid; place-items: center; width: 44px; height: 44px; border-radius: var(--so-radius-button); color: inherit; }
	@media (hover: hover) {
		@media (hover: hover) { :global(.footer__social-link:where(:hover)) { background: color-mix(in srgb, currentColor 12%, transparent); } }
	}
	.footer__heading { margin: 0 0 var(--so-space-2xs); font-family: var(--so-font-body); font-size: var(--so-text-small-size); font-weight: var(--so-text-eyebrow-weight); line-height: 1.35; }
	.footer__list, .footer__contact, .footer__legal { margin: 0; padding: 0; list-style: none; }
	:global(.footer__link) { display: inline-flex; align-items: center; min-height: 44px; min-width: 44px; color: var(--footer-quiet); text-decoration: none; overflow-wrap: anywhere; }
	:where(.footer__contact) :global(.footer__link) { color: var(--so-surface-ink, var(--so-color-brand)); }
	:where(.footer__contact li:first-child) :global(.footer__link:where(:not([href^="mailto:"]))) {
		font: var(--so-text-h3-weight) var(--so-text-h3-size)/1.15 var(--so-font-display);
		letter-spacing: var(--so-text-h3-tracking);
	}
	:global(.footer__route), :global(.footer__link) {
		--so-plain-link-line: none;
		transition: color 150ms cubic-bezier(0.2, 0, 0, 1);
	}
	:global(.footer__link:where([aria-current='page'])) { color: inherit; font-weight: var(--so-text-eyebrow-weight); }
	:where(.footer__list--quiet) :global(.footer__link:where([aria-current='page'])) { color: var(--footer-quiet); font-weight: var(--so-text-body-weight); }
	@media (hover: hover) {
		:global(.footer__route:where(a:hover)), :global(.footer__link:where(a:hover)) { color: var(--so-link-hover); }
	}
	/* The small print: one strip under one hairline, the copyright at the start and the policies at the end. */
	.footer__copyright { display: flex; align-items: center; min-height: 44px; margin: var(--so-space-2xl) 0 0; padding-block-start: var(--so-space-sm); border-block-start: 1px solid var(--footer-rule); color: var(--footer-quiet); }
	.footer__legal { display: flex; flex-wrap: wrap; column-gap: var(--so-space-lg); }
	@media (min-width: 768px) {
		.footer__inner { display: grid; grid-template-columns: minmax(0, 1fr) auto; }
		:where(.footer__inner) > :not(.footer__copyright, .footer__legal) { grid-column: 1 / -1; }
		.footer__legal { margin-block-start: var(--so-space-2xl); padding-block-start: var(--so-space-sm); border-block-start: 1px solid var(--footer-rule); justify-content: flex-end; }
	}
	/* One row: the name and every link on a single line, the small print under them. */
	:where(.footer--layout-minimal) .footer__columns { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: var(--so-space-md) var(--so-space-xl); }
	:where(.footer--layout-minimal) .footer__list { display: flex; flex-wrap: wrap; column-gap: var(--so-space-lg); }
	:where(.footer--layout-minimal) .footer__tagline { display: none; }
	:where(.footer--layout-minimal) .footer__name { font-size: var(--so-text-h3-size); }
	:where(.footer--layout-minimal) .footer__inner { padding-block-start: var(--so-space-2xl); }
	@media (max-width: 767.98px) {
		.footer__inner { padding-block: var(--so-space-xl) var(--so-space-sm); }
		.footer__columns { grid-template-columns: repeat(2, minmax(0, 1fr)); row-gap: var(--so-space-lg); }
		.footer__column:where(nav:only-of-type) { grid-column: 1 / -1; }
		:where(nav:only-of-type) .footer__list { display: flex; flex-wrap: wrap; column-gap: var(--so-space-md); }
		.footer__copyright { margin-block-start: var(--so-space-md); padding-block-start: var(--so-space-xs); }
		.footer__heading { margin: 0; }
		.footer__brand { grid-column: 1 / -1; padding: 0; gap: var(--so-space-xs); }
		.footer__brand:where(:has(:global(.footer__route))) { gap: 0; margin-block-end: calc(-1 * var(--so-space-sm)); }
		.footer__column:where(:has(.footer__contact)) { grid-column: 1 / -1; }
		.footer__legal { margin: 0; }
	}

	:where(:global(main:has(> .media--frame-bleed.media--tone-muted:last-child))) + .footer { margin-block-start: 0; }
</style>
