<script>
	/**
	 * The heading introduces the field. Keep the default label for screen readers and show a custom one in full.
	 * Put the count next to the list and mark the matching words in each title and passage.
	 *
	 * It searches through the runtime: the site's pages that are not hidden from site search, indexed each time the site
	 * is generated, or the search service the site's settings name. It runs a search a link sends in the address (?q=),
	 * clears with Escape, starts afresh on another page, and comes back as the visitor left it with Back. Where the
	 * page's scripts never run, it says that searching needs them. The form and its results are no content of the page,
	 * so search services that index the site leave them out (data-search-ignore).
	 */
	import { onDestroy, onMount } from 'svelte';
	import { navigating, page } from '$app/state';
	import { resolve } from '$app/paths';
	import SoLink from '../runtime/Link.svelte';
	import { has } from '../runtime/util.js';
	import { loadPages, searchPages, searchSite, searchWords } from '../runtime/site-search.js';
	import { rememberSearch } from '../runtime/search-history.js';
	import { fill, fillParts, visitorLanguage, visitorText, visitorTextLang } from '../runtime/visitor-text.js';

	let {
		eyebrow = '',
		heading = 'Search this site',
		headingLevel = 'h2',
		lead = 'Find a page by its title, or by words you remember from it.',
		label = '',
		placeholder = '',
		buttonLabel = '',
		clearLabel = '',
		underlineResults = true,
		useDescriptionFallback = false,
		emptyMessage = '',
		noResultsMessage = '',
		browseLabel = '',
		browseLink = null,
		variant_tone = 'default',
		so_text,
		so_o = undefined,
		so_id = undefined,
		so_appear = undefined,
		so_stagger = undefined,
		class: className = ''
	} = $props();

	const uid = $props.id();
	// What the search says on its own, in the language of the page, and the pieces of it in English on a page in another.
	const text = visitorText();
	const textLang = visitorTextLang();
	// The pages in the page's language are what its search finds, while any of them match.
	const language = visitorLanguage();

	let input;
	let query = $state('');
	/** idle, empty (searched for nothing), searching, done or failed. */
	let status = $state('idle');
	/** What the last search found: the words searched for, how many pages matched, and the first of them. */
	let found = $state(null);
	/** The words of the last search sent, while there is one: what Back searches for again if it had not finished. */
	let sent = null;
	// Every search and reset counts up, so a search that finishes after a newer one (or after leaving) is dropped.
	let run = 0;
	// What stops the request of a search still on its way.
	let asking = null;
	// Until the script starts (or where it never runs) the section says that searching needs it.
	let live = $state(false);

	function stopAsking() {
		asking?.abort();
		asking = null;
	}

	function reset() {
		run++;
		stopAsking();
		sent = null;
		status = 'idle';
		found = null;
	}

	// The address names the search sent, so a reload or a copied link runs that one, and none once it is cleared. The
	// entry is replaced, never added to, so Back stays as it was.
	function address(searched) {
		// During Back or Forward, or once a link has put another page's entry in place, the address is not this search's.
		if (navigating.type === 'popstate' || (navigating.type && location.pathname !== page.url.pathname)) return;
		const url = new URL(location.href);
		if (searched) url.searchParams.set('q', searched);
		else url.searchParams.delete('q');
		// The history's own method, keeping the entry's state: done at once, on whatever page or jump the router is on.
		history.replaceState(history.state, '', url);
	}

	// The index includes navigation and form labels, one block per line. Keep a matching passage together
	// instead of joining unrelated blocks. Let the search runtime handle language, punctuation and marking.
	function passage(item, result, words) {
		const description = item.description && item.description.length <= 180 ? [{ text: item.description, mark: false }] : null;
		if (description && result.title.some((part) => part.mark)) return description;
		const lines = (item.text || '').split('\n').filter((line) => line.length >= 36);
		const sentences = Intl.Segmenter && new Intl.Segmenter(item.language || undefined, { granularity: 'sentence' });
		const passages = lines.flatMap((line) => !sentences || line.length <= 180 ? [line] : Array.from(sentences.segment(line), (s) => s.segment.trim()));
		// A title keeps all matching parts intact. The runtime would trim an excerpt around its first match.
		const candidates = passages.filter((text) => text.length <= 180).map((title) => ({ route: item.route, title }));
		const match = searchPages(candidates, words, 1).results[0];
		if (match) return match.title;
		return useDescriptionFallback && description ? description : result.excerpt;
	}

	async function search(words = query.trim()) {
		const mine = ++run;
		stopAsking();
		sent = words;
		// Nothing to search for: no words, or only marks and spaces that search leaves out.
		if (!searchWords(words).length) {
			found = null;
			status = 'empty';
			return;
		}
		status = 'searching';
		const mineAsking = (asking = new AbortController());
		try {
			const answer = await searchSite(words, { signal: mineAsking.signal, language: language() });
			if (mine !== run) return;
			// Service results carry a hash (possibly empty) and their own excerpts. Only local results use the index.
			if (answer.results.length && !('hash' in answer.results[0])) {
				const pages = await loadPages();
				if (mine !== run) return;
				for (const result of answer.results) {
					const item = pages.find((p) => p.route === result.route);
					if (item) result.excerpt = passage(item, result, words);
				}
			}
			found = { words, ...answer };
			status = 'done';
		} catch {
			if (mine === run) status = 'failed';
		} finally {
			if (asking === mineAsking) asking = null;
		}
	}

	function submit(event) {
		event.preventDefault();
		address(query.trim());
		search();
	}

	// Escape clears the search, and the focus stays in the box for the next one.
	function keydown(event) {
		// Escape while an input method is composing belongs to the input method.
		if (event.isComposing || event.key !== 'Escape' || (!query && status === 'idle')) return;
		event.preventDefault();
		query = '';
		reset();
		address('');
	}

	// The clear button empties the box and hands the focus back to it.
	function clear() {
		query = '';
		reset();
		address('');
		input?.focus();
	}

	// A search in the header or footer stays on screen from page to page: each page starts it afresh.
	let searchedOn;
	$effect(() => {
		const path = page.url.pathname;
		if (searchedOn !== undefined && path !== searchedOn) {
			query = '';
			reset();
		}
		searchedOn = path;
	});
	onDestroy(() => {
		run++;
		stopAsking();
	});

	// Back and Forward bring the search back as the visitor left it in that entry (search-history.js keeps it).
	function capture() {
		return { query, sent, status, found: status === 'done' ? $state.snapshot(found) : null };
	}
	function restore(kept) {
		query = typeof kept.query === 'string' ? kept.query : '';
		if (kept.status === 'done' && kept.found) {
			run++;
			stopAsking();
			sent = kept.sent;
			found = kept.found;
			status = 'done';
		} else if (typeof kept.sent === 'string') search(kept.sent);
		else reset();
	}
	onMount(() => rememberSearch(input, { capture, restore }));

	// A search sent before the page's scripts started (or a link to one) arrives in the address as ?q=: run it now.
	onMount(() => {
		live = true;
		const words = new URLSearchParams(location.search).get('q');
		if (!words || !words.trim()) return;
		query = words;
		search();
	});

	// What the status line says while there is no outcome to give: nothing typed, a search on its way, or one that failed.
	const message = $derived(status === 'empty' ? emptyMessage || text().searchEmpty : status === 'searching' ? text().searchSearching : status === 'failed' ? text().searchFailed : '');
	const shown = $derived(found ? found.results.length : 0);
	// How many pages matched, in pieces: the words searched for are set apart, keeping their own direction.
	const outcome = $derived(
		found ? fillParts(found.total === 0 ? text().searchNone : found.total === 1 ? text().searchOne : found.total > shown ? text().searchLimited : text().searchMany, { count: found.total, query: found.words, shown }) : []
	);
