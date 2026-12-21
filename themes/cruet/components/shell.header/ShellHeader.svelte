<script>
	/**
	 * Header, Cruet's culinary masthead: an optional notice with its link, then the brand (the logo, the site name in the
	 * display face, or both) leading home at the start, the navigation (the site's links, each link marked to show under
	 * the one above in the submenu of the nearest top-level link, and one rust action), an optional link to the site's
	 * search page, an optional phone link and, below desktop, the menu button that opens the navigation as a list of menu rows. The button is
	 * three rules with its name for screen readers (the site's Menu wording): on a food site the word Menu is the food's
	 * page, so a worded button would read as a way to the dishes. Between a phone's width and desktop the action also
	 * stands in the bar beside the button, so the sticky header keeps it one tap away. The masthead rule
	 * (a heavy ink line over a hairline) runs beneath the whole header.
	 *
	 * It keeps the behaviour Studio and the theme rely on. The phone menu is a native disclosure (.so-header__menu)
	 * whose open attribute is its only state, and choosing a link, Escape, or a press or focus outside the header closes
	 * it. From desktop width the navigation shows in the row and the disclosure is hidden; below it the disclosure shows and
	 * the navigation is hidden while it is closed.
	 * Each submenu opens from the button beside its link, as the disclosure navigation pattern does, and lies open (its
	 * button hidden) until the script starts. The current page's link is marked, Cmd+K or Ctrl+K follows the search
	 * link, and a header that stays at the top publishes how far down it reaches (--so-header-offset), so links to a
	 * section land below it; Stick to top is the so-header--sticky class, which the theme positions. The so-header
	 * classes are hooks: Studio's header script, the Light/Dark switch and Cart button it puts before the menu
	 * button in .so-header__inner, and the theme's print and scroll rules read them.
	 */
	import { onMount, tick, untrack } from 'svelte';
	import { afterNavigate, beforeNavigate } from '$app/navigation';
	import { page } from '$app/state';
	import { resolve } from '$app/paths';
	import { has } from '../runtime/util.js';
	import SoIcon from '../runtime/Icon.svelte';
	import SoImage from '../runtime/Image.svelte';
	import SoLink from '../runtime/Link.svelte';
	import { searchSite, searchWords } from '../runtime/site-search.js';
	import { fill, fillParts, visitorHome, visitorLanguage, visitorSearch, visitorText, visitorTextLang } from '../runtime/visitor-text.js';

	let {
		siteName = 'Juniper Table',
		logo = { src: null, alt: '' },
		showSiteName = true,
		logoSize = 'medium',
		links = [],
		ctaLabel = '',
		ctaLink = null,
		ctaStyle = 'primary',
		phoneLabel = '',
		phoneLink = null,
		showSearch = false,
		searchLayout = 'page',
		searchSide = 'right',
		searchTop = 'below',
		notice = '',
		noticeLabel = '',
		noticeLink = null,
		// A reminder for the author (Project health reads it); the header shows the notice until it is cleared.
		noticeEndDate: _noticeEndDate = '',
		surface = 'background',
		arrangement = 'start',
		sticky = true,
		so_text,
		so_o = undefined,
		so_id = undefined,
		class: className = ''
	} = $props();

	// The header's own words, in the language of the page, and the pieces of them in English on a page in another.
	const text = visitorText();
	const textLang = visitorTextLang();
	// Home and the search page in the language of the page, while they have a version in it.
	const home = visitorHome();
	const searchPage = visitorSearch();
	// The navigation's name, by an ID of its own that no author's anchor can take.
	const uid = $props.id();
	const navNameId = `so-nav-name:${uid}`;

	let header = $state();
	let menu = $state();
	let toggle = $state();
	let nav = $state();
	let searchLink = $state();
	// The item ID of the link whose submenu is open; one at a time.
	let openSub = $state(null);
	// Until the script starts (or where it never runs) no submenu is hidden.
	let live = $state(false);

	// A link marked to show under the link above joins the submenu of the nearest top-level link before it; one with
	// none before it stays at the top level.
	const groups = $derived.by(() => {
		const out = [];
		let parent;
		for (const item of Array.isArray(links) ? links : []) {
			// A cleared group heading must not move its links into the previous submenu.
			if (!item?.sub) parent = undefined;
			if (!has(item?.label)) continue;
			if (item.sub && parent) parent.children.push(item);
			else {
				const group = { item, children: [] };
				out.push(group);
				if (!item.sub) parent = group;
			}
		}
		return out;
	});

	// Route IDs ("/about") do not depend on the base path the site is published under.
	const current = $derived(page.route.id);
	const route = (href) => (href.length > 1 && href.endsWith('/') ? href.slice(0, -1) : href);
	const isCurrent = (link) => !!link?.href?.startsWith('/') && !link.href.includes('#') && route(link.href) === current;

	// The visible name, when there is one to show. Beside it the logo is decorative, so the brand is announced once; a
	// logo shown alone names the link by its own alternative text.
	const name = $derived(typeof siteName === 'string' ? siteName.trim() : '');
	const nameShown = $derived(!!name && (showSiteName || !logo?.src));
	const logoAlt = $derived(logo?.src && !logo.decorative && typeof logo.alt === 'string' ? logo.alt.trim() : '');

	// The notice's words show it, so clearing them removes it; its link follows once it has a label and somewhere to go.
	const noticeText = $derived(typeof notice === 'string' ? notice.trim() : '');
	const noticeLinked = $derived(!!noticeText && has(noticeLabel) && !!noticeLink?.href);
	const ctaShown = $derived(has(ctaLabel) && !!ctaLink?.href);
	const phoneShown = $derived(has(phoneLabel) && !!phoneLink?.href);
	// On the action's own page it is marked as the current page and drawn outlined, so it does not ask to go where the
	// visitor already is.
	const ctaCurrent = $derived(ctaShown && isCurrent(ctaLink));
	// Only a header with links or an action has a menu: a button that opens nothing is left out.
	const hasMenu = $derived(groups.length > 0 || ctaShown);

	/**
	 * From desktop width the brand, the links and the action share one row while it holds them on one line, and fold
	 * into the menu button (the compact header) when it cannot, so a long name or a long list never squeezes the name
	 * into a column of single words. Until the script has measured the row, and wherever it never runs, an estimate
	 * from their words decides; once it runs, the row is measured whenever its width or contents change (measureFit).
	 */
	const crowded = $derived.by(() => {
		const words = (value) => (typeof value === 'string' ? value.trim().length : 0);
		let width = (nameShown ? words(name) * 13 : 0) + (logo?.src ? 200 : 0);
		if (groups.length) width += 24 + groups.reduce((sum, { item, children }) => sum + words(item?.label) * 9 + 16 + (children.length ? 36 : 0), 0) + (groups.length - 1) * 8;
		if (ctaShown) width += 32 + words(ctaLabel) * 8.8 + 44;
		if (searchRoute) width += 56;
		if (phoneShown) width += 56 + Math.min(words(phoneLabel) * 8, 160);
		// About what the row holds at a narrow desktop width, a little generous so an ordinary row does not flip on load.
		return width > 1080;
	});
	// What the row measured as, once the script has measured it: null until then.
	let fits = $state(null);
	const compact = $derived(hasMenu && (fits === null ? crowded : !fits));

	/**
	 * Measures whether the row holds the brand, the links and the action on one line at the width it has: for a moment
	 * within one task (nothing is painted) the row is laid out as wide as its contents, outside the compact header. Below
	 * desktop the menu button always shows, by the width query, so nothing is measured there.
	 */
	function measureFit(el) {
		const row = el.querySelector(':scope > .so-header__inner');
		const win = el.ownerDocument.defaultView;
		if (!row || !hasMenu || win.matchMedia('(max-width: 1023.98px)').matches) return;
		const available = row.getBoundingClientRect().width;
		const wasCompact = el.classList.contains('so-header--compact');
		el.classList.remove('so-header--compact');
		el.classList.add('so-header--measure');
		// A maximum width set on the row holds the space it has, never the space its contents ask for.
		row.style.setProperty('max-width', 'none', 'important');
		const needed = row.getBoundingClientRect().width;
		row.style.removeProperty('max-width');
		el.classList.remove('so-header--measure');
		if (wasCompact) el.classList.add('so-header--compact');
		// A few pixels to spare, so a row that only just holds never wraps the name.
		const next = needed <= available - 8;
		// A change that would hide the control with focus waits until focus moves on or the menu closes.
		const active = el.ownerDocument.activeElement;
		if (next !== !compact && (compact ? menu?.open || active === toggle : !!active && !!nav?.contains(active))) return;
		if (fits !== next) fits = next;
	}

	// Measured as the script starts, then (a frame later) whenever the row or the brand changes size, the row's contents
	// change, the fonts load, the window resizes, or the menu or focus moves on.
	$effect(() => {
		const el = header;
		if (!el) return;
		const row = el.querySelector(':scope > .so-header__inner');
		if (!row) return;
		const doc = el.ownerDocument;
		const win = doc.defaultView;
		let frame = 0;
		const later = () => {
			win.cancelAnimationFrame(frame);
			frame = win.requestAnimationFrame(() => measureFit(el));
		};
		untrack(() => measureFit(el));
		const resized = new ResizeObserver(later);
		resized.observe(row);
		const brand = row.querySelector('.so-header__brand');
		if (brand) resized.observe(brand);
		const changed = new MutationObserver(later);
		changed.observe(row, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['src', 'hidden'] });
		doc.fonts?.addEventListener?.('loadingdone', later);
		menu?.addEventListener('toggle', later);
		el.addEventListener('focusout', later);
		win.addEventListener('resize', later);
		return () => {
			menu?.removeEventListener('toggle', later);
			el.removeEventListener('focusout', later);
			win.removeEventListener('resize', later);
			resized.disconnect();
			changed.disconnect();
			doc.fonts?.removeEventListener?.('loadingdone', later);
			win.cancelAnimationFrame(frame);
		};
	});

	// The row taking over from the compact header at desktop width closes a menu left open, which it no longer shows.
	$effect(() => {
		if (compact) return;
		untrack(() => {
			const win = header?.ownerDocument.defaultView;
			if (win && !win.matchMedia('(max-width: 1023.98px)').matches) closeMenu();
		});
	});

	// The search link shows only while the site has a search page to lead to, and is marked as the current page there.
	const searchRoute = $derived(showSearch === true ? searchPage() : null);
	const onSearchPage = $derived(!!searchRoute && route(searchRoute) === current);

	function closeMenu() {
		if (menu?.open) menu.open = false;
	}

	/** Choosing a link closes the menus, including a link to the current page or an anchor on it. */
	function chose() {
		closeMenu();
		openSub = null;
	}

	// Opening or closing the phone menu folds any open submenu away, unless focus is already inside the navigation.
	function onMenuToggle() {
		if (!menu?.open || !nav?.contains(nav.ownerDocument.activeElement)) openSub = null;
	}

	// Arriving on another page closes any open submenu.
	$effect(() => {
		void current;
		openSub = null;
	});

	/** The element ID of the submenu under the link with this item ID: by its place in the menu, unique and safe. */
	const subId = (id) => `so-sub:${groups.findIndex((g) => g.item.id === id)}`;
	const subToggle = (id) => header?.querySelector(`[aria-controls="${subId(id)}"]`);
	/** The links in a submenu that go somewhere, in their order. */
	const subLinks = (id) => [...(header?.querySelectorAll(`[id="${subId(id)}"] a[href]`) ?? [])];

	/** Down Arrow on a submenu's button opens it and moves to its first link. */
	async function onSubToggleKeydown(event, id) {
		if (event.key !== 'ArrowDown') return;
		event.preventDefault();
		openSub = id;
		await tick();
		subLinks(id)[0]?.focus();
	}

	// Focus moving outside a submenu's link and list closes it. Focus going nowhere is left to the press.
	function onGroupFocusout(event, id) {
		if (openSub === id && event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) openSub = null;
	}

	// Up and Down Arrow, Home and End move through an open submenu's links. Escape closes an open submenu first, back to
	// its button, and then the phone menu, back to its button. Focus goes back only from inside the header (or from
	// nowhere), never from the page. A key something else has used (a submenu's button opening it, a search box clearing)
	// is left alone.
	function onKeydown(event) {
		if (event.defaultPrevented || searchKey(event)) return;
		const active = header?.ownerDocument.activeElement;
		if (openSub !== null && ['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) {
			const items = subLinks(openSub);
			const at = items.indexOf(active);
			if (at === -1) return;
			event.preventDefault();
			const next = event.key === 'Home' ? 0 : event.key === 'End' ? items.length - 1 : Math.min(Math.max(at + (event.key === 'ArrowDown' ? 1 : -1), 0), items.length - 1);
			items[next]?.focus();
			return;
		}
		if (event.key !== 'Escape') return;
		const inside = !active || active === header?.ownerDocument.body || !!header?.contains(active);
		if (openSub !== null) {
			const id = openSub;
			openSub = null;
			if (inside) subToggle(id)?.focus();
		} else if (menu?.open) {
			closeMenu();
			if (inside) toggle?.focus();
		}
	}

	/** Whether an element is shown: laid out and not hidden by its styles. */
	const shown = (el) => (typeof el.checkVisibility === 'function' ? el.checkVisibility({ visibilityProperty: true }) : el.getClientRects().length > 0);

	/**
	 * Cmd+K or Ctrl+K takes the visitor to search from anywhere on the page but a field or an open dialog: to the search
	 * page, or on that page to its search box. A key the page has already used, or one held down, is left alone. Says
	 * whether it took the key.
	 */
	function searchKey(event) {
		const link = searchLink;
		if (!link?.isConnected || event.defaultPrevented || event.repeat || event.isComposing || event.altKey || event.shiftKey) return false;
		if (!(event.key === 'k' || event.key === 'K') || event.ctrlKey === event.metaKey) return false;
		const typing = event.composedPath().some((el) => el instanceof Element && el.matches('input, textarea, select, [contenteditable]:not([contenteditable="false"]), [role="textbox"], [role="combobox"], [role="searchbox"]'));
		const doc = link.ownerDocument;
		if (typing || !shown(link) || [...doc.querySelectorAll('dialog[open], [aria-modal="true"]')].some(shown)) return false;
		const box = onSearchPage ? [...doc.querySelectorAll('input[type="search"]')].find((el) => !el.matches(':disabled') && !el.closest('[inert]') && shown(el)) : null;
		event.preventDefault();
		if (box) box.focus();
		else link.click();
		return true;
	}

	// A press outside the open submenu's link and list closes it; one outside the header closes the phone menu.
	function onPointerdown(event) {
		if (openSub !== null && !subToggle(openSub)?.closest('li')?.contains(event.target)) openSub = null;
		if (menu?.open && header && !header.contains(event.target)) closeMenu();
	}

	// Focus that leaves the header closes the phone menu; moving between its button and its links keeps it open.
	function onFocusin(event) {
		if (menu?.open && header && !header.contains(event.target)) closeMenu();
	}

	/**
	 * Publishes how far down the window the header reaches while it stays at the top (0 when it scrolls away, is
	 * hidden or stays at the bottom) as --so-header-offset on the page root, which the theme's scroll margins add to.
	 * It reads the position the theme's styles (or a placement's own) give the header: a sticky header stays in view
	 * at its top inset, a fixed one where it is. First it measures the notice as --so-header-notice on the header, so
	 * a sticky header can be pinned that far above the window's top edge and let the notice scroll away.
	 */
	function publishOffset(el) {
		const notice = el.querySelector('.so-header__notice');
		const noticeHeight = notice ? notice.getBoundingClientRect().bottom - el.getBoundingClientRect().top + 'px' : '';
		if (el.style.getPropertyValue('--so-header-notice') !== noticeHeight) {
			if (noticeHeight) el.style.setProperty('--so-header-notice', noticeHeight);
			else el.style.removeProperty('--so-header-notice');
		}
		const win = el.ownerDocument.defaultView;
		const style = getComputedStyle(el);
		const box = el.getBoundingClientRect();
		const top = parseFloat(style.top);
		const pinned = style.position === 'sticky' && Number.isFinite(top) ? top : style.position === 'fixed' ? box.top : NaN;
		const bottom = pinned + box.height;
		const reach = box.height > 0 && pinned < win.innerHeight - bottom ? Math.max(bottom, 0) : 0;
		const value = Math.ceil(reach) + 'px';
		const root = el.ownerDocument.documentElement;
		if (root.style.getPropertyValue('--so-header-offset') !== value) root.style.setProperty('--so-header-offset', value);
	}

	// Measured again whenever the header changes size (the links wrap, the fonts load) or the window does, and when the
	// sticky setting changes its position without its size.
	$effect(() => {
		const el = header;
		if (!el) return;
		void sticky;
		const win = el.ownerDocument.defaultView;
		const update = () => publishOffset(el);
		// Chromium can resolve window units against the old size for a frame after the resize event.
		let frame = 0;
		const resized = () => {
			win.cancelAnimationFrame(frame);
			frame = win.requestAnimationFrame(() => {
				update();
				frame = win.requestAnimationFrame(update);
			});
		};
		update();
		const observer = new ResizeObserver(update);
		observer.observe(el, { box: 'border-box' });
		win.addEventListener('resize', resized);
		return () => {
			observer.disconnect();
			win.removeEventListener('resize', resized);
			win.cancelAnimationFrame(frame);
			el.ownerDocument.documentElement.style.removeProperty('--so-header-offset');
			el.style.removeProperty('--so-header-notice');
		};
	});

	/**
	 * A visitor who opens a link to a section is scrolled there by the browser before the offset is published, so the
	 * header can cover it. Once that scroll has come to rest, and again once the fonts have loaded, this reveals the
	 * section if the header covers it, until the visitor moves on. Returns a function that stops it.
	 */
	function revealBookmark(el) {
		const doc = el.ownerDocument;
		const win = doc.defaultView;
		const hash = win.location.hash;
		let done = false;
		let frame = 0;
		const moves = ['pointerdown', 'wheel', 'touchstart', 'keydown'];
		const stop = () => {
			done = true;
			win.cancelAnimationFrame(frame);
			for (const type of moves) win.removeEventListener(type, stop, { capture: true });
		};
		for (const type of moves) win.addEventListener(type, stop, { capture: true, passive: true });
		const reveal = () => {
			if (done || win.location.hash !== hash) return;
			let target;
			try {
				target = doc.getElementById(decodeURIComponent(hash.slice(1)));
			} catch {
				return;
			}
			if (!target || el.contains(target)) return;
			publishOffset(el);
			const box = target.getBoundingClientRect();
			const cover = el.getBoundingClientRect();
			if (box.top < cover.bottom - 0.5 && box.bottom > Math.max(cover.top, 0)) target.scrollIntoView({ block: 'start', inline: 'nearest', behavior: 'instant' });
		};
		// At rest once the page has not moved for three frames, or after two seconds of movement.
		const settle = () => {
			let last = NaN;
			let still = 0;
			let frames = 0;
			const step = () => {
				if (done) return;
				still = win.scrollY === last ? still + 1 : 0;
				last = win.scrollY;
				if (still >= 3 || ++frames >= 120) reveal();
				else frame = win.requestAnimationFrame(step);
			};
			win.cancelAnimationFrame(frame);
			frame = win.requestAnimationFrame(step);
		};
		settle();
		doc.fonts?.ready.then(() => {
			if (!done) settle();
		});
		return stop;
	}

	// Arriving on another page closes the phone menu; the page the visit starts on keeps it as the visitor left it. Only
	// a fresh visit to a link with an anchor is revealed: a reload or a history visit keeps the position it restores.
	let stopReveal;
	afterNavigate(({ type }) => {
		if (type !== 'enter') closeMenu();
		stopReveal?.();
		stopReveal = undefined;
		const win = header?.ownerDocument.defaultView;
		if (type !== 'enter' || !win || win.location.hash.length < 2) return;
		if (win.performance.getEntriesByType?.('navigation')[0]?.type !== 'navigate' || win.history.scrollRestoration === 'manual') return;
		stopReveal = revealBookmark(header);
	});
	beforeNavigate(() => {
		stopReveal?.();
		stopReveal = undefined;
	});

	onMount(() => {
		const doc = header?.ownerDocument;
		const active = doc?.activeElement;
		// A phone menu opened before the script started, which focus has since left for the page, closes.
		if (active && active !== doc.body && !header.contains(active)) closeMenu();
		// A submenu that focus or the pointer is in stays open as the script starts hiding the others.
		const held = active?.closest('.so-header__sub') ?? header?.querySelector('.so-header__sub:hover');
		if (held) openSub = groups[+held.id.slice(7)]?.item.id ?? null;
		live = true;
		return () => stopReveal?.();
	});

	/**
	 * Search over the page the visitor is on (Search layout), in place of a visit to the search page: the site's own
	 * search in a dialog, its first matches under the box in the search page's order. Closing it leaves the visitor on
	 * the line they were reading. The search link stays a link to the search page: that is where it leads without
	 * scripts, in a new tab, and on the search page itself.
	 */
	const FINDER_SHOWN = 5;
	const language = visitorLanguage();
	// The panel is in the page's language, also where the header around it is shared and in the site's.
	const finderLang = visitorTextLang(() => undefined);
	const searchOver = $derived(!!searchRoute && !onSearchPage && ['quick', 'side', 'top'].includes(searchLayout));
	let finder = $state();
	let finderInput = $state();
	let finderQuery = $state('');
	/** idle (nothing to look for yet), searching, done or failed. */
	let finderStatus = $state('idle');
	/** What the last search found: its words, how many pages matched, and the first of them. */
	let finderFound = $state(null);
	const finderReady = $derived(searchWords(finderQuery).length > 0);
	const finderAll = $derived(searchRoute ? `${resolve(searchRoute)}?${new URLSearchParams({ q: finderQuery.trim() })}` : undefined);
	// What the panel says, by the name of its wording.
	const finderSays = $derived.by(() => {
		if (finderStatus === 'searching') return 'searchSearching';
		if (finderStatus === 'failed') return 'searchFailed';
		if (!finderFound) return 'searchEmpty';
		if (finderFound.total === 0) return 'searchNone';
		if (finderFound.total === 1) return 'searchOne';
		return finderFound.total > finderFound.results.length ? 'searchLimited' : 'searchMany';
	});
	// Studio words "View all results" in no other language yet: there the link says which pages it leads to.
	const finderEnglish = $derived(/^en\b/i.test(language()) || !!finderLang('searchResults'));
	/** What closing the open search puts back; null while it is closed. */
	let finderClosing = null;
	let finderTimer;
	// The search on its way. A later one, or closing, takes its place, so its answer is dropped.
	let finderAsking = null;

	function dropFinderSearch() {
		clearTimeout(finderTimer);
		finderAsking?.abort();
		finderAsking = null;
	}

	/** Searches for the words in the box, a moment after the last key. What was found before stays until then. */
	function searchFinder(wait = 160) {
		dropFinderSearch();
		const words = finderQuery.trim();
		if (!finderReady) {
			finderFound = null;
			finderStatus = 'idle';
			return;
		}
		const asking = (finderAsking = new AbortController());
		finderTimer = setTimeout(async () => {
			finderStatus = 'searching';
			try {
				// Asked just as the search page asks, so the first matches here are the first ones there.
				const answer = await searchSite(words, { signal: asking.signal, language: language() });
				if (asking !== finderAsking) return;
				finderFound = { words, total: answer.total, results: answer.results.slice(0, FINDER_SHOWN) };
				finderStatus = 'done';
			} catch {
				if (asking !== finderAsking) return;
				finderFound = null;
				finderStatus = 'failed';
			}
		}, wait);
	}

	/**
	 * Measures where the open search sits, for its styles to read: from the header as it stands now (wrapped, folded,
	 * stuck to the top or scrolled away), within the part of the window an on-screen keyboard leaves in view.
	 */
	function placeFinder() {
		if (!finder || !header) return;
		const win = header.ownerDocument.defaultView;
		const wide = header.ownerDocument.documentElement.clientWidth;
		// The window less the keyboard. A visitor who has zoomed in moves around the panel as around the page, so it keeps
		// the size it has unzoomed.
		const view = win.visualViewport;
		const tall = view ? view.height * view.scale : win.innerHeight;
		const from = view?.scale === 1 ? Math.max(view.offsetTop, 0) : 0;
		const rtl = getComputedStyle(finder).direction === 'rtl';
		const at = { top: from, start: 0, end: 0, edge: 0, row: 0 };
		if (searchLayout === 'quick') at.top += Math.max(16, (tall - 640) / 2);
		if (searchLayout === 'top') {
			const box = header.getBoundingClientRect();
			at.top = box.bottom;
			at.edge = Math.max(box.bottom, 0);
			if (searchTop === 'cover') {
				const row = header.querySelector('.so-header__inner').getBoundingClientRect();
				// The logo and the name themselves: their link can reach past them.
				const shownBrand = header.ownerDocument.createRange();
				shownBrand.selectNodeContents(header.querySelector('.so-header__brand'));
				const brand = shownBrand.getBoundingClientRect();
				const menuBox = nav && shown(nav) ? nav.getBoundingClientRect() : row;
				if (menuBox.top >= brand.bottom && menuBox.bottom <= box.bottom + 1) {
					// The navigation has a row of its own: the brand above it stays in view. The panel starts with the links,
					// which can reach above their row, and matches the row's height; an open menu is no row to match.
					const link = toggle && shown(toggle) ? null : nav.querySelector('a');
					at.top = Math.max(Math.min(menuBox.top, link?.getBoundingClientRect().top ?? menuBox.top), brand.bottom);
					at.row = link ? menuBox.bottom - at.top : 0;
				} else {
					at.top = row.top;
					at.row = row.height;
					// Beside the brand where a comfortable box fits there; over it on a narrow screen.
					const mirrored = getComputedStyle(header).direction === 'rtl';
					const left = mirrored ? Math.max(row.left, 0) : brand.right + 8;
					const right = mirrored ? wide - brand.left + 8 : Math.max(wide - row.right, 0);
					if (brand.bottom > from && wide - left - right >= 448) Object.assign(at, rtl ? { start: right, end: left } : { start: left, end: right });
				}
			}
			// A header scrolled away, or one that leaves no room under it, gives way to the top of the window.
			if (at.top < from || tall - (at.top - from) < 240) Object.assign(at, { top: from, start: 0, end: 0, row: 0 });
		}
		at.height = tall - (at.top - from);
		// However tall the row, the matches have half the panel.
		at.row = Math.min(at.row, at.height / 2);
		at.shift = (searchSide === 'left') === rtl ? 24 : -24;
		for (const [name, value] of Object.entries(at)) finder.style.setProperty(`--so-find-${name}`, `${value}px`);
	}

	const inThisTab = (event) => !(event.button > 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey);

	/** The search link: opens search over the page where it is set to, else leads to the search page as any link does. */
	function openFinder(event) {
		if (!searchOver || !finder || event.defaultPrevented || !inThisTab(event)) return chose();
		event.preventDefault();
		if (finder.open) return;
		const link = event.currentTarget;
		const win = link.ownerDocument.defaultView;
		const root = link.ownerDocument.documentElement;
		// A menu the link is in stays open behind the search, for the focus to come back to.
		if (!nav?.contains(link)) chose();
		const { scrollX: left, scrollY: top } = win;
		const width = root.clientWidth;
		// The page holds still behind the search, its scrollbar's room kept so that nothing moves.
		const { overflow, scrollbarGutter } = root.style;
		if (win.innerWidth > width) root.style.scrollbarGutter = 'stable';
		root.style.overflow = 'hidden';
		const watch = new ResizeObserver(placeFinder);
		for (const el of [header, ...header.querySelectorAll('.so-header__inner, .so-header__brand')]) watch.observe(el, { box: 'border-box' });
		const watching = new AbortController();
		const heard = { passive: true, signal: watching.signal };
		win.addEventListener('scroll', placeFinder, heard);
		win.addEventListener('resize', placeFinder, heard);
		win.visualViewport?.addEventListener('scroll', placeFinder, heard);
		win.visualViewport?.addEventListener('resize', placeFinder, heard);
		finderClosing = (leaving) => {
			watch.disconnect();
			watching.abort();
			root.style.overflow = overflow;
			root.style.scrollbarGutter = scrollbarGutter;
			if (leaving) return;
			// Turning a phone lays the page out afresh, and the browser keeps its place then.
			if (root.clientWidth === width && (win.scrollX !== left || win.scrollY !== top)) win.scrollTo({ left, top, behavior: 'instant' });
			[link, searchLink, toggle].find((el) => el?.isConnected && shown(el))?.focus({ preventScroll: true });
		};
		finder.dir = getComputedStyle(root).direction;
		placeFinder();
		finder.showModal();
		// Within the press itself, which is when a phone brings its keyboard up.
		finderInput?.focus({ preventScroll: true });
		finderInput?.select();
		// The index starts loading now, so the first letters find something. One that can't load is told by the search.
		if (finderStatus !== 'done' || finderFound?.words !== finderQuery.trim()) searchFinder(0);
		searchSite('', { language: language() }).catch(() => {});
	}

	/** Closes the search, back to where it was opened; `leaving` for another page, which has its own place to start. */
	function shutFinder(leaving = false) {
		const closing = finderClosing;
		finderClosing = null;
		dropFinderSearch();
		if (finder?.open) finder.close();
		closing?.(leaving);
	}

	/** A match, or every match, opens in this tab: the menus and the search close behind the visitor. */
	function leaveFinder(event) {
		if (!inThisTab(event)) return;
		chose();
		shutFinder(true);
	}

	// Enter opens the search page with the words. With none to look for, the panel already says to type some.
	function submitFinder(event) {
		if (finderReady) leaveFinder(event);
		else event.preventDefault();
	}

	// Escape closes the search, whatever is in the box (an input method's own Escape aside). Up and Down Arrow, Home and
	// End move between the box and the matches.
	function onFinderKeydown(event) {
		if (event.isComposing) event.stopPropagation();
		if (event.isComposing || !inThisTab(event)) return;
		if (event.key === 'Escape') {
			event.preventDefault();
			shutFinder();
			return;
		}
		if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return;
		const stops = [finderInput, ...finder.querySelectorAll('a[href]')];
		const at = stops.indexOf(event.target);
		if (at === -1 || (at === 0 && event.key !== 'ArrowDown')) return;
		event.preventDefault();
		const last = stops.length - 1;
		stops[event.key === 'Home' ? Math.min(1, last) : event.key === 'End' ? last : Math.min(Math.max(at + (event.key === 'ArrowDown' ? 1 : -1), 0), last)].focus();
	}

	// A press that starts and ends outside the panel closes it; dragging out of the box while selecting does not.
	let finderPressedOutside = false;
	function outsideFinder(event) {
		if (event.target !== finder) return false;
		const box = finder.getBoundingClientRect();
		return event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom;
	}

	// Another address (Back to another part of this page too), another layout, or a header going away closes the search and
	// starts it afresh.
	$effect(() => {
		void [page.url.href, searchOver, searchLayout, searchTop];
		return () => {
			shutFinder(true);
			finderQuery = '';
			finderFound = null;
			finderStatus = 'idle';
		};
	});
</script>

<svelte:window onkeydown={onKeydown} onpointerdown={onPointerdown} onfocusin={onFocusin} />

<header class={['so-header', `so-header--surface-${surface}`, sticky && 'so-header--sticky', arrangement === 'centered' && 'so-header--centered', compact && 'so-header--compact', !groups.length && 'so-header--action-only', so_o?.root, className]} id={so_id} data-search-ignore bind:this={header}>
	{#if noticeText}
		<p class={['so-header__notice', noticeLinked && 'so-header__notice--linked']}>
			<span data-so-text={so_text?.('notice')}>{noticeText}</span>
			{#if noticeLinked}
				<SoLink data-so-text={so_text?.('noticeLabel')} link={noticeLink} data-siteorigin-event={noticeLink.event} onclick={chose} class="so-header__notice-link">{noticeLabel}</SoLink>
			{/if}
		</p>
	{/if}
	<div class={['so-header__inner', so_o?.container]}>
		<!-- Without a visible name or a logo's own words, the link is still named for screen readers. -->
		<a
			class={['so-header__brand', `so-header__brand--${logoSize}`]}
			href={resolve(home())}
			aria-label={nameShown || logoAlt ? undefined : name || text().home}
			lang={nameShown || logoAlt || name ? undefined : textLang('home')}
		>
			{#if logo?.src}<SoImage image={nameShown ? { ...logo, decorative: true } : logo} eager class={['so-header__logo', so_o?.logo]} />{/if}
			{#if nameShown}
				<span data-so-text={so_text?.('siteName')} class={['so-header__name', name.length > 28 && 'so-header__name--long', so_o?.brand]}>{name}</span>
			{:else if !logo?.src}
				<span class={['so-header__name', so_o?.brand]}>{text().home}</span>
			{/if}
		</a>
		{#if searchRoute || phoneShown || ctaShown}
			<div class="so-header__actions">
				{#if searchRoute || phoneShown}
					<div class="so-header__tools">
						{#if phoneShown}
							<SoLink link={phoneLink} appearance="plain" data-siteorigin-event={phoneLink.event} onclick={chose} class={['so-header__phone', so_o?.phone]}>
								<SoIcon name="phone" />
								<bdi class="so-header__number" data-so-text={so_text?.('phoneLabel')}>{phoneLabel}</bdi>
							</SoLink>
						{/if}
						{#if searchRoute}
							<a class="so-header__search" href={resolve(searchRoute)} aria-current={onSearchPage ? 'page' : undefined} aria-haspopup={live && searchOver ? 'dialog' : undefined} onclick={openFinder} bind:this={searchLink}>
								<SoIcon name="search" />
								<span class="so-visually-hidden" lang={textLang('searchLink')}>{text().searchLink}</span>
							</a>
						{/if}
					</div>
				{/if}
				{#if ctaShown}
					<!-- In the centred masthead the tools and action share a grid cell. On tablets the action
					     stays in the bar when the links fold away. Only one copy is ever visible. -->
					{@render action(true)}
				{/if}
			</div>
		{/if}
		{#if hasMenu}
			<!-- The browser says whether the menu is expanded, so the button's name stays the same either way. -->
			<details class="so-header__menu" hidden bind:this={menu} ontoggle={onMenuToggle}>
				<summary class="so-header__toggle" aria-controls="so-site-nav" bind:this={toggle}><span class="so-header__bars" aria-hidden="true"></span><span class="so-visually-hidden" lang={textLang('menu')}>{text().menu}</span></summary>
			</details>
			<!-- Named by a hidden element rather than aria-label, so the name can be marked as English when it is. -->
			<nav id="so-site-nav" class="so-header__nav" aria-labelledby={navNameId} bind:this={nav}>
				<span id={navNameId} hidden lang={textLang('mainNav')}>{text().mainNav}</span>
				{#if groups.length}
					<ul class={['so-header__list', so_o?.navList]}>
						{#each groups as { item, children } (item.id)}
							{#if children.length}
								<!-- A link with others under it keeps going to its own page; the button beside it shows and hides them. -->
								<li
									class={['so-header__item', 'so-header__group', (isCurrent(item.link) || children.some((c) => isCurrent(c.link))) && 'so-header__item--current']}
									onfocusout={(e) => onGroupFocusout(e, item.id)}
								>
									{@render menuLink(item)}
									<button
										type="button"
										class="so-header__sub-toggle"
										hidden={!live}
										aria-expanded={live ? openSub === item.id : undefined}
										aria-controls={subId(item.id)}
										onclick={() => (openSub = openSub === item.id ? null : item.id)}
										onkeydown={(e) => onSubToggleKeydown(e, item.id)}
									>
										<!-- The link's own name keeps the page's language; the words around it may be English. -->
										<span class="so-visually-hidden">{#each fillParts(text().submenu, { link: item.label }) as part}{#if part.name || !textLang('submenu')}{part.text}{:else}<span lang={textLang('submenu')}>{part.text}</span>{/if}{/each}</span>
									</button>
									<ul id={subId(item.id)} class="so-header__sub" hidden={live ? openSub !== item.id : undefined} inert={live ? openSub !== item.id : undefined}>
										{#each children as child (child.id)}
											<li class={['so-header__item', isCurrent(child.link) && 'so-header__item--current']}>{@render menuLink(child)}</li>
										{/each}
									</ul>
								</li>
							{:else}
								<li class={['so-header__item', isCurrent(item.link) && 'so-header__item--current']}>{@render menuLink(item)}</li>
							{/if}
						{/each}
					</ul>
				{/if}
				{#if ctaShown}
					{@render action(false)}
				{/if}
			</nav>
		{/if}
	</div>
	{#if searchOver}
		<!-- Search over the page, closed until the search link opens it (openFinder). It sits outside the header's row, so
		     nothing that measures the row sees it. -->
		<!-- svelte-ignore a11y_no_noninteractive_element_interactions, a11y_click_events_have_key_events -->
		<dialog
			class={['so-overlay', 'so-header__finder', `so-header__finder--${searchLayout}`, searchLayout === 'side' && (searchSide === 'left' ? 'so-header__finder--left' : 'so-header__finder--right'), searchLayout === 'top' && searchTop === 'cover' && 'so-header__finder--cover']}
			aria-label={text().searchLandmark}
			lang={language()}
			bind:this={finder}
			onkeydown={onFinderKeydown}
			onpointerdown={(event) => (finderPressedOutside = outsideFinder(event))}
			onclick={(event) => {
				if (finderPressedOutside && outsideFinder(event)) shutFinder();
			}}
			onclose={() => {
				if (!finder?.open) shutFinder();
			}}
		>
			<form class="so-header__finder-form" role="search" action={resolve(searchRoute)} onsubmit={submitFinder}>
				<label class="so-visually-hidden" for={uid + '-find'} lang={finderLang('searchLabel')}>{text().searchLabel}</label>
				<div class="so-header__finder-field">
					<svg class="so-header__finder-icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="10.5" cy="10.5" r="6" /><path d="M15 15l5 5" /></svg>
					<input
						bind:this={finderInput}
						bind:value={finderQuery}
						id={uid + '-find'}
						class="so-header__finder-input"
						type="search"
						name="q"
						autocomplete="off"
						enterkeyhint="search"
						spellcheck="false"
						aria-describedby={uid + '-find-status'}
						oninput={() => searchFinder()}
					/>
				</div>
				<button class="so-header__finder-close" type="button" onclick={() => shutFinder()}>
					<svg class="so-header__finder-icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18" /></svg>
					<span class="so-visually-hidden" lang={finderLang('imageClose')}>{text().imageClose}</span>
				</button>
			</form>
			<div class="so-header__finder-body">
				<p class="so-header__finder-status" id={uid + '-find-status'} role="status" lang={finderLang(finderSays)}>{#each fillParts(text()[finderSays], { count: finderFound?.total ?? 0, query: finderFound?.words ?? '', shown: finderFound?.results.length ?? 0 }) as part}{#if part.name === 'query'}<bdi>{part.text}</bdi>{:else}{part.text}{/if}{/each}{#if finderSays === 'searchNone'}{' '}{text().searchAdvice}{/if}</p>
				{#if finderFound?.results.length}
					<ol class="so-header__finder-results" aria-label={fill(text().searchResults, { query: finderFound.words })}>
						{#each finderFound.results as result, i (result.route)}
							<li class="so-header__finder-result">
								<!-- A result found by a search service can open its page at the words found, which takes a fresh load. -->
								<a class="so-header__finder-link" href={resolve(result.route) + (result.hash || '')} data-sveltekit-reload={result.reload ? '' : undefined} aria-describedby={`${uid}-find-${i}`} onclick={leaveFinder}
									><span lang={result.lang} dir={result.dir}>{#each result.title as part}{#if part.mark}<mark class="so-header__finder-mark">{part.text}</mark>{:else}{part.text}{/if}{/each}</span></a
								>
								{#if result.excerpt.length}
									<p class="so-header__finder-excerpt" lang={result.lang} dir={result.dir}>{#each result.excerpt as part}{#if part.mark}<mark class="so-header__finder-mark">{part.text}</mark>{:else}{part.text}{/if}{/each}</p>
								{/if}
								<!-- The page's address tells apart two pages with one title. -->
								<p class="so-header__finder-address" id={`${uid}-find-${i}`}><bdi dir="ltr">{result.route}</bdi></p>
							</li>
						{/each}
					</ol>
				{/if}
			</div>
			<!-- The way to the search page, with the words, while there are any: also when the matches are slow or can't load. -->
			{#if finderReady && finderSays !== 'searchNone'}
				<p class="so-header__finder-all">
					{#if finderStatus === 'failed'}<a class="so-link" href={finderAll} onclick={leaveFinder} lang={finderLang('searchLink')}>{text().searchLink}</a>
					{:else if finderEnglish}<a class="so-link" href={finderAll} onclick={leaveFinder} lang={finderLang('searchResults')}>View all results</a>
					{:else}<a class="so-link" href={finderAll} onclick={leaveFinder}>{#each fillParts(text().searchResults, { query: finderQuery.trim() }) as part}{#if part.name}<bdi>{part.text}</bdi>{:else}{part.text}{/if}{/each}</a>
					{/if}
				</p>
			{/if}
		</dialog>
	{/if}
</header>

{#snippet action(bar)}
	<SoLink
		data-so-text={so_text?.('ctaLabel')}
		link={ctaLink}
		appearance={ctaStyle === 'secondary' || ctaCurrent ? 'secondary' : 'primary'}
		aria-current={ctaCurrent ? 'page' : undefined}
		data-siteorigin-event={ctaLink.event}
		onclick={chose}
		class={['so-header__cta', bar && 'so-header__cta--bar', so_o?.action]}>{ctaLabel}</SoLink
	>
{/snippet}

<!-- A link with nowhere to go yet shows its words alone, and a submenu under it still opens from its button. -->
{#snippet menuLink(item)}
	<SoLink
		data-so-text={so_text?.('links.label', item.id)}
		link={item.link}
		appearance="plain"
		aria-current={isCurrent(item.link) ? 'page' : undefined}
		lang={item.lang}
		hreflang={item.lang}
		dir={item.dir}
		data-siteorigin-event={item.link?.event}
		onclick={item.link?.href ? chose : undefined}
		class={['so-header__link', so_o?.link, isCurrent(item.link) && so_o?.linkCurrent]}>{item.label}</SoLink
	>
{/snippet}

<style>
	/*
	 * The header's ground and the colours drawn on it, one set for each Background option. The dark one sets the dark
	 * ground's own button, link and focus colours (the --so-surface-ink properties), which the base stylesheet gives only
	 * to a section's tone classes.
	 */
	:where(.so-header--surface-background) {
		--header-ground: var(--so-color-opening, var(--so-color-background));
		--header-ink: var(--so-color-on-opening, var(--so-color-text));
		--header-quiet: var(--so-color-opening-muted, var(--so-color-muted));
		--header-edge: color-mix(in srgb, var(--header-ink) 34%, transparent);
		--header-hover: var(--so-color-opening-accent, var(--so-color-brand));
		--so-surface-ink: var(--so-color-opening-accent, var(--so-color-brand));
		--so-surface-ink-text: var(--so-color-on-opening-accent, var(--so-color-on-brand));
		--so-surface-ink-hover: color-mix(in srgb, var(--so-surface-ink) 88%, var(--header-ground));
		--so-surface-ink-secondary: var(--header-ink);
		--so-surface-ink-secondary-edge: color-mix(in srgb, var(--header-ink) 62%, transparent);
	}
	:where(.so-header--surface-surface) {
		--header-ground: var(--so-color-surface);
		--header-ink: var(--so-color-text);
		--header-quiet: var(--so-color-muted);
		--header-edge: var(--so-color-border);
		--header-hover: var(--so-color-brand);
	}
	:where(.so-header--surface-subtle) {
		--header-ground: var(--so-color-surface-alt);
		--header-ink: var(--so-color-text);
		--header-quiet: var(--so-color-muted);
		--header-edge: var(--so-color-border);
		--header-hover: var(--so-color-brand);
	}
	:where(.so-header--surface-inverse) {
		--header-ground: var(--so-color-inverse);
		--header-ink: var(--so-color-on-inverse);
		--header-quiet: color-mix(in srgb, var(--so-color-on-inverse) 82%, var(--so-color-inverse));
		--header-edge: color-mix(in srgb, var(--so-color-on-inverse) 30%, transparent);
		--header-hover: var(--so-color-accent);
		--so-surface-ink: var(--so-color-on-inverse);
		--so-surface-ink-text: var(--so-color-inverse);
		--so-surface-ink-hover: color-mix(in srgb, var(--so-color-on-inverse) 88%, var(--so-color-inverse));
		--so-surface-ink-secondary: currentColor;
		--so-surface-ink-secondary-edge: color-mix(in srgb, currentColor 62%, transparent);
	}

	.so-header {
		position: relative;
		z-index: 20;
		background: var(--header-ground);
		color: var(--header-ink);
	}
	/* Stuck to the top, the notice (measured as --so-header-notice) scrolls away and the row stays. */
	.so-header--sticky {
		position: sticky;
		inset-block-start: calc(var(--so-header-notice, 0px) * -1);
	}
	/* Once the notice has scrolled away, a keyboard reaching its link brings it back into view. */
	.so-header--sticky:where(:has(:global(.so-header__notice-link:focus-visible))) {
		inset-block-start: 0;
	}
	/* The masthead rule: a heavy ink line over a hairline, under the whole header. */
	.so-header::after {
		content: '';
		display: block;
		/* 2 px ink, a 3 px gap, a 1 px hairline: the same double rule as every Cruet masthead. */
		block-size: 6px;
		border-block-start: 2px solid var(--header-ink);
		border-block-end: 1px solid var(--header-edge);
	}

	/* The notice: a slim bar above the row, in the dark brown, centred. */
	.so-header__notice {
		margin: 0;
		padding: var(--so-space-xs) var(--so-container-gutter);
		background: var(--so-color-inverse);
		color: var(--so-color-on-inverse);
		/* The notice is a dark strip on any header, so its link's focus ring is drawn in its light ink. */
		--so-surface-ink: var(--so-color-on-inverse);
		--so-surface-ink-secondary: currentColor;
		--so-surface-ink-secondary-edge: color-mix(in srgb, currentColor 62%, transparent);
		font-size: var(--so-text-small-size);
		line-height: var(--so-text-small-line-height);
		text-align: center;
	}
	/* With a link, the words and the link sit in a row of their own 44 px target's height, and the link takes a row
	   of its own when the words fill the line, so its target never reaches over them. */
	.so-header__notice:where(.so-header__notice--linked) {
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		align-items: center;
		column-gap: var(--so-space-xs);
		padding-block: 0;
	}
	:where(.so-header__notice--linked) > span {
		padding-block: var(--so-space-2xs);
	}
	:where(.so-header--surface-inverse) .so-header__notice {
		background: color-mix(in srgb, var(--so-color-on-inverse) 9%, var(--so-color-inverse));
	}
	/* A 44 px target, its padding taken back by its margins so the line keeps its height, inside the strip's own
	   padding; its focus ring is drawn inside it, on the dark strip. */
	:where(.so-header__notice) :global(.so-header__notice-link) {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		min-block-size: 44px;
		min-inline-size: 44px;
		color: inherit;
		text-decoration: underline;
		text-underline-offset: 0.2em;
	}

	:where(.so-header__notice) :global(.so-header__notice-link:where(:focus-visible)) {
		outline-offset: -3px;
	}

	/* The row: the brand at the start, everything else toward the end. */
	.so-header__inner {
		display: flex;
		align-items: center;
		gap: var(--so-space-sm);
		width: 100%;
		min-height: calc(var(--so-space-3xl) + var(--so-space-2xs));
		max-width: calc(var(--so-container-content) + 2 * var(--so-container-gutter));
		margin-inline: auto;
		padding-inline: var(--so-container-gutter);
		padding-block: var(--so-space-xs);
	}
	.so-header__brand {
		display: flex;
		align-items: center;
		gap: var(--so-space-sm);
		min-width: 0;
		min-height: 44px;
		margin-inline-end: auto;
		color: inherit;
		text-decoration: none;
	}
	.so-header__name {
		font-family: var(--so-text-wordmark-family, var(--so-text-h3-family));
		font-size: var(--so-text-wordmark-size, var(--so-text-h3-size));
		line-height: var(--so-text-wordmark-line-height, var(--so-text-h3-line-height));
		font-weight: var(--so-text-wordmark-weight, var(--so-text-h3-weight));
		letter-spacing: var(--so-text-wordmark-tracking, var(--so-text-h3-tracking));
		text-transform: var(--so-text-wordmark-transform, var(--so-text-h3-transform));
	}
	:where(.so-header__brand) :global(.so-header__logo) {
		width: auto;
		height: calc(var(--so-space-xl) + var(--so-space-xs));
		max-width: 12rem;
		object-fit: contain;
	}
	:where(.so-header__brand--small) :global(.so-header__logo) {
		height: calc(var(--so-space-lg) + var(--so-space-2xs));
	}
	:where(.so-header__brand--large) :global(.so-header__logo) {
		height: calc(var(--so-space-2xl) + var(--so-space-xs));
	}

	.so-header__actions {
		display: contents;
	}
	.so-header__tools {
		display: flex;
		flex: none;
		align-items: center;
	}
	.so-header__search,
	:where(.so-header__tools) :global(.so-header__phone) {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		min-inline-size: 44px;
		min-block-size: 44px;
		gap: var(--so-space-xs);
		border-radius: var(--so-radius-button);
		color: inherit;
		text-decoration: none;
	}
	.so-header__number {
		max-inline-size: 10em;
		font-size: var(--so-text-small-size);
		line-height: var(--so-text-small-line-height);
		font-variant-numeric: tabular-nums;
		unicode-bidi: plaintext;
	}
	/* Keep the label as the accessible name when only the receiver fits. */
	@media (max-width: 74.99rem) {
		.so-header__number {
			position: absolute;
			inline-size: 1px;
			block-size: 1px;
			overflow: hidden;
			clip-path: inset(50%);
			white-space: nowrap;
		}
	}
	.so-header__search:where([aria-current='page']) {
		background: color-mix(in srgb, var(--header-ink) 8%, transparent);
		box-shadow: inset 0 -2px var(--header-hover);
	}

	/* The menu button: a hairline square with three rules, shown below desktop where the navigation folds into it. */
	.so-header__menu {
		display: none;
	}
	.so-header__toggle {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		min-height: 44px;
		min-width: 44px;
		padding-inline: var(--so-space-sm);
		/* A control's edge, not a decorative rule: the secondary button's shade of the ink, clear of 3:1 on every ground. */
		border: 1px solid color-mix(in srgb, var(--header-ink) 62%, transparent);
		border-radius: var(--so-radius-button);
		font-family: var(--so-text-button-family);
		font-size: var(--so-text-button-size);
		line-height: var(--so-text-button-line-height);
		font-weight: var(--so-text-button-weight);
		cursor: pointer;
		user-select: none;
	}
	/* Three rules drawn as borders (so forced colours keep them), the middle one the span's own; open, they cross. */
	.so-header__bars {
		position: relative;
		inline-size: 1.25rem;
		block-size: 0;
		border-block-start: 2px solid currentColor;
		/* The open cross hides its middle rule with a transparent edge, which forced colours would otherwise redraw. */
		forced-color-adjust: none;
	}
	.so-header__bars::before,
	.so-header__bars::after {
		content: '';
		position: absolute;
		inset-inline: 0;
		inset-block-start: -2px;
		border-block-start: 2px solid currentColor;
	}
	.so-header__bars::before {
		translate: 0 -0.375rem;
	}
	.so-header__bars::after {
		translate: 0 0.375rem;
	}
	:where(.so-header__menu[open]) .so-header__bars {
		border-block-start-color: transparent;
	}
	:where(.so-header__menu[open]) .so-header__bars::before {
		translate: 0;
		rotate: 45deg;
	}
	:where(.so-header__menu[open]) .so-header__bars::after {
		translate: 0;
		rotate: -45deg;
	}

	/* The navigation: its links in the eyebrow's small capitals, the current page marked by a heavy underline. */
	.so-header__list {
		display: flex;
		flex-direction: column;
	}
	.so-header__item {
		position: relative;
		display: flex;
		flex-wrap: wrap;
		align-items: center;
	}
	:where(.so-header__item) > :global(.so-header__link) {
		display: inline-flex;
		align-items: center;
		min-inline-size: 44px;
		min-height: 44px;
		color: inherit;
		text-decoration: none;
	}
	:where(.so-header__item--current) > :global(.so-header__link),
	:where(.so-header__item) > :global([aria-current='page']) {
		text-decoration: underline;
		text-decoration-color: var(--header-hover);
		text-decoration-thickness: 2px;
		text-underline-offset: 0.5em;
	}
	/* The action on its own page: outlined, as the secondary style draws it, and tinted, so an action drawn outlined on
	   every page still shows the visitor where they are. */
	:where(.so-header__nav) :global(.so-header__cta:where([aria-current='page'])),
	:where(.so-header__actions) > :global(.so-header__cta--bar:where([aria-current='page'])) {
		border-color: currentColor;
		background-color: color-mix(in srgb, currentColor 8%, transparent);
	}
	.so-header__sub-toggle {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		inline-size: 44px;
		block-size: 44px;
		padding: 0;
		border: 0;
		background: none;
		color: inherit;
		cursor: pointer;
	}
	:where(.so-header__sub-toggle)[hidden] {
		display: none;
	}
	.so-header__sub-toggle::before {
		content: '';
		inline-size: 0.45em;
		block-size: 0.45em;
		margin-block-end: var(--so-space-2xs);
		/* The chevron always points down, including in right-to-left menus. */
		direction: ltr;
		border-inline-end: 2px solid currentColor;
		border-block-end: 2px solid currentColor;
		transform: rotate(45deg);
	}
	:where(.so-header__sub-toggle)[aria-expanded='true']::before {
		margin-block-end: calc(-1 * var(--so-space-2xs));
		transform: rotate(-135deg);
	}
	.so-header__sub {
		flex: 1 0 100%;
		padding-inline-start: var(--so-space-md);
	}
	.so-header__sub li + li {
		border-block-start: 1px dotted var(--header-edge);
	}
	:where(.so-header__sub) :global(.so-header__link) {
		display: flex;
		align-items: center;
		min-height: 44px;
		color: inherit;
		text-decoration: none;
	}
	:where(.so-header__sub) :global([aria-current='page']) {
		text-decoration: underline;
		text-decoration-color: var(--header-hover);
		text-decoration-thickness: 2px;
		text-underline-offset: 0.4em;
	}

	@media (hover: hover) {
		:where(.so-header__item) > :global(.so-header__link:where([href]:hover)),
		:where(.so-header__sub) :global(.so-header__link:where([href]:hover)),
		:where(.so-header__tools) :global(.so-header__phone:where(:hover)),
		.so-header__search:where(:hover),
		.so-header__sub-toggle:where(:hover) {
			color: var(--header-hover);
		}
		.so-header__toggle:where(:hover) {
			border-color: currentColor;
		}
		:where(.so-header__notice) :global(.so-header__notice-link:where(:hover)) {
			text-decoration-thickness: 2px;
		}
	}
	@media (prefers-reduced-motion: no-preference) {
		:where(.so-header__item) > :global(.so-header__link),
		:where(.so-header__sub) :global(.so-header__link),
		:where(.so-header__tools) :global(.so-header__phone),
		.so-header__search,
		.so-header__sub-toggle,
		.so-header__toggle {
			transition: color 150ms cubic-bezier(0.2, 0, 0, 1), border-color 150ms cubic-bezier(0.2, 0, 0, 1);
		}
	}

	/* Below desktop: the menu button shows, and the navigation opens beneath the masthead as a list of menu rows. */
	@media (max-width: 1023.98px) {
		.so-header__menu {
			display: block;
		}
		.so-header__nav {
			position: absolute;
			inset-inline: 0;
			inset-block-start: 100%;
			max-height: calc(100dvh - var(--so-header-offset, 4.5rem));
			overflow-y: auto;
			padding: var(--so-space-xs) var(--so-container-gutter) var(--so-space-lg);
			border-block-end: 1px solid var(--header-edge);
			background: var(--header-ground);
			/* The page under the open menu is dimmed, so its own words never read as more of the list. */
			box-shadow: 0 0 0 100vmax color-mix(in srgb, var(--so-color-inverse) 62%, transparent);
			clip-path: inset(0 -100vmax -100vmax);
		}
		:where(.so-header__menu:not([open])) ~ .so-header__nav {
			display: none;
		}
		.so-header__item {
			border-block-end: 1px dotted var(--header-edge);
		}
		:where(.so-header__item) > :global(.so-header__link) {
			flex: 1 1 0;
			min-height: 56px;
			font-family: var(--so-text-menu-item-family, var(--so-text-h3-family));
			font-size: var(--so-text-menu-item-size, var(--so-text-h3-size));
			line-height: var(--so-text-menu-item-line-height, var(--so-text-h3-line-height));
			font-weight: var(--so-text-menu-item-weight, var(--so-text-h3-weight));
			letter-spacing: var(--so-text-menu-item-tracking, var(--so-text-h3-tracking));
		}
		.so-header__sub {
			padding-block-end: var(--so-space-xs);
		}
		:where(.so-header__sub) .so-header__item {
			border-block-end: 0;
		}
		:where(.so-header__sub) :global(.so-header__link) {
			font-size: var(--so-text-body-size);
		}
		:where(.so-header__nav) :global(.so-header__cta) {
			width: 100%;
			margin-block-start: var(--so-space-lg);
		}
	}

	/* The bar carries the action on tablets and in the compact and centred desktop arrangements. */
	:where(.so-header__actions) > :global(.so-header__cta--bar) {
		display: none;
	}
	@media (min-width: 35rem) and (max-width: 1023.98px) {
		:where(.so-header__actions) > :global(.so-header__cta--bar) {
			display: inline-flex;
			flex: 0 1 auto;
			min-width: 0;
			max-inline-size: 45%;
			text-align: center;
		}
		:where(.so-header__nav) :global(.so-header__cta) {
			display: none;
		}
		/* With no links the action is the whole menu, so the button that opens it goes too. */
		:where(.so-header--action-only) .so-header__menu {
			display: none;
		}
	}

	/* The compact header: from desktop width, a row that cannot hold the brand, the links and the action on one line
	   folds them into the menu button, as below desktop (the same rules again). */

	:where(.so-header--compact) .so-header__menu {
		display: block;
	}
	:where(.so-header--compact) .so-header__nav {
		position: absolute;
		inset-inline: 0;
		inset-block-start: 100%;
		max-height: calc(100dvh - var(--so-header-offset, 4.5rem));
		overflow-y: auto;
		padding: var(--so-space-xs) var(--so-container-gutter) var(--so-space-lg);
		border-block-end: 1px solid var(--header-edge);
		background: var(--header-ground);
		box-shadow: var(--so-shadow-md);
	}
	:where(.so-header--compact .so-header__menu:not([open])) ~ .so-header__nav {
		display: none;
	}
	:where(.so-header--compact) .so-header__item {
		border-block-end: 1px dotted var(--header-edge);
	}
	:where(.so-header--compact .so-header__item) > :global(.so-header__link) {
		flex: 1 1 0;
		min-height: 56px;
		font-family: var(--so-text-menu-item-family, var(--so-text-h3-family));
		font-size: var(--so-text-menu-item-size, var(--so-text-h3-size));
		line-height: var(--so-text-menu-item-line-height, var(--so-text-h3-line-height));
		font-weight: var(--so-text-menu-item-weight, var(--so-text-h3-weight));
		letter-spacing: var(--so-text-menu-item-tracking, var(--so-text-h3-tracking));
	}
	:where(.so-header--compact) .so-header__sub {
		padding-block-end: var(--so-space-xs);
	}
	:where(.so-header--compact .so-header__sub) .so-header__item {
		border-block-end: 0;
	}
	:where(.so-header--compact .so-header__sub) :global(.so-header__link) {
		font-size: var(--so-text-body-size);
	}
	:where(.so-header--compact .so-header__nav) :global(.so-header__cta) {
		width: 100%;
		margin-block-start: var(--so-space-lg);
	}
	/* A desktop header folded for a long brand or many links keeps its action in the bar too, as a tablet's does. */
	@media (min-width: 1024px) {
		:where(.so-header--compact .so-header__actions) > :global(.so-header__cta--bar) {
			display: inline-flex;
			flex: 0 1 auto;
			min-width: 0;
			max-inline-size: 45%;
			text-align: center;
		}
		:where(.so-header--compact .so-header__nav) :global(.so-header__cta) {
			display: none;
		}
	}

	/* Desktop: the navigation sits in the row, the links in the eyebrow's small capitals, one action at the end. */
	@media (min-width: 1024px) {
		:where(.so-header:not(.so-header--compact)) .so-header__nav {
			display: flex;
			align-items: center;
			gap: var(--so-space-md);
		}
		:where(.so-header:not(.so-header--compact)) .so-header__list {
			flex-direction: row;
			align-items: center;
			gap: var(--so-space-xs);
		}
		/* A long menu (nine links or more) sits closer, so it keeps to the row a little longer before it folds. */
		:where(.so-header:not(.so-header--compact)) .so-header__list:where(:has(> :nth-child(9))) {
			gap: 0;
		}
		:where(.so-header:not(.so-header--compact)) .so-header__nav {
			flex: 0 1 auto;
		}
		/* Labels wrap at spaces. An unbroken word can still fold until the script moves the links into the menu. */
		:where(.so-header:not(.so-header--compact) .so-header__item) > :global(.so-header__link) {
			overflow-wrap: anywhere;
			justify-content: center;
			padding-inline: var(--so-space-xs);
			font-family: var(--so-text-eyebrow-family);
			font-size: var(--so-text-eyebrow-size);
			line-height: var(--so-text-eyebrow-line-height);
			font-weight: var(--so-text-eyebrow-weight);
			letter-spacing: var(--so-text-eyebrow-tracking);
			text-transform: var(--so-text-eyebrow-transform);
		}
		:where(.so-header:not(.so-header--compact)) .so-header__sub-toggle {
			margin-inline-start: calc(var(--so-space-xs) * -1);
		}
		/* A submenu is the one floating surface: a paper panel on the shadow token under its link. Without the script
		   (its toggle still hidden) it lies open in the flow instead. */
		:where(.so-header:not(.so-header--compact) .so-header__group:not(:has(> :where(.so-header__sub-toggle)[hidden]))) .so-header__sub {
			position: absolute;
			inset-inline-start: 0;
			inset-block-start: 100%;
			z-index: 30;
			inline-size: max-content;
			min-inline-size: 15rem;
			max-inline-size: min(20rem, 38vw);
			max-block-size: calc(100dvh - var(--so-header-offset, 4.5rem) - var(--so-space-sm));
			overflow: auto;
			overscroll-behavior: contain;
			padding: var(--so-space-2xs) var(--so-space-sm);
			border: 1px solid var(--header-edge);
			border-radius: var(--so-radius-md);
			background: var(--header-ground);
			box-shadow: var(--so-shadow-md);
		}
		/* The last link's panel opens back from its end edge, so it stays inside the window. */
		:where(.so-header:not(.so-header--compact) .so-header__group:last-child:not(:has(> :where(.so-header__sub-toggle)[hidden]))) .so-header__sub {
			inset-inline-start: auto;
			inset-inline-end: 0;
		}
		:where(.so-header:not(.so-header--compact) .so-header__sub) :global(.so-header__link) {
			overflow-wrap: anywhere;
			inline-size: 100%;
			font-family: var(--so-text-small-family);
			font-size: var(--so-text-small-size);
			line-height: var(--so-text-small-line-height);
		}
		:where(.so-header:not(.so-header--compact) .so-header__nav) :global(.so-header__cta) {
			margin-inline-start: var(--so-space-xs);
		}
	}

	/* Centred, from desktop up: the links at the start, the name in the middle of the bar, the action at the end, as a
	   shop sign hangs over its door. The menu button's header below desktop stays as it is. */
	@media (min-width: 1024px) {
		:where(.so-header--centered:not(.so-header--compact)) .so-header__inner {
			display: grid;
			/* Equal sides hold the name in the middle; a longer menu keeps its line and moves the name along. */
			grid-template-columns: minmax(max-content, 1fr) auto minmax(max-content, 1fr);
			column-gap: var(--so-space-lg);
		}
		:where(.so-header--centered:not(.so-header--compact)) .so-header__nav {
			display: contents;
		}
		:where(.so-header--centered:not(.so-header--compact)) .so-header__list {
			grid-row: 1;
			grid-column: 1;
			justify-self: start;
			margin-inline-start: calc(var(--so-space-xs) * -1);
		}
		:where(.so-header--centered:not(.so-header--compact)) .so-header__brand {
			grid-row: 1;
			grid-column: 2;
			margin-inline: auto;
			text-align: center;
		}
		:where(.so-header--centered:not(.so-header--compact)) .so-header__actions {
			display: flex;
			align-items: center;
			gap: var(--so-space-sm);
			grid-row: 1;
			grid-column: 3;
			justify-self: end;
		}
		:where(.so-header--centered:not(.so-header--compact) .so-header__actions) > :global(.so-header__cta--bar) {
			display: inline-flex;
		}
		:where(.so-header--centered:not(.so-header--compact) .so-header__nav) > :global(.so-header__cta),
		:where(.so-header--action-only.so-header--compact) .so-header__menu {
			display: none;
		}
	}

	/* A long name on a phone steps down to the body size in the display face, so a stuck header stays a few lines
	   tall at most rather than a quarter of the screen. */
	@media (max-width: 767.98px) {
		.so-header__inner:where(:has(.so-header__tools)) {
			gap: var(--so-space-xs);
			min-height: auto;
			padding-block: var(--so-space-sm);
		}
		.so-header__brand:where(:has(.so-header__name)) {
			flex-wrap: wrap;
			gap: var(--so-space-2xs) var(--so-space-xs);
		}
		:where(.so-header__brand) :global(.so-header__logo) {
			max-inline-size: min(100%, 8rem);
		}
		/* With both actions in the bar, limit the wordmark to the card title size
		   before breaking it over two lines. The three touch targets keep their full size. */
		:where(.so-header__inner:has(.so-header__tools > :nth-child(2))) .so-header__name {
			font-size: min(var(--so-text-wordmark-size, var(--so-text-h3-size)), var(--so-text-h3-size));
			text-wrap: balance;
		}
		.so-header__name:where(.so-header__name--long) {
			font-size: var(--so-text-body-size);
			line-height: 1.25;
		}
	}

	/* The row is measured by laying it out (measureFit), so its layout never moves by a transition: with reduced motion
	   on, the base stylesheet gives every property a moment's one, the row would be read as it was before, and each frame
	   of it would start another measurement. */
	.so-header__inner,
	:where(.so-header__inner) > :global(*),
	:where(.so-header--measure) :global(*) {
		transition-property: none !important;
	}
	/* Measuring the row (measureFit): as wide as its contents on one line, nothing wrapping. */
	:where(.so-header--measure) > .so-header__inner {
		width: max-content;
		max-width: none;
		/* The centred header's equal sides would count its longer side twice. */
		grid-template-columns: max-content auto max-content;
	}
	:where(.so-header--measure) .so-header__brand,
	:where(.so-header--measure) .so-header__name {
		flex-shrink: 0;
		white-space: nowrap;
	}
	:where(.so-header--measure) .so-header__nav {
		flex-shrink: 0;
	}
	:where(.so-header--measure) :global(.so-header__link),
	:where(.so-header--measure) :global(.so-header__cta) {
		white-space: nowrap;
	}

	/*
	 * Search over the page (Search layout). Where it sits is measured from the header as it stands (placeFinder): how
	 * far down, in from either side, and how much of the window is left under it above an on-screen keyboard. The page
	 * behind is dimmed from the header down, so the header it hangs from stays clear.
	 */
	.so-header__finder {
		position: fixed;
		inset-block: var(--so-find-top, 0px) auto;
		inset-inline: 0;
		box-sizing: border-box;
		inline-size: auto;
		max-inline-size: none;
		block-size: auto;
		max-block-size: var(--so-find-height, 100dvh);
		margin: 0;
		padding: 0;
		overflow: hidden;
		font-family: var(--so-text-body-family);
		font-size: var(--so-text-body-size);
		font-weight: var(--so-text-body-weight);
		line-height: var(--so-text-body-line-height);
		letter-spacing: var(--so-text-body-tracking);
		text-align: start;
		text-transform: none;
		white-space: normal;
	}
	.so-header__finder:where([open]) {
		display: flex;
		flex-direction: column;
	}
	.so-header__finder::backdrop {
		background: linear-gradient(to bottom, transparent var(--so-find-edge, 0px), color-mix(in srgb, var(--so-color-inverse) 45%, transparent) 0);
	}
	.so-header__finder:where(.so-header__finder--quick) {
		inline-size: min(36rem, 100% - 2rem);
		max-block-size: min(40rem, var(--so-find-height, 100dvh) - 1rem);
		margin-inline: auto;
	}
	/* The page beside it stays readable, so it is dimmed less. */
	.so-header__finder:where(.so-header__finder--side) {
		inline-size: min(26rem, 100% - 3rem);
		block-size: var(--so-find-height, 100dvh);
		border-radius: 0;
	}
	.so-header__finder:where(.so-header__finder--side)::backdrop {
		background: color-mix(in srgb, var(--so-color-inverse) 20%, transparent);
	}
	.so-header__finder:where(.so-header__finder--left) {
		inset-inline: 0 auto;
	}
	.so-header__finder:where(.so-header__finder--right) {
		inset-inline: auto 0;
	}
	.so-header__finder:where(.so-header__finder--top) {
		inset-inline: var(--so-find-start, 0px) var(--so-find-end, 0px);
		border-start-start-radius: 0;
		border-start-end-radius: 0;
	}
	.so-header__finder-form {
		display: flex;
		flex: none;
		align-items: center;
		gap: var(--so-space-xs);
		padding: var(--so-space-md);
	}
	.so-header__finder-body {
		flex: 0 1 auto;
		min-block-size: 0;
		padding: 0 var(--so-space-md) var(--so-space-md);
		overflow-y: auto;
		overscroll-behavior: contain;
	}
	/* In the navigation's place, the box stands in the middle of the row it replaces. */
	.so-header__finder-form:where(.so-header__finder--cover *) {
		min-block-size: var(--so-find-row, 0px);
		padding-block: var(--so-space-xs);
	}
	.so-header__finder-field {
		display: flex;
		flex: 1 1 auto;
		align-items: center;
		gap: var(--so-space-xs);
		min-inline-size: 0;
		padding-inline: var(--so-space-sm);
		border: 1px solid color-mix(in srgb, var(--so-color-text) 62%, transparent);
		border-radius: var(--so-radius-sm);
		background: var(--so-color-background);
		color: var(--so-color-text);
	}
	.so-header__finder-field:where(:focus-within) {
		outline: 2px solid var(--so-color-focus);
		outline-offset: 2px;
	}
	.so-header__finder-icon {
		flex: none;
		inline-size: 1.25rem;
		block-size: 1.25rem;
	}
	.so-header__finder-input {
		flex: 1 1 auto;
		min-inline-size: 0;
		min-block-size: 2.75rem;
		margin: 0;
		padding: 0;
		border: 0;
		outline: 0;
		appearance: none;
		background: transparent;
		color: inherit;
		font: inherit;
		/* design-lint-allow literal-font-size: a phone zooms the page into a field set smaller than 16px */
		font-size: max(1rem, 16px, var(--so-text-body-size));
		letter-spacing: inherit;
	}
	.so-header__finder-input::-webkit-search-cancel-button {
		display: none;
	}
	.so-header__finder-close {
		display: inline-flex;
		flex: none;
		align-items: center;
		justify-content: center;
		inline-size: 2.75rem;
		block-size: 2.75rem;
		margin: 0;
		margin-inline-end: calc(-1 * var(--so-space-xs));
		padding: 0;
		border: 0;
		border-radius: var(--so-radius-sm);
		background: transparent;
		color: inherit;
		cursor: pointer;
	}
	.so-header__finder-status {
		margin: 0;
		color: var(--so-color-muted);
		font-size: var(--so-text-small-size);
		line-height: var(--so-text-small-line-height);
		overflow-wrap: anywhere;
	}
	.so-header__finder-results {
		margin: var(--so-space-xs) calc(-1 * var(--so-space-xs)) 0;
		padding: 0;
		list-style: none;
	}
	.so-header__finder-result {
		position: relative;
		padding: var(--so-space-xs);
		border-radius: var(--so-radius-sm);
	}
	.so-header__finder-link {
		color: inherit;
		font-weight: var(--so-text-button-weight);
		text-decoration: none;
		overflow-wrap: anywhere;
	}
	/* The whole match opens its page. */
	.so-header__finder-link::after {
		content: '';
		position: absolute;
		inset: 0;
		border-radius: inherit;
	}
	.so-header__finder-link:where(:focus-visible) {
		outline: 0;
	}
	.so-header__finder-link:where(:focus-visible)::after {
		outline: 2px solid var(--so-color-focus);
		outline-offset: -2px;
	}
	.so-header__finder-excerpt,
	.so-header__finder-address {
		margin: 0;
		color: var(--so-color-muted);
		font-size: var(--so-text-small-size);
		line-height: var(--so-text-small-line-height);
		overflow-wrap: anywhere;
	}
	.so-header__finder-excerpt {
		display: -webkit-box;
		overflow: hidden;
		-webkit-box-orient: vertical;
		-webkit-line-clamp: 2;
	}
	.so-header__finder-mark {
		background: color-mix(in srgb, var(--so-color-brand) 11%, transparent);
		color: var(--so-color-text);
	}
	/* Under the matches, not among them, so it stays in reach however many there are. */
	.so-header__finder-all {
		flex: none;
		margin: 0;
		padding: var(--so-space-sm) var(--so-space-md);
		border-block-start: 1px solid var(--so-color-border);
	}
	/* Across the top, the box and the matches keep to the page's own width. */
	.so-header__finder-form:where(.so-header__finder--top *),
	.so-header__finder-body:where(.so-header__finder--top *),
	.so-header__finder-all:where(.so-header__finder--top *) {
		box-sizing: border-box;
		inline-size: 100%;
		max-inline-size: calc(var(--so-container-content) + 2 * var(--so-container-gutter));
		margin-inline: auto;
		padding-inline: var(--so-container-gutter);
	}
	@media (hover: hover) {
		.so-header__finder-close:where(:hover),
		.so-header__finder-result:where(:hover) {
			background: var(--so-color-surface-alt);
		}
	}
	@media (prefers-reduced-motion: no-preference) {
		.so-header__finder:where([open]) {
			animation: so-header-finder-in 200ms cubic-bezier(0.16, 1, 0.3, 1);
		}
		.so-header__finder:where(.so-header__finder--side[open]) {
			animation-name: so-header-finder-side;
		}
	}
	@keyframes so-header-finder-in {
		from {
			opacity: 0;
			translate: 0 -8px;
		}
	}
	@keyframes so-header-finder-side {
		from {
			opacity: 0;
			translate: var(--so-find-shift, 0px) 0;
		}
	}
	@media print {
		.so-header__finder:where([open]) {
			display: none;
		}
	}
</style>
