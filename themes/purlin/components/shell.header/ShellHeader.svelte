<script>
	/** The name, service area and phone number share a sign. The menu uses a native disclosure on narrow screens.
	 * Each submenu keeps its own trigger and stays reachable before the script loads. Studio also uses these
	 * hooks for search, section offsets and the controls it adds beside the menu. */
	import { onMount, tick } from 'svelte';
	import { afterNavigate, beforeNavigate } from '$app/navigation';
	import { page } from '$app/state';
	import { resolve } from '$app/paths';
	import { has } from '../runtime/util.js';
	import SoImage from '../runtime/Image.svelte';
	import SoLink from '../runtime/Link.svelte';
	import { searchSite, searchWords } from '../runtime/site-search.js';
	import { fill, fillParts, visitorHome, visitorLanguage, visitorSearch, visitorText, visitorTextLang } from '../runtime/visitor-text.js';

	let {
		siteName = 'Site name',
		logo = { src: null, alt: '' },
		showSiteName = true,
		logoSize = 'medium',
		links = [],
		ctaLabel = '',
		ctaLink = null,
		ctaStyle = 'primary',
		showSearch = false,
		searchLayout = 'page',
		searchSide = 'right',
		searchTop = 'below',
		notice = '',
		noticeLabel = '',
		noticeLink = null,
		// A reminder for the author (Project health reads it); the header shows the notice until it is cleared.
		noticeEndDate: _noticeEndDate = '',
		arrangement = 'strip',
		surface = 'background',
		sticky = true,
		so_text,
		so_editing,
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
	let tall = $state(false);

	// A link marked to show under the link above joins the submenu of the nearest top-level link before it; one with
	// none before it stays at the top level.
	const groups = $derived.by(() => {
		const out = [];
		for (const item of Array.isArray(links) ? links : []) {
			if (item?.sub === true && out.length) out[out.length - 1].children.push(item);
			else out.push({ item, children: [] });
		}
		// A cleared label must not leave an unnamed link or a submenu with no visible way in.
		if (so_editing) return out;
		return out.flatMap(({ item, children }) => {
			const named = children.filter((child) => has(child.label));
			return has(item.label) ? [{ item, children: named }] : named.map((child) => ({ item: child, children: [] }));
		});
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

	// The notice's words show its line, so clearing them removes it. Its link stands on that line in the two arrangements
	// that have one for it, and in the bar itself in the others, where it needs no words beside it.
	const noticeText = $derived(typeof notice === 'string' ? notice.trim() : '');
	const callInBar = $derived(!['strip', 'below'].includes(arrangement));
	const linkReady = $derived(has(noticeLabel) && !!noticeLink?.href);
	const noticeLinked = $derived(!!noticeText && linkReady && !callInBar);
	const callShown = $derived(callInBar && linkReady);
	const ctaShown = $derived(has(ctaLabel) && !!ctaLink?.href);
	// "Outlined on the home page" leaves the home page's hero the one filled button on its first screen, and quietens the
	// action on the page it leads to; every other page keeps the filled header action.
	const ctaOutlined = $derived(ctaStyle === 'secondary' || (ctaStyle === 'home-secondary' && (current === '/' || isCurrent(ctaLink))));
	// Only a header with links or an action has a menu: a button that opens nothing is left out.
	const hasMenu = $derived(groups.length > 0 || ctaShown);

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
		const notice = el.querySelector(':scope > .so-header__notice:first-child');
		const noticeHeight = notice ? notice.getBoundingClientRect().bottom - el.getBoundingClientRect().top + 'px' : '';
		if (el.style.getPropertyValue('--so-header-notice') !== noticeHeight) {
			if (noticeHeight) el.style.setProperty('--so-header-notice', noticeHeight);
			else el.style.removeProperty('--so-header-notice');
		}
		const win = el.ownerDocument.defaultView;
		const box = el.getBoundingClientRect();
		// A wrapping name or extra menu rows must never pin most of a small window behind the header.
		tall = box.height - (parseFloat(noticeHeight) || 0) > win.innerHeight * 0.4;
		const style = getComputedStyle(el);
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
		void tall;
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

<header class={['so-header', `so-header--surface-${surface}`, `so-header--${arrangement}`, sticky && !tall && 'so-header--sticky', so_o?.root, className]} id={so_id} data-search-ignore bind:this={header}>
	{#if noticeText && arrangement !== 'below'}{@render noticeLine()}{/if}
	<div class={['so-header__inner', so_o?.container]}>
		<!-- Without a visible name or a logo's own words, the link is still named for screen readers. -->
		<a
			class={['so-header__brand', `so-header__brand--${logoSize}`]}
			href={resolve(home())}
			aria-label={nameShown || logoAlt ? undefined : name || text().home}
			lang={nameShown || logoAlt || name ? undefined : textLang('home')}
		>
			{#if logo?.src}<SoImage image={nameShown ? { ...logo, decorative: true } : logo} eager class={['so-header__logo', so_o?.logo]} />{/if}
			{#if nameShown}<span data-so-text={so_text?.('siteName')} class={['so-header__name', so_o?.brand]}>{name}</span>
			{:else if !logo?.src}<span class={['so-header__name', so_o?.brand]}>{text().home}</span>{/if}
		</a>
		{#if callShown && ['stacked', 'plate'].includes(arrangement)}{@render callLink()}{/if}
		{#if searchRoute}
			<a class="so-header__search" href={resolve(searchRoute)} aria-current={onSearchPage ? 'page' : undefined} aria-haspopup={live && searchOver ? 'dialog' : undefined} onclick={openFinder} bind:this={searchLink}>
				<span lang={textLang('searchLink')}>{text().searchLink}</span>
			</a>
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
					<ul class="so-header__list">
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
										{#each fillParts(text().submenu, { link: item.label }) as part}{#if part.name || !textLang('submenu')}{part.text}{:else}<span lang={textLang('submenu')}>{part.text}</span>{/if}{/each}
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
					<SoLink
						data-so-text={so_text?.('ctaLabel')}
						link={ctaLink}
						appearance={ctaOutlined ? 'secondary' : 'primary'}
						data-siteorigin-event={ctaLink.event}
						onclick={chose}
						class={['so-header__cta', so_o?.action]}>{ctaLabel}</SoLink
					>
				{/if}
			</nav>
		{/if}
		{#if callShown && ['bar', 'centered'].includes(arrangement)}{@render callLink()}{/if}
	</div>
	{#if noticeText && arrangement === 'below'}{@render noticeLine()}{/if}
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

<!-- The notice on a line of its own, its link at the end. -->
{#snippet noticeLine()}
	<p class={['so-header__notice', so_o?.notice]}>
		<span data-so-text={so_text?.('notice')}>{noticeText}</span>
		{#if noticeLinked}
			<SoLink data-so-text={so_text?.('noticeLabel')} link={noticeLink} data-siteorigin-event={noticeLink.event} onclick={chose} class={['so-header__notice-link', so_o?.noticeAction]}>{noticeLabel}</SoLink>
		{/if}
	</p>
{/snippet}

<!-- The notice's link in the bar itself: where there is no room for the number a phone keeps its handset, named in full. -->
{#snippet callLink()}
	<SoLink link={noticeLink} appearance="plain" data-siteorigin-event={noticeLink.event} onclick={chose} class={['so-header__call', so_o?.call]}><span class="so-header__call-text" data-so-text={so_text?.('noticeLabel')}>{noticeLabel}</span></SoLink>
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
	 * Purlin's header: a utility line (the notice: service area, hours, a phone link) over one flat bar of brand, links and
	 * the main action. From 1024 px the links sit inline, and a link's submenu is a small raised panel; below it the
	 * links fold into an opaque panel under the bar, opened by the Menu button.
	 */
	.so-header {
		--so-header-sub-toggle: 28px;
		--so-header-handset: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath d='M6.6 2.5 9.3 2l2 5.2-2.2 1.9a14 14 0 0 0 5.8 5.8l1.9-2.2 5.2 2-.5 2.7c-.3 2-2 3.500-4 3.400C9.300 20.300 3.700 14.700 3.200 6.500c-.1-2 1.400-3.700 3.400-4z'/%3E%3C/svg%3E");
		/* Its own light ground: the theme's colours for what is drawn straight on it. */
		--so-surface-ink: initial;
		--so-surface-ink-text: initial;
		--so-surface-ink-hover: initial;
		--so-surface-ink-secondary: initial;
		--so-surface-ink-secondary-edge: initial;
		position: relative;
		z-index: 50;
		border-block-end: 1px solid var(--so-color-border);
		background: var(--so-color-surface);
		color: var(--so-color-text);
	}
	.so-header:where(.so-header--surface-background) { background: var(--so-color-background); }
	.so-header:where(.so-header--surface-subtle) { background: var(--so-color-surface-alt); }
	.so-header:where(.so-header--surface-inverse) {
		--so-surface-ink: var(--so-color-on-inverse);
		--so-surface-ink-text: var(--so-color-inverse);
		--so-surface-ink-hover: color-mix(in srgb, var(--so-color-on-inverse) 88%, var(--so-color-inverse));
		--so-surface-ink-secondary: currentColor;
		--so-surface-ink-secondary-edge: color-mix(in srgb, currentColor 52%, transparent);
		border-block-end-color: transparent;
		background: var(--so-color-inverse);
		color: var(--so-color-on-inverse);
	}
	/* The opening sign's ground, so the bar and the sign under it are one board. */
	.so-header:where(.so-header--surface-sign) {
		--so-surface-ink: var(--so-color-sign-action, var(--so-color-on-brand));
		--so-surface-ink-text: var(--so-color-on-sign-action, var(--so-color-brand-strong));
		--so-surface-ink-hover: color-mix(in srgb, var(--so-surface-ink) 88%, var(--so-surface-ink-text));
		--so-surface-ink-secondary: currentColor;
		--so-surface-ink-secondary-edge: color-mix(in srgb, currentColor 72%, transparent);
		border-block-end-color: color-mix(in srgb, currentColor 22%, transparent);
		background: var(--so-color-sign, var(--so-color-brand));
		color: var(--so-color-on-sign, var(--so-color-on-brand));
	}
	.so-header:where(.so-header--sticky) {
		position: sticky;
		/* Pinned by the bar: the utility line above it scrolls away with the page (publishOffset measures it). */
		inset-block-start: calc(-1 * var(--so-header-notice, 0px));
	}
	/* On a very short window, or at four times the size, a pinned header would cover half of what is being read. */
	@media (max-height: 24rem) { .so-header:where(.so-header--sticky) { position: relative; inset-block-start: 0; } }
	.so-header:where(.so-header--sticky:has(:global(.so-header__notice-link):focus-visible)) { position: relative; inset-block-start: 0; transition-property: none; }

	/* The utility line: a dark strip with the service area and hours at the start and the phone link at the end. */
	.so-header__notice {
		--so-surface-ink: var(--so-color-on-inverse);
		--so-surface-ink-text: var(--so-color-inverse);
		--so-surface-ink-secondary: currentColor;
		--so-surface-ink-secondary-edge: color-mix(in srgb, currentColor 52%, transparent);
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		column-gap: var(--so-space-md);
		row-gap: 0;
		padding-block: var(--so-space-xs);
		padding-inline: max(var(--so-container-gutter), calc((100% - var(--so-container-content)) / 2));
		background: var(--so-color-inverse);
		color: var(--so-color-on-inverse);
		font-size: var(--so-text-small-size);
		font-weight: var(--so-text-small-weight);
		line-height: 1.35;
		letter-spacing: var(--so-text-small-tracking);
		text-wrap: pretty;
	}
	/* The way to reach the business: a tab of the highlight the height of the strip, its number set as large as a name. */
	:global(.so-header__notice-link) {
		display: inline-flex;
		align-items: center;
		gap: 0.5em;
		min-height: 48px;
		padding-inline: var(--so-space-md);
		background: var(--so-color-call, var(--so-color-accent));
		color: var(--so-color-on-call, var(--so-color-text));
		font-family: var(--so-text-h3-family);
		font-size: var(--so-text-h3-size);
		font-weight: var(--so-text-display-weight);
		font-stretch: var(--so-container-label-lettering, normal);
		font-variant-numeric: tabular-nums;
		line-height: 1.1;
		text-decoration: none;
		max-width: 55%;
		padding-block: var(--so-space-2xs);
		flex: none;
		white-space: normal;
		overflow-wrap: anywhere;
	}
	:global(.so-header__notice-link:where([href^='tel:']))::before {
		content: '';
		flex: none;
		width: 1em;
		height: 1em;
		background: currentColor;
		mask: var(--so-header-handset) center / contain no-repeat;
	}
	:global(.so-header__notice-link):where(:focus-visible) { outline-color: currentColor; outline-offset: -5px; }
	@media (hover: hover) {
		:global(.so-header__notice-link):where(:hover) { text-decoration: underline; text-decoration-thickness: 2px; text-underline-offset: 4px; }
	}
	.so-header__notice:where(:has(:global(.so-header__notice-link))) { flex-wrap: nowrap; justify-content: space-between; padding-block: 0; }
	/* On a phone the words are one quiet line, and the number is a bar of its own across the screen. */
	@media (max-width: 767.98px) {
		.so-header__notice:where(:has(:global(.so-header__notice-link))) { flex-wrap: wrap; padding-inline: 0; font-size: calc(var(--so-text-small-size) * 0.95); }
		.so-header__notice:where(:has(:global(.so-header__notice-link))) > span { flex: 1 0 100%; padding: var(--so-space-xs) var(--so-container-gutter); }
		:global(.so-header__notice-link) { flex: 1 0 100%; max-width: 100%; font-size: calc(var(--so-text-h3-size) * 0.95); padding-inline: var(--so-container-gutter); }
	}
	/* On a dark header the utility line keeps its own band: a faint rule parts it from the bar under it. */
	:where(.so-header--surface-inverse) .so-header__notice { border-block-end: 1px solid color-mix(in srgb, var(--so-color-on-inverse) 18%, transparent); }

	/* Under the bar the line is the header's foot: on a phone it stays one row, the words beside the number. */
	:where(.so-header--below) .so-header__notice { border-block-end: 0; border-block-start: 1px solid color-mix(in srgb, var(--so-color-on-inverse) 18%, transparent); }
	@media (max-width: 767.98px) {
		/* Two rows are too much of a phone to keep in view: this header scrolls away with the page. */
		.so-header:where(.so-header--below) { position: relative; inset-block-start: auto; }
		.so-header__notice:where(.so-header--below .so-header__notice:has(:global(.so-header__notice-link[href^='tel:']))) { flex-wrap: nowrap; column-gap: var(--so-space-sm); line-height: 1.25; }
		.so-header__notice:where(.so-header--below .so-header__notice:has(:global(.so-header__notice-link[href^='tel:']))) > span { flex: 1 1 0; min-width: 0; padding: var(--so-space-xs) 0; padding-inline-start: var(--so-container-gutter); text-wrap: balance; }
		:where(.so-header--below) :global(.so-header__notice-link:where([href^='tel:'])) { flex: none; max-width: 68%; padding-inline: var(--so-space-sm) var(--so-container-gutter); }
	}

	/* The number in the bar itself. */
	:global(.so-header__call) {
		display: inline-flex;
		align-items: center;
		gap: 0.5em;
		flex: none;
		min-height: 44px;
		color: inherit;
		font-family: var(--so-text-h3-family);
		font-size: var(--so-text-h3-size);
		font-weight: var(--so-text-display-weight);
		font-stretch: var(--so-container-label-lettering, normal);
		font-variant-numeric: tabular-nums;
		line-height: 1.1;
		text-decoration: none;
		min-width: 0;
		max-width: 100%;
		padding-block: var(--so-space-2xs);
		white-space: normal;
		overflow-wrap: anywhere;
	}
	:global(.so-header__call:where([href^='tel:']))::before {
		content: '';
		flex: none;
		width: 1em;
		height: 1em;
		background: currentColor;
		mask: var(--so-header-handset) center / contain no-repeat;
	}
	@media (hover: hover) {
		:global(.so-header__call):where(:hover) { text-decoration: underline; text-decoration-thickness: 2px; text-underline-offset: 4px; }
	}

	.so-header__inner {
		position: relative;
		display: flex;
		align-items: center;
		gap: var(--so-space-lg);
		min-height: 4.5rem;
		max-width: calc(var(--so-container-content) + 2 * var(--so-container-gutter));
		margin-inline: auto;
		padding-inline: var(--so-container-gutter);
	}

	.so-header__brand {
		display: inline-flex;
		align-items: center;
		gap: var(--so-space-sm);
		flex: 0 1 auto;
		min-width: min(44px, 100%);
		min-height: 44px;
		padding-block: var(--so-space-xs);
		color: inherit;
		text-decoration: none;
	}
	/* The business name is set at the display weight: for a trade the name on the van is the brand. */
	.so-header__name {
		min-width: 0;
		overflow-wrap: anywhere;
		font-family: var(--so-text-h3-family);
		font-size: calc(var(--so-text-h3-size) * 1.3);
		font-weight: var(--so-text-display-weight);
		line-height: 1;
		letter-spacing: var(--so-text-display-tracking);
		text-transform: var(--so-text-h3-transform, none);
		font-stretch: var(--so-container-label-lettering, normal);
	}
	:where(.so-header__brand) :global(.so-header__logo) { width: auto; height: 2.25rem; max-width: min(100%, 12rem); object-fit: contain; }
	:where(.so-header__brand--small) :global(.so-header__logo) { height: 1.75rem; }
	:where(.so-header__brand--large) :global(.so-header__logo) { height: 3rem; }

	/* A touch screen's finger gets the full 44px chevron, wherever the links sit inline. */
	@media (pointer: coarse) {
		.so-header { --so-header-sub-toggle: 44px; }
	}
	.so-header__search {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
		margin-inline-start: auto;
		padding: var(--so-space-xs) var(--so-space-sm);
		color: inherit;
		font-size: var(--so-text-small-size);
		font-weight: var(--so-text-button-weight);
		text-decoration: none;
	}
	@media (hover: hover) {
		.so-header__search:where(:hover) { text-decoration: underline; text-underline-offset: 3px; }
	}

	/* The menu button: a bordered square control with its word, shown below 1024 px. */
	.so-header__menu { display: none; flex: none; margin-inline-start: auto; }
	.so-header__toggle {
		display: inline-flex;
		align-items: center;
		gap: var(--so-space-xs);
		min-height: 44px;
		padding-inline: var(--so-space-md);
		border: 1.5px solid currentColor;
		border-radius: var(--so-radius-md);
		color: inherit;
		font-family: var(--so-text-button-family);
		font-size: var(--so-text-button-size);
		font-weight: var(--so-text-button-weight);
		cursor: pointer;
	}
	.so-header__toggle::after {
		content: '';
		width: 0.5em;
		height: 0.5em;
		margin-block-start: -0.2em;
		border: solid currentColor;
		border-width: 0;
		direction: ltr;
		border-inline-end-width: 2px;
		border-block-end-width: 2px;
		transform: rotate(45deg);
	}
	@media (prefers-reduced-motion: no-preference) {
		.so-header__toggle::after { transition: transform 150ms cubic-bezier(0.2, 0, 0, 1); }
	}
	:where(.so-header__menu[open]) .so-header__toggle { background: var(--so-color-text); color: var(--so-color-background); }
	:where(.so-header__menu[open]) .so-header__toggle::after { margin-block-start: 0.2em; transform: rotate(225deg); }
	:where(.so-header--surface-inverse .so-header__menu[open]) .so-header__toggle { background: var(--so-color-on-inverse); color: var(--so-color-inverse); }

	.so-header__nav {
		display: flex;
		flex: 1 1 auto;
		flex-wrap: wrap;
		align-items: center;
		justify-content: flex-end;
		gap: var(--so-space-md);
		min-width: 0;
	}
	.so-header__list { display: flex; flex-wrap: wrap; align-items: center; gap: 0; margin: 0; }
	.so-header__item { position: relative; display: flex; align-items: center; max-width: 100%; }
	:global(.so-header__link) {
		position: relative;
		display: inline-flex;
		align-items: center;
		min-width: 0;
		min-height: 44px;
		padding-inline: var(--so-space-sm);
		color: inherit;
		font-size: var(--so-text-button-size);
		font-weight: var(--so-text-button-weight);
		letter-spacing: var(--so-text-button-tracking);
		font-stretch: var(--so-container-label-lettering, normal);
		line-height: 1.2;
		text-decoration: none;
	}
	:global(.so-header__link)::after {
		content: '';
		position: absolute;
		inset-inline: var(--so-space-sm);
		inset-block-end: 2px;
		height: 3px;
		background: transparent;
	}
	@media (prefers-reduced-motion: no-preference) {
		:global(.so-header__link)::after { transition: background-color 150ms cubic-bezier(0.2, 0, 0, 1); }
	}
	:where(.so-header__item--current) > :global(.so-header__link)::after { background: var(--so-color-brand); }
	:where(.so-header--surface-inverse .so-header__item--current) > :global(.so-header__link)::after { background: var(--so-color-accent); }
	/* The sign's ground can be the brand colour itself, so its marks take the sign's own ink. */
	:where(.so-header--surface-sign .so-header__item--current) > :global(.so-header__link)::after { background: currentColor; }
	@media (hover: hover) {
		:global(.so-header__link):where(:hover)::after { background: color-mix(in srgb, currentColor 28%, transparent); }
		:where(.so-header__item--current) > :global(.so-header__link):where(:hover)::after { background: var(--so-color-brand); }
		:where(.so-header--surface-inverse .so-header__item--current) > :global(.so-header__link):where(:hover)::after { background: var(--so-color-accent); }
		:where(.so-header--surface-sign .so-header__item--current) > :global(.so-header__link):where(:hover)::after { background: currentColor; }
	}
	/* The chevron button follows the link closely; before the script starts (the button hidden) the link keeps its own
	   padding, so it never runs into the next one. */
	:where(.so-header__group:not(:has(> .so-header__sub-toggle[hidden]))) > :global(.so-header__link) { padding-inline-end: 2px; }
	:where(.so-header__group:not(:has(> .so-header__sub-toggle[hidden]))) > :global(.so-header__link)::after { inset-inline-end: 2px; }

	/* The submenu button: its words stay for screen readers, a chevron shows. */
	.so-header__sub-toggle {
		flex: none;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		width: var(--so-header-sub-toggle);
		height: var(--so-header-sub-toggle);
		padding: 0;
		border: 0;
		border-radius: var(--so-radius-sm);
		background: transparent;
		color: inherit;
		font-size: 0;
		cursor: pointer;
	}
	.so-header__sub-toggle::after {
		content: '';
		width: 0.42rem;
		height: 0.42rem;
		margin-block-start: -0.2rem;
		border: solid currentColor;
		border-width: 0;
		direction: ltr;
		border-inline-end-width: 2px;
		border-block-end-width: 2px;
		transform: rotate(45deg);
	}
	@media (prefers-reduced-motion: no-preference) {
		.so-header__sub-toggle::after { transition: transform 150ms cubic-bezier(0.2, 0, 0, 1); }
	}
	.so-header__sub-toggle:where([aria-expanded='true'])::after { margin-block-start: 0.2rem; transform: rotate(225deg); }
	.so-header__sub-toggle:where([hidden]) { display: none; }

	/* The one raised surface: a compact panel of rows under the link. */
	.so-header__sub {
		position: absolute;
		inset-block-start: calc(100% + var(--so-space-2xs));
		inset-inline-start: 0;
		z-index: 1;
		display: flex;
		flex-direction: column;
		min-width: 15rem;
		max-width: min(20rem, calc(100vw - 2 * var(--so-container-gutter)));
		max-height: min(70vh, 480px);
		overflow-y: auto;
		margin: 0;
		padding: var(--so-space-2xs);
		border: 1px solid var(--so-color-border);
		border-radius: var(--so-radius-md);
		background: var(--so-color-surface);
		color: var(--so-color-text);
		box-shadow: var(--so-shadow-md);
		/* A light panel even on a dark bar: the theme's own focus ring and inks, not the bar's light ones. */
		--so-surface-ink: initial;
		--so-surface-ink-text: initial;
		--so-surface-ink-hover: initial;
		--so-surface-ink-secondary: initial;
		--so-surface-ink-secondary-edge: initial;
	}
	:where(.so-header__group:nth-last-child(-n + 2)) > .so-header__sub { inset-inline-start: auto; inset-inline-end: 0; }
	.so-header__sub:where([hidden]) { display: none; }
	/* Before the script starts, a submenu opens under the pointer or focus. */
	:where(.so-header__group:has(> .so-header__sub-toggle[hidden])) > .so-header__sub { display: none; }
	/* A group whose parent is not a link has nothing to focus until its links can be: they stay in the tab order,
	   clipped out of sight, and the panel shows as soon as one of them takes focus. */
	@media (min-width: 1024px) {
		:where(.so-header__group:has(> .so-header__sub-toggle[hidden]):not(:has(> a))) > .so-header__sub { display: flex; clip-path: inset(50%); opacity: 0; pointer-events: none; }
		:where(.so-header__group:has(> .so-header__sub-toggle[hidden]):not(:has(> a)):focus-within) > .so-header__sub { clip-path: none; opacity: 1; pointer-events: auto; }
	}
	@media (min-width: 1024px) and (hover: hover) {
		:where(.so-header__group:has(> .so-header__sub-toggle[hidden]):not(:has(> a)):hover) > .so-header__sub { clip-path: none; opacity: 1; pointer-events: auto; }
	}
	@media (min-width: 1024px) {
		:where(.so-header__group:has(> .so-header__sub-toggle[hidden]):focus-within) > .so-header__sub { display: flex; }
	}
	@media (min-width: 1024px) and (hover: hover) {
		:where(.so-header__group:has(> .so-header__sub-toggle[hidden]):hover) > .so-header__sub { display: flex; }
	}
	:where(.so-header__sub) .so-header__item { display: block; }
	:where(.so-header__sub) :global(.so-header__link) { display: flex; width: 100%; min-height: 44px; padding-block: var(--so-space-xs); padding-inline: var(--so-space-sm); border-radius: var(--so-radius-sm); font-weight: var(--so-text-small-weight); }
	:where(.so-header__sub) :global(.so-header__link)::after { display: none; }
	@media (hover: hover) {
		:where(.so-header__sub) :global(.so-header__link):where(:hover) { background: var(--so-color-surface-alt); }
	}
	:where(.so-header__sub .so-header__item--current) > :global(.so-header__link) { background: var(--so-color-surface-alt); font-weight: var(--so-text-button-weight); }

	:global(.so-header__cta) { min-height: 46px; padding-inline: 1.25em; }
	/* A long menu wraps its own links, never the action: the action keeps its place at the end of the brand's row, and a
	   bar that has to take two rows of links gets room above and below them. */
	@media (min-width: 1024px) {
		.so-header__inner { padding-block: var(--so-space-2xs); }
		/* Keep enough room for whole words on the nameplate, even beside a full menu. */
		:where(.so-header:not(.so-header--centered, .so-header--stacked)) .so-header__brand {
			flex-shrink: 4;
			min-width: min(12rem, 22%);
			max-width: 36%;
		}
		:where(.so-header--bar, .so-header--plate) :global(.so-header__call) { max-width: 25%; }
		.so-header__name { text-wrap: balance; }
		.so-header__nav { flex-wrap: nowrap; }
		.so-header__list { flex: 0 1 auto; justify-content: flex-end; min-width: 0; }
		:global(.so-header__cta) { flex: none; }
		:where(.so-header__list) ~ :global(.so-header__cta) { max-width: 48%; }
	}

	/* Below 1024 px the links fold into an opaque panel hanging from the bar. */
	@media (max-width: 1023.98px) {
		.so-header__menu { display: block; }
		.so-header__inner { gap: var(--so-space-md); }
		.so-header__nav {
			position: absolute;
			inset-block-start: 100%;
			inset-inline: 0;
			z-index: 2;
			display: none;
			flex-direction: column;
			flex-wrap: nowrap;
			align-items: stretch;
			justify-content: flex-start;
			gap: var(--so-space-lg);
			/* Open, the panel reaches the foot of the screen: the page behind it, and its own actions, are covered, so the
			   panel's filled action is the only one in view. */
			height: max(14rem, calc(100dvh - 100%));
			overflow-y: auto;
			/* With the line above the bar in view the panel runs that much past the screen, so its last row keeps clear. */
			padding-block: var(--so-space-sm) calc(var(--so-space-lg) + var(--so-header-notice, 0px));
			padding-inline: var(--so-container-gutter);
			border-block-start: 1px solid var(--so-color-border);
			/* A firm brand rule closes the panel, so it reads as a layer over the page rather than the page itself. */
			border-block-end: 3px solid var(--so-color-brand);
			/* The header's own ground, whatever its surface or an owner's own background: the row passes it down. */
			background: inherit;
			box-shadow: var(--so-shadow-lg);
		}
		.so-header__inner { background: inherit; }
		:where(.so-header--surface-inverse) .so-header__nav { border-block-start-color: color-mix(in srgb, var(--so-color-on-inverse) 24%, transparent); border-block-end-color: var(--so-color-accent); }
		/* Folded, a submenu's rows sit on the header's own ground, so their tint follows its text, light or dark. */
		:where(.so-header__sub .so-header__item--current) > :global(.so-header__link) { background: color-mix(in srgb, currentColor 10%, transparent); }
		@media (hover: hover) {
			:where(.so-header__sub) :global(.so-header__link):where(:hover) { background: color-mix(in srgb, currentColor 10%, transparent); }
		}
		:where(.so-header__menu[open]) ~ .so-header__nav { display: flex; }
		.so-header__list { flex-direction: column; align-items: stretch; }
		.so-header__item { flex-wrap: wrap; border-block-end: 1px solid color-mix(in srgb, currentColor 12%, transparent); }
		:global(.so-header__link) { flex: 1; min-height: 52px; padding-inline: 0; font-size: var(--so-text-body-size); }
		:global(.so-header__link)::after { display: none; }
		:where(.so-header__item--current) > :global(.so-header__link) { border-inline-start: 3px solid currentColor; padding-inline-start: var(--so-space-sm); }
		.so-header__sub-toggle { width: 44px; height: 44px; }
		.so-header__sub {
			position: static;
			flex-basis: 100%;
			min-width: 0;
			max-width: none;
			max-height: none;
			overflow: visible;
			padding: 0 0 var(--so-space-xs);
			padding-inline-start: var(--so-space-md);
			border: 0;
			border-radius: 0;
			background: transparent;
			color: inherit;
			box-shadow: none;
		}
		:where(.so-header__group:has(> .so-header__sub-toggle[hidden])) > .so-header__sub { display: flex; }
		/* Folded, the submenu sits on the bar's own ground again, so it takes the bar's inks back (focus ring included). */
		.so-header__sub {
			--so-surface-ink: inherit;
			--so-surface-ink-text: inherit;
			--so-surface-ink-hover: inherit;
			--so-surface-ink-secondary: inherit;
			--so-surface-ink-secondary-edge: inherit;
		}
		:where(.so-header__sub) .so-header__item { border-block-end: 0; }
		:where(.so-header__sub) :global(.so-header__link) { min-height: 44px; padding-inline: 0; font-size: var(--so-text-body-size); }
		:global(.so-header__cta) { align-self: stretch; justify-content: center; min-height: 52px; }
		/* In the folded menu the action is always the filled one: it closes the panel, and an outlined action there
		   would echo the outlined button of the hero the panel hangs over. */
		:where(.so-header__nav) :global(.so-header__cta:where(.so-btn--secondary)) {
			--so-btn-bg: var(--so-surface-ink, var(--so-color-brand));
			--so-btn-fg: var(--so-surface-ink-text, var(--so-color-on-brand));
			border-color: var(--so-btn-bg);
			background: var(--so-btn-bg);
		}
	}
	/* One bar: the number is a block of the highlight at the end of the row, the full height of the bar and out to the
	   edge of the screen. Where space is short only its handset shows. */
	:where(.so-header--bar) .so-header__inner { align-items: stretch; padding-block: 0; }
	.so-header__inner:where(.so-header--bar .so-header__inner:has(> :global(.so-header__call))) { max-width: none; padding-inline: max(var(--so-container-gutter), calc((100% - var(--so-container-content)) / 2)) 0; }
	:where(.so-header--bar .so-header__inner) > * { align-self: center; }
	/* The tab can share the bar's colour, so a hairline keeps its edge. */
	:where(.so-header--bar) :global(.so-header__call) { align-self: stretch; padding-inline: var(--so-space-lg); border-inline-start: 1px solid color-mix(in srgb, currentColor 24%, transparent); background: var(--so-color-call, var(--so-color-accent)); color: var(--so-color-on-call, var(--so-color-text)); }
	:where(.so-header--bar) :global(.so-header__call):where(:focus-visible) { outline-color: currentColor; outline-offset: -5px; }

	/* The number under the name, as on the side of a van. */
	:where(.so-header--stacked) .so-header__inner { display: grid; grid-template-columns: fit-content(19rem) minmax(0, 1fr); grid-template-rows: auto auto; align-content: center; row-gap: 0; padding-block: 0; }
	:where(.so-header--stacked) .so-header__brand { grid-area: 1 / 1; align-items: flex-end; min-height: 44px; padding-block: var(--so-space-sm) 0; }
	:where(.so-header--stacked) :global(.so-header__call) { grid-area: 2 / 1; justify-self: start; font-size: calc(var(--so-text-h3-size) * 0.9); }
	:where(.so-header--stacked .so-header__inner) > :is(.so-header__menu, .so-header__nav, .so-header__search) { grid-column: 2; grid-row: 1 / -1; align-self: center; }
	/* With a search link, it stands before the links or the Menu button in a column of its own. */
	.so-header__inner:where(.so-header--stacked .so-header__inner:has(> .so-header__search)) { grid-template-columns: fit-content(19rem) minmax(0, 1fr) auto; }
	:where(.so-header--stacked .so-header__inner:has(> .so-header__search)) > .so-header__search { justify-self: end; }
	:where(.so-header--stacked .so-header__inner:has(> .so-header__search)) > :is(.so-header__menu, .so-header__nav) { grid-column: 3; }
	/* Folded, the panel hangs from the whole bar, not from its column. */
	@media (max-width: 1023.98px) {
		:where(.so-header--stacked) .so-header__inner { grid-template-columns: minmax(0, 1fr) auto; }
		.so-header__inner:where(.so-header--stacked .so-header__inner:has(> .so-header__search)) { grid-template-columns: minmax(0, 1fr) auto auto; }
		/* Beside two controls the number has no room on a phone, so its line runs the whole width under them. */
		:where(.so-header--stacked .so-header__inner:has(> .so-header__search)) > :global(.so-header__call) { grid-column: 1 / -1; }
		:where(.so-header--stacked .so-header__inner:has(> .so-header__search)) > :is(.so-header__menu, .so-header__search) { grid-row: 1; margin-block-start: var(--so-space-xs); }
		:where(.so-header--stacked) .so-header__nav { grid-area: auto; align-self: auto; }
	}
	:where(.so-header--stacked .so-header__inner:not(:has(> :global(.so-header__call)))) > * { grid-row: 1 / -1; }

	/* The name on a plate of the highlight, the height of the bar; the number stands beside it as words. */
	:where(.so-header--plate) .so-header__inner { align-items: stretch; padding-block: 0; }
	:where(.so-header--plate .so-header__inner) > * { align-self: center; }
	:where(.so-header--plate) :global(.so-header__call) { align-self: center; }
	:where(.so-header--plate) .so-header__brand { align-self: stretch; padding-inline: var(--so-space-md); background: var(--so-color-call, var(--so-color-accent)); color: var(--so-color-on-call, var(--so-color-text)); }
	:where(.so-header--plate) .so-header__brand:where(:focus-visible) { outline-color: currentColor; outline-offset: -5px; }

	/* The name centred over its links, as over a shop's door. */
	@media (min-width: 1024px) {
		:where(.so-header--centered) .so-header__inner { display: grid; grid-template-columns: minmax(0, 1fr) fit-content(46%) minmax(0, 1fr); align-content: center; row-gap: 0; padding-block: var(--so-space-sm) var(--so-space-xs); }
		:where(.so-header--centered) .so-header__brand { grid-area: 1 / 2; justify-self: center; justify-content: center; text-align: center; }
		:where(.so-header--centered) .so-header__name { font-size: calc(var(--so-text-h3-size) * 1.6); }
		:where(.so-header--centered) .so-header__search { grid-area: 1 / 1; justify-self: start; margin: 0; }
		:where(.so-header--centered) :global(.so-header__call) { grid-area: 1 / 3; justify-self: end; }
		:where(.so-header--centered) .so-header__nav { grid-area: 2 / 1 / auto / -1; justify-content: center; }
	}
	@media (max-width: 1023.98px) {
		/* The panel hangs from the line under the bar, which stays in view and in reach above it. */
		:where(.so-header--below) .so-header__inner { position: static; }
		:where(.so-header--bar) .so-header__inner { column-gap: var(--so-space-sm); }
		:where(.so-header--plate) .so-header__inner { padding-inline-start: 0; column-gap: var(--so-space-sm); }
		:where(.so-header--plate) .so-header__brand { padding-inline-start: var(--so-container-gutter); }
		:where(.so-header--plate) :global(.so-header__call) { margin-inline-start: auto; }
		:where(.so-header--plate .so-header__inner:has(> :global(.so-header__call))) > .so-header__menu { margin-inline-start: 0; }
		:where(.so-header--centered) .so-header__inner { display: grid; grid-template-columns: auto minmax(0, 1fr) auto; }
		:where(.so-header--centered) .so-header__menu { grid-area: 1 / 1; justify-self: start; margin: 0; }
		:where(.so-header--centered) .so-header__brand { grid-area: 1 / 2; justify-self: center; justify-content: center; text-align: center; }
		:where(.so-header--centered) .so-header__name { text-wrap: balance; }
		:where(.so-header--centered) :global(.so-header__call) { grid-area: 1 / 3; justify-self: end; }
	}
	@media (min-width: 600px) and (max-width: 1023.98px) {
		:where(.so-header--centered) .so-header__inner { grid-template-columns: minmax(0, 1fr) fit-content(38%) minmax(0, 1fr); }
		:where(.so-header--centered) .so-header__brand { max-width: 14rem; }
	}
	/* Where the row is short, on a phone and again on a small laptop with the links inline, the bar and plate keep the
	   handset and say the number only to a screen reader, so the links stay on one line. */
	@media (max-width: 599.98px), (min-width: 1024px) and (max-width: 1279.98px) {
		:where(.so-header--bar, .so-header--plate) :global(.so-header__call:where([href^='tel:'])) { justify-content: center; min-width: 48px; min-height: 44px; padding: 0; font-size: var(--so-text-h3-size); }
		:where(.so-header--bar) :global(.so-header__call:where([href^='tel:'])) { min-width: 3.75rem; }
		:where(.so-header--plate) :global(.so-header__call:where([href^='tel:'])) { border: 1.5px solid currentColor; border-radius: var(--so-radius-md); }
		:where(.so-header--bar, .so-header--plate) :global(:where(.so-header__call[href^='tel:']) .so-header__call-text) { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
	}
	/* With its number on a row of its own, the name shares the bar with the links alone: both close up a little, so a
	   long name stops at two lines. */
	@media (min-width: 1024px) and (max-width: 1199.98px) {
		:where(.so-header--below) .so-header__name { font-size: calc(var(--so-text-h3-size) * 1.1); }
		:where(.so-header--below, .so-header--bar) .so-header__inner { column-gap: var(--so-space-sm); }
		:where(.so-header--below) .so-header__brand { max-width: 22%; }
		:where(.so-header--bar) .so-header__brand { min-width: min(10rem, 20%); }
		:where(.so-header--below, .so-header--bar) :global(.so-header__link) { padding-inline: var(--so-space-xs); }
		:where(.so-header--below, .so-header--bar) :global(.so-header__link)::after { inset-inline: var(--so-space-xs); }
	}
	/* A little wider, the bar's whole number fits at a smaller size. */
	@media (min-width: 1280px) and (max-width: 1439.98px) {
		:where(.so-header--bar) :global(.so-header__call) { padding-inline: var(--so-space-md); font-size: calc(var(--so-text-h3-size) * 0.85); }
	}
	/* The stacked build keeps its number: there the action stands over the links, as the name stands over the number. */
	@media (min-width: 1024px) and (max-width: 1279.98px) {
		:where(.so-header--stacked) .so-header__nav { flex-direction: column-reverse; align-items: flex-end; gap: 0; padding-block: var(--so-space-xs) 0; }
	}
	/* The centred build has room for its number from a small tablet up. */
	@media (max-width: 599.98px) {
		:where(.so-header--centered) :global(.so-header__call:where([href^='tel:'])) { justify-content: center; min-width: 48px; min-height: 44px; padding: 0; font-size: var(--so-text-h3-size); }
		:where(.so-header--centered) :global(.so-header__call:where([href^='tel:'])) { border-radius: var(--so-radius-md); background: var(--so-color-call, var(--so-color-accent)); color: var(--so-color-on-call, var(--so-color-text)); }
		/* The phone tab can be the sign's own colour, so on the sign the handset is the sign's button. */
		:where(.so-header--centered.so-header--surface-sign) :global(.so-header__call:where([href^='tel:'])) { background: var(--so-color-sign-action, var(--so-color-on-brand)); color: var(--so-color-on-sign-action, var(--so-color-brand-strong)); }
		:where(.so-header--centered) :global(:where(.so-header__call[href^='tel:']) .so-header__call-text) { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
	}
	/* A phone number can reduce to a handset. A different destination always keeps its words. */
	@media (min-width: 600px) and (max-width: 1023.98px) {
		:where(.so-header--bar, .so-header--plate) :global(.so-header__call) { max-width: 40%; }
	}
	@media (max-width: 599.98px) {
		.so-header__brand:where(:has(:global(.so-header__logo))) { flex-wrap: wrap; gap: var(--so-space-xs); }
		:where(.so-header__brand:has(:global(.so-header__logo))) .so-header__name { flex-basis: 100%; font-size: var(--so-text-h3-size); }
		:where(.so-header--centered) .so-header__inner { column-gap: var(--so-space-sm); }
		:where(.so-header--bar, .so-header--plate, .so-header--centered) .so-header__name { font-size: calc(var(--so-text-h3-size) * 1.15); }
		:where(.so-header--bar, .so-header--plate) .so-header__inner:where(:has(> :global(.so-header__call:not([href^='tel:'])))) { flex-wrap: wrap; row-gap: 0; padding-inline: var(--so-container-gutter); }
		:where(.so-header--bar, .so-header--plate) .so-header__brand:where(:has(~ :global(.so-header__call:not([href^='tel:'])))) { flex: 1; padding-inline: var(--so-space-xs); }
		:where(.so-header--bar, .so-header--plate, .so-header--centered) :global(.so-header__call:where(:not([href^='tel:']))) {
			order: 1;
			flex: 1 0 100%;
			grid-area: 2 / 1 / auto / -1;
			justify-self: stretch;
			justify-content: center;
			text-align: center;
		}
	}
	@media (max-width: 359.98px) {
		:where(.so-header--below) :global(.so-header__notice-link:where([href^='tel:'])) { font-size: calc(var(--so-text-h3-size) * 0.84); gap: var(--so-space-xs); padding-inline: var(--so-space-sm); }
		:where(.so-header--stacked) :global(.so-header__call) { grid-column: 1 / -1; }
		:where(.so-header--stacked .so-header__inner:has(> :global(.so-header__call))) .so-header__menu { grid-row: 1; margin-block-start: var(--so-space-xs); }
		.so-header__toggle { padding-inline: var(--so-space-sm); }
	}
	@media (forced-colors: active) {
		:global(.so-header__call:where([href^='tel:']))::before, :global(.so-header__notice-link:where([href^='tel:']))::before {
			forced-color-adjust: none;
			background: LinkText;
		}
		:where(.so-header__item--current) > :global(.so-header__link)::after { background: Highlight; }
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
		border: 1.5px solid color-mix(in srgb, currentColor 62%, transparent);
		border-radius: var(--so-radius-sm);
		background: var(--so-color-surface);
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
		background: var(--so-color-accent);
		color: var(--so-color-on-accent, var(--so-color-text));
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
