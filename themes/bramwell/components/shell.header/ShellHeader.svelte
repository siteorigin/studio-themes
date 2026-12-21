<script>
	/**
	 * Header. The strong move: an opaque, compact bar whose current page hangs from the header's own hairline, so the
	 * rule under the bar is the one thing that says where you are. An optional notice band, then the brand (the logo,
	 * the site name or both, a small gold mark before a name with no logo) leading home, an optional link to the site's
	 * search page, the button that opens the menu, and the navigation: the site's links, each link marked to show under
	 * the one above in the submenu of the nearest top-level link, an optional phone number, and one square enquiry
	 * button.
	 *
	 * It keeps the behaviour Studio and the theme rely on. The menu is a native disclosure (.so-header__menu)
	 * whose open attribute is its only state, and choosing a link, Escape, or a press or focus outside the header closes
	 * it. It shows below 1100px, where the navigation folds into a ruled panel hanging from the bar; wider, the
	 * disclosure is hidden and the navigation lies in the bar or on a line under it. Each submenu opens from the
	 * button beside its link. Before the script starts the button is hidden and the links are available on focus or
	 * hover, or already open in the phone panel. The current page's link is marked, Cmd+K or Ctrl+K follows the
	 * search link, and a header that stays at the top publishes how far down it reaches (--so-header-offset), so links
	 * to a section land below it; Stick to top is the so-header--sticky class. The so-header classes are hooks:
	 * Studio's header script, the Light/Dark switch and Cart button it puts before the menu button in
	 * .so-header__inner, and the theme's print and scroll rules read them.
	 */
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
		siteName = 'Northline Advisory',
		shortName = '',
		logo = { src: null, alt: '' },
		showSiteName = true,
		markColor = 'var(--so-color-accent)',
		logoSize = 'medium',
		links = [],
		ctaLabel = '',
		ctaLink = null,
		ctaStyle = 'primary',
		phone = '',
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
		arrangement = 'rail',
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
			// A cleared parent must not send its children into the preceding submenu.
			if (!item?.sub) parent = undefined;
			if (!has(item?.label)) continue;
			if (item.sub && parent) parent.children.push(item);
			else {
				parent = { item, children: [] };
				out.push(parent);
			}
		}
		return out;
	});

	// Route IDs ("/about") do not depend on the base path the site is published under.
	const current = $derived(page.route.id);
	const route = (href) => (href.length > 1 && href.endsWith('/') ? href.slice(0, -1) : href);
	const isCurrent = (link) => !!link?.href?.startsWith('/') && !link.href.includes('#') && route(link.href) === current;
	// A page under a link's own (a service under Services) keeps that link marked, so a visitor deep in a section still
	// sees where they are; the mark is visual only, and aria-current stays the exact page's.
	const inSection = (link) => !!link?.href?.startsWith('/') && !link.href.includes('#') && route(link.href) !== '/' && !!current?.startsWith(route(link.href) + '/');
	const marked = (link) => isCurrent(link) || inSection(link);
	// On the page it leads to (or a place on it), the action steps back to a secondary button: the page's own action (its
	// form) is the one to take there. Only a link to the page itself marks it as the current page.
	const ctaHere = $derived(!!ctaLink?.href?.startsWith('/') && route(ctaLink.href.split('#')[0]) === current);

	// The visible name, when there is one to show. Beside it the logo is decorative, so the brand is announced once; a
	// logo shown alone names the link by its own alternative text.
	const name = $derived(typeof siteName === 'string' ? siteName.trim() : '');
	const nameShown = $derived(!!name && (showSiteName || !logo?.src));
	const logoAlt = $derived(logo?.src && !logo.decorative && typeof logo.alt === 'string' ? logo.alt.trim() : '');

	// The notice's words show it, so clearing them removes it; its link follows once it has a label and somewhere to go.
	const noticeText = $derived(typeof notice === 'string' ? notice.trim() : '');
	const noticeLinked = $derived(!!noticeText && has(noticeLabel) && !!noticeLink?.href);
	const ctaShown = $derived(has(ctaLabel) && !!ctaLink?.href);
	// The phone number, shown as a link that calls it while it has digits to dial.
	const phoneText = $derived(typeof phone === 'string' ? phone.trim() : '');
	const phoneDial = $derived(phoneText.replace(/(?!^\+)[^\d]/g, ''));
	const phoneShown = $derived(phoneDial.replace('+', '').length >= 3);
	// Only a header with links, a phone number or an action has a menu: a button that opens nothing is left out.
	const hasMenu = $derived(groups.length > 0 || ctaShown || phoneShown);

	// The search link shows only while the site has a search page to lead to, and is marked as the current page there.
	const searchRoute = $derived(showSearch === true ? searchPage() : null);
	const onSearchPage = $derived(!!searchRoute && route(searchRoute) === current);

	// An unusually long index gets its own ruled line. Count only words on the bar, never submenu items.
	// This estimate works before first paint. Each line can still wrap in a larger typeface.
	const twoRows = $derived.by(() => {
		if (!groups.length) return false;
		if (arrangement === 'stacked') return true;
		const index = groups.reduce((n, { item, children }) => n + item.label.trim().length + (children.length ? 6 : 3), 0);
		const contacts = (phoneShown ? phoneText.length + 3 : 0) + (ctaShown ? ctaLabel.length + 5 : 0);
		const brand = (nameShown ? name.length : 0) + (logo?.src ? 15 : 0);
		return index + contacts + brand > 120 || (arrangement === 'centered' && index > 56);
	});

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
		menuOpen = !!menu?.open;
		if (!menu?.open || !nav?.contains(nav.ownerDocument.activeElement)) openSub = null;
	}

	// Arriving on another page closes any open submenu.
	$effect(() => {
		void current;
		openSub = null;
	});

	// While the page shows a filled button of its own (a hero's "Discuss your needs", or "Register a vacancy"), the
	// action steps back to a secondary button, so a screen never holds two filled buttons; it fills again once that
	// button has scrolled out of view, and always inside the open phone menu, where the page is shaded. Without
	// JavaScript it stays as written.
	let echoed = $state(false);
	let menuOpen = $state(false);
	$effect(() => {
		void current;
		echoed = false;
		if (!header || !ctaShown || typeof IntersectionObserver === 'undefined') return;
		let observer;
		let stopped = false;
		const seen = new Set();
		tick().then(() => {
			if (stopped) return;
			const doc = header?.ownerDocument;
			if (!doc) return;
			const twins = [...doc.querySelectorAll('main a.so-btn--primary')];
			if (!twins.length) return;
			observer = new IntersectionObserver(
				(entries) => {
					for (const entry of entries) entry.isIntersecting ? seen.add(entry.target) : seen.delete(entry.target);
					echoed = seen.size > 0;
				},
				{ rootMargin: `-${Math.round(header.getBoundingClientRect().height)}px 0px 0px 0px` }
			);
			for (const a of twins) observer.observe(a);
		});
		return () => {
			stopped = true;
			observer?.disconnect();
		};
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
	// The page under the open phone menu is shaded, so a press on it only dismisses the menu: the click that follows
	// is swallowed, and a tap meant to close the menu never follows a link or presses a button beneath it.
	function onPointerdown(event) {
		if (openSub !== null && !subToggle(openSub)?.closest('li')?.contains(event.target)) openSub = null;
		// A new press first drops what an earlier one left waiting, so only the click of this very press is swallowed.
		unswallow?.();
		if (menu?.open && header && !header.contains(event.target)) {
			closeMenu();
			const doc = header.ownerDocument;
			const swallow = (click) => {
				click.preventDefault();
				click.stopPropagation();
				unswallow?.();
			};
			// A press that turns into a scroll or is cancelled sends no click; nothing then waits for the next tap.
			const timer = setTimeout(() => unswallow?.(), 700);
			unswallow = () => {
				clearTimeout(timer);
				doc.removeEventListener('click', swallow, { capture: true });
				doc.removeEventListener('pointercancel', unswallow);
				unswallow = null;
			};
			doc.addEventListener('click', swallow, { capture: true });
			doc.addEventListener('pointercancel', unswallow);
		}
	}
	let unswallow = null;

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
		const update = () => {
			// Crossing to the desktop bar must not leave an invisible open menu intercepting the next click.
			if (menu?.open && !shown(menu)) {
				if (menu.contains(el.ownerDocument.activeElement)) el.querySelector('.so-header__brand')?.focus();
				closeMenu();
			}
			publishOffset(el);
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
				// Asked just as the search page asks, and without that page itself, which its own list leaves out: the first
				// matches here are the first ones there.
				const answer = await searchSite(words, { signal: asking.signal, language: language(), limit: 21 });
				if (asking !== finderAsking) return;
				const others = answer.results.filter((result) => result.hash || resolve(result.route) !== resolve(searchRoute));
				finderFound = { words, total: answer.total - (answer.results.length - others.length), results: others.slice(0, FINDER_SHOWN) };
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

<header class={['so-header', `so-header--surface-${surface}`, twoRows ? 'so-header--stacked' : `so-header--${arrangement}`, sticky && 'so-header--sticky', so_o?.root, className]} id={so_id} data-search-ignore bind:this={header}>
	{#if noticeText}
		<p class={['so-header__notice', so_o?.notice]}>
			<span class="so-header__notice-text" data-so-text={so_text?.('notice')}>{noticeText}</span>
			{#if noticeLinked}
				<SoLink data-so-text={so_text?.('noticeLabel')} link={noticeLink} data-siteorigin-event={noticeLink.event} onclick={chose} class="so-header__notice-link">{noticeLabel}</SoLink>
			{/if}
		</p>
	{/if}
	<div class={['so-header__inner', so_o?.container]}>
		<!-- Without a visible name or a logo's own words, the link is still named for screen readers. -->
		<a
			class={['so-header__brand', `so-header__brand--${logoSize}`, !logo?.src && nameShown && 'so-header__brand--mark', logo?.src && nameShown && 'so-header__brand--lockup', nameShown && name.length > 32 && !has(shortName) && 'so-header__brand--long']}
			href={resolve(home())}
			style:--header-mark={markColor}
			aria-label={nameShown || logoAlt ? undefined : name || text().home}
			lang={nameShown || logoAlt || name ? undefined : textLang('home')}
		>
			{#if logo?.src}<SoImage image={nameShown ? { ...logo, decorative: true } : logo} eager class={['so-header__logo', so_o?.logo]} />{/if}
			{#if nameShown}
				<span data-so-text={so_text?.('siteName')} class={['so-header__name', has(shortName) && 'so-header__name--full', so_o?.brand]}>{name}</span>
				{#if has(shortName)}
					<span data-so-text={so_text?.('shortName')} class={['so-header__name', 'so-header__name--short', so_o?.brand]}>{shortName}</span>
				{/if}
			{:else if !logo?.src}
				<span class={['so-header__name', so_o?.brand]}>{text().home}</span>
			{/if}
		</a>
		{#if searchRoute}
			<a class="so-header__search" href={resolve(searchRoute)} aria-current={onSearchPage ? 'page' : undefined} aria-haspopup={live && searchOver ? 'dialog' : undefined} onclick={openFinder} bind:this={searchLink}>
				<svg class="so-header__search-icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round">
					<circle cx="10.5" cy="10.5" r="6" />
					<path d="M15 15l5 5" />
				</svg>
				<span class="so-header__search-text" lang={textLang('searchLink')}>{text().searchLink}</span>
			</a>
		{/if}
		{#if ctaShown}
			<!-- A tablet or two-row header keeps the action beside the name and leaves it out of the links. -->
			<span class="so-header__bar-slot">
				<SoLink
					link={ctaLink}
					appearance={ctaStyle === 'secondary' || ctaHere || (echoed && !menuOpen) ? 'secondary' : 'primary'}
					aria-current={isCurrent(ctaLink) ? 'page' : undefined}
					data-siteorigin-event={ctaLink.event}
					onclick={chose}
					class={['so-header__bar-cta', so_o?.action]}>{ctaLabel}</SoLink
				>
			</span>
		{/if}
		{#if hasMenu}
			<!-- The browser says whether the menu is expanded, so the button's name stays the same either way. -->
			<details class={['so-header__menu', !groups.length && !phoneShown && 'so-header__menu--action-only']} hidden bind:this={menu} ontoggle={onMenuToggle}>
				<summary class="so-header__toggle" aria-controls="so-site-nav" bind:this={toggle}>
					<svg class="so-header__toggle-icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="square">
						<path class="so-header__icon-open" d="M4 7h16M4 12h16M4 17h16" />
						<path class="so-header__icon-close" d="M6 6l12 12M18 6L6 18" />
					</svg>
					<span class="so-header__toggle-text" lang={textLang('menu')}>{text().menu}</span>
				</summary>
			</details>
			<!-- Named by a hidden element rather than aria-label, so the name can be marked as English when it is. -->
			<nav id="so-site-nav" class="so-header__nav" style:--header-bands={Math.max(1, groups.length)} style:--header-menu-fill={groups.length ? undefined : 0} aria-labelledby={navNameId} bind:this={nav}>
				<span id={navNameId} hidden lang={textLang('mainNav')}>{text().mainNav}</span>
				{#if groups.length}
					<ul class="so-header__list">
						{#each groups as { item, children } (item.id)}
							{#if children.length}
								<!-- A link with others under it keeps going to its own page; the button beside it shows and hides them. -->
								<li
									class={['so-header__item', 'so-header__group', (marked(item.link) || children.some((c) => marked(c.link))) && 'so-header__item--current']}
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
										<svg class="so-header__sub-icon" viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="square">
											<path d="M4 6l4 4 4-4" />
										</svg>
									</button>
									<ul id={subId(item.id)} class="so-header__sub" hidden={live ? openSub !== item.id : undefined} inert={live ? openSub !== item.id : undefined}>
										{#each children as child (child.id)}
											<li class={['so-header__item', marked(child.link) && 'so-header__item--current']}>{@render menuLink(child)}</li>
										{/each}
									</ul>
								</li>
							{:else}
								<li class={['so-header__item', marked(item.link) && 'so-header__item--current']}>{@render menuLink(item)}</li>
							{/if}
						{/each}
					</ul>
				{/if}
				{#if phoneShown || ctaShown}
					<div class="so-header__contact">
						{#if phoneShown}
							<a data-so-text={so_text?.('phone')} class={['so-header__phone', so_o?.phone]} href={`tel:${phoneDial}`} onclick={chose} dir="ltr">{phoneText}</a>
						{/if}
						{#if ctaShown}
							<SoLink
								data-so-text={so_text?.('ctaLabel')}
								link={ctaLink}
								appearance={ctaStyle === 'secondary' || ctaHere || (echoed && !menuOpen) ? 'secondary' : 'primary'}
								aria-current={isCurrent(ctaLink) ? 'page' : undefined}
								data-siteorigin-event={ctaLink.event}
								onclick={chose}
								class={['so-header__cta', so_o?.action]}>{ctaLabel}</SoLink
							>
						{/if}
					</div>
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
	.so-header {
		/* A bar link's inline padding, and the hairline every rule in the bar and its menu is drawn in. */
		--so-header-link-x: var(--so-space-sm);
		--header-menu-fill: 100;
		--header-hair: var(--so-color-border);
		--header-quiet: color-mix(in srgb, currentColor 82%, transparent);
		/* Its own light ground: the theme's colours for what is drawn straight on it. */
		--so-surface-ink: initial;
		--so-surface-ink-text: initial;
		--so-surface-ink-hover: initial;
		--so-surface-ink-secondary: initial;
		--so-surface-ink-secondary-edge: initial;
		position: relative;
		z-index: 50;
		/* A submenu that would cross the window's end edge is cut there, never a sideways scrollbar. */
		overflow-x: clip;
		border-block-end: 1px solid var(--header-hair);
		background: var(--so-color-background);
		/* Everything inside takes its colour from here, so one colour change reaches the whole header. */
		color: var(--so-color-text);
	}
	.so-header:where(.so-header--sticky) {
		position: sticky;
		/* Pinned by the bar: a notice above it scrolls away with the page (publishOffset measures it). */
		inset-block-start: calc(-1 * var(--so-header-notice, 0px));
	}
	.so-header:where(.so-header--surface-surface) {
		background: var(--so-color-surface);
	}
	.so-header:where(.so-header--surface-subtle) {
		background: var(--so-color-surface-alt);
	}
	/* Dark: what is drawn straight on it (focus rings, the action) takes its light ink. */
	.so-header:where(.so-header--surface-inverse) {
		--so-surface-ink: var(--so-color-on-inverse);
		--so-surface-ink-text: var(--so-color-inverse);
		--so-surface-ink-hover: color-mix(in srgb, var(--so-color-on-inverse) 88%, var(--so-color-inverse));
		--so-surface-ink-secondary: currentColor;
		--so-surface-ink-secondary-edge: color-mix(in srgb, currentColor 62%, transparent);
		--header-hair: color-mix(in srgb, var(--so-color-on-inverse) 22%, transparent);
		background: var(--so-color-inverse);
		color: var(--so-color-on-inverse);
	}

	/* The notice: a band of the dark ground above the bar, as wide as the bar's content, its words and then its link. */
	.so-header__notice {
		--so-surface-ink: var(--so-color-on-inverse);
		--so-surface-ink-text: var(--so-color-inverse);
		--so-surface-ink-hover: color-mix(in srgb, var(--so-color-on-inverse) 88%, var(--so-color-inverse));
		--so-surface-ink-secondary: currentColor;
		--so-surface-ink-secondary-edge: color-mix(in srgb, currentColor 62%, transparent);
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0 var(--so-space-md);
		padding-block: var(--so-space-2xs);
		padding-inline: max(var(--so-container-gutter), calc((100% - var(--so-container-content)) / 2));
		background: var(--so-color-inverse);
		color: var(--so-color-on-inverse);
		font-family: var(--so-text-small-family);
		font-size: var(--so-text-small-size);
		line-height: var(--so-text-small-line-height);
		font-weight: var(--so-text-small-weight);
		letter-spacing: var(--so-text-small-tracking);
	}
	:where(.so-header--surface-inverse) .so-header__notice {
		border-block-end: 1px solid var(--header-hair);
	}
	.so-header__notice-text {
		padding-block: var(--so-space-xs);
		overflow-wrap: anywhere;
		text-wrap: pretty;
	}
	.so-header__notice-text:where(:lang(ja)) {
		word-break: auto-phrase;
	}
	/* The link keeps a 44px target, and takes its underline from the first: the arrow-less link is still a link. */
	:global(.so-header__notice-link) {
		display: inline-flex;
		align-items: center;
		min-height: 32px;
		color: inherit;
		font-weight: var(--so-text-button-weight);
		text-decoration: underline;
		text-decoration-thickness: 1px;
		text-underline-offset: 0.28em;
	}

	@media (pointer: coarse), (max-width: 47.99em) {
		:global(.so-header__notice-link) {
			min-height: 44px;
		}
	}

	.so-header__inner {
		display: flex;
		align-items: stretch;
		gap: var(--so-space-md) var(--so-space-lg);
		max-width: calc(var(--so-container-content) + 2 * var(--so-container-gutter));
		min-height: 64px;
		margin-inline: auto;
		padding-inline: var(--so-container-gutter);
	}
	/* Studio can add cart and light/dark buttons directly to this row. */
	:where(.so-header__inner) > :global(button) {
		align-self: center;
	}
	/* On a phone the brand, search and menu button sit closer, so a long firm name keeps more of the bar's width. */
	@media (max-width: 767.98px) {
		.so-header__inner {
			column-gap: var(--so-space-sm);
		}
	}

	/* The brand takes the bar's spare room, so everything after it stands at the end. */
	.so-header__brand {
		display: inline-flex;
		align-items: center;
		align-self: center;
		gap: var(--so-space-xs);
		min-width: 44px;
		min-height: 44px;
		margin-inline-end: auto;
		padding-block: var(--so-space-sm);
		overflow-wrap: anywhere;
		color: inherit;
		font-family: var(--so-text-h3-family);
		font-size: var(--so-header-brand-size, calc(var(--so-text-lead-size) * 1.18));
		font-weight: var(--so-text-h3-weight);
		line-height: 1.1;
		letter-spacing: var(--so-text-h2-tracking);
		text-decoration: none;
	}
	/* A name with no logo gets the firm's small identifying mark before it: a square divided as the page is, a narrow
	   ochre rail beside the ink field. Decoration, never the only mark of the brand. */
	.so-header__brand:where(.so-header__brand--mark)::before {
		content: '';
		flex: none;
		box-sizing: border-box;
		width: 0.95em;
		height: 0.95em;
		margin-inline-end: var(--so-space-2xs);
		border-inline-start: 0.3em solid var(--header-mark);
		background: currentColor;
	}
	.so-header__brand:where(.so-header__brand--lockup) {
		gap: var(--so-space-sm);
	}
	:where(.so-header__brand) :global(.so-header__logo) {
		width: auto;
		min-width: 0;
		max-width: 160px;
		height: 32px;
		object-fit: contain;
	}
	:where(.so-header__brand--small) :global(.so-header__logo) {
		max-width: 130px;
		height: 24px;
	}
	:where(.so-header__brand--large) :global(.so-header__logo) {
		max-width: 220px;
		height: 44px;
	}
	/* In a lockup let a wide wordmark yield to the name. */
	:where(.so-header__brand--lockup) :global(.so-header__logo) {
		flex-shrink: 3;
	}
	.so-header__name {
		min-width: 0;
		text-wrap: balance;
	}
	.so-header__name:where(:lang(zh), :lang(ja), :lang(ko)) {
		line-break: strict;
		word-break: keep-all;
	}
	.so-header__name:where(:lang(ja)) {
		word-break: auto-phrase;
	}
	.so-header__name:where(.so-header__name--short) {
		display: none;
	}
	@media (max-width: 767.98px) {
		.so-header__name:where(.so-header__name--full) {
			display: none;
		}
		.so-header__name:where(.so-header__name--short) {
			display: block;
		}
		.so-header__brand:where(.so-header__brand--long) {
			font-size: var(--so-text-lead-size);
		}
	}

	/* The search link: an icon and its word, a whole 44px target; the word goes where the bar is short. */
	.so-header__search {
		display: inline-flex;
		flex: none;
		align-items: center;
		align-self: center;
		justify-content: center;
		gap: var(--so-space-xs);
		min-width: 44px;
		min-height: 44px;
		padding-inline: var(--so-space-xs);
		border-radius: var(--so-radius-sm);
		color: var(--header-quiet);
		font-family: var(--so-text-button-family);
		font-size: var(--so-text-button-size);
		font-weight: var(--so-text-body-weight);
		text-decoration: none;
	}
	.so-header__search:where([aria-current='page']) {
		color: inherit;
		text-decoration: underline;
		text-decoration-thickness: 2px;
		text-underline-offset: 0.28em;
	}
	.so-header__search-icon {
		width: 20px;
		height: 20px;
	}

	/* The menu button: a square outlined button with its word, shown where the navigation folds into the panel. */
	.so-header__menu {
		display: none;
		flex: none;
		max-width: 100%;
		align-self: center;
	}
	.so-header__toggle {
		display: flex;
		align-items: center;
		gap: var(--so-space-xs);
		min-height: 44px;
		padding-inline: var(--so-space-sm);
		/* The same edge as a secondary button, so the control's boundary clears 3:1 on every ground. */
		border: 1px solid color-mix(in srgb, currentColor 62%, transparent);
		border-radius: var(--so-radius-sm);
		color: inherit;
		font-family: var(--so-text-button-family);
		font-size: var(--so-text-button-size);
		font-weight: var(--so-text-button-weight);
		line-height: 1.2;
	}
	:where(.so-header__menu[open]) .so-header__toggle {
		border-color: currentColor;
		background: color-mix(in srgb, currentColor 6%, transparent);
	}
	.so-header__toggle-icon {
		flex: none;
		width: 20px;
		height: 20px;
	}
	.so-header__toggle-text {
		overflow-wrap: anywhere;
	}
	.so-header__icon-close {
		display: none;
	}
	:where(.so-header__menu[open]) .so-header__icon-open {
		display: none;
	}
	:where(.so-header__menu[open]) .so-header__icon-close {
		display: inline;
	}

	/* The navigation, in the bar: the links, the number, the action. */
	.so-header__contact {
		display: contents;
	}
	.so-header__nav {
		display: flex;
		align-items: stretch;
		gap: var(--so-space-lg);
		min-width: 0;
	}
	.so-header__list {
		display: flex;
		flex-wrap: wrap;
		align-items: stretch;
		gap: 0 var(--so-space-2xs);
		min-width: 0;
	}
	.so-header__item {
		position: relative;
		display: flex;
		align-items: stretch;
		min-width: 0;
		max-width: 100%;
	}
	/* Each link fills the bar's height, and its current mark is a 2px rule on the bar's foot, hung from the hairline
	   under the header: the same rule the page's own ruled lists hang from. A link under the pointer shows the rule softly. */
	:global(.so-header__link) {
		display: flex;
		align-items: center;
		min-width: 0;
		min-height: 44px;
		padding-inline: var(--so-header-link-x);
		overflow-wrap: anywhere;
		border-block: 2px solid transparent;
		color: var(--header-quiet);
		font-family: var(--so-text-button-family);
		font-size: var(--so-text-button-size);
		font-weight: var(--so-text-body-weight);
		line-height: 1.3;
		text-decoration: none;
	}
	:global(.so-header__link:where([aria-current='page'])),
	:where(.so-header__item--current) > :global(.so-header__link) {
		border-block-end-color: currentColor;
		color: inherit;
	}

	/* From the width the links lie in the bar, the brand takes the page's start rail and the first link stands on the line
	   every section's wide column starts on; the action closes the bar at its end. */
	@media (min-width: 1100px) {
		.so-header__brand {
			flex: 0 1 calc((100% + var(--so-grid-gutter)) * 4 / 12 - var(--so-space-lg));
			min-width: min(32%, 14rem);
			margin-inline-end: 0;
		}
		.so-header__nav {
			flex: 1 0 auto;
			max-width: calc(100% - min(32%, 14rem) - var(--so-space-lg));
			justify-content: flex-end;
		}
		.so-header__phone {
			flex: none;
			max-width: 35%;
		}
		:global(.so-header__cta) {
			flex: none;
			max-width: 45%;
		}
		.so-header__list {
			margin-inline: calc(-1 * var(--so-header-link-x)) auto;
		}
	}

	/* A link with others under it: the link, then a button that opens them in a panel hanging from the bar's foot. */
	.so-header__group {
		gap: 0;
	}
	:where(.so-header__group:has(> .so-header__sub-toggle:not([hidden]))) > :global(.so-header__link) {
		padding-inline-end: var(--so-space-2xs);
	}
	.so-header__sub-toggle {
		display: inline-flex;
		align-items: center;
		align-self: center;
		justify-content: center;
		width: 28px;
		height: 28px;
		padding: 0;
		border: 0;
		border-radius: var(--so-radius-sm);
		background: transparent;
		color: var(--header-quiet);
		cursor: pointer;
	}
	.so-header__sub-toggle:where([hidden]) {
		display: none;
	}
	/* On a touch screen the submenu toggle beside a link in the bar is a fingertip wide. */
	@media (pointer: coarse) {
		.so-header__sub-toggle {
			width: 44px;
			height: 44px;
		}
	}
	.so-header__sub-toggle:where([aria-expanded='true']) {
		background: color-mix(in srgb, currentColor 8%, transparent);
		color: inherit;
	}
	.so-header__sub-icon {
		width: 16px;
		height: 16px;
	}
	:where(.so-header__sub-toggle[aria-expanded='true']) .so-header__sub-icon {
		transform: rotate(180deg);
	}

	/* The one raised surface in the bar: a compact panel under the link, a hairline below the bar, with the menu
	   shadow, since it floats over the page. */
	.so-header__sub {
		position: absolute;
		inset-block-start: calc(100% + 1px);
		inset-inline-start: calc(var(--so-header-link-x) - var(--so-space-xs) - var(--so-space-sm) - 1px);
		z-index: 1;
		display: flex;
		flex-direction: column;
		gap: 2px;
		min-width: 16rem;
		max-width: min(22rem, calc(100vw - 2 * var(--so-container-gutter)));
		max-height: min(70vh, 480px);
		overflow-y: auto;
		padding: var(--so-space-xs);
		border: 1px solid var(--header-hair);
		border-radius: var(--so-radius-md);
		background: var(--so-color-background);
		color: var(--so-color-text);
		box-shadow: var(--so-shadow-md);
	}
	:where(.so-header--surface-surface) .so-header__sub {
		background: var(--so-color-surface);
	}
	:where(.so-header--surface-subtle) .so-header__sub {
		background: var(--so-color-surface-alt);
	}
	:where(.so-header--surface-inverse) .so-header__sub {
		background: color-mix(in srgb, var(--so-color-inverse) 94%, var(--so-color-on-inverse));
		color: var(--so-color-on-inverse);
	}
	:where(.so-header__group:last-child) > .so-header__sub {
		inset-inline-start: auto;
		inset-inline-end: 0;
	}
	.so-header__sub:where([hidden]) {
		display: none;
	}
	/* Until the script starts (its button is still hidden) a submenu shows under focus, or under the pointer where
	   there is one, so a link with a submenu is never a dead end. */
	:where(.so-header__sub-toggle[hidden]) ~ .so-header__sub {
		display: none;
	}
	:where(.so-header__group:focus-within) > :where(.so-header__sub-toggle[hidden]) ~ .so-header__sub {
		display: flex;
	}
	@media (hover: hover) {
		:where(.so-header__group:hover) > :where(.so-header__sub-toggle[hidden]) ~ .so-header__sub {
			display: flex;
		}
	}
	:where(.so-header__sub) :global(.so-header__link) {
		min-height: 44px;
		padding-block: var(--so-space-xs);
		padding-inline: var(--so-space-sm);
		border-block: 0;
		border-radius: var(--so-radius-sm);
		color: inherit;
		overflow-wrap: anywhere;
	}
	:where(.so-header__sub) :where(.so-header__item--current) > :global(.so-header__link),
	:where(.so-header__sub) :global(.so-header__link:where([aria-current='page'])) {
		background: color-mix(in srgb, currentColor 8%, transparent);
		font-weight: var(--so-text-button-weight);
	}

	/* The telephone number: tabular, underlined as the link it is, and the action beside it is the bar's one button. */
	.so-header__phone {
		display: inline-flex;
		align-items: center;
		align-self: center;
		min-height: 44px;
		color: inherit;
		font-family: var(--so-text-button-family);
		font-size: var(--so-text-button-size);
		font-weight: var(--so-text-body-weight);
		font-variant-numeric: tabular-nums;
		text-decoration: underline;
		text-decoration-thickness: 1px;
		text-decoration-color: color-mix(in srgb, currentColor 40%, transparent);
		text-underline-offset: 0.28em;
		min-width: 0;
		overflow-wrap: anywhere;
	}
	:global(.so-header__cta) {
		align-self: center;
		min-height: 44px;
		/* A secondary button's heavier edge comes out of the padding (--so-btn-edge-give, base stylesheet). */
		padding-block: max(0px, calc(0.7em - var(--so-btn-edge-give, 0px)));
		padding-inline: max(0px, calc(1.2em - var(--so-btn-edge-give, 0px)));
	}

	/*
	 * The menu, below 1100px: the whole screen under the bar. Its links are ruled bands that share the screen's height
	 * between them, their words as large as that many bands have room for, and the action is the last band, the width of
	 * the screen, in the firm's strong colour, where a thumb reaches it. Submenus open in place and indented. Taller than
	 * the screen, the menu scrolls on its own, and no band is under 48px. It takes the header's background and text
	 * colour. The current page is marked by a thick bar on the window's edge, beside its words.
	 */
	@media (max-width: 1099.98px) {
		/* Allow a second line when the shop and appearance controls also need room. */
		.so-header__inner {
			flex-wrap: wrap;
			justify-content: flex-end;
			row-gap: var(--so-space-xs);
		}
		.so-header__brand {
			flex: 1 1 8rem;
		}
		.so-header__menu {
			display: block;
		}
		.so-header__search-text {
			position: absolute;
			width: 1px;
			height: 1px;
			margin: -1px;
			overflow: hidden;
			clip: rect(0, 0, 0, 0);
			white-space: nowrap;
		}
		.so-header__nav {
			position: absolute;
			inset-block-start: calc(100% + 1px);
			inset-inline: 0;
			display: none;
			flex-direction: column;
			align-items: stretch;
			gap: 0;
			max-height: calc(100vh - 100% + var(--so-header-notice, 0px));
			max-height: calc(100dvh - 100% + var(--so-header-notice, 0px));
			/* --header-menu-fill is the owner's: how much of the screen under the bar the menu covers, at least. */
			min-height: calc((100vh - 100% + var(--so-header-notice, 0px)) * var(--header-menu-fill) / 100);
			min-height: calc((100dvh - 100% + var(--so-header-notice, 0px)) * var(--header-menu-fill) / 100);
			overflow-y: auto;
			--header-band-size: clamp(var(--so-text-h3-size), calc((100svh - 5rem) * var(--header-menu-fill) / 100 / (var(--header-bands) + 1) * 0.34), var(--so-text-display-size));
			padding-block: 0;
			padding-inline: var(--so-container-gutter);
			border-block-end: 1px solid var(--header-hair);
			box-shadow: var(--so-shadow-md);
		}
		/* A sticky header's open menu dims the page under it, so its action never reads as one with the page's own; the
		   clip keeps the shade off the bar above. Only a header that stays in view shades, so the shade never outlives
		   a menu scrolled away. */
		:where(.so-header--sticky) .so-header__nav {
			box-shadow: var(--so-shadow-md), 0 0 0 100vmax color-mix(in srgb, var(--so-color-inverse) 45%, transparent);
			clip-path: inset(0 -100vmax -100vmax -100vmax);
		}
		.so-header__inner,
		.so-header__nav {
			background: inherit;
		}
		:where(.so-header__menu[open]) ~ .so-header__nav {
			display: flex;
		}
		.so-header__list {
			flex: var(--header-bands) 0 auto;
			flex-direction: column;
			flex-wrap: nowrap;
			align-items: stretch;
			gap: 0;
		}
		.so-header__item {
			display: flex;
			flex: 1 0 auto;
		}
		:where(.so-header__list) > .so-header__item:where(:not(:first-child)) {
			border-block-start: 1px solid var(--header-hair);
		}
		:where(.so-header__item) > :global(.so-header__link) {
			position: relative;
			flex: 1;
			align-items: center;
			min-height: 48px;
			padding-block: var(--so-space-xs);
			padding-inline: 0;
			border-block: 0;
			color: inherit;
			font-family: var(--so-text-h1-family);
			font-size: var(--header-band-size);
			line-height: 1.1;
			font-weight: var(--so-text-h1-weight);
			letter-spacing: var(--so-text-h1-tracking);
			white-space: normal;
			overflow-wrap: anywhere;
		}
		:where(.so-header__item) > :global(.so-header__link:where([aria-current='page'])::before),
		:where(.so-header__item--current) > :global(.so-header__link::before) {
			content: '';
			position: absolute;
			inset-block: 0;
			inset-inline-start: calc(-1 * var(--so-container-gutter));
			width: calc(var(--so-container-gutter) * 0.5);
			background: var(--so-color-accent);
		}
		.so-header__group {
			display: flex;
			flex-wrap: wrap;
			align-items: center;
		}
		:where(.so-header__group) > :global(.so-header__link) {
			flex: 1;
			min-width: 0;
			padding-inline-end: var(--so-space-sm);
		}
		.so-header__sub-toggle {
			width: 44px;
			height: 44px;
			margin-inline-end: calc(-1 * var(--so-space-sm));
		}
		.so-header__sub {
			position: static;
			flex-basis: 100%;
			min-width: 0;
			max-width: none;
			max-height: none;
			overflow: visible;
			margin: 0;
			margin-block-end: var(--so-space-xs);
			padding: 0;
			padding-inline-start: var(--so-space-md);
			border: 0;
			border-radius: 0;
			background: transparent;
			color: inherit;
			box-shadow: none;
		}
		:where(.so-header__sub) :global(.so-header__link) {
			padding-inline: 0;
			border-radius: 0;
			color: var(--header-quiet);
			font-family: var(--so-text-body-family);
			font-size: var(--so-text-lead-size);
			letter-spacing: var(--so-text-lead-tracking);
			font-weight: var(--so-text-body-weight);
		}
		:where(.so-header__sub) :where(.so-header__item--current) > :global(.so-header__link),
		:where(.so-header__sub) :global(.so-header__link:where([aria-current='page'])) {
			background: transparent;
			color: inherit;
			font-weight: var(--so-text-button-weight);
		}
		/* Before the script, every submenu lies open in the menu. */
		:where(.so-header__sub-toggle[hidden]) ~ .so-header__sub {
			display: flex;
		}
		.so-header__phone {
			align-self: stretch;
			flex: 0 0 auto;
			min-height: 56px;
			border-block-start: 1px solid var(--header-hair);
			font-size: var(--so-text-lead-size);
			text-decoration: none;
		}
		:global(.so-header__cta) {
			flex: 1 0 auto;
			align-self: stretch;
			justify-content: flex-start;
			min-height: 64px;
			margin-inline: calc(-1 * var(--so-container-gutter));
			padding-inline: var(--so-container-gutter);
			border: 0;
			border-radius: 0;
			background: var(--so-color-field, var(--so-color-brand));
			color: var(--so-color-on-field, var(--so-color-on-brand));
			font-family: var(--so-text-h1-family);
			font-size: var(--header-band-size);
			line-height: 1.1;
			font-weight: var(--so-text-h1-weight);
			letter-spacing: var(--so-text-h1-tracking);
			text-align: start;
			text-wrap: balance;
		}
		/* The band runs to the window's edges, so its focus ring is drawn inside it. */
		:global(.so-header__cta:where(:focus-visible)) {
			outline: 2px solid currentColor;
			outline-offset: -6px;
		}
		/* On the dark header the action takes the accent, so it stays a band of its own. */
		:where(.so-header--surface-inverse) :global(.so-header__cta) {
			background: var(--so-color-accent);
			color: var(--so-color-inverse);
		}
	}
	/* With extra tools on a small phone, keep a full-size menu target beside them and its name for speech. */
	@media (max-width: 399.98px) {
		.so-header__inner:where(:has(> :global(button))) {
			column-gap: var(--so-space-xs);
		}
		:where(.so-header__inner:has(> :global(button))) .so-header__brand {
			flex-basis: 7rem;
		}
		:where(.so-header__inner:has(> :global(button))) .so-header__toggle {
			justify-content: center;
			width: 44px;
			padding-inline: 0;
		}
		:where(.so-header__inner:has(> :global(button))) .so-header__toggle-text {
			position: absolute;
			width: 1px;
			height: 1px;
			overflow: hidden;
			clip-path: inset(50%);
			white-space: nowrap;
		}
	}

	/* The bar's own copy of the action, shown on a tablet or above a long index. */
	.so-header__bar-slot {
		display: none;
	}
	@media (min-width: 1100px) {
		:where(.so-header--stacked) .so-header__inner {
			flex-wrap: wrap;
			row-gap: 0;
		}
		:where(.so-header--stacked) .so-header__brand {
			flex: 1 1 0;
			margin-inline-end: auto;
		}
		:where(.so-header--stacked) .so-header__nav {
			flex-basis: 100%;
			max-width: 100%;
			border-block-start: 1px solid var(--header-hair);
		}
		:where(.so-header--stacked) .so-header__phone {
			max-width: 30%;
		}
		:where(.so-header--stacked) .so-header__bar-slot {
			display: flex;
			align-items: center;
			max-width: 38%;
			padding-block: var(--so-space-xs);
		}
		:where(.so-header--stacked .so-header__nav) :global(.so-header__cta) {
			display: none;
		}
	}
	@media (min-width: 600px) and (max-width: 1099.98px) {
		.so-header__menu:where(.so-header__menu--action-only) {
			display: none;
		}
		/* It gives way before the firm's name does: a long label wraps onto two balanced lines in a narrower button. */
		.so-header__bar-slot {
			display: flex;
			flex: 0 1 auto;
			align-items: center;
			min-width: 0;
		}
		:where(.so-header__bar-slot) :global(.so-header__bar-cta) {
			min-width: 0;
			/* Room for an ordinary four-word label on one line beside a short name; a longer one still wraps. */
			max-width: min(22em, 46vw);
			min-height: 44px;
			padding-block: max(0px, calc(0.45em - var(--so-btn-edge-give, 0px)));
			padding-inline: max(0px, calc(1.2em - var(--so-btn-edge-give, 0px)));
			line-height: 1.2;
			text-align: center;
			text-wrap: balance;
		}
		/* design-lint-allow selector-weight: outweighs the base stylesheet's button display, so the panel leaves out the action the bar already shows */
		.so-header__nav :global(.so-header__cta) {
			display: none;
		}
	}

	/* As the links meet the name on a small laptop, use the tighter rhythm of the tablet bar. */
	@media (min-width: 1100px) and (max-width: 1199.98px) {
		.so-header {
			--so-header-link-x: var(--so-space-xs);
		}
		.so-header__nav {
			gap: var(--so-space-md);
		}
	}

	@media (hover: hover) {
		:global(.so-header__link:where([href]:hover)) {
			border-block-end-color: color-mix(in srgb, currentColor 32%, transparent);
			color: inherit;
		}
		:global(.so-header__link:where([href]:hover):where([aria-current='page'])),
		:where(.so-header__item--current) > :global(.so-header__link:where([href]:hover)) {
			border-block-end-color: currentColor;
		}
		.so-header__sub-toggle:where(:hover),
		.so-header__search:where(:hover) {
			background: color-mix(in srgb, currentColor 6%, transparent);
			color: inherit;
		}
		.so-header__toggle:where(:hover) {
			border-color: currentColor;
		}
		.so-header__phone:where(:hover),
		:global(.so-header__notice-link:where(:hover)),
		:where(.so-header__search:hover) .so-header__search-text {
			text-decoration-thickness: 2px;
			text-decoration-color: currentColor;
		}
		:where(.so-header__brand:hover) > .so-header__name {
			text-decoration: underline;
			text-decoration-thickness: 2px;
			text-underline-offset: 0.2em;
		}
		:where(.so-header__sub) :global(.so-header__link:where([href]:hover)) {
			background: color-mix(in srgb, currentColor 6%, transparent);
			border-block-end-color: transparent;
		}
	}
	@media (prefers-reduced-motion: no-preference) {
		:global(.so-header__link),
		.so-header__sub-toggle,
		.so-header__toggle,
		.so-header__search {
			transition-property: color, background-color, border-color;
			transition-duration: 150ms;
			transition-timing-function: cubic-bezier(0.2, 0, 0, 1);
		}
		.so-header__sub-icon {
			transition: transform 150ms cubic-bezier(0.2, 0, 0, 1);
		}
	}
	/* Forced colours: the current link's rule is a system colour already; the menu button keeps its edge. */
	@media (forced-colors: active) {
		:global(.so-header__link:where([aria-current='page'])) {
			border-block-end-color: CanvasText;
		}
	}

	/* ---- The bar arranged another way, from the width its links lie in it ---- */
	@media (min-width: 1100px) {
		/* The name in the middle, as on a letterhead: the links before it, the number and the action after it. */
		.so-header__inner:where(.so-header--centered .so-header__inner) {
			display: grid;
			grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
			column-gap: var(--so-grid-gutter);
		}
		.so-header__nav:where(.so-header--centered .so-header__nav) {
			display: contents;
		}
		.so-header__brand:where(.so-header--centered .so-header__brand) {
			grid-row: 1;
			grid-column: 2;
			justify-content: center;
			max-width: min(24rem, 30vw);
			min-width: 0;
			text-align: center;
		}
		.so-header__list:where(.so-header--centered .so-header__list) {
			grid-row: 1;
			grid-column: 1;
			margin-inline-end: 0;
		}
		:where(.so-header--centered) .so-header__contact {
			grid-row: 1;
			grid-column: 3;
			display: flex;
			align-items: center;
			justify-content: flex-end;
			flex-wrap: wrap;
			gap: var(--so-space-xs) var(--so-space-md);
			min-width: 0;
			padding-block: var(--so-space-xs);
		}
		:where(.so-header--centered) .so-header__phone,
		:where(.so-header--centered) :global(.so-header__cta) {
			max-width: 100%;
		}
		.so-header__search:where(.so-header--centered .so-header__search) {
			grid-row: 1;
			grid-column: 3;
			justify-self: start;
		}
		:where(.so-header--centered .so-header__search ~ .so-header__nav) .so-header__contact {
			padding-inline-start: calc(44px + var(--so-space-sm));
		}
		:where(.so-header--centered) .so-header__search-text {
			position: absolute;
			clip-path: inset(50%);
			width: 1px;
			height: 1px;
			overflow: hidden;
		}
		/* The action as a block of the theme's strong colour that closes the bar, from its top to its foot and out to the
		   window's edge. */
		:where(.so-header--block) :global(.so-header__cta) {
			align-self: stretch;
			min-height: 0;
			margin-inline-end: calc(-1 * max(var(--so-container-gutter), (100vw - var(--so-container-content)) / 2));
			padding-inline: var(--so-grid-gutter) max(var(--so-container-gutter), calc((100vw - var(--so-container-content)) / 2));
			border: 0;
			border-radius: 0;
			background: var(--so-color-field, var(--so-color-inverse));
			color: var(--so-color-on-field, var(--so-color-on-inverse));
		}
		@media (hover: hover) {
			:where(.so-header--block) :global(.so-header__cta:where(:hover)) {
				text-decoration: underline;
				text-underline-offset: 0.28em;
			}
		}
		:where(.so-header--block) :global(.so-header__cta:where(:focus-visible)) {
			outline: 2px solid currentColor;
			outline-offset: -6px;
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
		border: 1px solid color-mix(in srgb, var(--so-color-text) 55%, transparent);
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
		padding-inline: 1px;
		border-radius: calc(var(--so-radius-sm) / 2);
		background: color-mix(in srgb, var(--so-color-accent) 26%, transparent);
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
