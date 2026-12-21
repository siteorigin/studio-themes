<script>
	/**
	 * Header, Broadsheet's masthead: an optional notice strip, then the site's name set large as a nameplate centred
	 * between two balanced sides (search as a magnifier and one utility link at the start, one utility link and the
	 * action as an outlined button at the end), and beneath it the section navigation in tracked capitals, closed by a
	 * single hairline (REVIEW.md D2, D13). A utility link serves a task the section row does not (search, the current
	 * issue, the newsletter, support) and is set apart from the row by case and weight. On a wide screen a sticky
	 * masthead lets the nameplate scroll away and keeps only the navigation row pinned; below desktop width the row keeps
	 * the nameplate, the action and a square Menu button, and the sections, then search and the utility links, fold
	 * into the menu.
	 *
	 * It keeps the behaviour Studio and the theme rely on. The phone menu is a native disclosure (.so-header__menu)
	 * whose open attribute is its only state, and choosing a link, Escape, or a press or focus outside the header closes
	 * it. With no styles of its own the header shows its navigation at every width, so the disclosure is hidden: a theme
	 * that folds the navigation into it on a narrow screen shows it there and hides the navigation while it is closed.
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
		siteName = 'The Lantern Review',
		logo = { src: null, alt: '' },
		showSiteName = true,
		logoSize = 'medium',
		links = [],
		ctaLabel = '',
		ctaLink = null,
		ctaStyle = 'secondary',
		startLabel = '',
		startLink = null,
		endLabel = '',
		endLink = null,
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
	// The same search link inside the phone menu, where the nameplate's row has no room for it.
	let searchMenuLink = $state();
	// The item ID of the link whose submenu is open; one at a time.
	let openSub = $state(null);
	// Whether keyboard focus sits on a part of the masthead that scrolls away under a sticky header.
	let revealed = $state(false);
	// Whether only the section row is in view, pinned to the window's top edge.
	let pinned = $state(false);
	// An open phone menu with no room for one row under the masthead stops sticking, so it scrolls with the page.
	let cramped = $state(false);
	let crampedAt = 0;
	// With enlarged text or many rows of links, leave the visitor at least half a window for reading.
	let tooTall = $state(false);
	// Until the script starts (or where it never runs) no submenu is hidden.
	let live = $state(false);

	// A link marked to show under the link above joins the submenu of the nearest top-level link before it; one with
	// none before it stays at the top level.
	// A link has to have words to be named, so one whose label is blank is left out; links under it move up a level.
	const groups = $derived.by(() => {
		const out = [];
		let parentShown = false;
		for (const item of Array.isArray(links) ? links : []) {
			const sub = item?.sub === true;
			if (!has(item?.label)) {
				if (!sub) parentShown = false;
				continue;
			}
			if (sub && parentShown && out.length) out[out.length - 1].children.push(item);
			else {
				out.push({ item, children: [] });
				if (!sub) parentShown = true;
			}
		}
		return out;
	});

	// Route IDs ("/about") do not depend on the base path the site is published under.
	const current = $derived(page.route.id);
	const route = (href) => (href.length > 1 && href.endsWith('/') ? href.slice(0, -1) : href);
	const isCurrent = (link) => !!link?.href?.startsWith('/') && !link.href.includes('#') && route(link.href) === current;
	// A section's link stays marked on the pages under it (an archive's entries), as its current link; only the page
	// itself is announced as the current page.
	const inSection = (link) =>
		isCurrent(link) || (!!link?.href?.startsWith('/') && !link.href.includes('#') && route(link.href) !== '/' && !!current?.startsWith(route(link.href) + '/'));

	// The visible name, when there is one to show. Beside it the logo is decorative, so the brand is announced once; a
	// logo shown alone names the link by its own alternative text.
	const name = $derived(typeof siteName === 'string' ? siteName.trim() : '');
	const nameShown = $derived(!!name && (showSiteName || !logo?.src));
	const logoAlt = $derived(logo?.src && !logo.decorative && typeof logo.alt === 'string' ? logo.alt.trim() : '');

	// The notice's words show it, so clearing them removes it; its link follows once it has a label and somewhere to go.
	const noticeText = $derived(typeof notice === 'string' ? notice.trim() : '');
	const noticeLinked = $derived(!!noticeText && has(noticeLabel) && !!noticeLink?.href);
	const ctaShown = $derived(has(ctaLabel) && !!ctaLink?.href);
	// The utility links on either side of the nameplate, each once it has a label and somewhere to go.
	const startShown = $derived(has(startLabel) && !!startLink?.href);
	const endShown = $derived(has(endLabel) && !!endLink?.href);

	// The search link shows only while the site has a search page to lead to, and is marked as the current page there.
	const searchRoute = $derived(showSearch === true ? searchPage() : null);
	const onSearchPage = $derived(!!searchRoute && route(searchRoute) === current);
	// Only a header with something to fold away has a menu: the sections, search or a utility link. The action stays on
	// the nameplate's row at every width, so a button that would open nothing is left out.
	const hasMenu = $derived(groups.length > 0 || !!searchRoute || startShown || endShown);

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
		measureNav();
	}

	/** The open menu scrolls within what is left of the window under the masthead (and its notice) as it stands; with
	 * less room than one row and the panel's inset it lets go of the window and runs on down the page. */
	function measureNav() {
		if (!menu?.open || !nav) {
			cramped = false;
			return;
		}
		const win = nav.ownerDocument.defaultView;
		if (cramped) {
			// Back in the window only once it grows past the height that ran out of room.
			if (win.innerHeight <= crampedAt) return;
			cramped = false;
			void tick().then(measureNav);
			return;
		}
		const top = Math.max(0, nav.getBoundingClientRect().top);
		const style = win.getComputedStyle(nav);
		const inset = (parseFloat(style.paddingBlockStart) || 0) + (parseFloat(style.paddingBlockEnd) || 0);
		if (win.innerHeight - top < 44 + inset) {
			cramped = true;
			crampedAt = win.innerHeight;
			return;
		}
		nav.style.setProperty('--so-header-nav-top', `${top}px`);
	}

	// A section can end up at either edge when the row wraps. Keep its open list inside the masthead, even
	// when a translation, font change or resized window moves that section to another row.
	$effect(() => {
		if (openSub === null || !nav) return;
		const list = nav.querySelector(`[id="${subId(openSub)}"]`);
		if (!list) return;
		const row = nav;
		const fit = () => {
			list.style.removeProperty('--submenu-shift');
			if (getComputedStyle(list).position !== 'absolute') return;
			const bounds = row.getBoundingClientRect();
			const box = list.getBoundingClientRect();
			const shift = Math.max(bounds.left - box.left, Math.min(0, bounds.right - box.right));
			if (shift) list.style.setProperty('--submenu-shift', shift + 'px');
		};
		fit();
		const observer = new ResizeObserver(fit);
		observer.observe(row);
		observer.observe(list);
		return () => {
			observer.disconnect();
			list.style.removeProperty('--submenu-shift');
		};
	});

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
	 * page, or on that page to its search box. It works whenever the header links to search, whether or not a search link
	 * is in view (below desktop width both copies are folded away until the menu opens). A key the page has already
	 * used, or one held down, is left alone. Says whether it took the key.
	 */
	function searchKey(event) {
		const link = searchRoute ? [searchLink, searchMenuLink].find((el) => el?.isConnected) : null;
		if (!link || event.defaultPrevented || event.repeat || event.isComposing || event.altKey || event.shiftKey) return false;
		if (!(event.key === 'k' || event.key === 'K') || event.ctrlKey === event.metaKey) return false;
		const typing = event.composedPath().some((el) => el instanceof Element && el.matches('input, textarea, select, [contenteditable]:not([contenteditable="false"]), [role="textbox"], [role="combobox"], [role="searchbox"]'));
		const doc = link.ownerDocument;
		if (typing || [...doc.querySelectorAll('dialog[open], [aria-modal="true"]')].some(shown)) return false;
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
		// Search over the page leaves the masthead as it stands.
		if (finder?.contains(event.target)) return;
		// Focus on a part of a sticky masthead that may have scrolled away (anything but the navigation's own list)
		// shows the whole masthead while it stays there.
		revealed = !!header?.contains(event.target) && !event.target.closest?.('.so-header__list, .so-header__sub, .so-header__more');
	}

	/**
	 * Publishes how far down the window the header reaches while it stays at the top (0 when it scrolls away, is
	 * hidden or stays at the bottom) as --so-header-offset on the page root, which the theme's scroll margins add to.
	 * It reads the position the theme's styles (or a placement's own) give the header: a sticky header stays in view
	 * at its top inset, a fixed one where it is. First it measures how much of the header may scroll away as
	 * --so-header-lift on the header: the notice, and on a wide screen (where the navigation has its own row and the
	 * Menu button is not shown) the nameplate above the navigation too, so a sticky header is pinned that far above the
	 * window's top edge and only its navigation row stays, with the room above it that its own margin leaves below it.
	 */
	function publishOffset(el) {
		const edge = el.getBoundingClientRect().top;
		const notice = el.querySelector('.so-header__notice');
		const navRow = el.querySelector('.so-header__list');
		const menuShown = menu ? getComputedStyle(menu).display !== 'none' : true;
		const lifted = navRow && !menuShown ? navRow.getBoundingClientRect().top - edge - (parseFloat(getComputedStyle(navRow).marginBlockEnd) || 0) : notice ? notice.getBoundingClientRect().bottom - edge : 0;
		const lift = lifted > 0 ? lifted + 'px' : '';
		if (el.style.getPropertyValue('--so-header-lift') !== lift) {
			if (lift) el.style.setProperty('--so-header-lift', lift);
			else el.style.removeProperty('--so-header-lift');
		}
		const win = el.ownerDocument.defaultView;
		const style = getComputedStyle(el);
		const box = el.getBoundingClientRect();
		if (!menu?.open) tooTall = box.height - Math.max(0, lifted) > win.innerHeight / 2;
		const top = parseFloat(style.top);
		const inset = style.position === 'sticky' && Number.isFinite(top) ? top : style.position === 'fixed' ? box.top : NaN;
		const bottom = inset + box.height;
		const reach = box.height > 0 && inset < win.innerHeight - bottom ? Math.max(bottom, 0) : 0;
		const value = Math.ceil(reach) + 'px';
		const root = el.ownerDocument.documentElement;
		if (root.style.getPropertyValue('--so-header-offset') !== value) root.style.setProperty('--so-header-offset', value);
	}

	/** Marks a sticky header whose nameplate has scrolled away, from where it stands against its own top inset. */
	function markPinned(el) {
		const style = getComputedStyle(el);
		const top = parseFloat(style.top);
		pinned = style.position === 'sticky' && top < 0 && el.getBoundingClientRect().top <= top + 0.5;
	}

	// Measured again whenever the header changes size (the links wrap, the fonts load) or the window does, and when the
	// sticky setting changes its position without its size.
	$effect(() => {
		const el = header;
		if (!el) return;
		void sticky;
		void tooTall;
		const win = el.ownerDocument.defaultView;
		const pin = () => markPinned(el);
		const update = () => {
			publishOffset(el);
			pin();
			untrack(measureNav);
		};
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
		win.addEventListener('scroll', pin, { passive: true });
		return () => {
			observer.disconnect();
			win.removeEventListener('resize', resized);
			win.removeEventListener('scroll', pin);
			win.cancelAnimationFrame(frame);
			el.ownerDocument.documentElement.style.removeProperty('--so-header-offset');
			el.style.removeProperty('--so-header-lift');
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
			[link, searchLink, searchMenuLink, toggle].find((el) => el?.isConnected && shown(el))?.focus({ preventScroll: true });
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

<header class={['so-header', `so-header--surface-${surface}`, sticky && 'so-header--sticky', sticky && revealed && 'so-header--revealed', sticky && pinned && 'so-header--pinned', (cramped || tooTall) && 'so-header--cramped', live && 'so-header--live', so_o?.root, className]} id={so_id} data-search-ignore bind:this={header}>
	{#if noticeText}
		<p class={['so-header__notice', so_o?.notice]}>
			<span data-so-text={so_text?.('notice')}>{noticeText}</span>
			{#if noticeLinked}
				<SoLink data-so-text={so_text?.('noticeLabel')} link={noticeLink} data-siteorigin-event={noticeLink.event} onclick={chose} class="so-header__notice-link">{noticeLabel}</SoLink>
			{/if}
		</p>
	{/if}
	<div class={['so-header__inner', so_o?.container]}>
		<!-- The nameplate's start side: search as a magnifier, named "Search" for screen readers, and one utility link. -->
		{#if searchRoute || startShown}
			<div class="so-header__start">
				{#if searchRoute}
					<a class="so-header__search so-plain-link" href={resolve(searchRoute)} aria-current={onSearchPage ? 'page' : undefined} aria-haspopup={live && searchOver ? 'dialog' : undefined} onclick={openFinder} bind:this={searchLink}>
						<SoIcon name="search" class="so-header__search-icon" />
						<span class="so-visually-hidden" lang={textLang('searchButton')}>{text().searchButton}</span>
					</a>
				{/if}
				{#if startShown}
					<SoLink data-so-text={so_text?.('startLabel')} link={startLink} appearance="plain" aria-current={isCurrent(startLink) ? 'page' : undefined} data-siteorigin-event={startLink.event} onclick={chose} class="so-header__quiet">{startLabel}</SoLink>
				{/if}
			</div>
		{/if}
		<!-- Without a visible name or a logo's own words, the link is still named for screen readers. -->
		<a
			class={['so-header__brand', `so-header__brand--${logoSize}`, so_o?.nameplate]}
			href={resolve(home())}
			aria-label={nameShown || logoAlt ? undefined : name || text().home}
			lang={nameShown || logoAlt || name ? undefined : textLang('home')}
		>
			<span class="so-header__plate">
				{#if logo?.src}<SoImage image={nameShown ? { ...logo, decorative: true } : logo} eager class={['so-header__logo', so_o?.logo]} />{/if}
				{#if nameShown}<span data-so-text={so_text?.('siteName')} class={['so-header__name', so_o?.brand]}>{name}</span>
				{:else if !logo?.src}<span class={['so-header__name', so_o?.brand]} aria-hidden="true">{text().home}</span>{/if}
			</span>
		</a>
		<!-- The nameplate's end side: one utility link, then the action, which stays on this row at every width. -->
		{#if endShown || ctaShown}
			<div class="so-header__end">
				{#if endShown}
					<SoLink data-so-text={so_text?.('endLabel')} link={endLink} appearance="plain" aria-current={isCurrent(endLink) ? 'page' : undefined} data-siteorigin-event={endLink.event} onclick={chose} class="so-header__quiet">{endLabel}</SoLink>
				{/if}
				{#if ctaShown}
					<SoLink
						data-so-text={so_text?.('ctaLabel')}
						link={ctaLink}
						appearance={ctaStyle === 'secondary' ? 'secondary' : 'primary'}
						data-siteorigin-event={ctaLink.event}
						onclick={chose}
						class={['so-header__cta', so_o?.action]}>{ctaLabel}</SoLink
					>
				{/if}
			</div>
		{/if}
		{#if hasMenu}
			<!-- The browser says whether the menu is expanded, so the button's name stays the same either way. -->
			<details class="so-header__menu" hidden bind:this={menu} ontoggle={onMenuToggle}>
				<summary class="so-header__toggle" aria-controls="so-site-nav" bind:this={toggle}><span lang={textLang('menu')}>{text().menu}</span></summary>
			</details>
			<!-- Named by a hidden element rather than aria-label, so the name can be marked as English when it is. -->
			<nav id="so-site-nav" class="so-header__nav" aria-labelledby={navNameId} bind:this={nav}>
				<span id={navNameId} hidden lang={textLang('mainNav')}>{text().mainNav}</span>
				{#if groups.length}
					<ul class={['so-header__list', so_o?.navigation]}>
						{#each groups as { item, children } (item.id)}
							{#if children.length}
								<!-- A link with others under it keeps going to its own page; the button beside it shows and hides them. -->
								<li
									class={['so-header__item', 'so-header__group', (inSection(item.link) || children.some((c) => inSection(c.link))) && 'so-header__item--current']}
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
										<!-- Named for screen readers and seen as a chevron. The link's own name keeps the page's language; the
										     words around it may be English. -->
										<span class="so-visually-hidden">{#each fillParts(text().submenu, { link: item.label }) as part}{#if part.name || !textLang('submenu')}{part.text}{:else}<span lang={textLang('submenu')}>{part.text}</span>{/if}{/each}</span>
										<span class="so-header__chevron" aria-hidden="true"></span>
									</button>
									<ul id={subId(item.id)} class="so-header__sub" hidden={live ? openSub !== item.id : undefined} inert={live ? openSub !== item.id : undefined}>
										{#each children as child (child.id)}
											<li class={['so-header__item', inSection(child.link) && 'so-header__item--current']}>{@render menuLink(child)}</li>
										{/each}
									</ul>
								</li>
							{:else}
								<li class={['so-header__item', inSection(item.link) && 'so-header__item--current']}>{@render menuLink(item)}</li>
							{/if}
						{/each}
					</ul>
				{/if}
				<!-- Below desktop width the nameplate's sides fold into the menu after the sections, in the utility links'
				     voice: search as the magnifier and its word, then the utility links. -->
				{#if searchRoute || startShown || endShown}
					<ul class="so-header__more">
						{#if searchRoute}
							<li class="so-header__item">
								<a class="so-header__quiet so-header__search so-plain-link" href={resolve(searchRoute)} aria-current={onSearchPage ? 'page' : undefined} aria-haspopup={live && searchOver ? 'dialog' : undefined} onclick={openFinder} bind:this={searchMenuLink}>
									<SoIcon name="search" class="so-header__search-icon" />
									<span lang={textLang('searchButton')}>{text().searchButton}</span>
								</a>
							</li>
						{/if}
						{#if startShown}
							<li class="so-header__item">
								<SoLink data-so-text={so_text?.('startLabel')} link={startLink} appearance="plain" aria-current={isCurrent(startLink) ? 'page' : undefined} data-siteorigin-event={startLink.event} onclick={chose} class="so-header__quiet">{startLabel}</SoLink>
							</li>
						{/if}
						{#if endShown}
							<li class="so-header__item">
								<SoLink data-so-text={so_text?.('endLabel')} link={endLink} appearance="plain" aria-current={isCurrent(endLink) ? 'page' : undefined} data-siteorigin-event={endLink.event} onclick={chose} class="so-header__quiet">{endLabel}</SoLink>
							</li>
						{/if}
					</ul>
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
	/* The masthead: ink on the page's paper, the nameplate on its own row, the navigation under it, one hairline. */
	.so-header {
		position: relative;
		z-index: 50;
		container: masthead / inline-size;
		background: var(--so-color-background);
		color: var(--so-color-text);
	}
	/* Pinned by its navigation row: the notice and, on a wide screen, the nameplate scroll away above it. */
	.so-header:where(.so-header--sticky) {
		position: sticky;
		top: calc(-1 * var(--so-header-lift, 0px));
	}
	/* A keyboard visitor who reaches the notice, the nameplate, search or the action brings the whole masthead back
	 * into view, so the focused control is never above the window. */
	.so-header:where(.so-header--sticky.so-header--revealed) {
		top: 0;
	}
	.so-header:where(.so-header--cramped) {
		position: relative;
		top: auto;
	}
	/* Until the script can measure the room, a phone menu opened early runs down the page rather than under a pinned
	 * masthead (the media query keeps the desktop masthead pinned). */
	@media (max-width: 1023.98px) {
		.so-header:where(:not(.so-header--live):has(.so-header__menu[open])) {
			position: relative;
			top: auto;
		}
	}
	.so-header:where(.so-header--surface-surface) {
		background: var(--so-color-surface);
	}
	.so-header:where(.so-header--surface-subtle) {
		background: var(--so-color-surface-alt);
	}
	.so-header:where(.so-header--surface-inverse) {
		--so-surface-ink: var(--so-color-on-inverse);
		--so-surface-ink-text: var(--so-color-inverse);
		--so-surface-ink-hover: color-mix(in srgb, var(--so-color-on-inverse) 88%, var(--so-color-inverse));
		/* As on a dark section: a plain link answers the pointer in the accent red the theme sets on dark (REVIEW.md D9). */
		--so-surface-link-hover: var(--so-color-accent);
		background: var(--so-color-inverse);
		color: var(--so-color-on-inverse);
	}

	/* The notice: one quiet strip above the nameplate, on the alternate paper. */
	.so-header__notice {
		margin: 0;
		padding: var(--so-space-xs) var(--so-container-gutter);
		background: var(--so-color-surface-alt);
		color: var(--so-color-text);
		font-family: var(--so-text-small-family);
		font-size: var(--so-text-small-size);
		line-height: var(--so-text-small-line-height);
		text-align: start;
		text-wrap: pretty;
		/* A light strip even under a dark header: its links and focus ring take the light ground's colours. */
		--so-surface-ink: initial;
		--so-surface-ink-text: initial;
		--so-surface-ink-hover: initial;
		--so-surface-link-hover: initial;
		padding-inline: max(var(--so-container-gutter), calc((100% - 64ch) / 2));
	}
	/* From tablet width the notice centres on the masthead's axis; on a phone it shares the nameplate's start edge. */
	@media (min-width: 768px) {
		.so-header__notice {
			text-align: center;
			text-wrap: balance;
		}
	}
	:where(.so-header__notice) :global(.so-header__notice-link) {
		margin-inline-start: 0.5em;
		color: inherit;
		font-weight: var(--so-text-h3-weight);
		text-decoration: underline;
		text-decoration-color: color-mix(in srgb, currentColor 72%, transparent);
		text-underline-offset: 0.2em;
	}
	/* A linked notice wraps the action as a unit. Its full touch target stays inside the strip. */
	@media (max-width: 767.98px), (any-pointer: coarse) {
		.so-header__notice:where(:has(:global(.so-header__notice-link))) {
			display: flex;
			flex-wrap: wrap;
			align-items: center;
			gap: var(--so-space-xs);
			padding-block: var(--so-space-xs);
			/* With less padding than this the strip still holds the link's whole target. */
			min-height: 44px;
		}
		:where(.so-header__notice) :global(.so-header__notice-link) {
			position: relative;
			display: inline-flex;
			align-items: center;
			min-height: 44px;
			min-width: 44px;
			margin-inline-start: 0;
			margin-block: calc(-1 * var(--so-space-xs));
		}
	}
	@media (min-width: 768px) and (any-pointer: coarse) {
		.so-header__notice {
			justify-content: center;
		}
	}

	/* On a phone the nameplate's row holds the name, the action and the Menu button (REVIEW.md D13). The Menu button
	 * keeps its label on one line; then the name comes first: its column grows to the whole name before the action's
	 * grows past its longest word, so the action's label wraps before the name does, and even a single long word can break
	 * before it pushes the menu off the page. */
	.so-header__inner {
		position: relative;
		display: grid;
		grid-template-columns: minmax(0, max-content) minmax(min-content, 1fr) max-content;
		grid-template-areas: 'brand end menu' 'nav nav nav';
		align-items: center;
		column-gap: var(--so-space-md);
		max-width: calc(var(--so-container-content) + 2 * var(--so-container-gutter));
		margin-inline: auto;
		padding-inline: var(--so-container-gutter);
	}
	/* The one hairline, under the whole masthead, inside the page's measure. It hangs just below the masthead's edge, over
	 * the page: a line on paper, and lost in the ink of a page that opens on the dark ground, which draws its own edge. */
	.so-header__inner::after {
		content: '';
		grid-column: 1 / -1;
		position: absolute;
		inset-block-start: 100%;
		/* From the grid's own edges, which already stand inside the gutters. */
		inset-inline: 0;
		border-block-end: var(--so-border-column, 1px solid color-mix(in srgb, currentColor 22%, transparent));
	}

	/* On the dark ground there is no line: over a page that opens on the same ground the two are one sheet. */
	.so-header__inner:where(.so-header--surface-inverse *)::after {
		content: none;
	}

	/* The nameplate: the site's name in the headline face, as large as a page title on a wide screen. */
	.so-header__brand {
		grid-area: brand;
		justify-self: start;
		display: inline-flex;
		align-items: center;
		min-width: 0;
		min-height: 44px;
		/* Room above and below the row's controls on a phone, so they never touch the hairline (REVIEW.md D2). */
		padding-block: var(--so-space-lg);
		color: inherit;
		text-decoration: none;
	}
	.so-header__plate {
		display: inline-flex;
		align-items: center;
		gap: var(--so-space-sm);
		min-width: 0;
	}
	/* The focus ring fits the name and logo, clear of the page's top edge and the hairline; the whole padded link
	 * stays the target. */
	.so-header__brand:where(:focus-visible) {
		outline: none;
	}
	.so-header__plate:where(.so-header__brand:focus-visible *) {
		outline: 2px solid var(--so-surface-ink, var(--so-color-focus));
		outline-offset: var(--so-space-2xs);
	}
	.so-header__name {
		font-family: var(--so-font-display);
		font-size: var(--so-text-h3-size);
		font-weight: var(--so-text-h3-weight);
		line-height: var(--so-text-h3-line-height);
		letter-spacing: var(--so-text-h3-tracking);
		min-width: 0;
		overflow-wrap: anywhere;
		hyphens: auto;
	}
	:where(.so-header__brand--small) :global(.so-header__logo) {
		height: 28px;
		width: auto;
	}
	:where(.so-header__brand--medium) :global(.so-header__logo) {
		height: 40px;
		width: auto;
	}
	:where(.so-header__brand--large) :global(.so-header__logo) {
		height: 56px;
		width: auto;
	}

	/* A wordmark keeps its shape when the plate is narrower than its natural width. A mark beside a name
	 * gives the name room first, at every logo size and at a height the author sets. */
	:where(.so-header__plate) :global(.so-header__logo) {
		min-width: 0;
		max-width: 100%;
		object-fit: contain;
	}
	:where(.so-header__plate:has(.so-header__name)) :global(.so-header__logo) {
		max-width: 25%;
		flex-shrink: 0;
	}

	/* The nameplate's two sides, each centred on the nameplate's height: search and a utility link at the start, a
	 * utility link and the action at the end, spaced as the section links are (REVIEW.md D13). */
	.so-header__start {
		grid-area: start;
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-self: start;
		column-gap: var(--so-space-xl);
		min-width: 0;
	}
	.so-header__end {
		grid-area: end;
		display: flex;
		align-items: center;
		justify-content: end;
		justify-self: end;
		column-gap: var(--so-space-xl);
		min-width: 0;
	}

	/* The Menu button and the section links share the labels' voice: Libre Franklin in tracked capitals at 650. */
	.so-header__toggle,
	:where(.so-header__nav) :global(.so-header__link) {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
		color: inherit;
		font-family: var(--so-text-eyebrow-family);
		font-size: var(--so-text-small-size);
		font-weight: var(--so-text-eyebrow-weight);
		letter-spacing: var(--so-text-eyebrow-tracking);
		text-transform: var(--so-text-eyebrow-transform);
		text-decoration: none;
	}
	/* Search and the utility links are set apart from the section row by case and weight together (REVIEW.md D13):
	 * the same face and size, in sentence case at its regular weight with no tracking, so a reader sees the sections as
	 * one row and these as the masthead's errands. They answer the pointer in red alone, as every link outside prose and
	 * the section row does (D9). */
	.so-header__search,
	:where(.so-header__start, .so-header__end, .so-header__more) :global(.so-header__quiet) {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
		color: inherit;
		font-family: var(--so-text-small-family);
		font-size: var(--so-text-small-size);
		font-weight: var(--so-text-small-weight);
		letter-spacing: var(--so-text-small-tracking);
		text-transform: none;
		text-decoration: none;
	}
	/* Search is the magnifier the reader looks for, its ink about twice the capitals beside it (2.4cap of box, whose ink
	 * is 0.82 of it), so it reads as a control and not as a word link; its name is for screen readers. On the masthead
	 * its 44 px target is centred on the icon and the icon's start sits on the container's edge. */
	:where(.so-header__search) :global(.so-header__search-icon) {
		flex: none;
		inline-size: 2.4cap;
		block-size: 2.4cap;
	}
	.so-header__search:where(.so-header__start > *) {
		justify-content: center;
		min-inline-size: 44px;
		margin-inline-start: calc((2.4cap - 44px) / 2);
	}
	/* A short page name ("Data") is still a fingertip wide. */
	:where(.so-header__nav) :global(.so-header__link) {
		min-inline-size: 44px;
	}
	.so-header__search:where([aria-current='page']) {
		color: var(--so-surface-ink, var(--so-color-brand));
	}

	/* The Menu button: square, outlined, shown below desktop width only. */
	.so-header__menu {
		grid-area: menu;
	}
	.so-header__toggle {
		padding-inline: var(--so-space-md);
		border: 1px solid color-mix(in srgb, currentColor 64%, transparent);
		cursor: pointer;
		list-style: none;
		user-select: none;
	}
	.so-header__toggle::-webkit-details-marker {
		display: none;
	}
	@media (hover: hover) {
		.so-header__toggle:where(:hover) {
			background: color-mix(in srgb, currentColor 6%, transparent);
		}
	}
	.so-header__toggle:where(:active) {
		background: color-mix(in srgb, currentColor 12%, transparent);
	}
	.so-header__toggle:where(.so-header__menu[open] > *) {
		border-color: currentColor;
		background: color-mix(in srgb, currentColor 10%, transparent);
	}

	.so-header__nav {
		grid-area: nav;
	}
	.so-header__list {
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.so-header__item {
		margin: 0;
	}
	/* One underline for every state of a section link: the page the visitor is on, a link under the pointer and one
	 * being pressed all show the same 2 px rule at the same depth, so a current link under the pointer shows one rule,
	 * not two. The base stylesheet's hover and pressed underline on plain links reads these three; the section row is
	 * the one place outside prose where a link underlines (REVIEW.md D9). */
	.so-header__nav {
		--so-plain-link-rule: 2px;
		--so-plain-link-offset: 0.5em;
	}
	.so-header__list {
		--so-plain-link-line: underline;
	}
	/* The page the visitor is on is marked by colour, and in the section row by the same rule. */
	:where(.so-header__nav) :global(.so-header__link:where([aria-current='page'], .so-header__item--current > *)) {
		color: var(--so-surface-ink, var(--so-color-brand));
	}
	/* A utility link has no rule, so its weight marks it too, for a look whose brand colour is its ink. */
	:where(.so-header__start, .so-header__end, .so-header__more) :global(.so-header__quiet:where([aria-current='page'])) {
		font-weight: 600;
		color: var(--so-surface-ink, var(--so-color-brand));
	}
	:where(.so-header__list) :global(a.so-header__link:where([aria-current='page'], .so-header__item--current > *)) {
		text-decoration: underline;
		text-decoration-thickness: var(--so-plain-link-rule);
		text-underline-offset: var(--so-plain-link-offset);
	}

	/* A link with others under it: the link, then a chevron button that opens them. */
	.so-header__group {
		position: relative;
		display: flex;
		flex-wrap: wrap;
		align-items: center;
	}
	.so-header__sub-toggle:where(:not([hidden])) {
		display: inline-grid;
	}
	.so-header__sub-toggle {
		place-items: center;
		min-width: 44px;
		min-height: 44px;
		padding: 0;
		border: 0;
		background: none;
		color: inherit;
		cursor: pointer;
	}
	/* A small solid caret, the same both ways round, turned over while its submenu is open. */
	.so-header__chevron {
		width: 0.6em;
		height: 0.36em;
		background: currentColor;
		clip-path: polygon(0 0, 100% 0, 50% 100%);
	}
	.so-header__chevron:where([aria-expanded='true'] > *) {
		transform: rotate(180deg);
	}
	.so-header__sub {
		margin: 0;
		padding: 0;
		list-style: none;
	}

	/* The action: the masthead's one button, at the end of the nameplate's row at every width, outlined by default
	 * (ctaStyle secondary) so it reads as the masthead's one action without outweighing the nameplate; the core
	 * button's size and type are kept (REVIEW.md D13, D17). A long label wraps between its words rather than squeezing
	 * the nameplate. */
	:where(.so-header__end) :global(.so-header__cta) {
		min-inline-size: 44px;
		max-inline-size: 100%;
		white-space: normal;
		text-wrap: balance;
		overflow-wrap: break-word;
		hyphens: auto;
	}

	/* Below desktop width: the nameplate, the action and the Menu button (REVIEW.md D13); the sections, then search and
	 * the utility links in their own voice, open under them as a list of rows. */
	@media (max-width: 1023.98px) {
		.so-header__start {
			display: none;
		}
		:where(.so-header__end) :global(.so-header__quiet) {
			display: none;
		}
		.so-header__more {
			display: grid;
			margin: var(--so-space-xs) 0 0;
			padding: 0;
			list-style: none;
		}
		:where(.so-header__more) :global(.so-header__quiet) {
			display: flex;
			column-gap: var(--so-space-xs);
			min-height: 48px;
		}
		.so-header__menu {
			display: block;
		}
		/* It scrolls, so it clips at its edges: space.xs inside each side and above the first row, given back outside,
		 * holds a link's focus ring (2 px at a 3 px offset) while the labels keep to the grid's edge and their rows. */
		.so-header__nav {
			max-height: calc(100dvh - var(--so-header-nav-top, 6rem));
			overflow-y: auto;
			margin-inline: calc(-1 * var(--so-space-xs));
			margin-block-start: calc(-1 * var(--so-space-xs));
			padding-inline: var(--so-space-xs);
			padding-block: var(--so-space-xs) var(--so-space-lg);
		}
		.so-header__nav:where(.so-header--cramped *, .so-header:not(.so-header--live) *) {
			max-height: none;
		}
		.so-header__nav:where(.so-header__menu:not([open]) ~ *) {
			display: none;
		}
		.so-header__list {
			display: grid;
		}
		/* Open, the menu is the publication's contents page: each section a headline in the nameplate's face, in its own
		 * case, with the errands under them in the small voice. The page the visitor is on is marked by colour alone. */
		:where(.so-header__nav) :global(.so-header__link) {
			flex: 1;
			min-height: 48px;
			padding-block: var(--so-space-2xs);
			font-family: var(--so-text-h2-family);
			font-size: var(--so-text-h2-size);
			font-weight: var(--so-text-h2-weight);
			line-height: var(--so-text-h2-line-height);
			letter-spacing: var(--so-text-h2-tracking);
			text-transform: none;
			overflow-wrap: anywhere;
		}
		/* A section's own pages are a size down, in the plain weight. */
		:where(.so-header__nav .so-header__sub) :global(.so-header__link) {
			font-size: var(--so-text-h3-size);
			font-weight: var(--so-text-body-weight);
		}
		.so-header__list {
			--so-plain-link-line: none;
		}
		:where(.so-header__list) :global(a.so-header__link:where([aria-current='page'], .so-header__item--current > *)) {
			text-decoration: none;
		}
		.so-header__more:where(.so-header__list + *) {
			margin-block-start: var(--so-space-md);
		}
		.so-header__sub {
			flex-basis: 100%;
			padding-inline-start: var(--so-space-md);
		}
		.so-header__sub-toggle {
			min-width: 44px;
		}
	}

	/* On a phone the action gives up room before the nameplate does: its sides tighten to the button's own block
	 * padding. */
	@media (max-width: 767.98px) {
		.so-header__inner {
			column-gap: var(--so-space-sm);
		}
		.so-header__plate {
			gap: var(--so-space-xs);
		}
		/* Room for a long label on three lines beside a long name, which would otherwise take all there is to spare. */
		.so-header__end {
			min-inline-size: min(6.25rem, 32vw);
			max-inline-size: 38vw;
		}
		:where(.so-header__end) :global(.so-header__cta) {
			padding-inline: 0.7em;
		}
	}
	/* On the narrowest phones the row closes up round a name that is one long word, so it sits whole beside the action
	 * and Menu; a longer word still breaks before the page would scroll sideways. */
	@media (max-width: 359.98px) {
		.so-header__inner {
			column-gap: var(--so-space-xs);
		}
		.so-header__name {
			font-size: calc(var(--so-text-h3-size) * 0.9);
		}
		.so-header__toggle,
		:where(.so-header__end) :global(.so-header__cta) {
			padding-inline: 0.5em;
			letter-spacing: var(--so-text-small-tracking);
		}
	}

	@media (min-width: 768px) {
		.so-header__name {
			font-family: var(--so-font-display);
			font-size: var(--so-text-h2-size);
			font-weight: var(--so-text-h2-weight);
			line-height: var(--so-text-h2-line-height);
			letter-spacing: var(--so-text-h2-tracking);
		}
	}

	/* Tablet: the nameplate already sets at the page-title size, so it centres between two ears (the Menu toggle at the
	 * start, the action at the end) on the axis the page fronts below it use. A phone keeps one start edge. */
	@media (min-width: 768px) and (max-width: 1023.98px) {
		/* Each ear keeps its control's room, so a long name wraps between them instead of squeezing either. */
		.so-header__inner {
			grid-template-columns: minmax(max-content, 1fr) minmax(0, max-content) minmax(min-content, 1fr);
			grid-template-areas: 'menu brand end' 'nav nav nav';
		}
		.so-header__brand {
			justify-self: center;
			text-align: center;
			text-wrap: balance;
		}
		.so-header__menu {
			justify-self: start;
		}
		/* The open menu takes the row's width and never sets it, so a long link wraps rather than widening the ears. */
		.so-header__nav {
			inline-size: 0;
			min-inline-size: calc(100% + 2 * var(--so-space-xs));
		}
		/* Room for a long label on two lines. */
		.so-header__end {
			min-inline-size: min(8.25rem, 30vw);
			max-inline-size: 30vw;
		}
	}

	/*
	 * Desktop: the nameplate centred between its two sides, the section row beneath it, then the hairline. The row's
	 * spacing is measured from the type (REVIEW.md D2): space.2xl above the nameplate's glyphs and from them to the row's,
	 * and space.xl from the row's glyphs to the hairline (space.lg of it the row's own, the rest given up while pinned),
	 * so the masthead is unhurried, and with one rule below and open space above the row reads as a line of its own
	 * between the name and the rule, not one seated on the rule. The name, each section link and each utility link are trimmed to their capitals and baseline (text-box), so their boxes
	 * are their glyphs and a side centred on the row centres on the name's capitals; each link keeps a 44 px target by
	 * padding half of what its capitals leave (44px - 1cap) above and below, and the row gives that padding back in its
	 * margins. Without text-box the gaps open by the lines' leading.
	 */
	@media (min-width: 1024px) {
		.so-header__inner {
			grid-template-columns: minmax(0, 1fr) minmax(0, max-content) minmax(0, 1fr);
			grid-template-areas: 'start brand end' 'nav nav nav';
		}
		/* The name's glyphs with space.2xl above and below them, so the sides, centred on the row, centre on the name. */
		.so-header__brand {
			justify-self: center;
			padding-block: var(--so-space-2xl);
			/* A long name wraps short of the sides rather than running under them. */
			max-width: min(38rem, 54vw);
			text-align: center;
			text-wrap: balance;
		}
		.so-header__name {
			text-box: trim-both cap alphabetic;
		}
		.so-header__nav {
			grid-area: nav;
			padding-block-end: calc(var(--so-space-xl) - var(--so-space-lg));
		}
		/* Pinned, the row keeps space.lg above and below its glyphs, a step under its room at rest. The header gives the
		 * difference to its own margin at the same pace, so the page under it never moves (REVIEW.md D2). */
		.so-header:where(.so-header--pinned:has(.so-header__list)) {
			margin-block-end: calc(var(--so-space-xl) - var(--so-space-lg));
		}
		.so-header__nav:where(.so-header--pinned *) {
			padding-block-end: 0;
		}
		/* The sections centred under the name, above the masthead's one hairline. The row is set in the links' face, so
		 * its cap unit is theirs. */
		.so-header__list {
			display: flex;
			flex-wrap: wrap;
			justify-content: center;
			column-gap: var(--so-space-xl);
			margin-block: calc((1cap - 44px) / 2) calc(var(--so-space-lg) + (1cap - 44px) / 2);
			font-family: var(--so-text-eyebrow-family);
			font-size: var(--so-text-small-size);
		}
		:where(.so-header__list > li) > :global(.so-header__link),
		:where(.so-header__start, .so-header__end) :global(.so-header__quiet) {
			display: block;
			min-height: 44px;
			min-width: 44px;
			padding-block: calc((44px - 1cap) / 2);
			text-box: trim-both cap alphabetic;
		}
		.so-header__more {
			display: none;
		}
		/* With a submenu, the chevron button narrows where every pointer is fine; any coarse one keeps 44 px (below). */
		.so-header__sub-toggle {
			min-width: 28px;
		}
		/* A submenu drops below its link as the one floating surface: opaque paper, a hairline and the faint shadow. */
		.so-header__sub {
			--so-surface-ink: initial;
			--so-surface-ink-text: initial;
			--so-surface-ink-hover: initial;
			--so-surface-link-hover: initial;
			position: absolute;
			inset-block-start: 100%;
			inset-inline-start: calc(-1 * var(--so-space-md));
			z-index: 2;
			min-width: min(15rem, 50vw);
			max-width: min(22rem, 50vw);
			max-height: 60dvh;
			overflow-y: auto;
			translate: var(--submenu-shift, 0px) 0;
			padding-block: var(--so-space-xs);
			background: var(--so-color-background);
			color: var(--so-color-text);
			border: 1px solid var(--so-color-border);
			box-shadow: var(--so-shadow-md);
		}
		/* Before the script can fit the list, open the last section back towards the row. */
		.so-header__sub:where(.so-header__group:last-child:not(:first-child) > .so-header__sub-toggle[hidden] ~ *) {
			inset-inline: auto calc(-1 * var(--so-space-md));
		}
		:where(.so-header__sub) :global(.so-header__link) {
			outline-offset: calc(-1 * var(--so-space-2xs));
			display: flex;
			padding-inline: var(--so-space-md);
		}
		:where(.so-header__group:not(:has(> :global(a))) > .so-header__sub-toggle[hidden] ~ .so-header__sub) :global(.so-header__link) {
			padding-inline: 0;
		}
		/* Until the script starts, a submenu opens under the keyboard or the pointer instead of lying open; once it
		 * runs, the button alone opens it, so what shows is always what works. */
		.so-header__sub:where(.so-header__sub-toggle[hidden] ~ *) {
			display: none;
		}
		.so-header__sub:where(.so-header__group:has(> :global(a)):focus-within > .so-header__sub-toggle[hidden] ~ *) {
			display: block;
		}
		/* A link with nowhere to go has no way in from the keyboard until the script starts, so until then the links
		 * under it sit in the row after it. */
		.so-header__sub:where(.so-header__group:not(:has(> :global(a))) > .so-header__sub-toggle[hidden] ~ *) {
			position: static;
			display: flex;
			flex-wrap: wrap;
			column-gap: var(--so-space-lg);
			min-width: 0;
			max-width: none;
			max-height: none;
			overflow: visible;
			margin-inline-start: var(--so-space-lg);
			padding: 0;
			border: 0;
			background: none;
			box-shadow: none;
			color: inherit;
			--so-surface-ink: inherit;
			--so-surface-ink-text: inherit;
			--so-surface-ink-hover: inherit;
			--so-surface-link-hover: inherit;
		}
	}
	/* The row and the header's margin change together, so their sum is the same in every frame. */
	@media (min-width: 1024px) and (prefers-reduced-motion: no-preference) {
		.so-header:where(.so-header--sticky) {
			transition: margin-block-end 150ms cubic-bezier(0.2, 0, 0, 1);
		}
		.so-header__nav {
			transition: padding-block-end 150ms cubic-bezier(0.2, 0, 0, 1);
		}
	}
	/* When a visitor enlarges the type there may be less than a word of room for the name. Give the
	 * controls their own line and let them wrap in reading order on the narrowest screens. */
	@container masthead (max-width: 19rem) {
		.so-header__inner {
			grid-template-columns: minmax(0, 1fr) auto;
			grid-template-areas: 'brand brand' 'end menu' 'nav nav';
		}
		.so-header__end {
			min-inline-size: 0;
			max-inline-size: 100%;
			justify-self: start;
		}
		.so-header__menu,
		.so-header__end:where(:has(:global(.so-header__cta))) {
			margin-block-end: var(--so-space-md);
		}
		.so-header__toggle,
		:where(.so-header__end) :global(.so-header__cta) {
			padding-inline: 0.35em;
			letter-spacing: var(--so-text-small-tracking);
			overflow-wrap: anywhere;
		}
	}
	@container masthead (max-width: 12.5rem) {
		.so-header__inner {
			grid-template-columns: minmax(0, 1fr);
			grid-template-areas: 'brand' 'end' 'menu' 'nav';
		}
		.so-header__end {
			justify-self: stretch;
		}
		.so-header__toggle,
		:where(.so-header__end) :global(.so-header__cta) {
			justify-content: center;
			width: 100%;
		}
	}

	/* Any coarse pointer, a touch-capable desktop's included, keeps the 44 px chevron. */
	@media (min-width: 1024px) and (any-pointer: coarse) {
		.so-header__sub-toggle {
			min-width: 44px;
		}
	}
	/* In high contrast the chevron still needs a visible shape and the current page a mark of its own. */
	@media (forced-colors: active) {
		.so-header__chevron {
			forced-color-adjust: none;
			background: ButtonText;
		}
		:where(.so-header__list) :global(.so-header__link:where([aria-current='page'], .so-header__item--current > *)) {
			text-decoration: underline;
		}
	}
	/* On paper the masthead is the name alone, as the theme's print rules leave the navigation and search. */
	@media print {
		.so-header__start,
		.so-header__end {
			display: none;
		}
	}
	@media (min-width: 1024px) and (hover: hover) {
		.so-header__sub:where(.so-header__group:has(> :global(a)):hover > .so-header__sub-toggle[hidden] ~ *) {
			display: block;
		}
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
		border: 1px solid color-mix(in srgb, currentColor 64%, transparent);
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
		background: none;
		color: var(--so-color-text);
		text-decoration: underline;
		text-decoration-color: var(--so-color-brand);
		text-decoration-thickness: 2px;
		text-underline-offset: 0.18em;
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