</script>

<section
	class={['site-search', 'so-section', `site-search--tone-${variant_tone}`, so_o?.root, className]}
	id={so_id} data-appear={so_appear} data-appear-stagger={so_stagger}
>
	<div class={['site-search__inner', so_o?.container]}>
		{#if has(eyebrow)}<p data-so-text={so_text?.('eyebrow')} class={['site-search__eyebrow', so_o?.eyebrow]}>{eyebrow}</p>{/if}
		<!-- The heading's level is the placement's choice; a literal tag for each, as the assistant's code check requires. -->
		{#if has(heading)}
			{#if headingLevel === 'h1'}<h1 data-so-text={so_text?.('heading')} id={uid + '-heading'} class={['site-search__heading', so_o?.heading]}>{heading}</h1>
			{:else if headingLevel === 'h3'}<h3 data-so-text={so_text?.('heading')} id={uid + '-heading'} class={['site-search__heading', so_o?.heading]}>{heading}</h3>
			{:else if headingLevel === 'h4'}<h4 data-so-text={so_text?.('heading')} id={uid + '-heading'} class={['site-search__heading', so_o?.heading]}>{heading}</h4>
			{:else if headingLevel === 'h5'}<h5 data-so-text={so_text?.('heading')} id={uid + '-heading'} class={['site-search__heading', so_o?.heading]}>{heading}</h5>
			{:else if headingLevel === 'h6'}<h6 data-so-text={so_text?.('heading')} id={uid + '-heading'} class={['site-search__heading', so_o?.heading]}>{heading}</h6>
			{:else}<h2 data-so-text={so_text?.('heading')} id={uid + '-heading'} class={['site-search__heading', so_o?.heading]}>{heading}</h2>
			{/if}
		{/if}
		{#if has(lead)}<p data-so-text={so_text?.('lead')} class={['site-search__lead', so_o?.lead]}>{lead}</p>{/if}
		<!-- Shown where the page's scripts never run, and gone once they start, so it never prints from a working page. -->
		{#if !live}
			<p class={['site-search__unavailable', 'so-state-off']} data-search-ignore lang={textLang('searchUnavailable')}>{text().searchUnavailable}</p>
		{/if}
		<form
			class="site-search__form"
			role="search"
			aria-labelledby={has(heading) ? uid + '-heading' : undefined}
			aria-label={has(heading) ? undefined : text().searchLandmark}
			data-search-ignore
			onsubmit={submit}
		>
			<label class={[has(heading) && !has(label) ? 'so-visually-hidden' : 'site-search__label', so_o?.label]} for={uid + '-q'}>{label || text().searchLabel}</label>
			<div class={['site-search__field', so_o?.field]}>
				<input
					bind:this={input}
					id={uid + '-q'}
					class={['site-search__input', so_o?.query]}
					type="search"
					name="q"
					autocomplete="off"
					enterkeyhint="search"
					spellcheck="false"
					placeholder={placeholder || undefined}
					aria-describedby={uid + '-status'}
					bind:value={query}
					onkeydown={keydown}
				/>
				<!-- Only while there is something to clear; Escape does the same from the keyboard. -->
				{#if query}
					<button class="site-search__clear" type="button" onclick={clear} aria-label={String(clearLabel ?? '').trim() || text().searchClear}>
						<svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 4l12 12M16 4L4 16"/></svg>
					</button>
				{/if}
				<button class={['so-btn', 'so-btn--primary', 'site-search__button', so_o?.submit]} type="submit">{buttonLabel || text().searchButton}</button>
			</div>
		</form>
		<!-- Stays in the page while it is empty, so screen readers announce what it says next. -->
		<p class="site-search__status" id={uid + '-status'} role="status" data-search-ignore>{message}{#if status === 'done' && found}{#each outcome as part}{#if part.name === 'query'}<bdi>{part.text}</bdi>{:else}{part.text}{/if}{/each}{#if found.total === 0}{' '}{noResultsMessage || text().searchAdvice}{/if}{/if}</p>
		{#if status === 'done' && found?.total === 0 && has(browseLabel) && has(browseLink)}
			<SoLink link={browseLink} appearance="text" data-so-text={so_text?.('browseLabel')}>{browseLabel}</SoLink>
		{/if}
		{#if status === 'done' && found && shown}
			<ol class={['site-search__results', so_o?.results]} aria-label={fill(text().searchResults, { query: found.words })} data-search-ignore>
				{#each found.results as result (result.route)}
					<li class={['site-search__result', so_o?.result]}>
						<!-- A result found by a search service can open its page at the words found, which takes a fresh load. -->
						<a class={['site-search__link', underlineResults && 'site-search__link--underline']} href={resolve(result.route) + (result.hash || '')} data-sveltekit-reload={result.reload ? '' : undefined}>
							<span lang={result.lang} dir={result.dir}>{#each result.title as part}{#if part.mark}<mark>{part.text}</mark>{:else}{part.text}{/if}{/each}</span>
						</a>
						{#if result.excerpt.length}
							<p class={['site-search__excerpt', so_o?.excerpt]} lang={result.lang} dir={result.dir}>
								{#each result.excerpt as part}{#if part.mark}<mark>{part.text}</mark>{:else}{part.text}{/if}{/each}
							</p>
						{/if}
					</li>
				{/each}
			</ol>
		{/if}
	</div>
</section>

<style>
	.site-search {
		--search-rule: var(--so-color-border);
		--search-mark: color-mix(in srgb, var(--so-color-accent) 35%, transparent);
		padding-block: var(--so-space-section);
		background-color: var(--so-color-background);
		color: var(--so-color-text);
	}
	.site-search:where(.site-search--tone-muted) { background-color: var(--so-color-surface-alt); }
	.site-search:where(.site-search--tone-inverse) {
		--search-rule: color-mix(in srgb, var(--so-color-on-inverse) 20%, transparent);
		background-color: var(--so-color-inverse);
		color: var(--so-color-on-inverse);
	}

	.site-search__inner {
		max-width: calc(45rem + 2 * var(--so-container-gutter));
		margin-inline: auto;
		padding-inline: var(--so-container-gutter);
	}
	.site-search__eyebrow {
		margin: 0 0 var(--so-space-xs);
		color: var(--so-surface-ink, var(--so-color-brand));
		font-size: var(--so-text-eyebrow-size);
		font-weight: var(--so-text-eyebrow-weight);
		line-height: var(--so-text-eyebrow-line-height);
		letter-spacing: var(--so-text-eyebrow-tracking);
		text-transform: var(--so-text-eyebrow-transform);
	}
	.site-search__heading {
		margin: 0;
		font-family: var(--so-text-h2-family);
		font-size: var(--so-text-h2-size);
		font-weight: var(--so-text-h2-weight);
		line-height: var(--so-text-h2-line-height);
		letter-spacing: var(--so-text-h2-tracking);
		text-wrap: balance;
		overflow-wrap: break-word;
	}
	.site-search__lead {
		margin: var(--so-space-sm) 0 0;
		font-family: var(--so-text-lead-family);
		font-size: var(--so-text-lead-size);
		line-height: var(--so-text-lead-line-height);
		letter-spacing: var(--so-text-lead-tracking);
		text-wrap: pretty;
	}
	.site-search__unavailable { margin: var(--so-space-lg) 0 0; font-size: var(--so-text-small-size); line-height: var(--so-text-small-line-height); }

	.site-search__form { margin-block-start: var(--so-space-lg); }
	.site-search__form:where(:first-child) { margin-block-start: 0; }
	.site-search__label {
		display: block;
		margin-block-end: var(--so-space-xs);
		font-size: var(--so-text-eyebrow-size);
		font-weight: var(--so-text-eyebrow-weight);
		line-height: var(--so-text-eyebrow-line-height);
		letter-spacing: var(--so-text-eyebrow-tracking);
	}

	/* The box and its button: one object, one edge, 4 px corners. */
	.site-search__field {
		display: flex;
		align-items: stretch;
		min-height: 3.375rem;
		overflow: hidden;
		border: 1px solid color-mix(in srgb, var(--so-color-text) 55%, transparent);
		border-radius: var(--so-radius-md);
		background: var(--so-color-background);
		color: var(--so-color-text);
	}
	.site-search__field:where(:focus-within) { outline: 2px solid var(--so-color-focus); outline-offset: 2px; }
	/* On charcoal the box's fill may be as dark as the ground (a dark look): its edge is the light ink at 55%. */
	:where(.site-search--tone-inverse) .site-search__field { border-color: color-mix(in srgb, var(--so-color-on-inverse) 55%, transparent); }
	:where(.site-search--tone-inverse) .site-search__field:where(:focus-within) { outline-color: var(--so-color-accent); }
	.site-search__input {
		flex: 1;
		min-width: 0;
		margin: 0;
		padding-block: 0;
		padding-inline: var(--so-space-md) var(--so-space-sm);
		border: 0;
		border-radius: 0;
		background: transparent;
		color: inherit;
		font: inherit;
		appearance: none;
	}
	.site-search__input:where(:focus-visible) { outline: none; }
	.site-search__input::placeholder { color: var(--so-color-muted); opacity: 1; }
	.site-search__input::-webkit-search-cancel-button { appearance: none; }
	.site-search__clear {
		display: grid;
		place-items: center;
		flex: 0 0 44px;
		padding: 0;
		border: 0;
		background: none;
		color: inherit;
		cursor: pointer;
	}
	@media (hover: hover) { .site-search__clear:where(:hover) svg { stroke-width: 2.5; } }
	.site-search__clear:where(:focus-visible) { outline-color: currentColor; outline-offset: -4px; }
	.site-search__button { flex: none; max-width: 45%; min-height: 0; margin: 0; border-radius: 0; white-space: normal; text-align: center; }
	/* The ring inside the button is drawn in its own text colour, which stands out from its fill. */
	.site-search__button:where(:focus-visible) { outline-color: currentColor; outline-offset: -4px; }

	.site-search__status {
		margin: var(--so-space-xl) 0 0;
		font-size: inherit;
		line-height: 1.5;
		overflow-wrap: anywhere;
	}
	.site-search__status bdi { font-weight: 650; }
	.site-search__status:where(:empty) { margin: 0; }
	.site-search__status:has(+ :global(a)) { margin-block-end: var(--so-space-sm); }
	/* The pages found: a ruled list, each title a link and a passage under it. */
	.site-search__results { margin: var(--so-space-sm) 0 0; padding: 0; list-style: none; border-block-start: 1px solid var(--search-rule); }
	.site-search__result { padding-block: var(--so-space-lg); border-block-end: 1px solid var(--search-rule); }
	.site-search__link {
		color: var(--so-surface-ink, var(--so-color-brand));
		font-family: var(--so-text-h3-family);
		font-size: var(--so-text-h3-size);
		font-weight: var(--so-text-h3-weight);
		line-height: var(--so-text-h3-line-height);
		letter-spacing: var(--so-text-h3-tracking);
		text-decoration: none;
	}
	@media (hover: hover) {
		.site-search__link--underline:where(:hover) { text-decoration: underline 2px; text-underline-offset: 0.18em; }
		.site-search__link:where(:hover:not(.site-search__link--underline)) {
			color: var(--so-surface-ink-hover, var(--so-color-directory-hover, var(--so-color-brand-strong)));
		}
	}
	.site-search__excerpt { margin: var(--so-space-xs) 0 0; color: var(--so-color-muted); text-wrap: pretty; }
	:where(.site-search--tone-inverse) .site-search__excerpt { color: color-mix(in srgb, currentColor 80%, transparent); }
	.site-search__result :global(mark) { padding: 0; background: var(--search-mark); color: inherit; }
</style>
